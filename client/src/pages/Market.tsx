import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, ExternalLink, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../lib/context';
import { Card, EmptyState, ErrorBox, Select, Spinner } from '../components/ui';
import { IT_ROLES, QA_ROLES } from '../lib/types';

const ROLES = ['All IT', 'QA & Testing', ...QA_ROLES, ...IT_ROLES] as const;
const LOCATIONS = ['Bengaluru', 'Hyderabad', 'Remote', 'All locations'] as const;
const BANDS = [
  { id: 'fresher', label: 'Freshers', short: 'freshers' },
  { id: '1-3', label: '1–3 years', short: '1–3 years experience' },
  { id: '3-5', label: '3–5 years', short: '3–5 years experience' },
  { id: '5-10', label: '5–10 years', short: '5–10 years experience' },
  { id: '10+', label: '10+ years', short: '10+ years experience' },
] as const;

interface Market {
  role: string;
  location: string;
  band: string;
  windowDays: number;
  updatedAt: string | null;
  totals: { openJobs: number; companies: number; shareOfStated: number; remotePct: number; hybridPct: number; allJobs: number; statingExperience: number };
  skills: { skill: string; levelPct: number; allPct: number }[];
  byExperience: { id: string; label: string; count: number }[];
  titles: { name: string; count: number }[];
  companies: { name: string; count: number }[];
  newest: { id: string; title: string; company: string; location: string; posted_at: string; apply_url: string | null }[];
}

const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : null);
const ago = (d: string) => {
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
};

function Stat({ value, label, testId }: { value: string; label: string; testId: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900" data-testid={testId}>
      <p className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{value}</p>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

function Bar({ pct, tone = 'navy' }: { pct: number; tone?: 'navy' | 'amber' }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div className={tone === 'amber' ? 'h-full rounded-full bg-amber-400' : 'h-full rounded-full bg-blue-500'} style={{ width: `${Math.max(pct, pct > 0 ? 2 : 0)}%` }} />
    </div>
  );
}

export default function MarketPage() {
  const [params, setParams] = useSearchParams();
  const role = (ROLES as readonly string[]).includes(params.get('role') ?? '') ? params.get('role')! : 'QA & Testing';
  const location = (LOCATIONS as readonly string[]).includes(params.get('location') ?? '') ? params.get('location')! : 'Bengaluru';
  const band = BANDS.find((b) => b.id === params.get('band'))?.id ?? '3-5';
  const set = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); n.set(k, v); return n; }, { replace: true });

  const { data, error, loading, reload } = useApi(() => api.get<Market>('/jobs/market', { role, location, band }), [role, location, band]);

  const bandInfo = BANDS.find((b) => b.id === band)!;
  const roleText = role === 'All IT' ? 'IT' : role;
  const placeText = location === 'All locations' ? 'India' : location === 'Remote' ? 'remote roles' : location;
  const maxBand = Math.max(1, ...(data?.byExperience.map((b) => b.count) ?? [1]));
  const t = data?.totals;

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Select aria-label="Role" value={role} onChange={(e) => set('role', e.target.value)} className="!w-auto" data-testid="market-role">
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </Select>
        <Select aria-label="Location" value={location} onChange={(e) => set('location', e.target.value)} className="!w-auto" data-testid="market-location">
          {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
        </Select>
        <Select aria-label="Experience" value={band} onChange={(e) => set('band', e.target.value)} className="!w-auto" data-testid="market-band">
          {BANDS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </Select>
      </div>

      {/* Headline */}
      <header>
        <p className="flex items-center gap-3 text-xs font-bold tracking-[0.18em] text-amber-600 uppercase dark:text-amber-300">
          <span className="h-px w-8 bg-current" aria-hidden />
          India job market{data?.updatedAt ? ` · updated ${fmtDate(data.updatedAt)}` : ''}
        </p>
        <h1 className="mt-3 max-w-4xl text-3xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white" data-testid="market-title">
          {roleText} jobs for {bandInfo.short} {location === 'Remote' ? '– remote' : `in ${placeText}`}
        </h1>
        {t && (
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-300" data-testid="market-summary">
            {t.openJobs === 0
              ? `No open ${roleText} jobs for ${bandInfo.short} have been collected for ${placeText} in the last ${data!.windowDays} days.`
              : `${t.openJobs} open ${roleText} job${t.openJobs === 1 ? '' : 's'} for ${bandInfo.short} at ${t.companies} compan${t.companies === 1 ? 'y' : 'ies'}, read from their own career pages and job APIs and posted in the last ${data!.windowDays} days. That is ${t.shareOfStated}% of the ${roleText} jobs ${location === 'All locations' ? 'in India' : location === 'Remote' ? 'open remotely' : `in ${location}`} that state the experience they want. Below: the skills asked at this level and how they differ from other levels, the job titles used, who is hiring and the newest openings.`}
          </p>
        )}
      </header>

      {loading && !data ? <Spinner label="Reading the job market…" /> : error ? <ErrorBox message={error} onRetry={reload} /> : data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat testId="stat-open" value={String(t!.openJobs)} label="open jobs" />
            <Stat testId="stat-companies" value={String(t!.companies)} label="companies hiring" />
            <Stat testId="stat-share" value={`${t!.shareOfStated}%`} label={`of ${roleText} jobs here at this level`} />
            <Stat testId="stat-remote" value={`${t!.remotePct}%`} label={`remote · ${t!.hybridPct}% hybrid`} />
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-amber-300/40 bg-gradient-to-r from-amber-50 to-white p-5 sm:flex-row sm:items-center dark:from-amber-950/30 dark:to-slate-900">
            <div className="flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white">Which of these jobs fit your resume?</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">AI Job Matching scores every open job against your profile out of 100, with the skills you match and the ones you are missing.</p>
            </div>
            <Link to="/matching" className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.35)] hover:bg-amber-300" data-testid="match-resume">
              Match my resume <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {t!.allJobs === 0 ? (
            <Card>
              <EmptyState
                icon={<RefreshCw className="h-6 w-6" />}
                title="No jobs collected for this search yet"
                text="Fetch the latest jobs, or widen the role or location."
                action={<Link to="/jobs" className="text-sm font-semibold text-navy-700 underline dark:text-navy-300">Go to Find Jobs</Link>}
              />
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="p-5">
                <h2 className="text-lg font-bold">Skills asked at this level</h2>
                <p className="text-xs text-slate-500">Share of jobs at {bandInfo.label.toLowerCase()} asking for each skill, vs all experience levels.</p>
                {data.skills.length === 0 ? <p className="mt-4 text-sm text-slate-500">No skills found in these listings.</p> : (
                  <ul className="mt-4 space-y-2.5" data-testid="market-skills">
                    {data.skills.map((s) => (
                      <li key={s.skill} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_2.5rem_4rem] items-center gap-3 text-sm">
                        <span className="truncate">{s.skill}</span>
                        <Bar pct={s.levelPct} />
                        <span className="text-right font-mono text-xs text-slate-500">{s.levelPct}%</span>
                        <span className={`font-mono text-xs ${s.levelPct - s.allPct >= 5 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`} title="Share across all experience levels">all {s.allPct}%</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="text-lg font-bold">{roleText} jobs by experience {location === 'All locations' ? 'in India' : location === 'Remote' ? '(remote)' : `in ${location}`}</h2>
                <p className="text-xs text-slate-500">{t!.statingExperience} of {t!.allJobs} jobs state the experience they want. Click a level to switch.</p>
                <ul className="mt-4 space-y-2.5" data-testid="market-experience">
                  {data.byExperience.map((b) => (
                    <li key={b.id}>
                      <button type="button" onClick={() => set('band', b.id)} className="grid w-full grid-cols-[6rem_1fr_2.5rem] items-center gap-3 text-left text-sm">
                        <span className={b.id === band ? 'font-bold text-amber-600 dark:text-amber-300' : 'underline-offset-2 hover:underline'}>{b.label}</span>
                        <Bar pct={(b.count / maxBand) * 100} tone={b.id === band ? 'amber' : 'navy'} />
                        <span className="text-right font-mono text-xs text-slate-500">{b.count}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h2 className="text-lg font-bold">Job titles used</h2>
                {data.titles.length === 0 ? <p className="mt-4 text-sm text-slate-500">No jobs at this level.</p> : (
                  <ul className="mt-4 space-y-2 text-sm">
                    {data.titles.map((x) => (
                      <li key={x.name} className="flex justify-between gap-3"><span className="truncate">{x.name}</span><span className="font-mono text-xs text-slate-500">{x.count}</span></li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="text-lg font-bold">Who is hiring</h2>
                {data.companies.length === 0 ? <p className="mt-4 text-sm text-slate-500">No jobs at this level.</p> : (
                  <ul className="mt-4 space-y-2 text-sm" data-testid="market-companies">
                    {data.companies.map((x) => (
                      <li key={x.name} className="flex justify-between gap-3">
                        <span className="inline-flex min-w-0 items-center gap-2"><Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" /><span className="truncate">{x.name}</span></span>
                        <span className="font-mono text-xs text-slate-500">{x.count} job{x.count === 1 ? '' : 's'}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-5 lg:col-span-2">
                <h2 className="text-lg font-bold">Newest openings</h2>
                {data.newest.length === 0 ? <p className="mt-4 text-sm text-slate-500">No openings at this level right now – try another experience level above.</p> : (
                  <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800" data-testid="market-newest">
                    {data.newest.map((j) => (
                      <li key={j.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900 dark:text-white">{j.title}</p>
                          <p className="text-xs text-slate-500">{j.company} · {j.location} · posted {ago(j.posted_at)}</p>
                        </div>
                        {j.apply_url && (
                          <a href={j.apply_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:border-navy-400 dark:border-slate-700">
                            View job <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
