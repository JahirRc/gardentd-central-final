import React, { useEffect } from "react";

const SITE_NAME = "GTD Official Value List";
const SITE_URL = "official-gardentd-value-list.pages.dev";
const LAST_UPDATED = "December 7, 2026";
const CONTACT_URL = "https://discord.com/invite/garden-td";
const CONTACT_LABEL = "Official server";

const COLOR_PRESETS = {
  damage: "#ef4444",
  range: "#38bdf8",
  cooldown: "#a78bfa",
  burn: "#f97316",
  poison: "#22c55e",
  bleed: "#dc2626",
  wither: "#6b7280",
  accent: "var(--accent)",
};

const parseMarkdownLinks = (text) => {
  if (typeof text !== "string") return text;
  const lines = text.split(/<br\s*\/?>/i);
  return lines.map((line, li) => {
    const parts = line.split(/(\[.*?\]\(.*?\))/g);
    const processed = parts.map((part, i) => {
      const m = part.match(/\[(.*?)\]\((.*?)\)/);
      if (!m) return part;
      const label = m[1];
      const actions = m[2].split(";").map((a) => a.trim()).filter(Boolean);
      const style = {};
      let isLink = false;
      let url = "";
      actions.forEach((a) => {
        if (a.startsWith("color:")) style.color = COLOR_PRESETS[a.replace("color:", "").trim().toLowerCase()] || a.replace("color:", "").trim();
        else if (a === "style:bold") style.fontWeight = "bold";
        else if (a === "style:italic") style.fontStyle = "italic";
        else if (a === "style:underline") style.textDecoration = style.textDecoration ? `${style.textDecoration} underline` : "underline";
        else { isLink = true; url = a; }
      });
      if (isLink) {
        return (
          <a key={`${li}-${i}`} href={url} style={style} target={url.startsWith("http") ? "_blank" : "_self"} rel="noopener noreferrer" className="privacy-inline-link">
            {label}
          </a>
        );
      }
      return <span key={`${li}-${i}`} style={style}>{label}</span>;
    });
    return <React.Fragment key={li}>{processed}{li < lines.length - 1 && <br />}</React.Fragment>;
  });
};

const B = (t) => `[${t}](style:bold;color:accent)`;

const SECTIONS = [
  {
    id: "overview", title: "Overview", type: "text", accent: "#3498db",
    paragraphs: [
      `Welcome to ${B(SITE_NAME)} (${B(SITE_URL)}), the official website of the game. This page describes what data the site handles while you browse it, what we use that data for, and which services are involved along the way.`,
      "This policy applies to the website, its tools, and the endpoints we provide at " + SITE_URL + ".",
      "By continuing to use the site, you accept the practices described here.",
    ],
  },
  {
    id: "no-ads", title: "No advertising", type: "feature", accent: "#2ecc71",
    badge: "NO ADS", label: "Zero ads on this site.",
    text: "We don't work with ad networks, we don't show sponsored placements, and we don't set advertising or retargeting cookies. Your data is never sold, and it is never handed over for ad purposes.",
  },
  {
    id: "collect", title: "Information we collect", type: "bullets", accent: "#e67e22",
    intro: "There is no sign-up on the site, and we don't set out to gather names, email addresses, or similar personal details. As with any website, though, some technical data arrives automatically with each visit:",
    items: [
      `${B("IP address.")} It is handled by Cloudflare, which hosts the site, and by Google Analytics. It is needed to deliver pages, protect the site from abuse, and understand overall traffic.`,
      `${B("Device and browsing details.")} Your browser, operating system, device type, screen size, the page that sent you here, and which pages you open.`,
      `${B("Cookies.")} Google Analytics stores cookies in your browser to measure how the site is used (more in "Cookies and analytics" below).`,
      `${B("Request data.")} When you use one of our tools or endpoints, the request itself (URL, time, and technical headers) passes through Cloudflare, as explained below.`,
    ],
  },
  {
    id: "game-data", title: "Game data", type: "text", accent: "#9b59b6",
    paragraphs: [
      "Everything we show about the game, such as units, items, tier lists, and patch notes, is taken straight from the game. It describes game content only, holds nothing about you as a visitor, and is never connected to personal data.",
    ],
  },
  {
    id: "shared", title: "Who receives your information", type: "cards", accent: "#f1c40f",
    intro: "The automatically gathered data described above, IP address included, goes only to the services needed to run the site and to see how it is used:",
    cards: [
      { title: "Cloudflare", color: "#f97316", desc: "Hosts the site, our tools, and our endpoints, and provides delivery and security. To serve content and block abuse, Cloudflare processes your IP address and request data. Details in Cloudflare's [Privacy Policy](https://www.cloudflare.com/privacypolicy/)." },
      { title: "Google Analytics", color: "#fbbf24", desc: "Shows us which pages get opened, how long people stay, and roughly where visitors come from. It relies on cookies and processes your IP address. We read the results only as aggregate numbers, never to single out a visitor. See [Google's Privacy Policy](https://policies.google.com/privacy)." },
    ],
    outro: `We do ${B("not")} sell your personal information. Data is shared only to the extent needed to keep the site running and to measure its usage.`,
  },
  {
    id: "endpoints", title: "Future tools and endpoints", type: "text", accent: "#3498db",
    paragraphs: [
      "Our tools and the endpoints we offer are served directly from this site and, like the site itself, run on Cloudflare. Whenever you or an application you use calls one of them, Cloudflare handles the request and returns the response, and it may record standard technical logs (IP address, requested URL, time, and user agent).",
      "Using an endpoint requires no account and no personal information, and we don't use those logs to identify anyone.",
    ],
  },
  {
    id: "cookies", title: "Cookies and analytics", type: "text", accent: "#e67e22",
    paragraphs: [
      "Google Analytics places cookies to measure usage. If you'd rather not be counted, you can install Google's [Analytics Opt-out Browser Add-on](https://tools.google.com/dlpage/gaoptout), block or delete cookies in your browser settings, or browse in a private window.",
      "Opting out does not affect any content or tool on the site.",
    ],
  },
  {
    id: "children", title: "Children's privacy", type: "text", accent: "#e74c3c",
    paragraphs: [
      "The site is meant for a general gaming audience and is not aimed at children under 13 (or the minimum age set by your country). We don't knowingly gather personal information from children. If you think a child has shared personal details with us, get in touch and we will act to have them removed.",
    ],
  },
  {
    id: "rights", title: "Your choices and rights", type: "text", accent: "#2ecc71",
    paragraphs: [
      "Depending on where you live, for example the EEA/UK under the GDPR or California under the CCPA/CPRA, you may be entitled to access, delete, or object to the processing of your data.",
      "Since the site has no user accounts, nearly all of the data involved sits with Cloudflare and Google Analytics. You can control it through your browser's cookie settings and the opt-out add-on mentioned above. For any request or question, reach out through the contact details below.",
    ],
  },
  {
    id: "retention", title: "Data retention", type: "text", accent: "#9b59b6",
    paragraphs: [
      "We don't keep our own database of visitors. Server logs (for example from Cloudflare) and analytics data stay with those providers and are kept according to their own policies.",
    ],
  },
  {
    id: "links", title: "Links to other sites", type: "text", accent: "#f1c40f",
    paragraphs: [
      "The site links to external websites, such as Discord or Roblox. We have no control over their content or how they handle data, so we recommend reading their privacy policies.",
    ],
  },
  {
    id: "contact", title: "Contact us", type: "text", accent: "#3498db",
    paragraphs: [
      `Questions about this Privacy Policy? Reach us through our [${CONTACT_LABEL}](${CONTACT_URL}).`,
    ],
  },
];

const STATS = [
  ["LAST UPDATED", LAST_UPDATED, "#468cd3"],
  ["WEBSITE", SITE_URL, "#f39c12"],
  ["ADVERTISING", "NONE", "#2ecc71"],
  ["USER ACCOUNTS", "NONE", "#9b59b6"],
];

export default function PrivacyPolicy() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const goTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="privacy-root">
      <div className="privacy-page">
        <header className="privacy-section privacy-header" style={{ "--accent": "#f39c12" }}>
          <h1 className="privacy-title">PRIVACY POLICY</h1>
          <p className="privacy-tagline">WHAT WE COLLECT AND WHY</p>
          <div className="privacy-stats">
            {STATS.map(([label, value, color]) => (
              <div key={label} className="privacy-stat-box" style={{ "--stat-color": color }}>
                <div className="privacy-stat-label">{label}</div>
                <div className="privacy-stat-val">{value}</div>
              </div>
            ))}
          </div>
        </header>

        <nav className="privacy-nav" aria-label="Sections">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="privacy-nav-btn"
              style={{ "--accent": s.accent }}
              onClick={() => goTo(s.id)}
            >
              {s.title}
            </button>
          ))}
        </nav>

        {SECTIONS.map((s, idx) => (
          <section key={s.id} id={s.id} className="privacy-section" style={{ "--accent": s.accent }}>
            <h2 className="privacy-section-title">
              <span className="privacy-index">{String(idx + 1).padStart(2, "0")}</span>
              {s.title}
            </h2>

            {s.type === "text" && s.paragraphs.map((p, i) => (
              <p key={i} className="privacy-body-text">{parseMarkdownLinks(p)}</p>
            ))}

            {s.type === "feature" && (
              <div className="privacy-feature">
                <div className="privacy-feature-head">
                  <span className="privacy-badge">{s.badge}</span>
                  <span className="privacy-highlight-text">{s.label}</span>
                </div>
                <p className="privacy-body-text">{parseMarkdownLinks(s.text)}</p>
              </div>
            )}

            {s.type === "bullets" && (
              <>
                <p className="privacy-body-text">{parseMarkdownLinks(s.intro)}</p>
                <ul className="privacy-list">
                  {s.items.map((it, i) => (
                    <li key={i} className="privacy-list-item">
                      <span className="privacy-list-bullet">{i + 1}</span>
                      <span className="privacy-list-text">{parseMarkdownLinks(it)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {s.type === "cards" && (
              <>
                <p className="privacy-body-text">{parseMarkdownLinks(s.intro)}</p>
                <div className="privacy-card-grid">
                  {s.cards.map((c, i) => (
                    <div key={i} className="privacy-card" style={{ "--card-color": c.color || "#468cd3" }}>
                      <h3 className="privacy-card-title">{c.title}</h3>
                      <p className="privacy-card-text">{parseMarkdownLinks(c.desc)}</p>
                    </div>
                  ))}
                </div>
                {s.outro && <p className="privacy-body-text">{parseMarkdownLinks(s.outro)}</p>}
              </>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}