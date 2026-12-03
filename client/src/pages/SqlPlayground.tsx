import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Database, Play, RotateCcw, Table2 } from 'lucide-react';
import type { PGlite, Results } from '@electric-sql/pglite';
import { Badge, Button, Card, PageHeader } from '../components/ui';
import { SatelliteMark } from '../components/SatelliteLoader';

/**
 * In-browser SQL playground: a real PostgreSQL (PGlite, WebAssembly) loaded on demand,
 * seeded with the sample payments database used by the SQL tutorial. Nothing is sent to the server.
 */

let dbPromise: Promise<PGlite> | null = null;
async function seed(db: PGlite) {
  const { default: sql } = await import('../data/payments-sample.sql?raw');
  await db.exec(sql);
}
function getDb() {
  dbPromise ??= (async () => {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite();
    await seed(db);
    return db;
  })().catch((e) => {
    dbPromise = null;
    throw e;
  });
  return dbPromise;
}

interface Column { table_name: string; column_name: string; data_type: string }
interface RunResult { statement: number; fields: string[]; rows: Record<string, unknown>[]; affected?: number }

const STARTER = `-- Welcome! Press Ctrl+Enter (Cmd+Enter on Mac) to run.
-- Tables: merchants, terminals, transactions, authorizations, clearing, settlements, refunds

SELECT m.name, COUNT(*) AS txns, ROUND(SUM(t.amount), 2) AS total
FROM transactions t
JOIN merchants m ON m.merchant_id = t.merchant_id
WHERE t.status = 'SUCCESS'
GROUP BY m.name
ORDER BY total DESC;`;

const MAX_ROWS = 500;

const show = (v: unknown) => {
  if (v === null || v === undefined) return <span className="text-slate-400 italic">NULL</span>;
  if (v instanceof Date) return v.toISOString().replace('T', ' ').replace(/\.000Z$/, '').replace(/ 00:00:00$/, '');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

export default function SqlPlayground() {
  const loc = useLocation() as { state?: { query?: string; lesson?: string } };
  const [query, setQuery] = useState(loc.state?.query ?? STARTER);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [bootError, setBootError] = useState<string | null>(null);
  const [schema, setSchema] = useState<Record<string, Column[]>>({});
  const [results, setResults] = useState<RunResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [ms, setMs] = useState<number | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);

  const loadSchema = useCallback(async (db: PGlite) => {
    const r = await db.query<Column>(
      `SELECT table_name, column_name, data_type FROM information_schema.columns
       WHERE table_schema = 'public' ORDER BY table_name, ordinal_position`,
    );
    const by: Record<string, Column[]> = {};
    for (const c of r.rows) (by[c.table_name] ??= []).push(c);
    setSchema(by);
  }, []);

  useEffect(() => {
    let alive = true;
    getDb()
      .then(async (db) => {
        await loadSchema(db);
        if (alive) setStatus('ready');
      })
      .catch((e) => {
        if (!alive) return;
        setBootError((e as Error).message);
        setStatus('error');
      });
    return () => {
      alive = false;
    };
  }, [loadSchema]);

  const run = useCallback(async () => {
    if (status !== 'ready' || running) return;
    setRunning(true);
    setError(null);
    const t0 = performance.now();
    try {
      const db = await getDb();
      const out: Results[] = await db.exec(query);
      setResults(
        out.map((r, i) => ({
          statement: i + 1,
          fields: r.fields.map((f) => f.name),
          rows: (r.rows as Record<string, unknown>[]).slice(0, MAX_ROWS),
          affected: r.affectedRows,
        })),
      );
      await loadSchema(db); // tables may have been created or dropped
    } catch (e) {
      setResults(null);
      setError((e as Error).message);
    } finally {
      setMs(Math.round(performance.now() - t0));
      setRunning(false);
    }
  }, [query, status, running, loadSchema]);

  const reset = async () => {
    setRunning(true);
    try {
      const db = await getDb();
      await db.exec('ROLLBACK').catch(() => undefined); // close any transaction left open
      await seed(db);
      await loadSchema(db);
      setResults(null);
      setError(null);
    } finally {
      setRunning(false);
    }
  };

  const insertTable = (t: string) => {
    const el = editor.current;
    if (!el) return;
    const at = el.selectionStart ?? query.length;
    setQuery(query.slice(0, at) + t + query.slice(el.selectionEnd ?? at));
    requestAnimationFrame(() => el.focus());
  };

  // Show the last statement that returned columns; earlier statements are summarised.
  const shown = results ? [...results].reverse().find((r) => r.fields.length) ?? results[results.length - 1] : null;

  return (
    <div>
      <PageHeader
        title="SQL Playground"
        subtitle="A real PostgreSQL running in your browser on the tutorial's sample payments database. Experiment freely – nothing leaves your device, and Reset restores the data."
        actions={
          <Link to="/prep" state={{ category: 'SQL' }} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
            <ArrowLeft className="h-4 w-4" /> SQL tutorial
          </Link>
        }
      />

      {status === 'loading' && (
        <Card className="flex flex-col items-center gap-3 p-10 text-center" role="status">
          <SatelliteMark size={88} />
          <p className="text-sm font-medium">Starting PostgreSQL in your browser…</p>
          <p className="text-xs text-slate-500">About 5 MB the first time; it is cached afterwards.</p>
        </Card>
      )}
      {status === 'error' && (
        <Card className="p-6 text-sm text-red-700 dark:text-red-300">
          Could not start the in-browser database: {bootError}. Try a recent Chrome, Edge, Firefox or Safari.
        </Card>
      )}

      {status === 'ready' && (
        <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <Card className="order-2 h-fit p-4 lg:order-1">
            <p className="flex items-center gap-2 text-sm font-semibold"><Database className="h-4 w-4 text-navy-600" /> Tables</p>
            <p className="mt-0.5 text-xs text-slate-500">Click a name to insert it.</p>
            <div className="mt-3 space-y-2">
              {Object.entries(schema).map(([table, cols]) => (
                <details key={table} className="group rounded-lg border border-slate-200 dark:border-slate-800" data-testid="schema-table">
                  <summary className="flex cursor-pointer items-center gap-2 px-2.5 py-1.5 text-sm font-medium">
                    <Table2 className="h-3.5 w-3.5 text-slate-400" />
                    <button type="button" className="hover:text-navy-700 hover:underline" onClick={(e) => { e.preventDefault(); insertTable(table); }}>{table}</button>
                  </summary>
                  <ul className="border-t border-slate-100 px-2.5 py-1.5 text-xs dark:border-slate-800">
                    {cols.map((c) => (
                      <li key={c.column_name} className="flex justify-between gap-2 py-0.5">
                        <button type="button" className="truncate text-left font-mono hover:text-navy-700 hover:underline" onClick={() => insertTable(c.column_name)}>{c.column_name}</button>
                        <span className="shrink-0 text-slate-400">{c.data_type.replace('character varying', 'varchar').replace('timestamp without time zone', 'timestamp')}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </Card>

          <div className="order-1 min-w-0 space-y-4 lg:order-2">
            <Card className="p-4">
              {loc.state?.lesson && <p className="mb-2 text-xs text-slate-500">Example from <span className="font-medium">{loc.state.lesson}</span></p>}
              <label htmlFor="sql-editor" className="sr-only">SQL query</label>
              <textarea
                id="sql-editor"
                ref={editor}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    void run();
                  }
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const s = el.selectionStart;
                    setQuery(query.slice(0, s) + '  ' + query.slice(el.selectionEnd));
                    requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
                  }
                }}
                spellCheck={false}
                rows={12}
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-[13px] leading-relaxed text-slate-100 focus:border-navy-500 focus:ring-2 focus:ring-navy-500/30 focus:outline-none dark:border-slate-700"
                data-testid="sql-editor"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button onClick={() => void run()} loading={running} data-testid="run-sql"><Play className="h-4 w-4" /> Run</Button>
                <Button variant="secondary" onClick={() => void reset()} disabled={running} data-testid="reset-sql"><RotateCcw className="h-4 w-4" /> Reset data</Button>
                <span className="text-xs text-slate-500">Ctrl + Enter to run · PostgreSQL syntax</span>
                {ms !== null && <span className="ml-auto text-xs text-slate-500">{ms} ms</span>}
              </div>
            </Card>

            <Card className="p-4" aria-live="polite">
              {error ? (
                <div className="rounded-lg border border-red-300 bg-red-50 p-3 font-mono text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200" data-testid="sql-error">
                  {error}
                </div>
              ) : !shown ? (
                <p className="text-sm text-slate-500">Results appear here.</p>
              ) : (
                <>
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {results!.length > 1 && <Badge>{results!.length} statements</Badge>}
                    {shown.fields.length ? (
                      <span data-testid="sql-row-count">{shown.rows.length}{shown.rows.length === MAX_ROWS ? '+' : ''} row{shown.rows.length === 1 ? '' : 's'}</span>
                    ) : (
                      <span>Done{shown.affected !== undefined ? ` · ${shown.affected} row(s) affected` : ''}</span>
                    )}
                  </div>
                  {shown.fields.length > 0 && (
                    <div className="max-h-[480px] overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
                      <table className="min-w-full text-left text-xs" data-testid="sql-results">
                        <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800">
                          <tr>{shown.fields.map((f) => <th key={f} className="px-3 py-2 font-semibold whitespace-nowrap">{f}</th>)}</tr>
                        </thead>
                        <tbody>
                          {shown.rows.map((r, i) => (
                            <tr key={i} className="border-t border-slate-100 odd:bg-white even:bg-slate-50/60 dark:border-slate-800 dark:odd:bg-slate-900 dark:even:bg-slate-900/60">
                              {shown.fields.map((f) => <td key={f} className="px-3 py-1.5 font-mono whitespace-nowrap">{show(r[f])}</td>)}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
