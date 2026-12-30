# Studio guidebook instructions

## Required use of Marijn Siebel's contributions

1. Read the relevant section of [Marijn's contribution archive](sources/guidebook-teammate-contributions.md) before drafting or revising one of the chapters below. The archive preserves the original patches and commit links. The chapter instructions index the material; they do not replace the source text.
2. Use Marijn's wording in the reader-facing guidebook wherever it fits. Change it only when needed for clarity, to follow his later revisions, or to match verified evidence and the chapter's scope. Use the latest wording for successive edits to the same passage; keep earlier edits and review comments in the archive and use them to interpret the revision, not as competing current descriptions. Attribute his product intent, examples, and targets to him and cite the source commits where applicable.
3. Check claims about current behaviour or deployment against current evidence. If a passage describes intended behaviour, an illustrative example, a historical design, or an unresolved question, label it accordingly instead of turning it into a current claim. If a contribution belongs in a different chapter, put it there and link to it from the original chapter. A link to the raw archive alone does not count as incorporating a contribution.
4. Before finishing, account for each contribution in the affected source sections. In the review notes, point to where it appears and explain each necessary departure with its reason and evidence. If you propose omitting any substantive contribution, ask the user about the specific passage and reason, then wait for explicit approval. Silence is not approval. An unverified claim or an inconvenient fit is not permission to drop it.

| Guidebook page | Required source and instructions |
| --- | --- |
| Index | [Index contributions](sources/guidebook-teammate-contributions.md#index) |
| Context | [Context instructions](01-context.md) |
| Functional overview | [Functional overview instructions](02-functional-overview.md) |
| Quality attributes | [Quality attributes instructions](03-quality-attributes.md) |

## What the index must say

- Keep the attribution to [Simon Brown's guidebook method](https://softwarearchitecturefordevelopers.com/). Use Marijn's rationale for a general knowledge-platform guidebook alongside guides for specific instances. The general guide describes shared modules. Each instance has a domain-specific graph model and data sources chosen for its context. Its guide describes those specifics and links back to the general guide wherever there is no difference. Use the [folder moves and SCEPA copy](sources/guidebook-teammate-contributions.md#folder-moves-and-the-scepa-copy) as provenance for the split, not as evidence that the historical copy is current.
- Include the AI authorship disclosure and describe the human review sequence from Marijn's revised index. Human stakeholders write Context and Functional Overview. A lead developer specialising in agentic AI uses these chapters and the codebase to generate and edit the first draft. The development team reviews and edits it before accepting it for the current application. Later AI-assisted updates keep the same human review. Describe this as the intended process wherever its use has not been verified.
