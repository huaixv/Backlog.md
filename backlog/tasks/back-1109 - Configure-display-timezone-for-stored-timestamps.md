---
id: BACK-1109
title: Configure display timezone for stored timestamps
status: Done
assignee:
  - '@huaixv'
created_date: '2026-12-22T11:08:55Z'
updated_date: '2026-12-22T11:50:02Z'
field_updated_at:
  status: '2026-12-22T11:50:02.989Z'
  content: '2026-12-22T11:50:02.989Z'
labels: []
dependencies: []
references:
  - https://github.com/MrLesk/Backlog.md/issues/1191
  - src/utils/utc-date-display.ts
  - src/web/components/StoredDate.tsx
modified_files:
  - ADVANCED-CONFIG.md
  - src/cli.ts
  - src/core/config-schema.ts
  - src/core/overview.ts
  - src/core/statistics-loader.ts
  - src/core/statistics-model.ts
  - src/core/statistics-tasks.ts
  - src/core/superproject-queries.ts
  - src/file-system/config-serialization.ts
  - src/file-system/operations.ts
  - src/formatters/task-plain-text.ts
  - src/server/browser-export.ts
  - src/server/index.ts
  - src/server/record-routes.ts
  - src/test/config-commands.test.ts
  - src/test/display-timezone.test.ts
  - src/test/server-hostname.test.ts
  - src/test/server-workspace-records.test.ts
  - src/test/web-display-timezone.test.tsx
  - src/test/web-statistics-studio.test.tsx
  - src/types/index.ts
  - src/ui/app-shell.ts
  - src/ui/board.ts
  - src/ui/superproject-tui.ts
  - src/ui/task-viewer-with-search.ts
  - src/utils/display-timezone.ts
  - src/utils/stored-date-display.ts
  - src/web/components/DecisionLog.tsx
  - src/web/components/DecisionReviewDrawer.tsx
  - src/web/components/DocumentationIndex.tsx
  - src/web/components/OverviewPrimitives.tsx
  - src/web/components/RecordInspectPanel.tsx
  - src/web/components/Settings.tsx
  - src/web/components/Statistics.tsx
  - src/web/components/StoredDate.tsx
  - src/web/components/WorkspaceOverview.tsx
  - src/web/components/WorkspaceRecords.tsx
  - src/web/contexts/ProjectContext.tsx
  - src/web/lib/api.ts
  - src/web/utils/date-display.ts
type: feature
ordinal: 680000
workflow_history:
  - at: '2026-12-22T11:08:55Z'
    status: In Progress
  - at: '2026-12-22T11:50:02Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3], dod: [1, 2, 3, 4, 5]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Stored task timestamps are UTC, but users reading work in another timezone need an explicit project display preference without changing stored instants. Port the opt-in BL2 behavior onto the current configuration and rendering model.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Optional display_timezone accepts UTC, local, or a valid IANA zone through YAML, CLI, and browser configuration, and survives configuration saves.
- [x] #2 Task plain output, terminal details and popups, and browser stored-date views use the configured timezone; terminal conversions identify their zone and workspace views use the owning project preference.
- [x] #3 With no preference, terminal UTC and browser-local behavior are preserved; date-only values, due dates, UTC hover values, relative browser dates, stored files, and JSON instants remain correct.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 bun run check:types passes when TypeScript touched
- [x] #2 bun run check . passes when formatting/linting touched
- [x] #3 bun test (or scoped test) passes
- [x] #4 Run types, formatting, and focused configuration, CLI, TUI, and browser checks, including a regression failing before the port.
- [x] #5 Verify compiled terminal rendering across zones and complete scoped readability and independent reviews.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add validated optional display_timezone to current configuration read/save and CLI/browser mutation boundaries.
2. Share the existing browser timestamp conversion and preserve its relative-date behavior; apply the project preference at terminal and browser rendering boundaries.
3. Verify fixed instants, midnight and daylight-saving cases, unchanged storage and date-only values, and owning-project configuration.
4. Build and inspect terminal/browser output, complete bounded reviews, and record the evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Ported the opt-in display_timezone preference to upstream 2.0.5 (6225062e). Shared validation covers YAML, CLI and browser saves; terminal and browser renderers use owning-project preferences. The existing browser date helper is shared with terminal formatting without changing stored timestamps, JSON instants, due dates or default zones.
Verification: 193 non-DOM tests across seven files and 28 serial browser tests across five files pass; types and lint pass. Seven compiled native PTY cases cover default/explicit UTC, viewer-local Singapore/New York, named zones and board detail. The config-command regression failed before the port and passes afterward. Independent cold simplicity and full-context complexity reviews have no remaining blockers. Code Hygiene touched-range findings were reviewed; existing initialization branches and idiomatic JSX were retained.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Adds optional UTC/local/IANA display timezone configuration across CLI, TUI and browser views, including workspace record ownership and relative browser dates. Keeps UTC storage, JSON instants, date-only values, due dates and existing default zones unchanged. Validated with 221 scoped tests, type/lint checks, seven compiled PTY captures and two independent reviews.
<!-- SECTION:FINAL_SUMMARY:END -->
