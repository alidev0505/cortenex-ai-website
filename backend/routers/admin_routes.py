import csv
import io
from typing import List, Optional, Any, Dict, Literal
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request, Response
from pydantic import BaseModel, Field, field_validator
from admin_auth import (
    get_current_admin,
    require_role,
    verify_password,
    hash_password,
    validate_password_strength,
    create_access_token,
    is_safe_url,
)
from admin_db import admin_db
from rate_limit import login_limiter

router = APIRouter(prefix="/admin", tags=["admin"])

LEAD_STATUSES = ("new", "contacted", "qualified", "proposal", "converted", "archived")


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=200)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=200)
    new_password: str = Field(min_length=10, max_length=200)


class StoryPayload(BaseModel):
    context: Optional[str] = Field(default="", max_length=8000)
    approach: Optional[str] = Field(default="", max_length=8000)
    outcome: Optional[str] = Field(default="", max_length=8000)


class QuotePayload(BaseModel):
    text: Optional[str] = Field(default="", max_length=2000)
    name: Optional[str] = Field(default="", max_length=120)
    role: Optional[str] = Field(default="", max_length=160)


class ScreenshotItem(BaseModel):
    url: str = Field(default="", max_length=500)
    caption: Optional[str] = Field(default="", max_length=300)

    @field_validator("url")
    @classmethod
    def check_url(cls, v: str) -> str:
        if v and not is_safe_url(v):
            raise ValueError("Invalid or unsafe screenshot URL scheme")
        return v


class ProjectPayload(BaseModel):
    title: str = Field(min_length=2, max_length=250)
    slug: Optional[str] = Field(default=None, max_length=160)
    category: Optional[str] = Field(default="AI Engineering", max_length=80)
    industry: Optional[str] = Field(default="general", max_length=80)
    label: Optional[str] = Field(default="", max_length=120)
    client: Optional[str] = Field(default="Private Enterprise", max_length=160)
    display_order: Optional[int] = 0
    status: Optional[Literal["draft", "published"]] = "draft"
    duration: Optional[str] = Field(default="6 weeks to production", max_length=80)
    team: Optional[str] = Field(default="3 Cortenex engineers", max_length=120)
    loom_url: Optional[str] = Field(default="", max_length=500)
    video: Optional[str] = Field(default="database", max_length=80)
    thumbnail_url: Optional[str] = Field(default="", max_length=500)
    cover_image_url: Optional[str] = Field(default="", max_length=500)
    summary: Optional[str] = Field(default="", max_length=3000)
    problem: Optional[str] = Field(default="", max_length=5000)
    built: Optional[str] = Field(default="", max_length=5000)
    story: Optional[StoryPayload] = None
    architecture: Optional[List[List[str]]] = []
    stack: Optional[List[str]] = []
    metrics: Optional[List[List[str]]] = []
    quote: Optional[QuotePayload] = None
    screenshots: Optional[List[ScreenshotItem]] = []
    live_url: Optional[str] = Field(default="", max_length=500)
    demo_url: Optional[str] = Field(default="", max_length=500)
    github_url: Optional[str] = Field(default="", max_length=500)
    seo_title: Optional[str] = Field(default="", max_length=200)
    seo_description: Optional[str] = Field(default="", max_length=500)
    focus_keyword: Optional[str] = Field(default="", max_length=160)
    canonical_url: Optional[str] = Field(default="", max_length=500)
    og_title: Optional[str] = Field(default="", max_length=200)
    og_description: Optional[str] = Field(default="", max_length=500)
    og_image: Optional[str] = Field(default="", max_length=500)
    robots: Optional[str] = Field(default="index, follow", max_length=64)

    @field_validator("loom_url", "thumbnail_url", "cover_image_url", "live_url", "demo_url", "github_url", "canonical_url", "og_image")
    @classmethod
    def check_urls(cls, v: Optional[str]) -> Optional[str]:
        if v and not is_safe_url(v):
            raise ValueError("URL must use http://, https://, or a safe relative path")
        return v


class BulkStatusPayload(BaseModel):
    ids: List[str] = Field(min_length=1, max_length=100)
    status: Literal["draft", "published"]


class SEOGlobalPayload(BaseModel):
    website_name: Optional[str] = Field(default=None, max_length=120)
    default_title: Optional[str] = Field(default=None, max_length=200)
    default_description: Optional[str] = Field(default=None, max_length=600)
    canonical_domain: Optional[str] = Field(default=None, max_length=255)
    default_og_image: Optional[str] = Field(default=None, max_length=500)
    twitter_card_type: Optional[Literal["summary", "summary_large_image"]] = None
    org_name: Optional[str] = Field(default=None, max_length=120)
    org_description: Optional[str] = Field(default=None, max_length=600)
    org_logo_url: Optional[str] = Field(default=None, max_length=500)
    social_links: Optional[List[str]] = None

    @field_validator("canonical_domain", "default_og_image", "org_logo_url")
    @classmethod
    def check_global_urls(cls, v: Optional[str]) -> Optional[str]:
        if v and not is_safe_url(v, allow_relative=False):
            raise ValueError("Global SEO URLs must be valid http/https URLs")
        return v

    @field_validator("social_links")
    @classmethod
    def check_social_urls(cls, v: Optional[List[str]]) -> Optional[List[str]]:
        if v is None:
            return v
        for link in v:
            if link and not is_safe_url(link, allow_relative=False):
                raise ValueError("All social links must be valid http/https URLs")
        return v


class SEOPageItemPayload(BaseModel):
    title: Optional[str] = Field(default="", max_length=200)
    description: Optional[str] = Field(default="", max_length=600)
    canonical: Optional[str] = Field(default="", max_length=500)
    canonical_url: Optional[str] = Field(default="", max_length=500)
    focus_keyword: Optional[str] = Field(default="", max_length=160)
    og_title: Optional[str] = Field(default="", max_length=200)
    og_description: Optional[str] = Field(default="", max_length=600)
    og_image: Optional[str] = Field(default="", max_length=500)
    robots: Optional[str] = Field(default="index, follow", max_length=64)

    @field_validator("canonical", "canonical_url", "og_image")
    @classmethod
    def check_page_urls(cls, v: Optional[str]) -> Optional[str]:
        if v and not is_safe_url(v):
            raise ValueError("Invalid URL scheme in page SEO")
        return v


class SEOSettingsPayload(BaseModel):
    global_: Optional[SEOGlobalPayload] = Field(default=None, alias="global")
    pages: Optional[Dict[str, SEOPageItemPayload]] = None

    model_config = {"populate_by_name": True}


class EnquiryUpdatePayload(BaseModel):
    status: Optional[Literal["new", "contacted", "qualified", "proposal", "converted", "archived"]] = None
    notes: Optional[str] = Field(default=None, max_length=4000)


# ------------------------------------------------------------------
# 1. AUTHENTICATION & ACCOUNT ENDPOINTS
# ------------------------------------------------------------------
@router.post("/auth/login")
async def admin_login(request: Request, payload: LoginRequest):
    login_limiter.check(request, scope="admin_login")

    user = await admin_db.get_admin_user_by_username(payload.username)
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        await admin_db.log_audit_event(
            event_type="login_failed",
            admin_username=payload.username[:64],
            entity_type="auth",
            summary="Failed admin login attempt",
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid administrator credentials"
        )

    token_data = {
        "sub": user["id"],
        "username": user["username"],
        "role": user.get("role", "admin"),
        "tv": int(user.get("token_version", 1)),
    }
    access_token = create_access_token(token_data)

    await admin_db.log_audit_event(
        event_type="login_success",
        admin_username=user["username"],
        admin_id=user["id"],
        entity_type="auth",
        summary="Admin logged in successfully",
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "admin": {
            "id": user["id"],
            "username": user["username"],
            "email": user.get("email"),
            "role": user.get("role"),
        }
    }


@router.post("/auth/logout")
async def admin_logout(current_admin: Dict[str, Any] = Depends(get_current_admin)):
    await admin_db.increment_token_version(current_admin["sub"])
    await admin_db.log_audit_event(
        event_type="logout",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="auth",
        summary="Admin logged out and invalidated active sessions",
    )
    return {"success": True, "message": "Logged out and session invalidated."}


@router.get("/auth/me")
async def get_current_admin_profile(current_admin: Dict[str, Any] = Depends(get_current_admin)):
    user = await admin_db.get_admin_user_by_id(current_admin["sub"])
    return {
        "authenticated": True,
        "admin": {
            "id": current_admin.get("sub"),
            "username": current_admin.get("username"),
            "email": user.get("email") if user else None,
            "role": current_admin.get("role"),
            "token_version": user.get("token_version", 1) if user else 1,
            "exp": current_admin.get("exp"),
        }
    }


@router.post("/auth/change-password")
async def change_admin_password(
    payload: ChangePasswordRequest,
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    user = await admin_db.get_admin_user_by_id(current_admin["sub"])
    if not user or not verify_password(payload.current_password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect."
        )

    strength_err = validate_password_strength(payload.new_password)
    if strength_err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=strength_err)

    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from the current password."
        )

    new_hash = hash_password(payload.new_password)
    updated = await admin_db.update_admin_password(user["id"], new_hash)
    if not updated:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to update password.")

    await admin_db.log_audit_event(
        event_type="password_changed",
        admin_username=user["username"],
        admin_id=user["id"],
        entity_type="auth",
        summary="Admin password updated and prior sessions invalidated",
    )
    return {"success": True, "message": "Password changed successfully. Please log in again with your new password."}


# ------------------------------------------------------------------
# 2. DASHBOARD OVERVIEW
# ------------------------------------------------------------------
@router.get("/overview")
async def get_dashboard_overview(current_admin: Dict[str, Any] = Depends(get_current_admin)):
    metrics = await admin_db.get_overview_metrics()
    recent_projects = await admin_db.list_projects()
    recent_enquiries = await admin_db.list_enquiries(limit=5)
    return {
        "metrics": metrics,
        "recent_projects": recent_projects[:5],
        "recent_enquiries": recent_enquiries,
    }


# ------------------------------------------------------------------
# 3. PORTFOLIO CRUD ENDPOINTS
# ------------------------------------------------------------------
@router.get("/projects")
async def list_admin_projects(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    current_admin: Dict[str, Any] = Depends(get_current_admin)
):
    projects = await admin_db.list_projects(status=status if status != "all" else None, category=category if category != "all" else None)
    if search:
        q = search.strip().lower()
        projects = [
            p for p in projects
            if q in (p.get("title") or "").lower()
            or q in (p.get("client") or "").lower()
            or q in (p.get("category") or "").lower()
            or q in (p.get("industry") or "").lower()
        ]
    total = len(projects)
    offset = (page - 1) * limit
    return {"projects": projects[offset:offset + limit], "total": total, "page": page, "limit": limit}


@router.post("/projects/bulk-status")
async def bulk_update_projects_status(
    payload: BulkStatusPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    count = await admin_db.bulk_update_project_status(payload.ids, payload.status)
    await admin_db.log_audit_event(
        event_type="projects_bulk_status",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="project",
        summary=f"Bulk updated {count} project(s) to {payload.status}",
    )
    return {"updated": count, "status": payload.status}


@router.post("/projects", status_code=status.HTTP_201_CREATED)
async def create_admin_project(
    payload: ProjectPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin", "editor"))
):
    data = payload.model_dump()
    project = await admin_db.create_project(data)
    await admin_db.log_audit_event(
        event_type="project_created",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="project",
        entity_id=project["id"],
        summary=f"Created project '{project['title']}' ({project['status']})",
    )
    return {"project": project, "message": "Project created successfully"}


@router.get("/projects/{project_id}")
async def get_admin_project(
    project_id: str,
    current_admin: Dict[str, Any] = Depends(get_current_admin)
):
    project = await admin_db.get_project(project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return {"project": project}


@router.put("/projects/{project_id}")
async def update_admin_project(
    project_id: str,
    payload: ProjectPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin", "editor"))
):
    data = payload.model_dump(exclude_unset=True)
    updated = await admin_db.update_project(project_id, data)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    await admin_db.log_audit_event(
        event_type="project_updated",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="project",
        entity_id=updated["id"],
        summary=f"Updated project '{updated['title']}' ({updated['status']})",
    )
    return {"project": updated, "message": "Project updated successfully"}


@router.delete("/projects/{project_id}")
async def delete_admin_project(
    project_id: str,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin"))
):
    success = await admin_db.delete_project(project_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    await admin_db.log_audit_event(
        event_type="project_deleted",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="project",
        entity_id=project_id,
        summary=f"Deleted project {project_id}",
    )
    return {"success": True, "message": "Project deleted successfully"}


# ------------------------------------------------------------------
# 4. SEO MANAGEMENT ENDPOINTS
# ------------------------------------------------------------------
@router.get("/seo")
async def get_admin_seo(current_admin: Dict[str, Any] = Depends(get_current_admin)):
    settings = await admin_db.get_seo_settings()
    return {"seo": settings}


@router.put("/seo")
async def update_admin_seo(
    payload: SEOSettingsPayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin"))
):
    raw_dict = payload.model_dump(by_alias=True, exclude_none=True)
    updated = await admin_db.update_seo_settings(raw_dict)
    await admin_db.log_audit_event(
        event_type="seo_updated",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="seo",
        entity_id="current",
        summary="Updated SEO global or page metadata",
    )
    return {"seo": updated, "message": "SEO settings saved successfully"}


# ------------------------------------------------------------------
# 5. ENQUIRIES / LEAD CRM ENDPOINTS
# ------------------------------------------------------------------
@router.get("/enquiries")
async def list_admin_enquiries(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=200),
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    return await admin_db.list_enquiries_paginated(
        page=page, limit=limit, search=search, status=status, date_from=date_from, date_to=date_to
    )


@router.get("/enquiries/export")
async def export_admin_enquiries_csv(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    data = await admin_db.list_enquiries_paginated(page=1, limit=2000, search=search, status=status)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Name", "Email", "Company", "Need", "Budget", "Status", "Notes", "Message", "Created At"])
    for e in data["items"]:
        writer.writerow([
            e.get("id", ""), e.get("name", ""), e.get("email", ""), e.get("company", ""),
            e.get("need", ""), e.get("budget", ""), e.get("status", "new"),
            e.get("notes", ""), e.get("message", ""), e.get("created_at", ""),
        ])
    await admin_db.log_audit_event(
        event_type="enquiries_exported",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="enquiry",
        summary=f"Exported {len(data['items'])} enquiries to CSV",
    )
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=cortenex-enquiries.csv"},
    )


@router.get("/enquiries/{enquiry_id}")
async def get_admin_enquiry(
    enquiry_id: str,
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    item = await admin_db.get_enquiry(enquiry_id)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")
    return {"enquiry": item}


@router.patch("/enquiries/{enquiry_id}")
async def update_admin_enquiry(
    enquiry_id: str,
    payload: EnquiryUpdatePayload,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    updated = await admin_db.update_enquiry(enquiry_id, status=payload.status, notes=payload.notes)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")
    await admin_db.log_audit_event(
        event_type="enquiry_updated",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="enquiry",
        entity_id=enquiry_id,
        summary=f"Updated enquiry status={updated.get('status')}",
    )
    return {"enquiry": updated, "message": "Enquiry updated"}


@router.delete("/enquiries/{enquiry_id}")
async def delete_admin_enquiry(
    enquiry_id: str,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    ok = await admin_db.delete_enquiry(enquiry_id)
    if not ok:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")
    await admin_db.log_audit_event(
        event_type="enquiry_deleted",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="enquiry",
        entity_id=enquiry_id,
        summary=f"Deleted enquiry {enquiry_id}",
    )
    return {"success": True}


# ------------------------------------------------------------------
# 6. NEWSLETTER MANAGEMENT ENDPOINTS
# ------------------------------------------------------------------
@router.get("/newsletter")
async def list_admin_newsletter(
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=200),
    search: Optional[str] = Query(None),
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    return await admin_db.list_newsletter_paginated(page=page, limit=limit, search=search)


@router.get("/newsletter/export")
async def export_admin_newsletter_csv(
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    data = await admin_db.list_newsletter_paginated(page=1, limit=5000)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Email", "Subscribed At"])
    for s in data["items"]:
        writer.writerow([s.get("id", ""), s.get("email", ""), s.get("created_at", "")])
    await admin_db.log_audit_event(
        event_type="newsletter_exported",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="newsletter",
        summary=f"Exported {len(data['items'])} newsletter subscribers",
    )
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=cortenex-newsletter.csv"},
    )


@router.delete("/newsletter/{sub_id}")
async def delete_admin_newsletter(
    sub_id: str,
    current_admin: Dict[str, Any] = Depends(require_role("superadmin", "admin")),
):
    ok = await admin_db.delete_newsletter_subscriber(sub_id)
    if not ok:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscriber not found")
    await admin_db.log_audit_event(
        event_type="newsletter_removed",
        admin_username=current_admin.get("username", ""),
        admin_id=current_admin.get("sub", ""),
        entity_type="newsletter",
        entity_id=sub_id,
        summary=f"Removed newsletter subscriber {sub_id}",
    )
    return {"success": True}


# ------------------------------------------------------------------
# 7. AUDIT LOGS & SYSTEM HEALTH
# ------------------------------------------------------------------
@router.get("/logs")
async def list_admin_audit_logs(
    page: int = Query(1, ge=1),
    limit: int = Query(30, ge=1, le=200),
    event_type: Optional[str] = Query(None),
    entity_type: Optional[str] = Query(None),
    current_admin: Dict[str, Any] = Depends(get_current_admin),
):
    return await admin_db.list_audit_logs(page=page, limit=limit, event_type=event_type, entity_type=entity_type)


@router.get("/health/details")
async def get_system_health_details(current_admin: Dict[str, Any] = Depends(get_current_admin)):
    import os
    metrics = await admin_db.get_overview_metrics()
    geo = await admin_db.get_geo_config()
    faqs = await admin_db.list_faqs(published_only=True)
    return {
        "status": "healthy",
        "storage_mode": admin_db.storage_mode,
        "database_driver": metrics.get("database_driver"),
        "postgres_pool_active": bool(admin_db.pg_pool),
        "pagespeed_api_configured": bool(os.environ.get("PAGESPEED_API_KEY")),
        "published_projects": metrics.get("published_projects", 0),
        "published_faqs": len(faqs),
        "phone_mismatch_confirmed": geo.get("entity", {}).get("phone_mismatch_confirmed", False),
        "server_time": metrics.get("server_time"),
    }
