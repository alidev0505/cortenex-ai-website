"""
Cortenex AI — Phase 3 Search & Growth Optimization Backend Router
Covers:
  - Module A: GEO (Generative Engine Optimization)
  - Module B: AEO (Answer Engine Optimization / FAQs)
  - Module C: SXO (Search Experience Optimization & PageSpeed Insights)
  - Module D: CRO (Conversion Rate Optimization)
  - Module E: Unified Page Optimizer (SEO + GEO + AEO + SXO + CRO)
"""

import os
import json
import asyncio
import urllib.request
import urllib.error
import urllib.parse
from html.parser import HTMLParser
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any, Literal
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field, EmailStr, field_validator

from admin_auth import get_current_admin, require_role, is_safe_url
from admin_db import admin_db

router = APIRouter(prefix="/admin/growth", tags=["growth"])

AI_BOTS = [
    {"bot": "GPTBot", "provider": "OpenAI (ChatGPT training)", "purpose": "AI model training & knowledge ingestion"},
    {"bot": "OAI-SearchBot", "provider": "OpenAI (ChatGPT Search)", "purpose": "Real-time search citations in ChatGPT"},
    {"bot": "ClaudeBot", "provider": "Anthropic (Claude)", "purpose": "Web retrieval & indexing for Claude"},
    {"bot": "PerplexityBot", "provider": "Perplexity AI", "purpose": "Live answer citations & source indexing"},
    {"bot": "Google-Extended", "provider": "Google (Gemini / Vertex)", "purpose": "Gemini & AI Overviews grounding control"},
]


# ------------------------------------------------------------------
# PYDANTIC SCHEMAS
# ------------------------------------------------------------------
class EntityAddressPayload(BaseModel):
    locality: str = Field(default="Karachi", max_length=120)
    country: str = Field(default="PK", max_length=20)
    display: str = Field(default="Karachi, Pakistan", max_length=200)


class GeoEntityPayload(BaseModel):
    business_name: str = Field(min_length=1, max_length=160)
    organization_type: str = Field(default="ProfessionalService", max_length=80)
    website_url: str = Field(min_length=4, max_length=255)
    logo_url: Optional[str] = Field(default="", max_length=500)
    business_description: str = Field(min_length=5, max_length=1200)
    official_email: EmailStr
    secondary_email: Optional[str] = Field(default="", max_length=255)
    phone: Optional[str] = Field(default="", max_length=40)
    whatsapp: Optional[str] = Field(default="", max_length=40)
    phone_mismatch_confirmed: Optional[bool] = False
    phone_mismatch_note: Optional[str] = Field(default="", max_length=400)
    address: Optional[EntityAddressPayload] = None
    services: List[str] = []
    industries: List[str] = []
    expertise: List[str] = []
    company_facts: List[str] = []
    social_links: List[str] = []

    @field_validator("website_url", "logo_url")
    @classmethod
    def validate_urls(cls, v: Optional[str]) -> Optional[str]:
        if v and not is_safe_url(v, allow_relative=False):
            raise ValueError("Entity URLs must use http:// or https://")
        return v

    @field_validator("social_links")
    @classmethod
    def validate_socials(cls, v: List[str]) -> List[str]:
        for link in v:
            if link and not is_safe_url(link, allow_relative=False):
                raise ValueError("Social links must use http:// or https://")
        return v


class LlmsTxtPayload(BaseModel):
    auto_generate: bool = True
    custom_content: Optional[str] = Field(default="", max_length=25000)


class CrawlersPayload(BaseModel):
    crawlers: Dict[str, Literal["allow", "disallow"]]


class GeoVisibilityPayload(BaseModel):
    prompt: str = Field(min_length=3, max_length=500)
    platform: Literal["ChatGPT", "Gemini", "Claude", "Perplexity", "Other"]
    tested_at: Optional[str] = None
    brand_mentioned: bool = False
    brand_cited: bool = False
    cited_url: Optional[str] = Field(default="", max_length=500)
    prominence: Literal["primary", "secondary", "footer", "none"] = "none"
    accuracy: Literal["accurate", "partial", "inaccurate", "not_applicable"] = "accurate"
    sentiment: Literal["positive", "neutral", "negative"] = "neutral"
    notes: Optional[str] = Field(default="", max_length=1500)

    @field_validator("cited_url")
    @classmethod
    def validate_cited_url(cls, v: Optional[str]) -> Optional[str]:
        if v and not is_safe_url(v, allow_relative=False):
            raise ValueError("Cited URL must use http:// or https://")
        return v


class FaqPayload(BaseModel):
    question: str = Field(min_length=5, max_length=400)
    direct_answer: str = Field(min_length=10, max_length=2500)
    detailed_answer: Optional[str] = Field(default="", max_length=5000)
    slug: Optional[str] = Field(default="", max_length=160)
    category: str = Field(default="General", max_length=80)
    service_id: Optional[str] = Field(default="", max_length=80)
    page_slug: str = Field(default="services", max_length=80)
    target_question: Optional[str] = Field(default="", max_length=400)
    search_intent: Literal["informational", "commercial", "transactional", "navigational"] = "commercial"
    internal_links: Optional[List[str]] = []
    status: Literal["draft", "published"] = "draft"
    display_order: int = 0


class FaqReorderPayload(BaseModel):
    ordered_ids: List[str] = Field(min_length=1, max_length=200)


class SxoAuditRequest(BaseModel):
    target_url: Optional[str] = Field(default=None, max_length=500)

    @field_validator("target_url")
    @classmethod
    def validate_target(cls, v: Optional[str]) -> Optional[str]:
        if v and not is_safe_url(v, allow_relative=False):
            raise ValueError("Target URL must use http:// or https://")
        return v


class PageSpeedRequest(BaseModel):
    url: str = Field(default="https://cortenexai.com", max_length=500)
    strategy: Literal["mobile", "desktop"] = "mobile"

    @field_validator("url")
    @classmethod
    def validate_url(cls, v: str) -> str:
        if not is_safe_url(v, allow_relative=False):
            raise ValueError("URL must use http:// or https://")
        return v


class ChecklistUpdatePayload(BaseModel):
    items: List[Dict[str, Any]]


class OptimizerAnalyzePayload(BaseModel):
    page_key: str = Field(min_length=1, max_length=160)
    save_audit: bool = True


# ------------------------------------------------------------------
# HELPER FUNCTIONS (LLMS.TXT, JSON-LD, HTML PARSER)
# ------------------------------------------------------------------
async def build_llms_txt_content() -> str:
    geo = await admin_db.get_geo_config()
    llms_cfg = geo.get("llms_txt", {})
    if not llms_cfg.get("auto_generate", True) and (llms_cfg.get("custom_content") or "").strip():
        return llms_cfg["custom_content"]

    entity = geo.get("entity", {})
    base_url = (entity.get("website_url") or "https://cortenexai.com").rstrip("/")
    projects = await admin_db.list_projects(status="published")
    faqs = await admin_db.list_faqs(published_only=True)

    lines = [
        f"# {entity.get('business_name', 'Cortenex AI')}",
        "",
        f"> {entity.get('business_description', '')}",
        "",
        "## Core Information",
        f"- Website: {base_url}",
        f"- Location: {(entity.get('address') or {}).get('display', 'Karachi, Pakistan')}",
        f"- Contact Email: {entity.get('official_email', 'hello@cortenexai.com')}",
    ]
    if entity.get("whatsapp"):
        lines.append(f"- WhatsApp: {entity.get('whatsapp')}")
    lines.extend([
        "",
        "## Public Pages",
        f"- [Home]({base_url}/)",
        f"- [Services]({base_url}/services)",
        f"- [Case Studies & Portfolio]({base_url}/work)",
        f"- [About]({base_url}/about)",
        f"- [Contact]({base_url}/contact)",
        "",
        "## Services",
    ])
    for svc in entity.get("services", []):
        lines.append(f"- {svc}")

    if entity.get("industries"):
        lines.extend(["", "## Industries Served"])
        for ind in entity["industries"]:
            lines.append(f"- {ind}")

    if entity.get("company_facts"):
        lines.extend(["", "## Key Facts"])
        for fact in entity["company_facts"]:
            lines.append(f"- {fact}")

    if projects:
        lines.extend(["", "## Published Case Studies"])
        for p in projects:
            summary = (p.get("summary") or p.get("problem") or "").replace("\n", " ").strip()
            lines.append(f"- [{p.get('title')}]({base_url}/work/{p.get('slug')}): {summary[:220]}")

    if faqs:
        lines.extend(["", "## Frequently Asked Questions"])
        for f in faqs[:10]:
            lines.append(f"- **{f.get('question')}** {f.get('direct_answer')}")

    return "\n".join(lines) + "\n"


def build_entity_schemas(entity: Dict[str, Any], faqs: List[Dict[str, Any]]) -> Dict[str, Any]:
    base_url = (entity.get("website_url") or "https://cortenexai.com").rstrip("/")
    addr = entity.get("address") or {}
    org_schema = {
        "@context": "https://schema.org",
        "@type": entity.get("organization_type", "ProfessionalService"),
        "name": entity.get("business_name", "Cortenex AI"),
        "url": base_url,
        "logo": entity.get("logo_url", f"{base_url}/favicon.svg"),
        "description": entity.get("business_description", ""),
        "email": entity.get("official_email", "hello@cortenexai.com"),
        "address": {
            "@type": "PostalAddress",
            "addressLocality": addr.get("locality", "Karachi"),
            "addressCountry": addr.get("country", "PK"),
        },
        "sameAs": [s for s in entity.get("social_links", []) if s],
    }
    if entity.get("phone"):
        org_schema["telephone"] = entity["phone"]

    website_schema = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": entity.get("business_name", "Cortenex AI"),
        "url": base_url,
    }

    service_schema = {
        "@context": "https://schema.org",
        "@type": "Service",
        "serviceType": "AI Automation & Custom Software Engineering",
        "provider": {
            "@type": "Organization",
            "name": entity.get("business_name", "Cortenex AI"),
            "url": base_url,
        },
        "hasOfferCatalog": {
            "@type": "OfferCatalog",
            "name": f"{entity.get('business_name', 'Cortenex AI')} Services",
            "itemListElement": [
                {"@type": "Offer", "itemOffered": {"@type": "Service", "name": s}}
                for s in entity.get("services", [])
            ],
        },
    }

    warnings = []
    if not entity.get("phone_mismatch_confirmed", False):
        warnings.append("Phone/WhatsApp mismatch flagged: verify primary telephone number before publishing schema updates.")
    if not entity.get("logo_url"):
        warnings.append("Organization logo_url is empty.")
    if not entity.get("social_links"):
        warnings.append("No sameAs social profile URLs configured.")

    faq_schema = None
    if faqs:
        faq_schema = {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": f["question"],
                    "acceptedAnswer": {"@type": "Answer", "text": f["direct_answer"]},
                }
                for f in faqs
            ],
        }

    return {
        "schemas": {
            "organization": org_schema,
            "website": website_schema,
            "service": service_schema,
            "faq_page": faq_schema,
        },
        "warnings": warnings,
    }


class _SimpleHTMLInspector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self._in_title = False
        self.h1_count = 0
        self.headings: List[str] = []
        self.imgs_total = 0
        self.imgs_missing_alt = 0
        self.meta_desc = ""
        self.canonical = ""
        self.robots = ""
        self.og_title = ""
        self.og_image = ""
        self.jsonld_count = 0
        self.links: List[str] = []

    def handle_starttag(self, tag, attrs):
        attr_map = dict(attrs)
        t = tag.lower()
        if t == "title":
            self._in_title = True
        elif t == "h1":
            self.h1_count += 1
            self.headings.append("h1")
        elif t in ("h2", "h3", "h4", "h5", "h6"):
            self.headings.append(t)
        elif t == "img":
            self.imgs_total += 1
            if not (attr_map.get("alt") or "").strip():
                self.imgs_missing_alt += 1
        elif t == "meta":
            name = (attr_map.get("name") or "").lower()
            prop = (attr_map.get("property") or "").lower()
            content = attr_map.get("content") or ""
            if name == "description":
                self.meta_desc = content
            elif name == "robots":
                self.robots = content
            elif prop == "og:title":
                self.og_title = content
            elif prop == "og:image":
                self.og_image = content
        elif t == "link" and (attr_map.get("rel") or "").lower() == "canonical":
            self.canonical = attr_map.get("href") or ""
        elif t == "script" and (attr_map.get("type") or "").lower() == "application/ld+json":
            self.jsonld_count += 1
        elif t == "a" and attr_map.get("href"):
            self.links.append(attr_map["href"])

    def handle_endtag(self, tag):
        if tag.lower() == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data


# ------------------------------------------------------------------
# MODULE A — GEO ENDPOINTS
# ------------------------------------------------------------------
@router.get("/geo")
async def get_geo_dashboard(current_admin: Dict[str, Any] = Depends(get_current_admin)):
    geo = await admin_db.get_geo_config()
    faqs = await admin_db.list_faqs(published_only=True)
    llms_preview = await build_llms_txt_content()
    schema_data = build_entity_schemas(geo["entity"], faqs)

    crawler_rules = geo.get("crawlers", {})
    crawler_report = []
    for item in AI_BOTS:
        bot = item["bot"]
        rule = crawler_rules.get(bot, "allow")
        crawler_report.append({
            **item,
            "status": rule,
            "recommendation": "Allowed — AI search engines can index public pages." if rule == "allow" else "Disallowed — this bot is blocked in dynamic robots.txt.",
        })

    return {
        "entity": geo["entity"],
        "llms_txt": {**geo["llms_txt"], "preview": llms_preview},
        "crawlers": crawler_report,
        "schemas": schema_data["schemas"],
        "schema_warnings": schema_data["warnings"],
        "disclaimer": "GEO improves machine-readability and entity clarity, but cannot guarantee AI citations in ChatGPT, Claude, Gemini, or Perplexity.",
    }


@router.put("/geo/entity")
async def update_geo_entity(
    payload: GeoEntityPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    updated = await admin_db.update_geo_config({"entity": payload.model_dump()})
    await admin_db.log_audit_event(
        event_type="geo_entity_updated",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="geo",
        summary="Updated Brand & Entity Knowledge configuration",
    )
    return {"entity": updated["entity"], "message": "Brand entity knowledge saved."}


@router.put("/geo/llms-txt")
async def update_geo_llms_txt(
    payload: LlmsTxtPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    updated = await admin_db.update_geo_config({"llms_txt": payload.model_dump()})
    preview = await build_llms_txt_content()
    await admin_db.log_audit_event(
        event_type="geo_llms_updated",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="geo",
        summary=f"Updated llms.txt settings (auto_generate={payload.auto_generate})",
    )
    return {"llms_txt": {**updated["llms_txt"], "preview": preview}, "message": "llms.txt configuration saved."}


@router.put("/geo/crawlers")
async def update_geo_crawlers(
    payload: CrawlersPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    updated = await admin_db.update_geo_config({"crawlers": payload.crawlers})
    await admin_db.log_audit_event(
        event_type="geo_crawlers_updated",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="geo",
        summary="Updated AI crawler access configuration",
    )
    return {"crawlers": updated["crawlers"], "message": "AI crawler access rules saved."}


@router.get("/geo/visibility")
async def get_geo_visibility(
    platform: Optional[str] = Query(None),
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    items = await admin_db.list_geo_visibility(platform=platform)
    by_platform: Dict[str, Dict[str, int]] = {}
    for item in items:
        p = item.get("platform", "Other")
        if p not in by_platform:
            by_platform[p] = {"total": 0, "mentioned": 0, "cited": 0}
        by_platform[p]["total"] += 1
        if item.get("brand_mentioned"):
            by_platform[p]["mentioned"] += 1
        if item.get("brand_cited"):
            by_platform[p]["cited"] += 1
    return {
        "checks": items,
        "summary_by_platform": by_platform,
        "total": len(items),
    }


@router.post("/geo/visibility", status_code=status.HTTP_201_CREATED)
async def create_geo_visibility_check(
    payload: GeoVisibilityPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin", "editor")),
):
    created = await admin_db.create_geo_visibility(payload.model_dump())
    await admin_db.log_audit_event(
        event_type="geo_visibility_logged",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="geo_visibility",
        entity_id=created["id"],
        summary=f"Logged manual {created['platform']} check (cited={created['brand_cited']})",
    )
    return {"check": created, "message": "Visibility check recorded."}


@router.delete("/geo/visibility/{entry_id}")
async def delete_geo_visibility_check(
    entry_id: str,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    ok = await admin_db.delete_geo_visibility(entry_id)
    if not ok:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visibility check not found")
    return {"success": True}


# ------------------------------------------------------------------
# MODULE B — AEO (FAQ MANAGER) ENDPOINTS
# ------------------------------------------------------------------
@router.get("/aeo/faqs")
async def list_admin_faqs(
    category: Optional[str] = Query(None),
    page_slug: Optional[str] = Query(None),
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    faqs = await admin_db.list_faqs(published_only=False, category=category, page_slug=page_slug)
    return {"faqs": faqs, "total": len(faqs)}


@router.post("/aeo/faqs", status_code=status.HTTP_201_CREATED)
async def create_admin_faq(
    payload: FaqPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin", "editor")),
):
    faq = await admin_db.create_faq(payload.model_dump())
    await admin_db.log_audit_event(
        event_type="faq_created",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="faq",
        entity_id=faq["id"],
        summary=f"Created FAQ '{faq['question'][:60]}' ({faq['status']})",
    )
    return {"faq": faq, "message": "FAQ created successfully."}


@router.put("/aeo/faqs/{faq_id}")
async def update_admin_faq(
    faq_id: str,
    payload: FaqPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin", "editor")),
):
    updated = await admin_db.update_faq(faq_id, payload.model_dump())
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="FAQ not found")
    await admin_db.log_audit_event(
        event_type="faq_updated",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="faq",
        entity_id=faq_id,
        summary=f"Updated FAQ '{updated['question'][:60]}' ({updated['status']})",
    )
    return {"faq": updated, "message": "FAQ updated successfully."}


@router.delete("/aeo/faqs/{faq_id}")
async def delete_admin_faq(
    faq_id: str,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    ok = await admin_db.delete_faq(faq_id)
    if not ok:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="FAQ not found")
    await admin_db.log_audit_event(
        event_type="faq_deleted",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="faq",
        entity_id=faq_id,
        summary=f"Deleted FAQ {faq_id}",
    )
    return {"success": True}


@router.post("/aeo/faqs/reorder")
async def reorder_admin_faqs(
    payload: FaqReorderPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin", "editor")),
):
    await admin_db.reorder_faqs(payload.ordered_ids)
    return {"success": True}


# ------------------------------------------------------------------
# MODULE C — SXO ENDPOINTS (TECHNICAL AUDIT, PAGESPEED, UX CHECKLIST)
# ------------------------------------------------------------------
@router.post("/sxo/audit")
async def run_sxo_technical_audit(
    payload: SxoAuditRequest,
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    seo = await admin_db.get_seo_settings()
    projects = await admin_db.list_projects(status="published")
    geo = await admin_db.get_geo_config()
    pages = seo.get("pages", {})
    global_seo = seo.get("global", {})

    checks: List[Dict[str, Any]] = []

    def add_check(name: str, st: str, detail: str, rec: str, prio: str):
        checks.append({
            "check": name,
            "status": st,
            "detail": detail,
            "recommendation": rec,
            "priority": prio,
        })

    # 1. Titles, descriptions, canonicals, duplicates across configured pages
    seen_titles: Dict[str, str] = {}
    seen_descs: Dict[str, str] = {}
    for pk, pdata in pages.items():
        title = (pdata.get("title") or "").strip()
        desc = (pdata.get("description") or "").strip()
        canon = (pdata.get("canonical") or pdata.get("canonical_url") or "").strip()
        robots = (pdata.get("robots") or "index, follow").lower()

        if not title:
            add_check(f"Page '{pk}' Title", "failed", "Missing page title", "Add a unique 45–60 char title.", "P0")
        elif len(title) > 65 or len(title) < 25:
            add_check(f"Page '{pk}' Title Length", "warning", f"Length is {len(title)} chars", "Target 45–60 chars for optimal SERP display.", "P2")
        else:
            add_check(f"Page '{pk}' Title", "passed", f"{len(title)} chars", "Keep concise and keyword-aligned.", "P3")

        if title:
            if title.lower() in seen_titles:
                add_check(f"Duplicate Title ({pk})", "failed", f"Matches '{seen_titles[title.lower()]}'", "Use unique titles per page.", "P1")
            else:
                seen_titles[title.lower()] = pk

        if not desc:
            add_check(f"Page '{pk}' Meta Description", "failed", "Missing meta description", "Add 120–160 char description.", "P1")
        elif len(desc) > 165 or len(desc) < 80:
            add_check(f"Page '{pk}' Description Length", "warning", f"Length is {len(desc)} chars", "Target 120–160 chars.", "P2")
        else:
            add_check(f"Page '{pk}' Meta Description", "passed", f"{len(desc)} chars", "Looks good.", "P3")

        if desc:
            if desc.lower() in seen_descs:
                add_check(f"Duplicate Description ({pk})", "warning", f"Matches '{seen_descs[desc.lower()]}'", "Differentiate page descriptions.", "P2")
            else:
                seen_descs[desc.lower()] = pk

        if not canon:
            add_check(f"Page '{pk}' Canonical", "warning", "Canonical path missing", "Set explicit canonical path.", "P1")
        if "noindex" in robots:
            add_check(f"Page '{pk}' Indexability", "warning", f"Robots set to '{robots}'", "Confirm noindex is intentional.", "P0")

    # 2. OG & Social image check
    if not global_seo.get("default_og_image"):
        add_check("Default OG Image", "failed", "No default_og_image configured", "Set a 1200x630 default OG image URL.", "P1")
    else:
        add_check("Default OG Image", "passed", global_seo["default_og_image"], "Configured.", "P3")

    # 3. Published case studies metadata & sitemap consistency
    missing_case_seo = [p["title"] for p in projects if not (p.get("seo_description") or p.get("summary"))]
    if missing_case_seo:
        add_check("Case Study Descriptions", "warning", f"{len(missing_case_seo)} published project(s) lack SEO/summary description", "Fill summary or seo_description.", "P2")
    else:
        add_check("Case Study Descriptions", "passed", f"All {len(projects)} published projects have descriptions", "Good.", "P3")

    missing_slugs = [p["title"] for p in projects if not p.get("slug")]
    if missing_slugs:
        add_check("Sitemap Case Study Slugs", "failed", f"{len(missing_slugs)} published project(s) missing slug", "Add valid URL slugs so sitemap includes them.", "P0")
    else:
        add_check("Sitemap Consistency", "passed", f"{len(projects)} published projects ready for /sitemap.xml", "All published projects have slugs.", "P3")

    # 4. llms.txt & Entity phone consistency
    add_check("llms.txt Endpoint", "passed", "Dynamic /llms.txt endpoint active", "Verify /llms.txt after deployment.", "P3")
    if not geo.get("entity", {}).get("phone_mismatch_confirmed", False):
        add_check("Brand Entity Phone Consistency", "warning", "Unconfirmed phone mismatch (+923292275685 vs +92 339 4092291)", "Confirm verified number in GEO -> Entity Manager.", "P1")

    # 5. Optional live HTTP inspection (single controlled GET, non-aggressive)
    live_html_summary = None
    if payload.target_url:
        def _fetch_live(url: str):
            req = urllib.request.Request(url, headers={"User-Agent": "CortenexSXOAuditor/1.0"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                raw = resp.read(512_000).decode("utf-8", errors="ignore")
                return resp.status, raw

        try:
            code, html = await asyncio.to_thread(_fetch_live, payload.target_url)
            parser = _SimpleHTMLInspector()
            parser.feed(html)
            live_html_summary = {
                "http_status": code,
                "title": parser.title.strip(),
                "h1_count": parser.h1_count,
                "imgs_total": parser.imgs_total,
                "imgs_missing_alt": parser.imgs_missing_alt,
                "jsonld_count": parser.jsonld_count,
                "has_viewport_meta": "viewport" in html.lower(),
            }
            if parser.h1_count == 0:
                add_check("Live HTML H1 Check", "failed", f"No <h1> found at {payload.target_url}", "Ensure single clear H1 heading on page.", "P1")
            elif parser.h1_count > 1:
                add_check("Live HTML H1 Check", "warning", f"{parser.h1_count} <h1> tags found", "Prefer a single primary H1.", "P2")
            else:
                add_check("Live HTML H1 Check", "passed", "1 primary <h1> detected", "Good.", "P3")

            if parser.imgs_missing_alt > 0:
                add_check("Image Alt Text", "warning", f"{parser.imgs_missing_alt}/{parser.imgs_total} images missing alt attribute", "Add descriptive alt text to all content images.", "P2")
            if parser.jsonld_count == 0:
                add_check("Live JSON-LD Presence", "warning", "No static JSON-LD script detected in initial HTML", "Note: React SPA injects route-level schema dynamically via SEO.js.", "P2")
        except Exception as e:
            add_check("Live URL Fetch", "warning", f"Could not fetch {payload.target_url}: {str(e)[:120]}", "Verify URL is reachable publicly.", "P2")

    passed = sum(1 for c in checks if c["status"] == "passed")
    score = round((passed / len(checks)) * 100) if checks else 0

    audit_record = await admin_db.save_sxo_audit({
        "audit_type": "technical",
        "target_url": payload.target_url or "internal-config",
        "strategy": "config+http",
        "score": score,
        "results": {"checks": checks, "live_html": live_html_summary},
    })
    return audit_record


@router.post("/sxo/pagespeed")
async def run_sxo_pagespeed(
    payload: PageSpeedRequest,
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    api_key = os.environ.get("PAGESPEED_API_KEY", "").strip()
    params = [
        ("url", payload.url),
        ("strategy", payload.strategy),
        ("category", "performance"),
        ("category", "accessibility"),
        ("category", "best-practices"),
        ("category", "seo"),
    ]
    if api_key:
        params.append(("key", api_key))
    endpoint = f"https://www.googleapis.com/pagespeedonline/v5/runPagespeed?{urllib.parse.urlencode(params)}"

    def _call_psi():
        req = urllib.request.Request(endpoint, headers={"User-Agent": "CortenexSXOAuditor/1.0"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))

    try:
        raw = await asyncio.to_thread(_call_psi)
    except urllib.error.HTTPError as e:
        detail = f"PageSpeed API returned HTTP {e.code}. "
        if e.code == 429:
            detail += "Free quota rate-limited — set PAGESPEED_API_KEY in backend environment variables."
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=detail)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"PageSpeed API unreachable ({str(e)[:120]}). Verify internet access and public URL.",
        )

    lhr = raw.get("lighthouseResult", {})
    cats = lhr.get("categories", {})
    audits = lhr.get("audits", {})

    def cat_score(key: str) -> Optional[int]:
        s = (cats.get(key) or {}).get("score")
        return round(s * 100) if isinstance(s, (int, float)) else None

    def metric_val(key: str) -> Optional[str]:
        return (audits.get(key) or {}).get("displayValue")

    metrics = {
        "performance": cat_score("performance"),
        "accessibility": cat_score("accessibility"),
        "best_practices": cat_score("best-practices"),
        "seo": cat_score("seo"),
        "lcp": metric_val("largest-contentful-paint"),
        "cls": metric_val("cumulative-layout-shift"),
        "inp": metric_val("interaction-to-next-paint") or metric_val("max-potential-fid"),
        "fcp": metric_val("first-contentful-paint"),
        "ttfb": metric_val("server-response-time"),
    }
    record = await admin_db.save_sxo_audit({
        "audit_type": "pagespeed",
        "target_url": payload.url,
        "strategy": payload.strategy,
        "score": metrics["performance"] or 0,
        "results": metrics,
    })
    return record


@router.get("/sxo/history")
async def get_sxo_history(
    limit: int = Query(25, ge=1, le=100),
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    audits = await admin_db.list_sxo_audits(limit=limit)
    return {"audits": audits}


@router.get("/sxo/checklist")
async def get_sxo_ux_checklist(current_admin: Dict[str, Any] = Depends(get_current_admin)):
    return {"items": await admin_db.get_sxo_checklist()}


@router.put("/sxo/checklist")
async def update_sxo_ux_checklist(
    payload: ChecklistUpdatePayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin", "editor")),
):
    items = await admin_db.update_sxo_checklist(payload.items)
    return {"items": items, "message": "UX checklist saved."}


# ------------------------------------------------------------------
# MODULE D — CRO ANALYTICS ENDPOINTS
# ------------------------------------------------------------------
@router.get("/cro/analytics")
async def get_cro_analytics_report(
    days: int = Query(30, ge=1, le=365),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    return await admin_db.get_cro_analytics(days=days, start_date=start_date, end_date=end_date)


# ------------------------------------------------------------------
# MODULE E — UNIFIED PAGE OPTIMIZER
# ------------------------------------------------------------------
@router.post("/optimizer/analyze")
async def analyze_page_optimization(
    payload: OptimizerAnalyzePayload,
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    seo = await admin_db.get_seo_settings()
    geo = await admin_db.get_geo_config()
    faqs = await admin_db.list_faqs(published_only=True)
    sxo_history = await admin_db.list_sxo_audits(limit=5)
    cro = await admin_db.get_cro_analytics(days=30)

    page_key = payload.page_key.strip()
    checks: List[Dict[str, Any]] = []

    def add(cat: str, st: str, prio: str, problem: str, why: str, fix: str, can_auto: bool = False):
        checks.append({
            "category": cat,
            "status": st,
            "priority": prio,
            "problem": problem,
            "why_it_matters": why,
            "recommended_fix": fix,
            "can_automate": can_auto,
            "requires_human_approval": True,
        })

    if page_key.startswith("project:"):
        slug = page_key.split("project:", 1)[1]
        proj = await admin_db.get_project(slug)
        if not proj:
            raise HTTPException(status_code=404, detail="Case study not found")
        page_label = f"Case Study: {proj['title']}"
        title = proj.get("seo_title") or proj.get("title") or ""
        desc = proj.get("seo_description") or proj.get("summary") or ""
        og_img = proj.get("og_image") or proj.get("cover_image_url") or proj.get("thumbnail_url") or ""
        robots = proj.get("robots") or "index, follow"

        # SEO
        add("SEO", "passed" if 35 <= len(title) <= 65 else "warning", "P1", f"Title length {len(title)} chars", "Optimal titles prevent SERP truncation.", "Adjust seo_title to 45–60 chars.", True)
        add("SEO", "passed" if len(desc) >= 100 else "warning", "P1", f"Description length {len(desc)} chars", "Rich snippets need 120–160 chars.", "Expand seo_description or summary.", True)
        add("SEO", "passed" if og_img else "failed", "P1", "Social sharing image" if og_img else "Missing og_image / cover_image_url", "Social previews improve CTR.", "Add cover_image_url or og_image.", False)
        add("SEO", "passed" if "noindex" not in robots.lower() else "warning", "P0", f"Robots: {robots}", "Noindex excludes the case study from Google & sitemap.", "Set to index, follow when public.", True)

        # GEO
        has_metrics = len(proj.get("metrics") or []) >= 2
        has_story = bool((proj.get("story") or {}).get("outcome"))
        add("GEO", "passed" if has_metrics else "warning", "P1", "Measured metrics present" if has_metrics else "Fewer than 2 quantitative metrics", "AI engines favor concrete, verifiable outcomes.", "Add at least 2 measurable metrics.", False)
        add("GEO", "passed" if has_story else "warning", "P2", "Outcome narrative present" if has_story else "Missing story.outcome", "Clear problem-approach-outcome improves citation clarity.", "Complete Deep Story outcome tab.", False)

        # AEO
        add("AEO", "passed" if proj.get("problem") and proj.get("built") else "warning", "P2", "Problem & solution blocks", "Direct problem/solution answers match search intent.", "Ensure problem and built fields are concise and clear.", False)

        # SXO
        add("SXO", "passed" if len(proj.get("stack") or []) >= 2 else "warning", "P2", "Tech stack tags", "Helps technical buyers evaluate capabilities.", "Add relevant stack tags.", False)

        # CRO
        has_quote = bool((proj.get("quote") or {}).get("text"))
        add("CRO", "passed" if has_quote else "warning", "P2", "Client quote / social proof" if has_quote else "Missing client testimonial quote", "Social proof increases conversion rate on case studies.", "Add verified client quote if available.", False)
    else:
        page_cfg = seo.get("pages", {}).get(page_key)
        if not page_cfg:
            raise HTTPException(status_code=404, detail=f"Unknown page key '{page_key}'")
        page_label = f"Page: /{'' if page_key == 'home' else page_key}"
        title = page_cfg.get("title") or ""
        desc = page_cfg.get("description") or ""
        canon = page_cfg.get("canonical") or ""
        og_img = page_cfg.get("og_image") or seo.get("global", {}).get("default_og_image") or ""
        robots = page_cfg.get("robots") or "index, follow"

        # SEO
        add("SEO", "passed" if 35 <= len(title) <= 65 else "warning", "P1", f"Title length: {len(title)} chars", "Titles over 60 chars truncate in search results.", "Tune title to 45–60 chars in SEO Management.", True)
        add("SEO", "passed" if 110 <= len(desc) <= 165 else "warning", "P1", f"Meta description: {len(desc)} chars", "Descriptions should summarize value within 120–160 chars.", "Refine meta description in SEO Management.", True)
        add("SEO", "passed" if canon else "failed", "P0", "Canonical path configured" if canon else "Missing canonical path", "Prevents duplicate URL indexing.", "Set canonical path in SEO Management.", True)
        add("SEO", "passed" if og_img else "failed", "P1", "Open Graph image set" if og_img else "No OG image configured", "Improves LinkedIn/WhatsApp link previews.", "Configure og_image or default_og_image.", False)
        add("SEO", "passed" if "noindex" not in robots.lower() else "warning", "P0", f"Robots meta: {robots}", "Noindex hides page from organic search.", "Set to index, follow.", True)

        # GEO
        entity = geo.get("entity", {})
        add("GEO", "passed" if entity.get("phone_mismatch_confirmed") else "warning", "P1", "Entity phone consistency" if entity.get("phone_mismatch_confirmed") else "Unconfirmed phone mismatch in entity config", "Conflicting phone numbers weaken entity trust.", "Confirm official phone/WhatsApp in GEO -> Entity Manager.", True)
        add("GEO", "passed" if len(entity.get("company_facts") or []) >= 2 else "warning", "P2", "Structured company facts", "Clear factual statements aid AI understanding.", "Add 3+ verifiable company facts in GEO.", False)

        # AEO
        page_faqs = [f for f in faqs if f.get("page_slug") == page_key]
        if page_key in ("services", "home", "about"):
            add("AEO", "passed" if len(page_faqs) >= 3 else "warning", "P1", f"{len(page_faqs)} published FAQ(s) linked to this page", "FAQs with FAQPage schema capture question-based search intent.", "Add/publish FAQs in AEO Manager for this page.", False)
        else:
            add("AEO", "passed" if len(faqs) > 0 else "warning", "P2", f"{len(faqs)} global published FAQs available", "Question coverage supports internal linking.", "Keep FAQs updated in AEO Manager.", False)

        # SXO
        psi = next((a for a in sxo_history if a.get("audit_type") == "pagespeed"), None)
        if psi:
            perf = (psi.get("results") or {}).get("performance")
            add("SXO", "passed" if (perf or 0) >= 80 else "warning", "P1", f"Last recorded PageSpeed performance: {perf}", "Core Web Vitals affect rankings and bounce rate.", "Run fresh PageSpeed audit in SXO if outdated.", False)
        else:
            add("SXO", "warning", "P2", "No PageSpeed audit recorded yet", "Real mobile speed metrics haven't been measured.", "Run an on-demand PageSpeed audit in SXO.", False)

        # CRO
        total_events = cro.get("total_events", 0)
        add("CRO", "passed" if total_events > 0 else "warning", "P2", f"{total_events} conversion events recorded (30d)" if total_events > 0 else "No CRO events recorded yet", "First-party funnel tracking measures CTA effectiveness.", "Verify public site traffic & CTA clicks in CRO Dashboard.", False)

    # Compute category & overall scores from real check statuses
    cat_groups: Dict[str, List[Dict[str, Any]]] = {}
    for c in checks:
        cat_groups.setdefault(c["category"], []).append(c)

    def _score_list(lst: List[Dict[str, Any]]) -> int:
        if not lst:
            return 0
        pts = sum(1.0 if x["status"] == "passed" else 0.5 if x["status"] == "warning" else 0.0 for x in lst)
        return round((pts / len(lst)) * 100)

    category_scores = {cat: _score_list(lst) for cat, lst in cat_groups.items()}
    overall_score = _score_list(checks)

    result = {
        "page_key": page_key,
        "page_label": page_label,
        "overall_score": overall_score,
        "category_scores": category_scores,
        "checks": checks,
        "requires_human_approval": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    if payload.save_audit:
        result = await admin_db.save_optimizer_audit(result)
    return result


@router.get("/optimizer/history")
async def get_optimizer_history(
    page_key: Optional[str] = Query(None),
    limit: int = Query(30, ge=1, le=100),
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    return {"audits": await admin_db.list_optimizer_audits(page_key=page_key, limit=limit)}

