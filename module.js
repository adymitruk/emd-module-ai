/**
 * Browser Docked AI Chat drawer module.
 * Supports local Hermes API by default + OpenAI-compatible, Ollama, Anthropic,
 * and Gemini endpoints, with optional +Edit, +Analyzer, and +MCP integrations.
 */
(function () {
  const host = window.emdModules;
  if (!host) return;

  const myScript = document.currentScript && document.currentScript.src;
  const baseUrl = myScript ? new URL("./", myScript) : null;

  const STYLE_ID = "emd-ai-style";
  const BTN_ID = "emd-ai-btn";
  const DRAWER_ID = "emd-ai-drawer";
  const CFG_KEY = "emd-ai-config";

  let session = null;

  const CSS = `
    body.emd-ai-open main.emd {
      padding-right: min(390px, 42vw);
    }
    #emd-ai-drawer {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: min(390px, 92vw);
      z-index: 64;
      display: none;
      flex-direction: column;
      background: #ffffff;
      color: #0f172a;
      border-left: 1px solid #cbd5e1;
      box-shadow: -8px 0 28px rgba(15, 23, 42, 0.14);
      font: 13px/1.42 system-ui, -apple-system, sans-serif;
    }
    #emd-ai-drawer.is-open {
      display: flex;
    }
    .emd-ai-hdr {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.45rem;
      padding: 0.6rem 0.7rem;
      border-bottom: 1px solid #e2e8f0;
      background: #f8fafc;
    }
    .emd-ai-title-wrap {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      min-width: 0;
    }
    .emd-ai-title {
      font-weight: 700;
      font-size: 0.9rem;
    }
    .emd-ai-hdr-actions {
      display: flex;
      align-items: center;
      gap: 0.28rem;
    }
    .emd-ai-mini-btn {
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      background: #ffffff;
      color: #334155;
      font: 600 0.72rem/1.2 system-ui, sans-serif;
      padding: 0.24rem 0.46rem;
      cursor: pointer;
    }
    .emd-ai-mini-btn:hover,
    .emd-ai-mini-btn.is-active {
      border-color: #3b82f6;
      background: #eff6ff;
      color: #1d4ed8;
    }
    .emd-ai-caps {
      display: flex;
      flex-wrap: wrap;
      gap: 0.3rem;
      padding: 0.42rem 0.7rem;
      border-bottom: 1px solid #e2e8f0;
      background: #f8fafc;
    }
    .emd-ai-cap {
      font-size: 0.68rem;
      font-weight: 600;
      padding: 0.08rem 0.38rem;
      border-radius: 999px;
      border: 1px dashed #94a3b8;
      background: #f1f5f9;
      color: #64748b;
    }
    .emd-ai-cap.is-on {
      border-style: solid;
      border-color: #10b981;
      background: #ecfdf5;
      color: #065f46;
    }
    .emd-ai-subpanel {
      display: none;
      flex-direction: column;
      gap: 0.45rem;
      padding: 0.65rem 0.75rem;
      border-bottom: 1px solid #cbd5e1;
      background: #f8fafc;
      max-height: 48vh;
      overflow-y: auto;
    }
    .emd-ai-subpanel.is-open {
      display: flex;
    }
    .emd-ai-field {
      display: flex;
      flex-direction: column;
      gap: 0.16rem;
      font-size: 0.74rem;
      font-weight: 600;
      color: #334155;
    }
    .emd-ai-field input,
    .emd-ai-field select {
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 0.32rem 0.45rem;
      background: #ffffff;
      color: #0f172a;
      font: 12.5px/1.3 system-ui, sans-serif;
    }
    .emd-ai-chk {
      display: flex;
      align-items: flex-start;
      gap: 0.4rem;
      font-size: 0.75rem;
      color: #334155;
      cursor: pointer;
    }
    .emd-ai-snip {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #ffffff;
      padding: 0.45rem 0.55rem;
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }
    .emd-ai-snip-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.74rem;
      font-weight: 700;
    }
    .emd-ai-snip pre {
      margin: 0;
      padding: 0.4rem;
      border-radius: 4px;
      background: #f1f5f9;
      color: #0f172a;
      font: 11px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
      overflow-x: auto;
      user-select: text;
    }
    .emd-ai-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.32rem;
      padding: 0.48rem 0.7rem 0.25rem;
    }
    .emd-ai-chip {
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      background: #f8fafc;
      color: #1e293b;
      font: 600 0.71rem/1.2 system-ui, sans-serif;
      padding: 0.22rem 0.55rem;
      cursor: pointer;
    }
    .emd-ai-chip:hover {
      border-color: #3b82f6;
      background: #eff6ff;
      color: #1d4ed8;
    }
    .emd-ai-msgs {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 0.55rem 0.7rem;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }
    .emd-ai-msg {
      border-radius: 8px;
      padding: 0.5rem 0.65rem;
      font-size: 0.81rem;
      line-height: 1.42;
      white-space: pre-wrap;
      word-break: break-word;
      user-select: text;
    }
    .emd-ai-msg.is-user {
      align-self: flex-end;
      max-width: 88%;
      background: #2563eb;
      color: #ffffff;
    }
    .emd-ai-msg.is-assistant {
      align-self: stretch;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      color: #0f172a;
    }
    .emd-ai-msg.is-tool {
      align-self: stretch;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      color: #475569;
      font: 11.5px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .emd-ai-msg.is-error {
      align-self: stretch;
      background: #fef2f2;
      border: 1px solid #fca5a5;
      color: #991b1b;
    }
    .emd-ai-pending {
      margin: 0 0.7rem 0.4rem;
      padding: 0.5rem 0.6rem;
      border: 1px solid #f59e0b;
      border-radius: 7px;
      background: #fffbeb;
      color: #78350f;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      font-size: 0.76rem;
    }
    .emd-ai-pending pre {
      margin: 0;
      padding: 0.35rem;
      border-radius: 4px;
      background: rgba(0, 0, 0, 0.05);
      font: 11px/1.3 ui-monospace, monospace;
      overflow-x: auto;
    }
    .emd-ai-pending-btns {
      display: flex;
      gap: 0.4rem;
    }
    .emd-ai-composer {
      display: flex;
      gap: 0.4rem;
      padding: 0.55rem 0.7rem 0.68rem;
      border-top: 1px solid #e2e8f0;
      background: #f8fafc;
      align-items: flex-end;
    }
    .emd-ai-composer textarea {
      flex: 1 1 auto;
      min-height: 44px;
      max-height: 130px;
      resize: vertical;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 0.42rem 0.52rem;
      font: 12.5px/1.35 system-ui, sans-serif;
      background: #ffffff;
      color: #0f172a;
    }
    .emd-ai-send-btn {
      flex: 0 0 auto;
      border: 1px solid #2563eb;
      border-radius: 6px;
      background: #2563eb;
      color: #ffffff;
      font: 600 0.78rem/1 system-ui, sans-serif;
      padding: 0.58rem 0.8rem;
      cursor: pointer;
    }
    .emd-ai-send-btn:hover {
      background: #1d4ed8;
    }
    .emd-ai-send-btn.is-stop {
      border-color: #dc2626;
      background: #dc2626;
    }

    :root[data-theme-resolved="dark"] #emd-ai-drawer {
      background: #0f172a;
      color: #e2e8f0;
      border-left-color: #334155;
      box-shadow: -10px 0 30px rgba(0, 0, 0, 0.55);
    }
    :root[data-theme-resolved="dark"] .emd-ai-hdr,
    :root[data-theme-resolved="dark"] .emd-ai-caps,
    :root[data-theme-resolved="dark"] .emd-ai-subpanel,
    :root[data-theme-resolved="dark"] .emd-ai-composer {
      background: #171e2b;
      border-color: #334155;
    }
    :root[data-theme-resolved="dark"] .emd-ai-mini-btn,
    :root[data-theme-resolved="dark"] .emd-ai-chip {
      background: #1e293b;
      border-color: #334155;
      color: #cbd5e1;
    }
    :root[data-theme-resolved="dark"] .emd-ai-mini-btn:hover,
    :root[data-theme-resolved="dark"] .emd-ai-mini-btn.is-active,
    :root[data-theme-resolved="dark"] .emd-ai-chip:hover {
      background: #1e3a5f;
      border-color: #60a5fa;
      color: #ffffff;
    }
    :root[data-theme-resolved="dark"] .emd-ai-cap {
      background: #1e293b;
      border-color: #475569;
      color: #94a3b8;
    }
    .emd-ai-cap.is-on {
      border-color: #10b981;
      background: #064e3b;
      color: #a7f3d0;
    }
    .emd-ai-local-box {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #ffffff;
      padding: 0.45rem;
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .emd-ai-local-hdr {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.35rem;
      font: 700 0.7rem/1.2 system-ui, sans-serif;
      color: #1e293b;
    }
    .emd-ai-local-hw {
      font: 500 0.67rem/1.35 system-ui, sans-serif;
      color: #475569;
    }
    .emd-ai-local-tiers {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
    }
    .emd-ai-tier-btn {
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      background: #f8fafc;
      color: #334155;
      font: 600 0.65rem/1.1 system-ui, sans-serif;
      padding: 0.24rem 0.42rem;
      cursor: pointer;
    }
    .emd-ai-tier-btn.is-active {
      border-color: #2563eb;
      background: #dbeafe;
      color: #1d4ed8;
    }
    .emd-ai-tier-btn.is-rec::after {
      content: " ★";
      color: #059669;
    }
    .emd-ai-local-models {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }
    .emd-ai-local-card {
      border: 1px solid #e2e8f0;
      border-radius: 5px;
      background: #f8fafc;
      padding: 0.38rem 0.45rem;
      display: flex;
      flex-direction: column;
      gap: 0.24rem;
    }
    .emd-ai-local-card.is-selected {
      border-color: #2563eb;
      background: #eff6ff;
    }
    .emd-ai-local-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.3rem;
      font: 700 0.7rem/1.2 system-ui, sans-serif;
      color: #0f172a;
    }
    .emd-ai-local-meta {
      font: 500 0.64rem/1.25 system-ui, sans-serif;
      color: #64748b;
    }
    .emd-ai-local-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
      align-items: center;
    }
    .emd-ai-badge {
      display: inline-block;
      border-radius: 3px;
      padding: 0.1rem 0.32rem;
      font: 600 0.6rem/1.1 system-ui, sans-serif;
      background: #e2e8f0;
      color: #334155;
    }
    .emd-ai-badge.is-rec {
      background: #dcfce7;
      color: #166534;
    }
    .emd-ai-badge.is-inst {
      background: #dbeafe;
      color: #1d4ed8;
    }
    .emd-ai-local-status {
      font: 500 0.65rem/1.3 ui-monospace, monospace;
      color: #334155;
      background: #f1f5f9;
      border-radius: 4px;
      padding: 0.28rem 0.4rem;
    }
    :root[data-theme-resolved="dark"] .emd-ai-local-box {
      background: #0f172a;
      border-color: #334155;
    }
    :root[data-theme-resolved="dark"] .emd-ai-local-hdr,
    :root[data-theme-resolved="dark"] .emd-ai-local-card-top {
      color: #f1f5f9;
    }
    :root[data-theme-resolved="dark"] .emd-ai-local-hw,
    :root[data-theme-resolved="dark"] .emd-ai-local-meta {
      color: #94a3b8;
    }
    :root[data-theme-resolved="dark"] .emd-ai-tier-btn,
    :root[data-theme-resolved="dark"] .emd-ai-local-card {
      background: #1e293b;
      border-color: #334155;
      color: #cbd5e1;
    }
    :root[data-theme-resolved="dark"] .emd-ai-tier-btn.is-active,
    :root[data-theme-resolved="dark"] .emd-ai-local-card.is-selected {
      border-color: #60a5fa;
      background: #1e3a5f;
      color: #ffffff;
    }
    :root[data-theme-resolved="dark"] .emd-ai-badge {
      background: #334155;
      color: #cbd5e1;
    }
    :root[data-theme-resolved="dark"] .emd-ai-badge.is-rec {
      background: #064e3b;
      color: #a7f3d0;
    }
    :root[data-theme-resolved="dark"] .emd-ai-badge.is-inst {
      background: #1e3a8a;
      color: #bfdbfe;
    }
    :root[data-theme-resolved="dark"] .emd-ai-local-status {
      background: #1e293b;
      color: #cbd5e1;
    }
    :root[data-theme-resolved="dark"] .emd-ai-field,
    :root[data-theme-resolved="dark"] .emd-ai-chk {
      color: #cbd5e1;
    }
    :root[data-theme-resolved="dark"] .emd-ai-field input,
    :root[data-theme-resolved="dark"] .emd-ai-field select,
    :root[data-theme-resolved="dark"] .emd-ai-composer textarea {
      background: #0f172a;
      border-color: #334155;
      color: #e2e8f0;
    }
    :root[data-theme-resolved="dark"] .emd-ai-snip {
      background: #0f172a;
      border-color: #334155;
    }
    :root[data-theme-resolved="dark"] .emd-ai-snip pre {
      background: #1e293b;
      color: #e2e8f0;
    }
    :root[data-theme-resolved="dark"] .emd-ai-msg.is-assistant {
      background: #1e293b;
      border-color: #334155;
      color: #e2e8f0;
    }
    :root[data-theme-resolved="dark"] .emd-ai-msg.is-tool {
      background: #111827;
      border-color: #334155;
      color: #94a3b8;
    }
    :root[data-theme-resolved="dark"] .emd-ai-msg.is-error {
      background: #3f1215;
      border-color: #991b1b;
      color: #fecaca;
    }
    :root[data-theme-resolved="dark"] .emd-ai-pending {
      background: #3b2806;
      border-color: #d97706;
      color: #fde68a;
    }
  `;

  function loadConfig(core) {
    const def = core.defaultConfig();
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      if (raw && typeof raw === "object") return { ...def, ...raw };
    } catch (_) {}
    return def;
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  function ensureCoreLoaded(cb) {
    if (window.emdAiCore) {
      cb(window.emdAiCore);
      return;
    }
    if (!baseUrl) return;
    const existing = document.querySelector('script[data-emd-ai-core="1"]');
    if (existing) {
      existing.addEventListener("load", () => cb(window.emdAiCore), { once: true });
      return;
    }
    const s = document.createElement("script");
    s.src = new URL("core.js?v=mod10", baseUrl).href;
    s.dataset.emdAiCore = "1";
    s.onload = () => {
      if (window.emdAiCore) cb(window.emdAiCore);
    };
    document.head.appendChild(s);
  }

  function currentCapabilities() {
    const enabled = typeof host.isEnabled === "function" ? (id) => host.isEnabled(id) : () => false;
    return {
      edit: enabled("edit") && !!(window.emdEdit && window.emdEdit.session),
      analyzer: enabled("analyzer") && !!(window.emdAnalyzer && typeof window.emdAnalyzer.analyze === "function"),
      mcp: enabled("mcp"),
    };
  }

  function normalizeProps(arr) {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x) => x && typeof x.name === "string" && x.name.trim())
      .map((x) => ({ name: x.name.trim(), value: x.value == null ? "" : String(x.value) }));
  }

  function normalizeCollections(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map((c) => ({
      caption: String((c && c.caption) || "items"),
      showCaption: c && c.showCaption,
      headers: Array.isArray(c && c.headers) ? c.headers.map(String) : [],
      rows: Array.isArray(c && c.rows) ? c.rows : [],
    }));
  }

  function executeBoardTool(name, params) {
    const p = params && typeof params === "object" ? params : {};
    const api = window.emd;
    if (!api) throw new Error("window.emd runtime API is not available.");

    const caps = currentCapabilities();
    if (window.emdAiCore && window.emdAiCore.isAnalyzerToolName(name) && !caps.analyzer) {
      throw new Error("Analyzer module is currently disabled.");
    }
    if (window.emdAiCore && window.emdAiCore.isEditToolName(name) && !caps.edit) {
      throw new Error("Edit module is currently disabled.");
    }

    const requireEdit = () => {
      const edit = window.emdEdit;
      if (!edit || !edit.session) throw new Error("Edit module is not active.");
      edit.rebindRoot();
      return edit;
    };
    const runEventsEdit = (edit, events) => {
      edit.appendEvents(events);
      edit.placeOverlays();
      edit.afterPaint();
      window.dispatchEvent(new CustomEvent("emd:board-changed"));
    };

    switch (name) {
      case "get_ast":
        return api.getAst();
      case "list_workflows":
        return api.listWorkflows();
      case "list_slices":
        return api.listSlices();
      case "list_cards":
        return api.listCards(p);
      case "list_joins":
        return api.listJoins();
      case "get_property_flow":
        return api.getPropertyFlow(p);
      case "analyze_board":
        if (!window.emdAnalyzer || typeof window.emdAnalyzer.analyze !== "function") {
          throw new Error("Analyzer module is not active.");
        }
        return window.emdAnalyzer.analyze();
      case "edit_set_board_title": {
        const edit = requireEdit();
        const title = String(p.title || "").trim();
        if (!title) throw new Error("title is required.");
        if (edit.canUsePureEvents && edit.canUsePureEvents()) {
          runEventsEdit(edit, [{ type: "BoardTitleSet", title }]);
          return { title };
        }
        document.title = title;
        const t = document.getElementById("emd-header-title");
        if (t) t.textContent = title;
        edit.commitNow();
        return { title };
      }
      case "edit_add_workflow": {
        const edit = requireEdit();
        const goal = String(p.goal || "New workflow");
        if (edit.canUsePureEvents && edit.canUsePureEvents()) {
          const nextSlc = edit.sliceCount(edit.session.root) + 1;
          runEventsEdit(edit, [{ type: "WorkflowAdded", goal }]);
          return { slc: nextSlc, goal };
        }
        const at = edit.insertColumn(edit.session.board, edit.session.root, edit.sliceCount(edit.session.root) + 1, {
          newWfl: true,
          goal,
        });
        edit.markTemplate(edit.session.board, at);
        edit.commitNow();
        edit.afterPaint();
        return { slc: at, goal };
      }
      case "edit_rename_workflow": {
        const edit = requireEdit();
        const wflIndex = Number(p.wflIndex);
        const goal = String(p.goal || "").trim();
        if (!Number.isFinite(wflIndex) || !goal) throw new Error("wflIndex and goal are required.");
        if (edit.canUsePureEvents && edit.canUsePureEvents()) {
          runEventsEdit(edit, [{ type: "WorkflowRenamed", wflIndex, goal }]);
          return { wflIndex, goal };
        }
        const target = edit.wflList(edit.session.board)[wflIndex];
        if (!target) throw new Error("Workflow not found: " + wflIndex);
        const spanEl = target.querySelector("span") || target;
        spanEl.textContent = goal;
        edit.commitNow();
        return { wflIndex, goal };
      }
      case "edit_add_user": {
        const edit = requireEdit();
        const nameVal = String(p.name || "").trim();
        if (!nameVal) throw new Error("name is required.");
        if (edit.canUsePureEvents && edit.canUsePureEvents()) {
          runEventsEdit(edit, [{ type: "UserAdded", name: nameVal }]);
          return { name: nameVal };
        }
        edit.addUser(edit.session.board, edit.session.root, nameVal);
        edit.commitNow();
        edit.retileNow();
        edit.afterPaint();
        return { name: nameVal };
      }
      case "edit_add_service": {
        const edit = requireEdit();
        const nameVal = String(p.name || "").trim();
        if (!nameVal) throw new Error("name is required.");
        if (edit.canUsePureEvents && edit.canUsePureEvents()) {
          runEventsEdit(edit, [{ type: "ServiceAdded", name: nameVal }]);
          return { name: nameVal };
        }
        edit.addService(edit.session.board, edit.session.root, nameVal);
        edit.commitNow();
        edit.retileNow();
        edit.afterPaint();
        return { name: nameVal };
      }
      case "edit_add_slice": {
        const edit = requireEdit();
        const { board, root } = edit.session;
        const wfls = edit.wflList(board);
        const wflIndex = Number.isFinite(Number(p.wflIndex)) ? Number(p.wflIndex) : Math.max(0, wfls.length - 1);
        const owner = wfls[wflIndex] || null;
        const requestedAt = Number.isFinite(Number(p.at)) ? Number(p.at) : null;
        const st = p.type ? String(p.type).toLowerCase() : "com";
        if (edit.canUsePureEvents && edit.canUsePureEvents()) {
          const insertAt =
            requestedAt != null
              ? requestedAt
              : owner
                ? (parseInt(owner.dataset.slc, 10) || 1) + (parseInt(owner.dataset.span || "1", 10) || 1)
                : edit.sliceCount(root) + 1;
          const evs = [];
          let targetWflIdx = wflIndex;
          if (!owner) {
            targetWflIdx = 0;
            evs.push({ type: "WorkflowAdded", goal: "New workflow" });
          }
          evs.push({ type: "SliceAdded", wflIndex: targetWflIdx, sliceType: st, at: insertAt, autoPlaceholder: true });
          runEventsEdit(edit, evs);
          return st === "pro" ? { slc: insertAt, rightSlc: insertAt + 1, type: st } : { slc: insertAt, type: st };
        }
        throw new Error("Pure event-sourced store required for AI edit_add_slice.");
      }
      case "edit_remove_slice": {
        const edit = requireEdit();
        const slc = Number(p.slc);
        if (!Number.isFinite(slc) || slc < 1) throw new Error("Valid 1-based slc is required.");
        runEventsEdit(edit, [{ type: "SliceRemoved", slc }]);
        return { removedSlc: slc };
      }
      case "edit_add_card": {
        const edit = requireEdit();
        const slc = Number(p.slc);
        const kind = String(p.kind || "").toLowerCase();
        const title = String(p.title || "").trim();
        if (!Number.isFinite(slc) || slc < 1 || !kind || !title) throw new Error("slc, kind, and title are required.");
        const band = p.band || (kind === "scr" || kind === "pro" ? "uba" : kind === "evt" || kind === "err" ? "lba" : "mba");
        const lane = p.lane ? String(p.lane) : "";
        const id = p.id ? String(p.id) : edit.uniqueId(edit.session.board, kind, title);
        runEventsEdit(edit, [
          {
            type: "CardAdded",
            id,
            slc,
            band,
            lane,
            kind,
            title,
            props: normalizeProps(p.props),
            collections: normalizeCollections(p.collections),
          },
        ]);
        return { id, slc, band, lane, kind, title };
      }
      case "edit_update_card": {
        const edit = requireEdit();
        const cardId = String(p.cardId || "").trim();
        if (!cardId || !document.getElementById(cardId)) throw new Error("Card not found: " + cardId);
        const evs = [];
        if (typeof p.title === "string") evs.push({ type: "CardRenamed", cardId, title: p.title });
        if (typeof p.lane === "string" && p.lane.trim()) evs.push({ type: "CardMovedLane", cardId, lane: p.lane.trim() });
        if (Array.isArray(p.props)) evs.push({ type: "CardPropsSet", cardId, props: normalizeProps(p.props) });
        if (Array.isArray(p.collections)) evs.push({ type: "CardCollectionsSet", cardId, collections: normalizeCollections(p.collections) });
        if (!evs.length) throw new Error("No update fields provided.");
        runEventsEdit(edit, evs);
        return { cardId, updatedEvents: evs.length };
      }
      case "edit_remove_card": {
        const edit = requireEdit();
        const cardId = String(p.cardId || "").trim();
        if (!cardId || !document.getElementById(cardId)) throw new Error("Card not found: " + cardId);
        runEventsEdit(edit, [{ type: "CardRemoved", cardId }]);
        return { removedCardId: cardId };
      }
      case "edit_add_join": {
        const edit = requireEdit();
        const fromId = String(p.fromId || "").trim();
        const toId = String(p.toId || "").trim();
        if (!fromId || !toId) throw new Error("fromId and toId are required.");
        runEventsEdit(edit, [{ type: "JoinAdded", fromId, toId }]);
        return { fromId, toId };
      }
      case "edit_set_joins": {
        const edit = requireEdit();
        const targetId = String(p.targetId || "").trim();
        const sourceIds = Array.isArray(p.sourceIds) ? p.sourceIds.map(String) : [];
        if (!targetId) throw new Error("targetId is required.");
        runEventsEdit(edit, [{ type: "CardJoinsSet", targetId, sourceIds }]);
        return { targetId, sourceIds };
      }
      case "edit_add_map": {
        const edit = requireEdit();
        const slc = Number(p.slc);
        const text = String(p.text || "").trim();
        if (!Number.isFinite(slc) || !text) throw new Error("slc and text are required.");
        runEventsEdit(edit, [{ type: "MapAdded", slc, text }]);
        return { slc, text };
      }
      default:
        throw new Error("Unknown tool: " + name);
    }
  }

  function makeToolbarButton(onToggle) {
    const tools = document.getElementById("emd-header-tools");
    if (!tools) return null;
    let btn = document.getElementById(BTN_ID);
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = BTN_ID;
      btn.className = "emd-corner-btn";
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-controls", DRAWER_ID);
      btn.setAttribute("aria-label", "AI Chat");
      btn.dataset.tooltip = "AI Chat";
      btn.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' +
        '<path d="M9.5 9h5"/><path d="M9.5 12.5h3"/>' +
        "</svg>";
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        onToggle();
      });
      const pin = document.getElementById("emd-header-pin");
      if (pin && pin.parentElement === tools) {
        tools.insertBefore(btn, pin);
      } else {
        tools.appendChild(btn);
      }
    }
    return btn;
  }

  function renderDrawer() {
    if (!session) return;
    const drawer = session.drawer;
    if (!drawer) return;

    const caps = currentCapabilities();
    const capsBar = drawer.querySelector(".emd-ai-caps");
    if (capsBar) {
      capsBar.replaceChildren();
      [
        ["+Edit", caps.edit, "Live board editing tools"],
        ["+Analyzer", caps.analyzer, "Information Correctness check API"],
        ["+MCP", caps.mcp, "External Hermes / Antigravity live WS bridge"],
      ].forEach(([lbl, on, tip]) => {
        const pill = document.createElement("span");
        pill.className = "emd-ai-cap" + (on ? " is-on" : "");
        pill.textContent = lbl + (on ? " ON" : " OFF");
        pill.title = tip;
        capsBar.appendChild(pill);
      });
    }

    const chipsBar = drawer.querySelector(".emd-ai-chips");
    if (chipsBar) {
      chipsBar.replaceChildren();
      const prompts = ["Explain this Event Model"];
      if (caps.analyzer) prompts.push("Check information correctness");
      if (caps.analyzer && caps.edit) prompts.push("Fix information correctness issues");
      for (const p of prompts) {
        const cBtn = document.createElement("button");
        cBtn.type = "button";
        cBtn.className = "emd-ai-chip";
        cBtn.textContent = p;
        cBtn.addEventListener("click", () => {
          sendPrompt(p);
        });
        chipsBar.appendChild(cBtn);
      }
    }

    const msgsEl = drawer.querySelector(".emd-ai-msgs");
    if (msgsEl) {
      msgsEl.replaceChildren();
      if (!session.uiMessages.length) {
        const welcome = document.createElement("div");
        welcome.className = "emd-ai-msg is-assistant";
        welcome.textContent =
          "Ask about workflows, data flows, or Information Correctness. Defaults to local Hermes (http://127.0.0.1:8642/v1) — open Setup for ~/.hermes and Antigravity configs.";
        msgsEl.appendChild(welcome);
      } else {
        for (const m of session.uiMessages) {
          const item = document.createElement("div");
          item.className =
            "emd-ai-msg " +
            (m.kind === "user"
              ? "is-user"
              : m.kind === "tool"
                ? "is-tool"
                : m.kind === "error"
                  ? "is-error"
                  : "is-assistant");
          item.textContent = m.text;
          msgsEl.appendChild(item);
        }
      }
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }

    const pendingWrap = drawer.querySelector(".emd-ai-pending-slot");
    if (pendingWrap) {
      pendingWrap.replaceChildren();
      if (session.pendingApproval) {
        const pend = session.pendingApproval;
        const box = document.createElement("div");
        box.className = "emd-ai-pending";
        const hdr = document.createElement("strong");
        hdr.textContent = "Confirm board edit: " + pend.call.name;
        const pre = document.createElement("pre");
        pre.textContent = JSON.stringify(pend.call.arguments || {}, null, 2);
        const btns = document.createElement("div");
        btns.className = "emd-ai-pending-btns";
        const applyBtn = document.createElement("button");
        applyBtn.type = "button";
        applyBtn.className = "emd-ai-mini-btn is-active";
        applyBtn.textContent = "Apply edit";
        applyBtn.addEventListener("click", () => resolvePendingEdit(true));
        const skipBtn = document.createElement("button");
        skipBtn.type = "button";
        skipBtn.className = "emd-ai-mini-btn";
        skipBtn.textContent = "Skip";
        skipBtn.addEventListener("click", () => resolvePendingEdit(false));
        btns.append(applyBtn, skipBtn);
        box.append(hdr, pre, btns);
        pendingWrap.appendChild(box);
      }
    }

    const sendBtn = drawer.querySelector(".emd-ai-send-btn");
    if (sendBtn) {
      sendBtn.textContent = session.busy ? "Stop" : "Send";
      sendBtn.classList.toggle("is-stop", session.busy);
    }
  }

  function renderSetupSnippets() {
    if (!session || !window.emdAiCore) return;
    const panel = session.drawer.querySelector('[data-panel="setup"]');
    if (!panel) return;
    panel.replaceChildren();
    const origin = location.origin && location.origin !== "null" ? location.origin : "http://127.0.0.1:8123";
    const snips = window.emdAiCore.getIntegrationSnippets({ boardOrigin: origin });
    const blocks = [
      ["1. Local Hermes API (~/.hermes/.env)", snips.hermesEnv],
      ["2. Hermes MCP Server (~/.hermes/config.yaml)", snips.hermesYaml],
      ["3. Run Hermes Gateway", snips.hermesCmd],
      ["4. Antigravity MCP Config (mcp_config.json)", snips.antigravityJson],
    ];
    for (const [title, code] of blocks) {
      const card = document.createElement("div");
      card.className = "emd-ai-snip";
      const head = document.createElement("div");
      head.className = "emd-ai-snip-head";
      const span = document.createElement("span");
      span.textContent = title;
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "emd-ai-mini-btn";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
          copyBtn.textContent = "Copied!";
          setTimeout(() => {
            copyBtn.textContent = "Copy";
          }, 1200);
        }
      });
      head.append(span, copyBtn);
      const pre = document.createElement("pre");
      pre.textContent = code;
      card.append(head, pre);
      panel.appendChild(card);
    }
  }

  function buildDrawerDom(core) {
    const drawer = document.createElement("aside");
    drawer.id = DRAWER_ID;
    drawer.setAttribute("aria-label", "AI Chat Drawer");

    // Pause board hover-overs whenever the mouse enters or moves over the drawer.
    ["mousemove", "mouseover", "pointermove", "click"].forEach((ev) => {
      drawer.addEventListener(ev, (e) => e.stopPropagation());
    });

    const hdr = document.createElement("div");
    hdr.className = "emd-ai-hdr";
    const titleWrap = document.createElement("div");
    titleWrap.className = "emd-ai-title-wrap";
    const titleEl = document.createElement("span");
    titleEl.className = "emd-ai-title";
    titleEl.textContent = "AI Chat";
    titleWrap.appendChild(titleEl);

    const actions = document.createElement("div");
    actions.className = "emd-ai-hdr-actions";
    const setupBtn = document.createElement("button");
    setupBtn.type = "button";
    setupBtn.className = "emd-ai-mini-btn";
    setupBtn.textContent = "Setup";
    const cfgBtn = document.createElement("button");
    cfgBtn.type = "button";
    cfgBtn.className = "emd-ai-mini-btn";
    cfgBtn.textContent = "Settings";
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "emd-ai-mini-btn";
    clearBtn.textContent = "Clear";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "emd-ai-mini-btn";
    closeBtn.setAttribute("aria-label", "Close AI Chat");
    closeBtn.textContent = "×";
    actions.append(setupBtn, cfgBtn, clearBtn, closeBtn);
    hdr.append(titleWrap, actions);

    const capsBar = document.createElement("div");
    capsBar.className = "emd-ai-caps";

    const setupPanel = document.createElement("div");
    setupPanel.className = "emd-ai-subpanel";
    setupPanel.dataset.panel = "setup";

    const cfgPanel = document.createElement("div");
    cfgPanel.className = "emd-ai-subpanel";
    cfgPanel.dataset.panel = "settings";

    const makeField = (labelText, control) => {
      const wrap = document.createElement("label");
      wrap.className = "emd-ai-field";
      const sp = document.createElement("span");
      sp.textContent = labelText;
      wrap.append(sp, control);
      return wrap;
    };

    const provSelect = document.createElement("select");
    Object.values(core.PROVIDERS).forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.label;
      provSelect.appendChild(opt);
    });
    provSelect.value = session.config.provider;

    const epInput = document.createElement("input");
    epInput.type = "text";
    epInput.value = session.config.endpoint;

    const modelInput = document.createElement("input");
    modelInput.type = "text";
    modelInput.value = session.config.model;

    const keyInput = document.createElement("input");
    keyInput.type = "password";
    keyInput.placeholder = "Optional for local Hermes / Ollama";
    keyInput.value = session.config.apiKey || "";

    const confirmLabel = document.createElement("label");
    confirmLabel.className = "emd-ai-chk";
    const confirmInput = document.createElement("input");
    confirmInput.type = "checkbox";
    confirmInput.checked = !!session.config.confirmEdits;
    const confirmSpan = document.createElement("span");
    confirmSpan.textContent = "Confirm before editing (ask before applying AI edits)";
    confirmLabel.append(confirmInput, confirmSpan);

    const hermesMcpLabel = document.createElement("label");
    hermesMcpLabel.className = "emd-ai-chk";
    const hermesMcpInput = document.createElement("input");
    hermesMcpInput.type = "checkbox";
    hermesMcpInput.checked = !!session.config.useHermesMcp;
    const hermesMcpSpan = document.createElement("span");
    hermesMcpSpan.textContent = "Let Hermes use its own MCP tools directly (instead of browser tool loop)";
    hermesMcpLabel.append(hermesMcpInput, hermesMcpSpan);

    provSelect.addEventListener("change", () => {
      const spec = core.providerSpec(provSelect.value);
      session.config.provider = spec.id;
      session.config.endpoint = spec.endpoint;
      session.config.model = spec.model;
      epInput.value = spec.endpoint;
      modelInput.value = spec.model;
      saveConfig(session.config);
      renderLocalSection();
    });
    epInput.addEventListener("input", () => {
      session.config.endpoint = epInput.value;
      saveConfig(session.config);
    });
    modelInput.addEventListener("input", () => {
      session.config.model = modelInput.value;
      saveConfig(session.config);
      renderLocalSection();
    });
    keyInput.addEventListener("input", () => {
      session.config.apiKey = keyInput.value;
      saveConfig(session.config);
    });
    confirmInput.addEventListener("change", () => {
      session.config.confirmEdits = confirmInput.checked;
      saveConfig(session.config);
    });
    hermesMcpInput.addEventListener("change", () => {
      session.config.useHermesMcp = hermesMcpInput.checked;
      saveConfig(session.config);
    });

    function detectBrowserHardware() {
      const nav = typeof navigator !== "undefined" ? navigator : {};
      const ramRaw = Number(nav.deviceMemory || 0);
      const cores = Number(nav.hardwareConcurrency || 0);
      const ua = String(nav.userAgent || "");
      let gpuName = "";
      try {
        const canvas = document.createElement("canvas");
        const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        if (gl) {
          const dbg = gl.getExtension("WEBGL_debug_renderer_info");
          gpuName = dbg
            ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "")
            : String(gl.getParameter(gl.RENDERER) || "");
        }
      } catch {}
      const info = {
        ramGb: ramRaw || null,
        ramCapped: ramRaw === 8,
        vramGb: null,
        cores: cores || null,
        gpuName,
        userAgent: ua,
      };
      const recommendedTier = core.classifyHardwareTier(info);
      return { info, recommendedTier };
    }

    const localBox = document.createElement("div");
    localBox.className = "emd-ai-local-box";
    let hwScan = detectBrowserHardware();
    let activeTierId = hwScan.recommendedTier;
    let ollamaOnline = null;
    let installedTags = new Set();
    let localStatusMsg = "";
    let localPullBusy = false;

    function ollamaRootUrl() {
      try {
        const u = new URL(epInput.value.trim() || "http://127.0.0.1:11434/v1/chat/completions");
        return u.origin;
      } catch {
        return "http://127.0.0.1:11434";
      }
    }

    function applyLocalModelSelection(tag) {
      session.config.provider = "local";
      session.config.endpoint = ollamaRootUrl() + "/v1/chat/completions";
      session.config.model = tag;
      session.config.apiKey = "";
      provSelect.value = "local";
      epInput.value = session.config.endpoint;
      modelInput.value = tag;
      keyInput.value = "";
      saveConfig(session.config);
      renderLocalSection();
    }

    async function probeOllamaTags() {
      const root = ollamaRootUrl();
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 2200) : null;
        const resp = await fetch(`${root}/api/tags`, ctrl ? { signal: ctrl.signal } : undefined);
        if (timer) clearTimeout(timer);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const next = new Set();
        for (const m of data.models || []) {
          if (m && m.name) next.add(String(m.name));
        }
        installedTags = next;
        ollamaOnline = true;
      } catch (err) {
        ollamaOnline = false;
        installedTags = new Set();
        localStatusMsg = `Ollama offline (${err.message || "unreachable"}). Run "ollama serve" with OLLAMA_ORIGINS="*" or copy a pull command below.`;
      }
      renderLocalSection();
    }

    async function pullAndUseOllamaModel(tag) {
      if (localPullBusy) return;
      localPullBusy = true;
      localStatusMsg = `Pulling ${tag} from ${ollamaRootUrl()}...`;
      applyLocalModelSelection(tag);
      try {
        const resp = await fetch(`${ollamaRootUrl()}/api/pull`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: tag, stream: true }),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        if (resp.body && resp.body.getReader) {
          const reader = resp.body.getReader();
          const dec = new TextDecoder();
          let buf = "";
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            const lines = buf.split("\n");
            buf = lines.pop() || "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) continue;
              try {
                const pkt = JSON.parse(trimmed);
                if (pkt.error) throw new Error(pkt.error);
                if (pkt.total && pkt.completed != null) {
                  const pct = Math.min(100, Math.round((pkt.completed / pkt.total) * 100));
                  localStatusMsg = `${pkt.status || "pulling"} ${tag}: ${pct}%`;
                } else if (pkt.status) {
                  localStatusMsg = `${pkt.status} (${tag})`;
                }
                const st = localBox.querySelector(".emd-ai-local-status");
                if (st) st.textContent = localStatusMsg;
              } catch {}
            }
          }
        }
        ollamaOnline = true;
        installedTags.add(tag);
        localStatusMsg = `Ready: ${tag} downloaded and selected.`;
      } catch (err) {
        localStatusMsg = `Download failed (${err.message || err}). Run: ollama pull ${tag}`;
      } finally {
        localPullBusy = false;
        await probeOllamaTags();
      }
    }

    function renderLocalSection() {
      localBox.innerHTML = "";
      const hdr = document.createElement("div");
      hdr.className = "emd-ai-local-hdr";
      const recTier = core.localTierSpec(hwScan.recommendedTier);
      const recModel = core.recommendedModelForTier(hwScan.recommendedTier);
      const title = document.createElement("span");
      title.textContent = `Local Models (${ollamaOnline === true ? "Ollama Ready" : ollamaOnline === false ? "Ollama Offline" : "Checking Ollama..."})`;
      const btnRow = document.createElement("span");
      btnRow.style.display = "inline-flex";
      btnRow.style.gap = "0.25rem";
      const scanBtn = document.createElement("button");
      scanBtn.type = "button";
      scanBtn.className = "emd-ai-mini-btn";
      scanBtn.textContent = "Scan";
      scanBtn.onclick = () => {
        hwScan = detectBrowserHardware();
        activeTierId = hwScan.recommendedTier;
        probeOllamaTags();
      };
      const refBtn = document.createElement("button");
      refBtn.type = "button";
      refBtn.className = "emd-ai-mini-btn";
      refBtn.textContent = "Check Ollama";
      refBtn.onclick = () => probeOllamaTags();
      btnRow.append(scanBtn, refBtn);
      hdr.append(title, btnRow);

      const hwLine = document.createElement("div");
      hwLine.className = "emd-ai-local-hw";
      const ramDesc = hwScan.info.ramGb
        ? `${hwScan.info.ramGb} GB${hwScan.info.ramCapped ? "+" : ""} browser RAM`
        : "RAM hidden by browser";
      const coreDesc = hwScan.info.cores ? `${hwScan.info.cores} CPU threads` : "CPU unknown";
      const gpuDesc = hwScan.info.gpuName ? ` · ${hwScan.info.gpuName}` : "";
      hwLine.textContent = `Machine: ${ramDesc}, ${coreDesc}${gpuDesc}. Suggested tier: ${recTier.label} (${recModel.tag}).`;

      const tiersRow = document.createElement("div");
      tiersRow.className = "emd-ai-local-tiers";
      for (const t of core.LOCAL_MODEL_TIERS) {
        const tb = document.createElement("button");
        tb.type = "button";
        tb.className =
          "emd-ai-tier-btn" +
          (t.id === activeTierId ? " is-active" : "") +
          (t.id === hwScan.recommendedTier ? " is-rec" : "");
        tb.textContent = t.label.replace(/\s*\(.*?\)/, "");
        tb.title = `${t.label} (${t.hardware})`;
        tb.onclick = () => {
          activeTierId = t.id;
          renderLocalSection();
        };
        tiersRow.appendChild(tb);
      }

      const tier = core.localTierSpec(activeTierId);
      const tierInfo = document.createElement("div");
      tierInfo.className = "emd-ai-local-hw";
      tierInfo.textContent = `${tier.label} · ${tier.hardware} — ${tier.description}`;

      const modelsList = document.createElement("div");
      modelsList.className = "emd-ai-local-models";
      for (const m of tier.models) {
        const isInstalled =
          installedTags.has(m.tag) || installedTags.has(`${m.tag}:latest`);
        const isSelected =
          (session.config.provider === "local" || session.config.provider === "ollama") &&
          session.config.model === m.tag;
        const card = document.createElement("div");
        card.className = "emd-ai-local-card" + (isSelected ? " is-selected" : "");

        const top = document.createElement("div");
        top.className = "emd-ai-local-card-top";
        const nameEl = document.createElement("span");
        nameEl.textContent = `${m.label} (${m.tag})`;
        const badges = document.createElement("span");
        badges.style.display = "inline-flex";
        badges.style.gap = "0.2rem";
        const sz = document.createElement("span");
        sz.className = "emd-ai-badge";
        sz.textContent = `${m.size} · ${m.minRamGb}GB+`;
        badges.appendChild(sz);
        if (m.recommended) {
          const rb = document.createElement("span");
          rb.className = "emd-ai-badge is-rec";
          rb.textContent = "Recommended";
          badges.appendChild(rb);
        }
        if (isInstalled) {
          const ib = document.createElement("span");
          ib.className = "emd-ai-badge is-inst";
          ib.textContent = "Installed";
          badges.appendChild(ib);
        }
        top.append(nameEl, badges);

        const meta = document.createElement("div");
        meta.className = "emd-ai-local-meta";
        meta.textContent = m.note;

        const actions = document.createElement("div");
        actions.className = "emd-ai-local-actions";
        if (isInstalled) {
          const useBtn = document.createElement("button");
          useBtn.type = "button";
          useBtn.className = "emd-ai-mini-btn" + (isSelected ? " is-active" : "");
          useBtn.textContent = isSelected ? "Using" : "Use Model";
          useBtn.onclick = () => {
            localStatusMsg = `Selected installed model ${m.tag}.`;
            applyLocalModelSelection(m.tag);
          };
          actions.appendChild(useBtn);
        } else {
          const dlBtn = document.createElement("button");
          dlBtn.type = "button";
          dlBtn.className = "emd-ai-mini-btn";
          dlBtn.disabled = localPullBusy;
          dlBtn.textContent =
            localPullBusy && session.config.model === m.tag ? "Downloading..." : "Download & Use";
          dlBtn.onclick = () => pullAndUseOllamaModel(m.tag);
          const useAnyway = document.createElement("button");
          useAnyway.type = "button";
          useAnyway.className = "emd-ai-mini-btn";
          useAnyway.textContent = "Select";
          useAnyway.onclick = () => {
            localStatusMsg = `Selected ${m.tag} (run "ollama pull ${m.tag}" if not cached).`;
            applyLocalModelSelection(m.tag);
          };
          actions.append(dlBtn, useAnyway);
        }
        const copyCli = document.createElement("button");
        copyCli.type = "button";
        copyCli.className = "emd-ai-mini-btn";
        copyCli.textContent = "Copy CLI";
        copyCli.onclick = () => {
          navigator.clipboard?.writeText(`ollama pull ${m.tag}`).catch(() => {});
          copyCli.textContent = "Copied";
          setTimeout(() => {
            copyCli.textContent = "Copy CLI";
          }, 1200);
        };
        actions.appendChild(copyCli);

        card.append(top, meta, actions);
        modelsList.appendChild(card);
      }

      localBox.append(hdr, hwLine, tiersRow, tierInfo, modelsList);
      if (localStatusMsg) {
        const st = document.createElement("div");
        st.className = "emd-ai-local-status";
        st.textContent = localStatusMsg;
        localBox.appendChild(st);
      }
    }
    renderLocalSection();

    cfgPanel.append(
      makeField("Backend Preset", provSelect),
      makeField("Endpoint URL", epInput),
      makeField("Model", modelInput),
      makeField("API Key / Token", keyInput),
      confirmLabel,
      hermesMcpLabel,
      localBox
    );

    const chipsBar = document.createElement("div");
    chipsBar.className = "emd-ai-chips";

    const msgsEl = document.createElement("div");
    msgsEl.className = "emd-ai-msgs";

    const pendingSlot = document.createElement("div");
    pendingSlot.className = "emd-ai-pending-slot";

    const composer = document.createElement("div");
    composer.className = "emd-ai-composer";
    const textarea = document.createElement("textarea");
    textarea.placeholder = "Ask or instruct changes to your Event Model… (Enter to send)";
    const sendBtn = document.createElement("button");
    sendBtn.type = "button";
    sendBtn.className = "emd-ai-send-btn";
    sendBtn.textContent = "Send";
    composer.append(textarea, sendBtn);

    const toggleSubpanel = (which) => {
      const isSetup = which === "setup" && !setupPanel.classList.contains("is-open");
      const isCfg = which === "settings" && !cfgPanel.classList.contains("is-open");
      setupPanel.classList.toggle("is-open", isSetup);
      cfgPanel.classList.toggle("is-open", isCfg);
      setupBtn.classList.toggle("is-active", isSetup);
      cfgBtn.classList.toggle("is-active", isCfg);
      if (isSetup) renderSetupSnippets();
      if (isCfg) {
        renderLocalSection();
        probeOllamaTags();
      }
    };
    setupBtn.addEventListener("click", () => toggleSubpanel("setup"));
    cfgBtn.addEventListener("click", () => toggleSubpanel("settings"));
    clearBtn.addEventListener("click", () => {
      session.history = [];
      session.uiMessages = [];
      session.pendingApproval = null;
      renderDrawer();
    });
    closeBtn.addEventListener("click", () => setDrawerOpen(false));
    sendBtn.addEventListener("click", () => {
      if (session.busy) {
        if (session.abortCtrl) session.abortCtrl.abort();
        return;
      }
      const txt = textarea.value.trim();
      if (!txt) return;
      textarea.value = "";
      sendPrompt(txt);
    });
    textarea.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendBtn.click();
      }
    });

    drawer.append(hdr, capsBar, setupPanel, cfgPanel, chipsBar, msgsEl, pendingSlot, composer);
    document.body.appendChild(drawer);
    return drawer;
  }

  function setDrawerOpen(open) {
    if (!session) return;
    session.open = !!open;
    if (session.drawer) {
      session.drawer.classList.toggle("is-open", session.open);
    }
    document.body.classList.toggle("emd-ai-open", session.open);
    const btn = document.getElementById(BTN_ID);
    if (btn) btn.setAttribute("aria-expanded", session.open ? "true" : "false");
    window.dispatchEvent(new Event("emd:dialog-change"));
    if (session.open) {
      renderDrawer();
      const ta = session.drawer && session.drawer.querySelector("textarea");
      if (ta) ta.focus();
    }
  }

  async function continueLoop(stepsLeft) {
    if (!session || session.stopped || !window.emdAiCore) return;
    if (stepsLeft <= 0) {
      session.busy = false;
      session.uiMessages.push({ kind: "error", text: "Stopped after maximum tool steps." });
      renderDrawer();
      return;
    }

    const core = window.emdAiCore;
    const caps = currentCapabilities();
    const tools = core.buildToolDefinitions({ canEdit: caps.edit, canAnalyze: caps.analyzer });
    let ast = "";
    try {
      ast = window.emd && typeof window.emd.getAst === "function" ? window.emd.getAst() : "";
    } catch (_) {}
    let analysisSummary = null;
    if (caps.analyzer && window.emdAnalyzer && typeof window.emdAnalyzer.analyze === "function") {
      try {
        analysisSummary = window.emdAnalyzer.analyze();
      } catch (_) {}
    }

    const sysMsg = {
      role: "system",
      content: core.buildSystemPrompt({
        title: document.title || "EMD",
        ast,
        capabilities: caps,
        analysisSummary,
      }),
    };

    const reqSpec = core.buildProviderRequest(session.config, [sysMsg, ...session.history], tools);
    session.abortCtrl = new AbortController();
    let parsed;
    try {
      const res = await fetch(reqSpec.url, {
        method: "POST",
        headers: reqSpec.headers,
        body: JSON.stringify(reqSpec.body),
        signal: session.abortCtrl.signal,
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        throw new Error(`HTTP ${res.status}: ${errText || res.statusText}`);
      }
      const data = await res.json();
      parsed = core.parseProviderResponse(reqSpec.format, data);
    } catch (err) {
      if (err && err.name === "AbortError") {
        session.busy = false;
        session.abortCtrl = null;
        renderDrawer();
        return;
      }
      session.busy = false;
      session.abortCtrl = null;
      const isHermes = session.config.provider === "hermes";
      const hint = isHermes
        ? "\nTip: Ensure `hermes gateway` is running with API_SERVER_ENABLED=true and API_SERVER_CORS_ORIGINS=" +
          (location.origin || "http://127.0.0.1:8123") +
          " in ~/.hermes/.env (see Setup)."
        : "";
      session.uiMessages.push({
        kind: "error",
        text: (err && err.message ? err.message : String(err)) + hint,
      });
      renderDrawer();
      return;
    }

    if (parsed.text) {
      session.uiMessages.push({ kind: "assistant", text: parsed.text });
    }
    session.history.push({
      role: "assistant",
      content: parsed.text || "",
      toolCalls: parsed.toolCalls,
    });

    if (!parsed.toolCalls || !parsed.toolCalls.length) {
      session.busy = false;
      session.abortCtrl = null;
      renderDrawer();
      return;
    }

    await runToolCalls(parsed.toolCalls, 0, stepsLeft - 1);
  }

  async function runToolCalls(calls, idx, stepsLeft) {
    if (!session || session.stopped || !window.emdAiCore) return;
    if (idx >= calls.length) {
      await continueLoop(stepsLeft);
      return;
    }
    const call = calls[idx];
    if (window.emdAiCore.isEditToolName(call.name) && session.config.confirmEdits) {
      session.pendingApproval = { call, remaining: calls.slice(idx + 1), stepsLeft };
      renderDrawer();
      return;
    }
    let out;
    try {
      const res = executeBoardTool(call.name, call.arguments);
      out = typeof res === "string" ? res : JSON.stringify(res);
    } catch (err) {
      out = JSON.stringify({ error: err && err.message ? err.message : String(err) });
    }
    const preview = out.length > 260 ? out.slice(0, 260) + "…" : out;
    session.uiMessages.push({ kind: "tool", text: `Tool ${call.name} -> ${preview}` });
    session.history.push({
      role: "tool",
      toolCallId: call.id,
      name: call.name,
      content: out,
    });
    renderDrawer();
    await runToolCalls(calls, idx + 1, stepsLeft);
  }

  async function resolvePendingEdit(approved) {
    if (!session || !session.pendingApproval) return;
    const { call, remaining, stepsLeft } = session.pendingApproval;
    session.pendingApproval = null;
    let out;
    if (approved) {
      try {
        const res = executeBoardTool(call.name, call.arguments);
        out = typeof res === "string" ? res : JSON.stringify(res);
      } catch (err) {
        out = JSON.stringify({ error: err && err.message ? err.message : String(err) });
      }
      session.uiMessages.push({ kind: "tool", text: `Applied ${call.name}` });
    } else {
      out = JSON.stringify({ skipped: true, reason: "User declined applying this edit." });
      session.uiMessages.push({ kind: "tool", text: `Skipped ${call.name}` });
    }
    session.history.push({
      role: "tool",
      toolCallId: call.id,
      name: call.name,
      content: out,
    });
    renderDrawer();
    await runToolCalls(remaining, 0, stepsLeft);
  }

  function sendPrompt(text) {
    if (!session || session.busy || !text) return;
    if (!window.emdAiCore) return;
    session.busy = true;
    session.uiMessages.push({ kind: "user", text });
    session.history.push({ role: "user", content: text });
    renderDrawer();
    continueLoop(6);
  }

  function install(ctx) {
    if (session) return;
    const root = (ctx && ctx.root) || document.querySelector("main.emd");
    if (!root) return;

    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
    }

    session = {
      stopped: false,
      open: false,
      busy: false,
      abortCtrl: null,
      config: {
        provider: "hermes",
        endpoint: "http://127.0.0.1:8642/v1/chat/completions",
        model: "hermes-agent",
        apiKey: "",
        confirmEdits: false,
        useHermesMcp: false,
      },
      history: [],
      uiMessages: [],
      pendingApproval: null,
      drawer: null,
      onModulesChanged: null,
      onSettingsMounted: null,
    };

    const toggleDrawer = () => setDrawerOpen(!session.open);
    makeToolbarButton(toggleDrawer);

    const onSettingsMounted = () => makeToolbarButton(toggleDrawer);
    const onModulesChanged = () => {
      if (session) renderDrawer();
    };
    window.addEventListener("emd:settings-mounted", onSettingsMounted);
    window.addEventListener("emd:modules-changed", onModulesChanged);
    session.onSettingsMounted = onSettingsMounted;
    session.onModulesChanged = onModulesChanged;

    ensureCoreLoaded((core) => {
      if (!session || session.stopped) return;
      session.config = loadConfig(core);
      session.drawer = buildDrawerDom(core);
      renderDrawer();
    });
  }

  function uninstall() {
    if (!session) return;
    session.stopped = true;
    if (session.abortCtrl) {
      try {
        session.abortCtrl.abort();
      } catch (_) {}
    }
    if (session.onSettingsMounted) {
      window.removeEventListener("emd:settings-mounted", session.onSettingsMounted);
    }
    if (session.onModulesChanged) {
      window.removeEventListener("emd:modules-changed", session.onModulesChanged);
    }
    document.body.classList.remove("emd-ai-open");
    const btn = document.getElementById(BTN_ID);
    if (btn) btn.remove();
    const drawer = document.getElementById(DRAWER_ID);
    if (drawer) drawer.remove();
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
    session = null;
  }

  host.register({ id: "ai", install, uninstall });
})();
