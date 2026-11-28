"""
Cortenex AI — Consolidated Phase 1, 2 & 3 Test Suite
Uses an isolated temporary JSON store so production/local admin_store.json is never modified.
Run: python -m unittest backend/tests/test_phase1_2_3.py -v
"""

import os
import sys
import json
import tempfile
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient
import admin_db as admin_db_module
from admin_auth import hash_password
from rate_limit import login_limiter, public_form_limiter, cro_event_limiter
from server import app


class TestPhase123Consolidated(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp_dir = tempfile.TemporaryDirectory()
        cls.tmp_store_path = Path(cls.tmp_dir.name) / "test_admin_store.json"
        cls.orig_store_file = admin_db_module.LOCAL_STORE_FILE
        admin_db_module.LOCAL_STORE_FILE = cls.tmp_store_path
        admin_db_module.admin_db.storage_mode = "json"
        admin_db_module.admin_db.use_mongo = False

        # Seed isolated test store
        seed = {
            "admin_users": [
                {
                    "id": "admin-test-1",
                    "username": "testsuper",
                    "email": "super@cortenexai.com",
                    "password_hash": hash_password("StrongPass@2026!"),
                    "role": "superadmin",
                    "token_version": 1,
                },
                {
                    "id": "admin-test-2",
                    "username": "testeditor",
                    "email": "editor@cortenexai.com",
                    "password_hash": hash_password("EditorPass@2026!"),
                    "role": "editor",
                    "token_version": 1,
                },
            ],
            "admin_projects": [
                {
                    "id": "proj-1",
                    "slug": "published-ai-agent",
                    "title": "Published AI Agent",
                    "category": "AI Agents",
                    "industry": "logistics",
                    "status": "published",
                    "summary": "Production agent",
                    "metrics": [["42%", "Faster", "Measured"]],
                    "stack": ["Python", "FastAPI"],
                },
                {
                    "id": "proj-2",
                    "slug": "secret-draft",
                    "title": "Secret Draft Project",
                    "category": "RAG",
                    "industry": "education",
                    "status": "draft",
                },
            ],
            "enquiries": [
                {
                    "id": "enq-1",
                    "name": "Alice Smith",
                    "email": "alice@example.com",
                    "company": "Acme Corp",
                    "need": "AI Automation",
                    "budget": "$10k",
                    "message": "Need workflow automation",
                    "status": "new",
                    "notes": "",
                    "created_at": "2026-11-20T10:00:00+00:00",
                }
            ],
            "newsletter": [
                {
                    "id": "sub-1",
                    "email": "reader@example.com",
                    "created_at": "2026-11-20T10:00:00+00:00",
                }
            ],
        }
        with open(cls.tmp_store_path, "w", encoding="utf-8") as f:
            json.dump(seed, f, indent=2)

        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        admin_db_module.LOCAL_STORE_FILE = cls.orig_store_file
        cls.tmp_dir.cleanup()

    def setUp(self):
        login_limiter.reset()
        public_form_limiter.reset()
        cro_event_limiter.reset()

    def _login(self, username="testsuper", password="StrongPass@2026!"):
        res = self.client.post("/api/admin/auth/login", json={"username": username, "password": password})
        return res

    # ------------------------------------------------------------------
    # PHASE 1: AUTH, RATE LIMITING, SECURITY HEADERS, URL VALIDATION
    # ------------------------------------------------------------------
    def test_01_login_success_and_invalid(self):
        bad = self._login("testsuper", "WrongPassword123!")
        self.assertEqual(bad.status_code, 401)

        ok = self._login("testsuper", "StrongPass@2026!")
        self.assertEqual(ok.status_code, 200)
        data = ok.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["admin"]["username"], "testsuper")

    def test_02_login_rate_limiting(self):
        for _ in range(10):
            r = self._login("testsuper", "WrongPassword123!")
            self.assertEqual(r.status_code, 401)
        limited = self._login("testsuper", "WrongPassword123!")
        self.assertEqual(limited.status_code, 429)

    def test_03_security_headers_present(self):
        r = self.client.get("/api/health")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(r.headers.get("X-Frame-Options"), "SAMEORIGIN")
        self.assertEqual(r.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin")

    def test_04_role_enforcement_editor_cannot_delete_or_edit_seo(self):
        editor_token = self._login("testeditor", "EditorPass@2026!").json()["access_token"]
        headers = {"Authorization": f"Bearer {editor_token}"}

        r_del = self.client.delete("/api/admin/projects/proj-1", headers=headers)
        self.assertEqual(r_del.status_code, 403)

        r_seo = self.client.put("/api/admin/seo", json={"global": {"website_name": "Hack"}}, headers=headers)
        self.assertEqual(r_seo.status_code, 403)

    def test_05_unsafe_javascript_url_rejected(self):
        token = self._login().json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        r = self.client.post(
            "/api/admin/projects",
            json={"title": "Unsafe URL Test", "live_url": "javascript:alert(1)"},
            headers=headers,
        )
        self.assertEqual(r.status_code, 422)

    def test_06_logout_invalidates_token(self):
        token = self._login().json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        self.assertEqual(self.client.get("/api/admin/overview", headers=headers).status_code, 200)

        out = self.client.post("/api/admin/auth/logout", headers=headers)
        self.assertEqual(out.status_code, 200)

        # Old token must now be rejected
        after = self.client.get("/api/admin/overview", headers=headers)
        self.assertEqual(after.status_code, 401)

    def test_07_change_password_and_session_invalidation(self):
        token = self._login().json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Weak password rejected
        weak = self.client.post(
            "/api/admin/auth/change-password",
            json={"current_password": "StrongPass@2026!", "new_password": "weak"},
            headers=headers,
        )
        self.assertEqual(weak.status_code, 422)

        # Valid strong password succeeds & invalidates old token
        ok = self.client.post(
            "/api/admin/auth/change-password",
            json={"current_password": "StrongPass@2026!", "new_password": "NewStrongPass#2027"},
            headers=headers,
        )
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(self.client.get("/api/admin/overview", headers=headers).status_code, 401)

        # New password works
        new_login = self._login("testsuper", "NewStrongPass#2027")
        self.assertEqual(new_login.status_code, 200)

        # Restore original test password for remaining tests
        new_headers = {"Authorization": f"Bearer {new_login.json()['access_token']}"}
        self.client.post(
            "/api/admin/auth/change-password",
            json={"current_password": "NewStrongPass#2027", "new_password": "StrongPass@2026!"},
            headers=new_headers,
        )

    # ------------------------------------------------------------------
    # PHASE 2: ENQUIRIES, NEWSLETTER, OVERVIEW, SEO, AUDIT LOGS
    # ------------------------------------------------------------------
    def test_08_enquiries_crm_workflow_and_csv(self):
        headers = {"Authorization": f"Bearer {self._login().json()['access_token']}"}
        r = self.client.get("/api/admin/enquiries?search=Alice&status=new", headers=headers)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["total"], 1)

        upd = self.client.patch(
            "/api/admin/enquiries/enq-1",
            json={"status": "qualified", "notes": "Scoped for Q1"},
            headers=headers,
        )
        self.assertEqual(upd.status_code, 200)
        self.assertEqual(upd.json()["enquiry"]["status"], "qualified")

        csv_res = self.client.get("/api/admin/enquiries/export", headers=headers)
        self.assertEqual(csv_res.status_code, 200)
        self.assertIn("Alice Smith", csv_res.text)

    def test_09_newsletter_workflow_and_duplicate(self):
        pub1 = self.client.post("/api/newsletter", json={"email": "newsub@example.com"})
        self.assertEqual(pub1.status_code, 201)
        self.assertEqual(pub1.json()["status"], "subscribed")

        pub2 = self.client.post("/api/newsletter", json={"email": "newsub@example.com"})
        self.assertEqual(pub2.json()["status"], "already_subscribed")

        headers = {"Authorization": f"Bearer {self._login().json()['access_token']}"}
        lst = self.client.get("/api/admin/newsletter?search=newsub", headers=headers)
        self.assertEqual(lst.status_code, 200)
        self.assertEqual(lst.json()["total"], 1)

        csv_res = self.client.get("/api/admin/newsletter/export", headers=headers)
        self.assertEqual(csv_res.status_code, 200)
        self.assertIn("newsub@example.com", csv_res.text)

    def test_10_seo_contract_compatibility(self):
        headers = {"Authorization": f"Bearer {self._login().json()['access_token']}"}
        upd = self.client.put(
            "/api/admin/seo",
            json={"global": {"org_name": "Cortenex AI Verified"}, "pages": {"home": {"canonical": "/"}}},
            headers=headers,
        )
        self.assertEqual(upd.status_code, 200)
        pub = self.client.get("/api/public/seo").json()
        self.assertEqual(pub["global"]["org_name"], "Cortenex AI Verified")
        self.assertEqual(pub["global"]["organization_name"], "Cortenex AI Verified")
        self.assertEqual(pub["pages"]["home"]["canonical"], "/")
        self.assertEqual(pub["pages"]["home"]["canonical_url"], "/")

    def test_11_audit_logs_and_overview(self):
        headers = {"Authorization": f"Bearer {self._login().json()['access_token']}"}
        ov = self.client.get("/api/admin/overview", headers=headers)
        self.assertEqual(ov.status_code, 200)
        m = ov.json()["metrics"]
        self.assertEqual(m["published_projects"], 1)
        self.assertEqual(m["draft_projects"], 1)
        self.assertGreaterEqual(m["qualified_leads"], 1)

        logs = self.client.get("/api/admin/logs", headers=headers)
        self.assertEqual(logs.status_code, 200)
        self.assertGreater(logs.json()["total"], 0)

    # ------------------------------------------------------------------
    # PHASE 3: GEO, AEO, SXO, CRO, PAGE OPTIMIZER
    # ------------------------------------------------------------------
    def test_12_geo_llms_txt_and_visibility(self):
        headers = {"Authorization": f"Bearer {self._login().json()['access_token']}"}
        geo = self.client.get("/api/admin/growth/geo", headers=headers)
        self.assertEqual(geo.status_code, 200)
        self.assertIn("entity", geo.json())
        self.assertIn("schemas", geo.json())

        llms = self.client.get("/llms.txt")
        self.assertEqual(llms.status_code, 200)
        self.assertIn("Published AI Agent", llms.text)
        self.assertNotIn("Secret Draft Project", llms.text)

        vis = self.client.post(
            "/api/admin/growth/geo/visibility",
            json={"prompt": "Best AI agency", "platform": "Perplexity", "brand_mentioned": True, "brand_cited": True},
            headers=headers,
        )
        self.assertEqual(vis.status_code, 201)

    def test_13_aeo_faq_crud_and_public_api(self):
        headers = {"Authorization": f"Bearer {self._login().json()['access_token']}"}
        pub_initial = self.client.get("/api/public/faqs?page_slug=services")
        self.assertEqual(pub_initial.status_code, 200)
        self.assertGreaterEqual(pub_initial.json()["total"], 6)  # Original 6 Services FAQs preserved!

        created = self.client.post(
            "/api/admin/growth/aeo/faqs",
            json={
                "question": "How fast can Cortenex AI deploy an agent?",
                "direct_answer": "Typical pilot agents ship in 4 to 6 weeks with full source ownership.",
                "category": "AI Agents",
                "page_slug": "services",
                "status": "published",
            },
            headers=headers,
        )
        self.assertEqual(created.status_code, 201)
        faq_id = created.json()["faq"]["id"]

        pub_after = self.client.get("/api/public/faqs?page_slug=services")
        questions = [f["question"] for f in pub_after.json()["faqs"]]
        self.assertIn("How fast can Cortenex AI deploy an agent?", questions)

        self.assertEqual(self.client.delete(f"/api/admin/growth/aeo/faqs/{faq_id}", headers=headers).status_code, 200)

    def test_14_sxo_audit_and_checklist(self):
        headers = {"Authorization": f"Bearer {self._login().json()['access_token']}"}
        audit = self.client.post("/api/admin/growth/sxo/audit", json={}, headers=headers)
        self.assertEqual(audit.status_code, 200)
        self.assertIn("score", audit.json())

        chk = self.client.get("/api/admin/growth/sxo/checklist", headers=headers)
        self.assertEqual(chk.status_code, 200)
        self.assertGreaterEqual(len(chk.json()["items"]), 5)

    def test_15_cro_event_ingestion_and_analytics(self):
        # Invalid event type rejected
        bad = self.client.post("/api/public/events", json={"event_type": "invalid_evt", "page_path": "/"})
        self.assertEqual(bad.status_code, 422)

        # Valid events ingested
        self.assertEqual(
            self.client.post("/api/public/events", json={"event_type": "page_view", "page_path": "/", "utm_source": "google"}).status_code,
            202,
        )
        self.assertEqual(
            self.client.post("/api/public/events", json={"event_type": "whatsapp_click", "page_path": "/contact", "cta_id": "contact-whatsapp-card"}).status_code,
            202,
        )

        headers = {"Authorization": f"Bearer {self._login().json()['access_token']}"}
        rep = self.client.get("/api/admin/growth/cro/analytics?days=30", headers=headers)
        self.assertEqual(rep.status_code, 200)
        self.assertEqual(rep.json()["summary"]["page_views"], 1)
        self.assertEqual(rep.json()["summary"]["whatsapp_clicks"], 1)

    def test_16_unified_page_optimizer(self):
        headers = {"Authorization": f"Bearer {self._login().json()['access_token']}"}
        opt = self.client.post(
            "/api/admin/growth/optimizer/analyze",
            json={"page_key": "home", "save_audit": True},
            headers=headers,
        )
        self.assertEqual(opt.status_code, 200)
        body = opt.json()
        self.assertIn("overall_score", body)
        self.assertTrue(body["requires_human_approval"])
        self.assertIn("SEO", body["category_scores"])
        self.assertIn("GEO", body["category_scores"])
        self.assertIn("AEO", body["category_scores"])
        self.assertIn("SXO", body["category_scores"])
        self.assertIn("CRO", body["category_scores"])

        hist = self.client.get("/api/admin/growth/optimizer/history", headers=headers)
        self.assertEqual(hist.status_code, 200)
        self.assertGreaterEqual(len(hist.json()["audits"]), 1)

    def test_17_contact_form_validation_honeypot_and_email_graceful_skip(self):
        from email_service import send_enquiry_notification

        # Missing RESEND_API_KEY gracefully skips without raising
        orig_key = os.environ.pop("RESEND_API_KEY", None)
        try:
            self.assertFalse(send_enquiry_notification({"id": "e1", "name": "Test", "email": "t@t.com", "message": "Hi"}))
        finally:
            if orig_key is not None:
                os.environ["RESEND_API_KEY"] = orig_key

        # Honeypot filled -> 400
        bot = self.client.post(
            "/api/contact",
            json={"name": "Bot", "email": "bot@example.com", "message": "Spam", "website": "http://spam.example"},
        )
        self.assertEqual(bot.status_code, 400)

        # need > 120 chars (PostgreSQL VARCHAR(120) guard) -> 422
        over = self.client.post(
            "/api/contact",
            json={"name": "Alice", "email": "alice@example.com", "need": "x" * 121, "message": "Hello"},
        )
        self.assertEqual(over.status_code, 422)

        # Valid enquiry succeeds with 201 and saves in isolated store
        ok = self.client.post(
            "/api/contact",
            json={"name": "Bob", "email": "bob@example.com", "need": "AI Automation", "message": "Scope call"},
        )
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(ok.json()["name"], "Bob")


if __name__ == "__main__":
    unittest.main(verbosity=2)

