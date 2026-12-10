import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import ERechnungPflichtenPage from "./ERechnungPflichtenPage";
import ComparePage from "./ComparePage";
import ERechnungAusPdfPage from "./ERechnungAusPdfPage";
import ERechnungPruefenPage from "./ERechnungPruefenPage";
import ImpressumPage from "./ImpressumPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPolicyPage from "./RefundPolicyPage";
import TermsPage from "./TermsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/contact/": ContactPage,
  "/e-rechnung-pflichten/": ERechnungPflichtenPage,
  "/e-rechnung-tool-kosten/": ComparePage,
  "/e-rechnung-aus-pdf/": ERechnungAusPdfPage,
  "/e-rechnung-pruefen/": ERechnungPruefenPage,
  "/impressum/": ImpressumPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund-policy/": RefundPolicyPage,
  "/terms/": TermsPage,
};

