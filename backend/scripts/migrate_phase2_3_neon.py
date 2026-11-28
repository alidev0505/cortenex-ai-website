"""
Cortenex AI — Phase 2 & Phase 3 Neon PostgreSQL Migration Script (Idempotent)

Safely extends existing schema without dropping or overwriting existing records:
  - Alters `admin_users` (adds `token_version`)
  - Alters `enquiries` (adds `status`, `notes`, `updated_at`)
  - Creates tables: `audit_logs`, `geo_settings`, `geo_visibility_checks`,
    `aeo_faqs`, `sxo_audits`, `sxo_checklist`, `cro_events`, `optimizer_audits`
  - Adds performance indexes
  - Seeds initial GEO, AEO FAQs, and SXO checklist with ON CONFLICT DO NOTHING

Usage:
    Dry run (safe validation, no DB writes):
        python backend/scripts/migrate_phase2_3_neon.py --dry-run

    Execute (requires explicit approval):
        python backend/scripts/migrate_phase2_3_neon.py --execute

Rollback Notes (manual, only if needed):
    DROP TABLE IF EXISTS optimizer_audits, cro_events, sxo_checklist, sxo_audits,
        aeo_faqs, geo_visibility_checks, geo_settings, audit_logs;
    ALTER TABLE enquiries DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS notes, DROP COLUMN IF EXISTS updated_at;
    ALTER TABLE admin_users DROP COLUMN IF EXISTS token_version;
"""

import os
import sys
import json
import asyncio
import logging
import argparse
from pathlib import Path
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from defaults import DEFAULT_GEO_SETTINGS, DEFAULT_AEO_FAQS, DEFAULT_SXO_CHECKLIST

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("cortenex.migrate_phase2_3")

try:
    from dotenv import load_dotenv
    load_dotenv(ROOT_DIR / ".env")
except ImportError:
    pass

DDL_STATEMENTS = [
    # 1. Extend existing tables safely
    """
    ALTER TABLE admin_users
        ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 1;
    """,
    """
    ALTER TABLE enquiries
        ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'new',
        ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT '',
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
    CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status);
    """,
    # 2. Audit logs
    """
    CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(64) PRIMARY KEY,
        event_type VARCHAR(80) NOT NULL,
        admin_username VARCHAR(80) NOT NULL,
        admin_id VARCHAR(64) DEFAULT '',
        entity_type VARCHAR(64) DEFAULT '',
        entity_id VARCHAR(64) DEFAULT '',
        summary VARCHAR(300) DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_event_type ON audit_logs(event_type);
    """,
    # 3. GEO settings & manual visibility tracking
    """
    CREATE TABLE IF NOT EXISTS geo_settings (
        id VARCHAR(32) PRIMARY KEY DEFAULT 'current',
        entity JSONB NOT NULL DEFAULT '{}',
        llms_txt JSONB NOT NULL DEFAULT '{}',
        crawlers JSONB NOT NULL DEFAULT '{}',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """,
    """
    CREATE TABLE IF NOT EXISTS geo_visibility_checks (
        id VARCHAR(64) PRIMARY KEY,
        prompt TEXT NOT NULL,
        platform VARCHAR(32) NOT NULL,
        tested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        brand_mentioned BOOLEAN NOT NULL DEFAULT FALSE,
        brand_cited BOOLEAN NOT NULL DEFAULT FALSE,
        cited_url TEXT DEFAULT '',
        prominence VARCHAR(32) DEFAULT 'none',
        accuracy VARCHAR(32) DEFAULT 'accurate',
        sentiment VARCHAR(32) DEFAULT 'neutral',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_geo_visibility_platform ON geo_visibility_checks(platform);
    CREATE INDEX IF NOT EXISTS idx_geo_visibility_tested_at ON geo_visibility_checks(tested_at DESC);
    """,
    # 4. AEO FAQs
    """
    CREATE TABLE IF NOT EXISTS aeo_faqs (
        id VARCHAR(64) PRIMARY KEY,
        question TEXT NOT NULL,
        direct_answer TEXT NOT NULL,
        detailed_answer TEXT DEFAULT '',
        slug VARCHAR(160) NOT NULL,
        category VARCHAR(80) NOT NULL DEFAULT 'General',
        service_id VARCHAR(80) DEFAULT '',
        page_slug VARCHAR(80) NOT NULL DEFAULT 'services',
        target_question TEXT DEFAULT '',
        search_intent VARCHAR(32) DEFAULT 'commercial',
        internal_links JSONB NOT NULL DEFAULT '[]',
        status VARCHAR(32) NOT NULL DEFAULT 'draft',
        display_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_aeo_faqs_status_page ON aeo_faqs(status, page_slug);
    CREATE INDEX IF NOT EXISTS idx_aeo_faqs_order ON aeo_faqs(display_order ASC);
    """,
    # 5. SXO audits & UX checklist
    """
    CREATE TABLE IF NOT EXISTS sxo_audits (
        id VARCHAR(64) PRIMARY KEY,
        audit_type VARCHAR(32) NOT NULL,
        target_url TEXT DEFAULT '',
        strategy VARCHAR(32) DEFAULT 'mobile',
        score INTEGER NOT NULL DEFAULT 0,
        results JSONB NOT NULL DEFAULT '{}',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_sxo_audits_created_at ON sxo_audits(created_at DESC);
    """,
    """
    CREATE TABLE IF NOT EXISTS sxo_checklist (
        id VARCHAR(32) PRIMARY KEY DEFAULT 'current',
        items JSONB NOT NULL DEFAULT '[]',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """,
    # 6. CRO privacy-conscious events (no PII, no IP, no UA)
    """
    CREATE TABLE IF NOT EXISTS cro_events (
        id VARCHAR(64) PRIMARY KEY,
        event_type VARCHAR(40) NOT NULL,
        page_path VARCHAR(200) NOT NULL,
        cta_id VARCHAR(80) DEFAULT '',
        utm_source VARCHAR(80) DEFAULT '',
        utm_medium VARCHAR(80) DEFAULT '',
        utm_campaign VARCHAR(80) DEFAULT '',
        device_category VARCHAR(20) DEFAULT 'desktop',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_cro_events_created_at ON cro_events(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_cro_events_type ON cro_events(event_type);
    """,
    # 7. Unified Page Optimizer audit history
    """
    CREATE TABLE IF NOT EXISTS optimizer_audits (
        id VARCHAR(64) PRIMARY KEY,
        page_key VARCHAR(160) NOT NULL,
        page_label VARCHAR(255) NOT NULL,
        overall_score INTEGER NOT NULL DEFAULT 0,
        category_scores JSONB NOT NULL DEFAULT '{}',
        checks JSONB NOT NULL DEFAULT '[]',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_optimizer_audits_page ON optimizer_audits(page_key, created_at DESC);
    """,
]


def run_dry_run():
    logger.info("=== PHASE 2 & 3 MIGRATION DRY RUN ===")
    logger.info("DDL statements prepared: %d", len(DDL_STATEMENTS))
    logger.info("Default GEO entity configured: %s", DEFAULT_GEO_SETTINGS["entity"]["business_name"])
    logger.info("Default AEO FAQs preserved: %d items", len(DEFAULT_AEO_FAQS))
    logger.info("Default SXO UX checklist items: %d items", len(DEFAULT_SXO_CHECKLIST))

    # Validate JSON serialization of defaults
    json.dumps(DEFAULT_GEO_SETTINGS)
    json.dumps(DEFAULT_AEO_FAQS)
    json.dumps(DEFAULT_SXO_CHECKLIST)
    logger.info("All JSONB payloads serialized cleanly. 0 errors detected.")
    logger.info("Dry run complete. No database changes were made.")


async def run_execute():
    import asyncpg
    db_url = os.environ.get("DATABASE_URL")
    if not db_url:
        logger.error("DATABASE_URL is not set.")
        sys.exit(1)

    parsed = urlparse(db_url)
    clean_db = parsed.path.lstrip("/").split("?")[0].split("&")[0]
    conn = await asyncpg.connect(
        host=parsed.hostname,
        port=parsed.port or 5432,
        user=parsed.username,
        password=parsed.password,
        database=clean_db,
        ssl="require",
        statement_cache_size=0,
    )
    try:
        async with conn.transaction():
            for ddl in DDL_STATEMENTS:
                await conn.execute(ddl)

            await conn.execute(
                """
                INSERT INTO geo_settings (id, entity, llms_txt, crawlers, updated_at)
                VALUES ('current', $1::jsonb, $2::jsonb, $3::jsonb, NOW())
                ON CONFLICT (id) DO NOTHING
                """,
                json.dumps(DEFAULT_GEO_SETTINGS["entity"]),
                json.dumps(DEFAULT_GEO_SETTINGS["llms_txt"]),
                json.dumps(DEFAULT_GEO_SETTINGS["crawlers"]),
            )

            await conn.execute(
                """
                INSERT INTO sxo_checklist (id, items, updated_at)
                VALUES ('current', $1::jsonb, NOW())
                ON CONFLICT (id) DO NOTHING
                """,
                json.dumps(DEFAULT_SXO_CHECKLIST),
            )

            for f in DEFAULT_AEO_FAQS:
                await conn.execute(
                    """
                    INSERT INTO aeo_faqs (
                        id, question, direct_answer, detailed_answer, slug, category,
                        service_id, page_slug, target_question, search_intent,
                        internal_links, status, display_order, created_at, updated_at
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, NOW(), NOW())
                    ON CONFLICT (id) DO NOTHING
                    """,
                    f["id"], f["question"], f["direct_answer"], f.get("detailed_answer", ""),
                    f["slug"], f["category"], f.get("service_id", ""), f.get("page_slug", "services"),
                    f.get("target_question", ""), f.get("search_intent", "commercial"),
                    json.dumps(f.get("internal_links", [])), f.get("status", "published"),
                    f.get("display_order", 0),
                )
        logger.info("Phase 2 & 3 schema migration executed successfully.")
    finally:
        await conn.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Cortenex AI Phase 2 & 3 Neon Migration")
    parser.add_argument("--dry-run", action="store_true", help="Validate DDL and seed data without touching Neon")
    parser.add_argument("--execute", action="store_true", help="Execute migration on Neon PostgreSQL")
    args = parser.parse_args()

    if args.execute:
        asyncio.run(run_execute())
    else:
        run_dry_run()

