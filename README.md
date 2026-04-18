# categorize-review-poc

Minimal MCP App proof-of-concept: Claude categorizes a list of items in-chat, renders an interactive review UI inside Claude Desktop / Cowork via the [MCP Apps extension](https://modelcontextprotocol.io/extensions/apps/overview), the user approves or overrides, and Claude picks up the final decisions on its next turn.

No external API calls — the categorization happens inside the chat, and the round-trip uses only the MCP Apps `postMessage` protocol.

## Flow

1. You ask Claude to categorize the items in `sample-items.txt`.
2. Claude reads the file, produces initial categorizations itself.
3. Claude calls the `open-review` tool with its proposals.
4. Cowork renders an inline iframe showing all items with category dropdowns.
5. You override any you disagree with, click **Approve all**.
6. The iframe calls `app.sendMessage({ role: "user", content: ... })` to post the final decisions as a user message.
7. Claude sees them on the next turn and continues (e.g., writes a summary file).

## Requirements

- Node.js 20+
- Claude Desktop or Cowork with MCP Apps support (Jan 2026+)

## Install

```bash
git clone https://github.com/mathMatthew/categorize-review-poc.git
cd categorize-review-poc
npm install
npm run build
```

## Connect to Claude Desktop / Cowork

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows) or `~/.config/Claude/claude_desktop_config.json` (Linux) and add:

```json
{
  "mcpServers": {
    "categorize-review": {
      "command": "bash",
      "args": [
        "-c",
        "cd /absolute/path/to/categorize-review-poc && npm run start:stdio"
      ]
    }
  }
}
```

Replace `/absolute/path/to/categorize-review-poc` with the real path. Restart Claude Desktop.

## Try it in Cowork

Open Cowork in the folder containing `sample-items.txt` and say:

> Read sample-items.txt, propose a category for each item (one of: subscription, food, tax, utilities, one-time purchase, other), then call the open-review tool so I can approve them.

Claude will categorize, the review UI will render inline, you approve, and Claude continues.

## Dev mode (HTTP)

```bash
npm run dev
```

Server listens on `http://localhost:3001/mcp` (streamable HTTP). Useful for testing with MCP Inspector or custom hosts.

## Structure

```
main.ts          # transport: stdio (for Claude Desktop) or HTTP (for dev)
server.ts        # MCP server — registers open-review tool + ui:// resource
mcp-app.html     # iframe entry (bundled to single file via vite-plugin-singlefile)
src/
  mcp-app.ts     # iframe logic: render list, track overrides, sendMessage on approve
  styles.css
sample-items.txt # 10 demo items to categorize
```

## Key API surface used

- `@modelcontextprotocol/ext-apps/server` — `registerAppTool`, `registerAppResource`
- `@modelcontextprotocol/ext-apps` (iframe) — `App`, `app.ontoolresult`, `app.sendMessage`
- `@modelcontextprotocol/sdk` — `McpServer`, `StdioServerTransport`, `StreamableHTTPServerTransport`

`app.sendMessage({ role: "user", content: [...] })` is the mechanism that pushes the user's approved decisions back into the conversation so Claude continues on its next turn.

## License

MIT
