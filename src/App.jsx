import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import ReactGA from "react-ga4";
import "./App.css";
import AppLayout from "./components/layout/AppLayout";
import Home from "./pages/home/Home";
import YearReview from "./pages/values/Review";
import PrivacyPolicy from "./pages/legal/PrivacyPolicy";
import ValueList from "./pages/values/ValueList";
import Calculator from "./pages/values/Calculator";
import { REVIEW_YEARS } from "./utils/review";

const GA_ID = import.meta.env.VITE_GA_ID || "G-RDPBCEB9HT";
const GA_ENABLED = import.meta.env.PROD;

if (GA_ENABLED) {
  ReactGA.initialize(GA_ID);
}

const SITE = "GTD Official Value List";

const TITLES = {
  "/": `Home | ${SITE}`,
  "/list": `Value List | ${SITE}`,
  "/calculator": `W/F/L Calculator | ${SITE}`,
  "/year-review": `Year Review | ${SITE}`,
  "/privacy-policy": `Privacy Policy | ${SITE}`,
};

const humanize = (slug) =>
  slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

function getTitle(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (TITLES[path]) return TITLES[path];
  if (/^\/\d{4}-review(\/|$)/.test(path)) return TITLES["/year-review"];

  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "list" && parts.length === 2) {
    return `${humanize(decodeURIComponent(parts[1]))} | ${TITLES["/list"]}`;
  }
  return SITE;
}

function AnalyticsTracker() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    const title = getTitle(pathname);
    document.title = title;
    if (!GA_ENABLED) return;
    ReactGA.send({ hitType: "pageview", page: pathname + search, title });
  }, [pathname, search]);

  return null;
}

function AppContent() {
  useEffect(() => {
    localStorage.removeItem("fntd_universal_cache_v1");
  }, []);

  return (
    <AppLayout>
      <AnalyticsTracker />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/list" element={<ValueList />} />
        <Route path="/list/:slug" element={<ValueList />} />
        <Route path="/calculator" element={<Calculator />} />
        <Route path="/year-review" element={<YearReview />} />
        {REVIEW_YEARS.map((year) => (
          <Route key={year} path={`/${year}-review/*`} element={<YearReview />} />
        ))}
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}