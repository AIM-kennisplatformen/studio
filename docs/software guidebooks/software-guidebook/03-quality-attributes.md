# 3. Quality attributes

This chapter says how good Studio is meant to be, what has been measured and what has not. After reading it you can judge whether a change keeps a stated target, and you can see which qualities nobody has set a target for.

The scenarios come from [Marijn Siebel's contribution](../software-guidebook-instructions/sources/guidebook-teammate-contributions.md#quality-attributes) and his [quality ranking](../software-guidebook-instructions/sources/guidebook-teammate-contributions.md#context). He ranks usability first, responsiveness second, flexibility fourth and deployability fifth. The archive does not show his third goal. His measures are targets, not results. Each section keeps the target apart from what the repository shows today. Where a measure is only proposed, the text says so.

## Responsiveness

| | |
|---|---|
| Scenario | After a user sends a chat message, the answer begins to stream within 5 seconds and keeps updating until it is complete. |
| Measure | Time to first token under 5 seconds. It depends on the Model Provider. |
| Source | Marijn Siebel, July 2026. He raised an earlier figure of 2 seconds to 5. |
| Measured today | Nothing. No code, dashboard or report extracts the time to first token. The repository holds one timing statement: [issue 85](https://github.com/AIM-kennisplatformen/studio/issues/85) says a model change gave "speedups from 4-5s to 0.5 seconds" without naming the metric. Before it, users waited "10-30 seconds before we get an answer". |
| What is true | The Backend forwards each model chunk to the Web App as it arrives. The Web App shows "Thinking..." until the second model call of the turn starts, so early text can appear beside it. The agent may call the literature search before it writes any text, and issue 85 puts most of the delay in thinking and tool calls. Whether the target holds is unknown. |

An earlier draft had a second target: after a root answer, a topic click shows its answer instantly, measured as under 100 ms through prefetching. Marijn Siebel struck it out in July 2026 and marked prefetching "irrelevant". It is a rejected draft target, not a commitment. Studio computes no answer in advance, and a topic click shows no answer until the user asks ([D5](14-decision-log.md#d5-no-answers-ahead-of-the-question)).

## Usability

| | |
|---|---|
| Scenario | A user with no technical background and no domain expertise explores the graph and asks questions without training. |
| Measure | None given. The scenario states a criterion and no number. |
| Source | Marijn Siebel, July 2026. Usability is his first-ranked goal. |
| Measured today | No usability target exists, and no test result is in the repository. A questionnaire was built ([issue 74](https://github.com/AIM-kennisplatformen/studio/issues/74)) but its results are not stored here. |
| What is true | A user test at a SCEPA partner meeting led to changes. Users found the answers too academic ([issue 174](https://github.com/AIM-kennisplatformen/studio/issues/174)) and missed memory of earlier questions ([issue 180](https://github.com/AIM-kennisplatformen/studio/issues/180)). Both issues are closed. Onboarding tours ([issue 309](https://github.com/AIM-kennisplatformen/studio/issues/309)) are open and not merged. The layout assumes a wide screen. [Functional overview](02-functional-overview.md#limitations-users-notice) lists what users run into. |

## Deployability

| | |
|---|---|
| Scenario | Studio deploys as containers. Marijn Siebel first wrote "easy local and containerized deployment" and shortened it to containerised deployment. This chapter keeps the shorter form. |
| Measure | None given. |
| Measured today | Nothing. |
| What is true | Docker Compose starts the Web Server, Backend, Chat Database and Message Copy. CI does not build the images, so a broken image shows up only when someone builds it on the target machine. [Deployment](11-deployment.md) describes the rollout, and [Development environment](13-development-environment.md) lists what CI runs. |

## Flexibility of model provider

| | |
|---|---|
| Scenario | Studio works with different open-source model providers without code changes. Marijn Siebel narrowed this in July 2026. His earlier text named Ollama, OpenAI and Nebius. |
| Measure | None given. |
| Measured today | Nothing. |
| What is true | The desired property exists in form: host, model name and key are configuration, and the code names no provider. The combinations that work are not recorded. The only model the tracker names is `Qwen/Qwen3-30B-A3B-Instruct-2507` ([issue 85](https://github.com/AIM-kennisplatformen/studio/issues/85)). The prompts rely on the model calling the search tool with the right arguments, and [issue 103](https://github.com/AIM-kennisplatformen/studio/issues/103) shows one model failing at that. A new model needs a test with real questions. [D13](14-decision-log.md#d13-one-openai-compatible-model-endpoint) has the history. |

## Observability

| | |
|---|---|
| Scenario | Developers and researchers can trace model requests to understand performance and debug problems. Marijn Siebel changed "operations staff" to "developers and researchers". |
| Measure | None given for developers. For researchers see the next section. |
| What is true | Every chat turn becomes one Langfuse trace, with the agent's steps beneath it. Connecting and disconnecting are recorded as spans on a separate trace, and the finished response and a thumbs rating as events on it. The Backend writes other diagnostics as plain `print` lines. It sends no structured error to the browser, and a failed turn can end silently ([issue 277](https://github.com/AIM-kennisplatformen/studio/issues/277) is open). Only the Chat Database and Message Copy have health checks. [Operation and support](12-operation-and-support.md) says where to look. |

## Testability and researchability

| | |
|---|---|
| Scenario | Technical improvements to retrieval and answer accuracy can be tested and logged. Live user tests are easy to set up, monitor and analyse. |
| Priority | High, by Marijn Siebel. |
| Measures | Proposed, not agreed. He wrote three, and left "Implementation" as "???". |

The three proposed measures, and what the code shows for each:

1. Every model call is traceable in Langfuse. The agent runs inside the turn's trace. The calls that write session titles go to the model without a Langfuse callback, so those are not traced as far as the code shows.
2. User interface inputs are logged in Langfuse. Partly. See the next section.
3. Components are interchangeable: embedding model, model, tokenizer and knowledge graph. The model is configuration. Studio has no embedding model and no tokenizer, since embedding happens in the Literature Platform. The focus graph is a JSON file, but the topic-to-filter mapping lives in code, so a new graph needs a code change ([Code](08-code.md#recipes)).

Studio holds no evaluation results and no scripts that compare retrieval variants. The backend has 36 test cases in seven files. None covers streaming or the event endpoint. The Web App has no tests, and CI runs none. Setting up a live user test is not documented.

## Logging of user input

Studio logs this to Langfuse today:

- For each turn: the user's message, the selected topic, the answer and the model's steps. The user's `sub` and the chat session id are attached.
- Session start and end, tagged with the user and the socket id.
- After each finished answer: an event with the question, the answer's key, the selected topic and a timestamp.
- After a thumbs rating: an event with the message key and the rating.

Marijn Siebel proposed "user UI-inputs are logged in Langfuse" without saying which inputs. Two issues ask for more: [issue 150](https://github.com/AIM-kennisplatformen/studio/issues/150) wants the user's path through the graph, and [issue 153](https://github.com/AIM-kennisplatformen/studio/issues/153) wants session start and end. A pull request added node-click logging ([PR 186](https://github.com/AIM-kennisplatformen/studio/pull/186)), but the current Web App never sends that event, so clicks are not collected.

No consent request, notice to users or retention rule for this data was found in either repository. The tracker mentions GDPR only for deleting chat sessions ([issue 222](https://github.com/AIM-kennisplatformen/studio/issues/222)), and deleting a session does not delete its traces. This logging is therefore current behaviour, not an approved practice. Whether it meets the applicable rules is unknown. [Data](09-data.md#retention-and-deletion) holds the retention facts.

## Security

| | |
|---|---|
| Scenario | None in his archived patch, which leaves the Security scenario untouched. |
| Stated goals | [Issue 28](https://github.com/AIM-kennisplatformen/studio/issues/28) lists OAuth sign-in, HTTPS and secure cookies, rate limiting, session expiry and monitoring as mitigation goals. |
| What is true | Sign-in is mandatory, and Studio checks no role. Session endpoints return only the caller's own sessions. Socket.IO accepts only the configured Web App origin. The session cookie is not marked secure in code, although issue 28 ticks "secure cookie handling". The code falls back to checked-in development credentials for the Identity Provider when none is set, so set both explicitly in every environment. The code has no rate limiting. |

[External interfaces](07-external-interfaces.md) covers what leaves Studio.

## Qualities with no agreed target

Nobody has set a target for these. They are unresolved, not out of scope.

| Quality | What exists |
|---|---|
| Availability | No uptime target. A pull request says production "was down" for the third time before the move to Docker ([PR 141](https://github.com/AIM-kennisplatformen/studio/pull/141)). Compose restarts containers unless stopped. |
| Recovery | No recovery time and no failover. No backup of the Chat Database is made ([Data](09-data.md#backup)). |
| Capacity | No figures for users or turns. One Backend process holds per-user state in memory. The ten-message history, 24-hour copy expiry and 30-step agent limit are configuration, not targets. |
| Accessibility | No requirement and no test. [Issue 368](https://github.com/AIM-kennisplatformen/studio/issues/368), keyboard and touch access to node details, is open. |
| Browser support | No stated list and no browser tests. |
| UI translation | The interface is English and the language setting does nothing. Answers in other languages were handled by prompt changes after [issue 174](https://github.com/AIM-kennisplatformen/studio/issues/174). |

The only exclusions a source states come from Marijn Siebel's Context text: a mobile app, and export or reporting. He gives "web-first" and "interactive exploration" as reasons.

Previous: [Functional overview](02-functional-overview.md) · Next: [Constraints](04-constraints.md)
