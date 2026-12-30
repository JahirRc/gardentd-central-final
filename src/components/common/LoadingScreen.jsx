import React from "react";
import "../../styles/loading.css";

export default function LoadingScreen({ text = "LOADING...", variant = "default" }) {
  const barClass = variant === "enemies" ? "pixel-loader-bar-enemies" : "pixel-loader-bar";
  const textClass = variant === "enemies" ? "app-loading-text-enemies" : "app-loading-text";
  return (
    <div className="app-loading-screen">
      <div className="pixel-loader"><div className={barClass} /></div>
      <div className={textClass}>{text}</div>
    </div>
  );
}