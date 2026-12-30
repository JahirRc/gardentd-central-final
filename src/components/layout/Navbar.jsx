import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

export default function Navbar() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 1100) {
        setIsOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const close = () => {
    setIsOpen(false);
  };

  const isActive = (path) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  return (
    <nav className="main-nav">
      <Link to="/" className="nav-logo" onClick={close}>
        GARDENTD VALUE LIST
      </Link>

      <div className="pc-nav">
        <Link
          to="/"
          className={`nav-link-item ${isActive("/") ? "active-link" : ""}`}
        >
          HOME
        </Link>
        <Link
          to="/list"
          className={`nav-link-item ${isActive("/list") ? "active-link" : ""}`}
        >
          MAIN LIST
        </Link>
        <Link
          to="/calculator"
          className={`nav-link-item ${isActive("/calculator") ? "active-link" : ""}`}
        >
          W/F/L CALCULATOR
        </Link>
        <Link
          to="/year-review"
          className={`nav-link-item ${isActive("/year-review") ? "active-link" : ""}`}
        >
          YEAR REVIEW
        </Link>
      </div>

      <div className="mob-btn" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? "✕" : "☰"}
      </div>

      {isOpen && (
        <div className="mobile-overlay">
          <Link to="/" className="mobile-main-link" onClick={close}>
            HOME
          </Link>
          <Link
            to="/list"
            className={`mobile-main-link ${isActive("/list") ? "active-link" : ""}`}
            onClick={close}
          >
            MAIN LIST
          </Link>
          <Link
            to="/calculator"
            className={`mobile-main-link ${isActive("/calculator") ? "active-link" : ""}`}
            onClick={close}
          >
            W/F/L CALCULATOR
          </Link>
          <Link
            to="/year-review"
            className={`mobile-main-link ${isActive("/year-review") ? "active-link" : ""}`}
            onClick={close}
          >
            YEAR REVIEW
          </Link>
        </div>
      )}
    </nav>
  );
}