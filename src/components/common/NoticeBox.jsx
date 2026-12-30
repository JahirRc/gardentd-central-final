import React from "react";

export default function NoticeBox({ children, icon = "⚠️" }) {
  return (
    <div className="notice-box">
      <span className="notice-icon">{icon}</span>
      <p className="notice-text">
        <span className="notice-text-strong">NOTICE:</span> {children}
      </p>
    </div>
  );
}