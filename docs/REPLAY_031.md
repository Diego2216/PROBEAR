# V0.3.1 — Offline replay and gate audit

The Intelligence report now counts observed gate states, enabled entry buttons while the gate is blocked, and score observations relative to the operator's existing research threshold. These are diagnostics, not a new decision rule. An enabled button is not evidence of release. The underlying proprietary block reason remains unknown.

Import a Shadow JSON in the Intelligence popover to recompute decisions and outcomes, validate recorded entry/exit context and timestamps, detect duplicates/orphans/cancellations and compare the four features. Import is local, bounded to 64 MiB / 1,500 events, with no storage or network writes. Historical replay cannot reconstruct missing feed ticks or prove prediction. Keep existing gate unchanged; no automatic clicks, orders or new permissions.

Feed ping timing, scheduling and watchdog now use performance.now(). Audit dates and observer/feed receipt timestamps remain wall-clock because historical matching uses them. This change does not remove all possible wall-clock errors in historical matching.

Validation: 110 isolated logic assertions passed before UI integration. Browser replay and live feed timing are pending. Load the previous exported Shadow JSON rather than repeating 200 observations; compare the consistency counters and gate counts. No actual contract execution is enabled.
