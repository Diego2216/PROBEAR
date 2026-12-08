# PROBEAR Bridge 0.1.0

Observer + paper trading research MVP. Chrome/Opera GX. Local-only; no financial execution.

## Install
1. Download the repository ZIP and extract it.
2. Open opera://extensions or chrome://extensions, enable developer mode, select Load unpacked and choose extension/.
3. Log into Bear Bot Pro normally. Open its Ultra or Differ screen, preferably DEMO.
4. Click the PROBEAR extension icon while on the Bear Bot tab. Keep both tabs open.
5. Inspect the account state and observed indicators. Start the public Deriv feed if desired.
6. Use a manually selected market/contract/barrier to register a virtual observation, resolved by the next valid tick received after the click. No payout or profit is calculated. This is NOT a Deriv DEMO order.
7. Export JSON for review; clear local history when needed.

## Restrictions
No account tokens, credentials, private API access, cookie reads, DOM clicks or orders. The extension only reads visible allowlisted labels on bearbotpro.com.br and public market data. Obtain authorization under Bear Bot's terms before use. DOM extraction is heuristic and may need calibration on the actual authenticated page; unknown values stay null. Browser throttling can cause missed ticks; samples are not a complete market record. A paper result is not proof of predictive advantage.

## Tests
node --test tests/core.test.cjs
node --check extension/dashboard.js
node --check extension/observer.js

See docs/HOMOLOGACAO.md. Public endpoint: https://developers.deriv.com/docs/options/ws-public/
