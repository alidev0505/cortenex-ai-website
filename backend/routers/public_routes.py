from fastapi import APIRouter, HTTPException, status, Query, Request
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Literal
from datetime import datetime, timezone
from admin_db import admin_db
from rate_limit import cro_event_limiter

router = APIRouter(prefix="/public", tags=["public"])


class CroEventCreate(BaseModel):
    event_type: Literal[
        "page_view",
        "whatsapp_click",
        "discovery_call_click",
        "contact_form_start",
        "contact_form_submit",
        "newsletter_submit",
        "case_study_view",
        "service_cta_click",
    ]
    page_path: str = Field(default="/", min_length=1, max_length=200)
    cta_id: Optional[str] = Field(default="", max_length=80)
    utm_source: Optional[str] = Field(default="", max_length=80)
    utm_medium: Optional[str] = Field(default="", max_length=80)
    utm_campaign: Optional[str] = Field(default="", max_length=80)
    device_category: Optional[Literal["mobile", "tablet", "desktop"]] = "desktop"


def sanitize_public_project_summary(p: Dict[str, Any]) -> Dict[str, Any]:
    """Safe public card data for Work listing page."""
    return {
        "id": p.get("id"),
        "title": p.get("title"),
        "slug": p.get("slug"),
        "category": p.get("category"),
        "industry": p.get("industry", "general"),
        "label": p.get("label"),
        "client": p.get("client"),
        "summary": p.get("summary"),
        "problem": p.get("problem"),
        "built": p.get("built"),
        "loom_url": p.get("loom_url"),
        "loom_embed_url": p.get("loom_embed_url"),
        "video": p.get("video", "database"),
        "thumbnail_url": p.get("thumbnail_url"),
        "cover_image_url": p.get("cover_image_url"),
        "metrics": p.get("metrics", []),
        "display_order": p.get("display_order", 0),
        "status": p.get("status"),
        "created_at": p.get("created_at"),
    }


def sanitize_public_project_detail(p: Dict[str, Any]) -> Dict[str, Any]:
    """Complete safe public case study detail."""
    return {
        "id": p.get("id"),
        "title": p.get("title"),
        "slug": p.get("slug"),
        "category": p.get("category"),
        "industry": p.get("industry", "general"),
        "label": p.get("label"),
        "client": p.get("client"),
        "duration": p.get("duration"),
        "team": p.get("team"),
        "summary": p.get("summary"),
        "problem": p.get("problem"),
        "built": p.get("built"),
        "loom_url": p.get("loom_url"),
        "loom_embed_url": p.get("loom_embed_url"),
        "video": p.get("video", "database"),
        "thumbnail_url": p.get("thumbnail_url"),
        "cover_image_url": p.get("cover_image_url"),
        "story": p.get("story", {"context": "", "approach": "", "outcome": ""}),
        "architecture": p.get("architecture", []),
        "stack": p.get("stack", []),
        "metrics": p.get("metrics", []),
        "quote": p.get("quote", {"text": "", "name": "", "role": ""}),
        "screenshots": p.get("screenshots", []),
        "live_url": p.get("live_url"),
        "demo_url": p.get("demo_url"),
        "github_url": p.get("github_url"),
        "seo_title": p.get("seo_title", ""),
        "seo_description": p.get("seo_description", ""),
        "focus_keyword": p.get("focus_keyword", ""),
        "canonical_url": p.get("canonical_url", ""),
        "og_title": p.get("og_title", ""),
        "og_description": p.get("og_description", ""),
        "og_image": p.get("og_image", ""),
        "robots": p.get("robots", "index, follow"),
        "display_order": p.get("display_order", 0),
        "status": p.get("status"),
        "created_at": p.get("created_at"),
        "updated_at": p.get("updated_at"),
    }


@router.get("/projects")
async def get_public_projects(industry: Optional[str] = Query(None)):
    """Public portfolio listing (published only)."""
    all_projects = await admin_db.list_projects(status="published")
    if industry and industry.lower() != "all":
        all_projects = [p for p in all_projects if p.get("industry", "").lower() == industry.lower()]

    all_projects.sort(key=lambda x: (x.get("display_order", 0), x.get("created_at", "")))
    sanitized = [sanitize_public_project_summary(p) for p in all_projects]
    return {"projects": sanitized, "total": len(sanitized)}


@router.get("/projects/{slug}")
async def get_public_project_by_slug(slug: str):
    """Public case study detail by slug (404 if draft or non-existent)."""
    project = await admin_db.get_project(slug)
    if not project or project.get("status") != "published":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case study not found or is currently private."
        )
    return {"project": sanitize_public_project_detail(project)}


@router.get("/seo")
async def get_public_seo():
    """Public read-only normalized SEO metadata."""
    return await admin_db.get_seo_settings()


@router.get("/faqs")
async def get_public_faqs(
    page_slug: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
):
    """Public published FAQs for AEO rendering and FAQPage JSON-LD."""
    faqs = await admin_db.list_faqs(published_only=True, category=category, page_slug=page_slug)
    return {"faqs": faqs, "total": len(faqs)}


@router.get("/geo")
async def get_public_geo_entity():
    """Public read-only verified entity information for JSON-LD."""
    geo = await admin_db.get_geo_config()
    return {"entity": geo.get("entity", {})}


@router.post("/events", status_code=status.HTTP_202_ACCEPTED)
async def ingest_public_cro_event(request: Request, payload: CroEventCreate):
    """Privacy-conscious first-party conversion event ingestion (zero PII/IP/UA)."""
    cro_event_limiter.check(request, scope="cro_events")
    await admin_db.record_cro_event(payload.model_dump())
    return {"recorded": True}


@router.get("/sitemap.xml")
async def get_public_sitemap():
    """Dynamic XML Sitemap (published items only, excluding noindex)."""
    from fastapi import Response
    base_url = "https://cortenexai.com"
    projects = await admin_db.list_projects(status="published")
    now_date = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    static_routes = [
        {"path": "", "priority": "1.0", "changefreq": "weekly"},
        {"path": "services", "priority": "0.9", "changefreq": "monthly"},
        {"path": "work", "priority": "0.8", "changefreq": "weekly"},
        {"path": "about", "priority": "0.7", "changefreq": "monthly"},
        {"path": "contact", "priority": "0.9", "changefreq": "monthly"},
    ]

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]

    for item in static_routes:
        loc = f"{base_url}/{item['path']}" if item["path"] else f"{base_url}/"
        lines.append("  <url>")
        lines.append(f"    <loc>{loc}</loc>")
        lines.append(f"    <lastmod>{now_date}</lastmod>")
        lines.append(f"    <changefreq>{item['changefreq']}</changefreq>")
        lines.append(f"    <priority>{item['priority']}</priority>")
        lines.append("  </url>")

    for p in projects:
        if p.get("status") == "published" and "noindex" not in p.get("robots", "").lower():
            slug = p.get("slug")
            raw_mod = p.get("updated_at") or p.get("created_at") or now_date
            mod_str = str(raw_mod)[:10] if str(raw_mod) else now_date
            lines.append("  <url>")
            lines.append(f"    <loc>{base_url}/work/{slug}</loc>")
            lines.append(f"    <lastmod>{mod_str}</lastmod>")
            lines.append("    <changefreq>monthly</changefreq>")
            lines.append("    <priority>0.7</priority>")
            lines.append("  </url>")

    lines.append("</urlset>")
    return Response(content="\n".join(lines), media_type="application/xml")
