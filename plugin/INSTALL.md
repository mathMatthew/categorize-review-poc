# Install — categorize-review plugin

Setting up this plugin on Windows takes 2 minutes.

## What you need

- **Claude Desktop** with Cowork (the Desktop app you probably already have).
- A Windows machine. That's it — you don't need Node, Python, or anything else installed.

## Steps

### 1. Run the installer

In the `plugin` folder you were given, **double-click `install.cmd`**.

A PowerShell window will open, download a portable Node.js runtime (~30 MB), and show you a path to paste into Cowork. Leave that window open for the next step.

### 2. Add the plugin to Cowork

1. Open **Claude** (the Desktop app).
2. Click **Customize** in the left sidebar.
3. Click **Browse plugins** → **Add marketplace**.
4. Paste the path the installer showed you (ends with `\marketplace.json`).
5. You'll see a plugin called **categorize-review** — click **Install**.
6. **Restart Claude.**

### 3. Use it

In Cowork, try:

> "Read items.txt and categorize each item as one of: subscription, food, tax, utilities, one-time purchase, other."

Claude will pick categories, then show you an interactive review. You can override any you disagree with, then click **Approve all**. Claude picks up your decisions and continues.

## Troubleshooting

- **install.cmd closes immediately.** Open PowerShell manually, `cd` into the `plugin` folder, and run `.\install.ps1` directly — you'll see the full error.
- **Claude doesn't seem to know about the skill.** Make sure you fully quit and reopened Claude after installing the plugin.
- **The review UI doesn't render.** Check `%APPDATA%\Claude\logs\` for MCP server errors from `categorize-review`.
