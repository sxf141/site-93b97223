import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AboutPage from "./AboutPage";
import SignInPage from "./SignInPage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import ERechnungAusPdfPage from "./ERechnungAusPdfPage";
import ERechnungPflichtenPage from "./ERechnungPflichtenPage";
import ERechnungPruefenPage from "./ERechnungPruefenPage";
import ERechnungToolKostenPage from "./ERechnungToolKostenPage";
import FormatComparisonPage from "./FormatComparisonPage";
import ImpressumPage from "./ImpressumPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPolicyPage from "./RefundPolicyPage";
import RefundPage from "./RefundPage";
import RefundsPage from "./RefundsPage";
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
  "/about/": AboutPage,
  "/anmelden/": SignInPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/e-rechnung-aus-pdf/": ERechnungAusPdfPage,
  "/e-rechnung-pflichten/": ERechnungPflichtenPage,
  "/e-rechnung-pruefen/": ERechnungPruefenPage,
  "/e-rechnung-tool-kosten/": ERechnungToolKostenPage,
  "/xrechnung-or-zugferd/": FormatComparisonPage,
  "/impressum/": ImpressumPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund-policy/": RefundPolicyPage,
  "/refund/": RefundPage,
  "/refunds/": RefundsPage,
  "/terms/": TermsPage,
};

