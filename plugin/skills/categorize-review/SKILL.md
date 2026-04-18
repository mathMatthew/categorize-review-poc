---
name: categorize-review
description: Categorize a list of items (expenses, tickets, tasks, documents, anything) and have the user review and approve your proposed categories in an interactive UI before you continue.
when_to_use: When the user asks you to categorize, tag, classify, or bucket a batch of items and you want them to confirm your choices before acting on them. Especially good when the user mentions reviewing, approving, or double-checking.
---

# Categorize & Review

You categorize items, then the user approves them in an interactive UI inside the chat. After they approve, you continue based on their final decisions.

## How to use

1. **Read the items.** If the user points at a file or data, read it yourself. You may also be handed items inline in the message.
2. **Propose categories.** Come up with a small list of categories (5-10, no more). You may suggest your own list or use categories the user named.
3. **Propose a category for each item.** One of your categories per item.
4. **Call the `open-review` tool** with this shape:
   ```json
   {
     "items": [
       {"id": "1", "text": "Original item text", "proposed_category": "your pick"},
       ...
     ],
     "categories": ["all", "allowed", "categories", "for", "override", "dropdown"]
   }
   ```
5. **Wait.** The tool returns after showing the UI — your job is to stop and wait for the user's next message. It will arrive as a user-role message containing the final approved decisions in JSON. Do NOT act further until you see it.
6. **When you receive the approved decisions, continue.** Typical follow-up: write the results to a file, summarize, take the next action the user asked for.

## Important

- The `open-review` UI is the user's chance to override your categorizations. Do not second-guess the returned final_category values — treat them as authoritative.
- If `overridden` is true for an item, that's the user correcting you; notice the pattern for the future but don't argue.
- Keep category names short and consistent across items.

## Example

User: "Look at sample-items.txt and categorize each one as subscription, food, tax, utilities, one-time purchase, or other."

You:
1. Read `sample-items.txt`
2. For each of the 10 items, pick one of the 6 categories
3. Call `open-review` with items and categories arrays
4. Stop and wait for the user's approval message
5. When it arrives, write the final categorizations to `categorized.json`
