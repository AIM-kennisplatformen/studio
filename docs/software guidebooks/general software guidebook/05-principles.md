# 5. Principles

These principles guide changes to Studio's chat, graph navigation, and service integrations.

## Access and evidence

| Principle | Why it matters | In practice |
| --- | --- | --- |
| Use the same signed-in identity across the workspace. | A reader expects chat history and live responses to belong to the same account. | Bind HTTP and chat connections to the authenticated user. Check ownership when loading or changing a saved conversation. [Authentication](07-external-interfaces.md#authentik) · [Session routes](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/sessions.py) |
| Keep answers traceable to their sources. | Readers use references to judge whether the evidence supports an answer. | Carry the source's reference into the answer and connect each citation to the claim it supports. Include the sources actually used. [Citation instructions](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/config.py) · [Functional correctness](03-quality-attributes.md#functional-suitability--functional-correctness) |
| Make only claims the retrieved evidence supports. | A reader may rely on the answer when comparing approaches or deciding what to investigate next. | Ask the model to ground its answer in the retrieved passages and say when the search yields no relevant evidence. [Question prompts](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/config.py) |

## User choices

| Principle | Why it matters | In practice |
| --- | --- | --- |
| Let the reader direct the investigation. | Selecting a node is a choice about which evidence to explore. | Use the selected node to focus the next question. When the reader changes focus, let them ask a new question or confirm that they want to repeat the previous one. [Chat and graph journeys](02-functional-overview.md#use-the-chat-and-graph) · [Selection handling](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py) |
| Preserve conversation names chosen by the reader. | A manually chosen title helps the reader find the investigation again. | Keep that name when automatic title generation runs. [Session management](02-functional-overview.md#session-management) · [Title generation tests](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_chat_session_persistence.py) |

## Environment configuration

| Principle | Why it matters | In practice |
| --- | --- | --- |
| Configure retrieval for the environment. | Different environments connect to different knowledge bases. | Select the environment's MCP server through configuration. Supply any required bearer token through local configuration outside Git and the release image. [Constraints](04-constraints.md#third-party-dependencies) · [MCP configuration](11-deployment.md#mcp-credentials) |
