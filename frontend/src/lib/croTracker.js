const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://127.0.0.1:8000";

function getDeviceCategory() {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < 640) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

function getUtmParams() {
  if (typeof window === "undefined") return {};
  try {
    const params = new URLSearchParams(window.location.search);
    return {
      utm_source: (params.get("utm_source") || "").slice(0, 80),
      utm_medium: (params.get("utm_medium") || "").slice(0, 80),
      utm_campaign: (params.get("utm_campaign") || "").slice(0, 80),
    };
  } catch {
    return {};
  }
}

export function trackCroEvent(eventType, ctaId = "", pagePath = null) {
  try {
    if (typeof window === "undefined") return;
    const path = pagePath || window.location.pathname || "/";
    if (path.startsWith("/admin")) return;

    const utm = getUtmParams();
    fetch(`${BACKEND_URL}/api/public/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        event_type: eventType,
        page_path: path.slice(0, 200),
        cta_id: String(ctaId || "").slice(0, 80),
        utm_source: utm.utm_source || "",
        utm_medium: utm.utm_medium || "",
        utm_campaign: utm.utm_campaign || "",
        device_category: getDeviceCategory(),
      }),
    }).catch(() => {});
  } catch {
    // Non-blocking analytics
  }
}

