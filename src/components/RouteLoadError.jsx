import { useRouteError } from 'react-router-dom';

export default function RouteLoadError() {
  const error = useRouteError();
  const isModuleError = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk .+ failed/i.test(String(error?.message || ''));
  return <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-5 text-slate-900">
    <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wider text-blue-700">T.O Analytics</p>
      <h1 className="mt-4 text-2xl font-semibold">{isModuleError ? 'Refresh to load this classroom' : 'We couldn’t open this page'}</h1>
      <p className="mt-4 text-sm leading-7 text-slate-600">{isModuleError ? 'A page file could not be loaded. The site may have been updated, or your connection may have been interrupted. Refresh to request the current version.' : 'Please refresh the page and try again. If the problem continues, return to your dashboard.'}</p>
      <div className="mt-6 flex flex-wrap gap-3"><button onClick={() => window.location.reload()} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-medium text-white">Refresh page</button><a href="/dashboard" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium">Back to dashboard</a></div>
    </section>
  </main>;
}
