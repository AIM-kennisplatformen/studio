# 3. Quality attributes

Readers use Studio to explore a topic, assess the evidence behind an answer, and return to an investigation later. This chapter uses the characteristics and subcharacteristics of the ISO/IEC 25010:2023 product quality model to describe what makes those journeys dependable. Manual checks describe expected outcomes in a running Studio deployment. Automated checks describe the behavior covered by the repository's tests. [Functional overview](02-functional-overview.md) · [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html)

## Functional suitability — Functional correctness

A reader who changes the graph focus expects the next answer to reflect that choice. References give the reader a way to check which sources support the answer.

| Check | Expected outcome |
| --- | --- |
| **Manual.** Ask the same question at the root and under a literature category within a graph branch. | The focused answer reflects the selected branch and literature category. The root answer can draw from a broader set of sources. |
| **Manual.** Compare an answer with the retrieved passages, then try a question with no relevant evidence in the test collection. | Claims attributed to the literature can be traced through the references to supporting passages. When retrieval yields no relevant evidence, the answer says so. |
| **Automated.** Build a question from a selected focus and a source category named in the question. | The retrieval instructions include both classifications. Separate assertions check the requested citation format and the instruction to list only sources used in the answer. |
| **Automated.** Save a manual title and check whether it is eligible for automatic renaming. | Saving a manual title marks it as overwritten and later automatic title generation skips it. |

The prompt tests exercise the instructions supplied to the model. The session tests cover manual title changes. The manual checks cover how the configured retrieval service and model behave together. [Prompt tests](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_question_prompts.py) · [Graph classification mapping](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/graph.py) · [Session tests](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_sessions_endpoint.py) · [Title generation tests](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_chat_session_persistence.py)

## Performance efficiency — Time behaviour

A reader needs to see that Studio received their question while it searches for evidence and prepares a response. Streaming lets them start reading while the rest of the answer arrives.

| Check | Expected outcome |
| --- | --- |
| **Manual.** Submit a question that produces a multi-part response. Record the time from submission to the first visible answer text and to completion. | Studio shows a waiting state, displays the answer in successive updates, and makes the input available for a follow-up when the answer finishes. The two measurements capture the wait for the first text and the full answer. |

[Chat display](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/components/chatwindow/chat/Messages.jsx) · [Streaming client](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/data/chatWebsocket.js)

## Reliability — Recoverability

A saved conversation lets a reader return to earlier questions and answers. The durable transcript and the state used to coordinate an active conversation have different lifetimes. After a backend restart the transcript can be reopened, while the in-memory graph dialogue and repeat-question context are reset. [Data lifecycle](09-data.md) · [Restart behavior](12-operation-support.md)

| Check | Expected outcome |
| --- | --- |
| **Manual.** Finish an exchange, restart the backend, sign in if prompted, and reopen the saved chat. | The saved messages appear in order and the reader can continue the conversation. |
| **Automated.** Retrieve an owned conversation and exercise the chat message write path with test stores. | Session retrieval returns the conversation and its messages. New messages go to the durable store and the short-lived history under the same chat ID. |

Message storage and the session count update are separate operations. A failure writing short-lived history can leave the durable message present with the count still unchanged. The recovery check above starts from a completed exchange. [Chat persistence tests](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_chat_session_persistence.py) · [Session tests](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_sessions_endpoint.py) · [Message write path](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py)

## Security — Authenticity and confidentiality

Saved conversations belong to the signed-in user. Studio uses that identity to open the chat connection and scope access to saved sessions.

| Check | Expected outcome |
| --- | --- |
| **Manual.** Open Studio in a signed-out browser and then complete sign-in. | Studio directs the reader to sign in and opens the workspace with the resulting application session. The chat connection requires an authenticated session. |
| **Automated.** Check identity with and without a signed-in user, and request a different user's saved chat using a test store. | Studio returns the signed-in user's identity when available and returns an unauthorized status without it. A different user's chat returns 404 with no transcript. |

[Authentication tests](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_auth_endpoint.py) · [Session ownership tests](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_sessions_endpoint.py) · [Chat connection handler](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py)

## Maintainability — Analysability

With Langfuse configured, operators can inspect a question and its selected focus when investigating an unexpected answer. Answer traces carry the saved chat ID. Connection events and UI feedback use the connection ID, so a single investigation can involve both identifiers. [Operation and support](12-operation-support.md)

| Check | Expected outcome |
| --- | --- |
| **Manual.** Submit a question at a selected graph node and locate its trace. | The trace identifies the reader, saved conversation, question, and selected focus. |
| **Automated.** Record a chat connection opening and closing. | A trace is associated with the connection while it is active and the association is cleared on disconnect. |

[Chat tracing](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py) · [Connection logging test](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_session_logging.py)

## Validation limits

The repository tests cover prompt construction and selected server behavior. Running the manual checks requires a configured identity provider, literature service, model, and, for trace inspection, Langfuse. Answer quality across the literature collection, production response times and availability, and recovery after an interrupted exchange require separate measurements or tests.
