import { useEffect } from "react";

const BASE_URL = "https://cortenexai.com";
const DEFAULT_TITLE = "Cortenex AI — AI Automation, Agents & Custom Software | Karachi, Pakistan";
const DEFAULT_DESCRIPTION =
  "Cortenex AI builds production-ready AI automation systems, intelligent AI agents, generative AI, custom software, and responsive websites for businesses worldwide. Based in Karachi, Pakistan. Serving clients globally.";

function setMetaTag(selector, attribute, value) {
  let element = document.querySelector(selector);
  if (value) {
    if (!element) {
      element = document.createElement("meta");
      const match = selector.match(/meta\[(.*?)="(.*?)"\]/);
      if (match) {
        element.setAttribute(match[1], match[2]);
      }
      document.head.appendChild(element);
    }
    element.setAttribute(attribute, value);
  } else if (element) {
    element.remove();
  }
}

function setCanonical(url) {
  let element = document.querySelector('link[rel="canonical"]');
  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", "canonical");
    document.head.appendChild(element);
  }
  element.setAttribute("href", url);
}

/**
 * Reusable dynamic SEO component
 * Updates document.title, meta description, canonical link,
 * robots, Open Graph, Twitter metadata, and JSON-LD schema per route.
 */
export default function SEO({
  title,
  description,
  canonical,
  ogTitle,
  ogDescription,
  ogUrl,
  ogImage,
  twitterTitle,
  twitterDescription,
  twitterImage,
  robots = "index, follow",
  schema = null,
  keywords = null,
}) {
  useEffect(() => {
    const finalTitle = title || DEFAULT_TITLE;
    const finalDesc = description || DEFAULT_DESCRIPTION;
    const finalCanonical = canonical
      ? canonical.startsWith("http")
        ? canonical
        : `${BASE_URL}${canonical}`
      : BASE_URL;

    const finalOgTitle = ogTitle || finalTitle;
    const finalOgDesc = ogDescription || finalDesc;
    const finalOgUrl = ogUrl
      ? ogUrl.startsWith("http")
        ? ogUrl
        : `${BASE_URL}${ogUrl}`
      : finalCanonical;

    const finalTwitterTitle = twitterTitle || finalOgTitle;
    const finalTwitterDesc = twitterDescription || finalOgDesc;
    const finalImage = twitterImage || ogImage || null;

    // Document Title
    document.title = finalTitle;

    // Primary Meta Description
    setMetaTag('meta[name="description"]', "content", finalDesc);

    // Robots indexing
    setMetaTag('meta[name="robots"]', "content", robots || "index, follow");

    // Keywords if provided
    if (keywords) {
      setMetaTag('meta[name="keywords"]', "content", keywords);
    } else {
      setMetaTag('meta[name="keywords"]', "content", null);
    }

    // Canonical Link
    setCanonical(finalCanonical);

    // Open Graph
    setMetaTag('meta[property="og:title"]', "content", finalOgTitle);
    setMetaTag('meta[property="og:description"]', "content", finalOgDesc);
    setMetaTag('meta[property="og:url"]', "content", finalOgUrl);
    setMetaTag('meta[property="og:image"]', "content", finalImage);

    // Twitter Cards
    setMetaTag('meta[name="twitter:card"]', "content", finalImage ? "summary_large_image" : "summary");
    setMetaTag('meta[name="twitter:title"]', "content", finalTwitterTitle);
    setMetaTag('meta[name="twitter:description"]', "content", finalTwitterDesc);
    setMetaTag('meta[name="twitter:image"]', "content", finalImage);

    // JSON-LD Structured Data Schema
    const SCHEMA_SCRIPT_ID = "cortenex-jsonld-schema";
    let scriptElement = document.getElementById(SCHEMA_SCRIPT_ID);

    if (schema) {
      if (!scriptElement) {
        scriptElement = document.createElement("script");
        scriptElement.id = SCHEMA_SCRIPT_ID;
        scriptElement.type = "application/ld+json";
        document.head.appendChild(scriptElement);
      }
      scriptElement.textContent = JSON.stringify(schema, null, 2);
    } else if (scriptElement) {
      scriptElement.remove();
    }

    return () => {
      // Cleanup script element on route change if needed
      const el = document.getElementById(SCHEMA_SCRIPT_ID);
      if (el) {
        el.remove();
      }
    };
  }, [
    title,
    description,
    canonical,
    ogTitle,
    ogDescription,
    ogUrl,
    ogImage,
    twitterTitle,
    twitterDescription,
    twitterImage,
    robots,
    schema,
    keywords,
  ]);

  return null;
}
