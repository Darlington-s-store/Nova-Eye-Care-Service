import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * SEO-01 — per-route document metadata.
 *
 * The app is a client-rendered SPA, so the static <title>/<meta> in index.html
 * only describe the homepage. This hook keeps the title, description, canonical
 * link and the Open Graph tags in sync with the current public route so shared
 * links, browser tabs and crawlers that execute JS see route-specific metadata.
 *
 * It is intentionally only mounted by the public `Layout`; authentication,
 * patient-portal and admin routes never render it (they are also marked
 * noindex/nofollow and disallowed in robots.txt).
 */

const SITE_URL = "https://novaeyecareservice.com";

interface PageMeta {
  title: string;
  description: string;
}

const HOME_META: PageMeta = {
  title:
    "NOVA Eye Care Services | See Better, Live Brighter | Optometry Clinic Ghana",
  description:
    "NOVA Eye Care Services — professional optometry clinic in Ghana. Eye exams, contact lenses, DVLA testing, vision therapy. Book your appointment today.",
};

const ROUTE_META: Record<string, PageMeta> = {
  "/": HOME_META,
  "/services": {
    title: "Eye Care Services | NOVA Eye Care Services",
    description:
      "Comprehensive eye examinations, prescription glasses, contact lenses, vision therapy, low vision rehabilitation and corporate eye health from NOVA Eye Care Services in Kumasi, Ghana.",
  },
  "/about": {
    title: "About Us | NOVA Eye Care Services",
    description:
      "Meet the licensed optometrists and modern testing equipment behind NOVA Eye Care Services, a trusted optometry clinic serving Kumasi and the Ashanti Region.",
  },
  "/dvla": {
    title: "DVLA Eye Testing | NOVA Eye Care Services",
    description:
      "Fast, reliable DVLA driver's licence eye testing at NOVA Eye Care Services in Abuakwa, Kumasi. Book your vision screening for licence renewal today.",
  },
  "/reviews": {
    title: "Patient Reviews | NOVA Eye Care Services",
    description:
      "Read real patient experiences and testimonials about the eye care, service and comfort provided by NOVA Eye Care Services in Kumasi, Ghana.",
  },
  "/contact": {
    title: "Contact Us | NOVA Eye Care Services",
    description:
      "Call, email or visit NOVA Eye Care Services in Abuakwa, Kumasi. Find our clinic hours, phone numbers, email and location directions.",
  },
  "/privacy": {
    title: "Privacy Policy | NOVA Eye Care Services",
    description:
      "How NOVA Eye Care Services collects, uses, stores and protects your personal and clinical information, in line with the Ghana Data Protection Act (Act 843).",
  },
};

const setMetaTag = (
  attribute: "name" | "property",
  key: string,
  content: string
) => {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`
  );
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

export const usePageMeta = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = ROUTE_META[pathname] ?? HOME_META;
    const canonicalUrl = `${SITE_URL}${pathname === "/" ? "/" : pathname}`;

    document.title = meta.title;
    setMetaTag("name", "description", meta.description);
    setMetaTag("property", "og:title", meta.title);
    setMetaTag("property", "og:description", meta.description);
    setMetaTag("property", "og:url", canonicalUrl);

    let canonical =
      document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", canonicalUrl);
  }, [pathname]);
};
