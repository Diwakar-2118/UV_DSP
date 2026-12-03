import type { PrepTopic } from './prepTopics.js';

/**
 * SQL tutorial: lessons in learning order. Every example runs against the sample payments database
 * (client/src/data/payments-sample.sql) in the in-browser SQL playground; a server test executes them all.
 * Tables: merchants, terminals, transactions, authorizations, clearing, settlements, refunds.
 */
export const SQL_TUTORIAL: PrepTopic[] = [
  {
    lesson: 1,
    topic: 'Getting Started: Tables, Rows and Keys',
    summary:
      'A relational database stores data in tables (rows and columns). Each table has a primary key that uniquely identifies a row (transactions.txn_id) and foreign keys that point to rows in other tables (transactions.merchant_id -> merchants.merchant_id). SQL has sub-languages: DQL to read (SELECT), DML to change data (INSERT, UPDATE, DELETE), DDL to define structure (CREATE, ALTER, DROP) and TCL for transactions (COMMIT, ROLLBACK). This tutorial uses a small payments database: merchants own POS terminals, customers pay through transactions, card payments are authorised and then cleared, successful transactions are settled to merchants in daily batches, and some are refunded.',
    keyConcepts: [
      'Table = rows (records) x columns (fields)',
      'Primary key: unique, not NULL (txn_id, merchant_id)',
      'Foreign key: links tables (transactions.merchant_id -> merchants)',
      'DQL, DML, DDL, TCL',
      'Sample tables: merchants, terminals, transactions, authorizations, clearing, settlements, refunds',
      'SQL keywords are case-insensitive; string values are case-sensitive',
    ],
    example: `-- Look at the first rows of each table
SELECT * FROM merchants;

SELECT * FROM transactions
ORDER BY txn_id
LIMIT 5;`,
    practice: ['List all terminals.', 'Show the first 10 settlements.', 'Which columns does the refunds table have?'],
  },
  {
    lesson: 2,
    topic: 'SELECT',
    summary:
      'SELECT reads data. Name the columns you need (avoid SELECT * in real validations), rename them with aliases, remove repeated values with DISTINCT and restrict the number of rows with LIMIT. You can also compute values in the select list. SQL clauses are written SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT, but the database evaluates them as FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT – which is why a column alias can be used in ORDER BY but not in WHERE.',
    keyConcepts: ['SELECT columns FROM table', 'Aliases with AS', 'DISTINCT', 'LIMIT / TOP / FETCH FIRST', 'Expressions in the select list', 'Logical order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY'],
    example: `SELECT txn_id,
       amount,
       amount - mdr - gst AS net_to_merchant,
       status
FROM transactions
WHERE merchant_id = 'M1001'
LIMIT 10;

-- Which entry modes exist?
SELECT DISTINCT entry_mode FROM transactions;`,
    practice: ['Show txn_id, amount and card_network for 15 transactions.', 'List the distinct statuses.', 'Show each merchant name with its city as "location".'],
  },
  {
    lesson: 3,
    topic: 'WHERE',
    summary:
      'WHERE keeps only the rows that satisfy a condition. Combine conditions with AND / OR / NOT (use brackets when mixing them), match lists with IN, ranges with BETWEEN (inclusive of both ends), patterns with LIKE (% = any characters, _ = one character; ILIKE is case-insensitive in PostgreSQL) and missing values with IS NULL. "= NULL" is never true – always write IS NULL.',
    keyConcepts: ['=, <>, <, >, <=, >=', 'AND / OR / NOT and brackets', 'IN (...)', 'BETWEEN a AND b is inclusive', 'LIKE / ILIKE with % and _', 'IS NULL, never = NULL', 'WHERE filters rows, HAVING filters groups'],
    example: `SELECT txn_id, merchant_id, amount, status, response_code, rrn
FROM transactions
WHERE status IN ('FAILED', 'PENDING')
  AND created_at BETWEEN '2025-01-01' AND '2025-03-31'
ORDER BY created_at;

-- Failures where the switch never returned an RRN
SELECT * FROM transactions WHERE status = 'FAILED' AND rrn IS NULL;`,
    practice: ['Find successful TAP transactions above Rs 5,000.', 'Find merchants whose name contains "Mart" or "Mahal".', 'Find transactions in February 2025.'],
  },
  {
    lesson: 4,
    topic: 'NULL Handling',
    summary:
      'NULL means "unknown / missing", not zero or an empty string. Any comparison with NULL gives UNKNOWN (three-valued logic), so rows with NULL silently drop out of = and <> filters. Use IS NULL / IS NOT NULL to test, COALESCE(x, default) to substitute a value, and NULLIF(a, b) to turn a value into NULL (e.g. to avoid divide-by-zero). Aggregates ignore NULLs except COUNT(*). In testing, NULLs in mandatory columns (RRN on a successful payment, settlement batch on a settled transaction) are classic data defects.',
    keyConcepts: ['NULL = unknown, not 0 or ""', 'Three-valued logic: TRUE, FALSE, UNKNOWN', 'IS NULL / IS NOT NULL', 'COALESCE(col, default)', 'NULLIF(a, b)', 'COUNT(*) vs COUNT(col)', 'NOT IN with a NULL in the list returns no rows'],
    example: `SELECT txn_id, entry_mode,
       COALESCE(card_network, 'UPI / no card') AS network,
       COALESCE(rrn, 'NO RRN') AS rrn
FROM transactions
WHERE card_network IS NULL OR rrn IS NULL
LIMIT 10;

-- COUNT(*) counts rows, COUNT(rrn) skips NULLs
SELECT COUNT(*) AS all_rows, COUNT(rrn) AS with_rrn FROM transactions;`,
    practice: ['How many transactions have no card network?', 'Show successful transactions with a NULL settlement_batch_id (expect none).', 'Show each merchant with refunds count, using 0 when it has none.'],
  },
  {
    lesson: 5,
    topic: 'ORDER BY',
    summary:
      'ORDER BY sorts the result by one or more columns, ascending by default or DESC. Because it runs after SELECT it may use column aliases and expressions. Combine it with LIMIT for top-N queries. NULL placement differs by database (PostgreSQL puts NULLs last in ascending order); control it with NULLS FIRST / NULLS LAST. Without ORDER BY the row order is not guaranteed – never rely on it in a test assertion.',
    keyConcepts: ['ASC (default) and DESC', 'Multiple sort keys', 'Sort by alias or expression', 'NULLS FIRST / NULLS LAST', 'ORDER BY + LIMIT = top-N', 'No ORDER BY = no guaranteed order'],
    example: `-- Five biggest successful payments, newest first on ties
SELECT txn_id, merchant_id, amount, created_at
FROM transactions
WHERE status = 'SUCCESS'
ORDER BY amount DESC, created_at DESC
LIMIT 5;`,
    practice: ['Show the 10 smallest transactions.', 'Sort merchants by MDR % (highest first), then by name.', 'List transactions with RRNs sorted so NULL RRNs come first.'],
  },
  {
    lesson: 6,
    topic: 'Aggregate Functions',
    summary:
      'Aggregate functions turn many rows into one value: COUNT, SUM, AVG, MIN and MAX. COUNT(*) counts rows; COUNT(column) counts non-NULL values; COUNT(DISTINCT column) counts unique values. SUM and AVG ignore NULLs. Use ROUND for money. FILTER (WHERE …) – or SUM(CASE …) in other databases – lets you compute several conditional totals in one pass, which is ideal for a daily reconciliation summary.',
    keyConcepts: ['COUNT, SUM, AVG, MIN, MAX', 'COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col)', 'Aggregates ignore NULLs (except COUNT(*))', 'ROUND(value, 2) for money', 'Conditional aggregates: FILTER / SUM(CASE ...)'],
    example: `SELECT COUNT(*)                                     AS total_txns,
       COUNT(*) FILTER (WHERE status = 'SUCCESS')   AS successful,
       COUNT(*) FILTER (WHERE status = 'FAILED')    AS failed,
       ROUND(SUM(amount) FILTER (WHERE status = 'SUCCESS'), 2) AS gross_sales,
       ROUND(AVG(amount), 2)                        AS avg_ticket,
       MAX(amount)                                  AS biggest
FROM transactions
WHERE txn_date BETWEEN '2025-03-01' AND '2025-03-31';`,
    practice: ['What is the total MDR collected?', 'How many distinct merchants transacted in January?', 'What is the success rate (%) overall?'],
  },
  {
    lesson: 7,
    topic: 'GROUP BY',
    summary:
      'GROUP BY splits rows into groups that share values and computes aggregates per group – totals per merchant, per day, per entry mode. Every selected column must either be in GROUP BY or inside an aggregate. WHERE filters rows before grouping; HAVING filters the groups after aggregation (HAVING SUM(amount) > 100000). Grouping by more than one column gives one row per combination.',
    keyConcepts: ['One output row per group', 'Non-aggregated columns must be grouped', 'WHERE before grouping, HAVING after', 'Group by several columns', 'ORDER BY an aggregate'],
    example: `SELECT merchant_id,
       COUNT(*)              AS txn_count,
       ROUND(SUM(amount), 2) AS total
FROM transactions
WHERE status = 'SUCCESS'
GROUP BY merchant_id
HAVING SUM(amount) > 100000
ORDER BY total DESC;

-- Volume by entry mode and network
SELECT entry_mode, card_network, COUNT(*) FROM transactions
GROUP BY entry_mode, card_network ORDER BY 1, 2;`,
    practice: ['Daily successful amount for March 2025.', 'Failed transactions per response_code.', 'Merchants with more than 20 transactions.'],
  },
  {
    lesson: 8,
    topic: 'CASE Expressions',
    summary:
      'CASE is SQL\'s if/else. A searched CASE evaluates conditions in order and returns the first match (WHEN … THEN … ELSE … END). Use it to label rows (ticket-size bands, response-code meanings), in ORDER BY for custom sort orders, and inside aggregates to pivot data – one column per status, for example. Without ELSE, unmatched rows return NULL.',
    keyConcepts: ['CASE WHEN cond THEN value ... ELSE default END', 'First matching WHEN wins', 'No ELSE -> NULL', 'Bucketing / labelling', 'Pivot with SUM(CASE ...)', 'Custom sort order'],
    example: `SELECT txn_id, amount, response_code,
       CASE response_code
         WHEN '00' THEN 'Approved'
         WHEN '05' THEN 'Do not honour'
         WHEN '51' THEN 'Insufficient funds'
         WHEN '55' THEN 'Incorrect PIN'
         WHEN '91' THEN 'Issuer unavailable'
         ELSE 'Other'
       END AS meaning,
       CASE WHEN amount >= 5000 THEN 'High' WHEN amount >= 1000 THEN 'Medium' ELSE 'Low' END AS ticket_band
FROM transactions
WHERE response_code <> '00';`,
    practice: ['Count transactions per ticket band.', 'Pivot: per merchant, show SUCCESS and FAILED counts as two columns.', 'Order statuses as SUCCESS, PENDING, REVERSED, FAILED.'],
  },
  {
    lesson: 9,
    topic: 'JOINS',
    summary:
      'JOINs combine rows from tables using a related column. INNER JOIN returns only matching rows; LEFT JOIN returns every row from the left table plus matches (NULLs where there is none) – so LEFT JOIN … WHERE right.key IS NULL finds missing records, the most useful pattern in data testing. RIGHT JOIN mirrors it, FULL OUTER JOIN keeps unmatched rows from both sides, CROSS JOIN pairs every row with every row, and a SELF JOIN joins a table to itself. Putting a condition in ON vs WHERE changes LEFT JOIN results.',
    keyConcepts: ['INNER: matching rows only', 'LEFT: all left rows, NULLs for no match', 'LEFT JOIN + IS NULL = missing records', 'RIGHT and FULL OUTER JOIN', 'CROSS and SELF JOIN', 'Join on keys; alias tables', 'ON vs WHERE in outer joins'],
    example: `-- Transactions with merchant and terminal details
SELECT t.txn_id, m.name AS merchant, tm.terminal_type, t.amount, t.status
FROM transactions t
JOIN merchants m  ON m.merchant_id  = t.merchant_id
JOIN terminals tm ON tm.terminal_id = t.terminal_id
LIMIT 10;

-- Authorised card transactions that never cleared (reconciliation gap)
SELECT a.txn_id, a.amount, a.authorized_at
FROM authorizations a
LEFT JOIN clearing c ON c.txn_id = a.txn_id
JOIN transactions t  ON t.txn_id = a.txn_id
WHERE c.txn_id IS NULL AND t.status = 'SUCCESS';`,
    practice: ['Merchants that have no transactions (LEFT JOIN).', 'Transactions done on an INACTIVE terminal.', 'Each refund with its original sale amount and merchant name.'],
  },
  {
    lesson: 10,
    topic: 'Subqueries',
    summary:
      'A subquery is a query inside another query. A scalar subquery returns one value (compare against an average); IN / EXISTS subqueries test membership; a derived table is a subquery in FROM; a correlated subquery refers to the outer row and runs per row. Prefer EXISTS / NOT EXISTS for existence checks – NOT IN returns nothing if the subquery yields a NULL. Many subqueries can be rewritten as JOINs or CTEs for readability.',
    keyConcepts: ['Scalar subquery', 'IN and EXISTS', 'NOT IN + NULL pitfall -> use NOT EXISTS', 'Derived table in FROM', 'Correlated subquery', 'Rewrite as JOIN / CTE'],
    example: `-- Transactions above their own merchant's average (correlated)
SELECT t.txn_id, t.merchant_id, t.amount
FROM transactions t
WHERE t.amount > (SELECT AVG(x.amount) FROM transactions x WHERE x.merchant_id = t.merchant_id)
ORDER BY t.merchant_id, t.amount DESC
LIMIT 10;

-- Merchants that issued at least one refund
SELECT name FROM merchants m
WHERE EXISTS (SELECT 1 FROM refunds r JOIN transactions t ON t.txn_id = r.txn_id
              WHERE t.merchant_id = m.merchant_id);`,
    practice: ['Transactions bigger than the overall average.', 'Merchants with no FAILED transactions (NOT EXISTS).', 'From a derived table of daily totals, find the best day.'],
  },
  {
    lesson: 11,
    topic: 'UNION and Set Operations',
    summary:
      'Set operations stack results of two queries with the same number and types of columns. UNION removes duplicates, UNION ALL keeps them (faster – use it when duplicates are impossible or wanted). INTERSECT returns rows in both results; EXCEPT (MINUS in Oracle) returns rows in the first but not the second – a quick way to compare two lists of IDs, e.g. authorised vs cleared transactions.',
    keyConcepts: ['Same column count and compatible types', 'UNION removes duplicates', 'UNION ALL keeps duplicates', 'INTERSECT', 'EXCEPT / MINUS', 'ORDER BY applies to the whole result'],
    example: `-- Authorised but not cleared, using EXCEPT
SELECT txn_id FROM authorizations
EXCEPT
SELECT txn_id FROM clearing
ORDER BY txn_id;

-- One activity feed from two tables
SELECT txn_id AS ref, 'SALE' AS kind, amount, created_at FROM transactions WHERE status = 'SUCCESS'
UNION ALL
SELECT refund_id, 'REFUND', -amount, created_at FROM refunds WHERE status = 'SUCCESS'
ORDER BY created_at DESC
LIMIT 10;`,
    practice: ['Transaction IDs that were both authorised and cleared (INTERSECT).', 'All cities that have merchants (UNION removes repeats).', 'Compare UNION and UNION ALL row counts on the same queries.'],
  },
  {
    lesson: 12,
    topic: 'Common Table Expressions (WITH)',
    summary:
      'A CTE names a subquery with WITH name AS (…) so a complex query reads top-to-bottom in steps: compute daily totals, then compare them, then filter. A query can define several CTEs, and later ones can use earlier ones. Recursive CTEs (WITH RECURSIVE) walk hierarchies or generate series. CTEs make reconciliation queries far easier to review and debug – you can run each step on its own.',
    keyConcepts: ['WITH name AS (subquery)', 'Several CTEs, each building on the last', 'Readable step-by-step logic', 'Reusable within the query', 'WITH RECURSIVE for hierarchies / series'],
    example: `WITH daily AS (
  SELECT merchant_id, txn_date, SUM(amount) AS gross, SUM(amount - mdr - gst) AS expected_net
  FROM transactions
  WHERE status = 'SUCCESS'
  GROUP BY merchant_id, txn_date
),
compare AS (
  SELECT d.*, s.net_amount AS settled_net, s.net_amount - d.expected_net AS difference
  FROM daily d
  JOIN settlements s ON s.merchant_id = d.merchant_id AND s.batch_date = d.txn_date + 1
)
SELECT * FROM compare WHERE difference <> 0;`,
    practice: ['With a CTE, find each merchant\'s best sales day.', 'Build a CTE of failed transactions, then count them by response code.', 'Use WITH RECURSIVE to list the numbers 1–10.'],
  },
  {
    lesson: 13,
    topic: 'Window Functions',
    summary:
      'Window functions compute a value for each row from a set of related rows without collapsing them like GROUP BY does. Syntax: function() OVER (PARTITION BY … ORDER BY …). ROW_NUMBER gives 1, 2, 3 …; RANK leaves gaps after ties; DENSE_RANK does not. SUM() OVER (ORDER BY …) gives running totals, LAG / LEAD read the previous / next row (time between transactions, day-on-day change). They power top-N-per-group, duplicate detection and trend queries.',
    keyConcepts: ['fn() OVER (PARTITION BY ... ORDER BY ...)', 'ROW_NUMBER vs RANK vs DENSE_RANK', 'Running total: SUM() OVER (ORDER BY ...)', 'LAG / LEAD', 'Top-N per group', 'Rows are not collapsed'],
    example: `-- Top 2 transactions per merchant
SELECT * FROM (
  SELECT merchant_id, txn_id, amount,
         ROW_NUMBER() OVER (PARTITION BY merchant_id ORDER BY amount DESC) AS rn
  FROM transactions WHERE status = 'SUCCESS'
) ranked
WHERE rn <= 2;

-- Running total of daily sales in January
SELECT txn_date, SUM(amount) AS day_total,
       SUM(SUM(amount)) OVER (ORDER BY txn_date) AS running_total
FROM transactions
WHERE status = 'SUCCESS' AND txn_date < '2025-02-01'
GROUP BY txn_date
ORDER BY txn_date;`,
    practice: ['Rank merchants by total sales with DENSE_RANK.', 'For each transaction show the previous transaction time at the same merchant (LAG).', 'Find the 3rd highest transaction amount.'],
  },
  {
    lesson: 14,
    topic: 'Date and String Functions',
    summary:
      'Payments data is full of timestamps and codes. Useful date functions (PostgreSQL): CURRENT_DATE, date_trunc(\'month\', ts), EXTRACT(HOUR FROM ts), ts::date, date arithmetic (date + 1, ts + interval \'2 hours\') and age(). String functions: UPPER / LOWER, TRIM, LENGTH, SUBSTRING, LEFT / RIGHT, || or CONCAT, REPLACE and LPAD. Function names differ across databases (DATEADD in SQL Server, DATE_ADD in MySQL), so mention the dialect in interviews.',
    keyConcepts: ['ts::date, date_trunc, EXTRACT', 'Date arithmetic with intervals', 'Group by month or hour', 'UPPER/LOWER, TRIM, LENGTH, SUBSTRING', '|| / CONCAT, LPAD, REPLACE', 'Dialect differences (MySQL, SQL Server, Oracle)'],
    example: `-- Monthly volume
SELECT date_trunc('month', created_at)::date AS month, COUNT(*) AS txns, ROUND(SUM(amount), 2) AS amount
FROM transactions
GROUP BY 1 ORDER BY 1;

-- Busiest hours of the day
SELECT EXTRACT(HOUR FROM created_at) AS hour, COUNT(*)
FROM transactions GROUP BY 1 ORDER BY 2 DESC LIMIT 5;

-- Masked RRN and a readable reference
SELECT txn_id, LEFT(rrn, 3) || '******' || RIGHT(rrn, 3) AS masked_rrn,
       merchant_id || '/' || terminal_id AS ref
FROM transactions WHERE rrn IS NOT NULL LIMIT 5;`,
    practice: ['Transactions per weekday.', 'Refunds raised more than 30 days after the sale.', 'Merchants onboarded in 2024.'],
  },
  {
    lesson: 15,
    topic: 'INSERT UPDATE and DELETE',
    summary:
      'DML changes data. INSERT adds rows (VALUES or INSERT … SELECT), UPDATE changes existing rows and DELETE removes them – both affect every row unless you add WHERE, so always run the same WHERE as a SELECT first. PostgreSQL\'s RETURNING shows what changed. Testers use DML to set up test data and simulate states (mark a transaction PENDING, expire a session); in shared environments wrap changes in a transaction so they can be rolled back.',
    keyConcepts: ['INSERT INTO ... VALUES / SELECT', 'UPDATE ... SET ... WHERE', 'DELETE FROM ... WHERE', 'No WHERE = every row', 'SELECT first, then change', 'RETURNING', 'Use transactions for test data'],
    example: `-- Safe pattern: run inside a transaction and undo it
BEGIN;

INSERT INTO refunds (refund_id, txn_id, amount, status, created_at)
VALUES ('R9001', 'TXN00012', 150.00, 'PENDING', now())
RETURNING *;

UPDATE refunds SET status = 'SUCCESS' WHERE refund_id = 'R9001' RETURNING refund_id, status;

DELETE FROM refunds WHERE refund_id = 'R9001';

ROLLBACK;  -- nothing above is kept`,
    practice: ['Insert a new merchant in your city.', 'Mark terminal T5005 as ACTIVE (then check it).', 'Delete the refund you inserted. (Tip: use the playground\'s "Reset data" button to start fresh.)'],
  },
  {
    lesson: 16,
    topic: 'Constraints and Keys',
    summary:
      'Constraints make the database reject bad data: PRIMARY KEY (unique + not NULL), FOREIGN KEY (the referenced row must exist), UNIQUE, NOT NULL, CHECK (amount > 0) and DEFAULT values. Testing constraints is part of data testing: try to insert a duplicate key, an orphan foreign key or a negative amount and confirm the database (and the API above it) rejects it with a clear error. Missing constraints are why duplicates and orphans appear in production data.',
    keyConcepts: ['PRIMARY KEY', 'FOREIGN KEY and referential integrity', 'UNIQUE', 'NOT NULL', 'CHECK constraints', 'DEFAULT', 'Negative tests: duplicates, orphans, invalid values'],
    example: `-- Each of these should FAIL – that is the test passing:

-- 1. Negative amount violates CHECK (amount > 0)
INSERT INTO transactions (txn_id, merchant_id, amount, entry_mode, status, response_code, created_at, txn_date)
VALUES ('TXN_BAD', 'M1001', -50, 'CHIP', 'SUCCESS', '00', now(), CURRENT_DATE);`,
    practice: ['Insert a transaction for merchant M9999 (foreign key error).', 'Insert a terminal with terminal_type \'Kiosk\' (CHECK error).', 'Insert a merchant with an existing merchant_id (primary key error).'],
  },
  {
    lesson: 17,
    topic: 'Transactions and ACID',
    summary:
      'A database transaction groups statements so they succeed or fail together: BEGIN … COMMIT, or ROLLBACK to undo. ACID: Atomicity (all or nothing – a debit without the matching credit must never persist), Consistency (constraints hold before and after), Isolation (concurrent transactions do not see each other\'s half-done work; levels READ COMMITTED, REPEATABLE READ, SERIALIZABLE) and Durability (committed data survives a crash). Payment testers check atomicity under failures and race conditions such as two refunds on the same sale at the same time.',
    keyConcepts: ['BEGIN, COMMIT, ROLLBACK, SAVEPOINT', 'Atomicity', 'Consistency', 'Isolation levels', 'Durability', 'Dirty read, non-repeatable read, phantom read', 'Locking and concurrent refunds'],
    example: `BEGIN;
UPDATE settlements SET status = 'ON_HOLD' WHERE batch_id = 'B20250105-M1001';
SELECT batch_id, status FROM settlements WHERE batch_id = 'B20250105-M1001';  -- ON_HOLD inside the transaction
ROLLBACK;
SELECT batch_id, status FROM settlements WHERE batch_id = 'B20250105-M1001';  -- back to SETTLED`,
    practice: ['Use a SAVEPOINT, make two updates and roll back only the second.', 'Explain what should happen if the app crashes between debit and credit.', 'What isolation level prevents two refunds exceeding the sale amount?'],
  },
  {
    lesson: 18,
    topic: 'Indexes and Query Performance',
    summary:
      'An index is a sorted lookup structure (usually a B-tree) that lets the database find rows without scanning the whole table – like a book index. Index columns used in WHERE, JOIN and ORDER BY (merchant_id, rrn, created_at). Indexes speed up reads but slow down writes and use space. EXPLAIN shows the query plan (Seq Scan vs Index Scan); EXPLAIN ANALYZE also runs it. Functions on indexed columns (WHERE date(created_at) = …) and leading wildcards (LIKE \'%abc\') usually prevent index use.',
    keyConcepts: ['Index = faster lookups (B-tree)', 'Index WHERE / JOIN / ORDER BY columns', 'Composite index column order matters', 'Cost: slower writes, more storage', 'EXPLAIN / EXPLAIN ANALYZE', 'Seq Scan vs Index Scan', 'Functions and leading % defeat indexes'],
    example: `CREATE INDEX IF NOT EXISTS idx_txn_rrn ON transactions (rrn);

EXPLAIN
SELECT * FROM transactions WHERE rrn = '500000007919';`,
    practice: ['Create an index on transactions(merchant_id, txn_date).', 'Compare EXPLAIN output for WHERE rrn = … with and without the index.', 'Why might WHERE LOWER(status) = \'success\' not use an index on status?'],
  },
  {
    lesson: 19,
    topic: 'Data Validation',
    summary:
      'Testers use SQL to prove that what the UI or API reported was stored correctly and stays consistent across systems: the right values after an action, counts and sums matching between source and target (transactions vs settlements), no orphan or missing records, mandatory fields populated, valid status transitions and business rules (refund <= sale amount). Write each check so that it returns rows only when something is wrong – an empty result means pass.',
    keyConcepts: ['Verify values after a UI / API action', 'Source vs target count and sum', 'Orphans via LEFT JOIN … IS NULL', 'Mandatory fields not NULL', 'Business rules (refund <= sale)', 'Checks return rows only on failure'],
    example: `-- Settlement batches whose net amount does not match their transactions
SELECT s.batch_id, s.net_amount, SUM(t.amount - t.mdr - t.gst) AS calc_net
FROM settlements s
JOIN transactions t ON t.settlement_batch_id = s.batch_id
GROUP BY s.batch_id, s.net_amount
HAVING s.net_amount <> SUM(t.amount - t.mdr - t.gst);

-- Refunds larger than the original sale
SELECT r.refund_id, r.amount AS refund, t.amount AS sale
FROM refunds r JOIN transactions t ON t.txn_id = r.txn_id
WHERE r.amount > t.amount;`,
    practice: ['Successful card transactions without an authorisation.', 'Transactions on INACTIVE terminals.', 'Settlements whose gross_amount differs from the sum of their transactions.'],
  },
  {
    lesson: 20,
    topic: 'Duplicate Records',
    summary:
      'Find duplicates by grouping on the business key and keeping groups with COUNT(*) > 1. To see the full duplicate rows – or to delete all but one – number them with ROW_NUMBER() OVER (PARTITION BY key ORDER BY created_at) and keep row 1. Choosing the right key matters: in payments a repeated RRN, order id or UTR can mean a double debit or double settlement, while two genuine payments may share an amount and time. A UNIQUE constraint prevents the problem at the source.',
    keyConcepts: ['GROUP BY key HAVING COUNT(*) > 1', 'ROW_NUMBER() OVER (PARTITION BY key ...)', 'Keep the first, remove the rest', 'Pick the correct business key', 'Ignore NULL keys deliberately', 'UNIQUE constraint as prevention'],
    example: `-- Duplicate RRNs (ignoring NULLs)
SELECT rrn, COUNT(*) AS copies, SUM(amount) AS total
FROM transactions
WHERE rrn IS NOT NULL
GROUP BY rrn
HAVING COUNT(*) > 1;

-- Show every duplicate row except the first posting
SELECT * FROM (
  SELECT txn_id, rrn, amount, created_at,
         ROW_NUMBER() OVER (PARTITION BY rrn ORDER BY created_at) AS n
  FROM transactions WHERE rrn IS NOT NULL
) x
WHERE n > 1;`,
    practice: ['How much was double-charged in total?', 'Write the DELETE that removes the duplicates (inside BEGIN … ROLLBACK).', 'Find merchants with the same name (none expected).'],
  },
  {
    lesson: 21,
    topic: 'Real-time SQL Questions',
    summary:
      'Interview favourites: second / Nth highest value, top-N per group, duplicates, records in one table but not another, daily and monthly totals, running totals, success rate per merchant and gaps between related tables. For each, explain edge cases (ties, NULLs, empty groups) and performance (indexes on filter and join columns). Practise them in the playground until you can write them without notes.',
    keyConcepts: ['Second / Nth highest: subquery or DENSE_RANK', 'Top-N per group: ROW_NUMBER', 'Missing records: LEFT JOIN / NOT EXISTS / EXCEPT', 'Running totals: SUM() OVER', 'Success rate with FILTER / CASE', 'Talk about ties, NULLs and indexes'],
    example: `-- Second highest successful amount
SELECT MAX(amount) FROM transactions
WHERE status = 'SUCCESS' AND amount < (SELECT MAX(amount) FROM transactions WHERE status = 'SUCCESS');

-- Nth highest (N = 3) with ties handled
SELECT DISTINCT amount FROM (
  SELECT amount, DENSE_RANK() OVER (ORDER BY amount DESC) AS r FROM transactions
) x WHERE r = 3;

-- Success rate per merchant
SELECT merchant_id,
       ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'SUCCESS') / COUNT(*), 1) AS success_pct
FROM transactions GROUP BY merchant_id ORDER BY success_pct;`,
    practice: ['Merchant with the highest refund amount.', 'Day with the most failed transactions.', 'For each network, the percentage of total successful volume.'],
  },
];
