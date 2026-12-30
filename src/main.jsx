import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/loading.css";
import "./styles/value-list.css";
import "./styles/calculator.css";
import "./styles/review.css";
import "./styles/privacy-policy.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);