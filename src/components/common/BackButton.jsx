import React from "react";

export default function BackButton({ label = "BACK", onClick }) {
  return (
    <button className="back-button" onClick={onClick}>
      <span>←</span> {label}
    </button>
  );
}