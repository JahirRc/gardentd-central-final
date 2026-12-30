import React from "react";
import { Link } from "react-router-dom";
import { FaDiscord, FaYoutube } from "react-icons/fa";
import { FaXTwitter, FaTiktok } from "react-icons/fa6";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="fntd-footer">
      <div className="fntd-footer-container">
        <div className="fntd-footer-brand">
          <Link to="/" className="fntd-footer-logo">GARDENTD VALUE LIST</Link>
          <p className="fntd-footer-description">
            Your hub for the official GTD value list and our social media.
          </p>
          <Link to="/privacy-policy" className="fntd-footer-link">PRIVACY POLICY</Link>
        </div>

        <div className="fntd-footer-links-section">
          <div className="fntd-footer-column">
            <span className="fntd-footer-column-title">Navigation</span>
            <Link to="/" className="fntd-footer-link">HOME</Link>
            <Link to="/list" className="fntd-footer-link">VALUE LIST</Link>
            <Link to="/calculator" className="fntd-footer-link">CALCULATOR</Link>
            <Link to="/year-review" className="fntd-footer-link">YEAR REVIEW</Link>
          </div>
          <div className="fntd-footer-column">
            <span className="fntd-footer-column-title">Social Media</span>
            <div className="fntd-footer-icon-row">
              <a href="https://discord.com/invite/garden-td" target="_blank" rel="noreferrer" className="fntd-footer-icon-link" title="Discord"><FaDiscord /></a>
              <a href="https://www.youtube.com/@GTDRBX" target="_blank" rel="noreferrer" className="fntd-footer-icon-link" title="Youtube"><FaYoutube /></a>
              <a href="https://x.com/GTDRBX" target="_blank" rel="noreferrer" className="fntd-footer-icon-link" title="X"><FaXTwitter /></a>
              <a href="https://www.tiktok.com/@gtd.rbx" target="_blank" rel="noreferrer" className="fntd-footer-icon-link" title="TikTok"><FaTiktok /></a>
            </div>
          </div>
        </div>
      </div>

      <div className="fntd-footer-bottom">
        <span className="fntd-footer-copyright">© {year} OFFICIAL GTD VALUE LIST</span>
        <span className="fntd-footer-version">v1.0</span>
      </div>
    </footer>
  );
}