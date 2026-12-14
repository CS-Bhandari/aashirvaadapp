// Aashirvaad connects each browser to the same Supabase project.
// Authentication identifies the person; database policies decide which
// family's greetings that person can read or change.
const config = window.AASHIRVAAD_CONFIG || {};
const invitePhrases = [
  "May every step bring you joy and success. We are always with you.",
  "May God keep you safe and guide you, today and always.",
  "Our blessings and love are always with you.",
];
const gestureDetails = {
  namaste: {
    label: "Namaste",
    description: "A person offering namaste with a gentle bow",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="50" cy="89" rx="27" ry="5" fill="#e8eee5" />' +
      '<g class="namaste-person">' +
        '<circle cx="50" cy="19" r="9" fill="#d9a27e" />' +
        '<path d="M39 39 Q50 32 61 39 L68 69 L63 73 L37 73 L32 69 Z" fill="#47784c" />' +
        '<path d="M39 42 Q44 42 50 51 M61 42 Q56 42 50 51" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M50 52 C47 49 45 45 46 40 L48 35 Q50 33 50 37 L50 33 Q52 32 52 37 L54 35 Q56 35 55 40 C55 45 53 49 50 52 Z" fill="#f1c5a2" stroke="#9b6247" stroke-width="1.5" stroke-linejoin="round" />' +
        '<path d="M41 73 L37 87 M59 73 L63 87" fill="none" stroke="#36543c" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M33 88 H41 M59 88 H67" fill="none" stroke="#36543c" stroke-width="5" stroke-linecap="round" />' +
      '</g></svg>',
  },
  blessing_hand: {
    label: "Blessing hand",
    description: "A relative raising an open hand in blessing",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="47" cy="89" rx="27" ry="5" fill="#e8eee5" />' +
      '<g class="blessing-person">' +
        '<circle cx="40" cy="21" r="9" fill="#d9a27e" />' +
        '<path d="M30 40 Q40 33 50 39 L56 70 L51 74 L29 74 L25 69 Z" fill="#b96a46" />' +
        '<path d="M30 44 L22 60 M46 44 L52 51" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" />' +
        '<g class="blessing-raised-arm">' +
          '<path d="M51 48 Q60 42 63 32 L64 22" fill="none" stroke="#d9a27e" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />' +
          '<path d="M60 22 L60 13 Q60 9 63 9 Q66 9 66 13 L66 20 L68 11 Q69 7 72 8 Q75 9 73 14 L72 21 L76 14 Q78 11 81 13 Q83 15 80 20 L77 25 Q82 23 84 26 Q85 29 81 32 L75 37 Q70 41 62 40 Z" fill="#f1c5a2" stroke="#9b6247" stroke-width="1.5" stroke-linejoin="round" />' +
        '</g>' +
        '<path d="M34 73 L31 87 M48 73 L51 87" fill="none" stroke="#744532" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M27 88 H35 M47 88 H55" fill="none" stroke="#744532" stroke-width="5" stroke-linecap="round" />' +
      '</g></svg>',
  },
};

const screens = {
  config: document.querySelector("#config-view"),
  loading: document.querySelector("#loading-view"),
  auth: document.querySelector("#auth-view"),
  setup: document.querySelector("#setup-view"),
  app: document.querySelector("#app-view"),
};

const studentView = document.querySelector("#student-view");
const parentView = document.querySelector("#parent-view");
const inboxList = document.querySelector("#inbox-list");
const exchangeList = document.querySelector("#exchange-list");
const greetingField = document.querySelector("#greeting");
const greetingCount = document.querySelector("#greeting-count");
const toast = document.querySelector("#toast");
const inviteBanner = document.querySelector("#invite-banner");
const inviteCodeDisplay = document.querySelector("#invite-code-display");
const copyInviteButton = document.querySelector("#copy-invite-button");
const createInviteButton = document.querySelector("#create-invite-button");

let supabaseClient = null;
let session = null;
let currentUserId = null;
let member = null;
let familyMembers = [];
let greetings = [];
let inviteCode = "";
let realtimeChannel = null;
let toastTimer;
let routeVersion = 0;
const blessingDrafts = new Map();
let greetingGestureRendered = false;

function showScreen(name) {
  Object.entries(screens).forEach(function (entry) {
    entry[1].hidden = entry[0] !== name;
  });
}

function setMessage(element, message, isError) {
  element.textContent = message;
  element.hidden = !message;
  element.classList.toggle("is-error", Boolean(isError));
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(function () {
    toast.classList.remove("is-visible");
  }, 3200);
}

function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, function (character) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[character];
  });
}

function renderGestureMoment(gestureKey) {
  if (!Object.prototype.hasOwnProperty.call(gestureDetails, gestureKey)) return "";
  const gesture = gestureDetails[gestureKey];
  return '<div class="gesture-moment" role="img" aria-label="' + escapeHTML(gesture.description) + '">' +
    gesture.svg +
    '<span class="gesture-caption">' + escapeHTML(gesture.label) + "</span></div>";
}

function renderGestureMark(gestureKey) {
  if (!Object.prototype.hasOwnProperty.call(gestureDetails, gestureKey)) return "";
  const gesture = gestureDetails[gestureKey];
  return '<span class="gesture-inline" role="img" aria-label="' + escapeHTML(gesture.description) + '">' +
    gesture.svg + "</span>";
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function parentNames() {
  return familyMembers
    .filter(function (person) { return person.role === "parent"; })
    .map(function (person) { return person.display_name + " (" + person.relationship + ")"; });
}

function studentName() {
  const student = familyMembers.find(function (person) { return person.role === "student"; });
  return student ? student.display_name : "Your child";
}

function getSenderName(greeting) {
  const sender = familyMembers.find(function (person) { return person.user_id === greeting.sender_id; });
  return sender ? sender.display_name : "Your child";
}

function updateConnectionName() {
  const parents = parentNames();
  const familyName = document.querySelector("#family-name");

  if (member.role === "parent") {
    familyName.textContent = studentName() + " and " + (parents.join(" & ") || member.display_name);
  } else {
    familyName.textContent = parents.length
      ? studentName() + " and " + parents.join(" & ")
      : studentName() + " · parent not connected yet";
  }

  // Students can invite additional relatives after the first person joins.
  inviteBanner.hidden = member.role !== "student";
}

function pendingCount() {
  return greetings.filter(function (greeting) { return greeting.status === "pending"; }).length;
}

function statusText(status) {
  if (member.role === "parent") {
    if (status === "blessed") return "Blessing sent";
    if (status === "accepted") return "Ready for a blessing";
    return "Waiting for your response";
  }

  if (status === "blessed") return "Blessing received";
  if (status === "accepted") return "Greeting accepted · blessing to come";
  return "Waiting for your family to reply";
}

function renderConnectionTimeline() {
  const ordered = greetings.slice().sort(function (first, second) {
    return new Date(second.created_at) - new Date(first.created_at);
  });
  let items = ordered.map(function (greeting) {
    return { kind: "greeting", createdAt: greeting.created_at, greeting: greeting };
  });

  if (member.role === "student") {
    const broadcasts = new Map();
    items = [];
    ordered.forEach(function (greeting) {
      if (greeting.recipient !== "All family members" || !greeting.broadcast_id) {
        items.push({ kind: "greeting", createdAt: greeting.created_at, greeting: greeting });
        return;
      }

      let broadcast = broadcasts.get(greeting.broadcast_id);
      if (!broadcast) {
        broadcast = { kind: "broadcast", createdAt: greeting.created_at, greetings: [] };
        broadcasts.set(greeting.broadcast_id, broadcast);
        items.push(broadcast);
      }
      broadcast.greetings.push(greeting);
    });
    items.sort(function (first, second) {
      return new Date(second.createdAt) - new Date(first.createdAt);
    });
  }
  items = items.slice(0, 3);

  if (items.length === 0) {
    const emptyMessage = member.role === "parent"
      ? "Your child's greetings will appear here."
      : "Your greetings and blessings will appear here.";
    exchangeList.innerHTML = '<div class="exchange-empty">' + emptyMessage + "</div>";
    return;
  }

  exchangeList.innerHTML = items.map(function (item) {
    if (item.kind === "broadcast") {
      const greeting = item.greetings[0];
      const replies = item.greetings.map(function (reply) {
        const relative = familyMembers.find(function (person) {
          return person.user_id === reply.recipient_user_id;
        });
        if (!relative) {
          if (reply.status === "blessed") {
            return '<li><div class="broadcast-reply-line">' + renderGestureMark(reply.blessing_gesture) +
              '<span><strong>Earlier family blessing:</strong> ' + escapeHTML(reply.blessing) + "</span></div></li>";
          }
          if (reply.status === "accepted") {
            return "<li>A family member accepted your greeting. A blessing is on the way.</li>";
          }
          return "<li>Waiting for a family member to respond.</li>";
        }

        const relativeLabel = relative.relationship + " " + relative.display_name;
        if (reply.status === "blessed") {
          return '<li><div class="broadcast-reply-line">' + renderGestureMark(reply.blessing_gesture) +
            '<span><strong>' + escapeHTML(relativeLabel) + ' has blessed you with:</strong> ' +
            escapeHTML(reply.blessing) + "</span></div></li>";
        }
        if (reply.status === "accepted") {
          return "<li><strong>" + escapeHTML(relativeLabel) + "</strong> accepted your greeting; a blessing is on the way.</li>";
        }
        return "<li>Waiting for <strong>" + escapeHTML(relativeLabel) + "</strong> to reply.</li>";
      }).join("");

      return '<article class="exchange-item broadcast-exchange-item">' +
        '<div class="exchange-meta">' +
          '<span class="exchange-sender"><span class="mini-avatar" aria-hidden="true">♡</span>Your greeting · to All family members</span>' +
          '<time class="exchange-time">' + formatTime(greeting.created_at) + "</time>" +
        "</div>" +
        renderGestureMoment(greeting.greeting_gesture) +
        '<p class="exchange-message">' + escapeHTML(greeting.greeting) + "</p>" +
        '<p class="broadcast-replies-heading"><strong>Replies so far</strong></p>' +
        '<ul class="broadcast-replies">' + replies + "</ul>" +
      "</article>";
    }

    const greeting = item.greeting;
    const isBlessed = greeting.status === "blessed";
    const sender = member.role === "parent"
      ? "From " + getSenderName(greeting)
      : "Your greeting · to " + greeting.recipient;
    const statusClass = isBlessed ? "blessed" : "";
    const blessing = isBlessed
      ? '<div class="blessing-response">' + renderGestureMoment(greeting.blessing_gesture) +
        '<div class="blessing-preview">' + escapeHTML(greeting.blessing) + "</div></div>"
      : "";
    const avatar = member.role === "parent" ? "A" : "♡";

    return '<article class="exchange-item ' + (isBlessed ? "is-blessed" : "") + '">' +
      '<div class="exchange-meta">' +
        '<span class="exchange-sender"><span class="mini-avatar" aria-hidden="true">' + avatar + "</span>" + escapeHTML(sender) + "</span>" +
        '<time class="exchange-time">' + formatTime(greeting.created_at) + "</time>" +
      "</div>" +
      renderGestureMoment(greeting.greeting_gesture) +
      '<p class="exchange-message">' + escapeHTML(greeting.greeting) + "</p>" +
      '<span class="exchange-status ' + statusClass + '">' + statusText(greeting.status) + "</span>" +
      blessing +
    "</article>";
  }).join("");
}

function renderInboxCard(greeting) {
  const sender = getSenderName(greeting);
  const statusClass = greeting.status === "blessed" ? "blessed" : greeting.status === "accepted" ? "accepted" : "";
  const acceptAction = greeting.status === "pending"
    ? '<button class="accept-button" type="button" data-action="accept" data-id="' + escapeHTML(greeting.id) + '">Accept this greeting</button>'
    : "";
  const acceptedMessage = greeting.status === "accepted"
    ? '<div class="accepted-message"><strong>Greeting received with love.</strong>Now send a few words of blessing to let your child know you are with them.</div>'
    : "";
  const draft = blessingDrafts.get(greeting.id) || "";
  const blessingForm = greeting.status === "accepted"
    ? '<form class="blessing-form" data-blessing-form="' + escapeHTML(greeting.id) + '">' +
        '<p class="blessing-prompt">What would you like to bless them with?</p>' +
        '<div class="gesture-choice" role="group" aria-label="Your blessing gesture">' +
          renderGestureMoment("blessing_hand") +
          '<div class="gesture-choice-copy"><strong>Your blessing gesture</strong><span>A hand raised in blessing.</span></div>' +
        "</div>" +
        '<p class="phrase-label">CHOOSE A SUGGESTION OR WRITE YOUR OWN</p>' +
        '<div class="phrase-chips">' +
          invitePhrases.map(function (phrase) {
            const selected = draft === phrase ? "selected" : "";
            return '<button class="phrase-chip ' + selected + '" type="button" data-phrase="' + escapeHTML(phrase) +
              '" data-id="' + escapeHTML(greeting.id) + '">' + escapeHTML(phrase.split(".")[0]) + "…</button>";
          }).join("") +
        "</div>" +
        '<label class="field-label" for="blessing-' + escapeHTML(greeting.id) + '">Your blessing</label>' +
        '<textarea id="blessing-' + escapeHTML(greeting.id) + '" name="blessing" maxlength="240" required placeholder="Write a blessing from your heart…">' +
          escapeHTML(draft) +
        "</textarea>" +
        '<button class="blessing-send" type="submit">Send your blessing</button>' +
      "</form>"
    : "";
  const sentBlessing = greeting.status === "blessed"
    ? '<div class="blessing-response">' + renderGestureMoment(greeting.blessing_gesture) +
      '<div class="blessing-sent">' + escapeHTML(greeting.blessing) + "</div></div>"
    : "";

  return '<article class="inbox-card" data-card-id="' + escapeHTML(greeting.id) + '">' +
    '<div class="inbox-card-head">' +
      '<div class="sender-block">' +
        '<span class="sender-avatar" aria-hidden="true">' + escapeHTML(sender.slice(0, 1)) + "</span>" +
        "<div><p class=\"sender-name\">" + escapeHTML(sender) + "</p>" +
        '<p class="sender-note">Sent ' + formatTime(greeting.created_at) + " · To " + escapeHTML(greeting.recipient) + "</p></div>" +
      "</div>" +
      '<span class="status-pill ' + statusClass + '">' + statusText(greeting.status) + "</span>" +
    "</div>" +
    renderGestureMoment(greeting.greeting_gesture) +
    '<p class="inbox-greeting">' + escapeHTML(greeting.greeting) + "</p>" +
    acceptAction + acceptedMessage + blessingForm + sentBlessing +
  "</article>";
}

function render() {
  if (!member) return;

  if (!greetingGestureRendered) {
    document.querySelector("#greeting-gesture-preview").innerHTML = renderGestureMoment("namaste");
    greetingGestureRendered = true;
  }

  const isStudent = member.role === "student";
  studentView.hidden = !isStudent;
  parentView.hidden = isStudent;
  document.querySelector("#account-email").textContent = session.user.email || "";
  document.querySelector("#account-email").hidden = false;
  document.querySelector("#signout-button").hidden = false;
  updateConnectionName();

  const counter = document.querySelector("#inbox-count");
  counter.textContent = String(pendingCount());
  counter.classList.toggle("has-count", pendingCount() > 0);
  counter.setAttribute("aria-label", pendingCount() + " pending " + (pendingCount() === 1 ? "greeting" : "greetings"));
  counter.hidden = isStudent || pendingCount() === 0;

  renderConnectionTimeline();
  const ordered = greetings.slice().sort(function (first, second) {
    return new Date(second.created_at) - new Date(first.created_at);
  });
  inboxList.innerHTML = ordered.length
    ? ordered.map(renderInboxCard).join("")
    : '<div class="inbox-empty"><strong>No greetings yet.</strong>When your child sends a greeting, it will appear here.</div>';
  greetingCount.textContent = greetingField.value.length + " / 240";

  if (inviteCode && !inviteBanner.hidden) {
    inviteCodeDisplay.textContent = inviteCode;
    copyInviteButton.disabled = false;
  } else if (!inviteCode) {
    inviteCodeDisplay.textContent = "Create a code to begin";
    copyInviteButton.disabled = true;
  }
}

function showAppMessage(message, isError) {
  setMessage(document.querySelector("#app-message"), message, isError);
}

async function fetchWorkspaceData() {
  if (!member) return;

  const results = await Promise.all([
    supabaseClient
      .from("family_members")
      .select("family_id,user_id,role,display_name,relationship,created_at")
      .eq("family_id", member.family_id),
    supabaseClient
      .from("greetings")
      .select("id,family_id,sender_id,recipient,recipient_user_id,broadcast_id,greeting,greeting_gesture,status,blessing,blessing_gesture,created_at,accepted_at,blessed_at")
      .eq("family_id", member.family_id)
      .order("created_at", { ascending: false }),
  ]);

  if (results[0].error) throw results[0].error;
  if (results[1].error) throw results[1].error;
  familyMembers = results[0].data || [];
  greetings = results[1].data || [];
  render();
}

async function refreshWorkspaceData() {
  try {
    await fetchWorkspaceData();
    showAppMessage("");
  } catch (error) {
    showAppMessage("Could not refresh your family messages. " + error.message, true);
  }
}

function stopRealtime() {
  if (realtimeChannel && supabaseClient) supabaseClient.removeChannel(realtimeChannel);
  realtimeChannel = null;
}

function startRealtime() {
  stopRealtime();
  if (!member) return;

  const familyFilter = "family_id=eq." + member.family_id;
  realtimeChannel = supabaseClient
    .channel("family-" + member.family_id)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "greetings",
      filter: familyFilter,
    }, refreshWorkspaceData)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "family_members",
      filter: familyFilter,
    }, function () {
      // A used one-time code should not remain displayed after a relative joins.
      inviteCode = "";
      refreshWorkspaceData();
    })
    .subscribe(function (status) {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        showAppMessage("Live updates are unavailable right now. Refresh this page to check for new greetings.", true);
      }
    });
}

async function routeForSession(activeSession) {
  const thisRoute = ++routeVersion;
  const nextUserId = activeSession && activeSession.user ? activeSession.user.id : null;

  if (nextUserId !== currentUserId) {
    stopRealtime();
    currentUserId = nextUserId;
    member = null;
    familyMembers = [];
    greetings = [];
    inviteCode = "";
    blessingDrafts.clear();
  }

  session = activeSession;
  setMessage(document.querySelector("#setup-message"), "");
  showAppMessage("");

  if (!session || !session.user) {
    stopRealtime();
    document.querySelector("#account-email").hidden = true;
    document.querySelector("#signout-button").hidden = true;
    showScreen("auth");
    return;
  }

  document.querySelector("#account-email").textContent = session.user.email || "";
  document.querySelector("#account-email").hidden = false;
  document.querySelector("#signout-button").hidden = false;
  showScreen("loading");

  const result = await supabaseClient
    .from("family_members")
    .select("family_id,user_id,role,display_name,relationship")
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (thisRoute !== routeVersion) return;

  if (result.error) {
    showScreen("setup");
    setMessage(document.querySelector("#setup-message"),
      "The shared database is not ready yet. Follow SUPABASE_SETUP.md and run supabase/schema.sql. Details: " + result.error.message,
      true);
    return;
  }

  if (!result.data) {
    member = null;
    showScreen("setup");
    return;
  }

  member = result.data;
  try {
    await fetchWorkspaceData();
    if (thisRoute !== routeVersion) return;
    showScreen("app");
    startRealtime();
  } catch (error) {
    if (thisRoute !== routeVersion) return;
    showScreen("app");
    showAppMessage("Could not load your family connection. " + error.message, true);
  }
}

function friendlyError(error) {
  const message = error && error.message ? error.message : "Something went wrong. Please try again.";
  if (message.includes("invalid, expired, or already used")) {
    return "This invite code is invalid, expired, or has already been used. Ask your child for a new code.";
  }
  if (message.includes("already connected to a family")) {
    return "This email account is already connected to a family.";
  }
  return message;
}

function initialize() {
  const url = config.supabaseUrl;
  const key = config.supabasePublishableKey;
  const isConfigured = typeof url === "string" &&
    url.startsWith("https://") &&
    !url.includes("YOUR_PROJECT_REF") &&
    typeof key === "string" &&
    key.length > 20 &&
    !key.includes("YOUR_SUPABASE_PUBLISHABLE_KEY");

  if (!isConfigured) {
    showScreen("config");
    return;
  }
  if (!window.supabase || !window.supabase.createClient) {
    showScreen("config");
    document.querySelector("#config-view .panel-description").textContent =
      "The Supabase client library could not load. Check your internet connection and refresh this page.";
    return;
  }

  supabaseClient = window.supabase.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  // Defer routing so no network call runs inside the auth callback.
  supabaseClient.auth.onAuthStateChange(function (event, activeSession) {
    if (["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) {
      window.setTimeout(function () { routeForSession(activeSession); }, 0);
    }
  });
}

document.querySelector("#auth-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!supabaseClient) return;

  const button = event.currentTarget.querySelector("button[type=submit]");
  const email = document.querySelector("#auth-email").value.trim();
  button.disabled = true;
  setMessage(document.querySelector("#auth-message"), "Sending your secure sign-in link…");

  const result = await supabaseClient.auth.signInWithOtp({
    email: email,
    options: { emailRedirectTo: window.location.origin + window.location.pathname },
  });

  button.disabled = false;
  if (result.error) {
    setMessage(document.querySelector("#auth-message"), friendlyError(result.error), true);
    return;
  }
  setMessage(document.querySelector("#auth-message"), "Check your email and open the sign-in link on this same device. The link will bring you back here.");
});

document.querySelector("#create-family-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!supabaseClient) return;

  const form = event.currentTarget;
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  setMessage(document.querySelector("#setup-message"), "Creating your family connection…");

  const result = await supabaseClient.rpc("create_family_with_invite", {
    p_display_name: form.elements.displayName.value.trim(),
  });
  button.disabled = false;

  if (result.error) {
    setMessage(document.querySelector("#setup-message"), friendlyError(result.error), true);
    return;
  }

  const row = Array.isArray(result.data) ? result.data[0] : result.data;
  inviteCode = row ? row.invite_code : "";
  await routeForSession(session);
  showToast("Your family connection is ready. Share the invite code with a relative.");
});

document.querySelector("#join-family-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!supabaseClient) return;

  const form = event.currentTarget;
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  setMessage(document.querySelector("#setup-message"), "Connecting you to your family…");

  const result = await supabaseClient.rpc("redeem_family_invite", {
    p_invite_code: form.elements.inviteCode.value.trim(),
    p_display_name: form.elements.displayName.value.trim(),
    p_relationship: form.elements.relationship.value,
  });
  button.disabled = false;

  if (result.error) {
    setMessage(document.querySelector("#setup-message"), friendlyError(result.error), true);
    return;
  }

  form.reset();
  await routeForSession(session);
  showToast("You are connected. Your family greetings will appear here.");
});

createInviteButton.addEventListener("click", async function () {
  if (!supabaseClient) return;
  createInviteButton.disabled = true;
  createInviteButton.textContent = "Creating…";

  const result = await supabaseClient.rpc("create_family_invite");
  createInviteButton.disabled = false;
  createInviteButton.textContent = "Create new code";
  if (result.error) {
    showToast(friendlyError(result.error));
    return;
  }

  inviteCode = result.data;
  render();
  showToast("Invite code created. Share it with one relative.");
});

copyInviteButton.addEventListener("click", async function () {
  if (!inviteCode) return;
  try {
    await navigator.clipboard.writeText(inviteCode);
    showToast("Invite code copied.");
  } catch {
    window.prompt("Copy this invite code and send it to your parent or guardian:", inviteCode);
  }
});

document.querySelector("#signout-button").addEventListener("click", async function () {
  if (!supabaseClient) return;
  const result = await supabaseClient.auth.signOut();
  if (result.error) showToast(friendlyError(result.error));
});

greetingField.addEventListener("input", function () {
  greetingCount.textContent = greetingField.value.length + " / 240";
});

document.querySelector("#greeting-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!supabaseClient) return;

  const greeting = greetingField.value.trim();
  const recipient = document.querySelector("#recipient").value;
  if (!greeting) {
    showToast("Write a few words before sending your greeting.");
    greetingField.focus();
    return;
  }

  const button = event.currentTarget.querySelector("button[type=submit]");
  button.disabled = true;
  const result = await supabaseClient.rpc("send_greeting", {
    p_recipient: recipient,
    p_greeting: greeting,
  });
  button.disabled = false;

  if (result.error) {
    showToast(friendlyError(result.error));
    return;
  }

  greetingField.value = "";
  greetingCount.textContent = "0 / 240";
  await refreshWorkspaceData();
  showToast("Your greeting has been sent to " + recipient + ".");
});

inboxList.addEventListener("click", async function (event) {
  const acceptButton = event.target.closest('[data-action="accept"]');
  if (acceptButton) {
    acceptButton.disabled = true;
    const result = await supabaseClient.rpc("accept_greeting", {
      p_greeting_id: acceptButton.dataset.id,
    });
    if (result.error) {
      showToast(friendlyError(result.error));
      await refreshWorkspaceData();
      return;
    }
    await refreshWorkspaceData();
    showToast("Greeting accepted with love.");
    return;
  }

  const phraseButton = event.target.closest("[data-phrase]");
  if (phraseButton) {
    const greetingId = phraseButton.dataset.id;
    const draft = phraseButton.dataset.phrase;
    blessingDrafts.set(greetingId, draft);
    const field = document.querySelector("#blessing-" + CSS.escape(greetingId));
    if (field) field.value = draft;
    phraseButton.closest(".phrase-chips").querySelectorAll(".phrase-chip").forEach(function (button) {
      button.classList.toggle("selected", button === phraseButton);
    });
  }
});

inboxList.addEventListener("input", function (event) {
  if (event.target.name !== "blessing") return;
  const card = event.target.closest("[data-card-id]");
  if (card) blessingDrafts.set(card.dataset.cardId, event.target.value);
});

inboxList.addEventListener("submit", async function (event) {
  const form = event.target.closest("[data-blessing-form]");
  if (!form) return;
  event.preventDefault();

  const blessing = form.elements.blessing.value.trim();
  if (!blessing) {
    showToast("Add a few words before sending your blessing.");
    form.elements.blessing.focus();
    return;
  }

  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  const result = await supabaseClient.rpc("send_blessing", {
    p_greeting_id: form.dataset.blessingForm,
    p_blessing: blessing,
  });
  if (result.error) {
    showToast(friendlyError(result.error));
    await refreshWorkspaceData();
    return;
  }

  blessingDrafts.delete(form.dataset.blessingForm);
  await refreshWorkspaceData();
  showToast("Your blessing has been sent.");
});

initialize();
