/** SQL tutorial + POS testing content: examples run on the sample database, questions are well-formed. */
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CATEGORIES, PREP_TOPICS } from '../src/data/prepTopics.js';
import { QUESTION_BANK } from '../src/data/questionBank.js';
import { SQL_TUTORIAL } from '../src/data/sqlTutorial.js';

const SAMPLE_SQL = readFileSync(new URL('../../client/src/data/payments-sample.sql', import.meta.url), 'utf8');

describe('SQL tutorial', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(SAMPLE_SQL);
  });
  afterAll(async () => db.close());

  it('has numbered lessons in order with examples and practice tasks', () => {
    expect(SQL_TUTORIAL.map((l) => l.lesson)).toEqual(SQL_TUTORIAL.map((_, i) => i + 1));
    for (const l of SQL_TUTORIAL) {
      expect(l.example, l.topic).toBeTruthy();
      expect(l.practice?.length, l.topic).toBeGreaterThan(0);
    }
  });

  it('sample database contains the planted data issues the lessons rely on', async () => {
    const one = async (sql: string) => (await db.query<{ n: number }>(sql)).rows[0].n;
    expect(await one(`SELECT count(*)::int n FROM (SELECT rrn FROM transactions WHERE rrn IS NOT NULL GROUP BY rrn HAVING count(*) > 1) d`)).toBe(2);
    expect(await one(`SELECT count(*)::int n FROM authorizations a LEFT JOIN clearing c USING (txn_id) JOIN transactions t USING (txn_id) WHERE c.txn_id IS NULL AND t.status = 'SUCCESS'`)).toBe(3);
    expect(await one(`SELECT count(*)::int n FROM (SELECT s.batch_id FROM settlements s JOIN transactions t ON t.settlement_batch_id = s.batch_id GROUP BY s.batch_id, s.net_amount HAVING s.net_amount <> SUM(t.amount - t.mdr - t.gst)) x`)).toBe(1);
    expect(await one(`SELECT count(*)::int n FROM refunds r JOIN transactions t USING (txn_id) WHERE r.amount > t.amount`)).toBe(1);
  });

  // Each lesson example runs in its own transaction that is rolled back, so lessons cannot affect each other.
  for (const lesson of SQL_TUTORIAL) {
    const expectFailure = lesson.topic === 'Constraints and Keys'; // demonstrates a rejected insert
    it(`lesson ${lesson.lesson} example ${expectFailure ? 'is rejected by a constraint' : 'runs'}: ${lesson.topic}`, async () => {
      const sql = lesson.example!.replace(/^\s*(BEGIN|ROLLBACK);\s*$/gim, ''); // the test manages the transaction
      await db.exec('BEGIN');
      try {
        if (expectFailure) await expect(db.exec(sql)).rejects.toThrow(/check constraint|violates/i);
        else {
          const results = await db.exec(sql);
          expect(results.length).toBeGreaterThan(0);
        }
      } finally {
        await db.exec('ROLLBACK');
      }
    });
  }
});

describe('question bank and topics', () => {
  it('includes the POS Device Testing category with topics and questions', () => {
    expect(CATEGORIES).toContain('POS Device Testing');
    expect(PREP_TOPICS['POS Device Testing'].length).toBeGreaterThanOrEqual(10);
    expect(QUESTION_BANK.filter((q) => q.category === 'POS Device Testing').length).toBeGreaterThanOrEqual(10);
  });

  it('every question has a unique id and belongs to an existing topic', () => {
    const ids = QUESTION_BANK.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of QUESTION_BANK) {
      const topics = PREP_TOPICS[q.category].map((t) => t.topic);
      expect(topics, `${q.id} -> ${q.category} / ${q.topic}`).toContain(q.topic);
      if (q.qtype === 'mcq') {
        expect(q.options?.length, q.id).toBe(4);
        expect(q.correctOption, q.id).toBeGreaterThanOrEqual(0);
      } else if (q.qtype !== 'hr') {
        expect(q.keyPoints.length, q.id).toBeGreaterThan(0);
      }
    }
  });

  it('every SQL tutorial lesson has at least one practice question', () => {
    const withQuestions = new Set(QUESTION_BANK.filter((q) => q.category === 'SQL').map((q) => q.topic));
    const missing = SQL_TUTORIAL.map((l) => l.topic).filter((t) => !withQuestions.has(t));
    // Lessons whose practice is hands-on only (playground) are allowed to have no bank question.
    expect(missing.filter((t) => !['Date and String Functions', 'INSERT UPDATE and DELETE'].includes(t))).toEqual([]);
  });
});
