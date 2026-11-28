"""
Cortenex AI — Phase 8 Stress Test (Locust)
Local load test ONLY — never run against Render/Neon/Hostinger production.

Install: pip install locust
Run: locust -f backend/tests/locustfile.py --host http://127.0.0.1:8000 --headless -u 50 -r 10 --run-time 60s
"""

from locust import HttpUser, task, between


class PublicApiUser(HttpUser):
    """Simulates a public site visitor."""
    wait_time = between(0.5, 2.0)

    @task(5)
    def get_public_projects(self):
        self.client.get("/api/public/projects", name="/api/public/projects")

    @task(2)
    def get_public_seo(self):
        self.client.get("/api/public/seo", name="/api/public/seo")

    @task(1)
    def get_sitemap(self):
        self.client.get("/sitemap.xml", name="/sitemap.xml")

    @task(1)
    def get_health(self):
        self.client.get("/api/health", name="/api/health")

    @task(1)
    def get_project_by_slug(self):
        # Use a known published slug for load test
        self.client.get("/api/public/projects/unknown-slug-load-test",
                        name="/api/public/projects/{slug}", catch_response=True)


class ContactSubmissionUser(HttpUser):
    """Simulates a visitor submitting the contact form."""
    wait_time = between(2.0, 5.0)

    @task
    def submit_contact(self):
        self.client.post("/api/contact", json={
            "name": "Load Test User",
            "email": "loadtest@cortenexai.com",
            "message": "This is an automated load test submission. Safe to discard.",
            "need": "AI Testing",
        }, name="/api/contact POST")

    @task
    def subscribe_newsletter(self):
        import random
        email = f"loadtest-{random.randint(1, 10000)}@cortenexai.com"
        self.client.post("/api/newsletter", json={"email": email},
                         name="/api/newsletter POST")

