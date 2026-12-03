import { Link } from 'react-router-dom';
import { Heart, Mail, Sparkles } from 'lucide-react';

/**
 * Site footer shown under every signed-in page.
 * Contact e-mail and social links are optional build-time settings (VITE_SUPPORT_EMAIL, VITE_LINKEDIN_URL,
 * VITE_INSTAGRAM_URL, VITE_GITHUB_URL); anything not set is simply not shown.
 */

type FooterLink = { label: string; to: string; state?: Record<string, unknown> };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Products',
    links: [
      { label: 'Find Jobs', to: '/jobs' },
      { label: 'AI Job Matching', to: '/matching' },
      { label: 'Job Market Insights', to: '/market' },
      { label: 'Daily Job Alerts', to: '/alerts' },
      { label: 'AI Mock Interview', to: '/mock-interview' },
      { label: 'Resume Analyzer', to: '/resume' },
      { label: 'Application Tracker', to: '/tracker' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Interview Preparation', to: '/prep' },
      { label: 'SQL Tutorial', to: '/prep', state: { category: 'SQL' } },
      { label: 'SQL Playground', to: '/prep/sql-playground' },
      { label: 'POS Device Testing', to: '/prep', state: { category: 'POS Device Testing' } },
      { label: 'Company Interview Questions', to: '/companies' },
      { label: 'Career Roadmap', to: '/roadmap' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', to: '/info/about' },
      { label: 'Help & FAQ', to: '/info/help' },
      { label: 'How we find jobs', to: '/info/job-sources' },
      { label: 'Contact', to: '/info/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', to: '/info/privacy' },
      { label: 'Terms of Use', to: '/info/terms' },
      { label: 'Disclaimer', to: '/info/disclaimer' },
    ],
  },
];

const env = import.meta.env as Record<string, string | undefined>;
export const SUPPORT_EMAIL = env.VITE_SUPPORT_EMAIL?.trim() || null;

const SOCIALS: { label: string; url: string | undefined; path: string }[] = [
  {
    label: 'LinkedIn',
    url: env.VITE_LINKEDIN_URL,
    path: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.06c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.77 2.55 4.77 5.86v5.59h-4v-4.96c0-1.18-.02-2.7-1.7-2.7-1.7 0-1.96 1.28-1.96 2.6v5.06h-3.74v-11Z',
  },
  {
    label: 'Instagram',
    url: env.VITE_INSTAGRAM_URL,
    path: 'M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM12 3.6c2.7 0 3 0 4.1.06 2.75.13 4.04 1.43 4.17 4.17.05 1.07.06 1.4.06 4.1s0 3.04-.06 4.1c-.13 2.74-1.42 4.04-4.17 4.17-1.07.05-1.4.06-4.1.06s-3.04 0-4.1-.06c-2.76-.13-4.04-1.43-4.17-4.17C3.6 15.04 3.6 14.7 3.6 12s0-3.03.06-4.1C3.79 5.16 5.08 3.86 7.83 3.73 8.9 3.68 9.23 3.67 12 3.67Z',
  },
  {
    label: 'GitHub',
    url: env.VITE_GITHUB_URL,
    path: 'M12 2.5a9.6 9.6 0 0 0-3.04 18.7c.48.09.66-.2.66-.46v-1.7c-2.67.58-3.24-1.13-3.24-1.13-.44-1.11-1.07-1.4-1.07-1.4-.87-.6.07-.59.07-.59.96.07 1.47.99 1.47.99.86 1.47 2.25 1.04 2.8.8.08-.62.33-1.04.6-1.28-2.13-.24-4.38-1.07-4.38-4.75 0-1.05.38-1.9.99-2.58-.1-.24-.43-1.22.09-2.54 0 0 .8-.26 2.64.99a9.1 9.1 0 0 1 4.8 0c1.83-1.25 2.64-.99 2.64-.99.52 1.32.19 2.3.1 2.54.61.68.98 1.53.98 2.58 0 3.69-2.25 4.5-4.4 4.74.35.3.65.88.65 1.78v2.64c0 .26.18.56.67.46A9.6 9.6 0 0 0 12 2.5Z',
  },
];

export default function Footer() {
  const socials = SOCIALS.filter((s) => s.url && /^https:\/\//.test(s.url));
  const year = new Date().getFullYear();
  return (
    <footer className="mt-12 border-t border-white/5 bg-[#0b1028] text-slate-400" data-testid="site-footer">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2.7fr)]">
          {/* Brand */}
          <div className="max-w-sm">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-[#0b1028] shadow-[0_0_20px_rgba(251,191,36,0.35)]">
                <Sparkles className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-lg font-bold text-white">
                CareerPilot <span className="text-amber-300">AI</span>
              </span>
            </Link>
            <p className="mt-5 text-sm leading-relaxed">
              Live IT jobs from official company career pages, a transparent match score, and the preparation to back it up – SQL, POS testing, payments and mock interviews.
            </p>
            <p className="mt-3 text-sm text-slate-300">Find Opportunities. Prepare Smarter. Get Hired.</p>
            {SUPPORT_EMAIL && (
              <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-5 inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white">
                <Mail className="h-4 w-4" aria-hidden /> {SUPPORT_EMAIL}
              </a>
            )}
            {socials.length > 0 && (
              <div className="mt-5 flex gap-3">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition hover:border-amber-300/40 hover:text-amber-200"
                  >
                    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden>
                      <path d={s.path} />
                    </svg>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Link columns */}
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h2 className="text-xs font-bold tracking-[0.14em] text-white uppercase">{col.title}</h2>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link to={l.to} state={l.state} className="text-sm transition hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} CareerPilot AI. Job listings belong to their publishers.</p>
          <Link to="/info/job-sources" className="text-slate-400 hover:text-white">Sources &amp; compliance</Link>
          <p className="inline-flex items-center gap-1">
            Made with <Heart className="h-3.5 w-3.5 fill-amber-300 text-amber-300" aria-label="love" /> in India
          </p>
        </div>
      </div>
    </footer>
  );
}
