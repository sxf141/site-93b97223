"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics";
import siteConfig from "../lib/site-config.json";

type Tags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src: string; domain: string };
};
declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

let started = false;

export default function Analytics() {
  const path = usePathname();
  useEffect(() => {
    let entrance = true;
    try {
      entrance = !sessionStorage.getItem("invoice-visit");
      sessionStorage.setItem("invoice-visit", "1");
    } catch { /* Storage is optional. */ }
    trackEvent("page_view", { entrance });
  }, [path]);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production" || started) return;
    const tags: Tags | undefined = (siteConfig as {analyticsTags?: Tags}).analyticsTags;
    if (!tags) return;
    started = true;

    function load(src: string, attrs: Record<string, string> = {}) {
      const script = document.createElement("script");
      script.async = true;
      script.src = src;
      for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
      document.head.appendChild(script);
    }

    if (tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }
    if (tags.clarity) {
      window.clarity = window.clarity || function () {
        const queue = window.clarity!;
        (queue.q = queue.q || []).push(arguments);
      };
      load(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }
    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }
    if (tags.cloudflare) load("https://static.cloudflareinsights.com/beacon.min.js", {
      "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
    });
    if (tags.plausible?.src && tags.plausible.domain) load(tags.plausible.src, {
      "data-domain": tags.plausible.domain,
    });
  }, []);
  return null;
}
