/**
 * Job-market insights computed from the jobs CareerPilot has actually collected (no estimates):
 * for a role family, location and experience band – open jobs, companies hiring, share of the
 * role at that level, remote/hybrid share, skills asked (vs all levels), jobs per experience band,
 * common titles, top hiring companies and the newest openings.
 */
import type { Db } from '../db/index.js';
import { IT_CATEGORIES, QA_CATEGORIES } from '../lib/taxonomy.js';

export const EXPERIENCE_BANDS = [
  { id: 'fresher', label: 'Freshers', min: 0, max: 0 },
  { id: '1-3', label: '1–3 years', min: 1, max: 3 },
  { id: '3-5', label: '3–5 years', min: 3, max: 5 },
  { id: '5-10', label: '5–10 years', min: 5, max: 10 },
  { id: '10+', label: '10+ years', min: 10, max: 99 },
] as const;
export type BandId = (typeof EXPERIENCE_BANDS)[number]['id'];

export const MARKET_ROLES = ['All IT', 'QA & Testing', ...QA_CATEGORIES, ...IT_CATEGORIES] as const;
export const MARKET_LOCATIONS = ['All locations', 'Bengaluru', 'Hyderabad', 'Remote'] as const;
export const WINDOW_DAYS = 60;

export interface MarketJob {
  id: string;
  title: string;
  company: string;
  location: string;
  location_tags: string[];
  description: string;
  skills: string[];
  exp_min: number | null;
  exp_max: number | null;
  posted_at: string | Date;
  apply_url: string | null;
}

/** Does a job's stated experience range overlap the band? Jobs that state no experience never match a band. */
export function inBand(j: Pick<MarketJob, 'exp_min' | 'exp_max'>, bandId: BandId): boolean {
  if (j.exp_min == null && j.exp_max == null) return false;
  const b = EXPERIENCE_BANDS.find((x) => x.id === bandId)!;
  const lo = j.exp_min ?? 0;
  const hi = j.exp_max ?? lo + 3; // "4+ years" -> treat as 4–7
  if (b.id === 'fresher') return lo === 0;
  return lo <= b.max && hi >= b.min && !(lo === 0 && hi === 0);
}

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const isHybrid = (j: MarketJob) => /\bhybrid\b/i.test(`${j.location} ${j.description.slice(0, 2000)}`);
const isRemote = (j: MarketJob) => j.location_tags.includes('Remote') && !isHybrid(j);

/** "Senior QA Engineer II (Payments)" -> "QA Engineer" – groups titles that differ only by level or team. */
export function baseTitle(title: string): string {
  return title
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .split(/\s[-–|,:]\s|,/)[0]
    .replace(/\b(senior|sr|junior|jr|lead|staff|principal|associate|trainee|intern|i{1,3}|iv|v|\d+)\b\.?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function topCounts(values: string[], n: number) {
  const m = new Map<string, number>();
  for (const v of values) if (v) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, count]) => ({ name, count }));
}

/** Pure computation over the jobs for one role + location (all levels). */
export function computeMarket(all: MarketJob[], band: BandId) {
  const withExp = all.filter((j) => j.exp_min != null || j.exp_max != null);
  const level = all.filter((j) => inBand(j, band));
  const skillShare = (jobs: MarketJob[]) => {
    const m = new Map<string, number>();
    for (const j of jobs) for (const s of new Set(j.skills)) m.set(s, (m.get(s) ?? 0) + 1);
    return m;
  };
  const levelSkills = skillShare(level);
  const allSkills = skillShare(all);
  const skills = [...levelSkills.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([skill, n]) => ({ skill, levelPct: pct(n, level.length), allPct: pct(allSkills.get(skill) ?? 0, all.length) }));

  const newest = [...level]
    .sort((a, b) => +new Date(b.posted_at) - +new Date(a.posted_at))
    .slice(0, 8)
    .map(({ id, title, company, location, posted_at, apply_url }) => ({ id, title, company, location, posted_at, apply_url }));

  return {
    totals: {
      openJobs: level.length,
      companies: new Set(level.map((j) => j.company.toLowerCase())).size,
      shareOfStated: pct(level.length, withExp.length), // of jobs that state experience
      remotePct: pct(level.filter(isRemote).length, level.length),
      hybridPct: pct(level.filter(isHybrid).length, level.length),
      allJobs: all.length,
      statingExperience: withExp.length,
    },
    skills,
    byExperience: EXPERIENCE_BANDS.map((b) => ({ id: b.id, label: b.label, count: all.filter((j) => inBand(j, b.id)).length })),
    titles: topCounts(level.map((j) => baseTitle(j.title)), 8),
    companies: topCounts(level.map((j) => j.company), 10),
    newest,
  };
}

/** Load active, non-demo jobs posted in the window for a role family and location, then compute. */
export async function getMarket(db: Db, p: { role: string; location: string; band: BandId }) {
  const where = ['is_active', 'NOT is_demo', `posted_at >= now() - interval '${WINDOW_DAYS} days'`];
  const args: unknown[] = [];
  if (p.role === 'QA & Testing') {
    args.push([...QA_CATEGORIES]);
    where.push(`roles && $${args.length}::text[]`);
  } else if (p.role !== 'All IT') {
    args.push([p.role]);
    where.push(`roles && $${args.length}::text[]`);
  }
  if (p.location !== 'All locations') {
    args.push([p.location]);
    where.push(`location_tags && $${args.length}::text[]`);
  }
  const rows = await db.query<MarketJob>(
    `SELECT id, title, company, location, location_tags, description, skills, exp_min, exp_max, posted_at, apply_url
       FROM jobs WHERE ${where.join(' AND ')} ORDER BY posted_at DESC LIMIT 5000`,
    args,
  );
  const [{ updated }] = await db.query<{ updated: string | null }>(`SELECT max(last_run_at) AS updated FROM job_sources WHERE last_status = 'ok'`);
  return { role: p.role, location: p.location, band: p.band, windowDays: WINDOW_DAYS, updatedAt: updated, ...computeMarket(rows, p.band) };
}
