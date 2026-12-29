import { Moon, Sun } from "lucide-react";
import PropTypes from "prop-types";
import "./StudioAppearance.css";

export default function StudioThemeToggle({ dark, onToggle }) {
  return (
    <button type="button" onClick={onToggle} className="studio-theme-toggle rounded-xl border p-2.5"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

StudioThemeToggle.propTypes = {
  dark: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};
