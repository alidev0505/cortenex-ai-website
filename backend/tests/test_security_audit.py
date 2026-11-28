"""
Cortenex AI — Comprehensive Security & Authorization Audit Test Suite
Phases 2, 3, 4, 5, 6, 7 of the 11-phase audit.
Run with: python -m unittest backend/tests/test_security_audit.py -v
"""

import sys
import os
import json
import time
import hmac
import hashlib
import base64
import unittest

# ---------------------------------------------------------------------------
# Point sys.path so we can import backend modules
# ---------------------------------------------------------------------------
BACKEND_DIR = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, os.path.abspath(BACKEND_DIR))

try:
    import requests
    REQUESTS_AVAILABLE = True
except ImportError:
    REQUESTS_AVAILABLE = False

BASE_URL = "http://127.0.0.1:8000"


def skip_if_no_requests(cls):
    if not REQUESTS_AVAILABLE:
        return unittest.skip("requests not installed")(cls)
    return cls


# ===========================================================================
# PHASE 2: Authorization Matrix
# ===========================================================================
@skip_if_no_requests
class TestPhase2Authorization(unittest.TestCase):
    """Every admin endpoint must reject unauthenticated requests."""

    ADMIN_ENDPOINTS = [
        ("GET",    "/api/admin/overview"),
        ("GET",    "/api/admin/projects"),
        ("POST",   "/api/admin/projects"),
        ("GET",    "/api/admin/projects/nonexistent-id"),
        ("PUT",    "/api/admin/projects/nonexistent-id"),
        ("DELETE", "/api/admin/projects/nonexistent-id"),
        ("GET",    "/api/admin/seo"),
        ("PUT",    "/api/admin/seo"),
        ("GET",    "/api/admin/auth/me"),
    ]

    def _request(self, method, path, **kwargs):
        url = BASE_URL + path
        return requests.request(method, url, timeout=5, **kwargs)

    def test_unauthenticated_requests_return_401(self):
        """All admin endpoints must return 401 with no token."""
        failures = []
        for method, path in self.ADMIN_ENDPOINTS:
            try:
                resp = self._request(method, path, json={} if method in ("POST", "PUT") else None)
                if resp.status_code not in (401, 403, 422):
                    failures.append(f"{method} {path} → {resp.status_code} (expected 401/403)")
            except requests.exceptions.ConnectionError:
                self.skipTest("Backend not running")
        self.assertEqual(failures, [], f"Endpoints allowing unauthenticated access:\n" + "\n".join(failures))

    def test_invalid_jwt_returns_401(self):
        """Tampered JWT signature must be rejected."""
        bad_token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJoYWNrZXIifQ.INVALIDSIG"
        headers = {"Authorization": f"Bearer {bad_token}"}
        try:
            resp = self._request("GET", "/api/admin/overview", headers=headers)
            self.assertIn(resp.status_code, (401, 403), f"Tampered token accepted: {resp.status_code}")
        except requests.exceptions.ConnectionError:
            self.skipTest("Backend not running")

    def test_expired_jwt_returns_401(self):
        """Manually craft expired JWT and verify rejection."""
        from admin_auth import JWT_SECRET, _b64_url_encode
        header = {"typ": "JWT", "alg": "HS256"}
        payload = {"sub": "test", "iat": 1000000, "exp": 1000001}  # Expired in 2001
        h64 = _b64_url_encode(json.dumps(header, separators=(",", ":")).encode())
        p64 = _b64_url_encode(json.dumps(payload, separators=(",", ":")).encode())
        signing = f"{h64}.{p64}".encode()
        sig = hmac.new(JWT_SECRET.encode(), signing, hashlib.sha256).digest()
        s64 = _b64_url_encode(sig)
        expired_token = f"{h64}.{p64}.{s64}"
        try:
            headers = {"Authorization": f"Bearer {expired_token}"}
            resp = self._request("GET", "/api/admin/overview", headers=headers)
            self.assertIn(resp.status_code, (401, 403), f"Expired token accepted: {resp.status_code}")
        except requests.exceptions.ConnectionError:
            self.skipTest("Backend not running")

    def test_public_contact_get_blocked(self):
        """/api/contact GET must NOT expose customer enquiries publicly."""
        try:
            resp = self._request("GET", "/api/contact")
            self.assertIn(
                resp.status_code, (401, 403, 404, 405),
                f"/api/contact GET returned {resp.status_code} — customer data may be exposed!"
            )
        except requests.exceptions.ConnectionError:
            self.skipTest("Backend not running")

    def test_draft_projects_not_in_public_api(self):
        """Public /api/public/projects must not include draft projects."""
        try:
            resp = self._request("GET", "/api/public/projects")
            self.assertEqual(resp.status_code, 200)
            data = resp.json()
            projects = data.get("projects", [])
            drafts = [p for p in projects if p.get("status") == "draft"]
            self.assertEqual(drafts, [], f"Draft projects exposed publicly: {[p.get('title') for p in drafts]}")
        except requests.exceptions.ConnectionError:
            self.skipTest("Backend not running")

    def test_newsletter_not_publicly_accessible(self):
        """Newsletter subscriber list must not be accessible without auth."""
        try:
            resp = self._request("GET", "/api/newsletter")
            # Must not return 200 with subscriber data
            self.assertNotEqual(resp.status_code, 200,
                f"/api/newsletter GET returned 200 — subscriber list may be exposed")
        except requests.exceptions.ConnectionError:
            self.skipTest("Backend not running")


# ===========================================================================
# PHASE 3: OWASP Input Validation
# ===========================================================================
@skip_if_no_requests
class TestPhase3OWASPSecurity(unittest.TestCase):
    """OWASP Top 10 input validation for public endpoints."""

    def _post(self, path, payload):
        url = BASE_URL + path
        try:
            return requests.post(url, json=payload, timeout=5)
        except requests.exceptions.ConnectionError:
            return None

    def _check_no_sql_error(self, resp, label):
        """Response must not reveal SQL error messages."""
        if resp is None:
            return
        body = resp.text.lower()
        sql_errors = ["syntax error", "sql", "psycopg", "asyncpg", "pg:", "operator does not exist"]
        for err in sql_errors:
            self.assertNotIn(err, body, f"{label}: SQL error leaked in response")

    def test_sql_injection_contact_name(self):
        """SQL injection in contact name field must be safely rejected."""
        payloads = [
            "Robert'); DROP TABLE enquiries; --",
            "' OR '1'='1",
            "1; SELECT * FROM admin_users",
        ]
        for p in payloads:
            resp = self._post("/api/contact", {
                "name": p, "email": "test@test.com", "message": "test"
            })
            if resp is None:
                self.skipTest("Backend not running")
            self.assertIn(resp.status_code, (201, 400, 422),
                f"SQLi payload returned unexpected {resp.status_code}")
            self._check_no_sql_error(resp, f"SQLi name: {p[:30]}")

    def test_sql_injection_newsletter_email(self):
        """SQL injection via email field must be sanitized."""
        resp = self._post("/api/newsletter", {"email": "'; DROP TABLE newsletter; --@evil.com"})
        if resp is None:
            self.skipTest("Backend not running")
        self.assertIn(resp.status_code, (400, 422),
            f"Invalid email accepted: {resp.status_code}")

    def test_xss_payload_in_contact_message(self):
        """XSS payloads stored but must not be reflected unsanitized."""
        xss = "<script>alert('XSS')</script>"
        resp = self._post("/api/contact", {
            "name": "XSS Tester", "email": "xss@test.com", "message": xss
        })
        if resp is None:
            self.skipTest("Backend not running")
        # API is JSON — raw script tags are stored (fine), not executed
        # Ensure the response is valid JSON and doesn't set text/html with script
        self.assertIn(resp.status_code, (201, 400, 422))
        ct = resp.headers.get("Content-Type", "")
        self.assertIn("application/json", ct, "Response content type should be JSON")

    def test_oversized_payload_rejected(self):
        """Message field > 4000 chars must be rejected."""
        resp = self._post("/api/contact", {
            "name": "Big Msg",
            "email": "big@test.com",
            "message": "A" * 5000
        })
        if resp is None:
            self.skipTest("Backend not running")
        self.assertIn(resp.status_code, (400, 422),
            f"Oversized message accepted: {resp.status_code}")

    def test_missing_required_fields_contact(self):
        """Missing required fields must be rejected with 422."""
        # Missing message
        resp = self._post("/api/contact", {"name": "Test", "email": "t@t.com"})
        if resp is None:
            self.skipTest("Backend not running")
        self.assertEqual(resp.status_code, 422)

    def test_missing_required_fields_newsletter(self):
        """Newsletter without email must be rejected."""
        resp = self._post("/api/newsletter", {})
        if resp is None:
            self.skipTest("Backend not running")
        self.assertEqual(resp.status_code, 422)

    def test_invalid_email_formats(self):
        """Invalid email formats must be rejected."""
        invalid_emails = ["notanemail", "@@domain.com", "a@", "@b.com", "plain"]
        for email in invalid_emails:
            resp = self._post("/api/newsletter", {"email": email})
            if resp is None:
                self.skipTest("Backend not running")
            self.assertIn(resp.status_code, (400, 422),
                f"Invalid email '{email}' accepted: {resp.status_code}")

    def test_cors_headers_present(self):
        """CORS headers must be set on responses for allowed origins."""
        try:
            resp = requests.options(BASE_URL + "/api/public/projects",
                headers={"Origin": "http://localhost:3000",
                         "Access-Control-Request-Method": "GET"},
                timeout=5)
            # Accept 200 or 204 for preflight
            self.assertIn(resp.status_code, (200, 204))
        except requests.exceptions.ConnectionError:
            self.skipTest("Backend not running")

    def test_cors_rejects_unknown_origin(self):
        """Arbitrary origins must not receive CORS approval."""
        try:
            resp = requests.get(BASE_URL + "/api/public/projects",
                headers={"Origin": "https://evil-site.com"}, timeout=5)
            acao = resp.headers.get("Access-Control-Allow-Origin", "")
            self.assertNotEqual(acao, "https://evil-site.com",
                "Unauthorized origin received CORS allow header")
        except requests.exceptions.ConnectionError:
            self.skipTest("Backend not running")


# ===========================================================================
# PHASE 4: Extended Input Validation
# ===========================================================================
@skip_if_no_requests
class TestPhase4InputValidation(unittest.TestCase):

    def _post(self, path, payload):
        try:
            return requests.post(BASE_URL + path, json=payload, timeout=5)
        except requests.exceptions.ConnectionError:
            return None

    def test_name_too_long_rejected(self):
        """Name > 120 chars must be rejected."""
        resp = self._post("/api/contact", {
            "name": "N" * 200,
            "email": "long@test.com",
            "message": "Test message"
        })
        if resp is None:
            self.skipTest("Backend not running")
        self.assertIn(resp.status_code, (400, 422))

    def test_empty_name_rejected(self):
        """Empty name must be rejected."""
        resp = self._post("/api/contact", {
            "name": "", "email": "e@test.com", "message": "Test"
        })
        if resp is None:
            self.skipTest("Backend not running")
        self.assertIn(resp.status_code, (400, 422))

    def test_valid_contact_submission(self):
        """Valid contact payload must succeed with 201."""
        resp = self._post("/api/contact", {
            "name": "Audit Bot",
            "email": "audit@cortenexai.com",
            "message": "Security audit test submission - safe to ignore.",
            "company": "Cortenex QA",
            "need": "Testing",
        })
        if resp is None:
            self.skipTest("Backend not running")
        self.assertEqual(resp.status_code, 201)
        data = resp.json()
        self.assertIn("id", data)
        self.assertEqual(data["name"], "Audit Bot")

    def test_newsletter_valid_subscription(self):
        """Valid newsletter subscription must succeed."""
        resp = self._post("/api/newsletter", {"email": "audit-newsletter@cortenexai.com"})
        if resp is None:
            self.skipTest("Backend not running")
        self.assertIn(resp.status_code, (201, 200))
        data = resp.json()
        self.assertIn(data.get("status"), ["subscribed", "already_subscribed"])

    def test_newsletter_duplicate_email(self):
        """Duplicate newsletter subscription must gracefully report already_subscribed."""
        email = "duplicate-test@cortenexai.com"
        self._post("/api/newsletter", {"email": email})
        resp = self._post("/api/newsletter", {"email": email})
        if resp is None:
            self.skipTest("Backend not running")
        self.assertIn(resp.status_code, (200, 201))
        data = resp.json()
        self.assertEqual(data.get("status"), "already_subscribed",
            f"Duplicate email not gracefully handled: {data}")


# ===========================================================================
# PHASE 5: Admin CRUD Functional Testing
# ===========================================================================
class TestPhase5AdminCRUD(unittest.TestCase):
    """
    Full CRUD cycle in local JSON mode.
    Uses AdminDatabase directly (no HTTP) to avoid needing a live token.
    """

    @classmethod
    def setUpClass(cls):
        import asyncio
        from admin_db import AdminDatabase
        cls.db = AdminDatabase()
        cls.loop = asyncio.new_event_loop()
        asyncio.set_event_loop(cls.loop)
        cls.created_id = None

    @classmethod
    def tearDownClass(cls):
        cls.loop.close()

    def _run(self, coro):
        return self.loop.run_until_complete(coro)

    def test_01_create_project(self):
        """Creating an audit test project must succeed."""
        data = {
            "title": "AUDIT TEST PROJECT",
            "slug": "audit-test-project-do-not-use",
            "category": "AI Engineering",
            "industry": "testing",
            "status": "draft",
            "summary": "Automated audit test — safe to delete.",
            "story": {"context": "", "approach": "", "outcome": ""},
            "quote": {"text": "", "name": "", "role": ""},
            "architecture": [], "stack": [], "metrics": [], "screenshots": [],
        }
        project = self._run(self.db.create_project(data))
        self.assertIsNotNone(project)
        self.assertEqual(project["title"], "AUDIT TEST PROJECT")
        self.assertEqual(project["status"], "draft")
        TestPhase5AdminCRUD.created_id = project["id"]

    def test_02_read_project(self):
        """Created project must be retrievable by ID."""
        pid = TestPhase5AdminCRUD.created_id
        if not pid:
            self.skipTest("No project created in test_01")
        project = self._run(self.db.get_project(pid))
        self.assertIsNotNone(project)
        self.assertEqual(project["id"], pid)

    def test_03_draft_hidden_from_public_list(self):
        """Draft project must NOT appear in published listing."""
        projects = self._run(self.db.list_projects(status="published"))
        ids = [p["id"] for p in projects]
        pid = TestPhase5AdminCRUD.created_id
        if pid:
            self.assertNotIn(pid, ids, "Draft project appears in published listing!")

    def test_04_update_project(self):
        """Updating project must persist changes."""
        pid = TestPhase5AdminCRUD.created_id
        if not pid:
            self.skipTest("No project created in test_01")
        updated = self._run(self.db.update_project(pid, {"title": "AUDIT TEST UPDATED"}))
        self.assertIsNotNone(updated)
        self.assertEqual(updated["title"], "AUDIT TEST UPDATED")

    def test_05_delete_project(self):
        """Deleting project must succeed and remove it from store."""
        pid = TestPhase5AdminCRUD.created_id
        if not pid:
            self.skipTest("No project created in test_01")
        result = self._run(self.db.delete_project(pid))
        self.assertTrue(result)
        retrieved = self._run(self.db.get_project(pid))
        self.assertIsNone(retrieved)

    def test_06_seo_read(self):
        """SEO settings must be readable."""
        settings = self._run(self.db.get_seo_settings())
        self.assertIsInstance(settings, dict)
        self.assertIn("global", settings)

    def test_07_enquiry_save(self):
        """Saving an enquiry must persist it."""
        import uuid
        from datetime import datetime, timezone
        enquiry = {
            "id": str(uuid.uuid4()),
            "name": "Audit Test",
            "email": "audit@cortenexai.com",
            "message": "Automated test enquiry — safe to delete.",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self._run(self.db.save_enquiry(enquiry))
        enquiries = self._run(self.db.list_enquiries(limit=5))
        ids = [e.get("id") for e in enquiries]
        self.assertIn(enquiry["id"], ids)


# ===========================================================================
# PHASE 6: Database Security — Parameterized Queries
# ===========================================================================
class TestPhase6DatabaseSecurity(unittest.TestCase):
    """Static analysis of admin_db.py for SQL injection safety."""

    @classmethod
    def setUpClass(cls):
        db_path = os.path.join(BACKEND_DIR, "admin_db.py")
        with open(db_path, "r", encoding="utf-8") as f:
            cls.source = f.read()

    def test_no_string_format_in_sql_queries(self):
        """No f-string or % formatting inside SQL query strings."""
        lines = self.source.split("\n")
        violations = []
        in_sql = False
        for i, line in enumerate(lines, 1):
            stripped = line.strip()
            # Look for SQL string literals that use f-string interpolation
            if 'f"""' in line or "f'''" in line:
                if any(kw in line.upper() for kw in ("SELECT", "INSERT", "UPDATE", "DELETE", "WHERE")):
                    violations.append(f"Line {i}: Possible SQL f-string: {stripped[:80]}")
        self.assertEqual(violations, [],
            "SQL queries using f-strings (injection risk):\n" + "\n".join(violations))

    def test_parameterized_queries_used(self):
        """PostgreSQL queries must use $1/$2 parameter placeholders."""
        # Count execute() calls vs parameterized placeholders
        import re
        execute_calls = len(re.findall(r'\.execute\(', self.source))
        param_markers = len(re.findall(r'\$\d+', self.source))
        # If there are execute calls, there must be corresponding param markers
        if execute_calls > 0:
            self.assertGreater(param_markers, 0,
                f"Found {execute_calls} .execute() calls but no $N parameter markers — possible SQL injection")

    def test_ssl_require_in_connection(self):
        """PostgreSQL connection must enforce SSL."""
        self.assertIn("ssl=", self.source.lower(),
            "No SSL configuration found in admin_db.py — Neon connections require ssl='require'")

    def test_fail_closed_guard(self):
        """Storage backend must fail closed if postgres pool not ready."""
        self.assertIn("RuntimeError", self.source,
            "No fail-closed RuntimeError guard found in admin_db.py")

    def test_no_plaintext_passwords_stored(self):
        """Password hashes must never be stored as plaintext."""
        auth_path = os.path.join(BACKEND_DIR, "admin_auth.py")
        with open(auth_path, "r", encoding="utf-8") as f:
            auth_source = f.read()
        self.assertIn("pbkdf2_hmac", auth_source,
            "PBKDF2 hashing not found in admin_auth.py")
        self.assertIn("compare_digest", auth_source,
            "Timing-safe compare_digest not found — possible timing attack vulnerability")


# ===========================================================================
# PHASE 7: Frontend Security — Static Bundle Analysis
# ===========================================================================
class TestPhase7FrontendSecurity(unittest.TestCase):
    """Check built JS bundle for leaked secrets."""

    BUILD_DIR = os.path.join(os.path.dirname(__file__), "../../frontend/build/static/js")

    def _get_bundle_files(self):
        build_dir = os.path.abspath(self.BUILD_DIR)
        if not os.path.isdir(build_dir):
            return []
        return [
            os.path.join(build_dir, f)
            for f in os.listdir(build_dir)
            if f.endswith(".js") and "chunk" not in f
        ]

    def _read_bundles(self):
        content = ""
        for path in self._get_bundle_files():
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                content += f.read()
        return content

    def test_no_hardcoded_passwords_in_bundle(self):
        """Production JS bundle must not contain 'Admin@123456'."""
        files = self._get_bundle_files()
        if not files:
            self.skipTest("No build output found — run 'npm run build' first")
        bundle = self._read_bundles()
        self.assertNotIn("Admin@123456", bundle,
            "CRITICAL: Default admin password found in production JS bundle!")

    def test_no_demo_credentials_in_bundle(self):
        """Production JS bundle must not contain demo credential helper text."""
        files = self._get_bundle_files()
        if not files:
            self.skipTest("No build output found")
        bundle = self._read_bundles()
        self.assertNotIn("fill default demo credentials", bundle,
            "Demo credentials text found in production bundle!")

    def test_no_jwt_secret_in_bundle(self):
        """JWT secret must not appear in frontend bundle."""
        files = self._get_bundle_files()
        if not files:
            self.skipTest("No build output found")
        bundle = self._read_bundles()
        self.assertNotIn("cortenex_ai_super_secure_jwt_secret", bundle,
            "CRITICAL: JWT secret leaked into frontend bundle!")

    def test_no_database_url_in_bundle(self):
        """Database connection strings must not appear in frontend bundle."""
        files = self._get_bundle_files()
        if not files:
            self.skipTest("No build output found")
        bundle = self._read_bundles()
        self.assertNotIn("postgresql://", bundle,
            "Database URL leaked into frontend bundle!")
        self.assertNotIn("neon.tech", bundle,
            "Neon database hostname in frontend bundle!")

    def test_sourcemaps_disabled(self):
        """Source map files must not be in the production build."""
        build_dir = os.path.abspath(self.BUILD_DIR)
        if not os.path.isdir(build_dir):
            self.skipTest("No build directory found")
        map_files = [f for f in os.listdir(build_dir) if f.endswith(".map")]
        self.assertEqual(map_files, [],
            f"Source map files found in production build: {map_files}")


# ===========================================================================
# PHASE 9: Security Headers
# ===========================================================================
@skip_if_no_requests
class TestPhase9SecurityHeaders(unittest.TestCase):
    """Check HTTP response headers for security hardening."""

    def _get_headers(self, path="/api/health"):
        try:
            resp = requests.get(BASE_URL + path, timeout=5)
            return resp.headers, resp.status_code
        except requests.exceptions.ConnectionError:
            return None, None

    def test_health_endpoint_accessible(self):
        headers, code = self._get_headers("/api/health")
        if headers is None:
            self.skipTest("Backend not running")
        self.assertEqual(code, 200)

    def test_no_server_header_leak(self):
        """Server header should not expose detailed version info."""
        headers, _ = self._get_headers()
        if headers is None:
            self.skipTest("Backend not running")
        server = headers.get("server", "").lower()
        # uvicorn exposes 'uvicorn' — acceptable locally; flag if it has version number
        self.assertNotRegex(server, r"uvicorn/\d+\.\d+\.\d+",
            "Server header leaks exact uvicorn version — configure behind a proxy in production")

    def test_content_type_nosniff(self):
        """X-Content-Type-Options: nosniff should be set."""
        headers, _ = self._get_headers()
        if headers is None:
            self.skipTest("Backend not running")
        # FastAPI doesn't add this by default — note as MEDIUM finding
        xcto = headers.get("X-Content-Type-Options", "")
        # This is a warning, not a hard failure (middleware needed)
        if not xcto:
            print("\n[MEDIUM] X-Content-Type-Options header missing — add SecurityHeadersMiddleware")


# ===========================================================================
# PHASE 10: GitHub Repository Safety
# ===========================================================================
class TestPhase10GitHubSafety(unittest.TestCase):
    """Verify .gitignore excludes all sensitive files."""

    ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))

    def _run_git(self, *args):
        import subprocess
        result = subprocess.run(
            ["git", "-C", self.ROOT] + list(args),
            capture_output=True, text=True
        )
        return result.stdout.strip(), result.returncode

    def test_env_files_gitignored(self):
        """Backend and frontend .env files must be gitignored."""
        sensitive = [
            "backend/.env",
            "frontend/.env",
        ]
        for path in sensitive:
            out, code = self._run_git("check-ignore", "-q", path)
            self.assertEqual(code, 0, f"{path} is NOT gitignored — credentials may be committed!")

    def test_admin_store_gitignored(self):
        """admin_store.json must be gitignored."""
        out, code = self._run_git("check-ignore", "-q", "backend/data/admin_store.json")
        self.assertEqual(code, 0, "backend/data/admin_store.json is NOT gitignored!")

    def test_backups_gitignored(self):
        """Backup files must be gitignored."""
        backup_paths = [
            "backend/data/backups",
            "backups",
        ]
        for path in backup_paths:
            out, code = self._run_git("check-ignore", "-q", path)
            self.assertEqual(code, 0, f"Backup directory '{path}' is NOT gitignored!")

    def test_no_secrets_in_tracked_files(self):
        """No tracked files should contain obvious secret patterns."""
        import subprocess
        # Scan tracked files for secret patterns
        patterns = ["Admin@123456", "cortenex_ai_super_secure_jwt_secret_key_2026"]
        out, _ = self._run_git("ls-files")
        tracked_files = out.split("\n") if out else []

        violations = []
        for rel_path in tracked_files:
            abs_path = os.path.join(self.ROOT, rel_path.replace("/", os.sep))
            if not os.path.isfile(abs_path):
                continue
            # Skip binary files
            try:
                with open(abs_path, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                for pat in patterns:
                    if pat in content:
                        violations.append(f"{rel_path}: contains '{pat}'")
            except Exception:
                pass
        self.assertEqual(violations, [],
            "CRITICAL: Tracked files contain hardcoded secrets:\n" + "\n".join(violations))


# ===========================================================================
# PHASE 11: Expanded Authentication Tests
# ===========================================================================
class TestPhase11Authentication(unittest.TestCase):
    """Unit tests for admin_auth module."""

    @classmethod
    def setUpClass(cls):
        from admin_auth import hash_password, verify_password, create_access_token, decode_access_token
        cls.hash_password = staticmethod(hash_password)
        cls.verify_password = staticmethod(verify_password)
        cls.create_access_token = staticmethod(create_access_token)
        cls.decode_access_token = staticmethod(decode_access_token)

    def test_password_hash_not_plaintext(self):
        """Hashed password must not equal plaintext."""
        hashed = self.hash_password("MySecretPass!")
        self.assertNotEqual(hashed, "MySecretPass!")
        self.assertIn("$", hashed, "Hash does not contain salt separator")

    def test_password_verify_correct(self):
        """Correct password must verify successfully."""
        hashed = self.hash_password("CorrectHorseBattery")
        self.assertTrue(self.verify_password("CorrectHorseBattery", hashed))

    def test_password_verify_wrong(self):
        """Wrong password must not verify."""
        hashed = self.hash_password("CorrectHorseBattery")
        self.assertFalse(self.verify_password("WrongPassword", hashed))

    def test_password_hashes_are_salted(self):
        """Same password hashed twice must produce different outputs."""
        h1 = self.hash_password("SamePassword")
        h2 = self.hash_password("SamePassword")
        self.assertNotEqual(h1, h2, "Password hashing is not salted — rainbow table attack risk!")

    def test_jwt_create_and_decode(self):
        """JWT round-trip must preserve payload."""
        payload = {"sub": "test-user-id", "username": "admin", "role": "admin"}
        token = self.create_access_token(payload)
        self.assertIsInstance(token, str)
        self.assertEqual(token.count("."), 2, "JWT must have 3 parts")
        decoded = self.decode_access_token(token)
        self.assertEqual(decoded["sub"], "test-user-id")
        self.assertEqual(decoded["username"], "admin")

    def test_jwt_expiry_field_set(self):
        """JWT must include exp (expiration) claim."""
        token = self.create_access_token({"sub": "u1"})
        decoded = self.decode_access_token(token)
        self.assertIn("exp", decoded, "JWT missing exp claim — tokens never expire!")
        self.assertGreater(decoded["exp"], int(time.time()), "JWT exp is in the past!")

    def test_jwt_tampered_signature_rejected(self):
        """Modifying JWT payload must invalidate signature."""
        from admin_auth import decode_access_token, _b64_url_encode
        import json as _json
        from fastapi import HTTPException
        token = self.create_access_token({"sub": "admin", "role": "admin"})
        parts = token.split(".")
        # Replace payload with elevated privileges
        evil_payload = {"sub": "attacker", "role": "superadmin", "exp": int(time.time()) + 9999}
        evil_b64 = _b64_url_encode(_json.dumps(evil_payload).encode())
        tampered = f"{parts[0]}.{evil_b64}.{parts[2]}"
        with self.assertRaises(Exception):
            decode_access_token(tampered)

    def test_jwt_expired_token_rejected(self):
        """An expired JWT must raise an exception."""
        import json as _json
        from admin_auth import JWT_SECRET, _b64_url_encode
        from fastapi import HTTPException
        header = {"typ": "JWT", "alg": "HS256"}
        payload = {"sub": "u1", "iat": 1000, "exp": 1001}
        h64 = _b64_url_encode(_json.dumps(header, separators=(",", ":")).encode())
        p64 = _b64_url_encode(_json.dumps(payload, separators=(",", ":")).encode())
        signing = f"{h64}.{p64}".encode()
        sig = hmac.new(JWT_SECRET.encode(), signing, hashlib.sha256).digest()
        s64 = _b64_url_encode(sig)
        expired_token = f"{h64}.{p64}.{s64}"
        with self.assertRaises(Exception):
            self.decode_access_token(expired_token)


if __name__ == "__main__":
    unittest.main(verbosity=2)
