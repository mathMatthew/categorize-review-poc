import { App } from "@modelcontextprotocol/ext-apps";

type Item = { id: string; text: string; proposed_category: string };
type Payload = { items: Item[]; categories: string[] };

const subtitleEl = document.getElementById("subtitle") as HTMLParagraphElement;
const listEl = document.getElementById("items") as HTMLUListElement;
const summaryEl = document.getElementById("summary") as HTMLSpanElement;
const approveBtn = document.getElementById("approve") as HTMLButtonElement;

let payload: Payload | null = null;
let decisions = new Map<string, string>();
let submitted = false;

const app = new App({ name: "Categorize Review POC", version: "0.1.0" });

app.ontoolresult = (result) => {
  const text = result.content?.find((c) => c.type === "text")?.text;
  if (!text) {
    subtitleEl.textContent = "No data from tool call.";
    return;
  }
  try {
    payload = JSON.parse(text) as Payload;
    render();
  } catch (e) {
    subtitleEl.textContent = "Failed to parse tool result.";
    console.error(e);
  }
};

function render() {
  if (!payload) return;
  decisions = new Map(payload.items.map((i) => [i.id, i.proposed_category]));
  subtitleEl.textContent = `Claude categorized ${payload.items.length} items. Override any you disagree with, then approve.`;
  listEl.innerHTML = "";

  for (const item of payload.items) {
    const li = document.createElement("li");
    li.dataset.id = item.id;

    const textDiv = document.createElement("div");
    textDiv.className = "item-text";
    const idSpan = document.createElement("span");
    idSpan.className = "item-id";
    idSpan.textContent = `#${item.id}`;
    textDiv.appendChild(idSpan);
    textDiv.appendChild(document.createTextNode(item.text));

    const select = document.createElement("select");
    for (const c of payload.categories) {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      if (c === item.proposed_category) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener("change", () => {
      decisions.set(item.id, select.value);
      li.classList.toggle("overridden", select.value !== item.proposed_category);
      updateSummary();
    });

    li.appendChild(textDiv);
    li.appendChild(select);
    listEl.appendChild(li);
  }

  approveBtn.disabled = false;
  updateSummary();
}

function updateSummary() {
  if (!payload) return;
  const overrides = payload.items.filter(
    (i) => decisions.get(i.id) !== i.proposed_category,
  ).length;
  summaryEl.textContent =
    overrides === 0
      ? `All ${payload.items.length} accepted as proposed.`
      : `${overrides} overridden, ${payload.items.length - overrides} accepted.`;
}

approveBtn.addEventListener("click", async () => {
  if (!payload || submitted) return;
  submitted = true;
  approveBtn.disabled = true;
  approveBtn.textContent = "Sending…";

  const finalDecisions = payload.items.map((i) => ({
    id: i.id,
    text: i.text,
    proposed_category: i.proposed_category,
    final_category: decisions.get(i.id) ?? i.proposed_category,
    overridden: decisions.get(i.id) !== i.proposed_category,
  }));

  const summary = {
    total: finalDecisions.length,
    accepted: finalDecisions.filter((d) => !d.overridden).length,
    overridden: finalDecisions.filter((d) => d.overridden).length,
  };

  const message =
    `The user approved the categorizations. Summary: ` +
    `${summary.accepted}/${summary.total} accepted as proposed, ` +
    `${summary.overridden} overridden.\n\n` +
    `Final decisions (JSON):\n\`\`\`json\n${JSON.stringify(finalDecisions, null, 2)}\n\`\`\``;

  const result = await app.sendMessage({
    role: "user",
    content: [{ type: "text", text: message }],
  });

  if (result?.isError) {
    approveBtn.textContent = "Send failed — retry";
    approveBtn.disabled = false;
    submitted = false;
    return;
  }

  approveBtn.textContent = "Sent ✓";
  approveBtn.classList.add("done");
});

app.connect();
