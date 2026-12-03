/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import "./StudioTheme.css";
import { Sun, Moon, BookOpen, LayoutDashboard, Database, Bell, Settings2, History, Search, ShieldCheck } from "lucide-react";
import { GlassCard } from "./Glass";
const TABS = [
  { id: "lab", label: "Search & Reporting", Icon: Database },
  { id: "saved", label: "Saved Searches", Icon: BookOpen },
  { id: "history", label: "Search History", Icon: History },
  { id: "dash", label: "Dashboards", Icon: LayoutDashboard },
  { id: "alerts", label: "Alerts", Icon: Bell },
  { id: "soc", label: "SOC Investigation", Icon: ShieldCheck },
  { id: "admin", label: "Administration", Icon: Settings2 },
];
export default function StudioShell({ active, setActive, sidePanel, headerAction, children }) {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("to_2026_portal_theme") === "dark"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem("to_2026_portal_theme", dark ? "dark" : "light"); } catch { /* Storage may be unavailable. */ }
  }, [dark]);
  return <div className="splunk-campus min-h-screen" data-theme={dark ? "dark" : "light"}>
    <div className="mx-auto max-w-[1580px] px-3 py-4 sm:px-5 lg:px-7 lg:py-6">
      <header className="studio-campus-heading mb-5 flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-5 sm:p-7">
        <div className="flex min-w-0 items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2d2065] text-fuchsia-200"><Search size={20}/></div><div className="min-w-0"><p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-fuchsia-300">T.O Analytics <span className="text-slate-600">/</span> Interactive Training</p>
          <h1 className="mt-0.5 truncate text-xl font-semibold tracking-tight sm:text-2xl">Splunk Studio</h1></div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerAction}
          <button type="button" onClick={() => setDark(value => !value)} className="studio-theme-toggle rounded-xl border p-2.5" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        </div>
      </header>
      <GlassCard className="mb-5 overflow-x-auto rounded-2xl p-1.5"><nav aria-label="Studio sections" className="flex min-w-max gap-1">
        {TABS.map(({ id, label, Icon }) => <button type="button" key={id} onClick={() => setActive(id)} aria-current={active === id ? "page" : undefined} className={`flex items-center gap-2 rounded-md border-b-2 px-3 py-2.5 text-xs font-medium transition sm:px-4 sm:text-sm ${active === id ? "border-[#c418ac] bg-[#2a1a30] text-fuchsia-100" : "border-transparent text-slate-400 hover:bg-white/5 hover:text-white"}`}><Icon size={15} />{label}</button>)}
      </nav></GlassCard>
      <div className={sidePanel ? "grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_minmax(0,400px)]" : undefined}>
        {sidePanel}
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  </div>;
}
