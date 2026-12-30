export default function ItemCardFrame({ gradient, children, className = "", style }) {
  return (
    <div className={`item-card-frame ${className}`} style={{ "--card-bg": gradient || "#222", ...style }}>
      <div className="item-card-frame-inner">{children}</div>
    </div>
  );
}