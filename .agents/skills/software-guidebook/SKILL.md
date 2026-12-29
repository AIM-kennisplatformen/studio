---
name: software-guidebook
description: Maintain the Software Guidebook whenever a task requires a guidebook edit, directly or as a consequence of code review, implementation, or documentation correction. Update affected pages, diagrams, ADRs, and navigation together using repository and human evidence.
---

# Software Guidebook

Maintain a lightweight product guide that helps developers understand the system and explore its code. Add the maps, significant behavior, evidenced rationale, and practical navigation that a reader would otherwise have to reconstruct. Use Simon Brown's guidebook approach and the repository's existing chapter structure.

Keep a passage or diagram when it gives a reader insight that takes more than a straightforward code lookup, or leads them quickly to the right source.

## Workflow

1. Locate the guidebook and read the requested material, relevant nearby pages, and working-tree changes. Identify all pages, diagram sources, ADRs, and navigation affected by the task. Integrate with pre-existing edits and preserve their intent. Use the existing location, normally `docs/software-guidebook/`.
2. Read the corresponding [chapter prompts](#chapter-prompts) for the affected topics. Research the relevant code, configuration, tests, and history. Consult relevant GitHub evidence through the repository's issue-tracker workflow when available. Separate current implementation, agreed requirements, proposed work, and historical decisions.
3. Edit the supported material directly across the requested affected files in one pass. Keep each fact in its canonical location and link to it from other pages. Update chapter navigation and diagram references when files or entry points change. Carry on with supported edits when an explanation or external source is unavailable.
4. Verify the resulting diff against the implementation and cited evidence. Check links, diagram relationships and rendered layout, then run the documentation build and targeted formatting supported by the repository. Preserve surrounding edits and stay within the requested task.
5. Report the changed files, validation results, and any remaining evidence gaps. Identify the specific explanation a human would need to supply after completing the supported changes.

## Evidence and decisions

Code and tests establish the current choice, behavior, and observable effects. A possible benefit of the implementation is not evidence that the team chose it for that reason.

Never invent or define alternatives considered, decision reasons, trade-off deliberations, or historical intent. Record these only when separately supported by cited human or project evidence, such as a user statement, accepted ADR, issue discussion, or documented evaluation. Attribute direct session statements clearly. A commit's implementation diff proves the change, while a rationale claim needs supporting text or human evidence.

When rationale or considered alternatives lack evidence, mark the relevant information as unknown and report the gap. A repository ADR template supplies structure only. It cannot supply missing decision history, and its fields do not justify inventing content.

Preserve earlier ADRs as historical records. When an existing decision needs to be superseded or supplemented, add a new linked record with its scope, evidence, and relationship to the earlier record made explicit in the decision log. Keep the current architecture description and index aligned. Use the established ADR naming and format where applicable, omitting unsupported template material.

## Content and navigation

- Prioritize system context, architecture diagrams, significant responsibilities and interactions, behavior spread across modules, and practical entry points. Cross-store publication, interruption, authorization, and recovery boundaries may warrant explanation when they matter to the task.
- Explain consequential details at the level readers need to work on the product. Link to exact source locations, API contracts, schemas, configuration, tests, and canonical setup or runbook instructions for detail that is easy to look up there.
- Keep product documentation current across change streams. Reference issues for evidence or active work when they help the reader. A closed issue can remain useful evidence, while an obsolete task-status link can be removed.
- Write concise prose, diagrams, and tables where they answer a reader's question. Use evidence-based FAQs for recurring questions when helpful. Keep headings and structure proportional to the actual material.
- Read [C4 and PlantUML diagram guidance](references/c4-plantuml.md) when adding or changing diagrams. Use PlantUML with the repository's diagram sources, mdBook includes, and source-view convention.

If the local `documenting-software-architecture.pdf` is available, chapter 2 explains Brown's supplementary product guide and chapter 15 explains the decision log. Consult the relevant chapter intent when needed. The PDF is optional reference material, and the chapter prompts below carry the guidance needed to use this skill.

## Chapter prompts

Read only the prompts relevant to the affected pages. They guide content selection and impose no chapter checklist or fixed output template. External Interfaces and the index follow the repository's existing organization. Place development-environment guidance in the established practical chapter or link to its canonical instructions.

| Page                          | Prompt                                                                                        |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| `00-index.md`                 | [Orientation and navigation](references/sections/00-index.md)                                 |
| `01-context.md`               | [Purpose, people, and system landscape](references/sections/01-context.md)                    |
| `02-functional-overview.md`   | [Major capabilities and user journeys](references/sections/02-functional-overview.md)         |
| `03-quality-attributes.md`    | [Significant quality goals and evidence](references/sections/03-quality-attributes.md)        |
| `04-constraints.md`           | [Imposed limits and architectural implications](references/sections/04-constraints.md)        |
| `05-principles.md`            | [Agreed guidance for consistent design](references/sections/05-principles.md)                 |
| `06-software-architecture.md` | [Structural maps and important interactions](references/sections/06-software-architecture.md) |
| `07-external-interfaces.md`   | [System boundaries and integration contracts](references/sections/07-external-interfaces.md)  |
| `08-code.md`                  | [Significant implementation patterns and entry points](references/sections/08-code.md)        |
| `09-data.md`                  | [Data meaning, ownership, and lifecycle](references/sections/09-data.md)                      |
| `10-infrastructure.md`        | [Runtime environment and infrastructure](references/sections/10-infrastructure.md)            |
| `11-deployment.md`            | [Mapping software to infrastructure](references/sections/11-deployment.md)                    |
| `12-operation-support.md`     | [Monitoring, diagnosis, and operation](references/sections/12-operation-support.md)           |
| `13-decision-log.md`          | [Evidenced decisions and their history](references/sections/13-decision-log.md)               |
