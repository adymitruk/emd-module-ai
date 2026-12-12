import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const aiCore = require("./core.js");

test("buildToolDefinitions gates edit and analyzer tools by optional capabilities", () => {
  const readOnly = aiCore.buildToolDefinitions({ canEdit: false, canAnalyze: false }).map((t) => t.name);
  assert.ok(readOnly.includes("get_ast"));
  assert.ok(readOnly.includes("list_cards"));
  assert.ok(!readOnly.includes("analyze_board"));
  assert.ok(!readOnly.some((n) => n.startsWith("edit_")));

  const withAnalyzer = aiCore.buildToolDefinitions({ canEdit: false, canAnalyze: true }).map((t) => t.name);
  assert.ok(withAnalyzer.includes("analyze_board"));
  assert.ok(!withAnalyzer.some((n) => n.startsWith("edit_")));

  const withAll = aiCore.buildToolDefinitions({ canEdit: true, canAnalyze: true }).map((t) => t.name);
  assert.ok(withAll.includes("analyze_board"));
  assert.ok(withAll.includes("edit_add_slice"));
  assert.ok(withAll.includes("edit_add_join"));
  assert.ok(withAll.includes("edit_add_map"));
});

test("provider request builder and response parser handle Hermes/OpenAI, Anthropic, and Gemini", () => {
  const tools = aiCore.buildToolDefinitions({ canEdit: true, canAnalyze: true });
  const msgs = [
    { role: "system", content: "Rules" },
    { role: "user", content: "Add a slice" },
  ];

  const hermesReq = aiCore.buildProviderRequest({ provider: "hermes", apiKey: "k" }, msgs, tools);
  assert.equal(hermesReq.format, "openai");
  assert.equal(hermesReq.url, "http://127.0.0.1:8642/v1/chat/completions");
  assert.equal(hermesReq.headers.Authorization, "Bearer k");
  assert.ok(Array.isArray(hermesReq.body.tools));

  const parsedOa = aiCore.parseProviderResponse("openai", {
    choices: [
      {
        message: {
          content: "Adding slice.",
          tool_calls: [
            {
              id: "call_1",
              type: "function",
              function: { name: "edit_add_slice", arguments: '{"type":"com"}' },
            },
          ],
        },
      },
    ],
  });
  assert.equal(parsedOa.text, "Adding slice.");
  assert.deepEqual(parsedOa.toolCalls, [
    { id: "call_1", name: "edit_add_slice", arguments: { type: "com" } },
  ]);

  const antReq = aiCore.buildProviderRequest({ provider: "anthropic", apiKey: "sk-ant" }, msgs, tools);
  assert.equal(antReq.format, "anthropic");
  assert.equal(antReq.headers["x-api-key"], "sk-ant");
  const parsedAnt = aiCore.parseProviderResponse("anthropic", {
    content: [
      { type: "text", text: "Checking" },
      { type: "tool_use", id: "tu_1", name: "analyze_board", input: {} },
    ],
  });
  assert.equal(parsedAnt.text, "Checking");
  assert.equal(parsedAnt.toolCalls[0].name, "analyze_board");

  const gemReq = aiCore.buildProviderRequest({ provider: "gemini", apiKey: "gem-k" }, msgs, tools);
  assert.equal(gemReq.format, "gemini");
  assert.match(gemReq.url, /key=gem-k/);
  const parsedGem = aiCore.parseProviderResponse("gemini", {
    candidates: [
      {
        content: {
          parts: [
            { text: "Found issue" },
            { functionCall: { name: "get_ast", args: {} } },
          ],
        },
      },
    ],
  });
  assert.equal(parsedGem.text, "Found issue");
  assert.equal(parsedGem.toolCalls[0].name, "get_ast");
});

test("mock Hermes HTTP endpoint executes multi-turn tool call roundtrip", async () => {
  let turn = 0;
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      turn += 1;
      res.writeHead(200, { "content-type": "application/json" });
      if (turn === 1) {
        res.end(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: "",
                  tool_calls: [
                    {
                      id: "call_analyze",
                      type: "function",
                      function: { name: "analyze_board", arguments: "{}" },
                    },
                  ],
                },
              },
            ],
          })
        );
      } else {
        res.end(
          JSON.stringify({
            choices: [{ message: { content: "Found 2 issues in SLC15." } }],
          })
        );
      }
    });
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const { port } = server.address();
    const cfg = {
      ...aiCore.defaultConfig(),
      endpoint: `http://127.0.0.1:${port}/v1/chat/completions`,
    };
    const tools = aiCore.buildToolDefinitions({ canEdit: true, canAnalyze: true });
    const history = [
      { role: "system", content: aiCore.buildSystemPrompt({ title: "Demo", capabilities: { edit: true, analyzer: true } }) },
      { role: "user", content: "Check correctness" },
    ];
    const req1 = aiCore.buildProviderRequest(cfg, history, tools);
    const r1 = await fetch(req1.url, { method: "POST", headers: req1.headers, body: JSON.stringify(req1.body) });
    const p1 = aiCore.parseProviderResponse(req1.format, await r1.json());
    assert.equal(p1.toolCalls[0].name, "analyze_board");

    history.push({ role: "assistant", content: p1.text, toolCalls: p1.toolCalls });
    history.push({ role: "tool", toolCallId: p1.toolCalls[0].id, name: "analyze_board", content: '{"issueCount":2}' });

    const req2 = aiCore.buildProviderRequest(cfg, history, tools);
    const r2 = await fetch(req2.url, { method: "POST", headers: req2.headers, body: JSON.stringify(req2.body) });
    const p2 = aiCore.parseProviderResponse(req2.format, await r2.json());
    assert.match(p2.text, /Found 2 issues/);

    const snippets = aiCore.getIntegrationSnippets({ boardOrigin: "http://127.0.0.1:8123" });
    assert.match(snippets.hermesEnv, /API_SERVER_ENABLED=true/);
    assert.match(snippets.hermesYaml, /mcp_servers:/);
    assert.match(snippets.antigravityJson, /"mcpServers"/);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test("local model preset and 5-tier hardware classifier", () => {
  const localSpec = aiCore.providerSpec("local");
  assert.equal(localSpec.id, "local");
  assert.equal(localSpec.requiresApiKey, false);
  assert.equal(aiCore.LOCAL_MODEL_TIERS.length, 5);
  assert.equal(aiCore.classifyHardwareTier({ ramGb: 4, isMobile: true, userAgent: "iPhone" }), "phone");
  assert.equal(aiCore.classifyHardwareTier({ ramGb: 8, isTablet: true, userAgent: "iPad" }), "tablet");
  assert.equal(aiCore.classifyHardwareTier({ ramGb: 8, cores: 4 }), "older-laptop");
  assert.equal(aiCore.classifyHardwareTier({ ramGb: 32, cores: 12 }), "newer-laptop");
  assert.equal(aiCore.classifyHardwareTier({ ramGb: 8, ramCapped: true, cores: 12 }), "newer-laptop");
  assert.equal(aiCore.classifyHardwareTier({ ramGb: 128, gpuName: "NVIDIA GB10" }), "workstation");
  assert.equal(aiCore.classifyHardwareTier({ gpuName: "Asus Ascent GX10" }), "workstation");
  assert.equal(aiCore.recommendedModelForTier("workstation").tag, "qwen2.5:72b");
});
