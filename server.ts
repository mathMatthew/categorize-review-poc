import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const HTML_CANDIDATES = [
  path.join(HERE, "mcp-app.html"),
  path.join(HERE, "dist", "mcp-app.html"),
];

async function readHtml(): Promise<string> {
  for (const p of HTML_CANDIDATES) {
    try {
      return await fs.readFile(p, "utf-8");
    } catch {
      continue;
    }
  }
  throw new Error(
    `mcp-app.html not found. Looked in: ${HTML_CANDIDATES.join(", ")}`,
  );
}

const RESOURCE_URI = "ui://categorize-review/app.html";

const itemSchema = z.object({
  id: z.string(),
  text: z.string(),
  proposed_category: z.string(),
});

export function createServer(): McpServer {
  const server = new McpServer({
    name: "Categorize Review POC",
    version: "0.1.0",
  });

  registerAppTool(
    server,
    "open-review",
    {
      title: "Open Categorization Review",
      description:
        "Open an interactive review UI so the user can approve or override your proposed categorizations. " +
        "Pass the items you have already categorized. " +
        "After calling this tool, wait for the user's next message — it will contain the final approved decisions. " +
        "Do NOT continue on your own; the user must click Approve first.",
      inputSchema: {
        items: z.array(itemSchema).describe("Items you have categorized."),
        categories: z
          .array(z.string())
          .describe("Allowed categories for the override dropdown."),
      },
      _meta: { ui: { resourceUri: RESOURCE_URI } },
    },
    async ({ items, categories }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify({ items, categories }),
        },
      ],
    }),
  );

  registerAppResource(
    server,
    RESOURCE_URI,
    RESOURCE_URI,
    {},
    async () => {
      const html = await readHtml();
      return {
        contents: [
          { uri: RESOURCE_URI, mimeType: RESOURCE_MIME_TYPE, text: html },
        ],
      };
    },
  );

  return server;
}
