import { Link, Navigate, useParams } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Card, PageHeader } from '../components/ui';
import { SUPPORT_EMAIL } from '../components/Footer';

/** About, help, job-source, contact and legal pages linked from the footer. */

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2">
    <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
    <div className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{children}</div>
  </section>
);

const contactLine = SUPPORT_EMAIL ? (
  <>
    Write to <a className="font-medium text-navy-700 underline dark:text-navy-300" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
  </>
) : (
  <>Contact the person who runs this CareerPilot installation (no support address has been configured).</>
);

const PAGES: Record<string, { title: string; subtitle: string; body: ReactNode }> = {
  about: {
    title: 'About CareerPilot AI',
    subtitle: 'A personal career assistant for IT job seekers in India.',
    body: (
      <>
        <Section title="What it does">
          <p>CareerPilot collects live IT job openings from official company career pages and job APIs, scores each one against your profile with a transparent formula, sends you daily alerts, and helps you prepare – interview notes, a hands-on SQL tutorial, POS device testing, payments and mock interviews – and track every application.</p>
        </Section>
        <Section title="How it is different">
          <ul className="list-disc space-y-1 pl-5">
            <li>Only real listings from permitted sources – no scraping, no demo or fake jobs.</li>
            <li>Match scores explain themselves: the skills you have, the skills you are missing, and why.</li>
            <li>Preparation is built around what Indian product and fintech companies actually ask.</li>
          </ul>
        </Section>
      </>
    ),
  },
  help: {
    title: 'Help & FAQ',
    subtitle: 'Answers to common questions.',
    body: (
      <>
        <Section title="Why don't I see any jobs?">
          <p>Open <Link className="underline" to="/jobs">Find Jobs</Link> and click <strong>Fetch latest jobs</strong>. Jobs are also collected automatically every morning. Check <Link className="underline" to="/settings">Settings → Job sources</Link> to see what each source returned.</p>
        </Section>
        <Section title="How is the match score calculated?">
          <p>Skills 40%, experience 25%, industry 20% and location 15%, using the skills and preferences in <Link className="underline" to="/profile">My Profile</Link>. Each job lists the skills you match and the ones you are missing.</p>
        </Section>
        <Section title="Why am I only alerted about some roles?">
          <p>Alerts follow the roles and locations chosen in your profile and alert settings. Find Jobs shows every IT role; add more roles in your profile to be alerted about them too.</p>
        </Section>
        <Section title="Does the SQL Playground send my queries anywhere?">
          <p>No. It runs a real PostgreSQL inside your browser. Use <strong>Reset data</strong> to restore the sample database.</p>
        </Section>
        <Section title="How do I delete my account?">
          <p>Go to <Link className="underline" to="/settings">Settings</Link> and use <strong>Delete account</strong>. Your profile, resumes, applications and alerts are removed.</p>
        </Section>
      </>
    ),
  },
  'job-sources': {
    title: 'How we find jobs',
    subtitle: 'Official, public and permitted sources only.',
    body: (
      <>
        <Section title="Sources">
          <p>Jobs come from the public job-board APIs of companies' own career pages (Greenhouse, Lever, Ashby, SmartRecruiters, Workday), Amazon Jobs, and job-search APIs such as Adzuna, Jooble and JSearch when they are configured, plus free remote-job APIs. Every listing links to the original posting – you always apply on the employer's or publisher's site.</p>
        </Section>
        <Section title="What we never do">
          <ul className="list-disc space-y-1 pl-5">
            <li>Scrape LinkedIn, Naukri, Indeed or any site that forbids automated access.</li>
            <li>Log in to any site on your behalf or store third-party passwords.</li>
            <li>Show demo or invented job listings.</li>
          </ul>
          <p>For boards without a permitted API (LinkedIn, Naukri, Indeed, Wellfound, Foundit) CareerPilot only builds links to their own search pages, which open in your browser.</p>
        </Section>
        <Section title="Freshness and duplicates">
          <p>Collection runs daily and on demand. The same job found through two sources is shown once (matched by its link, or by company + title + location). Listings that disappear from their source for 21 days are treated as closed.</p>
        </Section>
      </>
    ),
  },
  contact: {
    title: 'Contact',
    subtitle: 'Questions, feedback or a problem with a listing.',
    body: (
      <>
        <Section title="Get in touch">
          <p>{contactLine}</p>
          <p>To report a listing that looks wrong or closed, include the job title, company and the link shown on the job card.</p>
        </Section>
      </>
    ),
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'What CareerPilot stores and why. Plain-language summary.',
    body: (
      <>
        <Section title="Data you give us">
          <p>Your account e-mail and a securely hashed password; your profile (name, experience, skills, preferences); resumes you upload and their analysis; applications, interview notes and mock-interview answers; alert and notification settings.</p>
        </Section>
        <Section title="How it is used">
          <p>Only to provide the service to you: matching jobs, sending the alerts you switch on, grading practice answers and tracking your applications. It is not sold or shared with employers.</p>
        </Section>
        <Section title="Services that process data">
          <p>If AI features are configured, the relevant text (for example a mock-interview answer or resume content) is sent to the AI provider to generate feedback. E-mail and Telegram alerts go through the providers you configure. Job sources receive only search keywords and locations – never your personal data.</p>
        </Section>
        <Section title="Your choices">
          <p>Edit or delete your profile and resumes at any time, switch off alerts, and delete your account from Settings, which removes your data.</p>
        </Section>
        <Section title="Contact">
          <p>{contactLine}</p>
        </Section>
      </>
    ),
  },
  terms: {
    title: 'Terms of Use',
    subtitle: 'The basics of using CareerPilot. Plain-language summary.',
    body: (
      <>
        <Section title="The service">
          <p>CareerPilot helps you find and prepare for jobs. It does not employ you, act as a recruiter, or guarantee interviews or offers.</p>
        </Section>
        <Section title="Job listings">
          <p>Listings belong to the companies and publishers that posted them. Apply on their sites and follow their terms. CareerPilot may not have the newest changes to a listing; always check the original posting.</p>
        </Section>
        <Section title="Your account">
          <p>Keep your password safe and use the service lawfully. Do not upload content you do not have the right to share.</p>
        </Section>
        <Section title="Learning content">
          <p>Study notes, tutorials and practice questions are for preparation only and may simplify real-world rules (for example payment-network limits). Verify current rules with official sources.</p>
        </Section>
      </>
    ),
  },
  disclaimer: {
    title: 'Disclaimer',
    subtitle: 'Please read before relying on scores or listings.',
    body: (
      <>
        <Section title="Match scores and AI feedback">
          <p>Match scores, resume analysis and mock-interview grades are automated estimates to guide your preparation. They are not a hiring decision and can be wrong.</p>
        </Section>
        <Section title="Third-party content">
          <p>Company names, logos and job details belong to their owners. Company interview patterns are typical industry patterns unless stated otherwise, not confirmed by those companies.</p>
        </Section>
      </>
    ),
  },
};

export default function InfoPage() {
  const { slug = '' } = useParams();
  const page = PAGES[slug];
  if (!page) return <Navigate to="/info/about" replace />;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={page.title} subtitle={page.subtitle} />
      <Card className="space-y-6 p-6" data-testid="info-page">{page.body}</Card>
    </div>
  );
}
