# ai

Docked AI Chat module for Event Model Diagram Maker. Chat with your live Event Model using local Hermes, OpenAI-compatible, Ollama, Anthropic, or Gemini backends. This directory is its own git repository inside `modules/ai/`.

## Optional Dependencies

- **Base (no optional modules needed)**: Answers questions about workflows, slices, lanes, cards, joins, and property flows via `get_ast`, `list_*`, `get_property_flow`.
- **`+Edit`** (`optionalDependencies: ["edit"]`): Unlocks live editing tools (`edit_add_slice`, `edit_add_card`, `edit_update_card`, `edit_set_joins`, `edit_add_map`, etc.). Applies edits directly into event-sourced history (undoable/forkable), with an optional **"Confirm before editing"** toggle in AI Settings.
- **`+Analyzer`** (`optionalDependencies: ["analyzer"]`): Unlocks `analyze_board` to diagnose and fix Information Correctness issues (`"No source for this data in the EMD"`).
- **`+MCP`** (`optionalDependencies: ["mcp"]`): Allows external agents (Hermes Gateway / Antigravity) to drive the live board over `modules/mcp/server.mjs` while you watch.

## Incorporate Hermes on This Machine

1. Enable Hermes's local OpenAI-compatible API server in `~/.hermes/.env`:

```env
API_SERVER_ENABLED=true
API_SERVER_KEY=change-me-local-dev
API_SERVER_CORS_ORIGINS=http://127.0.0.1:8123,http://localhost:8123
```

2. Register the EMD MCP server in `~/.hermes/config.yaml`:

```yaml
mcp_servers:
  emd:
    command: "node"
    args:
      - "/abs/path/to/event-model-diagram-maker/modules/mcp/server.mjs"
```

3. Run `hermes gateway` in a terminal, enable **AI Chat** in the board's Settings → Modules, and open the AI drawer from the top toolbar. Enter the matching `API_SERVER_KEY` in the AI Settings gear panel if authentication is enabled.

## Incorporate Antigravity

Add `modules/mcp/server.mjs` under `mcpServers` in your Antigravity `mcp_config.json`:

```json
{
  "mcpServers": {
    "emd": {
      "command": "node",
      "args": ["/abs/path/to/event-model-diagram-maker/modules/mcp/server.mjs"]
    }
  }
}
```

## Test

```bash
node --test modules/ai/test.mjs
```
