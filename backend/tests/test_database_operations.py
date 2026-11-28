"""
Cortenex AI — Database Operations Test Suite (Standard Library unittest)

Tests every AdminDatabase operation across:
1. Row converters and JSONB deserialization
2. PostgreSQL storage mode (mocked asyncpg pool and connection)
3. Fail-closed safeguard (no silent fallbacks when in postgres mode)
4. JSON storage mode (local and rollback mode)
"""

import sys
import os
import json
import asyncio
import unittest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime, timezone
from pathlib import Path

# Add backend directory to sys.path
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from admin_db import (
    AdminDatabase,
    _row_to_project,
    _row_to_user,
    _row_to_seo,
    _row_to_enquiry,
    normalize_project,
    DEFAULT_SEO_SETTINGS,
)


class TestRowConverters(unittest.TestCase):
    def test_row_to_user_conversion(self):
        now = datetime.now(timezone.utc)
        mock_row = {
            "id": "admin-1",
            "username": "admin",
            "email": "admin@cortenexai.com",
            "password_hash": "salt$hashedvalue",
            "role": "superadmin",
            "created_at": now,
            "updated_at": now,
        }
        user = _row_to_user(mock_row)
        self.assertEqual(user["id"], "admin-1")
        self.assertEqual(user["username"], "admin")
        self.assertEqual(user["email"], "admin@cortenexai.com")
        self.assertEqual(user["password_hash"], "salt$hashedvalue")
        self.assertIsInstance(user["created_at"], str)
        self.assertIsInstance(user["updated_at"], str)

    def test_row_to_project_jsonb_parsing(self):
        mock_row = {
            "id": "proj-1",
            "slug": "ai-ops",
            "title": "AI Ops Platform",
            "category": "AI Automation",
            "status": "published",
            "metrics": '[["99.9%", "Uptime", "SLA verified"]]',
            "stack": '["Python", "FastAPI", "React"]',
            "architecture": '[["Data Ingestion", "Kafka streaming pipeline"]]',
            "screenshots": '[{"url": "https://img.com/1.png", "caption": "Dashboard"}]',
            "story": '{"context": "Slow processing", "approach": "Built automated engine", "outcome": "10x speed"}',
            "quote": '{"text": "Incredible results", "name": "CTO", "role": "Client"}',
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc),
            "display_order": 1,
        }
        proj = _row_to_project(mock_row)
        self.assertEqual(proj["id"], "proj-1")
        self.assertEqual(proj["slug"], "ai-ops")
        self.assertEqual(proj["metrics"], [["99.9%", "Uptime", "SLA verified"]])
        self.assertEqual(proj["stack"], ["Python", "FastAPI", "React"])
        self.assertEqual(proj["architecture"], [["Data Ingestion", "Kafka streaming pipeline"]])
        self.assertEqual(proj["story"]["outcome"], "10x speed")
        self.assertEqual(proj["quote"]["name"], "CTO")

    def test_row_to_seo_parsing(self):
        mock_row = {
            "id": "current",
            "global": json.dumps({"website_name": "Cortenex AI", "canonical_domain": "https://cortenexai.com"}),
            "pages": json.dumps({"home": {"title": "Homepage Title"}}),
            "updated_at": datetime.now(timezone.utc),
        }
        seo = _row_to_seo(mock_row)
        self.assertEqual(seo["global"]["canonical_domain"], "https://cortenexai.com")
        self.assertEqual(seo["pages"]["home"]["title"], "Homepage Title")


class TestPostgresStorageMode(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.db = AdminDatabase()
        self.db.storage_mode = "postgres"

        pool = MagicMock()
        conn = AsyncMock()

        cm = AsyncMock()
        cm.__aenter__.return_value = conn
        cm.__aexit__.return_value = None
        pool.acquire.return_value = cm

        self.db.pg_pool = pool
        self.db._mock_conn = conn

    async def test_postgres_get_admin_user_by_username(self):
        self.db._mock_conn.fetchrow.return_value = {
            "id": "admin-1",
            "username": "admin",
            "email": "admin@cortenexai.com",
            "password_hash": "salt$hashedvalue",
            "role": "superadmin",
            "created_at": datetime.now(timezone.utc),
            "updated_at": None,
        }
        user = await self.db.get_admin_user_by_username("admin")
        self.assertIsNotNone(user)
        self.assertEqual(user["username"], "admin")
        self.assertEqual(user["password_hash"], "salt$hashedvalue")

        self.db._mock_conn.fetchrow.assert_called_once()
        args, _ = self.db._mock_conn.fetchrow.call_args
        self.assertIn("FROM admin_users WHERE lower(username)", args[0])
        self.assertEqual(args[1], "admin")

    async def test_postgres_list_projects_with_filters(self):
        self.db._mock_conn.fetch.return_value = [
            {
                "id": "proj-1",
                "slug": "project-one",
                "title": "Project One",
                "category": "Vision",
                "status": "published",
                "display_order": 0,
                "metrics": "[]",
                "stack": "[]",
                "architecture": "[]",
                "screenshots": "[]",
                "story": "{}",
                "quote": "{}",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc),
            }
        ]
        projects = await self.db.list_projects(status="published", category="Vision")
        self.assertEqual(len(projects), 1)
        self.assertEqual(projects[0]["slug"], "project-one")

        args, _ = self.db._mock_conn.fetch.call_args
        self.assertIn("status = $1", args[0])
        self.assertIn("category = $2", args[0])
        self.assertIn("ORDER BY display_order ASC", args[0])

    async def test_postgres_create_project_serializes_jsonb(self):
        now = datetime.now(timezone.utc)
        self.db._mock_conn.fetchrow.return_value = {
            "id": "proj-new",
            "slug": "new-pipeline",
            "title": "New Pipeline",
            "category": "Engineering",
            "status": "published",
            "display_order": 1,
            "metrics": '[["10x", "Speed", "Benchmarked"]]',
            "stack": '["Rust", "FastAPI"]',
            "architecture": "[]",
            "screenshots": "[]",
            "story": '{"outcome": "Complete"}',
            "quote": "{}",
            "created_at": now,
            "updated_at": now,
        }

        created = await self.db.create_project({
            "title": "New Pipeline",
            "slug": "new-pipeline",
            "category": "Engineering",
            "status": "published",
            "metrics": [["10x", "Speed", "Benchmarked"]],
            "stack": ["Rust", "FastAPI"],
            "story": {"outcome": "Complete"}
        })

        self.assertEqual(created["slug"], "new-pipeline")
        self.assertEqual(created["metrics"], [["10x", "Speed", "Benchmarked"]])

        args, _ = self.db._mock_conn.fetchrow.call_args
        self.assertIn("INSERT INTO admin_projects", args[0])
        self.assertEqual(json.loads(args[16]), [["10x", "Speed", "Benchmarked"]])
        self.assertEqual(json.loads(args[17]), ["Rust", "FastAPI"])

    async def test_postgres_delete_project(self):
        self.db._mock_conn.execute.return_value = "DELETE 1"
        success = await self.db.delete_project("proj-to-delete")
        self.assertTrue(success)
        args, _ = self.db._mock_conn.execute.call_args
        self.assertIn("DELETE FROM admin_projects WHERE id = $1 OR slug = $1", args[0])
        self.assertEqual(args[1], "proj-to-delete")

    async def test_postgres_get_overview_metrics(self):
        self.db._mock_conn.fetchrow.return_value = {
            "total": 13,
            "published": 12,
            "drafts": 1,
            "categories_count": 4
        }
        metrics = await self.db.get_overview_metrics()
        self.assertEqual(metrics["total_projects"], 13)
        self.assertEqual(metrics["published_projects"], 12)
        self.assertEqual(metrics["draft_projects"], 1)
        self.assertEqual(metrics["database_driver"], "Neon PostgreSQL (asyncpg)")

    async def test_postgres_seo_settings_read_and_update(self):
        self.db._mock_conn.fetchrow.return_value = {
            "global": json.dumps({"canonical_domain": "https://cortenexai.com"}),
            "pages": json.dumps({"home": {"title": "Title"}}),
            "updated_at": datetime.now(timezone.utc)
        }
        seo = await self.db.get_seo_settings()
        self.assertEqual(seo["global"]["canonical_domain"], "https://cortenexai.com")

        self.db._mock_conn.fetchrow.return_value = {
            "global": json.dumps({"canonical_domain": "https://cortenexai.com", "website_name": "Updated"}),
            "pages": json.dumps({"home": {"title": "Title"}}),
            "updated_at": datetime.now(timezone.utc)
        }
        updated = await self.db.update_seo_settings({"global": {"website_name": "Updated"}})
        self.assertEqual(updated["global"]["website_name"], "Updated")

    async def test_postgres_contact_enquiry_and_newsletter(self):
        doc = {
            "name": "Alex Smith",
            "email": "alex@enterprise.com",
            "company": "Enterprise Co",
            "message": "We need custom AI automation."
        }
        res = await self.db.save_enquiry(doc)
        self.assertEqual(res["name"], "Alex Smith")
        self.assertIn("id", res)
        self.assertIn("created_at", res)
        self.db._mock_conn.execute.assert_called()

        self.db._mock_conn.fetchval.return_value = None
        sub_res = await self.db.save_newsletter("new@company.com")
        self.assertEqual(sub_res["status"], "subscribed")

        self.db._mock_conn.fetchval.return_value = "existing-uuid"
        dup_res = await self.db.save_newsletter("new@company.com")
        self.assertEqual(dup_res["status"], "already_subscribed")


class TestFailClosedSafeguards(unittest.IsolatedAsyncioTestCase):
    async def test_postgres_uninitialized_pool_raises_runtime_error(self):
        db = AdminDatabase()
        db.storage_mode = "postgres"
        db.pg_pool = None

        with self.assertRaises(RuntimeError) as ctx:
            await db.get_admin_user_by_username("admin")
        self.assertIn("PostgreSQL storage enabled but database pool is uninitialized", str(ctx.exception))

        with self.assertRaises(RuntimeError) as ctx:
            await db.create_project({"title": "Test Project"})
        self.assertIn("PostgreSQL storage enabled but database pool is uninitialized", str(ctx.exception))

        with self.assertRaises(RuntimeError) as ctx:
            await db.save_enquiry({"name": "Test", "email": "test@test.com", "message": "Hi"})
        self.assertIn("PostgreSQL storage enabled but database pool is uninitialized", str(ctx.exception))


class TestJsonStorageMode(unittest.IsolatedAsyncioTestCase):
    async def test_json_storage_mode_read_operations(self):
        db = AdminDatabase()
        db.storage_mode = "json"

        admin = await db.get_admin_user_by_username("admin")
        self.assertIsNotNone(admin)
        self.assertEqual(admin["username"], "admin")
        self.assertIn("password_hash", admin)

        projects = await db.list_projects()
        self.assertEqual(len(projects), 13)
        published = await db.list_projects(status="published")
        self.assertEqual(len(published), 12)
        drafts = await db.list_projects(status="draft")
        self.assertEqual(len(drafts), 1)

        seo = await db.get_seo_settings()
        self.assertEqual(seo["global"]["canonical_domain"], "https://cortenexai.com")


if __name__ == "__main__":
    unittest.main()
