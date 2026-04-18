# categorize-review-poc

A Claude Cowork plugin that lets Claude categorize a list of items and have you review/approve the proposed categories in an interactive UI inside the chat — like a subagent that returns with structured results for you to confirm.

Built on the [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview) extension. When the user clicks Approve, the decisions travel back to Claude via `app.sendMessage` and the next turn picks up with them.

## Who's this for?

- **Person A (builder / you):** clones this repo, builds the plugin, shares the folder with a teammate.
- **Person B (teammate, non-dev):** runs a one-click installer and uses the skill in Cowork. Doesn't need Node, Python, or any other tooling pre-installed.

## Target environment

**Windows + Claude Desktop with Cowork.** Single target for now — Mac/Linux could be added later but aren't supported.

## For Person B (using it)

See [`plugin/INSTALL.md`](plugin/INSTALL.md).

TL;DR: double-click `plugin/install.cmd`, paste a path into Cowork's Customize menu, restart Claude, go.

## For Person A (building / modifying it)

### Develop

```bash
npm install
npm run build        # builds UI + server bundle + copies UI next to server
npm run dev          # HTTP transport on localhost:3001 for iterative work
```

Source layout:

```
main.ts              # MCP transport: stdio or HTTP
server.ts            # tool + resource registration
src/
  mcp-app.ts         # iframe UI logic
  styles.css
  ...
mcp-app.html         # iframe shell (built by vite)
```

Build outputs go into `plugin/server/` which is what ships with the plugin.

### Plugin layout

```
.claude-plugin/
  marketplace.json   # Cowork's entry point
plugin/
  plugin.json        # manifest
  .mcp.json          # MCP server command (separate file due to bug #16143)
  install.cmd        # double-click wrapper for install.ps1
  install.ps1        # downloads portable Node into runtimes/
  INSTALL.md         # Person B's install guide
  server/
    server.bundle.js # prebuilt esbuild output — no node_modules needed
    mcp-app.html     # prebuilt iframe
  skills/
    categorize-review/
      SKILL.md       # tells Claude when and how to invoke the tool
  runtimes/          # populated by install.ps1 (gitignored)
```

### After code changes

```bash
npm run build
git commit -am "..."
git push
```

Person B pulls, runs the installer again if needed, re-adds/re-installs the plugin in Cowork.

## Key API notes

- `app.sendMessage({ role: "user", content: [...] })` is the mechanism the iframe uses to push decisions back into the conversation. NOT `updateModelContext` — that name is in some docs but not in the shipping SDK (v1.6.0).
- Plugin MCP servers auto-start when the plugin is enabled in Cowork.
- The server runs on the host (your machine), not inside Cowork's VM — Cowork doesn't host plugin MCP servers.
- Inline `mcpServers` in `plugin.json` is silently dropped (issue #16143 still open), so the config lives in `.mcp.json`.

## License

MIT
