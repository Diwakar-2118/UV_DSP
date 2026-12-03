import { describe, expect, it } from 'vitest';
import { baseTitle, computeMarket, inBand, type MarketJob } from '../src/services/market.js';

let n = 0;
const job = (over: Partial<MarketJob> = {}): MarketJob => ({
  id: `j${++n}`,
  title: 'QA Engineer',
  company: 'Acme',
  location: 'Bengaluru, India',
  location_tags: ['Bengaluru'],
  description: '',
  skills: [],
  exp_min: 3,
  exp_max: 5,
  posted_at: '2026-11-20T00:00:00Z',
  apply_url: 'https://jobs.example/1',
  ...over,
});

describe('experience bands', () => {
  it('matches by overlapping ranges; unstated experience matches no band', () => {
    expect(inBand({ exp_min: 3, exp_max: 5 }, '3-5')).toBe(true);
    expect(inBand({ exp_min: 4, exp_max: 8 }, '3-5')).toBe(true);
    expect(inBand({ exp_min: 4, exp_max: 8 }, '5-10')).toBe(true);
    expect(inBand({ exp_min: 6, exp_max: 9 }, '3-5')).toBe(false);
    expect(inBand({ exp_min: 4, exp_max: null }, '3-5')).toBe(true); // "4+ years"
    expect(inBand({ exp_min: 0, exp_max: 2 }, 'fresher')).toBe(true);
    expect(inBand({ exp_min: 0, exp_max: 0 }, '1-3')).toBe(false);
    expect(inBand({ exp_min: 12, exp_max: null }, '10+')).toBe(true);
    expect(inBand({ exp_min: null, exp_max: null }, '3-5')).toBe(false);
  });
  it('groups titles that differ only by level or team', () => {
    expect(baseTitle('Senior QA Engineer II (Payments)')).toBe('QA Engineer');
    expect(baseTitle('Sr. SDET - Platform')).toBe('SDET');
    expect(baseTitle('Software Development Engineer in Test III')).toBe('Software Development Engineer in Test');
  });
});

describe('computeMarket', () => {
  const jobs = [
    job({ company: 'Acme', skills: ['SQL', 'Selenium'], posted_at: '2026-11-25T00:00:00Z' }),
    job({ company: 'ACME', skills: ['SQL'], location: 'Remote (India)', location_tags: ['Remote'] }),
    job({ company: 'Beta', skills: ['Postman'], description: 'Hybrid – 3 days in office', title: 'Senior QA Engineer' }),
    job({ company: 'Gamma', skills: ['SQL', 'Java'], exp_min: 6, exp_max: 9 }),
    job({ company: 'Delta', skills: ['Java'], exp_min: null, exp_max: null }),
  ];
  const m = computeMarket(jobs, '3-5');

  it('counts open jobs, companies, share of jobs stating experience, remote and hybrid', () => {
    expect(m.totals).toMatchObject({ openJobs: 3, companies: 2, allJobs: 5, statingExperience: 4, shareOfStated: 75, remotePct: 33, hybridPct: 33 });
  });
  it('compares skills at this level with all levels', () => {
    expect(m.skills[0]).toEqual({ skill: 'SQL', levelPct: 67, allPct: 60 });
    expect(m.skills.find((s) => s.skill === 'Java')).toBeUndefined(); // not asked at this level
  });
  it('breaks down jobs by experience band, titles, companies and newest first', () => {
    expect(Object.fromEntries(m.byExperience.map((b) => [b.id, b.count]))).toEqual({ fresher: 0, '1-3': 3, '3-5': 3, '5-10': 4, '10+': 0 });
    expect(m.titles).toEqual([{ name: 'QA Engineer', count: 3 }]);
    expect(m.companies[0]).toEqual({ name: 'Acme', count: 1 });
    expect(m.newest[0].posted_at).toBe('2026-11-25T00:00:00Z');
  });
  it('handles an empty market', () => {
    const e = computeMarket([], '3-5');
    expect(e.totals).toMatchObject({ openJobs: 0, companies: 0, shareOfStated: 0, remotePct: 0 });
    expect(e.skills).toEqual([]);
  });
});
