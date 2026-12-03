import type { PrepTopic } from './prepTopics.js';

/** POS device testing: card-present terminals (Android POS, EDC, SoftPOS) and how QA tests them. */
export const POS_TESTING: PrepTopic[] = [
  {
    topic: 'POS Terminal Types and Architecture',
    summary:
      'A POS terminal accepts card-present payments at a merchant. Types: traditional EDC (Verifone, Ingenico) running a proprietary OS, Android POS (Pax A920, Sunmi) running a payment app plus merchant apps, mPOS (a card reader paired to a phone over Bluetooth) and SoftPOS / Tap on Phone (an NFC phone used as the terminal). A transaction flows terminal -> acquirer host / switch -> card network (Visa, Mastercard, RuPay) -> issuer and back. The terminal has a secure element for keys, an EMV L1 card reader, a PIN pad, a printer and connectivity (4G SIM, Wi-Fi, Ethernet). It is managed remotely through a TMS (terminal management system).',
    keyConcepts: ['EDC, Android POS, mPOS, SoftPOS / Tap on Phone', 'Terminal -> acquirer host -> network -> issuer', 'Secure element / secure processor for keys', 'Card reader: chip, contactless, magstripe', 'PIN pad, printer, connectivity', 'TMS for configuration and app updates', 'TID / MID identify terminal and merchant'],
    example: 'Android POS sale: cashier enters amount in the merchant app -> payment app reads the card -> builds an ISO 8583 0200 message with TID/MID -> acquirer host -> network -> issuer approves (39=00, auth code) -> terminal prints the charge slip and shows "Approved".',
  },
  {
    topic: 'Card Entry Modes',
    summary:
      'Entry mode is how the card data was captured, sent in DE 22 (POS entry mode) of the ISO 8583 message. EMV chip (contact, inserted), contactless (NFC tap – card, phone wallet or wearable), magstripe swipe, manual key entry (PAN typed, mostly disabled) and fallback (chip read fails, terminal allows swipe after a set number of attempts). Each mode has different risk, CVM and data elements, so each needs its own test cases. Chip cards must not be accepted by swipe unless fallback is triggered correctly.',
    keyConcepts: ['Chip (contact EMV)', 'Contactless / NFC (cards, wallets, wearables)', 'Magstripe swipe', 'Manual key entry', 'Fallback chip -> swipe rules', 'DE 22 POS entry mode', 'Service code tells if a card has a chip'],
    example: 'Fallback test: insert a chip card with a damaged chip three times -> terminal prompts "Swipe card" -> swipe -> transaction is sent with fallback entry mode (e.g. DE 22 = 80x) -> verify the host and issuer accept or decline per rules, and that a good chip card is refused when swiped ("Please insert chip").',
  },
  {
    topic: 'EMV Transaction Flow',
    summary:
      'An EMV chip transaction runs a fixed sequence between card and terminal: application selection (choose Visa/Mastercard/RuPay AID), read application data, offline data authentication (SDA, DDA or CDA proves the card is genuine), processing restrictions (expiry, usage control), cardholder verification (CVM), terminal risk management (floor limit, velocity), terminal action analysis using TACs and IACs, then the card generates a cryptogram: ARQC (go online), TC (approve offline) or AAC (decline). Online, the issuer validates the ARQC and returns an ARPC and response code; the card then gives a final TC or AAC.',
    keyConcepts: ['Application selection (AID)', 'Offline data authentication: SDA / DDA / CDA', 'Processing restrictions', 'CVM: PIN, signature, no CVM', 'Terminal risk management', 'TAC / IAC, TVR and TSI', 'ARQC, ARPC, TC, AAC', 'Second GENERATE AC after online response'],
    example: 'Test: online-approved chip sale should log TVR, TSI, ARQC and the issuer ARPC; a card with an expired application (processing restriction) should set the TVR bit and end in decline (AAC) without going online if the TAC-Denial says so.',
  },
  {
    topic: 'Cardholder Verification and PIN Security',
    summary:
      'Cardholder Verification Method (CVM) decides how the customer proves identity: online PIN (encrypted and verified by the issuer), offline PIN (verified by the chip, plaintext or enciphered), signature, CDCVM (fingerprint or face on the phone wallet) or no CVM for small contactless payments. PINs are encrypted inside the PIN pad into a PIN block (ISO 9564 format 0/4) using keys loaded by remote or local key injection, usually DUKPT so every transaction uses a unique key. PIN entry must meet PCI PTS rules: no PIN ever in logs, on screen, in memory dumps or in the receipt.',
    keyConcepts: ['CVM list on the card', 'Online vs offline PIN', 'CDCVM for mobile wallets', 'No-CVM contactless limit', 'PIN block (ISO 9564)', 'DUKPT / key injection, KSN', 'PCI PTS and PCI PIN requirements', 'Wrong PIN tries and PIN-try counter'],
    example: 'Security test: enter a PIN, then check device logs, the ISO 8583 trace (DE 52 must be an encrypted block), app screenshots and the printed slip – the clear PIN must appear nowhere. Enter a wrong PIN 3 times and verify response 55 then 75 (PIN tries exceeded) and the right customer message.',
  },
  {
    topic: 'Contactless and Tap Limits',
    summary:
      'Contactless (NFC) payments follow the network kernels (Visa payWave, Mastercard PayPass/M-Chip, RuPay qSPARC). Below the contactless CVM limit no PIN is required; above it the terminal must ask for PIN (or the wallet must have done CDCVM). In India the no-PIN limit for card-present contactless is set by RBI (Rs 5,000 at the time of writing – always check the current rule). Tests cover the limit boundaries, the transaction limit (maximum contactless amount), card removed too early, two cards in the field (collision), phone wallets and wearables, and the 4-light / beep user feedback.',
    keyConcepts: ['NFC kernels per network', 'Contactless CVM limit (no-PIN limit)', 'Contactless transaction limit', 'CDCVM on phones', 'Card collision / early removal', 'Offline-capable contactless (e.g. transit)', 'Boundary values around the limit'],
    example: 'Boundary tests with a no-PIN limit of Rs 5,000: tap Rs 4,999.99 -> approved without PIN; Rs 5,000.00 -> per scheme rule (verify spec); Rs 5,000.01 -> PIN prompt; same amounts with a phone wallet -> no PIN prompt because CDCVM was done on the phone.',
  },
  {
    topic: 'POS Transaction Types',
    summary:
      'Besides a sale, terminals support: void (cancel a same-day transaction before settlement – reverses the authorisation, no money moves), refund (credit to the card after settlement, separate message), pre-authorisation and completion (hotels, fuel: block an amount, then capture the final amount), tip adjust (restaurants), balance enquiry, cash@POS (cash withdrawal at the counter, RBI-regulated), sale with cashback, EMI / instalments (brand or bank EMI) and DCC (dynamic currency conversion for foreign cards). Each has its own message type, receipt, settlement impact and test cases.',
    keyConcepts: ['Sale', 'Void vs refund (before vs after settlement)', 'Pre-auth and completion', 'Tip adjust', 'Cash@POS and sale + cashback', 'Bank / brand EMI', 'Balance enquiry', 'DCC'],
    example: 'Void vs refund test: do a sale, void it before batch close -> no settlement entry and the hold disappears from the card. Do another sale, close the batch, then refund -> a refund (credit) appears in the next settlement and the customer gets the money back in T+N days.',
  },
  {
    topic: 'UPI and QR on POS',
    summary:
      'Modern Android POS terminals also accept UPI through dynamic QR codes (amount embedded) or static QR, and Bharat QR for cards. The terminal shows a QR, the customer pays from any UPI app and the terminal polls a status API or receives a push notification to print the receipt. Tests cover QR generation per transaction, amount tamper protection, expiry of dynamic QR, status polling timeouts, late success after the terminal showed "failed", duplicate notifications, and reconciliation of UPI transactions with card transactions in the same batch.',
    keyConcepts: ['Dynamic vs static QR', 'Bharat QR', 'Status polling and callbacks', 'QR expiry', 'Late success / pending handling', 'Duplicate notifications', 'UPI in settlement and reports'],
    example: 'Late success test: show a dynamic QR, pay from a UPI app but block the terminal\'s network until it times out ("Payment status unknown") -> restore network -> verify the terminal or merchant dashboard updates to SUCCESS and the cashier is not prompted to charge the customer again.',
  },
  {
    topic: 'Reversals Timeouts and Offline Handling',
    summary:
      'If the terminal sends a sale (0200) but gets no response in time, the customer might still have been debited, so the terminal sends an automatic reversal (0400) for the stored transaction until the host acknowledges it. Tests: host timeout, connection lost after sending, power cut mid-transaction (pending reversal must be sent on restart), duplicate reversals, and late approvals arriving after a reversal. Some terminals can approve offline (below a floor limit, card-approved TC) and upload later in the batch; others store-and-forward. Response 91 (issuer unavailable) may trigger stand-in processing at the network.',
    keyConcepts: ['Response timeout -> auto reversal (0400/0420)', 'Reversal retry until acknowledged', 'Pending reversal after reboot', 'Late responses after reversal', 'Offline approval and floor limits', 'Store and forward / advice messages', 'Stand-in processing (response 91)'],
    example: 'Power-cut test: start a chip sale, cut power right after the PIN is entered -> on restart the terminal must detect the incomplete transaction and send a reversal before any new sale; the customer\'s held amount is released and no receipt shows "Approved".',
  },
  {
    topic: 'Settlement and Batch Close',
    summary:
      'Throughout the day the terminal stores approved transactions in a batch. Settlement (batch close / end-of-day) uploads the batch totals and, if they do not match the host, the individual transactions (batch upload). The acquirer then settles funds to the merchant, deducting MDR and GST, on T+1 or as configured. Tests: auto vs manual settlement time, batch totals by card type, mismatch and batch upload, voids excluded, refunds as credits, settlement with zero transactions, a new batch number after close, and the settlement report / summary slip.',
    keyConcepts: ['Batch, batch number, end of day', 'Auto vs manual settlement', 'Batch totals and batch upload on mismatch', 'Voids excluded, refunds as credits', 'MDR and GST deductions', 'T+1 / T+N payout', 'Settlement report and reconciliation'],
    example: 'Do 3 sales (Rs 1,000, 2,500, 4,000), void the Rs 2,500 sale and refund Rs 500 of another settled sale -> settle -> the summary must show 2 sales = Rs 5,000, 1 refund = Rs 500, net Rs 4,500; the next batch number increments; the merchant portal and payout (minus MDR + GST) match.',
  },
  {
    topic: 'Receipts and Printer Testing',
    summary:
      'The charge slip is a legal and dispute document. Verify mandatory fields: merchant name and address, MID, TID, batch and invoice/trace number, date and time, card network, masked PAN (first 6/last 4 at most), entry mode, application label and AID for chip, transaction type, amount and currency, auth code, RRN, response, CVM note (PIN verified / signature line), merchant and customer copies. Printer tests: paper out, paper jam, low battery during printing, reprint last receipt (marked DUPLICATE), long merchant names, regional language receipts and e-receipts by SMS / email.',
    keyConcepts: ['Mandatory receipt fields', 'Masked PAN only, never full PAN or CVV', 'Merchant and customer copy', 'Duplicate / reprint marking', 'Paper out and jam recovery', 'Declined transaction slips', 'E-receipts (SMS / email)'],
    example: 'Paper-out test: approve a sale with no paper -> terminal must say the transaction is approved, prompt to load paper and print the receipt afterwards – it must never re-charge the card or lose the transaction because printing failed.',
  },
  {
    topic: 'Hardware Connectivity and Device Testing',
    summary:
      'POS terminals work in shops with poor networks and heavy use, so device-level testing matters: connectivity (4G SIM, Wi-Fi, Ethernet, fail-over between them, airplane mode, weak signal, switching networks mid-transaction), battery (low battery, charging, transaction at 1%), card reader wear, keypad and touch screen, printer, camera for QR scanning, temperature and drop tests, tamper detection (opening the case erases keys), sleep / wake, date and time sync, and Android-specific checks such as app permissions, background kills and OS updates.',
    keyConcepts: ['4G / Wi-Fi / Ethernet and fail-over', 'Weak or lost network mid-transaction', 'Battery and charging scenarios', 'Card reader, keypad, touch screen', 'Tamper detection and key erasure', 'Time sync', 'Android app lifecycle and OS updates', 'Field / environment tests'],
    example: 'Network fail-over: start on Wi-Fi, switch off the router after the card is read -> terminal should fall back to 4G (if enabled) and complete, or time out and send a reversal – never leave the customer debited without a receipt.',
  },
  {
    topic: 'TMS Configuration and App Updates',
    summary:
      'The terminal management system (TMS) pushes configuration and software to terminals: merchant and terminal IDs, enabled card types and features (EMI, cash@POS, tips), EMV parameters (AIDs, CAPKs – certificate authority public keys, TACs, floor and CVM limits), host IPs and keys, and app / firmware updates. Tests: parameter download, wrong or partial downloads, rollback, a feature switched off at TMS disappears on the terminal, CAPK expiry, scheduled updates outside business hours, and that an update does not lose an open batch.',
    keyConcepts: ['TMS parameter download', 'EMV parameters: AIDs, CAPKs, TACs, limits', 'Feature flags per merchant', 'Remote app and firmware updates', 'Rollback on failed update', 'Open batch preserved across updates', 'Remote key injection'],
    example: 'Update test: with 5 transactions in the open batch, push a new app version from TMS -> after restart the batch still contains 5 transactions, settles correctly, and the new version number shows in the terminal info and the TMS dashboard.',
  },
  {
    topic: 'Certification and Test Tools',
    summary:
      'Before going live a terminal and payment app pass certifications: EMVCo Level 1 (hardware / contactless interface), EMVCo Level 2 (EMV kernel software), Level 3 / brand certification with each network and the acquirer host (end-to-end with test cards and host simulators), PCI PTS for the device and PCI DSS / PCI PIN for systems, and RBI / NPCI requirements for UPI and RuPay. Testers use network test card kits, EMV test tools and card simulators, host simulators to return any response code, ISO 8583 message analysers and log tools.',
    keyConcepts: ['EMVCo L1, L2, L3', 'Network / brand certification (Visa, Mastercard, RuPay)', 'Acquirer host certification', 'PCI PTS, PCI DSS, PCI PIN', 'Test card kits', 'Host simulators for response codes', 'ISO 8583 trace analysis'],
    example: 'Using a host simulator, script responses 00, 05, 51, 55, 91 and a timeout for the same card -> verify the terminal message, receipt, reversal behaviour and the logged response code for each.',
  },
  {
    topic: 'POS Test Scenarios and Interview Questions',
    summary:
      'Interviewers ask you to design test cases for a POS terminal or a specific flow. Structure the answer: functional (each transaction type and entry mode), negative (declines, wrong PIN, expired / blocked cards, unsupported card), boundary (contactless limits, max amount, floor limits), interruption (timeouts, power cut, network loss, card removed), security (PIN, masking, tamper, logs), settlement and reconciliation, receipts, device / hardware, and non-functional (transaction time under ~3 s, battery, printer speed). Mention the tools: test cards, host simulator, ISO 8583 traces, TMS.',
    keyConcepts: ['Functional per transaction type and entry mode', 'Negative and decline codes', 'Boundary values', 'Interruptions and reversals', 'Security and PCI', 'Settlement and reconciliation', 'Receipts and hardware', 'Performance: end-to-end transaction time'],
    example: 'Top 10 POS test cases: chip sale approved; contactless under and over the no-PIN limit; wrong PIN 3 times; insufficient funds (51); host timeout -> auto reversal; void before settlement; refund after settlement; batch close totals; receipt fields and PAN masking; paper out during print.',
  },
];
