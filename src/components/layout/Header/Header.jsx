import { Link } from "react-router-dom";
import "./Header.css";
import logoSvg from "@/assets/logo/logo.svg";

export default function Header({ centerContent, rightContent, className = "" }) {
  function handleBrandClick() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <header className={`header ${className}`.trim()}>
      <Link to="/#home" className="header-brand" onClick={handleBrandClick}>
        <img alt="T-Bank" src={logoSvg} />
      </Link>

      <div className="header-center">{centerContent}</div>

      <div className="header-right">{rightContent}</div>
    </header>
  );
}
