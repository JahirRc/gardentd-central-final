import Navbar from "./Navbar";
import Footer from "./Footer";
import "./../../App.css";

export default function AppLayout({ children }) {
  return (
    <div className="app-container">
      <Navbar />
      <div className="content-wrap">{children}</div>
      <Footer />
    </div>
  );
}