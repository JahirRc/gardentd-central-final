import React, { useState } from "react";

export default function InfoTooltip({ text }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="info-icon-wrap">
      <button
        type="button"
        className={`info-icon-btn ${open ? "active" : ""}`}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
      >
        i
      </button>
      {open && (
        <div className="info-tooltip" onClick={(e) => e.stopPropagation()}>
          {text}
        </div>
      )}
    </span>
  );
}