# Requirements: Convert Superpowers storefront plans to AI-DLC plans

## Intent Analysis

The user wants the Superpowers plan `2026-12-01-multi-tenant-bricqer-storefront.md` (found one folder up in `avbricks-vue3`) turned into AI-DLC plans in this repository. Only material relevant to this project is converted; material that belongs to the `avbricks-vue3` app is not copied. The design specification was copied into this project at `.superpowers/2026-12-01-multi-tenant-bricqer-storefront-design.md` and is used as supporting source [Q4]. The reverse-engineering findings show this repository already implements much of the source plan, so the converted plan covers outstanding work only [Q2].

## Functional Requirements

- **FR1** Source scope: convert only the content of the implementation plan and its design specification that is relevant to `avbricks-storefront`. [desc] [Q4]
  - **FR1.1** Exclude content that is specific to the `avbricks-vue3` app, including its path layout and the Lambda/DynamoDB architecture. [desc]
  - **FR1.2** Use the design specification only to inform and cross-check the implementation plan; do not turn its research references into work items. [Q4]
- **FR2** Output location and form: produce the converted plan as a reusable AI-DLC plan inside this project, not only as artifacts of the `storefront-plans` intent. [Q1]
  - **FR2.1** Store the plan in this repository under a path that does not collide with application code or the `aidlc/` record. [assumption]
  - **FR2.2** Organise the plan into ordered work items that each state goal, affected paths, prerequisites and verification, preserving the source task structure where it still applies. [desc]
- **FR3** Existing work: include only gaps and outstanding work and omit work already implemented. [Q2]
  - **FR3.1** Decide gap versus implemented by comparing each source task with the reverse-engineering artifacts (`business-overview.md`, `architecture.md`, `code-structure.md`) and the repository itself. [Q2]
  - **FR3.2** List each omitted source item with a one-line reason so that the omission is reviewable. [assumption]
- **FR4** Bricqer integration: include the connector and order flow as deferred work. [Q3]
  - **FR4.1** State Bricqer's written onboarding approval and API contract as explicit prerequisites that must be met before work starts. [Q3]
  - **FR4.2** Keep payment capture and order placement gated on the contract and on a separate payment-provider decision. [Q3] [source: plan Task 5]
- **FR5** Constraint carry-over: restate the plan's global constraints and review focus in the converted plan where they still apply to this repository (tenant isolation, no client-supplied tenant authority, licensed catalog sources only, no semicolons). [source: plan Global Constraints]
- **FR6** Correct stale source details: replace the source plan's destination path (`avbricks-vue3\storefront`) with this repository, and note that the root README status sentence is behind the implementation. [desc] [source: business-overview.md]

## Non-Functional Requirements

- **NFR1** Traceability: every work item in the converted plan cites the source plan task or design section it came from. [source: inception rules]
- **NFR2** Testability: every work item has a verification step with a concrete pass/fail check. [source: inception rules]
- **NFR3** Safety: converted content contains no credentials, secrets or real environment values. [source: AGENTS.md]
- **NFR4** Convention: any generated Markdown follows the repository's existing documentation style, and no emojis are used. [source: AGENTS.md]

## Constraints

- Do not modify `avbricks-vue3` or any file outside this repository. [desc]
- Application code is not changed in this intent; the output is plan documentation only. [assumption]
- Express scope: Minimal depth and test strategy. [scope]

## Assumptions

- The reusable plan is project documentation, not a new scope definition under `.aidlc/scopes/`, because the request says "plans" and not a new workflow scope. [assumption]
- Source tasks 1 to 4 are largely implemented according to the reverse-engineering findings; the repository check in FR3.1 confirms this and decides what remains. [assumption]
- The research notes `docs/research/*.md` referenced by the source plan stay in `avbricks-vue3` and are cited, not copied. [assumption]

## Out of Scope

- Implementing any outstanding task from the converted plan.
- Choosing a payment provider, hosting, production domains, tax, shipping or tenant fees.
- Copying other Superpowers plans that relate only to `avbricks-vue3`.

## Open Questions

- Which exact directory should hold the reusable plan? Proposed default: `docs/plans/`. To be settled at the next stage.

## Sources

- `[desc]` Initial description: request to move relevant Superpowers plans into this project as AI-DLC plans.
- `[scope]` Workflow-selected scope: express.
- `[Q1]` A. Reusable AI-DLC scope plan in this project.
- `[Q2]` A. Include only gaps and outstanding work.
- `[Q3]` A. Include Bricqer as deferred work with explicit prerequisites.
- `[Q4]` X. Design specification copied to `.superpowers/2026-12-01-multi-tenant-bricqer-storefront-design.md`.
- `.superpowers/2026-12-01-multi-tenant-bricqer-storefront.md` and the design specification above.
- `aidlc/spaces/default/codekb/avbricks-storefront/` reverse-engineering artifacts.

## Assumptions & Open Questions

- See Assumptions and Open Questions above; the plan directory is the only unresolved item.
