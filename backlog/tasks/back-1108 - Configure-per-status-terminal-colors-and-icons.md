---
id: BACK-1108
title: Configure per-status terminal colors and icons
status: Done
assignee:
  - '@huaixv'
created_date: '2026-12-22T08:51:22Z'
updated_date: '2026-12-22T09:28:59Z'
field_updated_at:
  content: '2026-12-22T09:28:59.657Z'
  status: '2026-12-22T09:28:59.657Z'
labels: []
dependencies: []
modified_files:
  - ADVANCED-CONFIG.md
  - src/cli.ts
  - src/core/config-schema.ts
  - src/core/superproject-queries.ts
  - src/file-system/config-serialization.ts
  - src/file-system/operations.ts
  - src/formatters/task-plain-text.ts
  - src/test/server-hostname.test.ts
  - src/test/status-styles.test.ts
  - src/test/tui-app-shell.test.ts
  - src/test/workspace-list.test.ts
  - src/types/index.ts
  - src/ui/app-shell.ts
  - src/ui/board.ts
  - src/ui/components/task-outline.ts
  - src/ui/status-icon.ts
  - src/ui/superproject-overview-model.ts
  - src/ui/superproject-tui.ts
  - src/ui/task-row.ts
  - src/ui/task-viewer-with-search.ts
  - src/ui/unified-view.ts
  - src/ui/views/milestones-view.ts
  - src/ui/views/overview-view.ts
  - src/utils/status-style.ts
ordinal: 680000
workflow_history:
  - at: '2026-12-22T08:51:22Z'
    status: In Progress
  - at: '2026-12-22T09:26:21Z'
    checked: {ac: [1, 2, 3], dod: [1, 2, 3]}
  - at: '2026-12-22T09:28:59Z'
    from: In Progress
    status: Done
    checked: {dod: [4, 5]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Allow custom workflow statuses to supply named terminal colors and icons through optional status_styles YAML. Apply overrides to existing terminal indicators and plain task icons while preserving workflow completion rules and browser configuration saves.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Optional status_styles validates named colors and icons, round-trips through config saves, is exposed by CLI config reads, and survives existing API config saves.
- [x] #2 Overrides appear on terminal board headings, list rows, details/popups, and overview; omitted fields retain built-in and completed-status defaults.
- [x] #3 Current completed-status semantics, normal keyboard/pointer actions, and default unconfigured rendering are preserved.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 bun run check:types passes when TypeScript touched
- [x] #2 bun run check . passes when formatting/linting touched
- [x] #3 bun test (or scoped test) passes
- [x] #4 Types, formatting/lint, relevant config/CLI/API/TUI tests, and synthetic real-PTY captures pass.
- [x] #5 Scoped reviews complete, the branch is verified in the contributor fork, and original history is recoverable before cleanup.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Validate and normalize status_styles at config boundaries; preserve YAML comments and unrelated settings; carry owning-project styles to existing terminal and plain-output formatters; verify default rendering, config/API persistence, workspace isolation, and rendered input flows; complete scoped reviews and publish the feature branch.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified against upstream main 6225062e62bcf103819bba858c7f67daead99ac7 (2.0.5). The config regression fails before implementation. Scoped config, filesystem, CLI, API, workspace, and TUI checks pass. Review regressions cover direct/aliased duplicate YAML status names and literal status headings with styles absent or configured. Own-project styles are retained in workspace reads and search previews. Types/lint and cold simplicity/full-context complexity reviews pass.

Published implementation eb5831203615e7ee215dbf59ee393e590e407779 on huaixv/Backlog.md branch tasks/back-1108-status-styles and verified its remote SHA. All original development branch histories are preserved in a verified complete Git bundle. A compiled build of the committed source passed 29 real-PTY cases: Kitty, tmux, ANSI and NO_COLOR across board/list/popup/detail/overview/milestone views, plus owning-project workspace overview/list/search previews.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added optional status_styles YAML validation and comment-preserving persistence, per-field fallback styles across existing terminal status indicators, owning-project workspace propagation, and configured icons in plain output. Config/FS/CLI/API/workspace/TUI suites passed 293 tests; after the final literal-heading fix, the full shell and pipe suites passed 49 tests. Types, lint, 29 compiled real-PTY cases, and scoped simplicity/complexity reviews pass. Direct/aliased duplicate YAML names and literal brace headings have regression coverage. The contributor branch is published and original history is recoverable.
<!-- SECTION:FINAL_SUMMARY:END -->
