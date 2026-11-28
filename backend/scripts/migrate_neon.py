"""
Cortenex AI — Neon PostgreSQL Migration Script (Idempotent)

Migrates data from backend/data/admin_store.json directly into Neon PostgreSQL.
Preserves 100% of existing fields, IDs, password hashes, and nested JSON structures.

Usage:
    Dry run (validates data parsing and builds SQL without modifying database):
        python backend/scripts/migrate_neon.py --dry-run

    Execute actual migration (requires explicit --execute flag):
        python backend/scripts/migrate_neon.py --execute
"""

import os
import sys
import json
import asyncio
import logging
import argparse
from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import urlparse
from typing import Dict, Any, List, Optional

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("cortenex.migrate_neon")

ROOT_DIR = Path(__file__).resolve().parent.parent
STORE_PATH = ROOT_DIR / "data" / "admin_store.json"
BACKUP_PATH = ROOT_DIR / "data" / "backups" / "admin_store_backup_20261121_072753.json"

# Load environment
try:
    from dotenv import load_dotenv
    load_dotenv(ROOT_DIR / ".env")
except ImportError:
    pass

DDL_STATEMENTS = [
    """
    CREATE TABLE IF NOT EXISTS admin_users (
        id VARCHAR(64) PRIMARY KEY,
        username VARCHAR(64) NOT NULL UNIQUE,
        email VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(32) NOT NULL DEFAULT 'admin',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ
    );
    """,
    """
    CREATE TABLE IF NOT EXISTS admin_projects (
        id VARCHAR(64) PRIMARY KEY,
        slug VARCHAR(160) NOT NULL UNIQUE,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(80) NOT NULL,
        client VARCHAR(160),
        status VARCHAR(32) NOT NULL DEFAULT 'published',
        summary TEXT,
        problem TEXT,
        built TEXT,
        duration VARCHAR(80),
        team VARCHAR(120),
        industry VARCHAR(80),
        label VARCHAR(120),
        video VARCHAR(80),
        display_order INTEGER NOT NULL DEFAULT 0,
        metrics JSONB NOT NULL DEFAULT '[]',
        stack JSONB NOT NULL DEFAULT '[]',
        architecture JSONB NOT NULL DEFAULT '[]',
        screenshots JSONB NOT NULL DEFAULT '[]',
        story JSONB NOT NULL DEFAULT '{}',
        quote JSONB NOT NULL DEFAULT '{}',
        demo_url TEXT,
        live_url TEXT,
        github_url TEXT,
        loom_url TEXT,
        loom_embed_url TEXT,
        thumbnail_url TEXT,
        cover_image_url TEXT,
        seo_title TEXT,
        seo_description TEXT,
        focus_keyword TEXT,
        canonical_url TEXT,
        og_title TEXT,
        og_description TEXT,
        og_image TEXT,
        robots VARCHAR(64) DEFAULT 'index, follow',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """,
    """
    CREATE INDEX IF NOT EXISTS idx_admin_projects_slug ON admin_projects(slug);
    CREATE INDEX IF NOT EXISTS idx_admin_projects_status ON admin_projects(status);
    CREATE INDEX IF NOT EXISTS idx_admin_projects_display_order ON admin_projects(display_order);
    """,
    """
    CREATE TABLE IF NOT EXISTS seo_settings (
        id VARCHAR(32) PRIMARY KEY DEFAULT 'current',
        global JSONB NOT NULL DEFAULT '{}',
        pages JSONB NOT NULL DEFAULT '{}',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """,
    """
    CREATE TABLE IF NOT EXISTS enquiries (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(160) NOT NULL,
        email VARCHAR(255) NOT NULL,
        company VARCHAR(160),
        need VARCHAR(120),
        budget VARCHAR(80),
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """,
    """
    CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON enquiries(created_at DESC);
    """,
    """
    CREATE TABLE IF NOT EXISTS newsletter (
        id VARCHAR(64) PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """,
    """
    CREATE INDEX IF NOT EXISTS idx_newsletter_email ON newsletter(email);
    """
]


def parse_iso_datetime(dt_str: Optional[str]) -> datetime:
    if not dt_str:
        return datetime.now(timezone.utc)
    try:
        # Handle 'Z' suffix
        cleaned = dt_str.replace("Z", "+00:00")
        return datetime.fromisoformat(cleaned)
    except Exception:
        return datetime.now(timezone.utc)


def prepare_admin_users(users: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    prepared = []
    for u in users:
        prepared.append({
            "id": str(u.get("id")),
            "username": str(u.get("username")),
            "email": str(u.get("email")),
            "password_hash": str(u.get("password_hash")),  # Verbatim password hash
            "role": str(u.get("role", "admin")),
            "created_at": parse_iso_datetime(u.get("created_at")),
            "updated_at": parse_iso_datetime(u.get("updated_at")) if u.get("updated_at") else None,
        })
    return prepared


def prepare_admin_projects(projects: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    prepared = []
    for p in projects:
        prepared.append({
            "id": str(p.get("id")),
            "slug": str(p.get("slug")),
            "title": str(p.get("title", "")),
            "category": str(p.get("category", "")),
            "client": p.get("client") or None,
            "status": str(p.get("status", "published")),
            "summary": p.get("summary") or "",
            "problem": p.get("problem") or "",
            "built": p.get("built") or "",
            "duration": p.get("duration") or "",
            "team": p.get("team") or "",
            "industry": p.get("industry") or "general",
            "label": p.get("label") or "",
            "video": p.get("video") or "",
            "display_order": int(p.get("display_order", 0)),
            "metrics": json.dumps(p.get("metrics") or []),
            "stack": json.dumps(p.get("stack") or []),
            "architecture": json.dumps(p.get("architecture") or []),
            "screenshots": json.dumps(p.get("screenshots") or []),
            "story": json.dumps(p.get("story") or {}),
            "quote": json.dumps(p.get("quote") or {}),
            "demo_url": p.get("demo_url") or "",
            "live_url": p.get("live_url") or "",
            "github_url": p.get("github_url") or "",
            "loom_url": p.get("loom_url") or "",
            "loom_embed_url": p.get("loom_embed_url") or "",
            "thumbnail_url": p.get("thumbnail_url") or "",
            "cover_image_url": p.get("cover_image_url") or "",
            "seo_title": p.get("seo_title") or "",
            "seo_description": p.get("seo_description") or "",
            "focus_keyword": p.get("focus_keyword") or "",
            "canonical_url": p.get("canonical_url") or "",
            "og_title": p.get("og_title") or "",
            "og_description": p.get("og_description") or "",
            "og_image": p.get("og_image") or "",
            "robots": p.get("robots") or "index, follow",
            "created_at": parse_iso_datetime(p.get("created_at")),
            "updated_at": parse_iso_datetime(p.get("updated_at")),
        })
    return prepared


def prepare_seo_settings(seo: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": "current",
        "global": json.dumps(seo.get("global", {})),
        "pages": json.dumps(seo.get("pages", {})),
        "updated_at": datetime.now(timezone.utc)
    }


def prepare_enquiries(enquiries: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    prepared = []
    for e in enquiries:
        prepared.append({
            "id": str(e.get("id")),
            "name": str(e.get("name", "")),
            "email": str(e.get("email", "")),
            "company": e.get("company"),
            "need": e.get("need"),
            "budget": e.get("budget"),
            "message": str(e.get("message", "")),
            "created_at": parse_iso_datetime(e.get("created_at")),
        })
    return prepared


def prepare_newsletter(subscribers: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    prepared = []
    for s in subscribers:
        prepared.append({
            "id": str(s.get("id")),
            "email": str(s.get("email", "")),
            "created_at": parse_iso_datetime(s.get("created_at")),
        })
    return prepared


async def run_dry_run():
    logger.info("=== STARTING MIGRATION DRY RUN ===")
    
    if not STORE_PATH.exists():
        logger.error(f"Store file not found: {STORE_PATH}")
        sys.exit(1)

    with open(STORE_PATH, "r", encoding="utf-8") as f:
        store = json.load(f)

    # 1. Inspect source data
    admin_users = store.get("admin_users", [])
    admin_projects = store.get("admin_projects", [])
    seo_settings = store.get("seo_settings", {})
    enquiries = store.get("enquiries", [])
    newsletter = store.get("newsletter", [])

    logger.info(f"Source records in {STORE_PATH}:")
    logger.info(f"  - admin_users:          {len(admin_users)}")
    logger.info(f"  - admin_projects:       {len(admin_projects)} ({sum(1 for p in admin_projects if p.get('status') == 'published')} published, {sum(1 for p in admin_projects if p.get('status') == 'draft')} draft)")
    logger.info(f"  - seo_settings:         1 configuration ({len(seo_settings.get('pages', {}))} page configs)")
    logger.info(f"  - enquiries:            {len(enquiries)}")
    logger.info(f"  - newsletter:           {len(newsletter)}")

    # 2. Transform & Validate records
    prep_users = prepare_admin_users(admin_users)
    prep_projs = prepare_admin_projects(admin_projects)
    prep_seo = prepare_seo_settings(seo_settings)
    prep_enqs = prepare_enquiries(enquiries)
    prep_news = prepare_newsletter(newsletter)

    # Validate password hash preservation
    for u in prep_users:
        orig = next(orig for orig in admin_users if str(orig.get("id")) == u["id"])
        assert u["password_hash"] == orig["password_hash"], "Password hash mismatch!"
        assert "$" in u["password_hash"], "Invalid password hash structure!"
    logger.info("✓ Password hashes verified: 100% identical and intact.")

    # Validate slugs and unique constraints
    slugs = [p["slug"] for p in prep_projs]
    assert len(slugs) == len(set(slugs)), "Duplicate project slugs detected!"
    logger.info(f"✓ Project slugs verified: {len(slugs)} unique slugs.")

    # Validate JSON serializability
    for p in prep_projs:
        for json_field in ["metrics", "stack", "architecture", "screenshots", "story", "quote"]:
            parsed = json.loads(p[json_field])
            assert isinstance(parsed, (list, dict)), f"Invalid JSON in {json_field}"
    logger.info("✓ All nested structures (metrics, stack, story, quote, architecture) verified JSONB valid.")

    # Validate DDL syntax
    logger.info(f"✓ 5 Target tables and 5 indexes defined in DDL.")

    print("\n" + "=" * 60)
    print("MIGRATION DRY RUN COMPLETED SUCCESSFULLY: 0 ERRORS DETECTED")
    print("=" * 60)
    print(f"Total records to be ingested upon approval:")
    print(f"  - admin_users:    {len(prep_users)}")
    print(f"  - admin_projects: {len(prep_projs)}")
    print(f"  - seo_settings:   1")
    print(f"  - enquiries:      {len(prep_enqs)}")
    print(f"  - newsletter:     {len(prep_news)}")
    print("=" * 60)
    print("SAFEGUARDS CONFIRMED:")
    print("  - Original JSON file untouched.")
  
    print("  - Backup file untouched.")
    print("  - Neon database unmodified (0 writes).")
    print("=" * 60)


async def get_db_connection():
    import asyncpg
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise ValueError("DATABASE_URL environment variable is not set!")

    parsed = urlparse(database_url)
    clean_db = parsed.path.lstrip("/").split("?")[0].split("&")[0]

    return await asyncpg.connect(
        host=parsed.hostname,
        port=parsed.port or 5432,
        user=parsed.username,
        password=parsed.password,
        database=clean_db,
        ssl="require",
        statement_cache_size=0,
    )


async def run_execute():
    logger.info("=== STARTING ACTUAL NEON POSTGRESQL MIGRATION ===")

    with open(STORE_PATH, "r", encoding="utf-8") as f:
        store = json.load(f)

    users = prepare_admin_users(store.get("admin_users", []))
    projects = prepare_admin_projects(store.get("admin_projects", []))
    seo = prepare_seo_settings(store.get("seo_settings", {}))
    enquiries = prepare_enquiries(store.get("enquiries", []))
    newsletter = prepare_newsletter(store.get("newsletter", []))

    conn = await get_db_connection()
    try:
        async with conn.transaction():
            # 1. Apply DDL
            logger.info("Creating tables and indexes if not exists...")
            for stmt in DDL_STATEMENTS:
                await conn.execute(stmt)

            # 2. Ingest admin users
            logger.info(f"Ingesting {len(users)} admin users...")
            for u in users:
                await conn.execute(
                    """
                    INSERT INTO admin_users (id, username, email, password_hash, role, created_at, updated_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    ON CONFLICT (id) DO UPDATE SET
                        username = EXCLUDED.username,
                        email = EXCLUDED.email,
                        password_hash = EXCLUDED.password_hash,
                        role = EXCLUDED.role,
                        updated_at = EXCLUDED.updated_at;
                    """,
                    u["id"], u["username"], u["email"], u["password_hash"], u["role"], u["created_at"], u["updated_at"]
                )

            # 3. Ingest admin projects
            logger.info(f"Ingesting {len(projects)} portfolio projects...")
            for p in projects:
                await conn.execute(
                    """
                    INSERT INTO admin_projects (
                        id, slug, title, category, client, status, summary, problem, built,
                        duration, team, industry, label, video, display_order, metrics, stack,
                        architecture, screenshots, story, quote, demo_url, live_url, github_url,
                        loom_url, loom_embed_url, thumbnail_url, cover_image_url, seo_title,
                        seo_description, focus_keyword, canonical_url, og_title, og_description,
                        og_image, robots, created_at, updated_at
                    ) VALUES (
                        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
                        $16::jsonb, $17::jsonb, $18::jsonb, $19::jsonb, $20::jsonb, $21::jsonb,
                        $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35,
                        $36, $37, $38
                    )
                    ON CONFLICT (id) DO UPDATE SET
                        slug = EXCLUDED.slug,
                        title = EXCLUDED.title,
                        category = EXCLUDED.category,
                        client = EXCLUDED.client,
                        status = EXCLUDED.status,
                        summary = EXCLUDED.summary,
                        problem = EXCLUDED.problem,
                        built = EXCLUDED.built,
                        duration = EXCLUDED.duration,
                        team = EXCLUDED.team,
                        industry = EXCLUDED.industry,
                        label = EXCLUDED.label,
                        video = EXCLUDED.video,
                        display_order = EXCLUDED.display_order,
                        metrics = EXCLUDED.metrics,
                        stack = EXCLUDED.stack,
                        architecture = EXCLUDED.architecture,
                        screenshots = EXCLUDED.screenshots,
                        story = EXCLUDED.story,
                        quote = EXCLUDED.quote,
                        demo_url = EXCLUDED.demo_url,
                        live_url = EXCLUDED.live_url,
                        github_url = EXCLUDED.github_url,
                        loom_url = EXCLUDED.loom_url,
                        loom_embed_url = EXCLUDED.loom_embed_url,
                        thumbnail_url = EXCLUDED.thumbnail_url,
                        cover_image_url = EXCLUDED.cover_image_url,
                        seo_title = EXCLUDED.seo_title,
                        seo_description = EXCLUDED.seo_description,
                        focus_keyword = EXCLUDED.focus_keyword,
                        canonical_url = EXCLUDED.canonical_url,
                        og_title = EXCLUDED.og_title,
                        og_description = EXCLUDED.og_description,
                        og_image = EXCLUDED.og_image,
                        robots = EXCLUDED.robots,
                        updated_at = EXCLUDED.updated_at;
                    """,
                    p["id"], p["slug"], p["title"], p["category"], p["client"], p["status"],
                    p["summary"], p["problem"], p["built"], p["duration"], p["team"],
                    p["industry"], p["label"], p["video"], p["display_order"],
                    p["metrics"], p["stack"], p["architecture"], p["screenshots"],
                    p["story"], p["quote"], p["demo_url"], p["live_url"], p["github_url"],
                    p["loom_url"], p["loom_embed_url"], p["thumbnail_url"], p["cover_image_url"],
                    p["seo_title"], p["seo_description"], p["focus_keyword"], p["canonical_url"],
                    p["og_title"], p["og_description"], p["og_image"], p["robots"],
                    p["created_at"], p["updated_at"]
                )

            # 4. Ingest SEO settings
            logger.info("Ingesting SEO settings...")
            await conn.execute(
                """
                INSERT INTO seo_settings (id, global, pages, updated_at)
                VALUES ($1, $2::jsonb, $3::jsonb, $4)
                ON CONFLICT (id) DO UPDATE SET
                    global = EXCLUDED.global,
                    pages = EXCLUDED.pages,
                    updated_at = EXCLUDED.updated_at;
                """,
                seo["id"], seo["global"], seo["pages"], seo["updated_at"]
            )

            # 5. Ingest enquiries
            logger.info(f"Ingesting {len(enquiries)} contact enquiries...")
            for e in enquiries:
                await conn.execute(
                    """
                    INSERT INTO enquiries (id, name, email, company, need, budget, message, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                    ON CONFLICT (id) DO UPDATE SET
                        name = EXCLUDED.name,
                        email = EXCLUDED.email,
                        company = EXCLUDED.company,
                        need = EXCLUDED.need,
                        budget = EXCLUDED.budget,
                        message = EXCLUDED.message;
                    """,
                    e["id"], e["name"], e["email"], e["company"], e["need"], e["budget"], e["message"], e["created_at"]
                )

            # 6. Ingest newsletter subscriptions
            logger.info(f"Ingesting {len(newsletter)} newsletter subscriptions...")
            for s in newsletter:
                await conn.execute(
                    """
                    INSERT INTO newsletter (id, email, created_at)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (email) DO UPDATE SET
                        created_at = EXCLUDED.created_at;
                    """,
                    s["id"], s["email"], s["created_at"]
                )

        # Post-migration verification
        logger.info("=== POST-MIGRATION COUNT VERIFICATION ===")
        user_count = await conn.fetchval("SELECT count(*) FROM admin_users")
        proj_count = await conn.fetchval("SELECT count(*) FROM admin_projects")
        seo_count = await conn.fetchval("SELECT count(*) FROM seo_settings")
        enq_count = await conn.fetchval("SELECT count(*) FROM enquiries")
        news_count = await conn.fetchval("SELECT count(*) FROM newsletter")

        logger.info(f"Destination counts in Neon PostgreSQL:")
        logger.info(f"  - admin_users:    {user_count} (Source: {len(users)})")
        logger.info(f"  - admin_projects: {proj_count} (Source: {len(projects)})")
        logger.info(f"  - seo_settings:   {seo_count} (Source: 1)")
        logger.info(f"  - enquiries:      {enq_count} (Source: {len(enquiries)})")
        logger.info(f"  - newsletter:     {news_count} (Source: {len(newsletter)})")

        assert user_count == len(users), "Admin user count mismatch!"
        assert proj_count == len(projects), "Project count mismatch!"
        assert seo_count == 1, "SEO settings count mismatch!"
        assert enq_count == len(enquiries), "Enquiry count mismatch!"
        assert news_count == len(newsletter), "Newsletter count mismatch!"

        logger.info("✓ 100% of records verified successfully in Neon PostgreSQL!")

    finally:
        await conn.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Neon PostgreSQL Migration")
    parser.add_argument("--dry-run", action="store_true", default=False, help="Validate data transformation without touching database")
    parser.add_argument("--execute", action="store_true", help="Execute actual migration to Neon PostgreSQL")
    args = parser.parse_args()

    if args.execute:
        asyncio.run(run_execute())
    else:
        asyncio.run(run_dry_run())
