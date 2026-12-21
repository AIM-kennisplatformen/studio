# 7. External interfaces

Studio connects to external services for sign-in, literature retrieval, model generation, tracing, and general feedback.

## Authentik

Studio uses OAuth and OpenID Connect for sign-in and requests the `openid`, `email`, and `profile` scopes. Authentik redirects the browser back to Studio after sign-in. Studio exchanges the authorization code for tokens, stores the returned user information in the application session, and uses the OIDC subject to identify the owner of saved chats. Signing out clears the Studio session and redirects the browser to the configured Authentik logout URL. [Authentication implementation](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/auth.py) · [Callback registration](11-deployment.md)

## Literature MCP server

The deployment configures an MCP server for its knowledge base. The SCEPA endpoint is the checked-in default and requires a bearer token in its documented deployment. Studio instructs the agent to invoke `search_literature` with the question and any classifications derived from the selected graph focus and the user's wording. It expects passages and reference information in the results. The prompt asks the model to cite the returned `ieee_reference` for each source it uses and report when retrieval returns no relevant evidence. [Environment constraint](04-constraints.md#third-party-dependencies) · [MCP configuration](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/mcp_tools.json) · [Credential setup](11-deployment.md#mcp-credentials) · [Prompt contract](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/config.py)

## LLM provider

The backend connects to the configured OpenAI-compatible endpoint for literature-backed answers and conversation titles. The answer workflow uses the question, recent messages, and the passages returned by the literature tool. The backend streams generated answer text to the workspace. Conversation-title requests use the relevant chat messages in a separate call. [Provider constraint](04-constraints.md#third-party-dependencies) · [Agent setup](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/chat_util.py) · [Title generation](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L178-L197)

## Langfuse

When configured, Langfuse receives observations for answer generation, chat connections, and selected UI events such as answer feedback. Chat-turn traces can include the question, selected graph focus, and answer. Turn traces use the saved chat ID, while connection and UI events use the connection ID. [Chat tracing](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py) · [Connection logging](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/log_util.py) · [Operation and support](12-operation-support.md)

## Microsoft Forms

The workspace's **Give feedback** control opens a Microsoft Forms page in a separate browser tab. Users submit general product feedback through that form. [Feedback control](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/components/FeedbackButton.jsx)
