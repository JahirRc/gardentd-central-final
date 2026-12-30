import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const HOME_CSS = `
@keyframes homeFadeInUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
@keyframes homeSlideIn { from { opacity: 0; transform: translateX(-14px); } to { opacity: 1; transform: translateX(0); } }
@keyframes homeDropIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes homeImageIn { from { opacity: 0; transform: scale(1.1); } to { opacity: 1; transform: scale(1); } }
@keyframes homeSubtitleIn { from { opacity: 0; letter-spacing: 8px; } to { opacity: 1; letter-spacing: 3px; } }
@keyframes homePulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }

.home-page {
  font-family: 'Comic Neue', cursive, sans-serif;
  color: #ecf0f1;
  min-height: 100vh;
  padding: 0 0 100px 0;
  text-transform: uppercase;
  margin: 0;
  overflow-x: hidden;
}
.home-link { text-decoration: none; color: inherit; }

.home-header { text-align: center; padding: 80px 20px; }
.home-title { font-size: 4rem; margin: 0; color: #f39c12; font-weight: 900; letter-spacing: 2px; animation: homeFadeInUp 0.7s ease-out backwards; text-shadow: 2px 2px 4px rgba(0,0,0,0.5); }
.home-subtitle { color: #c0c8ce; letter-spacing: 3px; margin-top: 10px; font-size: 1rem; animation: homeSubtitleIn 0.9s 0.15s ease-out backwards; }

.home-logo { position: relative; color: inherit; transition: color 0.3s ease; }
.home-logo:hover { color: #2ecc71; }

.home-games { display: flex; flex-wrap: wrap; gap: 40px; justify-content: center; max-width: 1300px; margin: -30px auto 80px; padding: 0 20px; }

.home-game-card, .home-event-card {
  border-radius: 20px;
  width: 500px;
  max-width: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.home-game-card { border: 2px solid #2ecc71; }
.home-event-card { border: 2px solid #f39c12; text-decoration: none; color: inherit; cursor: pointer; }

.home-game-image-wrap, .home-event-image-wrap { width: 100%; height: 220px; background-color: rgba(10, 16, 24, 0.6); position: relative; cursor: pointer; overflow: hidden; }
.home-game-image, .home-event-image { width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; animation: homeImageIn 0.6s ease-out backwards; }
.home-game-image-wrap:hover .home-game-image, .home-event-card:hover .home-event-image { transform: scale(1.06); }
.home-game-image-fade { position: absolute; inset: 0; background: linear-gradient(to top, rgba(10, 16, 24, 0.85) 5%, transparent 60%); }

.home-game-body, .home-event-body { padding: 25px; display: flex; flex-direction: column; flex: 1; background-color: rgba(10, 16, 24, 0.6); }
.home-game-title, .home-event-title { font-size: 1.8rem; margin-top: 0; margin-bottom: 25px; font-weight: 900; color: #f39c12; text-shadow: 1px 1px 2px rgba(0,0,0,0.7); text-overflow: ellipsis; white-space: nowrap; overflow: hidden; }

.home-game-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; width: 100%; }
.home-stat-box {
  padding: 15px;
  border-radius: 12px;
  border: 2px solid #2ecc71;
  text-align: center;
}
.home-stat-label { font-size: 0.75rem; color: #c0c8ce; letter-spacing: 2px; margin-bottom: 5px; display: block; font-weight: 700; }
.home-stat-value { font-size: 1.6rem; color: #f39c12; display: block; font-weight: 900; }
.home-stat-value.is-visits { color: #2ecc71; }
.home-stat-value.is-loading { animation: homePulse 1.2s ease-in-out infinite; }

.home-sections { max-width: 1000px; margin: 0 auto; padding: 0 20px; display: flex; flex-direction: column; gap: 30px; }
.home-sections > * { animation: homeFadeInUp 0.5s ease-out backwards; }
.home-sections > *:nth-child(1) { animation-delay: 0.15s; }
.home-sections > *:nth-child(2) { animation-delay: 0.22s; }
.home-sections > *:nth-child(3) { animation-delay: 0.29s; }

.home-accordion { background-color: rgba(10, 16, 24, 0.72); overflow: hidden; transition: border-color 0.3s ease; }
.home-accordion:hover { border-color: rgba(255, 255, 255, 0.16); }

.home-info-section {
  position: relative;
  background-color: rgba(10, 16, 24, 0.72);
  border-left: 4px solid var(--accent, #222);
  padding: 30px;
  transition: padding-left 0.4s ease;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  text-decoration: none;
  overflow: hidden;
  isolation: isolate;
}
.home-info-section::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(10, 16, 24, 0.85) 0%, rgba(10, 16, 24, 0.60) 100%);
  box-shadow: inset 10px 0 24px -14px var(--accent, #222);
  opacity: 0;
  transition: opacity 0.4s ease;
  pointer-events: none;
  z-index: -1;
}
.home-info-section:hover { padding-left: 38px; }
.home-info-section:hover::before { opacity: 1; }
.home-info-section:active { filter: brightness(1.15); }
.home-accent-green { --accent: #2ecc71; }
.home-accent-purple { --accent: #9b59b6; }
.home-accent-blue { --accent: #3498db; }
.home-accent-orange { --accent: #f39c12; }
.home-accent-yellow { --accent: #f1c40f; }
.home-accent-blurple { --accent: #5865F2; }
.home-accent-red { --accent: #e74c3c; }
.home-section-text { flex: 1; }
.home-section-title { font-size: 1.5rem; font-weight: 900; margin-bottom: 10px; display: block; color: #f39c12; letter-spacing: 1px; text-shadow: 1px 1px 2px rgba(0,0,0,0.7); }
.home-section-description { font-size: 0.9rem; color: #dfe4e8; line-height: 1.6; text-transform: none; max-width: 800px; margin: 0; }
.home-section-arrow { font-size: 1.2rem; color: #2ecc71; font-weight: bold; transition: transform 0.3s ease, color 0.3s ease; transform: rotate(0); }
.home-info-section:hover .home-section-arrow { color: #f39c12; }
.home-section-arrow.is-open { transform: rotate(180deg); }

.home-sub-container { display: flex; flex-direction: column; background: rgba(10, 16, 24, 0.72); border-top: 1px solid rgba(255, 255, 255, 0.06); padding: 10px 0; animation: homeDropIn 0.3s ease-out; }
.home-sub-link { display: block; padding: 15px 35px; color: #dfe4e8; text-decoration: none; font-size: 0.9rem; font-weight: 700; border-left: 3px solid transparent; background: transparent; transition: all 0.2s ease; animation: homeSlideIn 0.3s ease-out backwards; }
.home-sub-link:hover { color: #34d399; background: rgba(10, 16, 24, 0.85); border-left-color: #34d399; }
.home-sub-link:nth-child(1) { animation-delay: 0.05s; }
.home-sub-link:nth-child(2) { animation-delay: 0.10s; }

@media (prefers-reduced-motion: reduce) {
  .home-title, .home-subtitle, .home-game-image, .home-event-image, .home-stat-value.is-loading, .home-sections > *, .home-sub-container, .home-sub-link { animation: none; }
}
`;

function TitleLogo() {
  return <span className="home-logo">GARDENTD OFFICIAL VALUE LIST</span>;
}

function GameCard({ universeId, title, gameUrl }) {
  const [data, setData] = useState({ name: title, active: "...", visits: "...", imageUrl: "" });
  useEffect(() => {
    (async () => {
      try {
        const [statsRes, thumbRes] = await Promise.all([
          fetch(`https://games.rotunnel.com/v1/games?universeIds=${universeId}`),
          fetch(`https://thumbnails.rotunnel.com/v1/games/icons?universeIds=${universeId}&returnPolicy=PlaceHolder&size=512x512&format=Png&isCircular=false`),
        ]);
        const stats = await statsRes.json();
        const thumb = await thumbRes.json();
        if (stats.data?.[0]) {
          const g = stats.data[0];
          setData({
            name: g.sourceName || g.name || title,
            active: g.playing.toLocaleString(),
            visits: g.visits >= 1e6 ? (g.visits / 1e6).toFixed(1) + "M" : (g.visits / 1e3).toFixed(1) + "K",
            imageUrl: thumb.data?.[0]?.imageUrl || "",
          });
        }
      } catch {
        setData((p) => ({ ...p, active: "OFFLINE", visits: "N/A" }));
      }
    })();
  }, [universeId, title]);
  const loading = data.active === "...";
  return (
    <div className="home-game-card">
      <a className="home-link" href={gameUrl} target="_blank" rel="noopener noreferrer">
        <div className="home-game-image-wrap">
          {data.imageUrl && <img className="home-game-image" src={data.imageUrl} alt={data.name} />}
          <div className="home-game-image-fade" />
        </div>
      </a>
      <div className="home-game-body">
        <a className="home-link" href={gameUrl} target="_blank" rel="noopener noreferrer">
          <h2 className="home-game-title">{data.name}</h2>
        </a>
        <div className="home-game-stats">
          <div className="home-stat-box">
            <span className="home-stat-label">PLAYERS</span>
            <span className={`home-stat-value${loading ? " is-loading" : ""}`}>{data.active}</span>
          </div>
          <div className="home-stat-box">
            <span className="home-stat-label">VISITS</span>
            <span className={`home-stat-value is-visits${loading ? " is-loading" : ""}`}>{data.visits}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function LatestEventCard({ universeId }) {
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const apiUrl = `https://apis.rotunnel.com/virtual-events/v1/universes/${universeId}/virtual-events?limit=100&sortOrder=Desc`;
        const res = await fetch(apiUrl, { headers: { "Accept-Language": "en-US" } });
        const json = await res.json();
        
        const eventData = json.data || [];
        let latest = null;

        for (let i = eventData.length - 1; i >= 0; i--) {
          if (eventData[i].eventStatus === "active" || eventData[i].eventStatus === "upcoming") {
            latest = eventData[i];
            break;
          }
        }

        if (!latest && eventData.length > 0) {
          latest = eventData[eventData.length - 1];
        }

        if (latest) {
          let imageUrl = "";
          if (latest.thumbnails && latest.thumbnails.length > 0) {
            const mediaId = latest.thumbnails[0].mediaId;
            try {
              const thumbApi = `https://thumbnails.rotunnel.com/v1/assets?assetIds=${mediaId}&size=768x432&format=Png&isCircular=false`;
              const thumbRes = await fetch(thumbApi);
              const thumbJson = await thumbRes.json();
              imageUrl = thumbJson.data?.[0]?.imageUrl || "";
            } catch (e) {
              console.error("Error fetching event thumbnail", e);
            }
          }
          setEvent({ ...latest, imageUrl });
        }
      } catch (err) {
        console.error("Error loading events:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [universeId]);

  if (loading) {
    return (
      <div className="home-event-card" style={{ cursor: "default" }}>
        <div className="home-event-body">
          <h2 className="home-event-title">LOADING EVENT...</h2>
          <div className="home-game-stats">
            <div className="home-stat-box">
              <span className="home-stat-label">STATUS</span>
              <span className="home-stat-value is-loading">...</span>
            </div>
            <div className="home-stat-box">
              <span className="home-stat-label">DATE</span>
              <span className="home-stat-value is-loading">...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="home-event-card" style={{ cursor: "default" }}>
        <div className="home-event-body">
          <h2 className="home-event-title">NO EVENTS</h2>
          <div className="home-game-stats">
            <div className="home-stat-box">
              <span className="home-stat-label">STATUS</span>
              <span className="home-stat-value">N/A</span>
            </div>
            <div className="home-stat-box">
              <span className="home-stat-label">DATE</span>
              <span className="home-stat-value">N/A</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const status = event.eventStatus === "active" ? "LIVE" : event.eventStatus === "upcoming" ? "UPCOMING" : "EVENT";
              
  let dateStr = "N/A";
  if (event.eventTime && event.eventTime.endUtc) {
    const d = new Date(event.eventTime.endUtc);
    dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  }

  return (
    <a 
      className="home-event-card" 
      href={`https://www.roblox.com/events/${event.id}`} 
      target="_blank" 
      rel="noopener noreferrer"
    >
      <div className="home-event-image-wrap">
        <img
          className="home-event-image"
          src={event.imageUrl || "https://via.placeholder.com/768x432/22303e/2ecc71?text=EVENT"}
          alt={event.title}
        />
        <div className="home-game-image-fade" />
      </div>
      <div className="home-event-body">
        <h2 className="home-event-title">{event.title}</h2>
        
        <div className="home-game-stats">
          <div className="home-stat-box">
            <span className="home-stat-label">STATUS</span>
            <span className={`home-stat-value ${event.eventStatus === "active" ? "is-visits" : ""}`}>
              {status}
            </span>
          </div>
          <div className="home-stat-box">
            <span className="home-stat-label">END DATE</span>
            <span className="home-stat-value">{dateStr}</span>
          </div>
        </div>
      </div>
    </a>
  );
}

function AccordionSection({ title, description, accent, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="home-accordion">
      <div className={`home-info-section home-accent-${accent}`} onClick={() => setOpen(!open)}>
        <div className="home-section-text">
          <span className="home-section-title">{title}</span>
          <p className="home-section-description">{description}</p>
        </div>
        <span className={`home-section-arrow${open ? " is-open" : ""}`}>▾</span>
      </div>
      {open && <div className="home-sub-container">{children}</div>}
    </div>
  );
}

function DirectInfoSection({ title, description, accent, to, href }) {
  const content = (
    <div className={`home-info-section home-accent-${accent}`}>
      <div className="home-section-text">
        <span className="home-section-title">{title}</span>
        <p className="home-section-description">{description}</p>
      </div>
    </div>
  );
  if (href) return <a className="home-link" href={href} target="_blank" rel="noopener noreferrer">{content}</a>;
  return <Link className="home-link" to={to}>{content}</Link>;
}

const subLink = (to, label) => (
  <Link className="home-sub-link" to={to}>{label}</Link>
);

export default function Home() {
  return (
    <div className="home-page">
      <style>{HOME_CSS}</style>
      <header className="home-header">
        <h1 className="home-title"><TitleLogo /></h1>
        <p className="home-subtitle">WELCOME TO THE OFFICIAL VALUE LIST!</p>
      </header>
      <div className="home-games">
        <GameCard
          title="GARDEN TOWER DEFENSE"
          universeId="7703614594"
          gameUrl="https://www.roblox.com/games/108533757090220/Garden-Tower-Defense"
        />
        <LatestEventCard universeId="7703614594" />
      </div>
      <div className="home-sections">
        <AccordionSection title="Value List" accent="green" description="Stay updated with the latest trading market. Our community-driven value list helps you make fair trades for your units.">
          {subLink("/list", "MAIN LIST")}
          {subLink("/calculator", "W/F/L CALCULATOR")}
          {subLink("/year-review", "YEAR REVIEW")}
        </AccordionSection>
        <DirectInfoSection title="Game Group" accent="yellow" description="Join the official group on Roblox to claim exclusive in-game rewards and stay connected with the game updates." href="https://www.roblox.com/communities/35989084/Garden-Defenders#!/about" />
        <DirectInfoSection title="Discord Server" accent="blurple" description="Connect with thousands of other players. Join our official Discord to find trading partners, participate in giveaways and get game support." href="https://discord.com/invite/garden-td" />
      </div>
    </div>
  );
}