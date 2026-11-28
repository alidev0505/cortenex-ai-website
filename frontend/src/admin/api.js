import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://127.0.0.1:8000";
const API_BASE = `${BACKEND_URL}/api/admin`;

export function safeLoomEmbedUrl(url) {
  if (!url || typeof url !== "string") return null;
  const match = url.trim().match(/loom\.com\/(?:share|embed)\/([a-f0-9]{32}|[a-f0-9\-]{36})/i);
  return match ? `https://www.loom.com/embed/${match[1]}` : null;
}

const client = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("cortenex_admin_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("cortenex_admin_token");
      localStorage.removeItem("cortenex_admin_user");
    }
    return Promise.reject(error);
  }
);

function extractError(err, fallback) {
  const detail = err.response?.data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d.msg || JSON.stringify(d)).join("; ");
  }
  return (
    detail ||
    (err.code === "ECONNABORTED" ? "Backend request timed out" : null) ||
    (err.message === "Network Error" ? "Cannot reach backend server" : null) ||
    err.message ||
    fallback
  );
}

export function getEmptyProjectTemplate() {
  return {
    title: "",
    slug: "",
    category: "AI Engineering",
    industry: "education",
    label: "",
    client: "",
    display_order: 0,
    status: "draft",
    duration: "6 weeks to production",
    team: "3 Cortenex engineers",
    loom_url: "",
    loom_embed_url: "",
    video: "database",
    thumbnail_url: "",
    cover_image_url: "",
    summary: "",
    problem: "",
    built: "",
    story: { context: "", approach: "", outcome: "" },
    architecture: [["", ""], ["", ""]],
    stack: [],
    metrics: [["", "", ""], ["", "", ""]],
    quote: { text: "", name: "", role: "" },
    screenshots: [],
    live_url: "",
    demo_url: "",
    github_url: "",
    seo_title: "",
    seo_description: "",
    focus_keyword: "",
    canonical_url: "",
    og_title: "",
    og_description: "",
    og_image: "",
    robots: "index, follow",
  };
}

function normalizeClientProject(p) {
  if (!p || typeof p !== "object") return getEmptyProjectTemplate();
  const tpl = getEmptyProjectTemplate();
  const loom = p.loom_url || p.loomUrl || "";
  return {
    ...tpl,
    ...p,
    loom_url: loom,
    loom_embed_url: safeLoomEmbedUrl(loom) || "",
    story: {
      context: p.story?.context || "",
      approach: p.story?.approach || "",
      outcome: p.story?.outcome || "",
    },
    quote: {
      text: p.quote?.text || "",
      name: p.quote?.name || "",
      role: p.quote?.role || "",
    },
    architecture: Array.isArray(p.architecture) && p.architecture.length > 0
      ? p.architecture.map((a) => (Array.isArray(a) ? [a[0] || "", a[1] || ""] : ["", ""]))
      : [["", ""]],
    metrics: Array.isArray(p.metrics) && p.metrics.length > 0
      ? p.metrics.map((m) => (Array.isArray(m) ? [m[0] || "", m[1] || "", m[2] || ""] : ["", "", ""]))
      : [["", "", ""]],
    stack: Array.isArray(p.stack) ? p.stack : Array.isArray(p.tags) ? p.tags : [],
    screenshots: Array.isArray(p.screenshots) ? p.screenshots : [],
    seo_title: String(p.seo_title || ""),
    seo_description: String(p.seo_description || ""),
    focus_keyword: String(p.focus_keyword || ""),
    canonical_url: String(p.canonical_url || ""),
    og_title: String(p.og_title || ""),
    og_description: String(p.og_description || ""),
    og_image: String(p.og_image || ""),
    robots: String(p.robots || "index, follow"),
  };
}

export const adminApi = {
  // AUTH & ACCOUNT
  async login(username, password) {
    try {
      const res = await client.post("/auth/login", { username, password });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Invalid administrator credentials"));
    }
  },
  async logoutServer() {
    try {
      await client.post("/auth/logout");
    } catch {
      // Best-effort server invalidation
    }
  },
  async getMe() {
    try {
      const res = await client.get("/auth/me");
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Unauthorized"));
    }
  },
  async changePassword(current_password, new_password) {
    try {
      const res = await client.post("/auth/change-password", { current_password, new_password });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to change password"));
    }
  },

  // OVERVIEW & HEALTH & LOGS
  async getOverview() {
    try {
      const res = await client.get("/overview");
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load overview"));
    }
  },
  async getHealthDetails() {
    try {
      const res = await client.get("/health/details");
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to fetch system health"));
    }
  },
  async listAuditLogs(params = {}) {
    try {
      const res = await client.get("/logs", { params });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load audit logs"));
    }
  },

  // PORTFOLIO PROJECTS
  async listProjects(params = {}) {
    try {
      const res = await client.get("/projects", { params });
      return {
        ...res.data,
        projects: (res.data.projects || []).map(normalizeClientProject),
      };
    } catch (err) {
      throw new Error(extractError(err, "Failed to load projects"));
    }
  },
  async getProject(id) {
    try {
      const res = await client.get(`/projects/${id}`);
      return { project: normalizeClientProject(res.data.project) };
    } catch (err) {
      throw new Error(extractError(err, "Project not found"));
    }
  },
  async createProject(data) {
    const payload = normalizeClientProject(data);
    try {
      const res = await client.post("/projects", payload);
      return {
        project: normalizeClientProject(res.data.project),
        message: res.data.message || "Project created successfully",
      };
    } catch (err) {
      throw new Error(extractError(err, "Failed to create project"));
    }
  },
  async updateProject(id, data) {
    const payload = normalizeClientProject(data);
    try {
      const res = await client.put(`/projects/${id}`, payload);
      return {
        project: normalizeClientProject(res.data.project),
        message: res.data.message || "Project updated successfully",
      };
    } catch (err) {
      throw new Error(extractError(err, "Failed to update project"));
    }
  },
  async deleteProject(id) {
    try {
      const res = await client.delete(`/projects/${id}`);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to delete project"));
    }
  },
  async bulkUpdateProjectStatus(ids, status) {
    try {
      const res = await client.post("/projects/bulk-status", { ids, status });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to update project statuses"));
    }
  },

  // SEO
  async getSEO() {
    try {
      const res = await client.get("/seo");
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to fetch SEO settings"));
    }
  },
  async updateSEO(data) {
    try {
      const res = await client.put("/seo", data);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to update SEO settings"));
    }
  },

  // ENQUIRIES CRM
  async listEnquiries(params = {}) {
    try {
      const res = await client.get("/enquiries", { params });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load enquiries"));
    }
  },
  async updateEnquiry(id, payload) {
    try {
      const res = await client.patch(`/enquiries/${id}`, payload);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to update enquiry"));
    }
  },
  async deleteEnquiry(id) {
    try {
      const res = await client.delete(`/enquiries/${id}`);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to delete enquiry"));
    }
  },
  async exportEnquiriesCsv(params = {}) {
    const res = await client.get("/enquiries/export", { params, responseType: "blob" });
    return res.data;
  },

  // NEWSLETTER
  async listNewsletter(params = {}) {
    try {
      const res = await client.get("/newsletter", { params });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load newsletter subscribers"));
    }
  },
  async deleteNewsletter(id) {
    try {
      const res = await client.delete(`/newsletter/${id}`);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to remove subscriber"));
    }
  },
  async exportNewsletterCsv() {
    const res = await client.get("/newsletter/export", { responseType: "blob" });
    return res.data;
  },

  // GEO
  async getGeoDashboard() {
    try {
      const res = await client.get("/growth/geo");
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load GEO settings"));
    }
  },
  async updateGeoEntity(entity) {
    try {
      const res = await client.put("/growth/geo/entity", entity);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to save brand entity"));
    }
  },
  async updateGeoLlmsTxt(payload) {
    try {
      const res = await client.put("/growth/geo/llms-txt", payload);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to save llms.txt"));
    }
  },
  async updateGeoCrawlers(crawlers) {
    try {
      const res = await client.put("/growth/geo/crawlers", { crawlers });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to update crawler rules"));
    }
  },
  async listGeoVisibility(platform = "all") {
    try {
      const res = await client.get("/growth/geo/visibility", { params: { platform } });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load AI visibility logs"));
    }
  },
  async createGeoVisibility(payload) {
    try {
      const res = await client.post("/growth/geo/visibility", payload);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to save visibility check"));
    }
  },
  async deleteGeoVisibility(id) {
    try {
      const res = await client.delete(`/growth/geo/visibility/${id}`);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to delete visibility check"));
    }
  },

  // AEO (FAQs)
  async listFaqs(params = {}) {
    try {
      const res = await client.get("/growth/aeo/faqs", { params });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load FAQs"));
    }
  },
  async createFaq(payload) {
    try {
      const res = await client.post("/growth/aeo/faqs", payload);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to create FAQ"));
    }
  },
  async updateFaq(id, payload) {
    try {
      const res = await client.put(`/growth/aeo/faqs/${id}`, payload);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to update FAQ"));
    }
  },
  async deleteFaq(id) {
    try {
      const res = await client.delete(`/growth/aeo/faqs/${id}`);
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to delete FAQ"));
    }
  },
  async reorderFaqs(ordered_ids) {
    try {
      const res = await client.post("/growth/aeo/faqs/reorder", { ordered_ids });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to reorder FAQs"));
    }
  },

  // SXO
  async runSxoAudit(target_url = null) {
    try {
      const res = await client.post("/growth/sxo/audit", { target_url });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to run technical audit"));
    }
  },
  async runSxoPageSpeed(url, strategy = "mobile") {
    try {
      const res = await client.post("/growth/sxo/pagespeed", { url, strategy }, { timeout: 45000 });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "PageSpeed audit failed"));
    }
  },
  async getSxoHistory() {
    try {
      const res = await client.get("/growth/sxo/history");
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load SXO history"));
    }
  },
  async getSxoChecklist() {
    try {
      const res = await client.get("/growth/sxo/checklist");
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load UX checklist"));
    }
  },
  async updateSxoChecklist(items) {
    try {
      const res = await client.put("/growth/sxo/checklist", { items });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to save UX checklist"));
    }
  },

  // CRO
  async getCroAnalytics(params = {}) {
    try {
      const res = await client.get("/growth/cro/analytics", { params });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load CRO analytics"));
    }
  },

  // UNIFIED PAGE OPTIMIZER
  async analyzePageOptimizer(page_key, save_audit = true) {
    try {
      const res = await client.post("/growth/optimizer/analyze", { page_key, save_audit });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to run page optimizer"));
    }
  },
  async getOptimizerHistory(page_key = "all") {
    try {
      const res = await client.get("/growth/optimizer/history", { params: { page_key } });
      return res.data;
    } catch (err) {
      throw new Error(extractError(err, "Failed to load optimizer history"));
    }
  },
};
