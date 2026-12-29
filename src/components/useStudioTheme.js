import { useEffect, useState } from "react";

export default function useStudioTheme() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("to_2026_portal_theme") === "dark"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem("to_2026_portal_theme", dark ? "dark" : "light"); } catch { /* Storage may be unavailable. */ }
  }, [dark]);
  return [dark, setDark];
}
