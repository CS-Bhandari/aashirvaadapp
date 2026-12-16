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
    description: "A person joining their palms and offering a gentle bow",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="50" cy="89" rx="27" ry="5" fill="#e8eee5" />' +
      '<g class="namaste-person">' +
        '<circle cx="50" cy="19" r="9" fill="#d9a27e" />' +
        '<path d="M41 18 Q41 9 50 9 Q59 10 59 19 Q55 15 50 15 Q45 15 41 18Z" fill="#60412f" />' +
        '<path d="M46 20 L47 20 M53 20 L54 20 M47 23 Q50 25 53 23" fill="none" stroke="#754b36" stroke-width="1.6" stroke-linecap="round" />' +
        '<path d="M39 39 Q50 32 61 39 L68 69 L63 73 L37 73 L32 69 Z" fill="#47784c" />' +
        '<path d="M43 42 Q50 47 57 42 M39 68 Q50 72 61 68" fill="none" stroke="#76a365" stroke-width="2" stroke-linecap="round" />' +
        '<path d="M39 42 Q44 42 50 51 M61 42 Q56 42 50 51" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M50 52 C47 49 45 45 46 40 L48 35 Q50 33 50 37 L50 33 Q52 32 52 37 L54 35 Q56 35 55 40 C55 45 53 49 50 52 Z" fill="#f1c5a2" stroke="#9b6247" stroke-width="1.5" stroke-linejoin="round" />' +
        '<path d="M41 73 L37 87 M59 73 L63 87" fill="none" stroke="#36543c" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M33 88 H41 M59 88 H67" fill="none" stroke="#36543c" stroke-width="5" stroke-linecap="round" />' +
      '</g></svg>',
  },
  standing_namaste: {
    label: "Standing namaste",
    description: "A person standing with palms joined in namaste",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="50" cy="89" rx="27" ry="5" fill="#e8eee5" />' +
      '<g class="standing-person">' +
        '<circle cx="50" cy="18" r="9" fill="#d9a27e" />' +
        '<path d="M41 17 Q42 8 50 8 Q59 9 59 18 Q54 14 50 14 Q45 14 41 17Z" fill="#60412f" />' +
        '<path d="M46 19 L47 19 M53 19 L54 19 M47 22 Q50 24 53 22" fill="none" stroke="#754b36" stroke-width="1.6" stroke-linecap="round" />' +
        '<path d="M39 38 Q50 32 61 38 L65 71 L60 74 L40 74 L35 71 Z" fill="#47784c" />' +
        '<path d="M42 41 Q50 46 58 41 M40 69 Q50 72 60 69" fill="none" stroke="#76a365" stroke-width="2" stroke-linecap="round" />' +
        '<path d="M39 42 L45 49 M61 42 L55 49" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M50 50 C47 47 46 44 47 39 L48 34 Q50 32 50 36 L50 32 Q52 31 52 36 L54 34 Q56 34 55 39 C55 44 53 47 50 50 Z" fill="#f1c5a2" stroke="#9b6247" stroke-width="1.5" stroke-linejoin="round" />' +
        '<path d="M43 74 L41 87 M57 74 L59 87" fill="none" stroke="#36543c" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M37 88 H45 M55 88 H63" fill="none" stroke="#36543c" stroke-width="5" stroke-linecap="round" />' +
      '</g></svg>',
  },
  pranam: {
    label: "Touching feet",
    description: "A respectful pranam, bending to touch an elder’s feet",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="53" cy="89" rx="36" ry="5" fill="#e8eee5" />' +
      '<g class="pranam-person">' +
        '<g class="pranam-elder">' +
        '<circle cx="73" cy="18" r="8" fill="#c88d6e" />' +
        '<path d="M65 18 Q66 10 73 10 Q81 11 81 19 Q77 15 73 15 Q69 15 65 18Z" fill="#60412f" />' +
        '<path d="M70 20 Q73 22 76 20" fill="none" stroke="#754b36" stroke-width="1.5" stroke-linecap="round" />' +
        '<path d="M64 31 Q73 26 82 31 L84 64 L61 64 Z" fill="#b96a46" />' +
        '<path d="M66 37 L64 54 M79 37 L80 54" fill="none" stroke="#c88d6e" stroke-width="5" stroke-linecap="round" />' +
        '<path d="M68 64 L66 82 M78 64 L81 82" fill="none" stroke="#744532" stroke-width="5" stroke-linecap="round" />' +
        '<path d="M60 84 H69 M78 84 H86" fill="none" stroke="#744532" stroke-width="4" stroke-linecap="round" />' +
        '</g>' +
        '<g class="pranam-bowing-person">' +
        '<circle cx="30" cy="46" r="7" fill="#d9a27e" />' +
        '<path d="M23 45 Q24 38 30 38 Q37 39 37 46 Q33 42 30 42 Q26 42 23 45Z" fill="#60412f" />' +
        '<circle cx="32" cy="47" r="1" fill="#754b36" />' +
        '<path d="M37 48 Q47 44 57 52 L53 62 L38 59 Z" fill="#47784c" />' +
        '<path d="M39 52 Q48 59 59 68 L67 75 M43 54 Q53 60 63 69 L69 74" fill="none" stroke="#d9a27e" stroke-width="5" stroke-linecap="round" />' +
        '<path d="M39 59 L34 73 L24 79 M50 61 L45 74 L35 81" fill="none" stroke="#36543c" stroke-width="5" stroke-linecap="round" />' +
        '<path d="M20 81 H29 M31 83 H40" fill="none" stroke="#36543c" stroke-width="4" stroke-linecap="round" />' +
        '</g>' +
      '</g></svg>',
  },
  blessing_hand: {
    label: "Blessing hand",
    description: "A relative raising an open hand in blessing",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="47" cy="89" rx="27" ry="5" fill="#e8eee5" />' +
      '<g class="blessing-person">' +
        '<circle cx="40" cy="21" r="9" fill="#d9a27e" />' +
        '<path d="M31 20 Q32 11 40 11 Q49 12 49 21 Q45 16 40 16 Q35 16 31 20Z" fill="#60412f" />' +
        '<path d="M37 22 Q40 25 43 22" fill="none" stroke="#754b36" stroke-width="1.6" stroke-linecap="round" />' +
        '<path d="M30 40 Q40 33 50 39 L56 70 L51 74 L29 74 L25 69 Z" fill="#b96a46" />' +
        '<path d="M33 43 Q40 47 48 42 M31 68 Q40 71 52 68" fill="none" stroke="#d88c62" stroke-width="2" stroke-linecap="round" />' +
        '<path d="M30 44 L22 60 M46 44 L52 51" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" />' +
        '<g class="blessing-raised-arm">' +
          '<path d="M51 48 Q60 42 63 32 L64 22" fill="none" stroke="#d9a27e" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />' +
          '<path d="M60 22 L60 13 Q60 9 63 9 Q66 9 66 13 L66 20 L68 11 Q69 7 72 8 Q75 9 73 14 L72 21 L76 14 Q78 11 81 13 Q83 15 80 20 L77 25 Q82 23 84 26 Q85 29 81 32 L75 37 Q70 41 62 40 Z" fill="#f1c5a2" stroke="#9b6247" stroke-width="1.5" stroke-linejoin="round" />' +
        '</g>' +
        '<g class="blessing-rays" fill="none" stroke="#e87832" stroke-width="2.5" stroke-linecap="round">' +
          '<path d="M57 18 L54 13 M70 6 L70 2 M84 10 L88 6" />' +
        '</g>' +
        '<path d="M34 73 L31 87 M48 73 L51 87" fill="none" stroke="#744532" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M27 88 H35 M47 88 H55" fill="none" stroke="#744532" stroke-width="5" stroke-linecap="round" />' +
      '</g></svg>',
  },
  hug: {
    label: "Warm hug",
    description: "Two family members sharing a warm hug",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="50" cy="89" rx="30" ry="5" fill="#e8eee5" />' +
      '<g class="hugging-people">' +
        '<circle cx="37" cy="27" r="8" fill="#d9a27e" /><circle cx="63" cy="25" r="8" fill="#c88d6e" />' +
        '<path d="M29 27 Q30 19 37 19 Q45 20 45 28 Q40 23 36 23 Q32 23 29 27Z M55 25 Q56 17 63 17 Q71 18 71 26 Q67 21 63 21 Q59 21 55 25Z" fill="#60412f" />' +
        '<path d="M35 29 Q37 31 39 29 M61 27 Q63 29 65 27" fill="none" stroke="#754b36" stroke-width="1.4" stroke-linecap="round" />' +
        '<path d="M27 44 Q37 38 47 44 L49 72 L27 72 Z" fill="#b96a46" />' +
        '<path d="M53 42 Q63 36 73 42 L75 72 L52 72 Z" fill="#47784c" />' +
        '<path d="M31 48 Q46 57 50 60 M69 46 Q55 57 50 62" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" />' +
        '<path class="hug-heart" d="M50 19 C47 15 41 17 42 22 C43 26 50 30 50 30 C50 30 57 26 58 22 C59 17 53 15 50 19 Z" fill="#df6844" />' +
        '<path d="M33 72 L31 86 M43 72 L44 86 M58 72 L57 86 M69 72 L71 86" fill="none" stroke="#6b503d" stroke-width="5" stroke-linecap="round" />' +
      '</g></svg>',
  },
  pat_back: {
    label: "Pat on the back",
    description: "A caring relative offering a gentle pat on the back",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="50" cy="89" rx="30" ry="5" fill="#e8eee5" />' +
      '<g class="patting-arm">' +
        '<circle cx="37" cy="25" r="8" fill="#d9a27e" /><circle cx="65" cy="29" r="8" fill="#c88d6e" />' +
        '<path d="M29 25 Q30 17 37 17 Q45 18 45 26 Q40 21 36 21 Q32 21 29 25Z M57 29 Q58 21 65 21 Q73 22 73 30 Q69 25 65 25 Q61 25 57 29Z" fill="#60412f" />' +
        '<path d="M35 27 Q37 29 39 27 M63 31 Q65 33 67 31" fill="none" stroke="#754b36" stroke-width="1.4" stroke-linecap="round" />' +
        '<path d="M27 42 Q37 36 47 42 L49 73 L26 73 Z" fill="#b96a46" />' +
        '<path d="M55 45 Q65 39 75 45 L77 73 L54 73 Z" fill="#47784c" />' +
        '<path d="M30 46 L22 60" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" />' +
        '<g class="patting-hand"><path d="M47 45 Q58 46 61 55 L66 51" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" /></g>' +
        '<path d="M34 73 L32 87 M44 73 L46 87 M60 73 L59 87 M71 73 L73 87" fill="none" stroke="#6b503d" stroke-width="5" stroke-linecap="round" />' +
      '</g></svg>',
  },
  all_the_best: {
    label: "All the best",
    description: "A cheerful wish for good luck and success",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="50" cy="89" rx="27" ry="5" fill="#e8eee5" />' +
      '<g class="all-best-stars" fill="#d99a42">' +
        '<path d="M19 25 L22 32 L30 33 L24 38 L26 46 L19 42 L12 46 L14 38 L8 33 L16 32 Z" />' +
        '<path d="M79 17 L81 22 L87 23 L82 27 L83 33 L79 30 L74 33 L75 27 L71 23 L77 22 Z" />' +
        '<circle cx="79" cy="49" r="3" fill="#47784c" />' +
      '</g>' +
      '<g class="all-best-person">' +
        '<circle cx="49" cy="25" r="9" fill="#d9a27e" />' +
        '<path d="M40 24 Q41 15 49 15 Q58 16 58 25 Q54 20 49 20 Q44 20 40 24Z" fill="#60412f" />' +
        '<path d="M45 26 L46 26 M52 26 L53 26 M46 29 Q49 31 52 29" fill="none" stroke="#754b36" stroke-width="1.6" stroke-linecap="round" />' +
        '<path d="M39 42 Q49 35 59 42 L64 69 L59 73 L39 73 L34 69 Z" fill="#47784c" />' +
        '<path d="M38 45 L29 33 L24 27 M59 45 L68 32 L73 26" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M40 73 L37 87 M57 73 L60 87" fill="none" stroke="#36543c" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M33 88 H41 M56 88 H64" fill="none" stroke="#36543c" stroke-width="5" stroke-linecap="round" />' +
      '</g></svg>',
  },
  meal_checkin: {
    label: "Had food? All okay?",
    description: "A caring check-in asking whether you have eaten and are doing well",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="50" cy="88" rx="31" ry="5" fill="#e8eee5" />' +
      '<g class="meal-steam" fill="none" stroke="#78947a" stroke-width="4" stroke-linecap="round">' +
        '<path d="M36 36 Q30 29 36 22 Q42 15 36 9" />' +
        '<path d="M51 34 Q45 27 51 20 Q57 13 51 7" />' +
        '<path d="M66 36 Q60 29 66 22 Q72 15 66 9" />' +
      '</g>' +
      '<path d="M20 48 Q50 62 80 48 L73 72 Q50 86 27 72 Z" fill="#d99a42" stroke="#8e6030" stroke-width="3" />' +
      '<path d="M19 47 Q50 58 81 47" fill="none" stroke="#8e6030" stroke-width="4" stroke-linecap="round" />' +
      '<path d="M31 47 Q35 37 42 44 Q49 34 55 44 Q63 36 69 47" fill="#fff6dd" stroke="#e3c998" stroke-width="2" />' +
      '<path d="M50 60 C47 56 42 58 43 62 C44 66 50 69 50 69 C50 69 56 66 57 62 C58 58 53 56 50 60 Z" fill="#b96a46" />' +
      '<path d="M15 43 L11 27" stroke="#8e6030" stroke-width="4" stroke-linecap="round" />' +
      '<path d="M8 25 L11 20 L14 25 L14 32" fill="none" stroke="#8e6030" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />' +
      '</svg>',
  },
  permission_granted: {
    label: "Permission granted",
    description: "An approving gesture to let you know permission is granted",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<circle cx="50" cy="49" r="36" fill="#e4efdf" stroke="#78947a" stroke-width="3" />' +
      '<g class="permission-check">' +
        '<path d="M31 50 L44 63 L70 36" fill="none" stroke="#47784c" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />' +
      '</g>' +
      '<path d="M72 69 Q78 64 83 67 Q88 71 84 76 L75 85 Q71 89 66 85 L59 79" fill="#f1c5a2" stroke="#9b6247" stroke-width="2" stroke-linejoin="round" />' +
      '<path d="M62 78 L56 72 Q53 69 56 66 Q59 64 62 67 L67 71 L65 62 Q64 58 68 57 Q72 56 73 61 L75 69" fill="#f1c5a2" stroke="#9b6247" stroke-width="2" stroke-linejoin="round" />' +
      '</svg>',
  },
  yes: {
    label: "Yes",
    description: "A happy yes with a clear check mark",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<circle cx="50" cy="50" r="37" fill="#e4efdf" stroke="#78947a" stroke-width="3" />' +
      '<g class="yes-check"><path d="M29 51 L43 65 L72 34" fill="none" stroke="#47784c" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" /></g>' +
      '<path d="M50 4 L53 11 L60 12 L55 17 L56 24 L50 20 L44 24 L45 17 L40 12 L47 11 Z" fill="#d99a42" />' +
      '</svg>',
  },
  no: {
    label: "No",
    description: "A gentle no with a clear cross mark",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<circle cx="50" cy="50" r="37" fill="#f8ece6" stroke="#c9967e" stroke-width="3" />' +
      '<g class="no-mark"><path d="M36 36 L64 64 M64 36 L36 64" fill="none" stroke="#a3543d" stroke-width="10" stroke-linecap="round" /></g>' +
      '<path d="M28 18 Q35 11 42 18 M58 18 Q65 11 72 18" fill="none" stroke="#a3543d" stroke-width="3" stroke-linecap="round" />' +
      '</svg>',
  },
  need_permission: {
    label: "Need permission",
    description: "A student raising a hand to ask permission",
    svg: '<svg class="gesture-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<ellipse cx="50" cy="89" rx="27" ry="5" fill="#e8eee5" />' +
      '<g class="permission-student">' +
        '<circle cx="48" cy="24" r="9" fill="#d9a27e" />' +
        '<path d="M38 42 Q48 35 58 42 L63 70 L58 74 L38 74 L33 70 Z" fill="#47784c" />' +
        '<path d="M39 45 L32 58 M57 45 L65 35" fill="none" stroke="#d9a27e" stroke-width="6" stroke-linecap="round" />' +
        '<g class="permission-raised-hand"><path d="M65 37 L65 21 Q65 17 68 17 Q71 17 71 21 L71 29 L73 14 Q74 10 77 11 Q80 12 79 16 L77 31 L81 20 Q83 17 86 19 Q88 21 85 26 L80 40 Q78 46 70 47 Z" fill="#f1c5a2" stroke="#9b6247" stroke-width="2" stroke-linejoin="round" /></g>' +
        '<path d="M42 74 L39 87 M55 74 L58 87" fill="none" stroke="#36543c" stroke-width="6" stroke-linecap="round" />' +
        '<path d="M35 88 H43 M54 88 H62" fill="none" stroke="#36543c" stroke-width="5" stroke-linecap="round" />' +
      '</g></svg>',
  },
};

const roleEmojiBase = new URL("role-emojis/", document.currentScript.src).href;
const roleEmojiFiles = {
  mummy: {
    blessing_hand: "mummy/blessing.jpg", pat_back: "mummy/are-wah.jpg",
    all_the_best: "mummy/proud.jpg", meal_checkin: "mummy/meal-check.jpg", permission_granted: "mummy/permission.jpg",
  },
  aunty: {
    blessing_hand: "aunty/blessing.jpg", pat_back: "aunty/care.jpg",
    all_the_best: "aunty/good-job.jpg", meal_checkin: "aunty/meal-check.jpg",
  },
  papa: {
    blessing_hand: "Papa/blessing.jpg", pat_back: "Papa/keep-it-up.jpg",
    all_the_best: "Papa/proud.jpg", permission_granted: "Papa/permission.jpg",
  },
  uncle: {
    blessing_hand: "uncle/blessing.jpg", pat_back: "uncle/proud.jpg",
    all_the_best: "uncle/encourage.jpg", permission_granted: "uncle/permission.jpg",
  },
  student_boy: {
    namaste: "student boy/WhatsApp Image 2026-12-15 at 20.33.14 (2).jpeg",
    standing_namaste: "student boy/WhatsApp Image 2026-12-15 at 20.33.14 (2).jpeg",
    pranam: "student boy/WhatsApp Image 2026-12-15 at 20.33.14 (2).jpeg",
    yes: "student boy/WhatsApp Image 2026-12-15 at 20.33.16.jpeg",
    need_permission: "student boy/WhatsApp Image 2026-12-15 at 20.33.15.jpeg",
  },
  student_girl: {
    namaste: "student girl/WhatsApp Image 2026-12-15 at 20.33.18.jpeg",
    standing_namaste: "student girl/WhatsApp Image 2026-12-15 at 20.33.18.jpeg",
    pranam: "student girl/WhatsApp Image 2026-12-15 at 20.33.18.jpeg",
    yes: "student girl/WhatsApp Image 2026-12-15 at 20.33.19.jpeg",
    need_permission: "student girl/WhatsApp Image 2026-12-15 at 20.33.18 (2).jpeg",
  },
};

const screens = {
  config: document.querySelector("#config-view"),
  loading: document.querySelector("#loading-view"),
  auth: document.querySelector("#auth-view"),
  setup: document.querySelector("#setup-view"),
  studentGender: document.querySelector("#student-gender-view"),
  legacyRelationship: document.querySelector("#legacy-relationship-view"),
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
const blessingGestureDrafts = new Map();
let selectedGreetingGesture = "namaste";
let gestureObserver = null;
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

function normalizeEmojiRole(relationship) {
  const role = String(relationship || "").toLowerCase();
  if (role.includes("mummy") || role === "mother" || role === "maa") return "mummy";
  if (role === "aunt") return "aunty";
  if (role === "papa" || role === "father") return "papa";
  if (role === "uncle") return "uncle";
  return "";
}

function prepareLegacyRelationshipChoice(relationship) {
  const options = relationship === "Uncle"
    ? ["Paternal Uncle", "Maternal Uncle"]
    : ["Paternal Aunt", "Maternal Aunt"];
  const select = document.querySelector("#legacy-relationship-choice");
  select.innerHTML = '<option value="" selected disabled>Choose your relation</option>' +
    options.map(function (option) {
      return '<option value="' + escapeHTML(option) + '">' + escapeHTML(option) + '</option>';
    }).join("");
  document.querySelector("#legacy-relationship-description").textContent =
    "Your account is still listed as “" + relationship + "”. Choose the correct side of the family to continue. Your existing greetings and blessings will remain in your history.";
}

function normalizeStudentEmojiRole(gender) {
  const value = String(gender || "").trim().toLowerCase();
  if (value === "male") return "student_boy";
  if (value === "female") return "student_girl";
  return "";
}

function roleEmojiUrl(gestureKey, relationship, studentGender) {
  const role = normalizeEmojiRole(relationship);
  const relativeFile = role && roleEmojiFiles[role] && roleEmojiFiles[role][gestureKey];
  const studentRole = normalizeStudentEmojiRole(studentGender);
  const studentFile = studentRole && roleEmojiFiles[studentRole] && roleEmojiFiles[studentRole][gestureKey];
  const file = relativeFile || studentFile;
  return file ? new URL(file, roleEmojiBase).href : "";
}

function renderGestureMoment(gestureKey, showCaption, relationship, studentGender) {
  if (!Object.prototype.hasOwnProperty.call(gestureDetails, gestureKey)) return "";
  const gesture = gestureDetails[gestureKey];
  const customImage = roleEmojiUrl(gestureKey, relationship, studentGender);
  const artwork = customImage
    ? '<img class="gesture-art gesture-photo gesture-photo--role" src="' + customImage + '" alt="" loading="lazy" decoding="async" draggable="false">'
    : gesture.svg;
  const caption = showCaption === false
    ? ""
    : '<span class="gesture-caption">' + escapeHTML(gesture.label) + "</span>";
  return '<div class="gesture-moment gesture-moment--' + gestureKey + '" role="img" aria-label="' + escapeHTML(gesture.description) + '">' +
    artwork + caption + "</div>";
}

function renderStudentGestureMoment(gestureKey, showCaption) {
  const gender = member && member.role === "student" ? member.gender : "";
  return renderGestureMoment(gestureKey, showCaption, "", gender);
}

function unobserveGestureMoments(root) {
  if (!gestureObserver) return;
  root.querySelectorAll(".gesture-moment").forEach(function (moment) {
    gestureObserver.unobserve(moment);
    moment.classList.remove("is-in-view");
  });
}

function observeGestureMoments(root) {
  const moments = root.querySelectorAll(".gesture-moment");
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

  const moment = image.closest(".gesture-moment");
  const gestureClass = moment && Array.from(moment.classList).find(function (className) {
    return className.indexOf("gesture-moment--") === 0;
  });
  const gestureKey = gestureClass ? gestureClass.slice("gesture-moment--".length) : "";
  const fallbackSvg = gestureDetails[gestureKey] && gestureDetails[gestureKey].svg;
  if (!fallbackSvg) {
    image.remove();
    return;
  }

  const template = document.createElement("template");
  template.innerHTML = fallbackSvg;
  image.replaceWith(template.content.firstElementChild);
}, true);

function renderGesturePicker(kind, selectedKey, greetingId) {
  const keys = kind === "greeting"
    ? ["namaste", "standing_namaste", "pranam", "yes", "no", "need_permission"]
    : ["blessing_hand", "hug", "pat_back", "all_the_best", "meal_checkin", "permission_granted"];
  return '<div class="gesture-options" role="group" aria-label="Choose a ' + kind + ' gesture">' +
    keys.map(function (key) {
      const gesture = gestureDetails[key];
      const selected = key === selectedKey;
      return '<button class="gesture-option' + (selected ? ' is-selected' : '') + '" type="button"' +
        ' data-gesture-choice="' + key + '" data-gesture-type="' + kind + '"' +
        (greetingId ? ' data-greeting-id="' + escapeHTML(greetingId) + '"' : '') +
        ' aria-pressed="' + selected + '">' +
        (kind === "blessing"
          ? renderGestureMoment(key, false, member.relationship)
          : renderStudentGestureMoment(key, false)) +
        '<span class="gesture-option-label">' + escapeHTML(gesture.label) + '</span>' +
      '</button>';
    }).join("") +
  '</div>';
}

function renderGestureMark(gestureKey, relationship) {
  if (!Object.prototype.hasOwnProperty.call(gestureDetails, gestureKey)) return "";
  const gesture = gestureDetails[gestureKey];
  const customImage = roleEmojiUrl(gestureKey, relationship);
  return '<span class="gesture-inline" role="img" aria-label="' + escapeHTML(gesture.description) + '">' +
    (customImage ? '<img class="gesture-art gesture-photo gesture-photo--role" src="' + customImage + '" alt="" loading="lazy" decoding="async">' : gesture.svg) + "</span>";
}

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
  const connectionTitle = document.querySelector("#connection-title");

  if (member.role === "parent") {
    connectionTitle.textContent = "YOUR CONNECTION";
    const relativeName = member.display_name + (member.relationship ? " (" + member.relationship + ")" : "");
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
      ? relative.relationship + " " + relative.display_name
      : "A family member";
    if (reply.status === "blessed") {
      return '<li><div class="broadcast-reply-line">' + renderGestureMark(reply.blessing_gesture, relative && relative.relationship) +
        '<span><strong>' + escapeHTML(relativeLabel) + ' has blessed you:</strong> ' + escapeHTML(reply.blessing) + "</span></div></li>";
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
    renderStudentGestureMoment(greeting.greeting_gesture) +
    '<p class="exchange-message">' + escapeHTML(greeting.greeting) + "</p>" +
    '<p class="broadcast-replies-heading"><strong>Replies so far</strong></p>' +
    '<ul class="broadcast-replies">' + replies + "</ul>" +
  "</article>";
}

function renderStudentGreeting(greeting) {
  const isBlessed = greeting.status === "blessed";
  const blessingRecipient = greeting.recipient_user_id
    ? familyMembers.find(function (person) { return person.user_id === greeting.recipient_user_id; })
    : familyMembers.find(function (person) {
        return person.role === "parent" && person.relationship === greeting.recipient;
      });
  const blessing = isBlessed
    ? '<div class="blessing-response">' + renderGestureMoment(greeting.blessing_gesture, undefined, blessingRecipient && blessingRecipient.relationship) +
      '<div class="blessing-preview">' + escapeHTML(greeting.blessing) + "</div></div>"
    : "";
  return '<article class="exchange-item student-active-item" data-greeting-ids="' + escapeHTML(greeting.id) + '">' +
    '<div class="exchange-meta">' +
      '<span class="exchange-sender"><span class="mini-avatar" aria-hidden="true">♡</span>Your greeting · to ' + escapeHTML(greeting.recipient) + "</span>" +
      '<time class="exchange-time">' + formatTime(greeting.created_at) + "</time>" +
    "</div>" +
    renderStudentGestureMoment(greeting.greeting_gesture) +
    '<p class="exchange-message">' + escapeHTML(greeting.greeting) + "</p>" +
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
    ? "All family · " + recipient.relationship + " " + recipient.display_name
    : greeting.recipient;
  const relationship = recipient ? recipient.relationship : greeting.recipient;
  return '<article class="exchange-item exchange-item--history is-blessed">' +
    '<div class="exchange-meta">' +
      '<span class="exchange-sender"><span class="mini-avatar" aria-hidden="true">♡</span>Your greeting · to ' + escapeHTML(recipientLabel) + "</span>" +
      '<time class="exchange-time">' + formatTime(greeting.created_at) + "</time>" +
    "</div>" +
    renderStudentGestureMoment(greeting.greeting_gesture) +
    '<p class="exchange-message">' + escapeHTML(greeting.greeting) + "</p>" +
    '<span class="exchange-status blessed">Blessing received</span>' +
    '<div class="blessing-response">' + renderGestureMoment(greeting.blessing_gesture, undefined, relationship) +
      '<div class="blessing-preview">' + escapeHTML(greeting.blessing) + "</div></div>" +
  "</article>";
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
        '<p class="gesture-field-label">Choose your blessing gesture</p>' +
        '<div class="gesture-picker" data-gesture-picker="blessing" data-greeting-id="' + escapeHTML(greeting.id) + '">' +
          renderGesturePicker("blessing", blessingGestureDrafts.get(greeting.id) || "blessing_hand", greeting.id) +
        '</div>' +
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
    ? '<div class="blessing-response">' + renderGestureMoment(greeting.blessing_gesture, undefined, member.relationship) +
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
  greetingPicker.innerHTML = renderGesturePicker("greeting", selectedGreetingGesture);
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
  greetingCount.textContent = greetingField.value.length + " / 240";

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
    blessingGestureDrafts.clear();
    selectedGreetingGesture = "namaste";
  }

  session = activeSession;
  setMessage(document.querySelector("#setup-message"), "");
  showAppMessage("");

  if (!session || !session.user) {
    arrivalCelebrations.clear();
    stopRealtime();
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
  if (member.role === "parent" && (member.relationship === "Uncle" || member.relationship === "Aunt")) {
    prepareLegacyRelationshipChoice(member.relationship);
    showScreen("legacyRelationship");
    return;
  }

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
  const lowerMessage = message.toLowerCase();
  if (lowerMessage.includes("set_student_gender") || lowerMessage.includes("gender") ||
      (lowerMessage.includes("create_family_with_invite") && lowerMessage.includes("schema cache"))) {
    return "Student gender support needs one safe Supabase update. Run supabase/migrations/20261215_add_student_gender.sql in the SQL Editor, then refresh. Existing family data is preserved.";
  }
  if (lowerMessage.includes("update_parent_relationship") || lowerMessage.includes("paternal uncle") ||
      lowerMessage.includes("paternal aunt") || lowerMessage.includes("elder sister") ||
      lowerMessage.includes("elder brother") ||
      lowerMessage.includes("family_members_relationship_check") ||
      lowerMessage.includes("greetings_recipient_check") ||
      lowerMessage.includes("choose a valid relation") ||
      lowerMessage.includes("choose a valid family recipient") ||
      lowerMessage.includes("choose mummy, papa, uncle")) {
    return "The expanded family relations need one safe Supabase update. Run supabase/migrations/20261215_expand_family_relationships.sql in the SQL Editor, then refresh. Existing greetings and blessings are preserved.";
  }
  if (message.includes("send_greeting_with_gesture") || message.includes("send_blessing_with_gesture") || message.includes("schema cache")) {
    return "Gesture choices need a one-time Supabase update. Ask the app owner to run supabase/migrations/20261214_add_gesture_choices.sql, then refresh.";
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

document.querySelector("#legacy-relationship-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!supabaseClient || !session || !session.user) return;

  const form = event.currentTarget;
  const button = form.querySelector("button[type=submit]");
  const message = document.querySelector("#legacy-relationship-message");
  button.disabled = true;
  setMessage(message, "Saving your relation…");

  const result = await supabaseClient.rpc("update_parent_relationship", {
    p_relationship: form.elements.relationship.value,
  });
  button.disabled = false;
  if (result.error) {
    setMessage(message, friendlyError(result.error), true);
    return;
  }

  await routeForSession(session);
  showToast("Your family relation is updated.");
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
  const choice = event.target.closest("[data-gesture-choice][data-gesture-type='greeting']");
  if (!choice) return;
  selectedGreetingGesture = choice.dataset.gestureChoice;
  const picker = document.querySelector("#greeting-gesture-options");
  unobserveGestureMoments(picker);
  picker.innerHTML =
    renderGesturePicker("greeting", selectedGreetingGesture);
  observeGestureMoments(picker);
  document.querySelector('#greeting-gesture-options [data-gesture-choice="' + CSS.escape(selectedGreetingGesture) + '"]').focus();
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
  const result = await supabaseClient.rpc("send_greeting_with_gesture", {
    p_recipient: recipient,
    p_greeting: greeting,
    p_greeting_gesture: selectedGreetingGesture,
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
  if (handleHistoryControl(event)) return;

  const gestureChoice = event.target.closest("[data-gesture-choice][data-gesture-type='blessing']");
  if (gestureChoice) {
    const greetingId = gestureChoice.dataset.greetingId;
    blessingGestureDrafts.set(greetingId, gestureChoice.dataset.gestureChoice);
    const picker = gestureChoice.closest("[data-gesture-picker='blessing']");
    if (picker) {
      unobserveGestureMoments(picker);
      picker.innerHTML = renderGesturePicker("blessing", gestureChoice.dataset.gestureChoice, greetingId);
      observeGestureMoments(picker);
      picker.querySelector('[data-gesture-choice="' + CSS.escape(gestureChoice.dataset.gestureChoice) + '"]').focus();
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

exchangeList.addEventListener("click", function (event) {
  handleHistoryControl(event);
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
  const result = await supabaseClient.rpc("send_blessing_with_gesture", {
    p_greeting_id: form.dataset.blessingForm,
    p_blessing: blessing,
    p_blessing_gesture: blessingGestureDrafts.get(form.dataset.blessingForm) || "blessing_hand",
  });
  if (result.error) {
    showToast(friendlyError(result.error));
    await refreshWorkspaceData();
    return;
  }

  blessingDrafts.delete(form.dataset.blessingForm);
  blessingGestureDrafts.delete(form.dataset.blessingForm);
  await refreshWorkspaceData();
  playCelebration(inboxList, "blessing");
  showToast("Your blessing has been sent.");
});

initialize();
