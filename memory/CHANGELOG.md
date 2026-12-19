# MyGenie POS — recent session history

These dated entries were moved verbatim from PRD.md on 2026-09-28 to keep that file under 700 lines. They are historical, not current execution approvals. Earlier history remains in PRD.md. **The historical “40 unique & correct” claim below is retracted; Step 1 is now complete, not still unstarted.** Current CR-390 entry follows the preserved history; priorities are in ROADMAP.md.

## 2026-09-25 — PLANNING Gate 2 COMPLETE: CR-376-FU-B (CategoryPanel hide-empty + counts + default All + Popular scoping)
- Blocker (count by `categoryId` vs `categoryIds`) validated against code + evidence: grid L561 uses `categoryId` only; every probed product has `category_ids` = 1 entry = `category_id`. RESOLVED → count by `categoryId`. Owner "Gate 2 GO".
- Written `impact/CR-376-FU-B_IMPACT_ANALYSIS.md`: 4 gaps, rules B1–B5 locked, 2 files (`CategoryPanel.jsx` ~15 lines · `OrderEntry.jsx` L102/L556/L1670 ~4 additive lines, R5 hotspot → no Fast Lane), conflict CLEAR, 0 open ODs. Registry → GATE_2_IMPACT_COMPLETE (2/7), sprint `sep_bug_closure`. Zero code.
- Handover `handover/SESSION_HANDOVER_2026_09_25_CR376_FU_B_GATE2_COMPLETE.md` — next agent: recap last 2 sessions → walk owner through Impact Analysis → ask "Gate 3 GO".
- Still blocked on credentials: CR-376 Gate 5b remaining cases + CR-376-FU-A QA need `QA_OWNER` / `cafe103`; BUG-459/CR-387 need `QA_INV` or "Gate 4 GO".

## 2026-09-26 — CR-376-FU-B lifecycle (Gate 3 → 5b) in one session
- Branch in use: `21implement` (synced 2026-09-25 at 2a2a2383; remote now 0b4d3a69 — only CR-389 intake doc pulled, owner choice)
- PLANNING: `plans/CR-376-FU-B_IMPLEMENTATION_PLAN.md`
- IMPLEMENTATION (owner Gate 4 GO): `CategoryPanel.jsx` E1-E3, `OrderEntry.jsx` E4-E6, new `__tests__/CategoryPanel.cr376fub.test.jsx` (6/6)
- QA Gate 5b PASS 13/13 via browser automation with QA_HYATT: `test_reports/CR-376-FU-B_QA_REPORT_2026_09_26.md`
- Credentials restored to gitignored `memory/test_credentials.md` (QA_HYATT verified; cafe103/QA_INV same pwd; QA_OWNER email unknown)
- Next: Gate 6 Owner Smoke (CR-376-FU-B) · QA GO for CR-376-FU-A and CR-376 remaining cases · Gate 4 GO pending for CR-388, BUG-459, CR-387

## 2026-09-26 — QA Gate 5b PASS: CR-376 (+ CR-376-FU-A, + CR-376-FU-B V10)
- Role: QA (ALPHA v0.7 Role 4), frontend automation via testing_agent. Owner GO scope 1c; accounts cafe103 / QA_OWNER / QA_HYATT (all HTTP 200). No code modified; no orders placed/settled.
- Result: 9/9 executed browser cases PASS, 0 blockers. cafe103 zero-change (no selector, no chip); QA_OWNER Normal↔Premium switch (chip 'Premium Menu' on/off + category set changes = FU-B V10 re-confirmed); QA_HYATT 10 pills + empty-state; search+add-to-cart regression (no submit).
- CR-376-FU-A: T4 first-time-customer PASS (sections hidden). T1/T2/T3 CODE-VERIFIED only (filter CustomerModal.jsx L240-249 scoped to activeMenuProducts) — no live cross-menu returning customer sourceable from frontend. NOTE, no defect.
- Registry advanced: CR-376 → GATE_5B_QA_PASS · CR-376-FU-A → GATE_5B_QA_PASS · CR-376-FU-B already GATE_5B_QA_PASS. Registry SYNCED.
- Report: `test_reports/CR-376_QA_REPORT_2026_09_26.md` (raw `/app/test_reports/iteration_2.json`).
- Data drift: QA_OWNER Normal menu now 7 items (was 117); Premium unchanged; switch behaviour unaffected (count-agnostic assertions per owner).
- Next: Gate 6 Owner Smoke for CR-376 + FU-A + FU-B (SMOKE FACILITATOR). Suggest smoking Normal↔Premium on preprod + a TakeAway/Walk-in order (R13) + FU-A live cross-menu customer if available.

## 2026-09-27 — IMPLEMENTATION Gate 5A: CR-389 Registry Excel Export
- Role: IMPLEMENTATION (ALPHA v0.7 Role 3). Owner "Gate 4 GO". Entry verification PASS (registry GATE_3_PLAN_COMPLETE, 731 items).
- NEW `memory/reports/registry_export.py` (marker `# CR-389`) + first output `memory/reports/REGISTRY_EXPORT_2026_09_27.xlsx` — All Items 731 · Open Only 427 · Summary pivots. Zero `frontend/` / `backend/` change. `openpyxl` installed (local tooling only).
- Owner-approved amendments to plan E-1: (A-1) notes rsplit bug fix; (A-2) gate-based `norm_status()` for 66 legacy statuses ("status will be as per gate"). Only 7 INVESTIGATION items remain generic OPEN.
- Self-test V-1..V-10 10/10 PASS. EXIT GATE 5/5. Registry: CR-389 → IMPLEMENTED — GATE_5A. CR_REGISTRY / FILE_OWNERSHIP / CONTROL_DASHBOARD updated.
- Docs: `handover/QA_HANDOVER_CR389_2026_09_27.md` · `handover/SESSION_HANDOVER_2026_09_27_CR389_IMPL.md`.
- Weekly recurring (plan §8): `python3 /app/memory/reports/registry_export.py` — no gate cycle needed.
- Next: QA agent for CR-389 · Gate 6 owner smoke CR-376 family · CR-390 ODs · BUG-465 prod build re-check.
- Tooling (owner-approved "a"): NEW `frontend/eslint.config.js` (ESLint 9 flat config) — unblocks platform completion lint; `npx eslint src` exit 0. Lint surfaced 5 latent pre-existing code findings (L-1..L-5 in session handover, incl. `orderTransform.js:1397` duplicate `self_discount` key — R5/R6) → NOT fixed, candidates for INTAKE.


## Update — June 2026: MM screenshot audit FAILED external validation
- External agent (user-run) + internal md5/visual audit: only 40/50 MM screens are unique & correct. Screens 08, 09 = dashboard; 39, 40 = loading splash; 03/08/09 = 01; 10=04, 44=15, 45=24, 50=38, 49=41. FAQ 07/08 lack result frames; 06 shows "No printer mapped"; 41 Party menu empty (FAQ 02 not demonstrable).
- Decision: re-capture + add hard validation gate (dup/splash/header assertions) + external-agent validation loop after every round. No storyboard/video work until validation is green.
- FAQ Video Pipeline plan APPROVED (ElevenLabs primary + Sarvam A/B, EN+HI, in-pipeline LLM storyboards, zoom/highlight/subtitles/intro-outro, Python scripts + FastAPI + standalone HTML UI). Not started.
- Handover: /app/memory/handover/SESSION_HANDOVER_2026_06_CR390_MM_RECAPTURE_AND_VIDEO_PIPELINE.md
- Plan: /app/memory/design_briefs/MM_FAQ_VIDEO_PIPELINE_PLAN.md

## 2026-09-28 — CR-390 OD-390-15: video-first delivery decision only
- Owner selected option (a), verbatim: "a update docs and decsion do not start step 1". **Step 1 NOT STARTED**; only documentation and decision records updated. No gate/status advancement or repair-plan approval.
- Clean source PNGs contain actual UI; functionality explanations, narration and mappings stay in separate documents. Videos use PNGs, never annotated PDF pages. Existing subtitles, zoom/highlights, voiceover and intro/outro remain unchanged.
- Mandatory preparation pack: clean screenshots, separate scripts/inventory/mappings and validation evidence. Annotated PDF is an optional reference companion, not a mandatory video-preparation step. Original nine-module PDF scope and frozen PDF layout remain intact.
- No code/capture/preprod mutations/PDF or ZIP regeneration/storyboard/TTS/video work authorized. External validation of all 70 FAQs remains mandatory before storyboard/video generation; prior screenshot counts do not certify coverage.
- Decision source: `change_requests/CR-390_MODULES_SCREEN_REFERENCE_PDF_ALL_MODULES_INTAKE.md` (OD-390-15). Pipeline plan and current recapture handover carry the same hold. Next, only on owner instruction: PLANNING Step 1 coverage/impact amendment; Step 2 permissions + repair plan; Gate 4 GO; IMPLEMENTATION; QA + owner/external validation.
- Owner requested a complete next-agent handover: `handover/SESSION_HANDOVER_2026_09_28_CR390_VIDEO_FIRST_AWAITING_STEP1.md`. It consolidates the existing investigation findings, source/artifact references, decision, role sequence and safety boundaries. Next agent must present the full scenario and ask approval for **Step 1 ONLY (Gate 2 coverage/impact-analysis amendment)**, then wait. This is not the video pipeline's internal storyboard Step 1. No coverage matrix, Gate 3 plan, captures, code, preprod mutations or generated outputs were produced by the handover task.

## 2026-09-28 — CR-390 Step 1 / Gate 2 coverage assessment complete

- Owner “start step 1 follow gates”; standard-MM and aggregator-MM account aliases supplied. Read-only source/image/live assessment only, no credentials reproduced in documentation.
- Canonical amendment: `impact/CR-390_MM_FAQ_COVERAGE_GATE2_2026_09_28.md`. All 70 FAQs / 237 existing scene groups reconciled: **34 blocked as written, 36 partial; no external acceptance**. 50 original PNGs / 42 distinct hashes, NOT the historical 40-valid claim.
- Live reads confirmed Party empty; Premium 122; Active Menu = Local Settings Normal/Premium buttons / Save Configuration. Aggregator 108, add-ons 10, Main Brand variations empty; other-brand data unverified.
- Recovery risk upgraded CRITICAL for unsafe selectors, immediate import/write behavior and financial/stock consequences. OD-390-16…22 open; original source, capture tooling, FAQ scripts/mappings, PNGs, env/dependencies unchanged.
- Step 1 COMPLETE / OWNER REVIEW, **Gate 3 NOT STARTED**, no new Gate 4 GO. Parent Gate 5A generated-PDF milestone preserved; no QA/owner acceptance invented.
- Handover: `handover/SESSION_HANDOVER_2026_09_28_CR390_STEP1_GATE2_REVIEW.md`. Evidence: `evidence/CR-390/GATE2_2026_09_28/READ_ONLY_EVIDENCE.md`. Current next steps in `ROADMAP.md`.
- Documentation integrity verification **30/30 PASS**; protected hashes and registry gate separation checked. This is not independent application QA or external 70-FAQ acceptance. Older generated dashboard snapshot lacks CR-390; canonical registry/control records updated, no broad snapshot regeneration.
- Verification limitation: workspace JavaScript lint check could not complete due to a linter-engine error. No code/config/dependency repair authorized or attempted; documented separately from passed planning checks.

## 2026-09-28 — CR-390 owner decisions accepted; menu sources amended

- Owner verbatim: “All recommended but use normal menu from palm house and aggregator menu from kunafa while switching menu u can use premium from palm house”.
- OD-390-16…22 **LOCKED FOR PLANNING**. Palm House Normal for standard MM; Kunafa Mahal Aggregator for aggregator MM; Palm House Premium for switching/comparison only. Prior Party-setup recommendation superseded; no Party seeding/examples.
- Other recommendations accepted: approved disposable data, narration aligned with actual app, accurate aggregator scope, supported downstream claims, sufficient screenshots, privacy/repo-only working files.
- Decisions recorded in canonical assessment/registry/control/handover. No original script rewrite, implementation plan, capture, live login/data operation or code change in this follow-up. All-70 external acceptance remains outstanding.
- **Next:** await separate Step 2 / Gate 3 instruction. Future record IDs/actions/cleanup require the detailed plan and Gate 4 GO; decision acceptance does not authorize mutations.
- Follow-up owner instruction “first update all docs and deecsions” completed: synchronized current assessment/intake/registry/control/sprint/evidence/ownership/gaps/pipeline status/handovers/PRD/ROADMAP; historical notices superseded explicitly, original narration/mappings/assets preserved. **23/23 decision-sync checks PASS**; protected fingerprints unchanged. Gate 3 remains NOT STARTED.

## 2026-09-28 — CR-390 presentation-ready handover; await Step 2

- Owner requested a handover for the next agent to present the complete plan, explain Step 1 work, then ask permission for Step 2.
- Created `handover/SESSION_HANDOVER_2026_09_28_CR390_PRESENT_PLAN_AWAIT_STEP2.md`: full agreed sequence, existing tooling/artifacts, all-70 assessment/findings, accepted OD-390-16…22/menu choices, verification/credential limits, source references and explicit presentation/ask/wait script.
- Clearly distinguishes the overall agreed approach from the **detailed Gate 3 plan, which is NOT yet written**. No new capture list, narration rewrite, verification matrix, code, live probe, data changes or video work.
- Updated current discovery pointers without changing parent status/gate/sprint or approved decisions. **Next agent must present first, ask for Step 2 ONLY, and wait.**
- Handover verification **24/24 PASS**: references/pointers, complete accepted decision set, explicit ask-and-wait boundary, unchanged protected hashes, secret-pattern check and PRD length. No Gate 3 or implementation started.

## 2026-09-28 — CR-390 Step 2 / Gate 3 plan draft written

- Owner “begin step 2”, after choosing Planning with “donot jump gates”. Plan amendment written in existing `plans/CR-390_IMPLEMENTATION_PLAN.md`; foundation retained as historical.
- New `plans/CR-390_MM_RECOVERY_EVIDENCE_SPEC.md`: all-70 ordered evidence/correction chains, original script anchors, disposable data aliases and current request/mutation inventory; no executable capture manifest or narration rewrite.
- 8 proposed edit groups / 5 existing + 2 new tooling/test files, 34 future verification checks, T0–T6 sequence, scope/risk/permission/cleanup and registry checklist. No code/API/source asset/env/capture/live/business-data change.
- Source and tooling hashes still match Step 1. Refined category-reorder full-vector scope, item filtered-vector scope, immediate stock/add-on/import actions, local-setting context isolation and source-grounded selectors.
- OD-390-23/24/25 OPEN (category reorder scope, exact constrained FAQ adaptations, data readiness); OD-390-16…22/menu/video choices retained. **Gate 3 OPEN / OWNER REVIEW, not closed; no Gate 4 GO.**
- Ledger `evidence/CR-390/GATE3_2026_09_28/PLANNING_EVIDENCE.md`; handover `handover/SESSION_HANDOVER_2026_09_28_CR390_STEP2_GATE3_REVIEW.md`. Frontend .env current hash preserved despite differing from historical Step 1; credentials file absent, no guesses/login.
- Next: owner reviews open details and plan; separate scoped Gate 4 GO before implementation. All-70 external/owner acceptance still required before storyboard/translation/TTS/video; EM later.
- Final documentation/preservation checks **50/50 PASS**; 72 original binary evidence/deliverable files unchanged from entry commit, all 70 FAQ anchors verified. Initial wrong-heading assertion corrected to compare actual preserved foundation suffix; final suite rerun green. No application QA/capture/live requests. See Gate 3 ledger for method and limits.


## 2026-09-28 — CR-390 Gate 3 decisions 1a/2a; data walkthrough pending

- Owner verbatim: “1 a 2 a 3 take me through”. OD-390-23/24 LOCKED FOR PLANNING: category reorder gesture-only/no saved-result claim; truthful FAQ adaptations accepted with all 70 IDs retained and missing evidence still BLOCKED.
- OD-390-25 remains OPEN: explain owner-prepared data vs separately authorized read-only discovery. No option or login/discovery/data-write permission selected. Recommend inventorying existing examples first only if separately authorized, then ask for missing safe records individually.
- Plan/annex/current handover and decision/status pointers synchronized. No source, original narration/manifest/assets, environment, live/capture/business-data change. Gate 3 OPEN, no Gate 4 GO.

## 2026-09-28 — CR-390 option 3b accepted; detailed presentation handover

- Owner “Gate 3B plan is fine” accepts **OD-390-25 option 3b LOCKED FOR PLANNING**, read-only discovery first. This is not a new gate, Gate 3 closure or live-access/implementation GO. Earlier 1a/2a/menu/video choices retained.
- Created `handover/SESSION_HANDOVER_2026_09_28_CR390_OPTION3B_ACCEPTED_PRESENTATION.md`: original goal, prior foundation/Step 1 findings, this session's Step 2 work and decisions, evidence provenance, exact current stop, remaining P3B-1…4 execution approvals, safe inventory/output proposal and next-agent present/ask/wait instructions.
- Remaining approvals: read account/menu/brand scope; secure authorized access; minimal private output/privacy; Gate 3 scope review/closure and separate scoped Gate 4 GO. Do not require unknown demo IDs before the inventory intended to identify them; later write/capture/cleanup permits remain separate.
- Plan/annex/current registry/status/evidence pointers/PRD/ROADMAP synchronized. No source/tooling/original scripts/manifests/binary assets/env/dependency/business-data changes; no browser/API/discovery/capture/integration or application test performed.
- **Next agent presents first and waits. Gate 3 OPEN; no Gate 4 GO.** Handover checks: 58 initial passes plus required-reference recheck PASS (known missing credential prerequisite explicitly excluded); 59 conditions satisfied, 72 original binary assets unchanged. No discovery/live access or application QA. Details in the Gate 3 ledger.


## 2026-12-16 - CR-568 order alert system (web): retroactive registration + full gate flow
- Registered CR-568 (P1, HIGH, `Aggregator / Sockets`, `dec_sprint`, ALL / Abhishek). Code existed on branch `order-alert-dual-write` (remote `core`) before the ID; Code Reality FULL; Gate 4 GO retroactive, owner-directed. Web app only; backend consumed as a contract; Android out of scope.
- Scope: socket + FCM dual-write alerts, piggyback first-gesture unlock, one banner per event (8 s shared claim) with restaurant sequential order id, custom tone ring-until-accept with max time (30-1800 s, default 300), acting-device mute, cancel as banner-only, dashboard resume sync (visibility / focus / pageshow + ERROR reconnect + rehydrate), SW tray alert, `REACT_APP_DISABLE_FCM` test switch.
- Artifacts: intake amended, `impact/CR-568_IMPACT_ANALYSIS.md`, `plans/CR-568_IMPLEMENTATION_PLAN.md`, `handover/QA_HANDOVER_2026-12-16.md`, `handover/SESSION_HANDOVER_2026-12-16.md`; registry, `CR_REGISTRY.md`, `FILE_OWNERSHIP.md` synced; `// CR-568` markers in all 24 frontend files.
- EXIT GATE 5/5. Alert-related unit suites green after fixing the `SocketContext.test.jsx` mock (`getStatus`); build compiles; ESLint 0 errors. Pre-existing unrelated failure: `profileTransform.test.js` (`roomGstSlabs`, 3 tests).
- Status `GATE_5A_IMPLEMENTED`. QA (two real devices) and owner smoke pending. Nothing marked QA-passed or closed.

## 2026-12-16 - CR-568 addendum: origin-tagged acting-device mute (loophole removed)
- Replaced the 8 s timer / blanket acting-device mute with an origin tag: web sends `X-Origin-Device` (per tab); backend echoes `origin_device` on the `order_alert_${rid}` socket payload and FCM data; a tab mutes only alerts whose origin is itself. Empty origin (aggregator, scheduler) always rings; a second order one second later rings. Old backend (key absent) -> strict per-order fallback (no blanket window; exact `new_order` for Place in flight, 3 s max; failed request leaves no stamp).
- Backend (5 files, see brief): `api.php` order-alert-tone routes restored (had been wiped), `helpers.php`, `SendFirebaseNotificationJob.php`, `OrderController.php` (cancel carries real order id), `publish.js` relay forwards `origin_device`.
- 16 new unit tests PASS; related suites 12/12 suites, 112 tests PASS; ESLint 0 errors. QA (T19-T25) pending on real devices.

## 2026-12-16 - CR-568 addendum: order edit alert + sound-unlock banner
- Order edit (`item_added`) now reaches all staff devices: backend adds a socket `order-alert` and drops the station-role filter on the FCM; web treats `item_added` as a dual-write alert (one ring, one banner); the editing tab is muted via the origin tag.
- Red sound-unlock banner hidden on the login / logged-out screen and in the Android APK; hint text is browser specific (Chromium vs Firefox).
- 5 new unit tests; related suites 10/10 PASS (82 tests); ESLint clean; `php -l` clean. QA T26-T29 pending.

## 2026-12-19 - CR-071 role gating investigation (documentation only)
- Frozen: OQ-1 to OQ-13, conflicts C-01 to C-14, rule P-1, day lock N-01; decisions on OD-01 to OD-06, OD-10, OD-12 to OD-22, G-21, G-26, G-57. Notes parked: N-02 to N-07. Separate CRs noted: settings parity (OD-18), navigation clean-up (OD-22).
- Backend brief Q-1 to Q-19, A-1 to A-14 (14 new keys); printer discussion brief for the owner's team (Q-P1 to Q-P6). 50 review pages in `frontend/public/CR-071_*`.
- Pending (owner will take with the next agent): OD-08 part 2, OD-11 / G-14, OD-07, OD-09. No app code changed.
