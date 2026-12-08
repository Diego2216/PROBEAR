# PROBEAR Bridge 0.2.0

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
No embedded or persisted credentials, cookie reads, DOM clicks or orders. Optional one-shot authenticated GET to the official Deriv Options accounts endpoint: enter a fresh private PAT locally, only DEMO active accounts are displayed. No authenticated trading WebSocket, OTP, or POST is used. The API requires trade scope for this GET; the extension itself never submits trades. The extension only reads visible allowlisted labels on bearbotpro.com.br and public market data. Obtain authorization under Bear Bot's terms before use. DOM extraction is heuristic and may need calibration on the actual authenticated page; unknown values stay null. Browser throttling can cause missed ticks; samples are not a complete market record. A paper result is not proof of predictive advantage.

## Tests
node --test tests/core.test.cjs
node --check extension/dashboard.js
node --check extension/observer.js

See docs/HOMOLOGACAO.md. Public endpoint: https://developers.deriv.com/docs/options/ws-public/

## DEMO lookup (0.1.1)
Open panel 05 and enter a newly issued PAT privately. Do not paste it in chat or GitHub. The input clears immediately; no token is stored or exported. Results are a snapshot, not a live authenticated session. Run `node --test tests/demo-account.test.cjs`.

## Observer tab recovery (0.1.2)
Open the dashboard from any tab. A single authorized Bear Bot tab is detected automatically; if several are open, choose one explicitly. No additional browser permissions. Reload Bear Bot after updating the extension. Account labels are observations, not authentication. Unknown market and indicators remain unknown until DOM validation.

## Observer recovery (0.1.3)
Adds scripting permission for reinjecting bundled read-only scripts into the authorized Bear Bot tab when the message receiver is missing. No clicks or execution. Recheck site access if reinjection fails. Entry-gate text is captured separately from score; unknown remains null.

## V0.2 Shadow
See docs/OPERATIONAL_MVP.md. New scoped observer fields, quote match, bounded automatic virtual sampling, baseline comparison, local audit and emergency stop. No order execution. Tests: node --test tests/*.test.cjs.
