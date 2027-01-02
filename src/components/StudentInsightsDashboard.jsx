import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, AlertCircle, ArrowDownRight, ArrowRight, ArrowUpRight, Award, BookOpen,
  ChevronLeft, ChevronRight, ClipboardList, Lightbulb, RefreshCw, Target, TrendingUp,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cookieAuthApi } from "../lib/cookieAuth";

const PASS = 50;
const PAGE_SIZE = 20;
const MAX_CHART_ATTEMPTS = 200;
const surface = "min-w-0 rounded-2xl border border-violet-100 bg-white shadow-sm [.dark_&]:border-slate-800 [.dark_&]:bg-slate-900";
const control = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500 disabled:opacity-50 [.dark_&]:border-slate-600 [.dark_&]:bg-slate-900 [.dark_&]:hover:bg-slate-800";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500";
const muted = "text-slate-600 [.dark_&]:text-slate-300";
const percent = value => value == null ? "—" : `${Number(value.toFixed(1))}%`;
const points = value => `${value > 0 ? "+" : ""}${Number(value.toFixed(1))} pts`;
const dateLabel = date => date ? new Date(date).toLocaleDateString(undefined, { dateStyle: "medium" }) : "Date unavailable";
const tone = value => value > 0 ? "text-emerald-700 [.dark_&]:text-emerald-300" : value < 0 ? "text-amber-800 [.dark_&]:text-amber-300" : muted;

function Metrics({ summary }) {
  const change = summary.change;
  const cards = [
    [ClipboardList, "Total attempts", summary.count, "Recorded for this exam"],
    [Activity, "Latest score", percent(summary.latest), "Most recent dated result"],
    [Target, "Average score", percent(summary.average), "Across all recorded attempts"],
    [Award, "Personal best", percent(summary.highest), "Highest recorded score"],
    [ArrowDownRight, "Lowest score", percent(summary.lowest), "Lowest recorded score"],
    [change < 0 ? ArrowDownRight : TrendingUp, "Since first attempt", change == null ? "—" : points(change),
      change == null ? "Requires comparable attempts" : "Latest versus first score", tone(change)],
  ];
  return <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
    {cards.map(([Icon, label, value, detail, color]) => <div key={label} className={`${surface} p-3 sm:p-4`}>
      <span className="mb-3 inline-flex rounded-xl bg-violet-100 p-2 text-violet-800 [.dark_&]:bg-violet-950 [.dark_&]:text-violet-200"><Icon size={18} aria-hidden="true" /></span>
      <dt className={`text-sm font-semibold ${muted}`}>{label}</dt>
      <dd className={`mt-1 text-xl font-bold tabular-nums sm:text-2xl ${color || ""}`}>{value}</dd>
      <p className={`mt-1 text-xs ${muted}`}>{detail}</p>
    </div>)}
  </dl>;
}

function Readiness({ latest }) {
  const passed = latest != null && latest >= PASS;
  const gap = latest == null ? null : PASS - latest;
  return <section className={`${surface} p-5`}>
    <h2 className="text-lg font-bold">Practice readiness</h2>
    <div className="relative mx-auto my-4 grid h-36 w-36 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="49" fill="none" stroke="currentColor" strokeWidth="9" className="text-violet-100 [.dark_&]:text-slate-700" />
        {latest > 0 && <circle cx="60" cy="60" r="49" fill="none" stroke="currentColor" strokeWidth="9" pathLength="100"
          strokeDasharray={`${latest} 100`} strokeLinecap="round" className={passed ? "text-emerald-600 [.dark_&]:text-emerald-400" : "text-violet-600 [.dark_&]:text-violet-400"} />}
      </svg>
      <div className="relative text-center"><p className="text-3xl font-extrabold tabular-nums">{percent(latest)}</p><p className={`text-xs ${muted}`}>Latest score</p></div>
    </div>
    <p className={`font-bold ${latest == null ? muted : tone(passed ? 1 : -1)}`}>
      {latest == null ? "Latest score unavailable" : passed ? "Practice threshold met" : "Needs practice"}
    </p>
    <p className={`mt-1 text-sm ${muted}`}>Practice pass threshold {PASS}%{latest != null && !passed && ` · ${gap < 0.01 ? "<0.01" : Number(gap.toFixed(2))} points to pass`}</p>
    <p className={`mt-3 text-xs ${muted}`}>Based on your latest practice result. Official certification is assessed separately.</p>
  </section>;
}

function Recommendations({ summary }) {
  const { count, latest, highest, change, mixedVersions } = summary;
  const title = count === 1 ? "You’ve set a starting score"
    : change > 0 && latest === highest ? "Your latest score matches your personal best"
      : change > 0 ? "You’re ahead of your first score"
        : change < 0 ? "Your latest score dipped"
          : change === 0 ? "Your first and latest scores are level" : "Build a comparable practice history";
  const guidance = count === 1 ? "Review the questions you missed, then take this exam again when you’re ready to compare."
    : change == null ? (mixedVersions
      ? "Your attempts span different or unknown exam versions. Review each score on its own and practice with the current version."
      : "The saved dates don’t establish a reliable order. Review your scores individually and try another practice exam.")
      : change < 0 ? "Review questions you previously answered incorrectly. Revisit the explanations before your next attempt."
        : "Review any missed questions, then try again to see whether you can maintain or improve this score.";
  return <section className={`${surface} flex flex-wrap items-center gap-4 bg-violet-50/70 p-5 [.dark_&]:bg-indigo-950/50`}>
    <span className="rounded-xl bg-violet-200 p-3 text-violet-900 [.dark_&]:bg-violet-900 [.dark_&]:text-violet-100"><Lightbulb size={21} aria-hidden="true" /></span>
    <div className="min-w-0 flex-1 basis-48"><h2 className="text-lg font-bold">{title}</h2><p className={`mt-1 text-sm ${muted}`}>{guidance}</p></div>
    <Link className={control} to="/dashboard/quiz">Practice again <ArrowRight size={16} aria-hidden="true" /></Link>
  </section>;
}

function PerformanceChart({ data }) {
  const [range, setRange] = useState("5");
  const [zoom, setZoom] = useState(false);
  const [extra, setExtra] = useState(null);
  const count = data.summary.count;
  const canShowAll = count <= MAX_CHART_ATTEMPTS;
  useEffect(() => {
    if (range !== "all" || !canShowAll || !data.hasMore) return;
    const controller = new AbortController();
    const pages = Math.ceil(count / PAGE_SIZE);
    Promise.all(Array.from({ length: pages - 1 }, (_, index) => {
      const query = new URLSearchParams({ exam: data.exam, page: String(index + 2) });
      return cookieAuthApi.get(`/api/me/learning-insights?${query}`, { signal: controller.signal });
    })).then(
      replies => {
        if (!controller.signal.aborted) setExtra({ data, rows: replies.flatMap(reply => reply.data.history) });
      },
      () => {
        if (!controller.signal.aborted) setExtra({ data, error: true });
      },
    );
    return () => controller.abort();
  }, [range, count, canShowAll, data]);

  const full = range === "all" && data.hasMore;
  const loaded = extra?.data === data ? extra : null;
  const rows = full ? [...data.history, ...(loaded?.rows ?? [])] : data.history.slice(0, range === "all" ? count : Number(range));
  const chart = rows.map((item, index) => ({ ...item, attempt: count - index }))
    .filter(item => item.date).reverse();
  const lower = Math.min(PASS, ...chart.map(row => row.percentage));
  const upper = Math.max(PASS, ...chart.map(row => row.percentage));
  const domain = zoom ? [Math.max(0, Math.floor((lower - 5) / 10) * 10), Math.min(100, Math.ceil((upper + 5) / 10) * 10)] : [0, 100];

  return <section className={`${surface} p-4 sm:p-5`}>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-lg font-bold">Score progression</h2><p className={`text-sm ${muted}`}>Dated attempts, oldest to newest</p></div>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Chart attempt range" className={control} value={range} onChange={event => setRange(event.target.value)}>
          <option value="5">Last 5</option><option value="10">Last 10</option>
          {canShowAll && <option value="all">All attempts</option>}
        </select>
        <button type="button" className={`${control} aria-pressed:border-violet-600`} aria-pressed={zoom} onClick={() => setZoom(value => !value)}>Zoom scores</button>
      </div>
    </div>
    {full && !loaded && <p role="status" className={muted}>Loading older attempts…</p>}
    {full && loaded?.error && <p role="alert" className={muted}>Older attempts couldn’t be loaded. Showing the latest page. <button type="button" className="underline" onClick={() => { setExtra(null); setRange("10"); }}>Back to last 10</button></p>}
    {chart.length > 0 ? <div className="h-64 w-full text-slate-600 [.dark_&]:text-slate-300 sm:h-72">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart data={chart} accessibilityLayer margin={{ top: 12, right: 15, left: 0, bottom: 0 }}>
          <defs><linearGradient id="learning-score-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.55} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.06} />
          </linearGradient></defs>
          <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} />
          <XAxis dataKey="attempt" tickFormatter={attempt => {
            const row = chart.find(item => item.attempt === attempt);
            return row ? new Date(row.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";
          }}
            tick={{ fill: "currentColor", fontSize: 11 }} tickLine={false} minTickGap={24} padding={{ left: 8, right: 8 }} />
          <YAxis domain={domain} allowDataOverflow tickFormatter={value => `${value}%`} tick={{ fill: "currentColor", fontSize: 11 }} tickLine={false} width={42} />
          <Tooltip labelFormatter={attempt => {
            const row = chart.find(item => item.attempt === attempt);
            return row ? `Attempt ${attempt} · ${dateLabel(row.date)}` : "";
          }} formatter={value => [percent(value), "Practice score"]} contentStyle={{ borderRadius: 12, color: "#1e293b" }} />
          <ReferenceLine y={PASS} stroke="currentColor" strokeDasharray="5 5" />
          <Area type="monotone" dataKey="percentage" name="Practice score" stroke="#8b5cf6" strokeWidth={3}
            fill="url(#learning-score-fill)" dot={{ r: chart.length > 25 ? 2 : 4, fill: "#7c3aed", stroke: "#fff", strokeWidth: 1 }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div> : <p className={`py-8 text-sm ${muted}`}>No dated attempts in this range. Saved scores are listed in Attempt history.</p>}
    <p className={`mt-2 flex items-center gap-2 text-xs ${muted}`}><span aria-hidden="true" className="w-5 border-t border-dashed border-current" /> Practice pass threshold {PASS}%</p>
  </section>;
}

function AttemptHistory({ data, page, setPage, pageState, retry }) {
  const report = page === 1 ? data : pageState?.data;
  const rows = report?.history ?? [];
  return <section className={`${surface} p-4 sm:p-5`} aria-labelledby="attempt-history-title">
    <h2 id="attempt-history-title" className="text-lg font-bold">Attempt history</h2>
    <p className={`mb-4 text-sm ${muted}`}>Newest first. Changes are shown where adjacent attempts on this page can be compared.</p>
    {!report && !pageState?.message && <p role="status">Loading attempt history…</p>}
    {pageState?.message && <p role="alert">{pageState.message} <button type="button" className={control} onClick={retry}>Retry</button></p>}
    {report && <>
      <div role="table" aria-label="Examination attempts">
      <div role="row" className={`sr-only grid-cols-[.7fr_1.3fr_.75fr_.9fr_1.1fr] gap-3 border-b border-slate-200 px-3 pb-2 text-xs font-bold [.dark_&]:border-slate-700 sm:not-sr-only sm:grid ${muted}`}>
        {["Attempt", "Date", "Score", "Change", "Status"].map(label => <span key={label} role="columnheader">{label}</span>)}
      </div>
      <div role="rowgroup" className="space-y-2 sm:space-y-0">
        {rows.map((row, index) => {
          const previous = rows[index + 1];
          const comparable = !report.summary.mixedVersions && row.date && previous?.date
            && row.date !== previous.date && rows[index - 1]?.date !== row.date && rows[index + 2]?.date !== previous.date;
          const delta = comparable ? row.percentage - previous.percentage : null;
          const passed = row.percentage >= PASS;
          return <div role="row" key={index} className="grid grid-cols-2 items-center gap-x-3 gap-y-2 rounded-xl border border-slate-200 px-3 py-3 text-sm [.dark_&]:border-slate-700 sm:grid-cols-[.7fr_1.3fr_.75fr_.9fr_1.1fr] sm:rounded-none sm:border-x-0 sm:border-t-0">
            <span role="cell" className="font-semibold"><span className="sm:sr-only">Attempt </span>#{report.summary.count - (page - 1) * PAGE_SIZE - index}</span>
            <span role="cell" className={muted}>{dateLabel(row.date)}</span>
            <span role="cell" className="font-bold tabular-nums"><span className="sm:sr-only">Score </span>{percent(row.percentage)}</span>
            <span role="cell" className={`tabular-nums ${tone(delta)}`}><span className="sm:sr-only">Change </span>{delta == null ? "—" : points(delta)}</span>
            <span role="cell" className={`col-span-2 w-fit rounded-full px-2.5 py-1 text-xs font-semibold sm:col-span-1 ${passed ? "bg-emerald-100 text-emerald-900 [.dark_&]:bg-emerald-950 [.dark_&]:text-emerald-200" : "bg-amber-100 text-amber-900 [.dark_&]:bg-amber-950 [.dark_&]:text-amber-200"}`}>
              {passed ? "Passed" : "Needs practice"}
            </span>
          </div>;
        })}
      </div>
      </div>
      {!rows.length && <p className={muted}>No attempts on this page.</p>}
    </>}
    {(page > 1 || report?.hasMore) && <div className="mt-4 flex flex-wrap items-center gap-2">
      <button type="button" className={control} disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft size={15} aria-hidden="true" /> Newer</button>
      <span className={`px-1 text-sm ${muted}`} aria-live="polite">Page {page}</span>
      <button type="button" className={control} disabled={!report?.hasMore} onClick={() => setPage(page + 1)}>Older <ChevronRight size={15} aria-hidden="true" /></button>
    </div>}
  </section>;
}

export default function StudentInsightsDashboard({ firstName, data, error, refresh, page, setPage, pageState, retryPage, onExamChange }) {
  const { summary } = data ?? {};
  return <section className="mx-auto w-full max-w-[1500px] space-y-4 rounded-3xl bg-[#f7f5ff] p-3 text-slate-900 [.dark_&]:bg-slate-950 [.dark_&]:text-slate-100 sm:p-5 lg:p-6">
    <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-violet-200 bg-gradient-to-br from-white via-violet-50 to-indigo-100 p-5 [.dark_&]:border-indigo-900 [.dark_&]:from-slate-900 [.dark_&]:via-indigo-950 [.dark_&]:to-slate-900 sm:p-6">
      <div className="min-w-0">
        {firstName && <p className="mb-1 break-words text-sm font-semibold text-violet-800 [.dark_&]:text-violet-200">Welcome, {firstName}</p>}
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">My Learning Insights</h1>
        <p className={`mt-2 text-sm sm:text-base ${muted}`}>Track your progress and discover what to improve.</p>
        {data?.sampleData && <p className={`mt-2 text-xs font-semibold ${muted}`}>Local sample data</p>}
      </div>
      <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
        {data && <label className={`grid min-w-0 max-w-full flex-1 gap-1 text-xs font-bold sm:flex-none ${muted}`}>Practice exam
          <select className={`${control} w-full max-w-full text-slate-900 [.dark_&]:text-slate-100`} value={data.exam} onChange={event => onExamChange(event.target.value)}>
            {data.exams.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>}
        <button type="button" className={control} onClick={refresh} disabled={!data && !error}>
          <RefreshCw size={16} aria-hidden="true" /> Refresh
        </button>
      </div>
    </header>
    {!data && !error && <div role="status" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <span className="sr-only">Loading your practice history…</span>
      {[0, 1, 2, 3, 4, 5].map(index => <div key={index} aria-hidden="true" className={`${surface} h-28 bg-violet-100/60 motion-safe:animate-pulse [.dark_&]:bg-slate-800`} />)}
    </div>}
    {error && <div role="alert" className={`${surface} flex flex-wrap items-center gap-3 p-5`}>
      <AlertCircle className="text-amber-700 [.dark_&]:text-amber-300" aria-hidden="true" />
      <p className="flex-1">{error}</p><button type="button" className={control} onClick={refresh}>Try again</button>
    </div>}
    {summary?.count === 0 && <section className={`${surface} px-5 py-12 text-center`}>
      <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-violet-100 text-violet-800 [.dark_&]:bg-violet-950 [.dark_&]:text-violet-200"><BookOpen size={30} aria-hidden="true" /></span>
      <h2 className="text-xl font-bold">Your practice journey starts here</h2>
      <p className={`mx-auto my-3 max-w-md text-sm ${muted}`}>Complete a practice exam to get a starting score. Future attempts will help you see what’s improving and where to spend more time.</p>
      <Link to="/dashboard/quiz" className={primary}>Start your first practice exam <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </section>}
    {summary?.count > 0 && <>
      <Metrics summary={summary} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.36fr)]">
        <PerformanceChart key={data.exam} data={data} />
        <Readiness latest={summary.latest} />
      </div>
      <Recommendations summary={summary} />
      <AttemptHistory data={data} page={page} setPage={setPage} pageState={pageState} retry={retryPage} />
    </>}
  </section>;
}
