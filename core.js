/**
 * Core prompt builder, dynamic tool definitions, provider adapters, and
 * Hermes / Antigravity setup snippet generator for the `ai` module.
 * Works identically in Node.js (CommonJS) and browser (<script>).
 */
(function (root) {
  const PROVIDERS = {
    hermes: {
      id: "hermes",
      label: "Hermes (Local Gateway)",
      format: "openai",
      endpoint: "http://127.0.0.1:8642/v1/chat/completions",
      model: "hermes-agent",
      requiresApiKey: false,
      supportsMcpOption: true,
    },
    local: {
      id: "local",
      label: "Local Model (Ollama)",
      format: "openai",
      endpoint: "http://127.0.0.1:11434/v1/chat/completions",
      model: "qwen2.5:7b",
      requiresApiKey: false,
      supportsMcpOption: false,
    },
    openai: {
      id: "openai",
      label: "OpenAI-Compatible",
      format: "openai",
      endpoint: "https://api.openai.com/v1/chat/completions",
      model: "gpt-4o-mini",
      requiresApiKey: true,
      supportsMcpOption: false,
    },
    ollama: {
      id: "ollama",
      label: "Ollama (Local)",
      format: "openai",
      endpoint: "http://127.0.0.1:11434/v1/chat/completions",
      model: "llama3.1",
      requiresApiKey: false,
      supportsMcpOption: false,
    },
    anthropic: {
      id: "anthropic",
      label: "Anthropic (Claude)",
      format: "anthropic",
      endpoint: "https://api.anthropic.com/v1/messages",
      model: "claude-sonnet-4-20250514",
      requiresApiKey: true,
      supportsMcpOption: false,
    },
    gemini: {
      id: "gemini",
      label: "Google Gemini",
      format: "gemini",
      endpoint: "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
      model: "gemini-2.5-flash",
      requiresApiKey: true,
      supportsMcpOption: false,
    },
  };

  function defaultConfig() {
    return {
      provider: "hermes",
      endpoint: PROVIDERS.hermes.endpoint,
      model: PROVIDERS.hermes.model,
      apiKey: "",
      confirmEdits: false,
      useHermesMcp: false,
    };
  }

  function providerSpec(providerId) {
    return PROVIDERS[providerId] || PROVIDERS.hermes;
  }

  function isEditToolName(name) {
    return typeof name === "string" && name.startsWith("edit_");
  }

  function isAnalyzerToolName(name) {
    return name === "analyze_board";
  }

  const READ_TOOLS = [
    {
      name: "get_ast",
      description: "Return full EMD.md AST markdown of the current Event Model diagram.",
      parameters: { type: "object", properties: {} },
    },
    {
      name: "list_workflows",
      description: "List WFL goals and slice ranges.",
      parameters: { type: "object", properties: {} },
    },
    {
      name: "list_slices",
      description: "List slices with type (COM/RMO/NAV/ERR) and workflow number.",
      parameters: { type: "object", properties: {} },
    },
    {
      name: "list_cards",
      description: "List SCR, PRO, COM, RMO, EVT, and ERR cards with optional filters.",
      parameters: {
        type: "object",
        properties: {
          kind: { type: "string", description: "SCR, PRO, COM, RMO, EVT, or ERR" },
          slc: { type: "number", description: "1-based slice index" },
          title: { type: "string", description: "Case-insensitive title substring" },
        },
      },
    },
    {
      name: "list_joins",
      description: "List directional data-flow join pairs with card titles and slices.",
      parameters: { type: "object", properties: {} },
    },
    {
      name: "get_property_flow",
      description: "Return the property value travel graph (same-name and MAP paths).",
      parameters: {
        type: "object",
        properties: {
          prop: { type: "string" },
          cardId: { type: "string" },
        },
      },
    },
  ];

  const ANALYZER_TOOLS = [
    {
      name: "analyze_board",
      description:
        "Run Information Correctness analysis to detect unsourced property values or invalid joins ('No source for this data in the EMD').",
      parameters: { type: "object", properties: {} },
    },
  ];

  const EDIT_TOOLS = [
    {
      name: "edit_set_board_title",
      description: "Rename the diagram title.",
      parameters: {
        type: "object",
        properties: { title: { type: "string" } },
        required: ["title"],
      },
    },
    {
      name: "edit_add_workflow",
      description: "Append a new workflow (WFL) to the board.",
      parameters: {
        type: "object",
        properties: { goal: { type: "string" } },
        required: ["goal"],
      },
    },
    {
      name: "edit_rename_workflow",
      description: "Rename an existing workflow goal by 0-based wflIndex.",
      parameters: {
        type: "object",
        properties: { wflIndex: { type: "number" }, goal: { type: "string" } },
        required: ["wflIndex", "goal"],
      },
    },
    {
      name: "edit_add_user",
      description: "Add a UBA user/actor swim lane.",
      parameters: {
        type: "object",
        properties: { name: { type: "string" } },
        required: ["name"],
      },
    },
    {
      name: "edit_add_service",
      description: "Add an LBA service swim lane.",
      parameters: {
        type: "object",
        properties: { name: { type: "string" } },
        required: ["name"],
      },
    },
    {
      name: "edit_add_slice",
      description:
        "Insert a slice (COM, RMO, NAV, ERR, or PRO). COM automatically creates COM+EVT; PRO creates a locked 2-slice split-gear unit (RMO TODO -> PRO -> COM -> EVT) for cross-service automation.",
      parameters: {
        type: "object",
        properties: {
          at: { type: "number" },
          wflIndex: { type: "number" },
          type: { type: "string", description: "com, rmo, nav, err, or pro" },
        },
      },
    },
    {
      name: "edit_remove_slice",
      description: "Remove a slice by 1-based slc index.",
      parameters: {
        type: "object",
        properties: { slc: { type: "number" } },
        required: ["slc"],
      },
    },
    {
      name: "edit_add_card",
      description: "Add a SCR, PRO, COM, RMO, EVT, or ERR card into a slice.",
      parameters: {
        type: "object",
        properties: {
          slc: { type: "number" },
          band: { type: "string", enum: ["uba", "mba", "lba"] },
          lane: { type: "string" },
          kind: { type: "string", enum: ["scr", "pro", "com", "rmo", "evt", "err"] },
          title: { type: "string" },
          props: {
            type: "array",
            items: {
              type: "object",
              properties: { name: { type: "string" }, value: { type: "string" } },
              required: ["name"],
            },
          },
        },
        required: ["slc", "kind", "title"],
      },
    },
    {
      name: "edit_update_card",
      description: "Update an existing card's title, lane, properties, or collections.",
      parameters: {
        type: "object",
        properties: {
          cardId: { type: "string" },
          title: { type: "string" },
          lane: { type: "string" },
          props: {
            type: "array",
            items: {
              type: "object",
              properties: { name: { type: "string" }, value: { type: "string" } },
              required: ["name"],
            },
          },
        },
        required: ["cardId"],
      },
    },
    {
      name: "edit_remove_card",
      description: "Remove a card by cardId.",
      parameters: {
        type: "object",
        properties: { cardId: { type: "string" } },
        required: ["cardId"],
      },
    },
    {
      name: "edit_add_join",
      description: "Connect a card to a later card with a directional data join.",
      parameters: {
        type: "object",
        properties: { fromId: { type: "string" }, toId: { type: "string" } },
        required: ["fromId", "toId"],
      },
    },
    {
      name: "edit_set_joins",
      description: "Replace incoming joins onto targetId (enforces single-SVC EVTs per RMO).",
      parameters: {
        type: "object",
        properties: {
          targetId: { type: "string" },
          sourceIds: { type: "array", items: { type: "string" } },
        },
        required: ["targetId", "sourceIds"],
      },
    },
    {
      name: "edit_add_map",
      description: "Add a MAP property-translation note to a slice (e.g. 'Item: a -> b').",
      parameters: {
        type: "object",
        properties: { slc: { type: "number" }, text: { type: "string" } },
        required: ["slc", "text"],
      },
    },
  ];

  function buildToolDefinitions({ canEdit = false, canAnalyze = false } = {}) {
    const out = READ_TOOLS.slice();
    if (canAnalyze) out.push(...ANALYZER_TOOLS);
    if (canEdit) out.push(...EDIT_TOOLS);
    return out;
  }

  function buildSystemPrompt({ title = "EMD", ast = "", capabilities = {}, analysisSummary = null } = {}) {
    const canEdit = !!capabilities.edit;
    const canAnalyze = !!capabilities.analyzer;
    const canMcp = !!capabilities.mcp;

    const lines = [
      "You are the Event Modeling Assistant embedded inside Event Model Diagram Maker.",
      "Follow strict Event Modeling rules:",
      "- Timeline runs left-to-right in slices (SLC). Workflows (WFL) group contiguous slices.",
      "- Rows top-to-bottom: USRs (UBA screens SCR or split-gear automation processors PRO) -> MBA (blue COM commands / green RMO read models + MAP notes) -> SVCs (LBA amber EVT events / red ERR failures).",
      "- Adding a COM always produces an EVT in an SVC lane (COM -> EVT).",
      "- A PRO is a locked 2-slice unit (left RMO TODO -> split gear PRO -> right COM -> EVT) and is the ONLY way data crosses between two different SVC lanes. An RMO can only receive EVTs from one SVC.",
      "- Information Correctness: every property value in a later card must have an upstream source in the value chain (either a same-name field or an explicit MAP translation) or come from a user-input widget on that slice's SCR.",
      "",
      `Active Board: ${title}`,
      `Enabled Capabilities: Edit=${canEdit ? "ON" : "OFF"}, Analyzer=${canAnalyze ? "ON" : "OFF"}, MCP=${canMcp ? "ON" : "OFF"}.`,
    ];

    if (!canEdit) {
      lines.push("Edit module is currently OFF: answer questions and propose changes, do NOT claim to have mutated the board.");
    } else {
      lines.push("Edit module is ON: you can inspect IDs first (list_cards/get_ast) and call edit_* tools to modify the live Event Model directly.");
    }
    if (!canAnalyze) {
      lines.push("Analyzer module is OFF: do not call analyze_board.");
    } else if (analysisSummary && typeof analysisSummary.issueCount === "number") {
      lines.push(`Current Analyzer Summary: ${analysisSummary.issueCount} Information Correctness issue(s).`);
    }

    if (ast) {
      const trimmedAst = ast.length > 14000 ? ast.slice(0, 14000) + "\n... [truncated; call get_ast or list_cards for details]" : ast;
      lines.push("", "Current Board AST (EMD.md):", "```emd", trimmedAst, "```");
    }

    return lines.join("\n");
  }

  function buildProviderRequest(config, messages, tools) {
    const cfg = { ...defaultConfig(), ...(config || {}) };
    const spec = providerSpec(cfg.provider);
    const model = (cfg.model || spec.model || "").trim();
    const rawEndpoint = (cfg.endpoint || spec.endpoint || "").trim();

    if (spec.format === "anthropic") {
      const systemMsgs = messages.filter((m) => m.role === "system").map((m) => m.content || "");
      const bodyMsgs = [];
      for (const m of messages) {
        if (m.role === "system") continue;
        if (m.role === "assistant" && Array.isArray(m.toolCalls) && m.toolCalls.length) {
          const blocks = [];
          if (m.content) blocks.push({ type: "text", text: m.content });
          for (const tc of m.toolCalls) {
            blocks.push({
              type: "tool_use",
              id: tc.id,
              name: tc.name,
              input: tc.arguments || {},
            });
          }
          bodyMsgs.push({ role: "assistant", content: blocks });
        } else if (m.role === "tool") {
          bodyMsgs.push({
            role: "user",
            content: [
              {
                type: "tool_result",
                tool_use_id: m.toolCallId,
                content: typeof m.content === "string" ? m.content : JSON.stringify(m.content || {}),
              },
            ],
          });
        } else {
          bodyMsgs.push({ role: m.role === "assistant" ? "assistant" : "user", content: m.content || "" });
        }
      }
      const headers = {
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
      };
      if (cfg.apiKey) headers["x-api-key"] = cfg.apiKey;
      const body = {
        model,
        max_tokens: 2048,
        system: systemMsgs.join("\n\n"),
        messages: bodyMsgs,
      };
      if (Array.isArray(tools) && tools.length) {
        body.tools = tools.map((t) => ({
          name: t.name,
          description: t.description,
          input_schema: t.parameters || { type: "object", properties: {} },
        }));
      }
      return { format: "anthropic", url: rawEndpoint, headers, body };
    }

    if (spec.format === "gemini") {
      const systemText = messages
        .filter((m) => m.role === "system")
        .map((m) => m.content || "")
        .join("\n\n");
      const contents = [];
      for (const m of messages) {
        if (m.role === "system") continue;
        if (m.role === "tool") {
          contents.push({
            role: "user",
            parts: [
              {
                functionResponse: {
                  name: m.name || "tool",
                  response: {
                    result: safeJsonParse(m.content, { text: String(m.content || "") }),
                  },
                },
              },
            ],
          });
        } else if (m.role === "assistant" && Array.isArray(m.toolCalls) && m.toolCalls.length) {
          const parts = [];
          if (m.content) parts.push({ text: m.content });
          for (const tc of m.toolCalls) {
            parts.push({ functionCall: { name: tc.name, args: tc.arguments || {} } });
          }
          contents.push({ role: "model", parts });
        } else {
          contents.push({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content || "" }],
          });
        }
      }
      const baseUrl = rawEndpoint.replace("{model}", encodeURIComponent(model || "gemini-2.5-flash"));
      const sep = baseUrl.includes("?") ? "&" : "?";
      const url = cfg.apiKey ? `${baseUrl}${sep}key=${encodeURIComponent(cfg.apiKey)}` : baseUrl;
      const body = { contents };
      if (systemText) body.systemInstruction = { parts: [{ text: systemText }] };
      if (Array.isArray(tools) && tools.length) {
        body.tools = [
          {
            functionDeclarations: tools.map((t) => ({
              name: t.name,
              description: t.description,
              parameters: t.parameters || { type: "object", properties: {} },
            })),
          },
        ];
      }
      return { format: "gemini", url, headers: { "Content-Type": "application/json" }, body };
    }

    // Default: OpenAI Chat Completions format (Hermes gateway, OpenAI, Ollama)
    const oaMsgs = [];
    for (const m of messages) {
      if (m.role === "tool") {
        oaMsgs.push({
          role: "tool",
          tool_call_id: m.toolCallId,
          content: typeof m.content === "string" ? m.content : JSON.stringify(m.content || {}),
        });
      } else if (m.role === "assistant" && Array.isArray(m.toolCalls) && m.toolCalls.length) {
        oaMsgs.push({
          role: "assistant",
          content: m.content || null,
          tool_calls: m.toolCalls.map((tc) => ({
            id: tc.id,
            type: "function",
            function: {
              name: tc.name,
              arguments: typeof tc.arguments === "string" ? tc.arguments : JSON.stringify(tc.arguments || {}),
            },
          })),
        });
      } else {
        oaMsgs.push({ role: m.role, content: m.content || "" });
      }
    }
    const headers = { "Content-Type": "application/json" };
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
    const body = {
      model: model || spec.model,
      messages: oaMsgs,
    };
    if (Array.isArray(tools) && tools.length && !(cfg.provider === "hermes" && cfg.useHermesMcp)) {
      body.tools = tools.map((t) => ({
        type: "function",
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters || { type: "object", properties: {} },
        },
      }));
    }
    return { format: "openai", url: rawEndpoint, headers, body };
  }

  function safeJsonParse(raw, fallback) {
    if (raw && typeof raw === "object") return raw;
    try {
      return JSON.parse(String(raw || "{}"));
    } catch (_) {
      return fallback;
    }
  }

  function parseProviderResponse(format, data) {
    if (!data || typeof data !== "object") {
      return { text: "", toolCalls: [] };
    }
    if (format === "anthropic") {
      const blocks = Array.isArray(data.content) ? data.content : [];
      const textParts = [];
      const toolCalls = [];
      for (const b of blocks) {
        if (!b) continue;
        if (b.type === "text" && b.text) textParts.push(b.text);
        if (b.type === "tool_use") {
          toolCalls.push({
            id: String(b.id || "tc-" + (toolCalls.length + 1)),
            name: String(b.name || ""),
            arguments: b.input && typeof b.input === "object" ? b.input : {},
          });
        }
      }
      return { text: textParts.join("\n"), toolCalls };
    }

    if (format === "gemini") {
      const cand = Array.isArray(data.candidates) ? data.candidates[0] : null;
      const parts = cand && cand.content && Array.isArray(cand.content.parts) ? cand.content.parts : [];
      const textParts = [];
      const toolCalls = [];
      for (const p of parts) {
        if (!p) continue;
        if (p.text) textParts.push(p.text);
        if (p.functionCall) {
          toolCalls.push({
            id: "gem-" + (toolCalls.length + 1),
            name: String(p.functionCall.name || ""),
            arguments: p.functionCall.args && typeof p.functionCall.args === "object" ? p.functionCall.args : {},
          });
        }
      }
      return { text: textParts.join("\n"), toolCalls };
    }

    // OpenAI / Hermes / Ollama
    const choice = Array.isArray(data.choices) ? data.choices[0] : null;
    const msg = (choice && choice.message) || {};
    const text = typeof msg.content === "string" ? msg.content : "";
    const toolCalls = [];
    if (Array.isArray(msg.tool_calls)) {
      for (const tc of msg.tool_calls) {
        if (!tc || !tc.function) continue;
        toolCalls.push({
          id: String(tc.id || "tc-" + (toolCalls.length + 1)),
          name: String(tc.function.name || ""),
          arguments: safeJsonParse(tc.function.arguments, {}),
        });
      }
    }
    return { text, toolCalls };
  }

  function getIntegrationSnippets({
    mcpServerPath = "/path/to/event-model-diagram-maker/modules/mcp/server.mjs",
    hermesPort = 8642,
    boardOrigin = "http://127.0.0.1:8123",
  } = {}) {
    const hermesEnv = [
      "API_SERVER_ENABLED=true",
      "API_SERVER_KEY=change-me-local-dev",
      `API_SERVER_CORS_ORIGINS=${boardOrigin},http://localhost:8123`,
    ].join("\n");

    const hermesYaml = [
      "mcp_servers:",
      "  emd:",
      '    command: "node"',
      "    args:",
      `      - "${mcpServerPath}"`,
    ].join("\n");

    const antigravityJson = JSON.stringify(
      {
        mcpServers: {
          emd: {
            command: "node",
            args: [mcpServerPath],
          },
        },
      },
      null,
      2
    );

    const hermesCmd = "hermes gateway";

    return {
      hermesEndpoint: `http://127.0.0.1:${hermesPort}/v1/chat/completions`,
      hermesEnv,
      hermesYaml,
      antigravityJson,
      hermesCmd,
    };
  }

  const LOCAL_MODEL_TIERS = [
    {
      id: "phone",
      label: "Phone",
      hardware: "4-8 GB RAM · Mobile SoC",
      description: "Compact 1B-1.5B models for smartphones and lightweight edge runtimes.",
      models: [
        { tag: "qwen2.5:1.5b", label: "Qwen 2.5 1.5B", size: "~1.0 GB", minRamGb: 4, recommended: true, note: "Best compact JSON & instruction following" },
        { tag: "llama3.2:1b", label: "Llama 3.2 1B", size: "~1.3 GB", minRamGb: 4, recommended: false, note: "Ultra-light Meta model for mobile" },
        { tag: "gemma3:1b", label: "Gemma 3 1B", size: "~0.8 GB", minRamGb: 4, recommended: false, note: "Smallest Google Gemma 3 footprint" },
      ],
    },
    {
      id: "tablet",
      label: "Tablet",
      hardware: "6-12 GB RAM · Apple M-series iPad / Surface",
      description: "Balanced 3B-class models for tablets and fanless ultrabooks.",
      models: [
        { tag: "qwen2.5:3b", label: "Qwen 2.5 3B", size: "~1.9 GB", minRamGb: 6, recommended: true, note: "Strong 3B schema & EMD Q&A balance" },
        { tag: "llama3.2:3b", label: "Llama 3.2 3B", size: "~2.0 GB", minRamGb: 6, recommended: false, note: "Fast general reasoning on 8 GB" },
        { tag: "phi4-mini", label: "Phi-4 Mini (3.8B)", size: "~2.5 GB", minRamGb: 8, recommended: false, note: "Crisp logic & structured analysis" },
      ],
    },
    {
      id: "older-laptop",
      label: "Older Laptop",
      hardware: "8-16 GB RAM · CPU or entry GPU",
      description: "Reliable 7B-8B quantized models for older laptops and standard 8-16 GB desktops.",
      models: [
        { tag: "qwen2.5:7b", label: "Qwen 2.5 7B", size: "~4.7 GB", minRamGb: 8, recommended: true, note: "Dependable tool calling, JSON & EMD reasoning" },
        { tag: "llama3.1:8b", label: "Llama 3.1 8B", size: "~4.9 GB", minRamGb: 8, recommended: false, note: "All-rounder with 128K context window" },
        { tag: "gemma3:4b", label: "Gemma 3 4B", size: "~3.3 GB", minRamGb: 8, recommended: false, note: "Quick CPU-friendly fallback on 8 GB RAM" },
      ],
    },
    {
      id: "newer-laptop",
      label: "Newer Laptop",
      hardware: "16-64 GB RAM / Unified Memory · M1-M4 Pro / RTX",
      description: "12B-32B coding and reasoning models for modern pro laptops and workstations.",
      models: [
        { tag: "qwen2.5:14b", label: "Qwen 2.5 14B", size: "~9.0 GB", minRamGb: 16, recommended: true, note: "Sharp multi-step schema & IC verification" },
        { tag: "qwen3:14b", label: "Qwen 3 14B", size: "~9.3 GB", minRamGb: 16, recommended: false, note: "Hybrid thinking + fast tool execution" },
        { tag: "qwen2.5-coder:14b", label: "Qwen 2.5 Coder 14B", size: "~9.0 GB", minRamGb: 16, recommended: false, note: "Tuned for structured EMD & AST edits" },
        { tag: "gemma3:12b", label: "Gemma 3 12B", size: "~8.1 GB", minRamGb: 16, recommended: false, note: "Google 12B strong general synthesis" },
        { tag: "qwen2.5:32b", label: "Qwen 2.5 32B", size: "~20 GB", minRamGb: 32, recommended: false, note: "High-accuracy fit on 32-64 GB machines" },
      ],
    },
    {
      id: "workstation",
      label: "AI Workstation (Asus Ascent GX10)",
      hardware: "96-128+ GB Unified Memory · NVIDIA GB10 / Ultra",
      description: "Large 70B+ dense & MoE models for desktop AI supercomputers like Asus Ascent GX10 (128 GB unified memory).",
      models: [
        { tag: "qwen2.5:72b", label: "Qwen 2.5 72B", size: "~47 GB", minRamGb: 64, recommended: true, note: "Flagship dense accuracy for full-board modeling" },
        { tag: "qwen3:32b", label: "Qwen 3 32B", size: "~20 GB", minRamGb: 32, recommended: false, note: "Very fast daily driver with high accuracy on GX10" },
        { tag: "llama3.3:70b", label: "Llama 3.3 70B", size: "~43 GB", minRamGb: 64, recommended: false, note: "Strong tool calling & domain synthesis" },
        { tag: "deepseek-r1:70b", label: "DeepSeek-R1 70B", size: "~43 GB", minRamGb: 64, recommended: false, note: "Deep architectural & invariant analysis" },
        { tag: "qwen3:235b-a22b", label: "Qwen 3 235B-A22B", size: "~142 GB", minRamGb: 128, recommended: false, note: "MoE frontier scale (Q3/Q4 fits 128 GB GX10)" },
      ],
    },
  ];

  function classifyHardwareTier(hw) {
    const info = hw || {};
    const ramGb = Number(info.ramGb || 0);
    const vramGb = Number(info.vramGb || 0);
    const cores = Number(info.cores || 0);
    const gpu = String(info.gpuName || "");
    const ua = String(info.userAgent || "");
    const ramCapped = !!info.ramCapped;

    if (
      ramGb >= 96 ||
      vramGb >= 64 ||
      /gb10|gx10|ascent|grace|blackwell|a100|h100|m[234]\s*ultra/i.test(gpu)
    ) {
      return "workstation";
    }
    if (info.isMobile || (/android|iphone|ipod/i.test(ua) && !/ipad|tablet/i.test(ua))) {
      return "phone";
    }
    if (info.isTablet || /ipad|tablet/i.test(ua)) {
      return "tablet";
    }
    if (ramGb > 0 && ramGb <= 4) return "phone";
    if (ramGb > 4 && ramGb <= 6) return "tablet";
    if (
      ramGb >= 16 ||
      vramGb >= 10 ||
      (ramCapped && cores >= 10) ||
      /rtx\s*[345]\d{3}|radeon\s*rx\s*[6789]|apple\s*m[1-9]\s*(pro|max|ultra)/i.test(gpu)
    ) {
      return "newer-laptop";
    }
    return "older-laptop";
  }

  function localTierSpec(tierId) {
    return LOCAL_MODEL_TIERS.find((t) => t.id === tierId) || LOCAL_MODEL_TIERS[2];
  }

  function recommendedModelForTier(tierId) {
    const tier = localTierSpec(tierId);
    return tier.models.find((m) => m.recommended) || tier.models[0];
  }

  const exported = {
    PROVIDERS,
    LOCAL_MODEL_TIERS,
    defaultConfig,
    providerSpec,
    classifyHardwareTier,
    localTierSpec,
    recommendedModelForTier,
    isEditToolName,
    isAnalyzerToolName,
    buildToolDefinitions,
    buildSystemPrompt,
    buildProviderRequest,
    parseProviderResponse,
    getIntegrationSnippets,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  root.emdAiCore = exported;
})(typeof globalThis !== "undefined" ? globalThis : window);
