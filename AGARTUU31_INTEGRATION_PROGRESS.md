# AGARTUU 31.0 · Integration

## Checkpoints (before integration)

| Ref | SHA |
|---|---|
| agartuu-16 | a9b35df4cf80b1d076fe650fbeae6c7793eac6c7 |
| agartuu-30-tests · PR 4 | e2d21adbe7ca2444f762c888ffc3bb8aa0a25578 |
| agartuu-30-3d · PR 3 | 98d5ac8663064175469bc53b308504aaae3361a3 |
| agartuu-staging · last live deployment before work | 1287eb40b2875380a6e7156488368bd967c5b519 |

- f90db21 brings in the question bank. 75c4bd6 integrates the second branch. Both histories are parents. No database migration.
- Resolved lab23.js and lab23-webgl.js by function. One optics bench and one hydrostatics rig, separate measurements and state, orbital filling and DNA instances, detailed cell structures, per-tissue cap colours with instanced plane tracing and chamber visibility, new construction guides, road and camera adjustments. Check the automatic joins in lab23-models.js, platform-upgrade.js and managed-practice17.js in browser tests.
- Actions 52823534233 failed at npm audit. Reproduced locally. e645ea8 moves ws 8.23.1 to 8.23.4. npm audit --omit=dev --audit-level=high reports zero.
- Local metadata check passed on 31 HTML pages and 14 redirects. WebKit download blocked locally (HTTP 403). Require CI browser verification before staging. No release confirmed here.
- Bank handoff per AGARTUU30_PDF_PROGRESS.md. 3000 active bilingual IDs, 12 archived. Resume at ort26-math-006. Unfinished scans 04-2 pp.17–18, 04-5 p.4, 05-3 pp.2 and 7, 06-6 p.8. 215-7 needs a readable copy.

## Joint validation, PR 5

- 8283e16 passed 354/354 local Node tests including PostgreSQL and both laboratory suites. Local release checks passed (mobile and desktop dashboard, KY/RU, short sessions, landmarks, lens). A disposable installed Chromium app upgraded from the simulated 27.0 worker and manifest retaining session and learner state.
- The additional solid-section check exposed missing geometry telemetry. Count triangulated solids and the individual filled cubic expansion tiles. Repeated the full split/turn/rejoin test for both cubes successfully. Tissue counts are independent.
- During a loaded local browser run, tutor72 exceeded ten seconds. It ranked the entire pool before first paint. Stream that same ranking across clicks without changing the batch API. Rerun browser and Node gates on the new head.
- Rechecked all six partial scan pages from their embedded images using enhanced contrast and KY/RU OCR. Missing edges and indistinct alternatives remain unresolved. No credit for incomplete originals. 45 remaining math-* keys checked in both languages. Move F clear of the edge on math-028 in the bank branch and pin keys.

## PR 5 merged · agartuu-31-bank starts at a19e119

- Tested integration head bfb641d864bc11a8cc0dbff803ab499b7ff27405. GitHub Actions 52975521853 passed on this SHA with the WebKit and Chromium gate. Local rerun passed 355/355 Node tests with isolated PostgreSQL, test:release31 and paired-audit30 (3000 active IDs per language, 12 archived). No local WebKit installation.
- GitHub merge a19e119c738fb02930ce4b99511d177854368bde on agartuu-16. Verified identical tree b034a6dee38171ffeea6e270b14d62fe9985736f. Both source commits are ancestors. Staging run 52977363637 starts from that merge. Inspect the staging and atlas-staging jobs independently. No changes to main.
- Local WebGL captures on the integrated code: 76/76 at 390, 820 and 1440. Additional tissue and geometry tests include split / rotate / rejoin, 0°, 45° and 90° and changed depth. Heart closed/open chamber region counts 41/38, 48/43 and 26/22 at the three tested views. These checks do not amount to clinical validation.
- Separate follow-up branch for content. Do not count its changes as deployed with a19e119.

## 31B · main practice

- Full local browser suite on the integration tree passed all 16 Chromium scripts, including 150 questions in both languages, auth, QR, subjects, olympiads and installed PWA. This includes local fixtures, not live student accounts.
- 98 additional existing bilingual IDs reviewed through quant-116, see docs/bank31.csv. Cumulative 471/2185 in the earlier queue, 1714 remaining. Next pending quant-120. This tracks individual work, separate from automated scans.
- Fixed labels and geometry on math-028, quant-004, quant-056 and quant-100. Clarified KY for quant-011, 056, 065, 114 and 115. Eight existing IDs changed. quant-049 retained for history, archived for duplicating math-038. New repair-008 uses digit reversal (14, 36, 58) and rotates separately from math-038. Main practice total remains 3000, archived 13.

## 31C · subject practice only

- Reviewed all 29 staged subject pairs. Biology 7, chemistry 4, physics 3, history 3, English 2, Kyrgyz 4 and Russian 6. Retained shared IDs, appended rows after existing indices and kept the three related pedigree questions out of the same attempt. Reused the eight distinct illustrations in ten questions. Separate from the 3000 main questions and from the 2185 review queue.
- Local 363/363 tests passed including PostgreSQL. Browser preview checked all 29 in KY/RU at 390, 820 and 1440. A biology practice attempt in both languages showed one family member, submitted and showed the diagram in review. Historical keys were reviewed on content, but external historical reference sites returned 403. Seek independent source confirmation before publication of this follow-up.

## 31D · saved answers and comparison diagrams

- First run of the merge pipeline 52977363637 stopped before deployment at browser-checkout22.cjs:83. The test could mistake the practice start POST for an answer confirmation. 0cd4a57 checks action, attempt ID and saved option before reloading, and retains the post-reload and score assertions. Three local Chromium passes. This stricter check is in the follow-up branch. Attempt 2 on the unchanged staging candidate started 17:27 UTC.
- Reviewed 43 more pending IDs through quant-232 (141 total this cycle, 514/2185 cumulatively, 1671 pending starting quant-233). Cross-checked already reviewed quant-158 too. The boat chart now describes cumulative path, not distance from shore. Placed the two ticks on triangle sides and moved B clear of the circle. Corrected 136, 139, 157, 158, 202, 204. Archive quant-229 (same square identity and sign as quant-015). Its replacement repair-009 uses the absolute difference of two squares and requires a strict inequality.
- Paired audit 3000 active / 14 archived, 39 pair overlap candidates and 311 numerical sequence flags for editorial review. No automatic promotion of unchecked material. Chromium KY/RU checks at 390/820/1440 passed for these records. Verified chart geometry, signs and keys independently in math31.test.cjs.

## 31E · cumulative review and replacements

- Full D run caught a repeated numeral in the RU explanation of repair-009. Corrected in 9b28dd0 and passed the six paired28 tests. No change to the answer.
- Reviewed another 26 pending IDs through quant-270 and the related quant-759. Cumulative 540/2185 (167 additional former pending IDs). Next quant-273. Three duplicate tasks archived with both editions and original IDs retained. Replace 236 and 759 with a six-term counterexample and an integer gap, and 251 with a coin invariant. Exhaustively checked reachable coin states and integer witnesses. Five existing corrections 234, 237, 245, 247 and 260, including cube labels and the two-line function composition that previously overflowed at all three widths.
- 3000 active / 17 archived. Browser recheck passed on 30 tasks in both languages and all three widths. Individual reviews are tracked in docs/bank31.csv and exclude rechecks of previous decisions. Unreadable source queue is unchanged. No original scan assets in Git.

## Staging live · 31F/G bank follow-up

- Render deployment dep-dcr95kh42hec73d40i50 became live 2026-12-31 17:38:15 UTC at a19e119c738fb02930ce4b99511d177854368bde. GitHub 52977363637 attempt 2 passed test and staging. The separate atlas-staging job failed at a stale Russian-only landmark assertion, so the aggregate run is red. The new bilingual readout also includes Latin and the location. 27e52a2 verifies every component and runs the public walkthrough and gallery separately against the actual deployed checkout. Check 53010452876 for its results.
- Release evidence from run 53010128335, artifact 18347882664. The published site returned AGARTUU 31.0, asset release a4411bb734f9c7d9 and the expected commit before and after capture. Real guest pages and exam setup on 390/820/1440, 3012 IDs each, 3000 active identical KY/RU IDs. No live sign-in. The mountain dashboard was captured only on isolated local test accounts.
- 31E full local suite passed 366/366. Reviewed 33 more pending IDs through quant-326 plus 449 and ten cases found by a layout sweep. This brings individual follow-up review to 200 (573/2185 including the earlier work), next quant-329. Twelve long formula layouts split into compact lines, one new identity sign for the all-variable expansion, one scale adjustment to the trapezoid, clarified two distinct songs. Retained 309, 774 and 835 in the archive and replaced with tournament parity, weighted elimination and sum of roots. KY/RU browser checks passed for 24 and 12 IDs at all three widths. 3000 active IDs and 20 archived in this branch, plus 29 reviewed subjects outside the main count. No release of the follow-up bank.

## 31H · deployment verified and private intake

- Both post-deploy checks in [53010452876](https://github.com/andrejmihail59-crypto/ort-math-lab/actions/runs/53010452876) passed. Guest walk artifact 18348098324 and gallery 18348327540. 76 scenes × 3 widths, 36 additional section views. Guest pages on the deployed SHA are in [53010128335](https://github.com/andrejmihail59-crypto/ort-math-lab/actions/runs/53010128335). This independent verification did not change the conclusion of the original failed atlas job. Only a sample was visually inspected.
- Full follow-up local suite at 5204be9 passed 367/367 including isolated PostgreSQL. Chromium DOM and overflow sweep covered the 1645 pending after 31E on both languages at 390/820/1440. Rechecked all 11 overflow cases after fixes. Layout checks do not count as individual editorial review.
- Run python3 tests/pdf_intake31.py. Use tools/pdf-intake31.py with --prior and a new --out outside Git for future batches. Rescanned 54 PDFs offline. All 542 page groups match the prior ledger by document and page, including 226 repeated occurrences (768 readable). New intake statuses are triage only. Ten pages of 215-7 remain locked. For progress keep using tools/page-progress28.py with the private directory. 34/38 distinct readable documents and 536/542 pages complete. OCR and contrast could not restore missing or blurred data on the six exceptions. Keep the source queue private. Resume at quant-329 for individual review.

## 31I · comparisons, sectors and number line

- 18 further pending reviews through quant-367. 218 new reviews, 591/2185 cumulative, 1594 pending. Improved KY/RU explanations, moved 120° clear of the cylinder arc, suppressed the hidden rear arc and fixed the open endpoint at −5. Visually checked the six drawings in the Chromium capture. Browser KY/RU 390/820/1440 clear, 25 focused tests passed, paired audit 3000 active in each edition. Next pending quant-372.

## 31J · coordinates, ratios and related skills

- 18 more pending IDs through quant-409 and the parallel cases quant-625 and 903. Verified the interval signs, possible ratios of whole fruit, 3D midpoint, rectangle diagonal and angle at its centre. Kept distinct skills but separated 384/625 and 392/903 in test selection. Chromium in two languages at all three widths, reviewed the contact sheet and passed 26 focused tests.
- 236 individual old IDs reviewed since the merge, including 8 archived with replacements. 609/2185 cumulative. Next quant-411. Pending by section A 254, B 217, C1 332, C2 141, D 240, E 392 = 1576. The paired scan still reports 39 analogy overlap candidates and 312 numerical sequence differences. These are review flags, not confirmed defects.

## 31K · duplicate powers

- Reviewed 17 old pairs through quant-448 plus quant-907. Cumulative 626/2185. Pending 1559 starting quant-450. The four drawings were inspected. Corrected coordinate wording in 423 and conditional probability in 434.
- quant-426 and math-074 used powers of seven with identical last digit and exponent class. quant-907 and quant-354 compared exactly the same pair of residues. Archived 426 and 907 and kept their identifiers. New tasks repair-016 (shortest repeated digit divisible by seven) and repair-017 (compare sums of alternating remainders) share a rotation group with their related tasks.
- The first check caught the order of 8 and 1 in the Russian explanation. Visual inspection also showed that the first column in 017 extended under the second column border despite no page overflow. Aligned explanations and shortened the series notation. 27 focused tests passed and both new items rechecked in Chromium at all three widths in both languages. Paired audit 3000 active and 22 archived.

## 31L · cell-level verification

- Run node tools/browser-columns31.cjs with the same Playwright settings as browser31.cjs. Unlike document width checks it measures the actual rendered text in each comparison cell. Fixed 140, 682, 690, 738, 744 and 1031 using a stacked fraction or logical line breaks. Pinned the algebra before/after and visually inspected the six rendered comparisons at 390 px. All 8052 checks (671 × 2 cells × 2 languages × 3 widths) pass. 28 focused tests passed. Browser-notation26 rendered 8447 KY and 6555 RU mathematical expressions across the wider catalogues with no parse failures. This is separate from verifying the maths.
- 4 additional pending records checked (682, 690, 738 and 744), plus rechecks of 140 and 1031 outside this count. Since the merge 257 former pending IDs reviewed, 247 retained, 10 archived with new replacements. Cumulative **630/2185**. **1555 pending** including A 241, B 209, C1 332, C2 141, D 240 and E 392. **Resume at ort26-quant-450**, skip IDs already recorded. 3000 active pairs in agartuu-31-bank and 22 archived. Remaining subject source corroboration and PDF exceptions unchanged. Bank branch separate, not deployed. Live branch agartuu-16 at a19e119.
