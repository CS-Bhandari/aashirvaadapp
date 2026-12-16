// Aashirvaad connects each browser to the same Supabase project.
// Authentication identifies the person; database policies decide which
// family's greetings that person can read or change.
const config = window.AASHIRVAAD_CONFIG || {};
const MAX_MESSAGE_CHARACTERS = 100;
const roleEmojiBase = new URL("role-emojis/", document.currentScript.src).href;
const CUSTOM_EMOJI_BUCKET = "family-custom-emojis";
const CUSTOM_EMOJI_MAX_BYTES = 5 * 1024 * 1024;
let emojiCatalog = [];
let baseEmojiCatalog = [];
let emojiCatalogPromise = null;

const screens = {
  config: document.querySelector("#config-view"),
  loading: document.querySelector("#loading-view"),
  auth: document.querySelector("#auth-view"),
  setup: document.querySelector("#setup-view"),
  studentGender: document.querySelector("#student-gender-view"),
  app: document.querySelector("#app-view"),
};

const studentView = document.querySelector("#student-view");
const parentView = document.querySelector("#parent-view");
const inboxList = document.querySelector("#inbox-list");
const exchangeList = document.querySelector("#exchange-list");
const greetingField = document.querySelector("#greeting");
const greetingCount = document.querySelector("#greeting-count");
const toast = document.querySelector("#toast");
const customEmojiFileInput = document.querySelector("#custom-emoji-file");
const inviteBanner = document.querySelector("#invite-banner");
const inviteCodeDisplay = document.querySelector("#invite-code-display");
const copyInviteButton = document.querySelector("#copy-invite-button");
const createInviteButton = document.querySelector("#create-invite-button");
const accountSettingsButton = document.querySelector("#account-settings-button");
const accountSettingsDialog = document.querySelector("#account-settings-dialog");
const deleteAccountButton = document.querySelector("#delete-account-button");
const HISTORY_PAGE_SIZE = 5;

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
const arrivalCelebrations = new Set();
const blessingDrafts = new Map();
const blessingAssetDrafts = new Map();
let selectedGreetingAssetId = "";
let gestureObserver = null;
let customEmojiFeatureAvailable = false;
let customEmojiFeatureError = "";
let customEmojiUploading = false;
let customEmojiUploadTarget = null;
let customEmojiRefreshTimer = null;
const customEmojiSignedUrlCache = new Map();
let historyTotal = 0;
let historyRows = [];
let historyPage = 0;
let historyOpen = false;
let historyLoading = false;
let historyError = "";
let historyRequestVersion = 0;
let studentBlessingRefreshTimer = null;
const studentBlessingCelebrations = new Set();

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

function playCelebration(host, kind) {
  if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const existing = host.querySelector(":scope > .celebration-effect");
  if (existing) existing.remove();

  const layer = document.createElement("div");
  layer.className = "celebration-effect celebration-effect--" + kind;
  layer.setAttribute("aria-hidden", "true");
  const points = [
    [8, 27, -16], [18, 61, 12], [26, 17, -10], [36, 78, 15], [45, 24, -13],
    [55, 73, 11], [64, 15, 14], [72, 60, -15], [82, 25, 12], [93, 70, -12],
    [13, 88, 10], [31, 42, -14], [68, 43, 13], [87, 90, -10], [50, 8, 12],
  ];
  points.forEach(function (point, index) {
    const spark = document.createElement("span");
    spark.className = "celebration-spark celebration-spark--" + (index % 4);
    spark.style.setProperty("--spark-x", point[0] + "%");
    spark.style.setProperty("--spark-y", point[1] + "%");
    spark.style.setProperty("--spark-drift", point[2] + "px");
    spark.style.setProperty("--spark-delay", (index % 5) * 55 + "ms");
    layer.appendChild(spark);
  });
  host.appendChild(layer);
  window.setTimeout(function () { layer.remove(); }, 2300);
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

async function loadEmojiCatalog() {
  if (!emojiCatalogPromise) {
    emojiCatalogPromise = fetch(new URL("manifest.json", roleEmojiBase), { cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("The emoji catalog could not be loaded.");
        return response.json();
      })
      .then(function (manifest) {
        if (!manifest || !Array.isArray(manifest.assets)) throw new Error("The emoji catalog format is invalid.");
        const seenIds = new Set();
        baseEmojiCatalog = manifest.assets.filter(function (asset) {
          if (!asset || typeof asset.id !== "string" || !/^[a-z0-9][a-z0-9_-]{1,63}$/i.test(asset.id) ||
              typeof asset.role !== "string" || typeof asset.path !== "string" || seenIds.has(asset.id)) return false;
          seenIds.add(asset.id);
          return true;
        });
        emojiCatalog = baseEmojiCatalog.slice();
      })
      .catch(function () {
        baseEmojiCatalog = [];
        emojiCatalog = [];
      });
  }
  await emojiCatalogPromise;
}

async function loadCustomEmojiAssets(forceRefresh) {
  emojiCatalog = baseEmojiCatalog.slice();
  customEmojiFeatureAvailable = false;
  customEmojiFeatureError = "";
  if (!supabaseClient || !member || !member.family_id) return;

  const result = await supabaseClient
    .from("custom_emoji_assets")
    .select("id,family_id,owner_id,role,storage_path,mime_type,file_extension,alt,created_at")
    .eq("family_id", member.family_id)
    .order("created_at", { ascending: true });

  if (result.error) {
    customEmojiFeatureError = result.error.message || "The custom image service is not ready.";
    return;
  }

  customEmojiFeatureAvailable = true;
  const customAssets = await Promise.all((result.data || []).map(async function (row, index) {
    const cached = customEmojiSignedUrlCache.get(row.id);
    let url = cached && cached.path === row.storage_path && !forceRefresh && cached.expiresAt > Date.now()
      ? cached.url
      : "";

    if (!url) {
      const signed = await supabaseClient.storage
        .from(CUSTOM_EMOJI_BUCKET)
        .createSignedUrl(row.storage_path, 60 * 60);
      if (signed.error || !signed.data || !signed.data.signedUrl) {
        customEmojiFeatureAvailable = false;
        customEmojiFeatureError = signed.error ? signed.error.message : "A custom image could not be opened.";
        return null;
      }
      url = signed.data.signedUrl;
      customEmojiSignedUrlCache.set(row.id, {
        path: row.storage_path,
        url: url,
        expiresAt: Date.now() + 60 * 60 * 1000,
      });
    }

    return {
      id: row.id,
      role: row.role,
      alt: row.alt || "Custom " + String(row.role || "family").replaceAll("_", " ") + " image",
      order: 1000 + index,
      active: true,
      custom: true,
      owner_id: row.owner_id,
      family_id: row.family_id,
      path: row.storage_path,
      url: url,
    };
  }));

  emojiCatalog = baseEmojiCatalog.concat(customAssets.filter(Boolean));
}

function scheduleCustomEmojiRefresh() {
  if (customEmojiRefreshTimer) window.clearInterval(customEmojiRefreshTimer);
  customEmojiRefreshTimer = window.setInterval(async function () {
    if (!member) return;
    await loadCustomEmojiAssets(true);
    render();
  }, 40 * 60 * 1000);
}

function emojiAssetUrl(asset) {
  return asset.url || new URL(asset.path, roleEmojiBase).href;
}

function emojiRoleForMember(person) {
  if (!person) return "unknown";
  if (person.role === "student") {
    const gender = String(person.gender || "").toLowerCase();
    return gender === "male" ? "student_boy" : gender === "female" ? "student_girl" : "unknown";
  }

  const relationship = String(person.relationship || "").trim().toLowerCase();
  if (relationship.includes("mummy") || relationship === "mother" || relationship === "maa") return "mummy";
  if (relationship.includes("papa") || relationship === "father") return "papa";
  if (relationship.includes("uncle")) return "uncle";
  if (relationship.includes("aunt")) return "aunt";
  if (relationship.includes("elder sister")) return "elder_sister";
  if (relationship.includes("elder brother")) return "elder_brother";
  if (relationship === "guardian") return "guardian";
  return "unknown";
}

function getEmojiAsset(assetId) {
  return emojiCatalog.find(function (asset) { return asset.id === assetId; }) || null;
}

function getEmojiChoices(person) {
  const role = emojiRoleForMember(person);
  return emojiCatalog
    .filter(function (asset) { return asset.role === role && asset.active !== false; })
    .sort(function (left, right) { return (left.order || 0) - (right.order || 0); });
}

function defaultEmojiId(person) {
  const choices = getEmojiChoices(person);
  return choices.length ? choices[0].id : "";
}

function customEmojiFileInfo(file) {
  const types = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  const extensionTypes = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
  };
  const mimeType = String(file.type || "").toLowerCase();
  if (types[mimeType]) return { mimeType: mimeType === "image/jpg" ? "image/jpeg" : mimeType, extension: types[mimeType] };

  // Some mobile file pickers report an empty MIME type for otherwise valid image files.
  const extension = String(file.name || "").split(".").pop().toLowerCase();
  return extensionTypes[extension]
    ? { mimeType: extensionTypes[extension], extension: extension === "jpeg" ? "jpg" : extension }
    : null;
}

function createCustomEmojiId(role) {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  const randomId = Array.from(bytes).map(function (byte) {
    return byte.toString(16).padStart(2, "0");
  }).join("");
  return "v2_custom_" + role + "_" + randomId;
}

async function uploadCustomEmoji(file, target) {
  if (!member || !target || !["greeting", "blessing"].includes(target.kind)) {
    showToast("Choose where to use this custom image, then try again.");
    return;
  }
  if (!file || !file.size) {
    showToast("Choose an image file that is not empty.");
    return;
  }
  if (!customEmojiFeatureAvailable) {
    showToast("Custom images need the Supabase updates. Apply migration 6, then migration 7 from SUPABASE_SETUP.md.");
    return;
  }
  if (file.size > CUSTOM_EMOJI_MAX_BYTES) {
    showToast("Choose an image up to 5 MB.");
    return;
  }
  const fileInfo = customEmojiFileInfo(file);
  if (!fileInfo) {
    showToast("Choose a JPEG, PNG, WebP or GIF image.");
    return;
  }
  if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
    showToast("This browser cannot create a secure image ID. Please update the browser and try again.");
    return;
  }

  const role = emojiRoleForMember(member);
  if (role === "unknown") {
    showToast("Custom images are not available for this account’s role yet.");
    return;
  }
  const assetId = createCustomEmojiId(role);
  const storagePath = member.family_id + "/" + member.user_id + "/" + assetId + "." + fileInfo.extension;
  const storage = supabaseClient.storage.from(CUSTOM_EMOJI_BUCKET);
  let uploaded = false;
  let metadataSaved = false;
  customEmojiUploading = true;
  render();
  showToast("Adding your image to the family emoji collection…");

  try {
    const upload = await storage.upload(storagePath, file, {
      cacheControl: "3600",
      contentType: fileInfo.mimeType,
      upsert: false,
    });
    if (upload.error) throw upload.error;
    uploaded = true;

    const metadata = await supabaseClient.from("custom_emoji_assets").insert({
      id: assetId,
      family_id: member.family_id,
      owner_id: member.user_id,
      role: role,
      storage_path: storagePath,
      mime_type: fileInfo.mimeType,
      file_extension: fileInfo.extension,
      alt: "Custom " + role.replaceAll("_", " ") + " image",
    });
    if (metadata.error) throw metadata.error;
    metadataSaved = true;

    const signed = await storage.createSignedUrl(storagePath, 60 * 60);
    if (signed.error || !signed.data || !signed.data.signedUrl) {
      throw signed.error || new Error("The uploaded image could not be opened yet.");
    }

    const asset = {
      id: assetId,
      role: role,
      alt: "Custom " + role.replaceAll("_", " ") + " image",
      order: 1000000 + Date.now(),
      active: true,
      custom: true,
      owner_id: member.user_id,
      family_id: member.family_id,
      path: storagePath,
      url: signed.data.signedUrl,
    };
    customEmojiSignedUrlCache.set(assetId, {
      path: storagePath,
      url: asset.url,
      expiresAt: Date.now() + 60 * 60 * 1000,
    });
    emojiCatalog.push(asset);
    if (target.kind === "greeting") {
      selectedGreetingAssetId = assetId;
      showToast("Your custom image is ready to use with your greeting.");
    } else {
      blessingAssetDrafts.set(target.greetingId, assetId);
      showToast("Your custom image is ready to use with your blessing.");
    }
  } catch (error) {
    if (metadataSaved) {
      await supabaseClient.from("custom_emoji_assets").delete().eq("id", assetId);
    }
    if (uploaded) {
      await storage.remove([storagePath]);
    }
    const detail = error && error.message ? error.message : "Please try again.";
    showToast(detail.toLowerCase().includes("bucket") || detail.toLowerCase().includes("custom_emoji_assets") || detail.toLowerCase().includes("row-level security") || detail.toLowerCase().includes("constraint")
      ? "Custom image access is not ready. Apply migrations 6 and 7 from SUPABASE_SETUP.md, then try again."
      : "Could not add that image. " + detail);
  } finally {
    customEmojiUploading = false;
    render();
  }
}

function renderEmojiMoment(assetId) {
  const asset = getEmojiAsset(assetId);
  if (!asset) return "";
  const src = emojiAssetUrl(asset);
  const alt = asset.alt || "Family image";
  return '<div class="gesture-moment gesture-moment--catalog" role="img" aria-label="' + escapeHTML(alt) + '">' +
    '<img class="gesture-art gesture-photo gesture-photo--catalog" src="' + escapeHTML(src) + '" alt="" loading="lazy" decoding="async" draggable="false">' +
  "</div>";
}

function renderOptionalText(text, className) {
  return text
    ? '<p class="' + className + '">' + escapeHTML(text) + '</p>'
    : "";
}

function renderEmojiPicker(kind, selectedAssetId, greetingId) {
  const choices = getEmojiChoices(member);
  return '<div class="gesture-options" role="group" aria-label="Choose an image or emoji to accompany your ' + kind + '">' +
    (choices.length ? "" : '<p class="emoji-empty-state">No images are available for this role yet. You can still send text or add a custom image.</p>') +
    choices.map(function (asset) {
      const selected = asset.id === selectedAssetId;
      return '<button class="gesture-option' + (selected ? ' is-selected' : '') + '" type="button"' +
        ' data-emoji-id="' + escapeHTML(asset.id) + '" data-emoji-type="' + kind + '"' +
        (greetingId ? ' data-greeting-id="' + escapeHTML(greetingId) + '"' : '') +
        ' aria-label="Choose ' + escapeHTML(asset.alt || "image") + '" aria-pressed="' + selected + '">' +
        renderEmojiMoment(asset.id) +
      '</button>';
    }).join("") +
    (member && (member.role === "student" || (member.role === "parent" && emojiRoleForMember(member) !== "unknown"))
      ? '<button class="gesture-option gesture-option--add" type="button" data-add-custom-emoji data-emoji-type="' + kind + '"' +
          (greetingId ? ' data-greeting-id="' + escapeHTML(greetingId) + '"' : '') +
          ' aria-label="Add a custom image as an emoji"' + (customEmojiUploading ? ' disabled' : '') + '>' +
          '<span class="emoji-add-icon" aria-hidden="true">' + (customEmojiUploading ? '…' : '+') + '</span>' +
          '<span class="gesture-option-label">' + (customEmojiUploading ? 'Uploading image…' : 'Add custom emoji') + '</span>' +
        '</button>'
      : "") +
  '</div>';
}

function renderEmojiMark(assetId) {
  const asset = getEmojiAsset(assetId);
  if (!asset) return "";
  const src = emojiAssetUrl(asset);
  return '<span class="gesture-inline" role="img" aria-label="' + escapeHTML(asset.alt || "Family image") + '">' +
    '<img class="gesture-art gesture-photo gesture-photo--catalog" src="' + escapeHTML(src) + '" alt="" loading="lazy" decoding="async" draggable="false"></span>';
}

function unobserveGestureMoments(root) {
  if (!root) return;
  root.querySelectorAll(".gesture-moment, .gesture-inline").forEach(function (moment) {
    if (gestureObserver) gestureObserver.unobserve(moment);
    moment.classList.remove("is-in-view");
  });
}

function observeGestureMoments(root) {
  if (!root) return;
  const moments = root.querySelectorAll(".gesture-moment, .gesture-inline");
  if (!("IntersectionObserver" in window)) {
    moments.forEach(function (moment) { moment.classList.add("is-in-view"); });
    return;
  }
  if (!gestureObserver) {
    gestureObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle("is-in-view", entry.isIntersecting && entry.intersectionRatio >= 0.12);
      });
    }, { threshold: [0, 0.12] });
  }
  moments.forEach(function (moment) { gestureObserver.observe(moment); });
}

document.addEventListener("error", function (event) {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.classList.contains("gesture-photo")) return;
  const host = image.closest(".gesture-moment, .gesture-inline");
  image.remove();
  if (host) host.classList.add("is-image-unavailable");
}, true);

function formatTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

function parentNames() {
  return familyMembers
    .filter(function (person) { return person.role === "parent"; })
    .map(function (person) { return person.display_name + " (" + displayRelationship(person.relationship) + ")"; });
}

function displayRelationship(relationship) {
  return relationship === "Guardian" ? "Family member" : relationship;
}

function displayRecipient(recipient) {
  return recipient === "Guardian" || recipient === "My guardian" ? "Family member" : recipient;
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
  const connectionTitle = document.querySelector("#connection-title");

  if (member.role === "parent") {
    connectionTitle.textContent = "YOUR CONNECTION";
    const relativeName = member.display_name + (member.relationship ? " (" + displayRelationship(member.relationship) + ")" : "");
    familyName.textContent = studentName() + " and " + relativeName;
  } else {
    connectionTitle.textContent = "YOUR CONNECTIONS";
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
  if (member.role === "parent") {
    // Relatives work from the focused inbox; old exchanges are available in its History.
    exchangeList.innerHTML = "";
    exchangeList.hidden = true;
    return;
  }
  exchangeList.hidden = false;
  unobserveGestureMoments(exchangeList);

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
  const activeContent = items.length
    ? '<section class="student-active-blessings" aria-labelledby="student-active-heading">' +
        '<h2 class="student-active-heading" id="student-active-heading">In progress <span class="history-count">' + items.length + '</span></h2>' +
        '<div class="student-active-list">' + items.map(function (item) {
          return item.kind === "broadcast"
            ? renderStudentBroadcast(item)
            : renderStudentGreeting(item.greeting);
        }).join("") + '</div></section>'
    : '<div class="inbox-empty caught-up-message"><strong>' +
        (historyTotal ? "You’re all caught up" : "No greetings yet") +
      '</strong><span>' +
        (historyTotal
          ? "Your family has answered every greeting. New blessings will appear here."
          : "Your greetings and blessings will appear here.") +
      '</span></div>';

  exchangeList.innerHTML = activeContent + renderHistorySection();
  observeGestureMoments(exchangeList);
}

function renderStudentBroadcast(item) {
  const greeting = item.greetings[0];
  const replies = item.greetings.map(function (reply) {
    const relative = familyMembers.find(function (person) {
      return person.user_id === reply.recipient_user_id;
    });
    const relativeLabel = relative
      ? displayRelationship(relative.relationship) + " " + relative.display_name
      : "A family member";
    if (reply.status === "blessed") {
      return '<li><div class="broadcast-reply-line">' + renderEmojiMark(reply.blessing_gesture) +
        '<span><strong>' + escapeHTML(relativeLabel) + ' has blessed you:</strong>' + (reply.blessing ? " " + escapeHTML(reply.blessing) : "") + "</span></div></li>";
    }
    return reply.status === "accepted"
      ? "<li><strong>" + escapeHTML(relativeLabel) + "</strong> accepted your greeting; a blessing is on the way.</li>"
      : "<li>Waiting for <strong>" + escapeHTML(relativeLabel) + "</strong> to reply.</li>";
  }).join("");

  return '<article class="exchange-item student-active-item broadcast-exchange-item" data-greeting-ids="' + escapeHTML(item.greetings.map(function (row) { return row.id; }).join(",")) + '">' +
    '<div class="exchange-meta">' +
      '<span class="exchange-sender"><span class="mini-avatar" aria-hidden="true">♡</span>Your greeting · to All family members</span>' +
      '<time class="exchange-time">' + formatTime(greeting.created_at) + "</time>" +
    "</div>" +
    renderEmojiMoment(greeting.greeting_gesture) +
    renderOptionalText(greeting.greeting, "exchange-message") +
    '<p class="broadcast-replies-heading"><strong>Replies so far</strong></p>' +
    '<ul class="broadcast-replies">' + replies + "</ul>" +
  "</article>";
}

function renderStudentGreeting(greeting) {
  const isBlessed = greeting.status === "blessed";
  const blessing = isBlessed
    ? '<div class="blessing-response">' + renderEmojiMoment(greeting.blessing_gesture) +
      (greeting.blessing ? '<div class="blessing-preview">' + escapeHTML(greeting.blessing) + "</div>" : "") + "</div>"
    : "";
  return '<article class="exchange-item student-active-item" data-greeting-ids="' + escapeHTML(greeting.id) + '">' +
    '<div class="exchange-meta">' +
      '<span class="exchange-sender"><span class="mini-avatar" aria-hidden="true">♡</span>Your greeting · to ' + escapeHTML(displayRecipient(greeting.recipient)) + "</span>" +
      '<time class="exchange-time">' + formatTime(greeting.created_at) + "</time>" +
    "</div>" +
    renderEmojiMoment(greeting.greeting_gesture) +
    renderOptionalText(greeting.greeting, "exchange-message") +
    '<span class="exchange-status ' + (isBlessed ? "blessed" : "") + '">' + statusText(greeting.status) + "</span>" +
    blessing +
  "</article>";
}

function renderStudentHistoryCard(greeting) {
  const recipient = greeting.recipient_user_id
    ? familyMembers.find(function (person) { return person.user_id === greeting.recipient_user_id; })
    : familyMembers.find(function (person) {
        return person.role === "parent" && person.relationship === greeting.recipient;
      });
  const recipientLabel = greeting.recipient === "All family members" && recipient
    ? "All family · " + displayRelationship(recipient.relationship) + " " + recipient.display_name
    : displayRecipient(greeting.recipient);
  return '<article class="exchange-item exchange-item--history is-blessed">' +
    '<div class="exchange-meta">' +
      '<span class="exchange-sender"><span class="mini-avatar" aria-hidden="true">♡</span>Your greeting · to ' + escapeHTML(recipientLabel) + "</span>" +
      '<time class="exchange-time">' + formatTime(greeting.created_at) + "</time>" +
    "</div>" +
    renderEmojiMoment(greeting.greeting_gesture) +
    renderOptionalText(greeting.greeting, "exchange-message") +
    '<span class="exchange-status blessed">Blessing received</span>' +
    '<div class="blessing-response">' + renderEmojiMoment(greeting.blessing_gesture) +
      (greeting.blessing ? '<div class="blessing-preview">' + escapeHTML(greeting.blessing) + "</div>" : "") + "</div>" +
  "</article>";
}

function renderInboxCard(greeting) {
  const sender = getSenderName(greeting);
  const statusClass = greeting.status === "blessed" ? "blessed" : greeting.status === "accepted" ? "accepted" : "";
  const acceptAction = greeting.status === "pending"
    ? '<button class="accept-button" type="button" data-action="accept" data-id="' + escapeHTML(greeting.id) + '">Accept this greeting</button>'
    : "";
  const acceptedMessage = greeting.status === "accepted"
    ? '<div class="accepted-message"><strong>Greeting received with love.</strong>Choose an image, write a few words, or do both to bless your child.</div>'
    : "";
  const draft = blessingDrafts.get(greeting.id) || "";
  const blessingForm = greeting.status === "accepted"
    ? '<form class="blessing-form" data-blessing-form="' + escapeHTML(greeting.id) + '">' +
        '<p class="blessing-prompt">What would you like to bless them with?</p>' +
        '<p class="gesture-field-label">Choose an image or emoji to go with your blessing</p>' +
        '<div class="gesture-picker" data-gesture-picker="blessing" data-greeting-id="' + escapeHTML(greeting.id) + '">' +
          renderEmojiPicker("blessing", blessingAssetDrafts.get(greeting.id) || defaultEmojiId(member), greeting.id) +
        '</div>' +
        '<div class="field-heading"><label class="field-label" for="blessing-' + escapeHTML(greeting.id) + '">Your blessing</label>' +
        '<span class="character-count blessing-character-count">' + draft.length + " / " + MAX_MESSAGE_CHARACTERS + "</span></div>" +
        '<textarea id="blessing-' + escapeHTML(greeting.id) + '" name="blessing" maxlength="' + MAX_MESSAGE_CHARACTERS + '" placeholder="Write a blessing from your heart… (optional)">' +
          escapeHTML(draft) +
        "</textarea>" +
        '<p class="form-footnote">Text is optional when you choose an image. You can write up to ' + MAX_MESSAGE_CHARACTERS + ' characters.</p>' +
        '<button class="blessing-send" type="submit">Send your blessing</button>' +
      "</form>"
    : "";
  const sentBlessing = greeting.status === "blessed"
      ? '<div class="blessing-response">' + renderEmojiMoment(greeting.blessing_gesture) +
      (greeting.blessing ? '<div class="blessing-sent">' + escapeHTML(greeting.blessing) + "</div>" : "") + "</div>"
    : "";

  return '<article class="inbox-card" data-card-id="' + escapeHTML(greeting.id) + '">' +
    '<div class="inbox-card-head">' +
      '<div class="sender-block">' +
        '<span class="sender-avatar" aria-hidden="true">' + escapeHTML(sender.slice(0, 1)) + "</span>" +
        "<div><p class=\"sender-name\">" + escapeHTML(sender) + "</p>" +
        '<p class="sender-note">Sent ' + formatTime(greeting.created_at) + " · To " + escapeHTML(displayRecipient(greeting.recipient)) + "</p></div>" +
      "</div>" +
      '<span class="status-pill ' + statusClass + '">' + statusText(greeting.status) + "</span>" +
    "</div>" +
    renderEmojiMoment(greeting.greeting_gesture) +
    renderOptionalText(greeting.greeting, "inbox-greeting") +
    acceptAction + acceptedMessage + blessingForm + sentBlessing +
  "</article>";
}

function renderHistorySection() {
  if (!member || historyTotal === 0) return "";

  const pageCount = Math.ceil(historyTotal / HISTORY_PAGE_SIZE);
  let content = "";
  if (historyLoading) {
    content = '<div class="history-state" role="status">Loading previous blessings…</div>';
  } else if (historyError) {
    content = '<div class="history-state history-state--error" role="alert">' + escapeHTML(historyError) +
      ' <button class="history-retry" type="button" data-history-retry>Try again</button></div>';
  } else if (historyRows.length) {
    const renderCard = member.role === "parent" ? renderInboxCard : renderStudentHistoryCard;
    content = '<div class="history-list">' + historyRows.map(renderCard).join("") + '</div>';
  } else {
    content = '<div class="history-state">No previous blessings on this page.</div>';
  }

  const pagination = pageCount > 1
    ? '<nav class="history-pagination" aria-label="Blessing history pages">' +
        '<button class="secondary-button history-page-button" type="button" data-history-page="' + (historyPage - 1) + '"' +
          (historyPage === 0 || historyLoading ? " disabled" : "") + '>Previous</button>' +
        '<span>Page ' + (historyPage + 1) + ' of ' + pageCount + '</span>' +
        '<button class="secondary-button history-page-button" type="button" data-history-page="' + (historyPage + 1) + '"' +
          (historyPage >= pageCount - 1 || historyLoading ? " disabled" : "") + '>Next</button>' +
      '</nav>'
    : "";

  return '<details class="inbox-history" id="inbox-history"' + (historyOpen ? " open" : "") + '>' +
      '<summary data-history-toggle><span>History · previous blessings</span><span class="history-count">' + historyTotal + '</span></summary>' +
      '<div class="history-content">' + content + pagination + '</div>' +
    '</details>';
}

async function loadHistoryPage(page) {
  if (!member) return;
  const pageCount = Math.ceil(historyTotal / HISTORY_PAGE_SIZE);
  historyPage = Math.max(0, Math.min(Number(page) || 0, Math.max(0, pageCount - 1)));
  historyOpen = true;
  historyRows = [];
  historyError = "";
  historyLoading = historyTotal > 0;
  const requestVersion = ++historyRequestVersion;
  render();

  if (!historyTotal) {
    historyLoading = false;
    render();
    return;
  }

  const start = historyPage * HISTORY_PAGE_SIZE;
  const result = await supabaseClient
    .from("greetings")
    .select("id,family_id,sender_id,recipient,recipient_user_id,broadcast_id,greeting,greeting_gesture,status,blessing,blessing_gesture,created_at,accepted_at,blessed_at", { count: "exact" })
    .eq("family_id", member.family_id)
    .eq("status", "blessed")
    .order("created_at", { ascending: false })
    .range(start, start + HISTORY_PAGE_SIZE - 1);

  if (requestVersion !== historyRequestVersion) return;
  historyLoading = false;
  if (result.error) {
    historyError = "Could not load this page of history. " + result.error.message;
  } else {
    historyTotal = result.count ?? historyTotal;
    const lastPage = Math.max(0, Math.ceil(historyTotal / HISTORY_PAGE_SIZE) - 1);
    if (historyPage > lastPage) {
      await loadHistoryPage(lastPage);
      return;
    }
    historyRows = result.data || [];
  }
  render();
}

function handleHistoryControl(event) {
  const historySummary = event.target.closest("[data-history-toggle]");
  if (historySummary) {
    event.preventDefault();
    historyOpen = !historyOpen;
    historyRequestVersion += 1;
    if (!historyOpen) {
      historyRows = [];
      historyLoading = false;
      historyError = "";
      render();
    } else {
      historyPage = 0;
      loadHistoryPage(historyPage);
    }
    return true;
  }

  const historyPageButton = event.target.closest("[data-history-page]");
  if (historyPageButton) {
    loadHistoryPage(historyPageButton.dataset.historyPage);
    return true;
  }

  const historyRetryButton = event.target.closest("[data-history-retry]");
  if (historyRetryButton) {
    loadHistoryPage(historyPage);
    return true;
  }
  return false;
}

function render() {
  if (!member) return;

  const greetingPicker = document.querySelector("#greeting-gesture-options");
  unobserveGestureMoments(greetingPicker);
  if (!getEmojiChoices(member).some(function (asset) { return asset.id === selectedGreetingAssetId; })) {
    selectedGreetingAssetId = defaultEmojiId(member);
  }
  greetingPicker.innerHTML = renderEmojiPicker("greeting", selectedGreetingAssetId);
  observeGestureMoments(greetingPicker);

  const isStudent = member.role === "student";
  studentView.hidden = !isStudent;
  parentView.hidden = isStudent;
  document.querySelector("#account-email").textContent = session.user.email || "";
  document.querySelector("#account-email").hidden = false;
  document.querySelector("#signout-button").hidden = false;
  accountSettingsButton.hidden = false;
  updateConnectionName();

  const counter = document.querySelector("#inbox-count");
  counter.textContent = String(pendingCount());
  counter.classList.toggle("has-count", pendingCount() > 0);
  counter.setAttribute("aria-label", pendingCount() + " pending " + (pendingCount() === 1 ? "greeting" : "greetings"));
  counter.hidden = isStudent || pendingCount() === 0;

  renderConnectionTimeline();
  unobserveGestureMoments(inboxList);
  const ordered = greetings.slice().sort(function (first, second) {
    return new Date(second.created_at) - new Date(first.created_at);
  });
  if (isStudent) {
    inboxList.innerHTML = "";
  } else {
    const needsResponse = ordered.filter(function (greeting) { return greeting.status !== "blessed"; }).reverse();
    const currentCards = needsResponse.length
      ? (needsResponse.length > 1
          ? '<p class="queue-note">' + needsResponse.length + ' greetings waiting · shown one at a time</p>'
          : "") + renderInboxCard(needsResponse[0])
      : historyTotal
        ? '<div class="inbox-empty caught-up-message"><strong>You’re all caught up</strong><span>Every greeting has received a response. New greetings will appear here.</span></div>'
        : '<div class="inbox-empty caught-up-message"><strong>No greetings yet</strong><span>When your child sends a greeting, it will appear here.</span></div>';

    inboxList.innerHTML =
      '<section class="inbox-queue" aria-labelledby="inbox-queue-heading">' +
        '<h2 class="inbox-queue-heading" id="inbox-queue-heading">Needs your response</h2>' +
        '<div class="inbox-queue-list">' + currentCards + '</div>' +
      '</section>' + renderHistorySection();
  }
  observeGestureMoments(inboxList);
  greetingCount.textContent = greetingField.value.length + " / " + MAX_MESSAGE_CHARACTERS;

  if (inviteCode && !inviteBanner.hidden) {
    inviteCodeDisplay.textContent = inviteCode;
    copyInviteButton.disabled = false;
  } else if (!inviteCode) {
    inviteCodeDisplay.textContent = "Create a code to begin";
    copyInviteButton.disabled = true;
  }

  if (!isStudent && !arrivalCelebrations.has(member.user_id)) {
    arrivalCelebrations.add(member.user_id);
    playCelebration(parentView, "arrival");
  }
}

function showAppMessage(message, isError) {
  setMessage(document.querySelector("#app-message"), message, isError);
}

async function fetchWorkspaceData() {
  if (!member) return;

  const greetingsQuery = supabaseClient
    .from("greetings")
    .select("id,family_id,sender_id,recipient,recipient_user_id,broadcast_id,greeting,greeting_gesture,status,blessing,blessing_gesture,created_at,accepted_at,blessed_at")
    .eq("family_id", member.family_id)
    .neq("status", "blessed")
    .order("created_at", { ascending: false });
  const historyCountQuery = supabaseClient
    .from("greetings")
    .select("id", { count: "exact", head: true })
    .eq("family_id", member.family_id)
    .eq("status", "blessed");

  const results = await Promise.all([
    supabaseClient
      .from("family_members")
      .select("family_id,user_id,role,display_name,relationship,created_at")
      .eq("family_id", member.family_id),
    greetingsQuery,
    historyCountQuery,
  ]);

  if (results[0].error) throw results[0].error;
  if (results[1].error) throw results[1].error;
  if (results[2].error) throw results[2].error;
  familyMembers = results[0].data || [];
  greetings = results[1].data || [];
  historyTotal = results[2].count || 0;
  await loadCustomEmojiAssets(false);
  const lastPage = Math.max(0, Math.ceil(historyTotal / HISTORY_PAGE_SIZE) - 1);
  historyPage = Math.min(historyPage, lastPage);
  if (!historyTotal) historyOpen = false;
  historyRows = [];
  historyError = "";
  historyLoading = historyOpen && historyTotal > 0;
  render();
  if (historyOpen && historyTotal > 0) {
    await loadHistoryPage(historyPage);
  }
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

function handleGreetingRealtimeChange(payload) {
  const updatedGreeting = payload && payload.new;
  if (member && member.role === "student" && updatedGreeting && updatedGreeting.status === "blessed") {
    const greetingId = String(updatedGreeting.id || "");
    if (greetingId && !studentBlessingCelebrations.has(greetingId)) {
      studentBlessingCelebrations.add(greetingId);
      greetings = [updatedGreeting].concat(greetings.filter(function (greeting) { return greeting.id !== greetingId; }));
      historyTotal += 1;
      renderConnectionTimeline();
      exchangeList.querySelectorAll("[data-greeting-ids]").forEach(function (card) {
        if (card.dataset.greetingIds.split(",").includes(greetingId)) {
          card.classList.add("is-blessing-complete");
        }
      });
      playCelebration(exchangeList, "blessing");
      showToast("A family blessing arrived. It will be saved in History.");
      if (!studentBlessingRefreshTimer) {
        studentBlessingRefreshTimer = window.setTimeout(function () {
          studentBlessingRefreshTimer = null;
          refreshWorkspaceData();
        }, 1700);
      }
      return;
    }
  }
  if (member && member.role === "student" && studentBlessingRefreshTimer) return;
  refreshWorkspaceData();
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
    }, handleGreetingRealtimeChange)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "family_members",
      filter: familyFilter,
    }, function () {
      // A used one-time code should not remain displayed after a relative joins.
      inviteCode = "";
      if (!(member && member.role === "student" && studentBlessingRefreshTimer)) {
        refreshWorkspaceData();
      }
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
    if (customEmojiRefreshTimer) window.clearInterval(customEmojiRefreshTimer);
    customEmojiRefreshTimer = null;
    if (studentBlessingRefreshTimer) window.clearTimeout(studentBlessingRefreshTimer);
    studentBlessingRefreshTimer = null;
    studentBlessingCelebrations.clear();
    currentUserId = nextUserId;
    member = null;
    familyMembers = [];
    greetings = [];
    historyTotal = 0;
    historyRows = [];
    historyPage = 0;
    historyOpen = false;
    historyLoading = false;
    historyError = "";
    historyRequestVersion += 1;
    inviteCode = "";
    blessingDrafts.clear();
    blessingAssetDrafts.clear();
    selectedGreetingAssetId = "";
    customEmojiSignedUrlCache.clear();
    customEmojiFeatureAvailable = false;
    customEmojiFeatureError = "";
    emojiCatalog = baseEmojiCatalog.slice();
  }

  session = activeSession;
  setMessage(document.querySelector("#setup-message"), "");
  showAppMessage("");

  if (!session || !session.user) {
    arrivalCelebrations.clear();
    stopRealtime();
    if (customEmojiRefreshTimer) window.clearInterval(customEmojiRefreshTimer);
    customEmojiRefreshTimer = null;
    document.querySelector("#account-email").hidden = true;
    document.querySelector("#signout-button").hidden = true;
    accountSettingsButton.hidden = true;
    showScreen("auth");
    return;
  }

  document.querySelector("#account-email").textContent = session.user.email || "";
  document.querySelector("#account-email").hidden = false;
  document.querySelector("#signout-button").hidden = false;
  accountSettingsButton.hidden = false;
  showScreen("loading");

  const result = await supabaseClient
    .from("family_members")
    .select("family_id,user_id,role,display_name,relationship,gender")
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (thisRoute !== routeVersion) return;

  if (result.error) {
    showScreen("setup");
    const setupMessage = result.error.message.toLowerCase().includes("gender")
      ? "Student gender support needs one safe Supabase update. Run supabase/migrations/20261215_add_student_gender.sql in the SQL Editor, then refresh. Existing family data is preserved. Details: "
      : "The shared database is not ready yet. Follow SUPABASE_SETUP.md and run the required database setup. Details: ";
    setMessage(document.querySelector("#setup-message"), setupMessage + result.error.message, true);
    return;
  }

  if (!result.data) {
    member = null;
    showScreen("setup");
    return;
  }

  member = result.data;
  if (member.role === "student" && !member.gender) {
    showScreen("studentGender");
    return;
  }

  try {
    await loadEmojiCatalog();
    if (thisRoute !== routeVersion) return;
    await fetchWorkspaceData();
    if (thisRoute !== routeVersion) return;
    showScreen("app");
    startRealtime();
    scheduleCustomEmojiRefresh();
  } catch (error) {
    if (thisRoute !== routeVersion) return;
    showScreen("app");
    showAppMessage("Could not load your family connection. " + error.message, true);
  }
}

function friendlyError(error) {
  const message = error && error.message ? error.message : "Something went wrong. Please try again.";
  const lowerMessage = message.toLowerCase();
  if (lowerMessage.includes("set_student_gender") || lowerMessage.includes("gender") ||
      (lowerMessage.includes("create_family_with_invite") && lowerMessage.includes("schema cache"))) {
    return "Student gender support needs one safe Supabase update. Run supabase/migrations/20261215_add_student_gender.sql in the SQL Editor, then refresh. Existing family data is preserved.";
  }
  if (lowerMessage.includes("paternal uncle") || lowerMessage.includes("maternal uncle") ||
      lowerMessage.includes("paternal aunt") || lowerMessage.includes("maternal aunt") ||
      lowerMessage.includes("elder sister") || lowerMessage.includes("elder brother") ||
      lowerMessage.includes("family_members_relationship_check") ||
      lowerMessage.includes("greetings_recipient_check") ||
      lowerMessage.includes("choose a valid relation") ||
      lowerMessage.includes("choose a valid family recipient") ||
      lowerMessage.includes("choose mummy, papa, uncle")) {
    return "The simplified family relations need one safe Supabase update. Run supabase/migrations/20261216120000_remove_guardian_and_limit_text.sql in the SQL Editor, then refresh. Existing greetings and blessings are preserved.";
  }
  if (lowerMessage.includes("visual asset id")) {
    return "This tab has an older emoji catalog. Refresh the page, choose an image again, and resend.";
  }
  if (lowerMessage.includes("valid greeting gesture") || lowerMessage.includes("valid blessing gesture") ||
      lowerMessage.includes("send_greeting_with_gesture") ||
      lowerMessage.includes("send_blessing_with_gesture") || lowerMessage.includes("schema cache")) {
    return "The refreshed role-emoji setup needs one Supabase update. Run supabase/migrations/20261216130000_refresh_role_emojis_and_reset_history.sql in the SQL Editor, then refresh.";
  }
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
    p_gender: form.elements.gender.value,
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

document.querySelector("#student-gender-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!supabaseClient || !session || !session.user) return;

  const form = event.currentTarget;
  const button = form.querySelector("button[type=submit]");
  const message = document.querySelector("#student-gender-message");
  button.disabled = true;
  setMessage(message, "Saving your student profile…");

  const result = await supabaseClient.rpc("set_student_gender", {
    p_gender: form.elements.gender.value,
  });
  button.disabled = false;
  if (result.error) {
    setMessage(message, friendlyError(result.error), true);
    return;
  }

  await routeForSession(session);
  showToast("Your student profile is ready.");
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
    window.prompt("Copy this invite code and send it to a family member:", inviteCode);
  }
});

accountSettingsButton.addEventListener("click", function () {
  const warning = document.querySelector("#delete-account-warning");
  const message = document.querySelector("#delete-account-message");
  if (member && member.role === "student") {
    warning.textContent = "Deleting your student account also deletes this family’s greetings, blessings, invitations, and connections. Your relatives’ separate sign-in accounts will remain, but they will no longer be connected to this family.";
  } else if (member && member.role === "parent") {
    warning.textContent = "Deleting your relative account removes your family connection and the greetings and blessings associated with your account. The student’s and other relatives’ sign-in accounts remain.";
  } else {
    warning.textContent = "Deleting this account removes its sign-in and any Aashirvaad records linked to it.";
  }
  setMessage(message, "");
  accountSettingsDialog.showModal();
});

document.querySelector("#close-account-settings").addEventListener("click", function () {
  accountSettingsDialog.close();
});

accountSettingsDialog.addEventListener("click", function (event) {
  if (event.target === accountSettingsDialog) accountSettingsDialog.close();
});

deleteAccountButton.addEventListener("click", async function () {
  if (!supabaseClient || !session || !session.user) return;
  const email = session.user.email || "this account";
  const isStudent = member && member.role === "student";
  const detail = isStudent
    ? "This will also remove the family, its greetings and blessings, invitations, and connections. Relatives’ separate sign-in accounts will remain."
    : "This will remove the account’s family connection and its associated greetings and blessings.";
  if (!window.confirm("Permanently delete " + email + "?\n\n" + detail + "\n\nYou can sign in again with this email later.")) return;

  const message = document.querySelector("#delete-account-message");
  deleteAccountButton.disabled = true;
  deleteAccountButton.textContent = "Deleting…";
  setMessage(message, "Deleting your account and its Aashirvaad records…");

  try {
    const result = await supabaseClient.functions.invoke("delete-account", { method: "POST" });
    if (result.error || !result.data || result.data.ok !== true) {
      let detailMessage = result.error ? result.error.message : (result.data && result.data.error) || "The deletion function did not confirm completion.";
      if (result.error && result.error.context instanceof Response) {
        try {
          const body = await result.error.context.clone().json();
          detailMessage = body.error || body.message || detailMessage;
        } catch {
          // Keep the SDK's readable error when the response has no JSON body.
        }
      }
      setMessage(message, "Account deletion failed. " + detailMessage + " Make sure the delete-account Edge Function is deployed in Supabase.", true);
      deleteAccountButton.disabled = false;
      deleteAccountButton.textContent = "Delete my account";
      return;
    }

    setMessage(message, "Account deleted. Signing out…");
    await supabaseClient.auth.signOut({ scope: "local" });
    window.location.replace(window.location.pathname);
  } catch (error) {
    setMessage(message, "Account deletion failed. " + (error.message || "Please try again.") + " Make sure the delete-account Edge Function is deployed in Supabase.", true);
    deleteAccountButton.disabled = false;
    deleteAccountButton.textContent = "Delete my account";
  }
});

document.querySelector("#signout-button").addEventListener("click", async function () {
  if (!supabaseClient) return;
  const result = await supabaseClient.auth.signOut();
  if (result.error) showToast(friendlyError(result.error));
});

document.querySelector("#greeting-form").addEventListener("click", function (event) {
  const addEmojiButton = event.target.closest("[data-add-custom-emoji]");
  if (addEmojiButton) {
    if (customEmojiFileInput) {
      customEmojiUploadTarget = {
        kind: addEmojiButton.dataset.emojiType || "greeting",
        greetingId: addEmojiButton.dataset.greetingId || "",
      };
      customEmojiFileInput.value = "";
      customEmojiFileInput.click();
    }
    return;
  }
  const choice = event.target.closest("[data-emoji-id][data-emoji-type='greeting']");
  if (!choice) return;
  selectedGreetingAssetId = choice.dataset.emojiId;
  const picker = document.querySelector("#greeting-gesture-options");
  unobserveGestureMoments(picker);
  picker.innerHTML = renderEmojiPicker("greeting", selectedGreetingAssetId);
  observeGestureMoments(picker);
  document.querySelector('#greeting-gesture-options [data-emoji-id="' + CSS.escape(selectedGreetingAssetId) + '"]').focus();
});

customEmojiFileInput.addEventListener("change", async function (event) {
  const file = event.currentTarget.files && event.currentTarget.files[0];
  const target = customEmojiUploadTarget;
  customEmojiUploadTarget = null;
  if (!file) return;
  await uploadCustomEmoji(file, target);
  event.currentTarget.value = "";
});

greetingField.addEventListener("input", function () {
  greetingCount.textContent = greetingField.value.length + " / " + MAX_MESSAGE_CHARACTERS;
});

document.querySelector("#greeting-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!supabaseClient) return;

  const greeting = greetingField.value.trim();
  const recipient = document.querySelector("#recipient").value;
  if (!greeting && !selectedGreetingAssetId) {
    showToast("Add a greeting message or choose an image.");
    if (!greeting) greetingField.focus();
    return;
  }

  const button = event.currentTarget.querySelector("button[type=submit]");
  button.disabled = true;
  const result = await supabaseClient.rpc("send_greeting_with_gesture", {
    p_recipient: recipient,
    p_greeting: greeting,
    p_greeting_gesture: selectedGreetingAssetId || null,
  });
  button.disabled = false;

  if (result.error) {
    showToast(friendlyError(result.error));
    return;
  }

  greetingField.value = "";
  greetingCount.textContent = "0 / " + MAX_MESSAGE_CHARACTERS;
  await refreshWorkspaceData();
  showToast("Your greeting has been sent to " + recipient + ".");
});

inboxList.addEventListener("click", async function (event) {
  if (handleHistoryControl(event)) return;

  const addEmojiButton = event.target.closest("[data-add-custom-emoji]");
  if (addEmojiButton) {
    customEmojiUploadTarget = {
      kind: addEmojiButton.dataset.emojiType || "blessing",
      greetingId: addEmojiButton.dataset.greetingId || "",
    };
    customEmojiFileInput.value = "";
    customEmojiFileInput.click();
    return;
  }

  const gestureChoice = event.target.closest("[data-emoji-id][data-emoji-type='blessing']");
  if (gestureChoice) {
    const greetingId = gestureChoice.dataset.greetingId;
    blessingAssetDrafts.set(greetingId, gestureChoice.dataset.emojiId);
    const picker = gestureChoice.closest("[data-gesture-picker='blessing']");
    if (picker) {
      unobserveGestureMoments(picker);
      picker.innerHTML = renderEmojiPicker("blessing", gestureChoice.dataset.emojiId, greetingId);
      observeGestureMoments(picker);
      picker.querySelector('[data-emoji-id="' + CSS.escape(gestureChoice.dataset.emojiId) + '"]').focus();
    }
    return;
  }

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
    playCelebration(inboxList, "accept");
    showToast("Greeting accepted with love.");
    return;
  }

});

exchangeList.addEventListener("click", function (event) {
  handleHistoryControl(event);
});

inboxList.addEventListener("input", function (event) {
  if (event.target.name !== "blessing") return;
  const card = event.target.closest("[data-card-id]");
  if (card) {
    blessingDrafts.set(card.dataset.cardId, event.target.value);
    const counter = card.querySelector(".blessing-character-count");
    if (counter) counter.textContent = event.target.value.length + " / " + MAX_MESSAGE_CHARACTERS;
  }
});

inboxList.addEventListener("submit", async function (event) {
  const form = event.target.closest("[data-blessing-form]");
  if (!form) return;
  event.preventDefault();

  const blessing = form.elements.blessing.value.trim();
  const blessingGesture = blessingAssetDrafts.get(form.dataset.blessingForm) || defaultEmojiId(member) || "";
  if (!blessing && !blessingGesture) {
    showToast("Add a blessing message or choose an image.");
    if (!blessing) form.elements.blessing.focus();
    return;
  }

  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  const result = await supabaseClient.rpc("send_blessing_with_gesture", {
    p_greeting_id: form.dataset.blessingForm,
    p_blessing: blessing,
    p_blessing_gesture: blessingGesture || null,
  });
  if (result.error) {
    showToast(friendlyError(result.error));
    await refreshWorkspaceData();
    return;
  }

  blessingDrafts.delete(form.dataset.blessingForm);
  blessingAssetDrafts.delete(form.dataset.blessingForm);
  await refreshWorkspaceData();
  playCelebration(inboxList, "blessing");
  showToast("Your blessing has been sent.");
});

initialize();
