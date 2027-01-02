import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import StudentInsightsDashboard from "./StudentInsightsDashboard";
import { useStateContext } from "../context/ContextProvider";
import { cookieAuthApi } from "../lib/cookieAuth";

import { learningInsightsEnabled } from "../lib/learningInsightsFlag";
const percent = (value) => value == null ? "Unavailable" : `${value.toFixed(1)}%`;
const panel = "space-y-4 rounded-xl border border-slate-300 bg-white p-5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white";
const action = "rounded px-2 py-1 font-medium underline focus-visible:outline focus-visible:outline-2";

function useReport(endpoint) {
  const [state, setState] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!endpoint) return;
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [endpoint]);
  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    cookieAuthApi.get(endpoint, { signal: controller.signal }).then(
      ({ data }) => { if (!controller.signal.aborted) setState({ endpoint, revision, data }); },
      (error) => {
        if (controller.signal.aborted) return;
        const status = error.response?.status;
        const message = status === 401 || status === 403 ? "Access is no longer available."
          : !error.response ? "Unable to connect. Check your internet connection."
            : "Learning insights are temporarily unavailable.";
        setState({ endpoint, revision, message });
      },
    );
    return () => controller.abort();
  }, [endpoint, revision]);
  return [state?.endpoint === endpoint && state?.revision === revision ? state : null,
    () => setRevision(value => value + 1)];
}

function Bars({ title, series }) {
  return <ul aria-label={title} className="space-y-1">
    {series.map(({ label, text, value, max }) => <li key={label}>
      <span>{label} · {text}</span>
      <progress aria-hidden="true" className="block w-full accent-teal-700 dark:accent-teal-400" value={value} max={max} />
    </li>)}
  </ul>;
}

function StudentReport({ firstName }) {
  const [exam, setExam] = useState("");
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ page: "1" });
  if (exam) query.set("exam", exam);
  const [state, refreshOverview] = useReport(`/api/me/learning-insights?${query}`);
  const data = state?.data;
  const pageQuery = new URLSearchParams({ page: String(page), exam: data?.exam ?? "" });
  const [pageState, retryPage] = useReport(page > 1 && data ? `/api/me/learning-insights?${pageQuery}` : null);
  return <StudentInsightsDashboard firstName={firstName} data={data} error={state?.message}
    page={page} setPage={setPage} pageState={pageState} retryPage={retryPage}
    refresh={() => { refreshOverview(); retryPage(); }}
    onExamChange={value => { setExam(value); setPage(1); }} />;
}

export default function LearningInsights() {
  const { user, authLoading } = useStateContext();
  if (!learningInsightsEnabled) return <Navigate to="/dashboard/result" replace />;
  if (authLoading) return <p role="status">Checking your session…</p>;
  if (!user?.email) return <Navigate to="/login" replace />;
  const firstName = (user.firstName || user.name || user.displayName || "").trim().split(/\s+/)[0];
  return <StudentReport key={user.id ?? user.email} firstName={firstName} />;
}

export function InstructorInsights({ enabled }) {
  const [state, retry] = useReport(enabled && learningInsightsEnabled ? "/api/admin/learning-insights" : null);
  if (!enabled || !learningInsightsEnabled) return null;
  return <section className={panel}>
    <h2 className="text-xl font-bold">Practice examination aggregates</h2>
    <p>Participation counts submitting accounts. Current assignments are shown separately when reportable.</p>
    {!state && <p role="status">Loading aggregates…</p>}
    {state?.message && <p role="alert">{state.message} <button className={action} onClick={retry}>Retry</button></p>}
    {state?.data?.exams.length === 0 && <p>No reportable exam groups.</p>}
    {state?.data?.exams.map(exam => <article key={exam.exam} className="space-y-2 border-t pt-3">
      <h3 className="font-bold">{exam.exam}</h3>
      <p>{exam.submittingAccounts} submitting accounts · {exam.attempts} valid scores · Average {percent(exam.average)}</p>
      <p>Currently assigned: {exam.currentlyAssignedAccounts ?? "Unavailable or suppressed"}</p>
      <p>Repeat accounts: {exam.repeatedAccounts ?? "Suppressed"}</p>
      <p>Blank-marker submissions for review: {exam.blankReview ?? "Suppressed"}</p>
      <p>Internal practice pass/fail at 50%: {exam.passFail?.join(" / ") ?? "Suppressed"}</p>
      <p>Matched first and latest averages: {exam.firstLatest
        ? `${percent(exam.firstLatest.first)} → ${percent(exam.firstLatest.latest)} (${exam.firstLatest.pairs} accounts)` : "Suppressed"}</p>
      {exam.currentlyAssignedAccounts != null && <Bars title="Participation and current assignments" series={[
        { label: "Historical submitting accounts", text: exam.submittingAccounts, value: exam.submittingAccounts,
          max: Math.max(exam.submittingAccounts, exam.currentlyAssignedAccounts) },
        { label: "Current assigned accounts", text: exam.currentlyAssignedAccounts, value: exam.currentlyAssignedAccounts,
          max: Math.max(exam.submittingAccounts, exam.currentlyAssignedAccounts) },
      ]} />}
      <Bars title="Average practice score" series={[{ label: "Average", value: exam.average, max: 100, text: percent(exam.average) }]} />
      {exam.passFail && <Bars title="Practice pass and fail" series={exam.passFail.map((count, index) =>
        ({ label: index ? "Failed" : "Passed", text: count, value: count, max: exam.attempts }))} />}
      {exam.repeatedAccounts != null && <Bars title="Repeat participation" series={[{
        label: "Repeated", text: `${exam.repeatedAccounts} of ${exam.submittingAccounts} submitting accounts`,
        value: exam.repeatedAccounts, max: exam.submittingAccounts,
      }]} />}
      {exam.firstLatest && <Bars title="Paired first and latest scores" series={[
        { label: "First", value: exam.firstLatest.first, max: 100, text: percent(exam.firstLatest.first) },
        { label: "Latest", value: exam.firstLatest.latest, max: 100, text: percent(exam.firstLatest.latest) },
      ]} />}
      {exam.distribution && <Bars title="Score distribution" series={exam.distribution.map((count, index) =>
        ({ label: ["0–<25%", "25–<50%", "50–<75%", "75–100%"][index], text: count, value: count, max: exam.attempts }))} />}
    </article>)}
    {state?.data?.sampleData && import.meta.env.VITE_LEARNING_ML_LOCAL === "1" && <ExperimentalPanel />}
  </section>;
}

function ExperimentalPanel() {
  const [state, retry] = useReport("/api/admin/learning-insights/experiment");
  const data = state?.data;
  const runs = data?.service?.runs ?? [];
  const last = runs.at(-1);
  const candidate = runs.findLast(run => run.status === "candidate");
  return <section className={panel} id="experimental-ml">
    <h3 className="text-lg font-bold">Experimental practice predictions · Sample data</h3>
    {!state && <p role="status">Loading experiment status…</p>}
    {state?.message && <p role="alert">{state.message}</p>}
    {data && <>
      <p>Eligible examples: {data.checkpoint?.eligibleExamples ?? "Awaiting worker"}</p>
      <p>Last training: {candidate?.time ?? "No completed training"} · Next scheduled run: {last?.nextScheduled ?? "Unavailable"}</p>
      <p>Active version: {data.service?.active?.version ?? "Unavailable"} · Candidate: {candidate?.version ?? "None"}</p>
      {last?.reason && <p>Last run: {last.reason.replaceAll("_", " ")}</p>}
      {(candidate?.exams ?? []).map(exam => <article key={`${exam.exam}:${exam.examVersion}`}>
        <h4>{exam.exam} backtest</h4>
        <p>{exam.evaluated_examples} of {exam.eligible_examples} targets scored · {exam.status}</p>
        <ul>{Object.entries(exam.metrics_percentage_points).map(([model, scores]) =>
          <li key={model}>{model} · Attempt MAE {scores.attempt_mae}, RMSE {scores.attempt_rmse}
            {" · "}Student MAE {scores.student_mae}, RMSE {scores.student_rmse}</li>)}</ul>
      </article>)}
      <h4 id="training-history" className="font-bold">Model training history</h4>
      {runs.length ? <ul className="space-y-1">{[...runs].reverse().map(run =>
        <li key={run.time}>
          <time dateTime={run.time}>{new Date(run.time).toLocaleString()}</time>
          {" · "}{run.status}{run.version ? ` · ${run.version}` : ""}
          {run.reason ? ` · ${run.reason.replaceAll("_", " ")}` : ""}
          {" · "}{run.eligibleExamples} eligible examples
        </li>)}</ul> : <p>No training runs yet.</p>}
      <h4 id="prospective-performance" className="font-bold">Prediction versus actual</h4>
      <p>Forecasts: {data.counts.map(item => `${item._id} ${item.count}`).join(" · ") || "None"}</p>
      {data.prospectiveMetrics.map(row => <div key={row._id}>
        <p>{row.examples} prospective matches · Actual {percent(row.meanActual)} · Predicted {percent(row.meanPrediction)}</p>
        <p>MAE {row.mae.toFixed(1)} pts · RMSE {row.rmse.toFixed(1)} pts · Last Score MAE {row.baselineMae.toFixed(1)} pts,
          RMSE {row.baselineRmse.toFixed(1)} pts</p>
      </div>)}
    </>}
    <button className={action} onClick={retry}>Refresh experiment</button>
  </section>;
}

export function ProductionMLPanel() {
  const [state, retry] = useReport("/api/admin/learning-insights/production-status");
  const data = state?.data;
  const storage = data?.storage;
  const history = storage?.history ?? [];
  const latest = history[0];
  return <section className={panel} id="production-ml">
    <h2 className="text-xl font-bold">Production practice model</h2>
    {!state && <p role="status">Checking model infrastructure…</p>}
    {state?.message && <p role="alert">{state.message}</p>}
    {data && <>
      <dl className="grid gap-3 sm:grid-cols-2">
        {Object.entries({
          "FastAPI connection": data.connection,
          "Private model storage": storage?.storage,
          "Inference": data.inferenceEnabled ? "Enabled" : "Disabled",
          "Training collection": data.collectionRequested ? "Requested · approval workflow required" : "Disabled",
          "Approved version": storage?.activeVersion,
          "Loaded version": data.model?.version,
          "Model readiness": data.model?.status,
          "Last successful retrieval": data.lastRetrievedAt,
          "Previous version": storage?.previousVersion,
          "Last activation or rollback action": storage?.action,
          "Activation or rollback recorded": storage?.changedAt,
          "Last training run": latest?.trainedAt,
          "Next scheduled run": latest?.nextScheduled,
        }).map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="font-bold break-all">{value ?? "Unavailable"}</dd></div>)}
      </dl>
      <h3 className="font-bold">Version history</h3>
      {storage?.versions?.length ? <ul>{storage.versions.map(version => <li key={version} className="break-all">
        {version}{storage.revoked?.includes(version) ? " · Revoked" : version === storage.activeVersion ? " · Approved" : ""}
      </li>)}</ul> : <p>No published versions reported.</p>}
      <h3 className="font-bold">Candidate evaluation history</h3>
      {history.length ? history.map(run => <article key={run.version} className="space-y-2 border-t pt-3">
        <h4 className="break-all">{run.version} · {run.trainedAt}</h4>
        <p>{run.eligibleExamples} eligible examples · {run.eligibleLearners} learners</p>
        {run.exams?.map(exam => <div key={exam.exam + exam.examVersion}>
          <p>{exam.exam} · {exam.evaluated_examples} of {exam.eligible_examples} scored</p>
          <ul>{Object.entries(exam.metrics_percentage_points ?? {}).map(([model, metrics]) =>
            <li key={model}>{model} · Attempt MAE {metrics.attempt_mae}, RMSE {metrics.attempt_rmse}
              {" · "}Learner MAE {metrics.student_mae}, RMSE {metrics.student_rmse}</li>)}</ul>
        </div>)}
      </article>) : <p>No candidate evaluation reports available.</p>}
      <h3 className="font-bold">Prospective predictions</h3>
      <p>Pending, matched and prediction-versus-actual statistics are unavailable until approved production collection is connected.</p>
    </>}
    <button type="button" className={action} onClick={retry}>Refresh production status</button>
  </section>;
}
