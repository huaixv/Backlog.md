---
id: BACK-1107
title: Normalize TUI mouse-wheel scrolling
status: Done
assignee:
  - '@huaixv'
created_date: '2026-12-22T08:10:25Z'
updated_date: '2026-12-22T08:22:43Z'
field_updated_at:
  status: '2026-12-22T08:22:43.137Z'
  content: '2026-12-22T08:22:43.138Z'
labels: []
dependencies: []
references:
  - src/ui/board.ts
  - src/ui/components/generic-list.ts
  - src/ui/task-viewer-with-search.ts
  - src/ui/components/task-composer.ts
modified_files:
  - src/ui/mouse-wheel.ts
  - src/ui/board.ts
  - src/ui/components/generic-list.ts
  - src/ui/components/task-composer.ts
  - src/ui/task-viewer-with-search.ts
  - src/test/tui-mouse-wheel.test.ts
  - src/test/tui-app-shell.test.ts
type: bug
ordinal: 680000
workflow_history:
  - at: '2026-12-22T08:10:26Z'
    status: In Progress
  - at: '2026-12-22T08:22:43Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3], dod: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Backlog.md 2.0.5 still advances two task rows or half a text pane per wheel report. Closely spaced reports from one wheel gesture compound that movement, making nearby tasks and text hard to follow. Port the previously validated normalization onto the current UI without restoring the obsolete mouse-reporting workaround.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Wheel input advances one logical task or three text display lines across the board, grouped lists, task details, task popups, and composer description.
- [x] #2 Same-direction reports within 30 ms coalesce, sustained input keeps moving, and direction reversals respond immediately.
- [x] #3 Wheel scrolling does not open tasks or scroll a nested viewport parent, and keyboard and click selection keep working.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 bun run check:types passes when TypeScript touched
- [x] #2 bun run check . passes when formatting/linting touched
- [x] #3 bun test (or scoped test) passes
- [x] #4 Type checks, Biome, relevant TUI regression tests, and SGR/X10 PTY comparisons pass.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Measure upstream 2.0.5, port wheel normalization to current widgets and board pointer handling, extend observable TUI regressions, compare bundled CLI PTY behavior, review and publish to the contributor fork.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified against upstream main 6225062e62bcf103819bba858c7f67daead99ac7 (2.0.5), neo-neo-bblessed 2.0.1, and Bun 1.5.0. One SGR report previously moved two tasks or 19 display lines; five reports 3 ms apart moved ten tasks or 95 lines. The rebuilt bundle now moves one task or three lines for single and five-report bursts in both SGR and X10, directly and through a dedicated tmux session. Sustained input continues moving and reversals respond immediately. Start the 30 ms window after rendering so a slow task-detail refresh cannot admit queued reports from one burst. Keep the upstream board activation and move-preview guards; omit the obsolete mouse-reporting workaround.

Validation: bun run check:types; bun run check; scoped isolated TUI suite (tui-mouse-wheel, tui-app-shell, tui-task-composer, board-tui-move, tui-ready-filter-pty): 139 passed, one skipped, zero failed. The skipped pre-existing ready-filter PTY check requires an unavailable tool; wheel behavior was independently exercised in real 160x48 PTYs. The board row regression failed before the port; the slow-refresh regression failed before the timing adjustment; both pass now. Actual composer and popup widgets each moved three lines, and the nested composer form stayed still. Code Hygiene found no issues in changed ranges. Initial fixture failures were caused by an unrelated empty /tmp/.git; a clean temporary root resolved them without changing source.

Limit: terminal reports do not identify physical wheel notches. The 30 ms heuristic can coalesce independently intended rapid same-direction notches. No hardware-notch equivalence is claimed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Normalize wheel movement to one logical item or three text lines, coalesce queued bursts after rendering, and preserve keyboard, clicks, board activation, and nested viewport behavior. Types, lint, 139 scoped TUI tests, direct/tmux SGR/X10 PTYs, and actual popup/composer checks pass; one existing tool-dependent test is skipped.
<!-- SECTION:FINAL_SUMMARY:END -->
