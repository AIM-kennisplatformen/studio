# 4. Constraints

## Technology constraints

| Constraint | Effect on the design |
| --- | --- |
| Studio must work on Windows, macOS, and Linux. | Required dependencies and setup steps must be available on each platform. |

## Third-party dependencies

| Dependency | Constraint | Effect on the design |
| --- | --- | --- |
| Environment | Studio must be able to integrate with different knowledge bases depending on the environment. | Configure an MCP server for each environment. |
| LLM provider | Studio may use only LLM providers approved by HAN. | Use an OpenAI-compatible hosting provider through Nebius. |
