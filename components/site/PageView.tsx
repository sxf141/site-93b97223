"use client";

import { useEffect } from "react";
import { trackPageView } from "@/lib/analytics";

// One instance per page: sends the page_view event (entrance/returning flags)
// through the site's own Worker. Rendered inside <main> so it never blocks.
export function PageView() {
  useEffect(() => {
    trackPageView();
  }, []);
  return null;
}
