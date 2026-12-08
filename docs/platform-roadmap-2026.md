# Maritime Law Platform — architecture and delivery plan

Status: proposed engineering roadmap (8 December 2026). This document is **not** a claim that the features below are deployed or production-ready.

## Scope and trust boundaries

The public site is a read-only maritime legal research and vessel-rule applicability tool. Retsinformation remains the authoritative source for Danish legal texts. The platform may eventually include other national/EU/international instruments, but metadata ingestion, full-text storage, embeddings, snippets, summaries and exports must each respect the source's separately verified rights. Never treat technical API access as a reuse licence.

**Never expose admin/write operations on the public web app.** In production, keep `ENABLE_ADMIN_API=false`; operator jobs should use the dedicated maintenance/CLI path and restricted database credentials. Do not silently substitute synthetic source data or simulated embeddings for production data.

## Verified code-level inventory (not live-server verification)

| Capability | Repository implementation | Public site status / release constraint |
|---|---|---|
| Danish source ingestion | `services/retsinformation/`, importer and discovery/backfill | Exists; scheduler frequency, completeness and running deployment require live verification |
| Legal versions and historical documents | importer repository and document routes | Exists; concurrent same-document and whole-job import safety must be tested before next rollout |
| Keyword, vector and hybrid search | `services/search/`, `services/embedding/` | Exists; actual index coverage and search relevance require live verification |
| Ship/rule applicability | `ApplicabilityPage.jsx`, `api/routes/applicability.py` | Public page exists; review the data coverage and approved-rule inventory |
| Vessel applicability 2.0 | `api/routes/vessel_applicability.py` under `/v1` | API exists; avoid claiming full frontend integration before checking consumers |
| Geographic applicability | `MapPage.jsx`, conditional router, `GEOGRAPHY_ENABLED` / `VITE_GEOGRAPHY_ENABLED` | Experimental, **disabled by default**; rights revocation geographic cleanup is a release blocker |
| Rights-aware international catalogue | international catalogue router and `RightsService` | Flag-gated; enable only with source-specific rights evidence, tests and reviewed UI |
| Operations and import controls | CLI/maintenance container, optionally protected admin API | Must remain separate from public website; no public admin login needed |

## Target component boundaries

```mermaid
flowchart TD
    SOURCES["Official sources: Retsinformation; approved international metadata"] --> RIGHTS["Source adapters and rights checks"]
    RIGHTS --> DISCOVERY["Discovery / ingestion / validation"]
    DISCOVERY --> VERSIONS["Versioned PostgreSQL legal corpus"]
    VERSIONS --> INDEX["Paragraph parsing / lexical + vector indexing"]
    INDEX --> SEARCH["Read-only hybrid search API"]
    VERSIONS --> RULES["Human-reviewed applicability rules"]
    RULES --> VESSEL["Vessel applicability API"]
    VERSIONS --> GEO["Geographic detection + human review (gated)"]
    VERSIONS --> CATALOGUE["Rights-aware source catalogue (gated)"]
    SEARCH --> UI["Public research UI"]
    VESSEL --> UI
    GEO --> UI
    CATALOGUE --> UI
    OPS["Restricted CLI / maintenance jobs"] --> DISCOVERY
    OPS --> RULES
    OPS --> GEO
```

This diagram is the **target conceptual architecture**. GitDiagram's generated picture is a code map, not a deployment/availability guarantee.

## Priority and acceptance gates

### P0 — data correctness and dependable production deployment

1. Resolve the open concurrent-import issue: transaction-level version serialization, re-read after lock, repeated equivalent imports become no-ops; prevent overlapping whole-import jobs. Run PostgreSQL concurrency regression tests.
2. Audit production deployment independently: commit SHA, Docker Compose services, read-only API routing, permissions, migrations, backup/restore test, health checks, scheduled ingestion, index coverage and error logs.
3. Demonstrate a full repeatable pipeline: discovery → import → durable version → indexing → search → official link. Record source timestamps and actual outcomes.
4. Keep production read-only; no public write endpoints, no silent fallback to test fixtures and no default credentials.

### P1 — complete existing public features

1. Verify and reconcile the existing ship assessment frontend with both applicability APIs. Surface only reviewed rules; show matched facts, missing facts, evidence, applicability date and official citations. Do not present uncertain rules as definite.
2. Add clear corpus freshness and status metadata to public research views, sourced from safe read-only endpoints rather than internal admin telemetry.
3. Improve document version comparisons, source provenance and visible notice when a document is superseded; retain historical access and link to authoritative source.
4. Define acceptance tests for Danish queries (lexical, semantic, legal citation, ships, geography terms) and keyboard/mobile accessibility.

### P2 — geography, gated release

1. Resolve the existing rights-revocation issue by deleting or irreversibly blocking geographic relations, detection runs, review queues and stored excerpts for affected documents.
2. Add rights-revocation regression tests across all geographic outputs, cached responses and indexing paths.
3. Validate legal geographic scopes separately from approximate display markers. Do not use the map for navigation or to decide whether a ship's coordinates lie inside a legal boundary.
4. Only after these gates, enable backend and frontend flags together in staging, review results and consider production release.

### P3 — international catalogue, gated release

1. Define per-source authoritative identifiers and provenance for IMO, EU, EMSA and flag-state sources.
2. Validate permissions separately for fetch, store, index, display, snippet, embed, summarize, cache and export.
3. Where permissions are absent, show permitted metadata and official external links only.
4. Implement a source-labelled public catalogue UI without mixing non-binding guidance into binding legislation.

## Implementation rules

- Changes should be incremental, each through a focused PR with tests and rollback instructions.
- No migration that destroys versions, embeddings or rights evidence without a verified backup and rollback.
- Do not enable feature flags automatically as a side effect of a frontend redesign.
- Public endpoint responses must reveal legal provenance and distinguish human review from automated matching.
- Test against a real PostgreSQL service before promotion to production; a local SQLite pass alone is insufficient.
- Track repository state and deployment state separately; merging a PR does not deploy the running server.

## Suggested first delivery PRs

1. Concurrent-import locks and PostgreSQL regression coverage.
2. Public read-only data freshness / source-provenance UX.
3. Vessel applicability API/frontend contract tests and rule transparency.
4. Geography rights-revocation purge and regression tests.
5. International catalogue metadata-only pilot and legal rights review.

## Revised vessel research scope — 8 December 2026

No commercial vessel-data API, AIS integration, ship registry ingestion or mandatory vessel identity. The system is self-hosted, free to use, and should use open-source dependencies and permitted source data. The public UI uses selectable vessel families and subtype labels, exact statutory measurements, flag, operating area and construction dates. Labels are navigation aids, not universal statutory definitions. Rules must use the exact legal wording, measurement definition, operator, temporal scope and exceptions, with an approved source reference. Never infer a tonnage or keel date from a vessel type. Missing fields remain unknown; no legal result may be inferred from absence of a reviewed rule. The current backend requires a profile label, supplied by the UI from the selected type when no name is entered. Rule-specific subtype vocabulary and legal coverage must be reviewed before deployment. No AI assistant.
