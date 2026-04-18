# Handoff — MCP App POC for Claude Cowork

This is a handoff document for a Claude session that's picking up mid-project. Read it fully before acting; we've already made several architectural decisions and discovered constraints that aren't obvious.

## The goal

Build a proof-of-concept for a **rich interactive experience inside Claude Cowork**. Not a one-off chat output — a real interactive UI rendered inline in the chat that the user can operate (buttons, forms, lists) and whose results flow back to Claude so it can continue working.

**Concrete example we're building:** Claude is asked to categorize 10 items (expenses, tasks, whatever). Claude produces its proposed categorizations itself — no separate API call. Claude then presents an inline review UI with dropdowns, the user overrides any they disagree with, clicks "Approve all," and Claude picks up the final decisions and continues (writes summary file, takes next action, etc.). Mental model: like a subagent that returns with structured results Claude then reacts to.

## The user's deployment vision

This is an **internal team tool**. Person A (builds it) shares with Person B (uses it). **Person B is a non-dev** and should not need to install Node, Python, or any developer tooling on their Windows machine. Target platform is **Windows + Claude Desktop with Cowork** (single-platform POC; Mac/Linux deferred). The user wants Person B to "start in the skill" — their mental entry point is the skill itself, not plugin-install ceremony.

## What we've learned (verified)

### MCP Apps is the correct primitive
- **MCP Apps extension**, spec dated Jan 26 2026 (`blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/`), GA in Claude on that date.
- An MCP tool returns a `ui://` resource; the host (Cowork) renders it in a sandboxed iframe inline in the chat.
- UI talks back to the agent via JSON-RPC over `postMessage`, using `@modelcontextprotocol/ext-apps` SDK (v1.6.0 current).
- **The canonical method to push user decisions back into the agent's context is `app.sendMessage({ role: "user", content: [...] })`.** Some secondary docs reference `updateModelContext` — that name is NOT in the shipping SDK v1.6.0. Confirmed by reading SDK types during build.

### Cowork's VM can't host plugin MCP servers
- Cowork's help docs say local MCP servers from plugins "run on your computer with the same permissions as any other program you run" (support.claude.com/en/articles/13837440).
- Reverse-engineering writeup at `pvieito.com/2026/01/inside-claude-cowork` confirms: MCP servers configured in Claude Desktop are proxied to the VM via the Claude SDK, but the server processes themselves run on the bare host, not inside the Lima/WSL2 VM.
- There is **no documented `${CLAUDE_PLATFORM}` variable** and **no way to target the VM** for a plugin `command` field.
- **Skills have no `mcpServers` field in their frontmatter.** Skills cannot directly spawn MCP servers. The unit that bundles MCP servers with lifecycle support is the **Plugin**.

### Two plugin formats exist; they're different
1. **Claude Code plugins** (`plugin.json` + `marketplace.json`), installed via a marketplace.
   - Variable: `${CLAUDE_PLUGIN_ROOT}`
   - Distribution: GitHub repo or local folder as a marketplace
2. **Desktop Extensions / MCPB** (`.mcpb` single-file bundle, `manifest.json`).
   - Variable: `${__dirname}`
   - Distribution: one file; user double-clicks and Claude shows install dialog
   - Canonical "send a teammate a file" format per Anthropic docs

### Known bugs to work around
- **anthropics/claude-code#16143** — inline `mcpServers` in `plugin.json` silently dropped. Use separate `.mcp.json`. Still open as of 2026-04-18.
- **#11597, #22706** — MCP servers on Windows have silent-failure reports. Diagnose via `%APPDATA%\Claude\logs\`.
- **#11657** — PowerShell MCP uses PS 5.1, not 7.

## Current repo state

GitHub: https://github.com/mathMatthew/categorize-review-poc

Layout as of this handoff:

```
.claude-plugin/
  marketplace.json              # Claude Code-style marketplace entry
plugin/
  plugin.json                   # Claude Code plugin manifest
  .mcp.json                     # separate file (bug #16143 workaround)
  install.cmd + install.ps1     # downloads portable Node 22 LTS to runtimes/
  INSTALL.md                    # Person B step-by-step
  server/
    server.bundle.js            # esbuild bundle — single file, zero node_modules
    mcp-app.html                # vite single-file bundle — iframe UI
  skills/
    categorize-review/
      SKILL.md                  # tells Claude when to invoke open-review
  runtimes/                     # gitignored; install.ps1 populates
main.ts + server.ts + src/      # TypeScript source (dev only; npm run build produces plugin/server/*)
```

**What works:**
- `npm install && npm run build` produces the bundles cleanly.
- Server speaks MCP correctly: `initialize`, `tools/list`, `resources/read` all verified over stdio via JSON-RPC stdin from command line.
- The `open-review` tool takes `{ items, categories }` and returns a JSON-encoded tool result; the iframe parses it and renders the list with per-row category dropdowns.
- Approve button calls `app.sendMessage` with the final decisions JSON.

**What isn't verified end-to-end:**
- The actual flow in Cowork on Windows. Iframe rendering, approve click, decisions-reach-Claude round-trip — none of that has been exercised live. The POC was protocol-tested on Linux only.

## Architectural decision pending — distribution mechanism

This is where we left off. Three candidate paths for Person A → Person B sharing:

### Option A — `.mcpb` with bundled Node
- Repackage as `manifest.json` using `${__dirname}` instead of `${CLAUDE_PLUGIN_ROOT}`
- Bundle a trimmed portable Node.js (~30–40 MB after trimming npm/docs/corepack) inside the zip
- Total `.mcpb` size: ~70 MB
- Person B: download file from GitHub Releases / Slack / shared drive → double-click → Claude install dialog → restart Cowork → done
- **Pros:** blessed Anthropic pattern, lowest friction per docs, most predictable
- **Cons:** 70 MB file; no install hook means Node must be bundled

### Option B — GitHub-hosted marketplace
- Keep current Claude Code plugin format
- Person B: `/plugin marketplace add mathMatthew/categorize-review-poc` in Claude Code-style UI
- Use a `SessionStart` hook to run `install.ps1` on first use (downloads Node to `${CLAUDE_PLUGIN_DATA}/`)
- **Pros:** small repo, auto-updates built in, no 70 MB distribution
- **Cons:** Cowork Desktop's UI for adding arbitrary GitHub marketplaces isn't explicitly documented. Ordering of `SessionStart` hook vs. MCP server spawn isn't guaranteed in docs — server might start before install.ps1 finishes, failing because node.exe isn't there yet.

### Option C — Install-skill pattern (novel, unverified)
- Person A posts the full plugin to GitHub
- Person A gives Person B a single small `SKILL.md` file whose content instructs Claude to install the real plugin (git clone, run install.ps1, write marketplace config, ask user to restart)
- Person B: drops `SKILL.md` in skills folder → asks Claude "use categorize-review" → Claude sets everything up autonomously → user restarts Cowork → full plugin is live
- **Pros:** true "start in the skill" experience; Claude's autonomy handles complexity; small distribution
- **Cons:** two unverified assumptions:
  1. Does Cowork actually load standalone `SKILL.md` files from a user skills folder (not part of a plugin)?
  2. Can Claude reliably modify Cowork's marketplace config from within Cowork while it's running?

## What to do next (session entering Cowork)

If you're the Claude picking this up in Cowork on the user's Windows machine:

1. **Verify your environment.** Are you actually running in Cowork on Windows? Check by listing a home folder or running `systeminfo`. The POC targets Windows specifically.
2. **Help the user decide between A, B, C above.** If they want fastest path to a working end-to-end test, Option A (`.mcpb`). If they care about the install-skill elegance, verify the two open questions for Option C first — don't commit effort without confirming.
3. **If picking A:**
   - Clone https://github.com/mathMatthew/categorize-review-poc on Windows
   - Write a `manifest.json` per MCPB spec (github.com/modelcontextprotocol/mcpb)
   - Download + trim Node.js 22 LTS Windows x64, place in `runtimes/node/`
   - Zip to `.mcpb`
   - Double-click to install, restart Cowork, invoke the skill with a test file
4. **If picking B or C:** answer the open questions first via experimentation, then proceed.

Key facts to preserve when picking up:

- `app.sendMessage({ role: "user", content: [...] })` is the iframe→agent mechanism (not `updateModelContext`)
- Use `.mcp.json`, not inline `mcpServers`, due to bug #16143
- Node 22 LTS Windows x64 is the target runtime
- The server is already bundled to a single JS file — no `npm install` needed on Person B's machine if we ship bundled Node
- `sample-items.txt` in the repo has 10 test expenses to demo with

## Key source URLs (for fresh reading if needed)

- MCP Apps overview: https://modelcontextprotocol.io/extensions/apps/overview
- MCP Apps launch (Anthropic): https://claude.com/blog/interactive-tools-in-claude
- ext-apps SDK + examples: https://github.com/modelcontextprotocol/ext-apps
- MCPB format spec: https://github.com/modelcontextprotocol/mcpb
- Cowork plugin docs: https://support.claude.com/en/articles/13837440-use-plugins-in-claude-cowork
- Claude Code plugins reference: https://code.claude.com/docs/en/plugins-reference
- Claude Code marketplaces: https://code.claude.com/docs/en/plugin-marketplaces
- Desktop Extensions / MCPB (Anthropic Engineering): https://www.anthropic.com/engineering/desktop-extensions
- Inside Claude Cowork (reverse-engineering writeup): https://pvieito.com/2026/01/inside-claude-cowork

## What NOT to do

- Don't trust older docs that mention `updateModelContext` — it's not in the shipping SDK.
- Don't put `mcpServers` inline in `plugin.json` — it silently drops (bug #16143).
- Don't assume Cowork's VM can host an MCP server — it can't.
- Don't assume the Cowork Desktop UI supports arbitrary local folder marketplaces without verifying — that's only explicitly documented for Claude Code CLI.
- Don't rebuild what's already built — the esbuild server bundle + vite UI bundle work; just repackage them for whichever distribution path is chosen.
