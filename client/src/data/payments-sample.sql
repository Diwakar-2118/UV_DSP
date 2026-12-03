-- CareerPilot SQL tutorial: a small, fictional card & UPI payments database.
-- Used by the tutorial examples and the in-browser SQL playground (PostgreSQL syntax).
-- Planted issues to find: duplicate RRNs, authorisations with no clearing record,
-- one settlement batch whose net amount does not match its transactions,
-- PENDING / REVERSED transactions, NULL RRNs on failures, and a refund larger than its sale.

DROP TABLE IF EXISTS refunds, clearing, authorizations, transactions, settlements, terminals, merchants CASCADE;

CREATE TABLE merchants (
  merchant_id  text PRIMARY KEY,
  name         text NOT NULL,
  city         text NOT NULL,
  category     text NOT NULL,          -- merchant category (MCC description)
  mdr_pct      numeric(4,2) NOT NULL,  -- merchant discount rate, %
  onboarded_on date NOT NULL
);

CREATE TABLE terminals (
  terminal_id   text PRIMARY KEY,
  merchant_id   text NOT NULL REFERENCES merchants(merchant_id),
  model         text NOT NULL,
  terminal_type text NOT NULL CHECK (terminal_type IN ('Android POS', 'EDC', 'SoftPOS')),
  status        text NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE settlements (
  batch_id     text PRIMARY KEY,
  merchant_id  text NOT NULL REFERENCES merchants(merchant_id),
  batch_date   date NOT NULL,
  gross_amount numeric(12,2) NOT NULL,
  net_amount   numeric(12,2) NOT NULL,
  status       text NOT NULL
);

CREATE TABLE transactions (
  txn_id              text PRIMARY KEY,
  merchant_id         text NOT NULL REFERENCES merchants(merchant_id),
  terminal_id         text REFERENCES terminals(terminal_id),
  amount              numeric(12,2) NOT NULL CHECK (amount > 0),
  entry_mode          text NOT NULL,      -- CHIP, TAP, SWIPE, UPI_QR
  card_network        text,               -- VISA, MASTERCARD, RUPAY; NULL for UPI
  status              text NOT NULL,      -- SUCCESS, FAILED, PENDING, REVERSED
  response_code       text NOT NULL,      -- 00 approved, 05 do not honour, 51 insufficient funds, 55 wrong PIN, 91 issuer down
  rrn                 text,               -- retrieval reference number (NULL when the switch never replied)
  created_at          timestamp NOT NULL,
  txn_date            date NOT NULL,
  mdr                 numeric(10,2) NOT NULL DEFAULT 0,
  gst                 numeric(10,2) NOT NULL DEFAULT 0,
  settlement_batch_id text REFERENCES settlements(batch_id)
);

CREATE TABLE authorizations (
  txn_id        text PRIMARY KEY REFERENCES transactions(txn_id),
  amount        numeric(12,2) NOT NULL,
  auth_code     text NOT NULL,
  authorized_at timestamp NOT NULL
);

CREATE TABLE clearing (
  txn_id     text PRIMARY KEY REFERENCES transactions(txn_id),
  amount     numeric(12,2) NOT NULL,
  cleared_at timestamp NOT NULL
);

CREATE TABLE refunds (
  refund_id  text PRIMARY KEY,
  txn_id     text NOT NULL REFERENCES transactions(txn_id),
  amount     numeric(12,2) NOT NULL,
  status     text NOT NULL,
  created_at timestamp NOT NULL
);

INSERT INTO merchants VALUES
  ('M1001', 'Chai Point Express',   'Bengaluru', 'Restaurants',  1.80, '2023-04-10'),
  ('M1002', 'Hyderabad Electronics','Hyderabad', 'Electronics',  1.20, '2022-11-02'),
  ('M1003', 'Green Basket Grocers', 'Hyderabad', 'Grocery',      0.90, '2024-01-15'),
  ('M1004', 'FitLife Pharmacy',     'Bengaluru', 'Pharmacy',     1.00, '2023-08-21'),
  ('M1005', 'Metro Fuel Station',   'Pune',      'Fuel',         0.75, '2021-06-30'),
  ('M1006', 'Saree Mahal',          'Chennai',   'Apparel',      1.95, '2024-09-05');

INSERT INTO terminals VALUES
  ('T5001', 'M1001', 'Pax A920',     'Android POS', 'ACTIVE'),
  ('T5002', 'M1002', 'Ingenico Move/5000', 'EDC',   'ACTIVE'),
  ('T5003', 'M1002', 'Sunmi P2',     'Android POS', 'ACTIVE'),
  ('T5004', 'M1003', 'Pax A920',     'Android POS', 'ACTIVE'),
  ('T5005', 'M1004', 'Verifone V200c', 'EDC',       'INACTIVE'),
  ('T5006', 'M1004', 'Tap on Phone', 'SoftPOS',     'ACTIVE'),
  ('T5007', 'M1005', 'Pax S920',     'EDC',         'ACTIVE'),
  ('T5008', 'M1006', 'Sunmi V2 Pro', 'Android POS', 'ACTIVE');

-- 150 generated transactions across Jan-Mar 2025 (deterministic patterns, no randomness).
INSERT INTO transactions (txn_id, merchant_id, terminal_id, amount, entry_mode, card_network, status, response_code, rrn, created_at, txn_date)
SELECT
  'TXN' || lpad(g::text, 5, '0'),
  m.merchant_id,
  t.terminal_id,
  round((150 + (g * 397) % 9850)::numeric + (g % 100) / 100.0, 2),
  (ARRAY['CHIP', 'TAP', 'SWIPE', 'UPI_QR'])[1 + g % 4],
  CASE WHEN g % 4 = 3 THEN NULL ELSE (ARRAY['VISA', 'MASTERCARD', 'RUPAY'])[1 + g % 3] END,
  CASE WHEN g % 17 = 0 THEN 'FAILED' WHEN g % 29 = 0 THEN 'PENDING' WHEN g % 41 = 0 THEN 'REVERSED' ELSE 'SUCCESS' END,
  CASE WHEN g % 17 = 0 THEN (ARRAY['05', '51', '55', '91'])[1 + (g / 17) % 4] WHEN g % 41 = 0 THEN '91' ELSE '00' END,
  CASE WHEN g % 17 = 0 AND (g / 17) % 4 = 3 THEN NULL ELSE '5' || lpad((g * 7919 % 99999)::text, 11, '0') END,
  timestamp '2025-01-01 09:00' + (g * interval '14 hours 37 minutes'),
  (timestamp '2025-01-01 09:00' + (g * interval '14 hours 37 minutes'))::date
FROM generate_series(1, 150) g
JOIN LATERAL (SELECT merchant_id FROM merchants ORDER BY merchant_id OFFSET (g % 6) LIMIT 1) m ON true
JOIN LATERAL (SELECT terminal_id FROM terminals WHERE terminals.merchant_id = m.merchant_id ORDER BY terminal_id LIMIT 1) t ON true;

-- MDR and GST (18% of MDR) on successful transactions.
UPDATE transactions t
SET mdr = round(t.amount * m.mdr_pct / 100, 2),
    gst = round(round(t.amount * m.mdr_pct / 100, 2) * 0.18, 2)
FROM merchants m
WHERE m.merchant_id = t.merchant_id AND t.status = 'SUCCESS';

-- Planted duplicates: two extra transactions that reuse an existing RRN (double posting).
INSERT INTO transactions (txn_id, merchant_id, terminal_id, amount, entry_mode, card_network, status, response_code, rrn, created_at, txn_date, mdr, gst)
SELECT 'TXN9' || right(txn_id, 4), merchant_id, terminal_id, amount, entry_mode, card_network, status, response_code, rrn, created_at + interval '2 seconds', txn_date, mdr, gst
FROM transactions WHERE txn_id IN ('TXN00010', 'TXN00044');

-- Daily settlement batches per merchant for successful transactions (T+1).
INSERT INTO settlements (batch_id, merchant_id, batch_date, gross_amount, net_amount, status)
SELECT 'B' || to_char(txn_date, 'YYYYMMDD') || '-' || merchant_id, merchant_id, txn_date + 1,
       SUM(amount), SUM(amount - mdr - gst), 'SETTLED'
FROM transactions WHERE status = 'SUCCESS'
GROUP BY merchant_id, txn_date;

UPDATE transactions t SET settlement_batch_id = 'B' || to_char(t.txn_date, 'YYYYMMDD') || '-' || t.merchant_id
WHERE t.status = 'SUCCESS';

-- Planted settlement mismatch: one batch paid Rs 250 less than its transactions add up to.
UPDATE settlements SET net_amount = net_amount - 250
WHERE batch_id = (SELECT batch_id FROM settlements ORDER BY batch_id LIMIT 1 OFFSET 5);

-- Authorisations for every successful / reversed / pending card transaction; clearing for most successful ones.
INSERT INTO authorizations (txn_id, amount, auth_code, authorized_at)
SELECT txn_id, amount, upper(substr(md5(txn_id), 1, 6)), created_at
FROM transactions WHERE status IN ('SUCCESS', 'REVERSED', 'PENDING') AND entry_mode <> 'UPI_QR';

INSERT INTO clearing (txn_id, amount, cleared_at)
SELECT txn_id, amount, created_at + interval '1 day'
FROM transactions
WHERE status = 'SUCCESS' AND entry_mode <> 'UPI_QR'
  AND txn_id NOT IN ('TXN00002', 'TXN00033', 'TXN00070'); -- planted: authorised but never cleared

-- Refunds (one is larger than the original sale – a defect to catch).
INSERT INTO refunds VALUES
  ('R0001', 'TXN00005', 200.00,  'SUCCESS', '2025-01-05 12:00'),
  ('R0002', 'TXN00020', 500.00,  'SUCCESS', '2025-01-15 18:30'),
  ('R0003', 'TXN00061', 120.50,  'PENDING', '2025-02-08 10:10'),
  ('R0004', 'TXN00092', 99999.00,'SUCCESS', '2025-02-27 16:45'),
  ('R0005', 'TXN00125', 75.00,   'FAILED',  '2025-03-18 11:20');
