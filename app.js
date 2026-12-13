// Aashirvaad is a small frontend-only demo. The browser stores its messages
// locally so both roles can try the same greeting on this one device.
const STORAGE_KEY = "aashirvaad-demo-v1";
const starterGreeting = "Pranam Maa & Papa. I hope your day begins with a smile. Thinking of you both from here.";

const starterState = {
  role: "student",
  transactions: [
    {
      id: "welcome-message",
      sender: "Anaya",
      recipient: "Maa & Papa",
      greeting: starterGreeting,
      status: "pending",
      blessing: "",
      blessingDraft: "",
      createdAt: Date.now() - 1000 * 60 * 7,
    },
  ],
};

// Restore the demo from this browser, or start with one sample greeting.
function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(starterState);

    const parsed = JSON.parse(saved);
    return {
      role: parsed.role === "parent" ? "parent" : "student",
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : structuredClone(starterState.transactions),
    };
  } catch {
    return structuredClone(starterState);
  }
}

let state = loadState();
let toastTimer;

const studentView = document.querySelector("#student-view");
const parentView = document.querySelector("#parent-view");
const inboxList = document.querySelector("#inbox-list");
const exchangeList = document.querySelector("#exchange-list");
const greetingField = document.querySelector("#greeting");
const greetingCount = document.querySelector("#greeting-count");
const toast = document.querySelector("#toast");

// Escape text before placing it into HTML. This keeps typed messages as text.
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The app still works for this visit if browser storage is unavailable.
  }
}

function sortedTransactions() {
  return [...state.transactions].sort((first, second) => second.createdAt - first.createdAt);
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(timestamp));
}

function statusText(status) {
  if (status === "blessed") return "Blessing sent";
  if (status === "accepted") return "Greeting received";
  return "Waiting for a blessing";
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function updateRoleButtons() {
  document.querySelectorAll("[data-role]").forEach((button) => {
    const active = button.dataset.role === state.role;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  const pendingCount = state.transactions.filter((item) => item.status === "pending").length;
  const count = document.querySelector("#inbox-count");
  count.textContent = String(pendingCount);
  count.classList.toggle("has-count", pendingCount > 0);
  count.setAttribute("aria-label", `${pendingCount} pending ${pendingCount === 1 ? "greeting" : "greetings"}`);
}

function renderStudentTimeline() {
  const items = sortedTransactions().slice(0, 3);

  if (items.length === 0) {
    exchangeList.innerHTML = '<div class="exchange-empty">Your first greeting will appear here. Send a little love home to begin.</div>';
    return;
  }

  exchangeList.innerHTML = items.map((item) => {
    const blessed = item.status === "blessed";
    const statusClass = blessed ? "blessed" : "";
    const status = blessed ? "A blessing is waiting for you" : item.status === "accepted" ? "Your greeting was received" : "Waiting for your family to reply";

    return `
      <article class="exchange-item ${blessed ? "is-blessed" : ""}">
        <div class="exchange-meta">
          <span class="exchange-sender"><span class="mini-avatar">A</span> You sent pranam</span>
          <time class="exchange-time">${formatTime(item.createdAt)}</time>
        </div>
        <p class="exchange-message">${escapeHTML(item.greeting)}</p>
        <span class="exchange-status ${statusClass}">${status}</span>
        ${blessed ? `<div class="blessing-preview">${escapeHTML(item.blessing)}</div>` : ""}
      </article>`;
  }).join("");
}

function renderInboxCard(item) {
  const stateLabel = statusText(item.status);
  const labelClass = item.status === "blessed" ? "blessed" : item.status === "accepted" ? "accepted" : "";
  const action = item.status === "pending"
    ? `<button class="accept-button" type="button" data-action="accept" data-id="${escapeHTML(item.id)}">Accept this greeting <span aria-hidden="true">♡</span></button>`
    : "";
  const acceptedMessage = item.status === "accepted"
    ? '<div class="accepted-message"><strong>Greeting received with love.</strong>Now send a few words of blessing to let Anaya know you are with her.</div>'
    : "";
  const blessingForm = item.status === "accepted" ? `
    <form class="blessing-form" data-blessing-form="${escapeHTML(item.id)}">
      <p class="blessing-prompt">What would you like to bless them with?</p>
      <p class="phrase-label">A FEW WORDS TO GET YOU STARTED</p>
      <div class="phrase-chips">
        ${[
          "May every step bring you joy and success. We are always with you.",
          "May God keep you safe and guide you, today and always.",
          "Our blessings and love are always with you.",
        ].map((phrase) => `<button class="phrase-chip ${item.blessingDraft === phrase ? "selected" : ""}" type="button" data-phrase="${escapeHTML(phrase)}" data-id="${escapeHTML(item.id)}">${escapeHTML(phrase.split(".")[0])}…</button>`).join("")}
      </div>
      <label class="field-label" for="blessing-${escapeHTML(item.id)}" style="display:block;margin-top:12px">YOUR BLESSING</label>
      <textarea id="blessing-${escapeHTML(item.id)}" name="blessing" maxlength="240" required placeholder="Write a blessing from your heart…">${escapeHTML(item.blessingDraft)}</textarea>
      <button class="blessing-send" type="submit">Send your blessing <span aria-hidden="true">↗</span></button>
    </form>` : "";
  const sentBlessing = item.status === "blessed"
    ? `<div class="blessing-sent">${escapeHTML(item.blessing)}</div>`
    : "";

  return `
    <article class="inbox-card" data-card-id="${escapeHTML(item.id)}">
      <div class="inbox-card-head">
        <div class="sender-block">
          <span class="sender-avatar" aria-hidden="true">${escapeHTML(item.sender.slice(0, 1))}</span>
          <div><p class="sender-name">${escapeHTML(item.sender)} <span style="font-weight:400;color:#999b8f">· your child</span></p><p class="sender-note">Sent ${formatTime(item.createdAt)} · To ${escapeHTML(item.recipient)}</p></div>
        </div>
        <span class="status-pill ${labelClass}">${stateLabel}</span>
      </div>
      <p class="inbox-greeting">${escapeHTML(item.greeting)}</p>
      <p class="received-line"><span aria-hidden="true">✧</span> A small moment of love, sent from afar</p>
      ${action}${acceptedMessage}${blessingForm}${sentBlessing}
    </article>`;
}

function render() {
  updateRoleButtons();
  studentView.hidden = state.role !== "student";
  parentView.hidden = state.role !== "parent";

  const items = sortedTransactions();
  renderStudentTimeline();
  inboxList.innerHTML = items.length
    ? items.map(renderInboxCard).join("")
    : '<div class="inbox-empty"><strong>No greetings just yet.</strong>When your child sends a pranam, it will find its way here.</div>';

  greetingCount.textContent = `${greetingField.value.length} / 240`;
}

document.querySelectorAll("[data-role]").forEach((button) => {
  button.addEventListener("click", () => {
    state.role = button.dataset.role;
    saveState();
    render();
  });
});

greetingField.addEventListener("input", () => {
  greetingCount.textContent = `${greetingField.value.length} / 240`;
});

document.querySelector("#greeting-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const greeting = greetingField.value.trim();
  if (!greeting) {
    showToast("Write a few words before sending your pranam.");
    greetingField.focus();
    return;
  }

  state.transactions.unshift({
    id: `greeting-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    sender: "Anaya",
    recipient: document.querySelector("#recipient").value,
    greeting,
    status: "pending",
    blessing: "",
    blessingDraft: "",
    createdAt: Date.now(),
  });
  saveState();
  render();
  showToast("Your pranam is on its way home. ♡");
});

inboxList.addEventListener("click", (event) => {
  const acceptButton = event.target.closest('[data-action="accept"]');
  if (acceptButton) {
    const item = state.transactions.find((transaction) => transaction.id === acceptButton.dataset.id);
    if (!item) return;
    item.status = "accepted";
    item.acceptedAt = Date.now();
    saveState();
    render();
    showToast("Greeting accepted with love.");
    return;
  }

  const phraseButton = event.target.closest("[data-phrase]");
  if (phraseButton) {
    const item = state.transactions.find((transaction) => transaction.id === phraseButton.dataset.id);
    const field = document.querySelector(`#blessing-${CSS.escape(phraseButton.dataset.id)}`);
    if (!item || !field) return;
    item.blessingDraft = phraseButton.dataset.phrase;
    field.value = item.blessingDraft;
    phraseButton.closest(".phrase-chips").querySelectorAll(".phrase-chip").forEach((button) => button.classList.toggle("selected", button === phraseButton));
    saveState();
  }
});

inboxList.addEventListener("input", (event) => {
  if (event.target.name !== "blessing") return;
  const card = event.target.closest("[data-card-id]");
  const item = state.transactions.find((transaction) => transaction.id === card?.dataset.cardId);
  if (item) {
    item.blessingDraft = event.target.value;
    saveState();
  }
});

inboxList.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-blessing-form]");
  if (!form) return;
  event.preventDefault();
  const item = state.transactions.find((transaction) => transaction.id === form.dataset.blessingForm);
  const blessing = form.elements.blessing.value.trim();
  if (!item || !blessing) {
    showToast("Add a few words before sending your blessing.");
    form.elements.blessing.focus();
    return;
  }

  item.blessing = blessing;
  item.status = "blessed";
  item.blessedAt = Date.now();
  saveState();
  render();
  showToast("Your blessing is on its way to Anaya. ♡");
});

document.querySelector("#reset-demo").addEventListener("click", () => {
  state = structuredClone(starterState);
  state.role = "student";
  greetingField.value = starterGreeting;
  document.querySelector("#recipient").value = "Maa & Papa";
  saveState();
  render();
  showToast("Demo reset. Try the greeting exchange again.");
});

render();
