import os
import re
import json
import uuid
import copy
import logging
import asyncio
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Dict, Any, List, Optional
from urllib.parse import urlparse

from defaults import (
    DEFAULT_SEO_SETTINGS,
    DEFAULT_GEO_SETTINGS,
    DEFAULT_AEO_FAQS,
    DEFAULT_SXO_CHECKLIST,
)

try:
    import asyncpg
except ImportError:
    asyncpg = None

logger = logging.getLogger("cortenex.admin_db")

ROOT_DIR = Path(__file__).parent
DATA_DIR = ROOT_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)
LOCAL_STORE_FILE = DATA_DIR / "admin_store.json"


def safe_loom_embed_url(url: Optional[str]) -> Optional[str]:
    """Extract and generate safe Loom embed URL from share or embed link."""
    if not url or not isinstance(url, str):
        return None
    url = url.strip()
    if not url:
        return None
    match = re.search(r"loom\.com/(?:share|embed)/([a-f0-9]{32}|[a-f0-9\-]{36})", url, re.IGNORECASE)
    if match:
        video_id = match.group(1)
        return f"https://www.loom.com/embed/{video_id}"
    return None


def normalize_seo_settings(raw_seo: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Normalize SEO settings so both legacy/frontend keys (canonical_url, organization_name,
    organization_logo, organization_description) and canonical backend keys (canonical,
    org_name, org_logo_url, org_description) stay synchronized.
    """
    base = copy.deepcopy(DEFAULT_SEO_SETTINGS)
    if not raw_seo or not isinstance(raw_seo, dict):
        return base

    raw_global = raw_seo.get("global") or {}
    if isinstance(raw_global, dict):
        merged_global = {**base["global"], **raw_global}
        # Support backward-compatible aliases
        org_name = merged_global.get("org_name") or merged_global.get("organization_name") or base["global"]["org_name"]
        org_desc = merged_global.get("org_description") or merged_global.get("organization_description") or base["global"]["org_description"]
        org_logo = merged_global.get("org_logo_url") or merged_global.get("organization_logo") or base["global"]["org_logo_url"]
        merged_global["org_name"] = org_name
        merged_global["organization_name"] = org_name
        merged_global["org_description"] = org_desc
        merged_global["organization_description"] = org_desc
        merged_global["org_logo_url"] = org_logo
        merged_global["organization_logo"] = org_logo
        base["global"] = merged_global

    raw_pages = raw_seo.get("pages") or {}
    if isinstance(raw_pages, dict):
        for page_key, page_val in raw_pages.items():
            if not isinstance(page_val, dict):
                continue
            existing_page = base["pages"].get(page_key, {})
            merged_page = {**existing_page, **page_val}
            canon = merged_page.get("canonical") or merged_page.get("canonical_url") or existing_page.get("canonical", "/")
            merged_page["canonical"] = canon
            merged_page["canonical_url"] = canon
            base["pages"][page_key] = merged_page

    # Ensure all default pages also expose canonical_url alias
    for pk, pv in base["pages"].items():
        canon = pv.get("canonical") or pv.get("canonical_url") or "/"
        pv["canonical"] = canon
        pv["canonical_url"] = canon

    return base


def normalize_project(p: Dict[str, Any]) -> Dict[str, Any]:
    """Ensure all case study fields are present with consistent structures."""
    story = p.get("story") or {}
    if not isinstance(story, dict):
        story = {}

    quote = p.get("quote") or {}
    if not isinstance(quote, dict):
        quote = {}

    raw_metrics = p.get("metrics") or []
    normalized_metrics = []
    for m in raw_metrics:
        if isinstance(m, (list, tuple)):
            val = str(m[0]) if len(m) > 0 else ""
            lbl = str(m[1]) if len(m) > 1 else ""
            note = str(m[2]) if len(m) > 2 else ""
            normalized_metrics.append([val, lbl, note])
        elif isinstance(m, dict):
            normalized_metrics.append([
                str(m.get("val", m.get("value", ""))),
                str(m.get("label", "")),
                str(m.get("note", ""))
            ])

    raw_arch = p.get("architecture") or []
    normalized_arch = []
    for a in raw_arch:
        if isinstance(a, (list, tuple)):
            name = str(a[0]) if len(a) > 0 else ""
            desc = str(a[1]) if len(a) > 1 else ""
            normalized_arch.append([name, desc])
        elif isinstance(a, dict):
            normalized_arch.append([str(a.get("name", "")), str(a.get("desc", ""))])

    loom = p.get("loom_url") or p.get("loomUrl") or ""
    embed = safe_loom_embed_url(loom)

    return {
        "id": str(p.get("id") or f"proj-{uuid.uuid4().hex[:8]}"),
        "title": str(p.get("title", "Untitled Project")),
        "slug": str(p.get("slug") or p.get("title", "").lower().strip().replace(" ", "-")),
        "category": str(p.get("category", "AI Engineering")),
        "industry": str(p.get("industry", "general")),
        "label": str(p.get("label") or f"{p.get('category', 'AI Engineering')} · Production"),
        "client": str(p.get("client", "Private Enterprise")),
        "display_order": int(p.get("display_order", 0)),
        "status": str(p.get("status", "draft")),
        "duration": str(p.get("duration", "6 weeks to production")),
        "team": str(p.get("team", "3 Cortenex engineers")),
        "loom_url": loom,
        "loom_embed_url": embed or "",
        "video": str(p.get("video", "database")),
        "thumbnail_url": str(p.get("thumbnail_url", "")),
        "cover_image_url": str(p.get("cover_image_url", "")),
        "summary": str(p.get("summary", "")),
        "problem": str(p.get("problem", "")),
        "built": str(p.get("built") or p.get("solution", "")),
        "story": {
            "context": str(story.get("context", "")),
            "approach": str(story.get("approach", "")),
            "outcome": str(story.get("outcome", "")),
        },
        "architecture": normalized_arch,
        "stack": [str(s) for s in (p.get("stack") or p.get("tags") or []) if str(s).strip()],
        "metrics": normalized_metrics,
        "quote": {
            "text": str(quote.get("text", "")),
            "name": str(quote.get("name", "")),
            "role": str(quote.get("role", "")),
        },
        "screenshots": [
            {"url": str(s.get("url", "")), "caption": str(s.get("caption", ""))}
            for s in (p.get("screenshots") or [])
            if isinstance(s, dict) and s.get("url")
        ],
        "live_url": str(p.get("live_url", "")),
        "demo_url": str(p.get("demo_url", "")),
        "github_url": str(p.get("github_url", "")),
        "seo_title": str(p.get("seo_title", "")),
        "seo_description": str(p.get("seo_description", "")),
        "focus_keyword": str(p.get("focus_keyword", "")),
        "canonical_url": str(p.get("canonical_url", "")),
        "og_title": str(p.get("og_title", "")),
        "og_description": str(p.get("og_description", "")),
        "og_image": str(p.get("og_image", "")),
        "robots": str(p.get("robots", "index, follow")),
        "created_at": str(p.get("created_at") or datetime.now(timezone.utc).isoformat()),
        "updated_at": str(p.get("updated_at") or datetime.now(timezone.utc).isoformat()),
    }


def _load_local_store() -> Dict[str, Any]:
    if not LOCAL_STORE_FILE.exists():
        logger.warning("Local store not found; initializing empty store. Run backend/create_admin.py to create an admin user.")
        default_store = {
            "admin_users": [],
            "admin_projects": [],
            "seo_settings": copy.deepcopy(DEFAULT_SEO_SETTINGS),
            "enquiries": [],
            "newsletter": [],
            "audit_logs": [],
            "geo_settings": copy.deepcopy(DEFAULT_GEO_SETTINGS),
            "geo_visibility_checks": [],
            "aeo_faqs": copy.deepcopy(DEFAULT_AEO_FAQS),
            "sxo_audits": [],
            "sxo_checklist": copy.deepcopy(DEFAULT_SXO_CHECKLIST),
            "cro_events": [],
            "optimizer_audits": [],
        }
        _save_local_store(default_store)
        return default_store
    try:
        with open(LOCAL_STORE_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            data["admin_projects"] = [normalize_project(p) for p in data.get("admin_projects", [])]
            if "seo_settings" not in data:
                data["seo_settings"] = copy.deepcopy(DEFAULT_SEO_SETTINGS)
            return data
    except Exception as e:
        logger.error(f"Error reading local admin store: {e}")
        return {"admin_users": [], "admin_projects": [], "seo_settings": copy.deepcopy(DEFAULT_SEO_SETTINGS)}


def _save_local_store(store: Dict[str, Any]):
    try:
        with open(LOCAL_STORE_FILE, "w", encoding="utf-8") as f:
            json.dump(store, f, indent=2, ensure_ascii=False)
    except Exception as e:
        logger.error(f"Error saving local admin store: {e}")


def _parse_json_col(val: Any, default: Any):
    if isinstance(val, str):
        try:
            return json.loads(val)
        except Exception:
            return copy.deepcopy(default)
    if val is None:
        return copy.deepcopy(default)
    return val


def _row_to_project(row: Any) -> Dict[str, Any]:
    if not row:
        return {}
    d = dict(row)
    for json_col in ["metrics", "stack", "architecture", "screenshots", "story", "quote"]:
        default = [] if json_col in ["metrics", "stack", "architecture", "screenshots"] else {}
        d[json_col] = _parse_json_col(d.get(json_col), default)

    for dt_col in ["created_at", "updated_at"]:
        val = d.get(dt_col)
        if isinstance(val, datetime):
            d[dt_col] = val.isoformat()

    return normalize_project(d)


def _row_to_user(row: Any) -> Dict[str, Any]:
    if not row:
        return {}
    d = dict(row)
    for dt_col in ["created_at", "updated_at"]:
        val = d.get(dt_col)
        if isinstance(val, datetime):
            d[dt_col] = val.isoformat()
    d.setdefault("token_version", 1)
    return d


def _row_to_enquiry(row: Any) -> Dict[str, Any]:
    if not row:
        return {}
    d = dict(row)
    for dt_col in ["created_at", "updated_at"]:
        val = d.get(dt_col)
        if isinstance(val, datetime):
            d[dt_col] = val.isoformat()
    d.setdefault("status", "new")
    d.setdefault("notes", "")
    return d


def _row_to_seo(row: Any) -> Dict[str, Any]:
    if not row:
        return normalize_seo_settings(DEFAULT_SEO_SETTINGS)
    d = dict(row)
    g = _parse_json_col(d.get("global"), DEFAULT_SEO_SETTINGS["global"])
    p = _parse_json_col(d.get("pages"), DEFAULT_SEO_SETTINGS["pages"])
    return normalize_seo_settings({"global": g, "pages": p})


def _row_to_generic(row: Any, json_cols: Optional[List[str]] = None) -> Dict[str, Any]:
    if not row:
        return {}
    d = dict(row)
    for jc in (json_cols or []):
        d[jc] = _parse_json_col(d.get(jc), [])
    for k, v in list(d.items()):
        if isinstance(v, datetime):
            d[k] = v.isoformat()
    return d


class AdminDatabase:
    def __init__(self):
        self.mongo_client = None
        self.mongo_db = None
        self.use_mongo = False
        self.pg_pool = None
        self.storage_mode = os.environ.get("STORAGE_BACKEND", "json").lower()

    async def init_postgres(self, database_url: str):
        if not asyncpg:
            raise RuntimeError("asyncpg is required for PostgreSQL support but is not installed.")
        parsed = urlparse(database_url)
        clean_db = parsed.path.lstrip("/").split("?")[0].split("&")[0]

        is_neon = "neon.tech" in (parsed.hostname or "") or "sslmode=require" in database_url
        self.pg_pool = await asyncpg.create_pool(
            host=parsed.hostname,
            port=parsed.port or 5432,
            user=parsed.username,
            password=parsed.password,
            database=clean_db,
            ssl="require" if is_neon else None,
            statement_cache_size=0,
            min_size=1,
            max_size=10,
            timeout=10.0,
            command_timeout=15.0
        )
        async with self.pg_pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        self.storage_mode = "postgres"
        logger.info(f"AdminDatabase: Connected to PostgreSQL pool ({clean_db} on {parsed.hostname}). Storage mode: POSTGRES")

    async def close_postgres(self):
        if self.pg_pool:
            await self.pg_pool.close()
            self.pg_pool = None
            logger.info("AdminDatabase: PostgreSQL pool closed.")

    async def init_mongo(self, client, db):
        try:
            await asyncio.wait_for(client.admin.command('ping'), timeout=1.0)
            self.mongo_client = client
            self.mongo_db = db
            self.use_mongo = True
            logger.info("AdminDatabase: Connected to MongoDB successfully.")
        except Exception:
            self.use_mongo = False
            logger.info("AdminDatabase: MongoDB port 27017 offline. Active storage: Persistent Local Store.")

    def _require_pg_pool(self):
        if not self.pg_pool:
            raise RuntimeError("PostgreSQL storage enabled but database pool is uninitialized.")

    # ------------------------------------------------------------------
    # ADMIN USERS & SESSION REVOCATION
    # ------------------------------------------------------------------
    async def get_admin_user_by_username(self, username: str) -> Optional[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow(
                    "SELECT id, username, email, password_hash, role, COALESCE(token_version, 1) AS token_version, created_at, updated_at FROM admin_users WHERE lower(username) = lower($1) LIMIT 1",
                    username.strip()
                )
                return _row_to_user(row) if row else None

        if self.use_mongo and self.mongo_db is not None:
            try:
                user = await self.mongo_db.admin_users.find_one({"username": username}, {"_id": 0})
                if user:
                    return user
            except Exception as e:
                logger.warning(f"MongoDB query failed, falling back to local store: {e}")

        store = _load_local_store()
        for u in store.get("admin_users", []):
            if u["username"].lower() == username.lower():
                u.setdefault("token_version", 1)
                return u
        return None

    async def get_admin_user_by_id(self, admin_id: str) -> Optional[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow(
                    "SELECT id, username, email, password_hash, role, COALESCE(token_version, 1) AS token_version, created_at, updated_at FROM admin_users WHERE id = $1 LIMIT 1",
                    admin_id
                )
                return _row_to_user(row) if row else None

        store = _load_local_store()
        for u in store.get("admin_users", []):
            if u["id"] == admin_id:
                u.setdefault("token_version", 1)
                return u
        return None

    async def update_admin_password(self, admin_id: str, new_password_hash: str) -> bool:
        now = datetime.now(timezone.utc)
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                res = await conn.execute(
                    "UPDATE admin_users SET password_hash = $2, token_version = COALESCE(token_version, 1) + 1, updated_at = $3 WHERE id = $1",
                    admin_id, new_password_hash, now
                )
                return "UPDATE 1" in res

        store = _load_local_store()
        for u in store.get("admin_users", []):
            if u["id"] == admin_id:
                u["password_hash"] = new_password_hash
                u["token_version"] = int(u.get("token_version", 1)) + 1
                u["updated_at"] = now.isoformat()
                _save_local_store(store)
                return True
        return False

    async def increment_token_version(self, admin_id: str) -> bool:
        now = datetime.now(timezone.utc)
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                res = await conn.execute(
                    "UPDATE admin_users SET token_version = COALESCE(token_version, 1) + 1, updated_at = $2 WHERE id = $1",
                    admin_id, now
                )
                return "UPDATE 1" in res

        store = _load_local_store()
        for u in store.get("admin_users", []):
            if u["id"] == admin_id:
                u["token_version"] = int(u.get("token_version", 1)) + 1
                u["updated_at"] = now.isoformat()
                _save_local_store(store)
                return True
        return False

    # ------------------------------------------------------------------
    # PORTFOLIO PROJECTS
    # ------------------------------------------------------------------
    async def list_projects(self, status: Optional[str] = None, category: Optional[str] = None) -> List[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                query = "SELECT * FROM admin_projects WHERE 1=1"
                params = []
                if status:
                    params.append(status)
                    query += f" AND status = ${len(params)}"
                if category:
                    params.append(category)
                    query += f" AND category = ${len(params)}"
                query += " ORDER BY display_order ASC, created_at ASC"
                rows = await conn.fetch(query, *params)
                return [_row_to_project(r) for r in rows]

        if self.use_mongo and self.mongo_db is not None:
            try:
                q = {}
                if status:
                    q["status"] = status
                if category:
                    q["category"] = category
                docs = await self.mongo_db.admin_projects.find(q, {"_id": 0}).sort("display_order", 1).to_list(200)
                return [normalize_project(d) for d in docs]
            except Exception as e:
                logger.warning(f"MongoDB list_projects failed: {e}")

        store = _load_local_store()
        projects = [normalize_project(p) for p in store.get("admin_projects", [])]
        if status:
            projects = [p for p in projects if p.get("status") == status]
        if category:
            projects = [p for p in projects if p.get("category") == category]
        return sorted(projects, key=lambda x: (x.get("display_order", 0), x.get("created_at", "")), reverse=False)

    async def get_project(self, project_id: str) -> Optional[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow(
                    "SELECT * FROM admin_projects WHERE id = $1 OR slug = $1 LIMIT 1",
                    project_id
                )
                return _row_to_project(row) if row else None

        if self.use_mongo and self.mongo_db is not None:
            try:
                p = await self.mongo_db.admin_projects.find_one({"id": project_id}, {"_id": 0})
                if not p:
                    p = await self.mongo_db.admin_projects.find_one({"slug": project_id}, {"_id": 0})
                if p:
                    return normalize_project(p)
            except Exception as e:
                logger.warning(f"MongoDB get_project failed: {e}")

        store = _load_local_store()
        for p in store.get("admin_projects", []):
            if p["id"] == project_id or p.get("slug") == project_id:
                return normalize_project(p)
        return None

    async def create_project(self, data: Dict[str, Any]) -> Dict[str, Any]:
        p = normalize_project(data)
        p_id = data.get("id") or f"proj-{uuid.uuid4().hex[:8]}"
        p["id"] = p_id
        now = datetime.now(timezone.utc)
        p["created_at"] = now.isoformat()
        p["updated_at"] = now.isoformat()

        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow(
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
                    ) RETURNING *
                    """,
                    p_id, p["slug"], p["title"], p["category"], p.get("client"), p["status"],
                    p["summary"], p["problem"], p["built"], p["duration"], p["team"],
                    p["industry"], p["label"], p["video"], p["display_order"],
                    json.dumps(p.get("metrics") or []), json.dumps(p.get("stack") or []),
                    json.dumps(p.get("architecture") or []), json.dumps(p.get("screenshots") or []),
                    json.dumps(p.get("story") or {}), json.dumps(p.get("quote") or {}),
                    p["demo_url"], p["live_url"], p["github_url"], p["loom_url"],
                    p["loom_embed_url"], p["thumbnail_url"], p["cover_image_url"],
                    p["seo_title"], p["seo_description"], p["focus_keyword"], p["canonical_url"],
                    p["og_title"], p["og_description"], p["og_image"], p["robots"],
                    now, now
                )
                return _row_to_project(row)

        if self.use_mongo and self.mongo_db is not None:
            try:
                await self.mongo_db.admin_projects.insert_one(p.copy())
                return p
            except Exception as e:
                logger.warning(f"MongoDB create_project failed: {e}")

        store = _load_local_store()
        store.setdefault("admin_projects", []).insert(0, p)
        _save_local_store(store)
        return p

    async def update_project(self, project_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        now = datetime.now(timezone.utc)
        data["updated_at"] = now.isoformat()

        if "loom_url" in data or "loomUrl" in data:
            loom = data.get("loom_url") or data.get("loomUrl") or ""
            data["loom_embed_url"] = safe_loom_embed_url(loom) or ""

        if self.storage_mode == "postgres":
            self._require_pg_pool()
            existing = await self.get_project(project_id)
            if not existing:
                return None
            merged = {**existing, **data}
            p = normalize_project(merged)

            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow(
                    """
                    UPDATE admin_projects SET
                        slug = $2, title = $3, category = $4, client = $5, status = $6,
                        summary = $7, problem = $8, built = $9, duration = $10, team = $11,
                        industry = $12, label = $13, video = $14, display_order = $15,
                        metrics = $16::jsonb, stack = $17::jsonb, architecture = $18::jsonb,
                        screenshots = $19::jsonb, story = $20::jsonb, quote = $21::jsonb,
                        demo_url = $22, live_url = $23, github_url = $24, loom_url = $25,
                        loom_embed_url = $26, thumbnail_url = $27, cover_image_url = $28,
                        seo_title = $29, seo_description = $30, focus_keyword = $31,
                        canonical_url = $32, og_title = $33, og_description = $34,
                        og_image = $35, robots = $36, updated_at = $37
                    WHERE id = $1 OR slug = $1
                    RETURNING *
                    """,
                    existing["id"], p["slug"], p["title"], p["category"], p.get("client"), p["status"],
                    p["summary"], p["problem"], p["built"], p["duration"], p["team"],
                    p["industry"], p["label"], p["video"], p["display_order"],
                    json.dumps(p.get("metrics") or []), json.dumps(p.get("stack") or []),
                    json.dumps(p.get("architecture") or []), json.dumps(p.get("screenshots") or []),
                    json.dumps(p.get("story") or {}), json.dumps(p.get("quote") or {}),
                    p["demo_url"], p["live_url"], p["github_url"], p["loom_url"],
                    p["loom_embed_url"], p["thumbnail_url"], p["cover_image_url"],
                    p["seo_title"], p["seo_description"], p["focus_keyword"], p["canonical_url"],
                    p["og_title"], p["og_description"], p["og_image"], p["robots"],
                    now
                )
                return _row_to_project(row) if row else None

        if self.use_mongo and self.mongo_db is not None:
            try:
                res = await self.mongo_db.admin_projects.find_one_and_update(
                    {"id": project_id},
                    {"$set": data},
                    return_document=True
                )
                if res and "_id" in res:
                    del res["_id"]
                if res:
                    return normalize_project(res)
            except Exception as e:
                logger.warning(f"MongoDB update_project failed: {e}")

        store = _load_local_store()
        projects = store.get("admin_projects", [])
        for i, p in enumerate(projects):
            if p["id"] == project_id or p.get("slug") == project_id:
                merged = {**p, **data}
                normalized = normalize_project(merged)
                projects[i] = normalized
                _save_local_store(store)
                return normalized
        return None

    async def delete_project(self, project_id: str) -> bool:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                res = await conn.execute(
                    "DELETE FROM admin_projects WHERE id = $1 OR slug = $1",
                    project_id
                )
                return "DELETE 1" in res or (res and not res.endswith("0"))

        if self.use_mongo and self.mongo_db is not None:
            try:
                res = await self.mongo_db.admin_projects.delete_one({"id": project_id})
                if res.deleted_count > 0:
                    return True
            except Exception as e:
                logger.warning(f"MongoDB delete_project failed: {e}")

        store = _load_local_store()
        original_len = len(store.get("admin_projects", []))
        store["admin_projects"] = [p for p in store.get("admin_projects", []) if p["id"] != project_id and p.get("slug") != project_id]
        if len(store["admin_projects"]) < original_len:
            _save_local_store(store)
            return True
        return False

    async def bulk_update_project_status(self, project_ids: List[str], new_status: str) -> int:
        if not project_ids:
            return 0
        now = datetime.now(timezone.utc)
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                res = await conn.execute(
                    "UPDATE admin_projects SET status = $1, updated_at = $2 WHERE id = ANY($3::text[])",
                    new_status, now, project_ids
                )
                try:
                    return int(res.split()[-1])
                except Exception:
                    return len(project_ids)

        store = _load_local_store()
        updated = 0
        id_set = set(project_ids)
        for p in store.get("admin_projects", []):
            if p.get("id") in id_set:
                p["status"] = new_status
                p["updated_at"] = now.isoformat()
                updated += 1
        if updated:
            _save_local_store(store)
        return updated

    # ------------------------------------------------------------------
    # OVERVIEW METRICS
    # ------------------------------------------------------------------
    async def get_overview_metrics(self) -> Dict[str, Any]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow(
                    """
                    SELECT
                        count(*)::int as total,
                        count(*) FILTER (WHERE status = 'published')::int as published,
                        count(*) FILTER (WHERE status = 'draft')::int as drafts,
                        count(DISTINCT category)::int as categories_count
                    FROM admin_projects
                    """
                )
                enq_row = await conn.fetchrow(
                    """
                    SELECT
                        count(*)::int as total_enquiries,
                        count(*) FILTER (WHERE COALESCE(status, 'new') = 'new')::int as new_enquiries,
                        count(*) FILTER (WHERE status = 'contacted')::int as contacted_enquiries,
                        count(*) FILTER (WHERE status = 'qualified')::int as qualified_leads
                    FROM enquiries
                    """
                )
                enq_dict = dict(enq_row) if enq_row else {}
                sub_count = await conn.fetchval("SELECT count(*)::int FROM newsletter")
                return {
                    "total_projects": row["total"] if row else 0,
                    "published_projects": row["published"] if row else 0,
                    "draft_projects": row["drafts"] if row else 0,
                    "categories_count": row["categories_count"] if row else 0,
                    "total_enquiries": enq_dict.get("total_enquiries", 0),
                    "new_enquiries": enq_dict.get("new_enquiries", 0),
                    "contacted_enquiries": enq_dict.get("contacted_enquiries", 0),
                    "qualified_leads": enq_dict.get("qualified_leads", 0),
                    "newsletter_subscribers": sub_count if isinstance(sub_count, int) else 0,
                    "database_driver": "Neon PostgreSQL (asyncpg)",
                    "server_time": datetime.now(timezone.utc).isoformat()
                }

        store = _load_local_store()
        projects = [normalize_project(p) for p in store.get("admin_projects", [])]
        total = len(projects)
        published = len([p for p in projects if p.get("status") == "published"])
        drafts = len([p for p in projects if p.get("status") == "draft"])
        categories = list(set(p.get("category", "General") for p in projects))

        enquiries = store.get("enquiries", [])
        new_enq = len([e for e in enquiries if (e.get("status") or "new").lower() == "new"])
        contacted_enq = len([e for e in enquiries if (e.get("status") or "").lower() == "contacted"])
        qualified_enq = len([e for e in enquiries if (e.get("status") or "").lower() == "qualified"])
        newsletter_count = len(store.get("newsletter", []))

        return {
            "total_projects": total,
            "published_projects": published,
            "draft_projects": drafts,
            "categories_count": len(categories),
            "total_enquiries": len(enquiries),
            "new_enquiries": new_enq,
            "contacted_enquiries": contacted_enq,
            "qualified_leads": qualified_enq,
            "newsletter_subscribers": newsletter_count,
            "database_driver": "MongoDB (Motor)" if self.use_mongo else "Persistent Local Store",
            "server_time": datetime.now(timezone.utc).isoformat()
        }

    # ------------------------------------------------------------------
    # SEO SETTINGS
    # ------------------------------------------------------------------
    async def get_seo_settings(self) -> Dict[str, Any]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow("SELECT global, pages FROM seo_settings WHERE id = 'current' LIMIT 1")
                if row:
                    return _row_to_seo(row)
                return normalize_seo_settings(DEFAULT_SEO_SETTINGS)

        store = _load_local_store()
        seo = store.get("seo_settings")
        if not seo or not isinstance(seo, dict):
            seo = copy.deepcopy(DEFAULT_SEO_SETTINGS)
            store["seo_settings"] = seo
            _save_local_store(store)
        return normalize_seo_settings(seo)

    async def update_seo_settings(self, data: Dict[str, Any]) -> Dict[str, Any]:
        existing = await self.get_seo_settings()
        if "global" in data and isinstance(data["global"], dict):
            existing["global"] = {**existing.get("global", {}), **data["global"]}
        if "pages" in data and isinstance(data["pages"], dict):
            existing["pages"] = existing.get("pages", {})
            for p_key, p_val in data["pages"].items():
                if isinstance(p_val, dict):
                    existing["pages"][p_key] = {**existing["pages"].get(p_key, {}), **p_val}

        normalized = normalize_seo_settings(existing)

        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow(
                    """
                    INSERT INTO seo_settings (id, global, pages, updated_at)
                    VALUES ('current', $1::jsonb, $2::jsonb, NOW())
                    ON CONFLICT (id) DO UPDATE SET
                        global = EXCLUDED.global,
                        pages = EXCLUDED.pages,
                        updated_at = EXCLUDED.updated_at
                    RETURNING global, pages
                    """,
                    json.dumps(normalized["global"]),
                    json.dumps(normalized["pages"])
                )
                return _row_to_seo(row) if row else normalized

        store = _load_local_store()
        store["seo_settings"] = normalized
        _save_local_store(store)
        return normalized

    # ------------------------------------------------------------------
    # ENQUIRIES / LEAD CRM
    # ------------------------------------------------------------------
    async def save_enquiry(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        created = doc.get("created_at")
        if isinstance(created, str):
            try:
                now = datetime.fromisoformat(created.replace("Z", "+00:00"))
            except Exception:
                pass
        elif isinstance(created, datetime):
            now = created

        e_id = doc.get("id") or str(uuid.uuid4())
        doc["id"] = e_id
        doc["created_at"] = now.isoformat()
        doc.setdefault("status", "new")
        doc.setdefault("notes", "")

        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO enquiries (id, name, email, company, need, budget, message, status, notes, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                    ON CONFLICT (id) DO UPDATE SET
                        name = EXCLUDED.name,
                        email = EXCLUDED.email,
                        company = EXCLUDED.company,
                        need = EXCLUDED.need,
                        budget = EXCLUDED.budget,
                        message = EXCLUDED.message
                    """,
                    e_id, doc.get("name", ""), doc.get("email", ""), doc.get("company"),
                    doc.get("need"), doc.get("budget"), doc.get("message", ""),
                    doc.get("status", "new"), doc.get("notes", ""), now
                )
                return doc

        store = _load_local_store()
        enquiries = store.get("enquiries", [])
        enquiries.insert(0, doc)
        store["enquiries"] = enquiries[:500]
        _save_local_store(store)
        return doc

    async def list_enquiries(self, limit: int = 50) -> List[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                rows = await conn.fetch("SELECT * FROM enquiries ORDER BY created_at DESC LIMIT $1", limit)
                return [_row_to_enquiry(r) for r in rows]

        store = _load_local_store()
        enquiries = [_row_to_enquiry(e) for e in store.get("enquiries", [])]
        return enquiries[:limit]

    async def list_enquiries_paginated(
        self,
        page: int = 1,
        limit: int = 20,
        search: Optional[str] = None,
        status: Optional[str] = None,
        date_from: Optional[str] = None,
        date_to: Optional[str] = None,
    ) -> Dict[str, Any]:
        offset = max(0, (page - 1) * limit)
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                where_clauses = ["1=1"]
                params: List[Any] = []
                if search:
                    params.append(f"%{search.strip()}%")
                    idx = len(params)
                    where_clauses.append(f"(name ILIKE ${idx} OR email ILIKE ${idx} OR COALESCE(company, '') ILIKE ${idx})")
                if status and status.lower() != "all":
                    params.append(status.lower())
                    where_clauses.append(f"lower(COALESCE(status, 'new')) = ${len(params)}")
                if date_from:
                    params.append(datetime.fromisoformat(date_from.replace("Z", "+00:00")))
                    where_clauses.append(f"created_at >= ${len(params)}")
                if date_to:
                    params.append(datetime.fromisoformat(date_to.replace("Z", "+00:00")))
                    where_clauses.append(f"created_at <= ${len(params)}")
                where_sql = " AND ".join(where_clauses)
                total = await conn.fetchval(f"SELECT count(*)::int FROM enquiries WHERE {where_sql}", *params)
                params.extend([limit, offset])
                rows = await conn.fetch(
                    f"SELECT * FROM enquiries WHERE {where_sql} ORDER BY created_at DESC LIMIT ${len(params)-1} OFFSET ${len(params)}",
                    *params
                )
                return {"items": [_row_to_enquiry(r) for r in rows], "total": total or 0, "page": page, "limit": limit}

        store = _load_local_store()
        items = [_row_to_enquiry(e) for e in store.get("enquiries", [])]
        if search:
            q = search.strip().lower()
            items = [
                e for e in items
                if q in (e.get("name") or "").lower()
                or q in (e.get("email") or "").lower()
                or q in (e.get("company") or "").lower()
            ]
        if status and status.lower() != "all":
            items = [e for e in items if (e.get("status") or "new").lower() == status.lower()]
        if date_from:
            items = [e for e in items if (e.get("created_at") or "") >= date_from]
        if date_to:
            items = [e for e in items if (e.get("created_at") or "")[:10] <= date_to[:10]]
        items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
        total = len(items)
        return {"items": items[offset:offset + limit], "total": total, "page": page, "limit": limit}

    async def get_enquiry(self, enquiry_id: str) -> Optional[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow("SELECT * FROM enquiries WHERE id = $1 LIMIT 1", enquiry_id)
                return _row_to_enquiry(row) if row else None

        store = _load_local_store()
        for e in store.get("enquiries", []):
            if e.get("id") == enquiry_id:
                return _row_to_enquiry(e)
        return None

    async def update_enquiry(self, enquiry_id: str, status: Optional[str] = None, notes: Optional[str] = None) -> Optional[Dict[str, Any]]:
        now = datetime.now(timezone.utc)
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                existing = await self.get_enquiry(enquiry_id)
                if not existing:
                    return None
                new_status = status if status is not None else existing.get("status", "new")
                new_notes = notes if notes is not None else existing.get("notes", "")
                row = await conn.fetchrow(
                    "UPDATE enquiries SET status = $2, notes = $3, updated_at = $4 WHERE id = $1 RETURNING *",
                    enquiry_id, new_status, new_notes, now
                )
                return _row_to_enquiry(row) if row else None

        store = _load_local_store()
        for i, e in enumerate(store.get("enquiries", [])):
            if e.get("id") == enquiry_id:
                if status is not None:
                    e["status"] = status
                if notes is not None:
                    e["notes"] = notes
                e["updated_at"] = now.isoformat()
                store["enquiries"][i] = e
                _save_local_store(store)
                return _row_to_enquiry(e)
        return None

    async def delete_enquiry(self, enquiry_id: str) -> bool:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                res = await conn.execute("DELETE FROM enquiries WHERE id = $1", enquiry_id)
                return "DELETE 1" in res

        store = _load_local_store()
        orig = store.get("enquiries", [])
        filtered = [e for e in orig if e.get("id") != enquiry_id]
        if len(filtered) < len(orig):
            store["enquiries"] = filtered
            _save_local_store(store)
            return True
        return False

    # ------------------------------------------------------------------
    # NEWSLETTER MANAGEMENT
    # ------------------------------------------------------------------
    async def save_newsletter(self, email: str) -> Dict[str, Any]:
        clean_email = email.strip().lower()
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                existing = await conn.fetchval("SELECT id FROM newsletter WHERE lower(email) = $1 LIMIT 1", clean_email)
                if existing:
                    return {"status": "already_subscribed"}
                n_id = str(uuid.uuid4())
                await conn.execute(
                    "INSERT INTO newsletter (id, email, created_at) VALUES ($1, $2, NOW()) ON CONFLICT (email) DO NOTHING",
                    n_id, clean_email
                )
                return {"status": "subscribed"}

        store = _load_local_store()
        newsletter = store.get("newsletter", [])
        for item in newsletter:
            if (item.get("email") or "").strip().lower() == clean_email:
                return {"status": "already_subscribed"}
        entry = {
            "id": str(uuid.uuid4()),
            "email": clean_email,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        newsletter.insert(0, entry)
        store["newsletter"] = newsletter
        _save_local_store(store)
        return {"status": "subscribed"}

    async def list_newsletter_paginated(self, page: int = 1, limit: int = 25, search: Optional[str] = None) -> Dict[str, Any]:
        offset = max(0, (page - 1) * limit)
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                if search:
                    pat = f"%{search.strip()}%"
                    total = await conn.fetchval("SELECT count(*)::int FROM newsletter WHERE email ILIKE $1", pat)
                    rows = await conn.fetch(
                        "SELECT id, email, created_at FROM newsletter WHERE email ILIKE $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
                        pat, limit, offset
                    )
                else:
                    total = await conn.fetchval("SELECT count(*)::int FROM newsletter")
                    rows = await conn.fetch(
                        "SELECT id, email, created_at FROM newsletter ORDER BY created_at DESC LIMIT $1 OFFSET $2",
                        limit, offset
                    )
                return {"items": [_row_to_generic(r) for r in rows], "total": total or 0, "page": page, "limit": limit}

        store = _load_local_store()
        items = list(store.get("newsletter", []))
        if search:
            q = search.strip().lower()
            items = [s for s in items if q in (s.get("email") or "").lower()]
        items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
        total = len(items)
        return {"items": items[offset:offset + limit], "total": total, "page": page, "limit": limit}

    async def delete_newsletter_subscriber(self, sub_id: str) -> bool:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                res = await conn.execute("DELETE FROM newsletter WHERE id = $1", sub_id)
                return "DELETE 1" in res

        store = _load_local_store()
        orig = store.get("newsletter", [])
        filtered = [s for s in orig if s.get("id") != sub_id]
        if len(filtered) < len(orig):
            store["newsletter"] = filtered
            _save_local_store(store)
            return True
        return False

    # ------------------------------------------------------------------
    # AUDIT LOGS
    # ------------------------------------------------------------------
    async def log_audit_event(
        self,
        event_type: str,
        admin_username: str,
        admin_id: str = "",
        entity_type: str = "",
        entity_id: str = "",
        summary: str = "",
    ) -> Dict[str, Any]:
        entry = {
            "id": str(uuid.uuid4()),
            "event_type": str(event_type)[:80],
            "admin_username": str(admin_username)[:80],
            "admin_id": str(admin_id)[:64],
            "entity_type": str(entity_type)[:64],
            "entity_id": str(entity_id)[:64],
            "summary": str(summary)[:300],
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            try:
                async with self.pg_pool.acquire() as conn:
                    await conn.execute(
                        """
                        INSERT INTO audit_logs (id, event_type, admin_username, admin_id, entity_type, entity_id, summary, created_at)
                        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
                        """,
                        entry["id"], entry["event_type"], entry["admin_username"],
                        entry["admin_id"], entry["entity_type"], entry["entity_id"], entry["summary"]
                    )
            except Exception as e:
                logger.warning(f"Audit log DB write failed: {e}")
            return entry

        store = _load_local_store()
        logs = store.get("audit_logs", [])
        logs.insert(0, entry)
        store["audit_logs"] = logs[:1000]
        _save_local_store(store)
        return entry

    async def list_audit_logs(
        self,
        page: int = 1,
        limit: int = 30,
        event_type: Optional[str] = None,
        entity_type: Optional[str] = None,
    ) -> Dict[str, Any]:
        offset = max(0, (page - 1) * limit)
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                where_clauses = ["1=1"]
                params: List[Any] = []
                if event_type and event_type != "all":
                    params.append(event_type)
                    where_clauses.append(f"event_type = ${len(params)}")
                if entity_type and entity_type != "all":
                    params.append(entity_type)
                    where_clauses.append(f"entity_type = ${len(params)}")
                where_sql = " AND ".join(where_clauses)
                total = await conn.fetchval(f"SELECT count(*)::int FROM audit_logs WHERE {where_sql}", *params)
                params.extend([limit, offset])
                rows = await conn.fetch(
                    f"SELECT * FROM audit_logs WHERE {where_sql} ORDER BY created_at DESC LIMIT ${len(params)-1} OFFSET ${len(params)}",
                    *params
                )
                return {"items": [_row_to_generic(r) for r in rows], "total": total or 0, "page": page, "limit": limit}

        store = _load_local_store()
        logs = list(store.get("audit_logs", []))
        if event_type and event_type != "all":
            logs = [l for l in logs if l.get("event_type") == event_type]
        if entity_type and entity_type != "all":
            logs = [l for l in logs if l.get("entity_type") == entity_type]
        total = len(logs)
        return {"items": logs[offset:offset + limit], "total": total, "page": page, "limit": limit}

    # ------------------------------------------------------------------
    # GEO — GENERATIVE ENGINE OPTIMIZATION
    # ------------------------------------------------------------------
    async def get_geo_config(self) -> Dict[str, Any]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow("SELECT entity, llms_txt, crawlers FROM geo_settings WHERE id = 'current' LIMIT 1")
                if row:
                    return {
                        "entity": _parse_json_col(row["entity"], DEFAULT_GEO_SETTINGS["entity"]),
                        "llms_txt": _parse_json_col(row["llms_txt"], DEFAULT_GEO_SETTINGS["llms_txt"]),
                        "crawlers": _parse_json_col(row["crawlers"], DEFAULT_GEO_SETTINGS["crawlers"]),
                    }
                return copy.deepcopy(DEFAULT_GEO_SETTINGS)

        store = _load_local_store()
        geo = store.get("geo_settings")
        if not geo or not isinstance(geo, dict):
            geo = copy.deepcopy(DEFAULT_GEO_SETTINGS)
            store["geo_settings"] = geo
            _save_local_store(store)
        return {
            "entity": {**DEFAULT_GEO_SETTINGS["entity"], **(geo.get("entity") or {})},
            "llms_txt": {**DEFAULT_GEO_SETTINGS["llms_txt"], **(geo.get("llms_txt") or {})},
            "crawlers": {**DEFAULT_GEO_SETTINGS["crawlers"], **(geo.get("crawlers") or {})},
        }

    async def update_geo_config(self, data: Dict[str, Any]) -> Dict[str, Any]:
        existing = await self.get_geo_config()
        for section in ("entity", "llms_txt", "crawlers"):
            if section in data and isinstance(data[section], dict):
                existing[section] = {**existing.get(section, {}), **data[section]}

        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO geo_settings (id, entity, llms_txt, crawlers, updated_at)
                    VALUES ('current', $1::jsonb, $2::jsonb, $3::jsonb, NOW())
                    ON CONFLICT (id) DO UPDATE SET
                        entity = EXCLUDED.entity,
                        llms_txt = EXCLUDED.llms_txt,
                        crawlers = EXCLUDED.crawlers,
                        updated_at = EXCLUDED.updated_at
                    """,
                    json.dumps(existing["entity"]),
                    json.dumps(existing["llms_txt"]),
                    json.dumps(existing["crawlers"]),
                )
            return existing

        store = _load_local_store()
        store["geo_settings"] = existing
        _save_local_store(store)
        return existing

    async def list_geo_visibility(self, platform: Optional[str] = None) -> List[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                if platform and platform != "all":
                    rows = await conn.fetch(
                        "SELECT * FROM geo_visibility_checks WHERE lower(platform) = lower($1) ORDER BY tested_at DESC LIMIT 200",
                        platform
                    )
                else:
                    rows = await conn.fetch("SELECT * FROM geo_visibility_checks ORDER BY tested_at DESC LIMIT 200")
                return [_row_to_generic(r) for r in rows]

        store = _load_local_store()
        items = list(store.get("geo_visibility_checks", []))
        if platform and platform != "all":
            items = [i for i in items if (i.get("platform") or "").lower() == platform.lower()]
        items.sort(key=lambda x: x.get("tested_at") or "", reverse=True)
        return items

    async def create_geo_visibility(self, data: Dict[str, Any]) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        entry = {
            "id": str(uuid.uuid4()),
            "prompt": str(data.get("prompt", "")).strip(),
            "platform": str(data.get("platform", "ChatGPT")).strip(),
            "tested_at": str(data.get("tested_at") or now.isoformat()),
            "brand_mentioned": bool(data.get("brand_mentioned", False)),
            "brand_cited": bool(data.get("brand_cited", False)),
            "cited_url": str(data.get("cited_url", "")).strip(),
            "prominence": str(data.get("prominence", "none")),
            "accuracy": str(data.get("accuracy", "accurate")),
            "sentiment": str(data.get("sentiment", "neutral")),
            "notes": str(data.get("notes", "")).strip(),
            "created_at": now.isoformat(),
        }
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                tested_dt = datetime.fromisoformat(entry["tested_at"].replace("Z", "+00:00")) if entry["tested_at"] else now
                await conn.execute(
                    """
                    INSERT INTO geo_visibility_checks (
                        id, prompt, platform, tested_at, brand_mentioned, brand_cited,
                        cited_url, prominence, accuracy, sentiment, notes, created_at
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
                    """,
                    entry["id"], entry["prompt"], entry["platform"], tested_dt,
                    entry["brand_mentioned"], entry["brand_cited"], entry["cited_url"],
                    entry["prominence"], entry["accuracy"], entry["sentiment"], entry["notes"]
                )
            return entry

        store = _load_local_store()
        items = store.get("geo_visibility_checks", [])
        items.insert(0, entry)
        store["geo_visibility_checks"] = items[:500]
        _save_local_store(store)
        return entry

    async def delete_geo_visibility(self, entry_id: str) -> bool:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                res = await conn.execute("DELETE FROM geo_visibility_checks WHERE id = $1", entry_id)
                return "DELETE 1" in res

        store = _load_local_store()
        orig = store.get("geo_visibility_checks", [])
        filtered = [i for i in orig if i.get("id") != entry_id]
        if len(filtered) < len(orig):
            store["geo_visibility_checks"] = filtered
            _save_local_store(store)
            return True
        return False

    # ------------------------------------------------------------------
    # AEO — ANSWER ENGINE OPTIMIZATION (FAQs)
    # ------------------------------------------------------------------
    async def list_faqs(
        self,
        published_only: bool = False,
        category: Optional[str] = None,
        page_slug: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                where = ["1=1"]
                params: List[Any] = []
                if published_only:
                    where.append("status = 'published'")
                if category and category != "all":
                    params.append(category)
                    where.append(f"category = ${len(params)}")
                if page_slug and page_slug != "all":
                    params.append(page_slug)
                    where.append(f"page_slug = ${len(params)}")
                rows = await conn.fetch(
                    f"SELECT * FROM aeo_faqs WHERE {' AND '.join(where)} ORDER BY display_order ASC, created_at ASC",
                    *params
                )
                return [_row_to_generic(r, ["internal_links"]) for r in rows]

        store = _load_local_store()
        if "aeo_faqs" not in store:
            store["aeo_faqs"] = copy.deepcopy(DEFAULT_AEO_FAQS)
            _save_local_store(store)
        faqs = list(store.get("aeo_faqs", []))
        if published_only:
            faqs = [f for f in faqs if f.get("status") == "published"]
        if category and category != "all":
            faqs = [f for f in faqs if f.get("category") == category]
        if page_slug and page_slug != "all":
            faqs = [f for f in faqs if f.get("page_slug") == page_slug]
        faqs.sort(key=lambda x: (int(x.get("display_order", 0)), x.get("id", "")))
        return faqs

    async def create_faq(self, data: Dict[str, Any]) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        q = str(data.get("question", "")).strip()
        slug = str(data.get("slug") or re.sub(r"[^a-z0-9]+", "-", q.lower()).strip("-"))[:160]
        faq = {
            "id": f"faq-{uuid.uuid4().hex[:8]}",
            "question": q,
            "direct_answer": str(data.get("direct_answer", "")).strip(),
            "detailed_answer": str(data.get("detailed_answer", "")).strip(),
            "slug": slug,
            "category": str(data.get("category", "General")),
            "service_id": str(data.get("service_id", "")),
            "page_slug": str(data.get("page_slug", "services")),
            "target_question": str(data.get("target_question", "")),
            "search_intent": str(data.get("search_intent", "commercial")),
            "internal_links": [str(l) for l in (data.get("internal_links") or []) if str(l).strip()],
            "status": str(data.get("status", "draft")),
            "display_order": int(data.get("display_order", 0)),
            "created_at": now.isoformat(),
            "updated_at": now.isoformat(),
        }
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO aeo_faqs (
                        id, question, direct_answer, detailed_answer, slug, category,
                        service_id, page_slug, target_question, search_intent,
                        internal_links, status, display_order, created_at, updated_at
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, NOW(), NOW())
                    """,
                    faq["id"], faq["question"], faq["direct_answer"], faq["detailed_answer"],
                    faq["slug"], faq["category"], faq["service_id"], faq["page_slug"],
                    faq["target_question"], faq["search_intent"], json.dumps(faq["internal_links"]),
                    faq["status"], faq["display_order"]
                )
            return faq

        store = _load_local_store()
        faqs = store.get("aeo_faqs", copy.deepcopy(DEFAULT_AEO_FAQS))
        faqs.append(faq)
        store["aeo_faqs"] = faqs
        _save_local_store(store)
        return faq

    async def update_faq(self, faq_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        now = datetime.now(timezone.utc)
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow("SELECT * FROM aeo_faqs WHERE id = $1 LIMIT 1", faq_id)
                if not row:
                    return None
                existing = _row_to_generic(row, ["internal_links"])
                merged = {**existing, **data, "updated_at": now.isoformat()}
                await conn.execute(
                    """
                    UPDATE aeo_faqs SET
                        question = $2, direct_answer = $3, detailed_answer = $4, slug = $5,
                        category = $6, service_id = $7, page_slug = $8, target_question = $9,
                        search_intent = $10, internal_links = $11::jsonb, status = $12,
                        display_order = $13, updated_at = NOW()
                    WHERE id = $1
                    """,
                    faq_id, merged["question"], merged["direct_answer"], merged.get("detailed_answer", ""),
                    merged["slug"], merged["category"], merged.get("service_id", ""),
                    merged.get("page_slug", "services"), merged.get("target_question", ""),
                    merged.get("search_intent", "commercial"), json.dumps(merged.get("internal_links") or []),
                    merged.get("status", "draft"), int(merged.get("display_order", 0))
                )
                return merged

        store = _load_local_store()
        faqs = store.get("aeo_faqs", copy.deepcopy(DEFAULT_AEO_FAQS))
        for i, f in enumerate(faqs):
            if f.get("id") == faq_id:
                merged = {**f, **data, "updated_at": now.isoformat()}
                faqs[i] = merged
                store["aeo_faqs"] = faqs
                _save_local_store(store)
                return merged
        return None

    async def delete_faq(self, faq_id: str) -> bool:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                res = await conn.execute("DELETE FROM aeo_faqs WHERE id = $1", faq_id)
                return "DELETE 1" in res

        store = _load_local_store()
        orig = store.get("aeo_faqs", copy.deepcopy(DEFAULT_AEO_FAQS))
        filtered = [f for f in orig if f.get("id") != faq_id]
        if len(filtered) < len(orig):
            store["aeo_faqs"] = filtered
            _save_local_store(store)
            return True
        return False

    async def reorder_faqs(self, ordered_ids: List[str]) -> bool:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                for idx, fid in enumerate(ordered_ids, 1):
                    await conn.execute("UPDATE aeo_faqs SET display_order = $1 WHERE id = $2", idx, fid)
            return True

        store = _load_local_store()
        faqs = store.get("aeo_faqs", copy.deepcopy(DEFAULT_AEO_FAQS))
        order_map = {fid: idx for idx, fid in enumerate(ordered_ids, 1)}
        for f in faqs:
            if f.get("id") in order_map:
                f["display_order"] = order_map[f["id"]]
        store["aeo_faqs"] = faqs
        _save_local_store(store)
        return True

    # ------------------------------------------------------------------
    # SXO — AUDITS, PAGESPEED & UX CHECKLIST
    # ------------------------------------------------------------------
    async def list_sxo_audits(self, limit: int = 25) -> List[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                rows = await conn.fetch("SELECT * FROM sxo_audits ORDER BY created_at DESC LIMIT $1", limit)
                return [_row_to_generic(r, ["results"]) for r in rows]

        store = _load_local_store()
        audits = list(store.get("sxo_audits", []))
        return audits[:limit]

    async def save_sxo_audit(self, audit: Dict[str, Any]) -> Dict[str, Any]:
        audit["id"] = audit.get("id") or str(uuid.uuid4())
        audit["created_at"] = audit.get("created_at") or datetime.now(timezone.utc).isoformat()
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO sxo_audits (id, audit_type, target_url, strategy, score, results, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW())
                    """,
                    audit["id"], audit.get("audit_type", "technical"),
                    audit.get("target_url", ""), audit.get("strategy", "mobile"),
                    int(audit.get("score", 0)), json.dumps(audit.get("results") or {})
                )
            return audit

        store = _load_local_store()
        audits = store.get("sxo_audits", [])
        audits.insert(0, audit)
        store["sxo_audits"] = audits[:100]
        _save_local_store(store)
        return audit

    async def get_sxo_checklist(self) -> List[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                row = await conn.fetchrow("SELECT items FROM sxo_checklist WHERE id = 'current' LIMIT 1")
                if row:
                    return _parse_json_col(row["items"], DEFAULT_SXO_CHECKLIST)
                return copy.deepcopy(DEFAULT_SXO_CHECKLIST)

        store = _load_local_store()
        if "sxo_checklist" not in store:
            store["sxo_checklist"] = copy.deepcopy(DEFAULT_SXO_CHECKLIST)
            _save_local_store(store)
        return store.get("sxo_checklist", copy.deepcopy(DEFAULT_SXO_CHECKLIST))

    async def update_sxo_checklist(self, items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO sxo_checklist (id, items, updated_at)
                    VALUES ('current', $1::jsonb, NOW())
                    ON CONFLICT (id) DO UPDATE SET items = EXCLUDED.items, updated_at = NOW()
                    """,
                    json.dumps(items)
                )
            return items

        store = _load_local_store()
        store["sxo_checklist"] = items
        _save_local_store(store)
        return items

    # ------------------------------------------------------------------
    # CRO — PRIVACY-CONSCIOUS CONVERSION TRACKING
    # ------------------------------------------------------------------
    async def record_cro_event(self, event: Dict[str, Any]) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        entry = {
            "id": str(uuid.uuid4()),
            "event_type": str(event.get("event_type", "page_view"))[:40],
            "page_path": str(event.get("page_path", "/"))[:200],
            "cta_id": str(event.get("cta_id", ""))[:80],
            "utm_source": str(event.get("utm_source", ""))[:80],
            "utm_medium": str(event.get("utm_medium", ""))[:80],
            "utm_campaign": str(event.get("utm_campaign", ""))[:80],
            "device_category": str(event.get("device_category", "desktop"))[:20],
            "created_at": now.isoformat(),
        }
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO cro_events (
                        id, event_type, page_path, cta_id, utm_source, utm_medium,
                        utm_campaign, device_category, created_at
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
                    """,
                    entry["id"], entry["event_type"], entry["page_path"], entry["cta_id"],
                    entry["utm_source"], entry["utm_medium"], entry["utm_campaign"],
                    entry["device_category"]
                )
            return entry

        store = _load_local_store()
        events = store.get("cro_events", [])
        events.insert(0, entry)
        store["cro_events"] = events[:5000]
        _save_local_store(store)
        return entry

    async def get_cro_analytics(
        self,
        days: int = 30,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
    ) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        if start_date:
            cutoff_start = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
            if cutoff_start.tzinfo is None:
                cutoff_start = cutoff_start.replace(tzinfo=timezone.utc)
        else:
            cutoff_start = now - timedelta(days=days)

        cutoff_end = now
        if end_date:
            cutoff_end = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
            if cutoff_end.tzinfo is None:
                cutoff_end = cutoff_end.replace(tzinfo=timezone.utc)
            cutoff_end = cutoff_end.replace(hour=23, minute=59, second=59)

        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                rows = await conn.fetch(
                    "SELECT event_type, page_path, cta_id, utm_source, utm_medium, utm_campaign, device_category, created_at FROM cro_events WHERE created_at >= $1 AND created_at <= $2",
                    cutoff_start, cutoff_end
                )
                events = [_row_to_generic(r) for r in rows]
        else:
            store = _load_local_store()
            raw_events = store.get("cro_events", [])
            events = []
            for e in raw_events:
                ts_str = e.get("created_at") or ""
                if ts_str >= cutoff_start.isoformat() and ts_str <= cutoff_end.isoformat():
                    events.append(e)

        counts: Dict[str, int] = {}
        cta_map: Dict[str, int] = {}
        utm_map: Dict[str, Dict[str, Any]] = {}
        daily_map: Dict[str, Dict[str, int]] = {}

        for e in events:
            et = e.get("event_type", "page_view")
            counts[et] = counts.get(et, 0) + 1

            cta = (e.get("cta_id") or "").strip()
            if cta:
                cta_map[cta] = cta_map.get(cta, 0) + 1

            src = (e.get("utm_source") or "").strip()
            med = (e.get("utm_medium") or "").strip()
            camp = (e.get("utm_campaign") or "").strip()
            if src or med or camp:
                key = f"{src or '(none)'}|{med or '(none)'}|{camp or '(none)'}"
                if key not in utm_map:
                    utm_map[key] = {
                        "source": src or "(direct)",
                        "medium": med or "(none)",
                        "campaign": camp or "(none)",
                        "events": 0,
                        "conversions": 0,
                    }
                utm_map[key]["events"] += 1
                if et in ("contact_form_submit", "newsletter_submit", "whatsapp_click", "discovery_call_click"):
                    utm_map[key]["conversions"] += 1

            day = (e.get("created_at") or "")[:10]
            if day:
                if day not in daily_map:
                    daily_map[day] = {"date": day, "page_views": 0, "cta_clicks": 0, "submissions": 0}
                if et == "page_view":
                    daily_map[day]["page_views"] += 1
                elif et in ("whatsapp_click", "discovery_call_click", "service_cta_click"):
                    daily_map[day]["cta_clicks"] += 1
                elif et in ("contact_form_submit", "newsletter_submit"):
                    daily_map[day]["submissions"] += 1

        page_views = counts.get("page_view", 0)
        whatsapp_clicks = counts.get("whatsapp_click", 0)
        discovery_clicks = counts.get("discovery_call_click", 0)
        service_cta_clicks = counts.get("service_cta_click", 0)
        total_cta_clicks = whatsapp_clicks + discovery_clicks + service_cta_clicks
        contact_submits = counts.get("contact_form_submit", 0)
        newsletter_submits = counts.get("newsletter_submit", 0)
        case_study_views = counts.get("case_study_view", 0)

        ctr = round((total_cta_clicks / page_views * 100), 2) if page_views > 0 else 0.0
        cvr = round((contact_submits / page_views * 100), 2) if page_views > 0 else 0.0

        return {
            "total_events": len(events),
            "summary": {
                "page_views": page_views,
                "cta_clicks": total_cta_clicks,
                "whatsapp_clicks": whatsapp_clicks,
                "discovery_call_clicks": discovery_clicks,
                "service_cta_clicks": service_cta_clicks,
                "contact_form_starts": counts.get("contact_form_start", 0),
                "contact_form_submissions": contact_submits,
                "newsletter_submissions": newsletter_submits,
                "case_study_views": case_study_views,
                "cta_click_rate_pct": ctr,
                "contact_conversion_rate_pct": cvr,
            },
            "funnel": [
                {"stage": "Page Views", "count": page_views},
                {"stage": "CTA Clicks", "count": total_cta_clicks},
                {"stage": "Contact Submissions", "count": contact_submits},
            ],
            "cta_performance": sorted(
                [{"cta_id": k, "clicks": v} for k, v in cta_map.items()],
                key=lambda x: x["clicks"],
                reverse=True,
            ),
            "utm_attribution": sorted(list(utm_map.values()), key=lambda x: x["events"], reverse=True),
            "daily_series": sorted(list(daily_map.values()), key=lambda x: x["date"]),
        }

    # ------------------------------------------------------------------
    # UNIFIED PAGE OPTIMIZER AUDITS
    # ------------------------------------------------------------------
    async def list_optimizer_audits(self, page_key: Optional[str] = None, limit: int = 30) -> List[Dict[str, Any]]:
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                if page_key and page_key != "all":
                    rows = await conn.fetch(
                        "SELECT * FROM optimizer_audits WHERE page_key = $1 ORDER BY created_at DESC LIMIT $2",
                        page_key, limit
                    )
                else:
                    rows = await conn.fetch("SELECT * FROM optimizer_audits ORDER BY created_at DESC LIMIT $1", limit)
                return [_row_to_generic(r, ["checks", "category_scores"]) for r in rows]

        store = _load_local_store()
        audits = list(store.get("optimizer_audits", []))
        if page_key and page_key != "all":
            audits = [a for a in audits if a.get("page_key") == page_key]
        return audits[:limit]

    async def save_optimizer_audit(self, audit: Dict[str, Any]) -> Dict[str, Any]:
        audit["id"] = audit.get("id") or str(uuid.uuid4())
        audit["created_at"] = audit.get("created_at") or datetime.now(timezone.utc).isoformat()
        if self.storage_mode == "postgres":
            self._require_pg_pool()
            async with self.pg_pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO optimizer_audits (id, page_key, page_label, overall_score, category_scores, checks, created_at)
                    VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, NOW())
                    """,
                    audit["id"], audit.get("page_key", ""), audit.get("page_label", ""),
                    int(audit.get("overall_score", 0)),
                    json.dumps(audit.get("category_scores") or {}),
                    json.dumps(audit.get("checks") or []),
                )
            return audit

        store = _load_local_store()
        audits = store.get("optimizer_audits", [])
        audits.insert(0, audit)
        store["optimizer_audits"] = audits[:100]
        _save_local_store(store)
        return audit


admin_db = AdminDatabase()
