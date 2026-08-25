const STORAGE_KEYS = {
  token: "scpgram_v2_token",
  lastLogin: "scpgram_v2_last_login",
  theme: "scpgram_v2_theme",
  sessionPassword: "scpgram_v2_session_password",
  serverUrl: "scpgram_v2_core_url",
  archivedChats: "scpgram_v2_archived_chats"
};

const LEGACY_SERVER_URL_KEYS = ["scpgram_v2_server_url"];
const DEFAULT_CORE_SERVER_URL = "http://31.207.76.76:3200/";
const CLIENT_APP_VERSION = "0.4.13";
const API_REQUEST_TIMEOUT_MS = 25000;
const AUTH_REQUEST_TIMEOUT_MS = 20000;
const HEALTH_REQUEST_TIMEOUT_MS = 8000;
const UPDATE_REQUEST_TIMEOUT_MS = 10000;

const DEFAULT_THEME = {
  accent: "#5cd372",
  bg: "#202020",
  panel: "#242424",
  panel2: "#161616",
  text: "#e4e2d5",
  radius: 20,
  chatBg: "#202020",
  chatBgImage: ""
};

const state = {
  mode: "login",
  activeTab: "chats",
  token: localStorage.getItem(STORAGE_KEYS.token) || "",
  me: null,
  users: [],
  chats: [],
  newsPosts: [],
  callLogs: [],
  activeChatId: null,
  pinnedPreviewIndex: 0,
  pinnedPreviewChatId: null,
  managingChatId: null,
  editingNewsId: null,
  selectedMessageId: null,
  selectedMessageChatId: null,
  forwardMessageRef: null,
  messagesByChatId: new Map(),
  chatMembersByChatId: new Map(),
  activeCallSessionsByChatId: new Map(),
  onlineUserIds: new Set(),
  socket: null,
  serverUrl: localStorage.getItem(STORAGE_KEYS.serverUrl) || "",
  pendingUpdate: null,
  theme: loadStoredTheme(),
  crypto: {
    privateKey: null,
    publicKey: null,
    publicKeyJwk: null
  },
  call: {
    active: false,
    pendingOffer: null,
    callId: null,
    chatId: null,
    peerUserId: null,
    callType: "audio",
    direction: null,
    pc: null,
    localStream: null,
    remoteStream: null,
    screenStream: null,
    pendingCandidates: [],
    micEnabled: true,
    cameraEnabled: true,
    connecting: false,
    startedAt: 0,
    connectedAt: 0,
    historySaved: false
  }
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const RTC_CONFIG = {
  iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }]
};

const el = {
  serverSetupScreen: document.getElementById("serverSetupScreen"),
  serverUrlInput: document.getElementById("serverUrlInput"),
  serverUrlSaveBtn: document.getElementById("serverUrlSaveBtn"),
  serverUrlClearBtn: document.getElementById("serverUrlClearBtn"),
  serverUrlStatus: document.getElementById("serverUrlStatus"),
  serverSwitchBtn: document.getElementById("serverSwitchBtn"),
  updateModal: document.getElementById("updateModal"),
  updateTitle: document.getElementById("updateTitle"),
  updateText: document.getElementById("updateText"),
  updateVersion: document.getElementById("updateVersion"),
  updateDownloadBtn: document.getElementById("updateDownloadBtn"),
  updateLaterBtn: document.getElementById("updateLaterBtn"),
  updateSkipBtn: document.getElementById("updateSkipBtn"),
  authScreen: document.getElementById("authScreen"),
  layout: document.getElementById("layout"),
  authForm: document.getElementById("authForm"),
  authTitle: document.getElementById("authTitle"),
  authSubmitBtn: document.getElementById("authSubmitBtn"),
  modeToggleBtn: document.getElementById("modeToggleBtn"),
  authStatus: document.getElementById("authStatus"),
  authHint: document.getElementById("authHint"),
  loginInput: document.getElementById("loginInput"),
  passwordInput: document.getElementById("passwordInput"),
  confirmField: document.getElementById("confirmField"),
  confirmInput: document.getElementById("confirmInput"),
  profileBtn: document.getElementById("profileBtn"),
  profileBtnMobile: document.getElementById("profileBtnMobile"),
  settingsBtn: document.getElementById("settingsBtn"),
  settingsBtnMobile: document.getElementById("settingsBtnMobile"),
  logoutBtn: document.getElementById("logoutBtn"),
  createChatBtn: document.getElementById("createChatBtn"),
  archiveChatBtn: document.getElementById("archiveChatBtn"),
  chatListTitle: document.getElementById("chatListTitle"),
  sidebarAccountMore: document.getElementById("sidebarAccountMore"),
  sidebarAccountMenu: document.getElementById("sidebarAccountMenu"),
  sidebarAccountsList: document.getElementById("sidebarAccountsList"),
  sidebarAddAccountBtn: document.getElementById("sidebarAddAccountBtn"),
  sidebarLogoutBtn: document.getElementById("sidebarLogoutBtn"),
  sidebarAccountBanner: document.querySelector(".sidebar-account-banner"),
  sidebarAccountAvatar: document.querySelector(".sidebar-account-avatar"),
  sidebarAccountName: document.querySelector(".sidebar-account-copy strong"),
  sidebarAccountUsername: document.querySelector(".sidebar-account-copy small"),
  tabChatsBtn: document.getElementById("tabChatsBtn"),
  tabCallsBtn: document.getElementById("tabCallsBtn"),
  tabNewsBtn: document.getElementById("tabNewsBtn"),
  userSearchInput: document.getElementById("userSearchInput"),
  chatListContent: document.getElementById("chatListContent"),
  backBtn: document.getElementById("backBtn"),
  chatAvatar: document.getElementById("chatAvatar"),
  chatName: document.getElementById("chatName"),
  chatStatus: document.getElementById("chatStatus"),
  chatActions: document.getElementById("chatActions"),
  joinCallBtn: document.getElementById("joinCallBtn"),
  callAudioBtn: document.getElementById("callAudioBtn"),
  callVideoBtn: document.getElementById("callVideoBtn"),
  chatManageBtn: document.getElementById("chatManageBtn"),
  pinnedBar: document.getElementById("pinnedBar"),
  pinnedBarMain: document.getElementById("pinnedBarMain"),
  pinnedBarText: document.getElementById("pinnedBarText"),
  pinnedBarClearBtn: document.getElementById("pinnedBarClearBtn"),
  messages: document.getElementById("messages"),
  typingBar: document.getElementById("typingBar"),
  replyBar: document.getElementById("replyBar"),
  replyBarText: document.getElementById("replyBarText"),
  replyBarCloseBtn: document.getElementById("replyBarCloseBtn"),
  textInput: document.getElementById("textInput"),
  sendBtn: document.getElementById("sendBtn"),
  appStatusBar: document.getElementById("appStatusBar"),
  profileHomeAvatar: document.getElementById("profileHomeAvatar"),
  profileHomeName: document.getElementById("profileHomeName"),
  profileHomeTag: document.getElementById("profileHomeTag"),
  profileHomeBackBtn: document.getElementById("profileHomeBackBtn"),
  profileHomeThemeBtn: document.getElementById("profileHomeThemeBtn"),
  profileHomeApplyThemeBtn: document.getElementById("profileHomeApplyThemeBtn"),
  profileHomeLogoutBtn: document.getElementById("profileHomeLogoutBtn"),
  newsBackBtn: document.getElementById("newsBackBtn"),
  newsEditBtn: document.getElementById("newsEditBtn"),
  newsEditor: document.getElementById("newsEditor"),
  newsEditorActions: document.getElementById("newsEditorActions"),
  newsSaveBtn: document.getElementById("newsSaveBtn"),
  newsCancelBtn: document.getElementById("newsCancelBtn"),
  newsContent: document.getElementById("newsContent"),
  callsBackBtn: document.getElementById("callsBackBtn"),
  callsContent: document.getElementById("callsContent"),
  settingsHome: document.getElementById("settingsHome"),
  settingsModal: document.getElementById("settingsModal"),
  settingsCloseBtn: document.getElementById("settingsCloseBtn"),
  themeAccent: document.getElementById("themeAccent"),
  themeBg: document.getElementById("themeBg"),
  themePanel: document.getElementById("themePanel"),
  themePanel2: document.getElementById("themePanel2"),
  themeText: document.getElementById("themeText"),
  themeRadius: document.getElementById("themeRadius"),
  themeChatBg: document.getElementById("themeChatBg"),
  themeChatBgImage: document.getElementById("themeChatBgImage"),
  themeSaveBtn: document.getElementById("themeSaveBtn"),
  themeResetBtn: document.getElementById("themeResetBtn"),
  profileModal: document.getElementById("profileModal"),
  profileCloseBtn: document.getElementById("profileCloseBtn"),
  profileNickname: document.getElementById("profileNickname"),
  profileTag: document.getElementById("profileTag"),
  profileWallpaper: document.getElementById("profileWallpaper"),
  profileSaveBtn: document.getElementById("profileSaveBtn"),
  createChatModal: document.getElementById("createChatModal"),
  createChatCloseBtn: document.getElementById("createChatCloseBtn"),
  chatTypeSelect: document.getElementById("chatTypeSelect"),
  chatTitleField: document.getElementById("chatTitleField"),
  chatTitleInput: document.getElementById("chatTitleInput"),
  createChatMembers: document.getElementById("createChatMembers"),
  createChatSubmitBtn: document.getElementById("createChatSubmitBtn"),
  chatManageModal: document.getElementById("chatManageModal"),
  chatManageCloseBtn: document.getElementById("chatManageCloseBtn"),
  manageChatTitleInput: document.getElementById("manageChatTitleInput"),
  manageChatMembers: document.getElementById("manageChatMembers"),
  renameChatBtn: document.getElementById("renameChatBtn"),
  forwardModal: document.getElementById("forwardModal"),
  forwardCloseBtn: document.getElementById("forwardCloseBtn"),
  forwardPreviewText: document.getElementById("forwardPreviewText"),
  forwardTargets: document.getElementById("forwardTargets"),
  callModal: document.getElementById("callModal"),
  callCloseBtn: document.getElementById("callCloseBtn"),
  callTitle: document.getElementById("callTitle"),
  callStatus: document.getElementById("callStatus"),
  callStage: document.getElementById("callStage"),
  callRemoteGrid: document.getElementById("callRemoteGrid"),
  remoteVideo: document.getElementById("remoteVideo"),
  localVideo: document.getElementById("localVideo"),
  remoteAudio: document.getElementById("remoteAudio"),
  callMicBtn: document.getElementById("callMicBtn"),
  callCamBtn: document.getElementById("callCamBtn"),
  callScreenBtn: document.getElementById("callScreenBtn"),
  callFullscreenBtn: document.getElementById("callFullscreenBtn"),
  callRecordBtn: document.getElementById("callRecordBtn"),
  callDecline: document.getElementById("callDecline"),
  callAccept: document.getElementById("callAccept"),
  callHangup: document.getElementById("callHangup")
};

function createMissingElementStub(name) {
  const classList = {
    add() {},
    remove() {},
    toggle() { return false; },
    contains() { return false; }
  };
  const stub = {
    __missingElement: true,
    id: name,
    value: "",
    textContent: "",
    innerHTML: "",
    disabled: false,
    required: false,
    checked: false,
    children: [],
    dataset: {},
    style: {},
    classList,
    addEventListener() {},
    removeEventListener() {},
    appendChild() {},
    prepend() {},
    append() {},
    replaceChildren() {},
    remove() {},
    focus() {},
    blur() {},
    click() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    contains() { return false; },
    setAttribute() {},
    removeAttribute() {},
    getAttribute() { return null; }
  };
  return stub;
}

Object.keys(el).forEach((key) => {
  if (!el[key]) el[key] = createMissingElementStub(key);
});

function loadStoredTheme() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.theme) || "null");
    return { ...DEFAULT_THEME, ...(parsed || {}) };
  } catch {
    return { ...DEFAULT_THEME };
  }
}

function saveStoredTheme(theme) {
  localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
}

function setStatus(target, text = "", tone = "") {
  target.textContent = text;
  target.classList.remove("error", "success");
  if (tone === "error") target.classList.add("error");
  if (tone === "success") target.classList.add("success");
}

function clearBodyModes() {
  document.body.classList.remove("profile-home-mode", "news-home-mode", "calls-home-mode", "settings-home-mode", "sidebar-archive-mode");
}

function showModal(node) {
  node?.classList.remove("hidden");
}

function closeModal(node) {
  node?.classList.add("hidden");
}

function setAuthMode(mode) {
  state.mode = mode === "register" ? "register" : "login";
  const isRegister = state.mode === "register";
  el.authTitle.textContent = isRegister ? "Регистрация" : "Вход";
  el.authSubmitBtn.textContent = isRegister ? "Создать аккаунт" : "Войти";
  el.modeToggleBtn.textContent = isRegister ? "У меня уже есть аккаунт" : "Создать аккаунт";
  el.authHint.textContent = isRegister
    ? "Вместе с аккаунтом создаётся новая пара ключей для сквозного шифрования."
    : "Для доступа к зашифрованным чатам войдите в систему.";
  el.confirmField.classList.toggle("hidden", !isRegister);
  el.confirmInput.required = isRegister;
}

function saveToken(token) {
  state.token = token || "";
  if (state.token) localStorage.setItem(STORAGE_KEYS.token, state.token);
  else localStorage.removeItem(STORAGE_KEYS.token);
}

function saveSessionPassword(password) {
  if (password) sessionStorage.setItem(STORAGE_KEYS.sessionPassword, String(password));
  else sessionStorage.removeItem(STORAGE_KEYS.sessionPassword);
}

function getSessionPassword() {
  return String(sessionStorage.getItem(STORAGE_KEYS.sessionPassword) || "");
}

function clearSessionPassword() {
  sessionStorage.removeItem(STORAGE_KEYS.sessionPassword);
}

function shortName(login) {
  return String(login || "S").slice(0, 1).toUpperCase();
}

function displayName(userLike) {
  if (!userLike) return "Unknown";
  return String(userLike.nickname || userLike.login || "Unknown");
}

function getChatTitle(chat) {
  if (!chat) return "Unknown";
  if (chat.type === "private") return displayName(chat.peer);
  return String(chat.title || `${chat.type === "channel" ? "Канал" : "Группа"} #${chat.id}`);
}

function canManageChat(chat) {
  return Boolean(chat && (chat.type === "group" || chat.type === "channel") && Number(chat.ownerId || 0) === Number(state.me?.id || 0));
}

function canCallInChat(chat) {
  return Boolean(chat && (chat.type === "private" || chat.type === "group"));
}

function getAuthHeaders(extra = {}) {
  const headers = { ...extra };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  return headers;
}

function normalizeServerUrl(url = "") {
  let raw = String(url || "").trim();
  if (!raw) return "";
  if (!/^https?:\/\//i.test(raw)) {
    raw = /^(localhost|127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|\d{1,3}(?:\.\d{1,3}){3}|[^/]+:\d+)/i.test(raw)
      ? `http://${raw}`
      : `https://${raw}`;
  }
  try {
    const parsed = new URL(raw);
    parsed.hash = "";
    parsed.search = "";
    return parsed.href.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

function saveServerUrl(url = "") {
  const previous = getServerBaseUrl();
  const normalized = normalizeServerUrl(url);
  state.serverUrl = normalized;
  if (normalized) localStorage.setItem(STORAGE_KEYS.serverUrl, normalized);
  else localStorage.removeItem(STORAGE_KEYS.serverUrl);
  LEGACY_SERVER_URL_KEYS.forEach((key) => localStorage.removeItem(key));
  if (normalized !== previous) {
    saveToken("");
    clearSessionPassword();
  }
  return normalized;
}

function getServerBaseUrl() {
  return normalizeServerUrl(state.serverUrl || localStorage.getItem(STORAGE_KEYS.serverUrl) || "");
}

function getDefaultServerBaseUrl() {
  return normalizeServerUrl(window.__SCPGRAM_DEFAULT_SERVER__ || DEFAULT_CORE_SERVER_URL);
}

function buildApiUrl(path) {
  const raw = String(path || "");
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = getServerBaseUrl();
  if (!base) return raw || "/";
  return `${base}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

function buildSocketUrl() {
  const base = getServerBaseUrl();
  if (base) {
    const parsed = new URL(base);
    parsed.protocol = parsed.protocol === "https:" ? "wss:" : "ws:";
    parsed.pathname = "/";
    parsed.search = "";
    parsed.hash = "";
    return parsed.href;
  }
  const protocol = location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${location.host}`;
}

function registerNativePushToken() {
  if (!state.token) return false;
  const bridge = window.ScpGramAndroid;
  if (!bridge || typeof bridge.registerFcmToken !== "function") return false;
  try {
    bridge.registerFcmToken(getServerBaseUrl() || location.origin, state.token);
    return true;
  } catch {
    return false;
  }
}

function getClientPlatform() {
  const params = new URLSearchParams(window.location.search || "");
  const shell = String(params.get("shell") || "").toLowerCase();
  if (shell === "android" || window.ScpGramAndroid) return "android";
  if (shell === "desktop" || window.__SCPGRAM_CLIENT_APP__) return "desktop";
  return "web";
}

function openExternalUrl(url = "") {
  const target = String(url || "").trim();
  if (!target) return;
  const desktop = window.ScpGramDesktop;
  if (desktop && typeof desktop.openExternalUrl === "function") {
    try {
      desktop.openExternalUrl(target);
      return;
    } catch {}
  }
  const bridge = window.ScpGramAndroid;
  if (bridge && typeof bridge.openExternalUrl === "function") {
    try {
      bridge.openExternalUrl(target);
      return;
    } catch {}
  }
  const opened = window.open(target, "_blank", "noopener,noreferrer");
  if (!opened) window.location.href = target;
}

async function syncDesktopClientPatch() {
  if (getClientPlatform() !== "desktop") return;
  const desktop = window.ScpGramDesktop;
  if (!desktop || typeof desktop.syncClientPatch !== "function") return;
  const result = await desktop.syncClientPatch(getServerBaseUrl() || getDefaultServerBaseUrl(), CLIENT_APP_VERSION);
  if (!result?.updated) return;
  const statusTarget = el.layout?.classList?.contains("hidden") ? el.authStatus : el.appStatusBar;
  setStatus(
    statusTarget,
    `Обновлены файлы клиента: ${result.changed || 0}. Перезапускаю интерфейс...`,
    "success"
  );
  window.setTimeout(async () => {
    if (desktop && typeof desktop.reloadClient === "function") {
      await desktop.reloadClient().catch(() => false);
      return;
    }
    window.location.reload();
  }, 600);
}

function formatBytes(value = 0) {
  const size = Number(value || 0);
  if (!Number.isFinite(size) || size <= 0) return "";
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function showUpdateDialog(update = {}) {
  if (!update?.updateAvailable || !el.updateModal) return;
  state.pendingUpdate = { ...update };
  const required = Boolean(update.required);
  const platformLabel = update.platform === "android" ? "Android" : "Windows";
  el.updateTitle.textContent = required
    ? "\u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044f \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435"
    : "\u0414\u043e\u0441\u0442\u0443\u043f\u043d\u043e \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435";
  el.updateText.textContent = update.notes || (required
    ? "\u042d\u0442\u0430 \u0432\u0435\u0440\u0441\u0438\u044f ScpGram \u0431\u043e\u043b\u044c\u0448\u0435 \u043d\u0435\u0441\u043e\u0432\u043c\u0435\u0441\u0442\u0438\u043c\u0430 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043e\u043c. \u0423\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u0435 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435, \u0447\u0442\u043e\u0431\u044b \u043f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c."
    : "\u041d\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435 \u0435\u0441\u0442\u044c \u043d\u043e\u0432\u0430\u044f \u0432\u0435\u0440\u0441\u0438\u044f ScpGram.");
  const size = formatBytes(update.size);
  el.updateVersion.textContent = `${platformLabel}: ${update.currentVersion || CLIENT_APP_VERSION} -> ${update.version}${size ? ` - ${size}` : ""}`;
  el.updateDownloadBtn.disabled = !update.available && !update.downloadUrl;
  el.updateDownloadBtn.dataset.url = update.downloadUrl || "";
  el.updateDownloadBtn.textContent = update.available ? "\u0421\u043a\u0430\u0447\u0430\u0442\u044c \u0438 \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c" : "\u0424\u0430\u0439\u043b \u043d\u0435 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d \u043d\u0430 \u0441\u0435\u0440\u0432\u0435\u0440";
  el.updateLaterBtn?.classList.toggle("hidden", required);
  el.updateSkipBtn?.classList.toggle("hidden", required);
  showModal(el.updateModal);
}

async function installAppUpdateFromDialog() {
  const update = state.pendingUpdate || {};
  const platform = getClientPlatform();
  const serverUrl = getServerBaseUrl() || getDefaultServerBaseUrl();
  const originalText = el.updateDownloadBtn?.textContent || "";
  if (!update.downloadUrl && !update.fileName) return;

  el.updateDownloadBtn.disabled = true;
  el.updateDownloadBtn.textContent = "\u0421\u043a\u0430\u0447\u0438\u0432\u0430\u044e...";
  el.updateText.textContent = "\u041a\u043b\u0438\u0435\u043d\u0442 \u0441\u043a\u0430\u0447\u0438\u0432\u0430\u0435\u0442 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430. \u041d\u0435 \u0437\u0430\u043a\u0440\u044b\u0432\u0430\u0439\u0442\u0435 ScpGram.";

  try {
    if (platform === "desktop" && window.ScpGramDesktop?.installAppUpdate) {
      await window.ScpGramDesktop.installAppUpdate(serverUrl, update);
      el.updateDownloadBtn.textContent = "\u041f\u0435\u0440\u0435\u0437\u0430\u043f\u0443\u0441\u043a...";
      el.updateText.textContent = "\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435 \u0441\u043a\u0430\u0447\u0430\u043d\u043e. ScpGram \u0437\u0430\u043a\u0440\u043e\u0435\u0442\u0441\u044f, \u0437\u0430\u043c\u0435\u043d\u0438\u0442 \u0444\u0430\u0439\u043b\u044b \u0438 \u043e\u0442\u043a\u0440\u043e\u0435\u0442\u0441\u044f \u0441\u043d\u043e\u0432\u0430.";
      return;
    }

    if (platform === "android" && window.ScpGramAndroid?.installAppUpdate) {
      window.ScpGramAndroid.installAppUpdate(
        update.downloadUrl || `${serverUrl}/downloads/${encodeURIComponent(update.fileName || "scpgram-android.apk")}`,
        update.sha256 || "",
        update.fileName || "scpgram-android.apk"
      );
      el.updateDownloadBtn.textContent = "\u0423\u0441\u0442\u0430\u043d\u043e\u0432\u0449\u0438\u043a \u043e\u0442\u043a\u0440\u044b\u0442";
      el.updateText.textContent = "\u0410\u043d\u0434\u0440\u043e\u0438\u0434-\u043a\u043b\u0438\u0435\u043d\u0442 \u0441\u043a\u0430\u0447\u0438\u0432\u0430\u0435\u0442 APK \u0438 \u043e\u0442\u043a\u0440\u043e\u0435\u0442 \u0441\u0438\u0441\u0442\u0435\u043c\u043d\u0443\u044e \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u043a\u0443.";
      return;
    }

    openExternalUrl(update.downloadUrl || "");
  } catch (error) {
    el.updateDownloadBtn.disabled = false;
    el.updateDownloadBtn.textContent = originalText || "\u0421\u043a\u0430\u0447\u0430\u0442\u044c \u0438 \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c";
    el.updateText.textContent = `\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c: ${describeError(error)}`;
  }
}

async function checkForAppUpdate() {
  if (!isClientShellMode()) return;
  const platform = getClientPlatform();
  if (!["desktop", "android"].includes(platform)) return;
  const response = await fetchWithTimeout(
    buildApiUrl(`/api/app/update?platform=${encodeURIComponent(platform)}&version=${encodeURIComponent(CLIENT_APP_VERSION)}`),
    { cache: "no-store" },
    UPDATE_REQUEST_TIMEOUT_MS
  );
  if (!response.ok) return;
  const payload = await response.json().catch(() => null);
  if (payload?.latest?.updateAvailable) showUpdateDialog(payload.latest);
}

function isClientShellMode() {
  const params = new URLSearchParams(window.location.search || "");
  return Boolean(
    params.has("client") ||
    window.__SCPGRAM_CLIENT_APP__ ||
    ["file:", "app:", "capacitor:"].includes(location.protocol)
  );
}

function applyServerUrlFromQuery() {
  const params = new URLSearchParams(window.location.search || "");
  const url = params.get("server") || params.get("serverUrl") || params.get("api");
  if (url) saveServerUrl(url);
}

function showServerSetup() {
  el.serverSetupScreen?.classList.remove("hidden");
  el.authScreen?.classList.add("hidden");
  el.layout?.classList.add("hidden");
  if (el.serverUrlInput) {
    el.serverUrlInput.value = getServerBaseUrl();
    window.setTimeout(() => el.serverUrlInput?.focus(), 50);
  }
}

function hideServerSetup() {
  el.serverSetupScreen?.classList.add("hidden");
}

function setServerSetupStatus(text = "", tone = "") {
  if (!el.serverUrlStatus) return;
  el.serverUrlStatus.textContent = text;
  el.serverUrlStatus.classList.remove("error", "success");
  if (tone) el.serverUrlStatus.classList.add(tone);
}

function resetClientServerConfig() {
  saveServerUrl("");
  saveToken("");
  clearSessionPassword();
  resetAppState();
  if (el.serverUrlInput) el.serverUrlInput.value = "";
  setServerSetupStatus("\u0410\u0434\u0440\u0435\u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u0441\u0431\u0440\u043e\u0448\u0435\u043d. \u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0430\u043a\u0442\u0443\u0430\u043b\u044c\u043d\u044b\u0439 IP \u0438\u043b\u0438 \u0434\u043e\u043c\u0435\u043d.", "success");
  showServerSetup();
}

async function testServerUrl(url) {
  const normalized = normalizeServerUrl(url);
  if (!normalized) throw new Error("BAD_SERVER_URL");
  const response = await fetchWithTimeout(`${normalized}/api/health`, { cache: "no-store" }, HEALTH_REQUEST_TIMEOUT_MS);
  if (!response.ok) throw new Error(`HTTP_${response.status}`);
  return normalized;
}

function prepareFetchOptions(options = {}, fallbackTimeoutMs = 0) {
  const fetchOptions = { ...options };
  const timeoutMs = Math.max(0, Number(fetchOptions.timeoutMs ?? fallbackTimeoutMs ?? 0));
  delete fetchOptions.timeoutMs;
  if (!timeoutMs || fetchOptions.signal) return { fetchOptions, cleanup: () => {} };
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  fetchOptions.signal = controller.signal;
  return {
    fetchOptions,
    cleanup: () => window.clearTimeout(timer)
  };
}

async function fetchWithTimeout(url, options = {}, fallbackTimeoutMs = 0) {
  const { fetchOptions, cleanup } = prepareFetchOptions(options, fallbackTimeoutMs);
  try {
    return await fetch(url, fetchOptions);
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("REQUEST_TIMEOUT");
    throw error;
  } finally {
    cleanup();
  }
}

function withClientTimeout(promise, timeoutMs = 30000, errorCode = "REQUEST_TIMEOUT") {
  let timer = 0;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = window.setTimeout(() => reject(new Error(errorCode)), Math.max(1000, Number(timeoutMs || 0)));
    })
  ]).finally(() => window.clearTimeout(timer));
}

async function api(path, options = {}) {
  const method = String(options.method || "GET").toUpperCase();
  const fallbackTimeoutMs = method === "GET" ? API_REQUEST_TIMEOUT_MS : 0;
  const response = await fetchWithTimeout(buildApiUrl(path), {
    ...options,
    headers: getAuthHeaders(options.headers || {})
  }, fallbackTimeoutMs);

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(payload?.error ? String(payload.error) : `HTTP_${response.status}`);
  }
  return payload;
}

function bytesToBase64(bytes) {
  const view = new Uint8Array(bytes);
  let binary = "";
  for (let i = 0; i < view.length; i += 1) binary += String.fromCharCode(view[i]);
  return btoa(binary);
}

function base64ToBytes(base64) {
  return Uint8Array.from(atob(String(base64 || "")), (char) => char.charCodeAt(0));
}

function safeImageUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw, location.origin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.href;
  } catch {
    return "";
  }
}

function applyTheme(nextTheme = {}) {
  state.theme = { ...DEFAULT_THEME, ...(nextTheme || {}) };
  saveStoredTheme(state.theme);
  const root = document.documentElement.style;
  root.setProperty("--accent", state.theme.accent);
  root.setProperty("--accent-hover", state.theme.accent);
  root.setProperty("--bg", state.theme.bg);
  root.setProperty("--panel", state.theme.panel);
  root.setProperty("--panel2", state.theme.panel2);
  root.setProperty("--text", state.theme.text);
  root.setProperty("--radius-lg", `${Number(state.theme.radius || DEFAULT_THEME.radius)}px`);
  root.setProperty("--chat-bg", state.theme.chatBg || state.theme.bg || DEFAULT_THEME.bg);
  const imageUrl = safeImageUrl(state.theme.chatBgImage);
  root.setProperty("--chat-bg-image", imageUrl ? `url("${imageUrl.replaceAll("\"", "\\\"")}")` : "none");
}

function syncThemeControls() {
  if (!el.themeAccent) return;
  el.themeAccent.value = state.theme.accent;
  el.themeBg.value = state.theme.bg;
  el.themePanel.value = state.theme.panel;
  el.themePanel2.value = state.theme.panel2;
  el.themeText.value = state.theme.text;
  el.themeRadius.value = String(state.theme.radius);
  el.themeChatBg.value = state.theme.chatBg;
  el.themeChatBgImage.value = state.theme.chatBgImage || "";
}

function themeFromControls() {
  if (!el.themeAccent) return { ...DEFAULT_THEME };
  return {
    accent: el.themeAccent.value,
    bg: el.themeBg.value,
    panel: el.themePanel.value,
    panel2: el.themePanel2.value,
    text: el.themeText.value,
    radius: Number(el.themeRadius.value),
    chatBg: el.themeChatBg.value,
    chatBgImage: String(el.themeChatBgImage.value || "").trim()
  };
}

async function deriveVaultKey(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(String(password || "")),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 250000,
      hash: "SHA-256"
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptPrivateKeyForStorage(privateKey, password) {
  const pkcs8 = await crypto.subtle.exportKey("pkcs8", privateKey);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const vaultKey = await deriveVaultKey(password, salt);
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, vaultKey, pkcs8);

  return {
    version: 1,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(encrypted))
  };
}

async function decryptPrivateKeyFromStorage(blob, password) {
  if (!blob || !blob.salt || !blob.iv || !blob.data) {
    throw new Error("PRIVATE_KEY_MISSING");
  }

  const vaultKey = await deriveVaultKey(password, base64ToBytes(blob.salt));
  const pkcs8 = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBytes(blob.iv) },
    vaultKey,
    base64ToBytes(blob.data)
  );

  return crypto.subtle.importKey(
    "pkcs8",
    pkcs8,
    { name: "RSA-OAEP", hash: "SHA-256" },
    true,
    ["decrypt", "unwrapKey"]
  );
}

async function importPublicKeyFromJwk(jwk) {
  return crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSA-OAEP", hash: "SHA-256" },
    true,
    ["encrypt", "wrapKey"]
  );
}

async function generateIdentityBundle(password) {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256"
    },
    true,
    ["encrypt", "decrypt", "wrapKey", "unwrapKey"]
  );

  return {
    publicKeyJwk: await crypto.subtle.exportKey("jwk", keyPair.publicKey),
    encryptedPrivateKey: await encryptPrivateKeyForStorage(keyPair.privateKey, password)
  };
}

async function unlockIdentity(user, password) {
  state.crypto.privateKey = await decryptPrivateKeyFromStorage(user.encryptedPrivateKey, password);
  state.crypto.publicKey = await importPublicKeyFromJwk(user.publicKeyJwk);
  state.crypto.publicKeyJwk = user.publicKeyJwk;
}

async function encryptTextForChat(text, chat) {
  const payload = encoder.encode(JSON.stringify({ text }));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const messageKey = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );

  const peerPublicKey = await importPublicKeyFromJwk(chat.peer.publicKeyJwk);
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, messageKey, payload);
  const senderWrappedKey = await crypto.subtle.wrapKey("raw", messageKey, state.crypto.publicKey, { name: "RSA-OAEP" });
  const recipientWrappedKey = await crypto.subtle.wrapKey("raw", messageKey, peerPublicKey, { name: "RSA-OAEP" });

  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    senderWrappedKey: bytesToBase64(new Uint8Array(senderWrappedKey)),
    recipientWrappedKey: bytesToBase64(new Uint8Array(recipientWrappedKey))
  };
}

async function encryptTextForGroupChat(text, members) {
  const payload = encoder.encode(JSON.stringify({ text }));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const messageKey = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );

  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, messageKey, payload);
  const wrappedKeysByUserId = {};
  const uniqueMembers = new Map();

  (members || []).forEach((member) => {
    if (member?.id) uniqueMembers.set(Number(member.id), member);
  });
  if (state.me?.id) uniqueMembers.set(Number(state.me.id), state.me);

  for (const [memberId, member] of uniqueMembers.entries()) {
    const publicKey = Number(memberId) === Number(state.me?.id)
      ? state.crypto.publicKey
      : await importPublicKeyFromJwk(member?.publicKeyJwk);
    if (!publicKey) throw new Error("GROUP_KEYS_MISSING");
    const wrappedKey = await crypto.subtle.wrapKey("raw", messageKey, publicKey, { name: "RSA-OAEP" });
    wrappedKeysByUserId[String(memberId)] = bytesToBase64(new Uint8Array(wrappedKey));
  }

  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    wrappedKeysByUserId
  };
}

async function decryptMessage(message) {
  const messageKey = await crypto.subtle.unwrapKey(
    "raw",
    base64ToBytes(message.wrappedKey),
    state.crypto.privateKey,
    { name: "RSA-OAEP" },
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );

  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBytes(message.iv) },
    messageKey,
    base64ToBytes(message.ciphertext)
  );

  return {
    ...message,
    text: String(JSON.parse(decoder.decode(plaintext)).text || "")
  };
}

async function encryptObjectForUser(payload, userLike) {
  if (!userLike?.publicKeyJwk) throw new Error("PEER_KEY_MISSING");

  const data = encoder.encode(JSON.stringify(payload));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const messageKey = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const publicKey = await importPublicKeyFromJwk(userLike.publicKeyJwk);
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, messageKey, data);
  const wrappedKey = await crypto.subtle.wrapKey("raw", messageKey, publicKey, { name: "RSA-OAEP" });

  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    wrappedKey: bytesToBase64(new Uint8Array(wrappedKey))
  };
}

async function decryptEnvelopePayload(envelope) {
  if (!envelope?.ciphertext || !envelope?.iv || !envelope?.wrappedKey) {
    throw new Error("CALL_PAYLOAD_INVALID");
  }

  const messageKey = await crypto.subtle.unwrapKey(
    "raw",
    base64ToBytes(envelope.wrappedKey),
    state.crypto.privateKey,
    { name: "RSA-OAEP" },
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );

  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBytes(envelope.iv) },
    messageKey,
    base64ToBytes(envelope.ciphertext)
  );

  return JSON.parse(decoder.decode(plaintext));
}

function canUseCalls() {
  return Boolean(window.RTCPeerConnection && navigator.mediaDevices?.getUserMedia);
}

function createCallId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function getUserLikeById(userId) {
  if (!userId) return null;
  if (state.me && Number(state.me.id) === Number(userId)) return state.me;
  return (
    state.users.find((user) => Number(user.id) === Number(userId)) ||
    state.chats.find((chat) => Number(chat.peer?.id) === Number(userId))?.peer ||
    null
  );
}

function upsertKnownUser(user) {
  if (!user?.id) return;

  if (state.me && Number(state.me.id) === Number(user.id)) {
    state.me = { ...state.me, ...user };
    updateSidebarAccountIdentity();
    return;
  }

  const index = state.users.findIndex((item) => Number(item.id) === Number(user.id));
  if (index >= 0) state.users[index] = { ...state.users[index], ...user };
  else state.users.push(user);
}

function rememberChatMembers(chatId, members = []) {
  const normalizedChatId = Number(chatId);
  const list = Array.isArray(members) ? members.map((member) => ({ ...member })) : [];
  state.chatMembersByChatId.set(normalizedChatId, list);
  list.forEach((member) => upsertKnownUser(member));
  return list;
}

function clearCallMediaElements() {
  el.remoteVideo.srcObject = null;
  el.localVideo.srcObject = null;
  el.remoteAudio.srcObject = null;
}

function resetCallState() {
  if (state.call.pc) {
    state.call.pc.onicecandidate = null;
    state.call.pc.ontrack = null;
    state.call.pc.onconnectionstatechange = null;
    try {
      state.call.pc.close();
    } catch {
      // ignore close issues during teardown
    }
  }

  for (const stream of [state.call.localStream, state.call.remoteStream, state.call.screenStream]) {
    try {
      stream?.getTracks?.().forEach((track) => track.stop());
    } catch {
      // noop
    }
  }

  clearCallMediaElements();
  Object.assign(state.call, {
    active: false,
    pendingOffer: null,
    callId: null,
    chatId: null,
    peerUserId: null,
    callType: "audio",
    direction: null,
    pc: null,
    localStream: null,
    remoteStream: null,
    screenStream: null,
    pendingCandidates: [],
    micEnabled: true,
    cameraEnabled: true,
    connecting: false,
    startedAt: 0,
    connectedAt: 0,
    historySaved: false
  });

  el.callModal.classList.add("hidden");
  el.callModal.querySelector(".call-modal")?.classList.remove("audio");
  el.callRemoteGrid.innerHTML = "";
  if (el.callsContent) renderCallsPlaceholder();
}

function syncCallControlButtons() {
  el.callMicBtn.classList.toggle("off", !state.call.micEnabled);
  el.callCamBtn.classList.toggle("off", !state.call.cameraEnabled);
  el.callScreenBtn.classList.toggle("active", Boolean(state.call.screenStream));
  el.callCamBtn.classList.toggle("hidden", state.call.callType !== "video");
  el.callScreenBtn.classList.toggle("hidden", state.call.callType !== "video");
}

function setCallUi(mode, statusText = "", callType = state.call.callType) {
  const isAudioOnly = callType !== "video";
  el.callModal.classList.remove("hidden");
  el.callModal.querySelector(".call-modal")?.classList.toggle("audio", isAudioOnly);
  el.callTitle.textContent = callType === "video" ? "Видеозвонок" : "Звонок";
  el.callStatus.textContent = statusText;
  el.callAccept.classList.toggle("hidden", mode !== "incoming");
  el.callDecline.classList.toggle("hidden", mode !== "incoming");
  el.callHangup.classList.toggle("hidden", mode === "incoming");
  el.callCloseBtn.classList.toggle("hidden", mode === "incoming");
  el.callMicBtn.classList.toggle("hidden", mode === "incoming");
  el.callCamBtn.classList.toggle("hidden", mode === "incoming" || isAudioOnly);
  el.callScreenBtn.classList.toggle("hidden", mode === "incoming" || isAudioOnly);
  el.callFullscreenBtn.classList.toggle("hidden", mode === "incoming");
  syncCallControlButtons();
}

async function sendCallSignal(event, { toUserId, chatId, callId, callType, payload = null }) {
  if (!state.socket || state.socket.readyState !== WebSocket.OPEN) {
    throw new Error("SOCKET_NOT_READY");
  }

  const envelope = payload == null ? null : await encryptObjectForUser(payload, getUserLikeById(toUserId));
  state.socket.send(JSON.stringify({
    type: "call_signal",
    event,
    toUserId,
    chatId,
    callId,
    callType,
    payload: envelope
  }));
}

async function ensureLocalCallStream(callType) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      noiseSuppression: true,
      echoCancellation: true,
      autoGainControl: true
    },
    video: callType === "video" ? { facingMode: "user" } : false
  });

  state.call.localStream = stream;
  state.call.micEnabled = true;
  state.call.cameraEnabled = callType === "video";
  el.localVideo.srcObject = stream;
  syncCallControlButtons();
}

function createPeerConnection() {
  const pc = new RTCPeerConnection(RTC_CONFIG);
  state.call.remoteStream = new MediaStream();
  el.remoteVideo.srcObject = state.call.remoteStream;
  el.remoteAudio.srcObject = state.call.remoteStream;

  pc.onicecandidate = async (event) => {
    if (!event.candidate || !state.call.peerUserId || !state.call.chatId || !state.call.callId) return;
    try {
      const candidatePayload = event.candidate.toJSON ? event.candidate.toJSON() : {
        candidate: event.candidate.candidate,
        sdpMid: event.candidate.sdpMid,
        sdpMLineIndex: event.candidate.sdpMLineIndex
      };
      await sendCallSignal("candidate", {
        toUserId: state.call.peerUserId,
        chatId: state.call.chatId,
        callId: state.call.callId,
        callType: state.call.callType,
        payload: candidatePayload
      });
    } catch {
      // ignore transient candidate send failures
    }
  };

  pc.ontrack = (event) => {
    event.streams[0]?.getTracks?.().forEach((track) => {
      const alreadyExists = state.call.remoteStream.getTracks().some((item) => item.id === track.id);
      if (!alreadyExists) state.call.remoteStream.addTrack(track);
    });
    if (!event.streams[0] && event.track) {
      const alreadyExists = state.call.remoteStream.getTracks().some((item) => item.id === event.track.id);
      if (!alreadyExists) state.call.remoteStream.addTrack(event.track);
    }
    state.call.connecting = false;
    if (!state.call.connectedAt) state.call.connectedAt = Date.now();
    setCallUi("active", "Защищённое соединение установлено.", state.call.callType);
  };

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "connected") {
      state.call.connecting = false;
      if (!state.call.connectedAt) state.call.connectedAt = Date.now();
      setCallUi("active", "Защищённое соединение установлено.", state.call.callType);
      return;
    }

    if (["failed", "disconnected", "closed"].includes(pc.connectionState) && state.call.active) {
      saveActiveCallLog({
        chatId: state.call.chatId,
        callId: state.call.callId,
        peerUserId: state.call.peerUserId,
        callType: state.call.callType,
        direction: state.call.direction,
        startedAt: state.call.startedAt,
        connectedAt: state.call.connectedAt,
        historySaved: false
      }, state.call.connectedAt ? "completed" : "failed").catch(() => {});
      resetCallState();
      setStatus(el.appStatusBar, "Звонок завершён.", "success");
    }
  };

  state.call.localStream?.getTracks?.().forEach((track) => {
    pc.addTrack(track, state.call.localStream);
  });

  return pc;
}

async function flushPendingCallCandidates() {
  if (!state.call.pc || !state.call.pendingCandidates.length) return;
  const queued = state.call.pendingCandidates.splice(0, state.call.pendingCandidates.length);
  for (const candidate of queued) {
    try {
      await state.call.pc.addIceCandidate(candidate);
    } catch {
      // ignore malformed or duplicate candidates
    }
  }
}

async function saveActiveCallLog(snapshot, status) {
  if (!snapshot?.chatId || !snapshot?.callId || !snapshot?.peerUserId || snapshot.historySaved) return;
  const endedAt = Date.now();
  const durationSec = snapshot.connectedAt
    ? Math.max(0, Math.floor((endedAt - snapshot.connectedAt) / 1000))
    : 0;

  await recordCallLog({
    chatId: snapshot.chatId,
    callId: snapshot.callId,
    peerUserId: snapshot.peerUserId,
    callType: snapshot.callType,
    direction: snapshot.direction,
    status,
    startedAt: snapshot.startedAt || endedAt,
    connectedAt: snapshot.connectedAt || 0,
    endedAt,
    durationSec
  }).catch(() => {});
}

async function cleanupCall({ sendHangup = false, reason = "" } = {}) {
  const snapshot = {
    active: state.call.active,
    chatId: state.call.chatId,
    peerUserId: state.call.peerUserId,
    callId: state.call.callId,
    callType: state.call.callType,
    direction: state.call.direction,
    startedAt: state.call.startedAt,
    connectedAt: state.call.connectedAt,
    historySaved: state.call.historySaved
  };

  resetCallState();

  let status = "completed";
  if (!snapshot.connectedAt) {
    status = snapshot.direction === "incoming" ? "missed" : "cancelled";
  }
  await saveActiveCallLog(snapshot, status);

  if (sendHangup && snapshot.active && snapshot.peerUserId && snapshot.chatId && snapshot.callId) {
    await sendCallSignal("hangup", {
      toUserId: snapshot.peerUserId,
      chatId: snapshot.chatId,
      callId: snapshot.callId,
      callType: snapshot.callType
    }).catch(() => {});
  }

  renderCallsPlaceholder();
  if (reason) setStatus(el.appStatusBar, reason, "success");
}

async function startOutgoingCall(callType) {
  const chat = findChatById(state.activeChatId);
  if (!chat) return;

  if (!canUseCalls()) {
    setStatus(el.appStatusBar, "Этот браузер не поддерживает WebRTC-звонки.", "error");
    return;
  }

  if (state.call.active || state.call.pendingOffer) {
    setStatus(el.appStatusBar, "Сначала завершите текущий звонок.", "error");
    return;
  }

  Object.assign(state.call, {
    active: true,
    pendingOffer: null,
    callId: createCallId(),
    chatId: Number(chat.id),
    peerUserId: Number(chat.peer.id),
    callType,
    direction: "outgoing",
    pendingCandidates: [],
    connecting: true,
    startedAt: Date.now(),
    connectedAt: 0,
    historySaved: false
  });

  setCallUi("outgoing", `Звоним: ${displayName(chat.peer)}`, callType);
  setStatus(el.appStatusBar, "Готовлю защищённый звонок...");

  try {
    await ensureLocalCallStream(callType);
    state.call.pc = createPeerConnection();
    const offer = await state.call.pc.createOffer();
    await state.call.pc.setLocalDescription(offer);
    await sendCallSignal("offer", {
      toUserId: state.call.peerUserId,
      chatId: state.call.chatId,
      callId: state.call.callId,
      callType,
      payload: state.call.pc.localDescription
    });
    setCallUi("outgoing", `Ожидаем ответ от ${displayName(chat.peer)}`, callType);
  } catch (error) {
    await cleanupCall();
    setStatus(el.appStatusBar, "Не удалось начать звонок. Проверьте доступ к микрофону и камере.", "error");
  }
}

async function acceptIncomingCall() {
  const incoming = state.call.pendingOffer;
  if (!incoming) return;

  const chat = findChatById(incoming.chatId);
  Object.assign(state.call, {
    active: true,
    pendingOffer: null,
    callId: incoming.callId,
    chatId: Number(incoming.chatId),
    peerUserId: Number(incoming.fromUserId),
    callType: incoming.callType,
    direction: "incoming",
    pendingCandidates: state.call.pendingCandidates || [],
    connecting: true,
    startedAt: incoming.receivedAt || Date.now(),
    connectedAt: 0,
    historySaved: false
  });

  setCallUi("active", `Подключаем ${displayName(chat?.peer || getUserLikeById(incoming.fromUserId))}...`, incoming.callType);

  try {
    await ensureLocalCallStream(incoming.callType);
    state.call.pc = createPeerConnection();
    await state.call.pc.setRemoteDescription(new RTCSessionDescription(incoming.payload));
    await flushPendingCallCandidates();
    const answer = await state.call.pc.createAnswer();
    await state.call.pc.setLocalDescription(answer);
    await sendCallSignal("answer", {
      toUserId: state.call.peerUserId,
      chatId: state.call.chatId,
      callId: state.call.callId,
      callType: state.call.callType,
      payload: state.call.pc.localDescription
    });
    if (chat) {
      state.activeChatId = Number(chat.id);
      renderChatList();
      renderMessages(chat.id);
    }
  } catch {
    await cleanupCall({ sendHangup: true });
    setStatus(el.appStatusBar, "Не удалось принять звонок.", "error");
  }
}

async function declineIncomingCall() {
  const incoming = state.call.pendingOffer;
  if (!incoming) return;
  await recordCallLog({
    chatId: Number(incoming.chatId),
    callId: incoming.callId,
    peerUserId: Number(incoming.fromUserId),
    callType: incoming.callType,
    direction: "incoming",
    status: "declined",
    startedAt: incoming.receivedAt || Date.now(),
    connectedAt: 0,
    endedAt: Date.now(),
    durationSec: 0
  }).catch(() => {});
  await sendCallSignal("decline", {
    toUserId: Number(incoming.fromUserId),
    chatId: Number(incoming.chatId),
    callId: incoming.callId,
    callType: incoming.callType
  }).catch(() => {});
  resetCallState();
  setStatus(el.appStatusBar, "Вызов отклонён.", "success");
}

async function handleCallSignal(signal) {
  if (!signal?.event) return;

  if (signal.event === "offer") {
    if (state.call.active || state.call.pendingOffer) {
      await sendCallSignal("decline", {
        toUserId: Number(signal.fromUserId),
        chatId: Number(signal.chatId),
        callId: signal.callId,
        callType: signal.callType
      }).catch(() => {});
      return;
    }

    try {
      const offer = await decryptEnvelopePayload(signal.payload);
      state.call.pendingOffer = { ...signal, payload: offer, receivedAt: Date.now() };
      state.call.pendingCandidates = [];
      const peer = findChatById(signal.chatId)?.peer || getUserLikeById(signal.fromUserId);
      setCallUi("incoming", `${displayName(peer)} звонит`, signal.callType);
      setStatus(el.appStatusBar, "Входящий защищённый звонок.", "success");
    } catch {
      setStatus(el.appStatusBar, "Не удалось обработать входящий звонок.", "error");
    }
    return;
  }

  if (signal.event === "candidate") {
    try {
      const candidate = await decryptEnvelopePayload(signal.payload);
      if (!state.call.active || signal.callId !== state.call.callId) {
        state.call.pendingCandidates.push(candidate);
        return;
      }
      if (state.call.pc?.remoteDescription) {
        await state.call.pc.addIceCandidate(candidate);
      } else {
        state.call.pendingCandidates.push(candidate);
      }
    } catch {
      // ignore invalid candidate payloads
    }
    return;
  }

  if (signal.event === "answer" && state.call.active && signal.callId === state.call.callId) {
    try {
      const answer = await decryptEnvelopePayload(signal.payload);
      await state.call.pc?.setRemoteDescription(new RTCSessionDescription(answer));
      await flushPendingCallCandidates();
      state.call.connecting = false;
      setCallUi("active", "Собеседник подключился.", state.call.callType);
    } catch {
      await cleanupCall();
      setStatus(el.appStatusBar, "Не удалось завершить подключение звонка.", "error");
    }
    return;
  }

  if (signal.event === "decline") {
    const isCurrentCall = state.call.active && signal.callId === state.call.callId;
    const isPending = state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId;
    if (!isCurrentCall && !isPending) return;
    const pending = state.call.pendingOffer;
    if (pending && !state.call.active) {
      await recordCallLog({
        chatId: Number(pending.chatId),
        callId: pending.callId,
        peerUserId: Number(pending.fromUserId),
        callType: pending.callType,
        direction: "incoming",
        status: "missed",
        startedAt: pending.receivedAt || Date.now(),
        connectedAt: 0,
        endedAt: Date.now(),
        durationSec: 0
      }).catch(() => {});
    } else if (state.call.active) {
      await saveActiveCallLog({
        chatId: state.call.chatId,
        callId: state.call.callId,
        peerUserId: state.call.peerUserId,
        callType: state.call.callType,
        direction: state.call.direction,
        startedAt: state.call.startedAt,
        connectedAt: state.call.connectedAt,
        historySaved: false
      }, "declined");
    }
    resetCallState();
    setStatus(el.appStatusBar, "Собеседник отклонил звонок.", "error");
    return;
  }

  if (signal.event === "hangup") {
    const isCurrentCall = state.call.active && signal.callId === state.call.callId;
    const isPending = state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId;
    if (!isCurrentCall && !isPending) return;
    const pending = state.call.pendingOffer;
    if (pending && !state.call.active) {
      await recordCallLog({
        chatId: Number(pending.chatId),
        callId: pending.callId,
        peerUserId: Number(pending.fromUserId),
        callType: pending.callType,
        direction: "incoming",
        status: "missed",
        startedAt: pending.receivedAt || Date.now(),
        connectedAt: 0,
        endedAt: Date.now(),
        durationSec: 0
      }).catch(() => {});
    } else if (state.call.active) {
      await saveActiveCallLog({
        chatId: state.call.chatId,
        callId: state.call.callId,
        peerUserId: state.call.peerUserId,
        callType: state.call.callType,
        direction: state.call.direction,
        startedAt: state.call.startedAt,
        connectedAt: state.call.connectedAt,
        historySaved: false
      }, state.call.connectedAt ? "completed" : "missed");
    }
    resetCallState();
    setStatus(el.appStatusBar, "Собеседник завершил звонок.", "success");
  }
}

function toggleMic() {
  const track = state.call.localStream?.getAudioTracks?.()[0];
  if (!track) return;
  state.call.micEnabled = !state.call.micEnabled;
  track.enabled = state.call.micEnabled;
  syncCallControlButtons();
}

function toggleCamera() {
  const track = state.call.localStream?.getVideoTracks?.()[0];
  if (!track) return;
  state.call.cameraEnabled = !state.call.cameraEnabled;
  track.enabled = state.call.cameraEnabled;
  syncCallControlButtons();
}

async function toggleScreenShare() {
  if (state.call.callType !== "video" || !state.call.pc) return;

  if (state.call.screenStream) {
    const cameraTrack = state.call.localStream?.getVideoTracks?.()[0] || null;
    const sender = state.call.pc.getSenders().find((item) => item.track?.kind === "video");
    if (sender && cameraTrack) await sender.replaceTrack(cameraTrack).catch(() => {});
    try {
      state.call.screenStream.getTracks().forEach((track) => track.stop());
    } catch {
      // noop
    }
    state.call.screenStream = null;
    el.localVideo.srcObject = state.call.localStream;
    syncCallControlButtons();
    return;
  }

  if (!navigator.mediaDevices?.getDisplayMedia) return;

  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const screenTrack = stream.getVideoTracks()[0];
    const sender = state.call.pc.getSenders().find((item) => item.track?.kind === "video");
    if (sender && screenTrack) await sender.replaceTrack(screenTrack);
    state.call.screenStream = stream;
    el.localVideo.srcObject = stream;
    screenTrack.addEventListener("ended", () => {
      if (state.call.screenStream === stream) toggleScreenShare().catch(() => {});
    }, { once: true });
    syncCallControlButtons();
  } catch {
    setStatus(el.appStatusBar, "Не удалось включить демонстрацию экрана.", "error");
  }
}

async function toggleCallFullscreen() {
  if (!document.fullscreenElement) {
    await el.callStage.requestFullscreen?.().catch(() => {});
    return;
  }
  await document.exitFullscreen?.().catch(() => {});
}

function findChatById(chatId) {
  return state.chats.find((chat) => Number(chat.id) === Number(chatId)) || null;
}

function upsertChat(chat) {
  if (!chat) return;
  const normalized = {
    ...chat,
    lastMessageAt: Number(chat.lastMessageAt || chat.createdAt || Date.now())
  };
  const index = state.chats.findIndex((item) => Number(item.id) === Number(normalized.id));
  if (index >= 0) state.chats[index] = { ...state.chats[index], ...normalized };
  else state.chats.unshift(normalized);
  state.chats.sort((a, b) => Number(b.lastMessageAt || 0) - Number(a.lastMessageAt || 0));
}

function formatTime(timestamp) {
  return new Date(Number(timestamp || Date.now())).toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatDateTime(timestamp) {
  return new Date(Number(timestamp || Date.now())).toLocaleString("ru-RU");
}

function formatDuration(durationSec) {
  const total = Math.max(0, Number(durationSec || 0));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getCallStatusLabel(row) {
  const type = row.callType === "video" ? "Видеозвонок" : "Звонок";
  const statusMap = {
    completed: row.durationSec > 0 ? `Завершён • ${formatDuration(row.durationSec)}` : "Завершён",
    declined: row.direction === "incoming" ? "Отклонён" : "Отклонён собеседником",
    missed: "Пропущен",
    cancelled: "Отменён",
    failed: "Не удался"
  };
  return `${type} • ${statusMap[row.status] || "Завершён"}`;
}

function describeError(error) {
  const code = String(error?.message || "");
  if (code === "REQUEST_TIMEOUT") {
    return "\u0421\u0435\u0440\u0432\u0435\u0440 \u043d\u0435 \u043e\u0442\u0432\u0435\u0442\u0438\u043b \u0432\u043e\u0432\u0440\u0435\u043c\u044f. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435 \u0438 \u043f\u043e\u043f\u0440\u043e\u0431\u0443\u0439\u0442\u0435 \u0441\u043d\u043e\u0432\u0430.";
  }
  if (code === "AUTH_FLOW_TIMEOUT") {
    return "\u0412\u0445\u043e\u0434 \u0437\u0430\u043d\u044f\u043b \u0441\u043b\u0438\u0448\u043a\u043e\u043c \u043c\u043d\u043e\u0433\u043e \u0432\u0440\u0435\u043c\u0435\u043d\u0438. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u0441\u0435\u0440\u0432\u0435\u0440 \u0438 \u043f\u043e\u043f\u0440\u043e\u0431\u0443\u0439\u0442\u0435 \u0441\u043d\u043e\u0432\u0430.";
  }
  if (code === "BOOTSTRAP_TIMEOUT") {
    return "\u0421\u0435\u0441\u0441\u0438\u044f \u043e\u0442\u043a\u0440\u044b\u043b\u0430\u0441\u044c, \u043d\u043e \u0447\u0430\u0442\u044b \u043d\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u043b\u0438\u0441\u044c \u0432\u043e\u0432\u0440\u0435\u043c\u044f. \u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u0435 \u0432\u0445\u043e\u0434.";
  }
  if (code === "SESSION_RESTORE_TIMEOUT") {
    return "\u0417\u0430\u0449\u0438\u0449\u0451\u043d\u043d\u0430\u044f \u0441\u0435\u0441\u0441\u0438\u044f \u043d\u0435 \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u043b\u0430\u0441\u044c \u0432\u043e\u0432\u0440\u0435\u043c\u044f. \u0412\u043e\u0439\u0434\u0438\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437.";
  }
  const map = {
    LOGIN_INVALID: "Логин: только латиница, цифры и подчёркивания, от 3 до 24 символов.",
    PASSWORD_SHORT: "Пароль должен быть не короче 6 символов.",
    LOGIN_TAKEN: "Такой логин уже занят.",
    BAD_CREDENTIALS: "Неверный логин или пароль.",
    HTTP_401: "Неверный логин или пароль.",
    HTTP_403: "Нет доступа. Войдите в аккаунт ещё раз.",
    "Failed to fetch": "Не удалось связаться с сервером. Проверьте, что ScpGram запущен.",
    Failed: "Не удалось связаться с сервером. Проверьте, что ScpGram запущен.",
    FIREBASE_NOT_CONFIGURED: "Firebase ещё не настроен на сервере. Использую локальную проверку, если она доступна.",
    FIREBASE_CREDENTIALS_INVALID: "GOOGLE_APPLICATION_CREDENTIALS не найден или содержит неверный JSON.",
    FIREBASE_TOKEN_INVALID: "Firebase-токен не прошёл проверку.",
    FIREBASE_PHONE_MISSING: "Firebase не вернул подтверждённый номер телефона.",
    FIREBASE_EMAIL_MISSING: "Firebase не вернул почту.",
    FIREBASE_EMAIL_NOT_VERIFIED: "Почта в Firebase ещё не подтверждена.",
    FIREBASE_PHONE_SESSION_MISSING: "Сначала запросите SMS-код Firebase.",
    PRIVATE_KEY_MISSING: "Не найден приватный контейнер ключа.",
    OperationError: "Не удалось открыть приватный ключ. Проверьте пароль.",
    NEWS_EMPTY: "Новость не может быть пустой."
  };
  return map[code] || "Произошла ошибка. Попробуйте ещё раз.";
}

function showAuth() {
  hideServerSetup();
  el.authScreen.classList.remove("hidden");
  el.layout.classList.add("hidden");
  document.body.classList.remove("mobile-chat-open");
  clearBodyModes();
}

function showApp() {
  el.authScreen.classList.add("hidden");
  el.layout.classList.remove("hidden");
}

function updateHeader(chat = null) {
  if (!chat) {
    el.chatAvatar.textContent = "S";
    el.chatName.textContent = "Выберите чат";
    el.chatStatus.textContent = "Дизайн из v1, шифрование и realtime из v2.";
    el.textInput.disabled = true;
    el.sendBtn.disabled = true;
    el.callAudioBtn.classList.add("hidden");
    el.callVideoBtn.classList.add("hidden");
    return;
  }

  const online = state.onlineUserIds.has(Number(chat.peer.id));
  el.chatAvatar.textContent = shortName(displayName(chat.peer));
  el.chatName.textContent = displayName(chat.peer);
  el.chatStatus.textContent = online
    ? "В сети. Сообщения шифруются на вашем устройстве."
    : "Не в сети. Сообщение останется зашифрованным до получения.";
  el.textInput.disabled = false;
  el.sendBtn.disabled = false;
  el.callAudioBtn.classList.remove("hidden");
  el.callVideoBtn.classList.remove("hidden");
}

function renderEmptyMessageState(text) {
  el.messages.innerHTML = "";
  const box = document.createElement("div");
  box.className = "empty-chat";
  box.textContent = text;
  el.messages.appendChild(box);
}

function renderMessages(chatId) {
  clearBodyModes();
  const chat = findChatById(chatId);
  const messages = state.messagesByChatId.get(Number(chatId)) || [];

  if (!chat) {
    updateHeader(null);
    renderEmptyMessageState("Откройте диалог слева. Этот слой уже работает на новом E2EE-ядре v2.");
    return;
  }

  updateHeader(chat);
  el.messages.innerHTML = "";

  if (!messages.length) {
    renderEmptyMessageState("Диалог создан. Отправьте первое сообщение, оно будет зашифровано до отправки.");
    return;
  }

  messages.forEach((message) => {
    if (message.kind === "system") {
      const node = document.createElement("div");
      node.className = "message system";

      const content = document.createElement("div");
      content.className = "system-content";
      content.textContent = message.text;

      node.appendChild(content);
      el.messages.appendChild(node);
      return;
    }

    const node = document.createElement("div");
    const mine = Number(message.senderId) === Number(state.me.id);
    node.className = `message ${mine ? "out" : "in"}`;

    if (!mine) {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(chat.peer);
      node.appendChild(sender);
    }

    const content = document.createElement("div");
    content.className = "content";
    content.textContent = message.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = formatTime(message.createdAt);

    node.append(content, meta);
    el.messages.appendChild(node);
  });

  el.messages.scrollTop = el.messages.scrollHeight;
}



const SIDEBAR_ACCOUNTS_KEY = "scpgram.savedAccounts.v4";
const SIDEBAR_LEGACY_ACCOUNTS_KEY = "scpgram.savedAccounts.v3";
try {
  const legacy = localStorage.getItem(SIDEBAR_LEGACY_ACCOUNTS_KEY);
  if (legacy) localStorage.removeItem(SIDEBAR_LEGACY_ACCOUNTS_KEY);
} catch {}


const SIDEBAR_ACCOUNT_SESSIONS_KEY = "scpgram.savedAccountSessions.v1";
const SIDEBAR_ACCOUNTS_MAX = 3;
const SIDEBAR_ACCOUNT_IMAGE_MAX = 64 * 1024;

function isStorableAccountImage(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  // Keep small remote/local URLs. Never put large base64/blob data in localStorage.
  if (/^(https?:|data:image\/(?:png|jpe?g|webp);base64,)/i.test(text)) {
    return text.length <= SIDEBAR_ACCOUNT_IMAGE_MAX ? text : "";
  }
  if (/^(blob:|data:)/i.test(text)) return "";
  return text.length <= 2048 ? text : "";
}

function getSavedSidebarAccounts() {
  try {
    const data = JSON.parse(localStorage.getItem(SIDEBAR_ACCOUNTS_KEY) || "[]");
    if (!Array.isArray(data)) return [];
    return data
      .filter((item) => item && typeof item === "object")
      .slice(0, SIDEBAR_ACCOUNTS_MAX);
  } catch {
    return [];
  }
}

function saveSidebarAccounts(accounts) {
  const clean = accounts
    .filter((item) => item && item.login)
    .slice(0, SIDEBAR_ACCOUNTS_MAX)
    .map((item) => ({
      login: String(item.login || ""),
      nickname: String(item.nickname || item.login || "ScpGram"),
      tag: String(item.tag || ""),
      avatarDataUrl: isStorableAccountImage(item.avatarDataUrl),
      wallpaperUrl: isStorableAccountImage(item.wallpaperUrl)
    }));

  try {
    localStorage.setItem(SIDEBAR_ACCOUNTS_KEY, JSON.stringify(clean));
  } catch (error) {
    // Quota can still be exceeded by old/orphaned data. Remove media entirely
    // and keep only lightweight account identity metadata.
    try {
      const minimal = clean.map(({ login, nickname, tag }) => ({ login, nickname, tag }));
      localStorage.setItem(SIDEBAR_ACCOUNTS_KEY, JSON.stringify(minimal));
    } catch {
      // Last resort: keep the current app working even when storage is full.
    }
  }
}

function getSidebarAccountSessions() {
  try {
    const data = JSON.parse(sessionStorage.getItem(SIDEBAR_ACCOUNT_SESSIONS_KEY) || "{}");
    return data && typeof data === "object" ? data : {};
  } catch { return {}; }
}

function saveSidebarAccountSessions(sessions) {
  try { sessionStorage.setItem(SIDEBAR_ACCOUNT_SESSIONS_KEY, JSON.stringify(sessions)); } catch {}
}

function getSidebarAccountSession(login) {
  const key = String(login || "").trim().toLowerCase();
  return key ? (getSidebarAccountSessions()[key] || null) : null;
}

function saveSidebarAccountSession(login, token, password) {
  const key = String(login || "").trim().toLowerCase();
  if (!key || !token) return;
  const sessions = getSidebarAccountSessions();
  sessions[key] = { token: String(token), password: String(password || "") };
  saveSidebarAccountSessions(sessions);
}

function removeSidebarAccountSession(login) {
  const key = String(login || "").trim().toLowerCase();
  if (!key) return;
  const sessions = getSidebarAccountSessions();
  delete sessions[key];
  saveSidebarAccountSessions(sessions);
}

function rememberCurrentSidebarAccount() {
  if (!state.me) return;

  const login = String(state.me.login || "").trim().toLowerCase();
  if (!login) return;

  const avatarDataUrl = isStorableAccountImage(
    state.me.avatarDataUrl || state.me.avatar_data_url ||
    state.me.avatarUrl || state.me.avatar_url || ""
  );

  const wallpaperUrl = isStorableAccountImage(
    state.me.wallpaperUrl || state.me.wallpaper_url ||
    state.me.bannerUrl || state.me.banner_url || ""
  );

  const account = {
    login,
    nickname: String(state.me.nickname || state.me.login || "ScpGram"),
    tag: String(state.me.tag || state.me.username || ""),
    avatarDataUrl,
    wallpaperUrl
  };

  saveSidebarAccounts([
    account,
    ...getSavedSidebarAccounts().filter((item) => String(item.login || "").toLowerCase() !== login)
  ]);

  saveSidebarAccountSession(login, state.token, getSessionPassword());
}

function renderSidebarAccountsMenu() {
  const list = el.sidebarAccountsList;
  if (!list) return;

  list.replaceChildren();

  getSavedSidebarAccounts().forEach((account) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sidebar-saved-account";
    button.role = "menuitem";
    button.innerHTML = `
      <span class="sidebar-saved-account-avatar">
        <img alt="" aria-hidden="true">
        <span class="sidebar-saved-account-fallback"></span>
      </span>
      <span class="sidebar-saved-account-copy">
        <strong></strong>
        <small></small>
      </span>`;

    button.querySelector("strong").textContent = account.nickname || account.login;
    button.querySelector("small").textContent = account.tag
      ? `@${String(account.tag).replace(/^@/, "")}`
      : account.login;

    const avatarUrl = String(account.avatarDataUrl || "").trim();
    const img = button.querySelector("img");
    const fallback = button.querySelector(".sidebar-saved-account-fallback");
    if (avatarUrl) {
      img.src = avatarUrl;
      img.classList.add("visible");
      img.addEventListener("error", async () => {
        try {
          const resolved = await resolveSidebarImageSource(
            `saved-${account.login}`,
            avatarUrl
          );
          if (resolved) {
            img.src = resolved;
            img.classList.add("visible");
            fallback.textContent = "";
          }
        } catch {}
      }, { once: true });
    } else {
      fallback.textContent = shortName(account.nickname || account.login);
    }

    button.addEventListener("click", () => {
      switchToSavedSidebarAccount(account).catch((error) => {
        setStatus(el.appStatusBar, describeError(error), "error");
      });
    });

    list.appendChild(button);
  });

  if (!list.children.length) {
    const empty = document.createElement("div");
    empty.className = "sidebar-saved-account-empty";
    empty.textContent = "Сохранённых аккаунтов пока нет";
    list.appendChild(empty);
  }
}

async function switchToSavedSidebarAccount(account) {
  const login = String(account?.login || "").trim().toLowerCase();
  if (!login) return;

  toggleSidebarAccountMenu(false);

  const session = getSidebarAccountSession(login);
  if (session?.token) {
    saveToken(session.token);
    saveSessionPassword(session.password || "");
    resetAppState();
    showApp();

    try {
      await bootstrapApp();
      return;
    } catch {
      // Session expired / password changed / private key can no longer be unlocked.
      removeSidebarAccountSession(login);
      saveToken("");
      clearSessionPassword();
      resetAppState();
    }
  }

  showAuth();
  state.mode = "login";
  setAuthMode("login");
  el.loginInput.value = login;
  el.passwordInput.value = "";
  el.loginInput.focus();
  setStatus(el.authStatus, "Сессия аккаунта истекла. Введите пароль.");
}

function openAddAccount() {
  rememberCurrentSidebarAccount();
  toggleSidebarAccountMenu(false);
  saveToken("");
  clearSessionPassword();
  resetAppState();
  showAuth();
  state.mode = "login";
  setAuthMode("login");
  el.loginInput.value = "";
  el.passwordInput.value = "";
  el.loginInput.focus();
}



function sidebarDataUrlToBlobUrl(dataUrl) {
  const raw = String(dataUrl || "").trim();
  if (!/^data:[^;,]+(?:;[^,]*)?,/i.test(raw)) return "";
  try {
    const match = raw.match(/^data:([^;,]+)((?:;[^,]+)*),(.*)$/is);
    if (!match) return "";
    const mime = match[1] || "application/octet-stream";
    const meta = match[2] || "";
    const body = match[3] || "";
    let blob;

    if (meta.toLowerCase().includes(";base64")) {
      const binary = atob(body.replace(/\s+/g, ""));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      blob = new Blob([bytes], { type: mime });
    } else {
      blob = new Blob([decodeURIComponent(body)], { type: mime });
    }

    return URL.createObjectURL(blob);
  } catch {
    return "";
  }
}

function resolveSidebarDisplaySource(raw, kind = "image") {
  const value = String(raw || "").trim();
  if (!value) return "";

  if (/^data:/i.test(value)) {
    return sidebarDataUrlToBlobUrl(value) || value;
  }

  if (/^blob:/i.test(value)) return value;

  return value;
}

const sidebarMediaObjectUrls = {
  avatar: "",
  banner: ""
};

function isSidebarVideoSource(value = "") {
  const raw = String(value || "").trim().toLowerCase();
  if (/^data:video\//i.test(raw)) return true;
  try {
    const url = new URL(raw, location.origin);
    return /\.(mp4|webm|ogg|ogv|mov|m4v)(?:$|[?#])/i.test(url.pathname);
  } catch {
    return /\.(mp4|webm|ogg|ogv|mov|m4v)(?:$|[?#])/i.test(raw);
  }
}

function clearSidebarVideo(video) {
  if (!video) return;
  try { video.pause(); } catch {}
  video.removeAttribute("src");
  try { video.load(); } catch {}
  video.classList.remove("visible");
}

function applySidebarAvatarSource(source = "") {
  const container = el.sidebarAccountAvatar;
  if (!container) return;

  const image = container.querySelector(".sidebar-account-avatar-image");
  const video = container.querySelector(".sidebar-account-avatar-video");
  const fallback = container.querySelector(".sidebar-account-avatar-fallback");

  if (image) {
    image.classList.remove("visible");
    image.removeAttribute("src");
  }
  clearSidebarVideo(video);

  const raw = String(source || "").trim();
  if (!raw) {
    if (fallback) fallback.textContent = shortName(displayName(state.me));
    return;
  }

  const displaySource = resolveSidebarDisplaySource(
    raw,
    isSidebarVideoSource(raw) ? "video" : "image"
  );

  if (isSidebarVideoSource(raw) && video) {
    video.src = displaySource;
    video.muted = true;
    video.defaultMuted = true;
    video.autoplay = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.classList.add("visible");
    video.style.setProperty("display", "block", "important");
    video.style.setProperty("visibility", "visible", "important");
    video.style.setProperty("opacity", "1", "important");
    video.style.setProperty("z-index", "50", "important");
    if (fallback) fallback.textContent = "";
    video.play().catch(() => {});
    return;
  }

  if (image) {
    image.src = displaySource;
    image.classList.add("visible");
    image.style.setProperty("display", "block", "important");
    image.style.setProperty("visibility", "visible", "important");
    image.style.setProperty("opacity", "1", "important");
    image.style.setProperty("z-index", "50", "important");
  }

  if (fallback) fallback.textContent = "";
}

function applySidebarBannerSource(source = "") {
  const container = el.sidebarAccountBanner;
  if (!container) return;

  const image = container.querySelector(".sidebar-account-banner-image");
  const video = container.querySelector(".sidebar-account-banner-video");

  if (image) {
    image.classList.remove("visible");
    image.removeAttribute("src");
  }
  clearSidebarVideo(video);

  const raw = String(source || "").trim();
  if (!raw) {
    container.classList.remove("has-image");
    return;
  }

  const displaySource = resolveSidebarDisplaySource(
    raw,
    isSidebarVideoSource(raw) ? "video" : "image"
  );

  if (isSidebarVideoSource(raw) && video) {
    video.src = displaySource;
    video.muted = true;
    video.defaultMuted = true;
    video.autoplay = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.classList.add("visible");
    video.style.setProperty("display", "block", "important");
    video.style.setProperty("visibility", "visible", "important");
    video.style.setProperty("opacity", "1", "important");
    video.style.setProperty("z-index", "3", "important");
    video.play().catch(() => {});
    container.classList.add("has-image");
    return;
  }

  if (image) {
    image.src = displaySource;
    image.classList.add("visible");
    image.style.setProperty("display", "block", "important");
    image.style.setProperty("visibility", "visible", "important");
    image.style.setProperty("opacity", "1", "important");
    image.style.setProperty("z-index", "3", "important");
    container.classList.add("has-image");
  }
}

let sidebarProfileMediaRefreshPromise = null;
let sidebarProfileMediaRefreshedAt = 0;

async function refreshSidebarAccountMedia() {
  if (!state.me) return;

  // state.me can be an old bootstrap snapshot. The profile page refreshes
  // /api/users/me/profile, so do the same before rendering sidebar media.
  if (
    !sidebarProfileMediaRefreshPromise &&
    Date.now() - sidebarProfileMediaRefreshedAt > 5000 &&
    state.token
  ) {
    sidebarProfileMediaRefreshPromise = api("/api/users/me/profile")
      .then((freshProfile) => {
        sidebarProfileMediaRefreshedAt = Date.now();

        if (freshProfile && Number(freshProfile.id || 0) === Number(state.me?.id || 0)) {
          state.me = { ...state.me, ...freshProfile };

          const index = state.users.findIndex(
            (user) => Number(user.id) === Number(freshProfile.id)
          );

          if (index >= 0) {
            state.users[index] = {
              ...state.users[index],
              ...freshProfile
            };
          }
        }

        return state.me;
      })
      .catch(() => state.me)
      .finally(() => {
        sidebarProfileMediaRefreshPromise = null;
      });
  }

  const profile = sidebarProfileMediaRefreshPromise
    ? await sidebarProfileMediaRefreshPromise
    : state.me;

  const avatarSource =
    profile?.avatarDataUrl ||
    profile?.avatar_data_url ||
    profile?.avatarUrl ||
    profile?.avatar_url ||
    "";

  const bannerSource =
    profile?.wallpaperUrl ||
    profile?.wallpaper_url ||
    profile?.bannerUrl ||
    profile?.banner_url ||
    "";

  applySidebarAvatarSource(avatarSource);
  applySidebarBannerSource(bannerSource);
}

function updateSidebarAccountIdentity() {
  if (!state.me) return;

  const nickname = displayName(state.me).trim() || "ScpGram";
  const rawUsername = String(state.me.tag || state.me.username || state.me.login || "").trim();
  const username = rawUsername
    ? (rawUsername.startsWith("@") ? rawUsername : `@${rawUsername}`)
    : "@username";

  if (el.sidebarAccountName) el.sidebarAccountName.textContent = nickname;
  if (el.sidebarAccountUsername) el.sidebarAccountUsername.textContent = username;

  rememberCurrentSidebarAccount();
  renderSidebarAccountsMenu();
  refreshSidebarAccountMedia().catch(() => {});
}

function renderProfileHome() {
  if (!state.me) return;
  el.profileHomeAvatar.textContent = shortName(displayName(state.me));
  el.profileHomeName.textContent = displayName(state.me);
  const tag = state.me.tag ? `@${state.me.tag}` : "Приватный ключ хранится на сервере только в зашифрованном контейнере.";
  el.profileHomeTag.textContent = tag;
  el.profileHomeBackBtn?.classList.toggle("hidden", window.innerWidth > 768);
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function renderNews() {
  el.newsContent.innerHTML = "";
  if (!state.newsPosts.length) {
    const empty = document.createElement("div");
    empty.className = "empty-chat";
    empty.textContent = "Пока нет новостей. Можно создать первый пост прямо из v2.";
    el.newsContent.appendChild(empty);
    return;
  }

  state.newsPosts.forEach((post) => {
    const card = document.createElement("article");
    card.className = "news-card";
    card.innerHTML = `
      <div class="news-card-head">
        <div class="news-card-title">${escapeHtml(post.authorLogin || "ScpGram")}</div>
        <div class="news-card-meta">${escapeHtml(formatDateTime(post.updatedAt || post.createdAt))}</div>
      </div>
      <div class="news-card-body"></div>
    `;
    card.querySelector(".news-card-body").textContent = post.content;

    const actions = document.createElement("div");
    actions.className = "news-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "btn-secondary";
    editBtn.type = "button";
    editBtn.textContent = "Изменить";
    editBtn.addEventListener("click", () => {
      state.editingNewsId = Number(post.id);
      el.newsEditor.value = post.content;
      el.newsEditor.classList.remove("hidden");
      el.newsEditorActions.classList.remove("hidden");
      el.newsEditor.focus();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-secondary";
    deleteBtn.type = "button";
    deleteBtn.textContent = "Удалить";
    deleteBtn.addEventListener("click", async () => {
      try {
        await api(`/api/news/${post.id}`, { method: "DELETE" });
        await loadNews();
        setStatus(el.appStatusBar, "Новость удалена.", "success");
      } catch (error) {
        setStatus(el.appStatusBar, describeError(error), "error");
      }
    });

    actions.append(editBtn, deleteBtn);
    card.appendChild(actions);
    el.newsContent.appendChild(card);
  });
}

function renderCallsPlaceholder() {
  el.callsContent.textContent =
    "Следующий этап переноса из v1: звонки и WebRTC-сигналинг поверх нового шифрованного ядра.\n\nСейчас в v2 уже готовы авторизация, realtime, профиль, новости и E2EE для личных сообщений.";
}

function setActiveTab(tab) {
  state.activeTab = tab;
  el.tabChatsBtn.classList.toggle("active", tab === "chats");
  el.tabCallsBtn.classList.toggle("active", tab === "calls");
  el.tabNewsBtn.classList.toggle("active", tab === "news");

  if (tab === "calls") {
    clearBodyModes();
    document.body.classList.add("calls-home-mode");
    renderCallsPlaceholder();
    return;
  }

  if (tab === "news") {
    clearBodyModes();
    document.body.classList.add("news-home-mode");
    renderNews();
    return;
  }

  clearBodyModes();
  if (state.activeChatId) renderMessages(state.activeChatId);
  else renderMessages(null);
}


function getArchivedChatIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.archivedChats) || "[]");
    return new Set((Array.isArray(raw) ? raw : []).map(Number).filter(Boolean));
  } catch {
    return new Set();
  }
}

function saveArchivedChatIds(ids) {
  localStorage.setItem(STORAGE_KEYS.archivedChats, JSON.stringify([...ids]));
}

function isChatArchived(chat) {
  return Boolean(
    chat?.archived === true ||
    chat?.isArchived === true ||
    chat?.archivedAt ||
    getArchivedChatIds().has(Number(chat?.id))
  );
}

function setChatArchived(chatId, archived) {
  const ids = getArchivedChatIds();
  const id = Number(chatId);
  if (!id) return;

  if (archived) ids.add(id);
  else ids.delete(id);

  saveArchivedChatIds(ids);
}

async function archiveCurrentChat(archived = true) {
  const chatId = Number(state.managingChatId || state.activeChatId || 0);
  if (!chatId) return;

  setChatArchived(chatId, archived);
  if (el.chatManageModal) closeModal(el.chatManageModal);
  renderChatList();

  if (state.activeChatId === chatId && archived) {
    state.activeChatId = null;
    renderMessages(null);
    updateHeader(null);
  }

  setStatus(
    el.appStatusBar,
    archived ? "Чат перемещён в архив." : "Чат возвращён из архива.",
    "success"
  );
}

function renderChatList() {
  const query = String(el.userSearchInput.value || "").trim().toLowerCase();
  const archiveMode = document.body.classList.contains("sidebar-archive-mode");

  el.chatListContent.innerHTML = "";
  if (el.chatListTitle) el.chatListTitle.textContent = archiveMode ? "Архив" : "Чаты";

  const existingPeerIds = new Set(
    state.chats
      .filter((chat) => chat.type === "private" && chat.peer?.id)
      .map((chat) => Number(chat.peer.id))
  );

  const filteredChats = state.chats.filter((chat) => {
    const archived = isChatArchived(chat);

    if (archiveMode && !archived) return false;
    if (!archiveMode && archived) return false;

    const preview =
      (state.messagesByChatId.get(Number(chat.id)) || []).at(-1)?.text ||
      chat.lastPreviewText ||
      "";

    return (
      !query ||
      getChatTitle(chat).toLowerCase().includes(query) ||
      preview.toLowerCase().includes(query)
    );
  });

  const filteredUsers = archiveMode
    ? []
    : state.users.filter((user) =>
        !existingPeerIds.has(Number(user.id)) &&
        (!query || displayName(user).toLowerCase().includes(query))
      );

  const addItem = ({ title, subtitle, active = false, online = false, onClick, chatId = null }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `chatItem ${active ? "active" : ""}`;
    button.innerHTML = `
      <div class="avatar">${shortName(title)}</div>
      <div class="info">
        <div class="name">${title}</div>
        <div class="last-message">${subtitle}</div>
      </div>
      <div class="chat-presence-dot ${online ? "online" : ""}"></div>
    `;

    button.addEventListener("click", onClick);

    if (chatId) {
      button.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        const archived = isChatArchived(findChatById(chatId));
        setChatArchived(chatId, !archived);

        if (Number(state.activeChatId) === Number(chatId) && !archived) {
          state.activeChatId = null;
          renderMessages(null);
          updateHeader(null);
        }

        renderChatList();
        setStatus(
          el.appStatusBar,
          archived ? "Чат возвращён из архива." : "Чат перемещён в архив.",
          "success"
        );
      });
    }

    el.chatListContent.appendChild(button);
  };

  filteredChats.forEach((chat) => {
    const messages = state.messagesByChatId.get(Number(chat.id)) || [];
    const lastMessage = messages[messages.length - 1];

    addItem({
      title: getChatTitle(chat),
      subtitle: lastMessage?.text || "Сквозное шифрование активно",
      active: Number(chat.id) === Number(state.activeChatId),
      online: state.onlineUserIds.has(Number(chat.peer?.id || 0)),
      chatId: chat.id,
      onClick: () => openChat(chat.id)
    });
  });

  filteredUsers.forEach((user) => {
    addItem({
      title: displayName(user),
      subtitle: "Новый защищённый диалог",
      online: state.onlineUserIds.has(Number(user.id)),
      onClick: () => createOrOpenPrivateChat(user.id)
    });
  });

  if (!filteredChats.length && !filteredUsers.length) {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = archiveMode
      ? "Архив пуст."
      : "Ничего не найдено.";
    el.chatListContent.appendChild(box);
  }
}

async function loadMessages(chatId) {
  const payload = await api(`/api/chats/${chatId}/messages`);
  const decrypted = [];

  for (const message of payload.messages || []) {
    if (message.kind === "system") {
      decrypted.push(message);
      continue;
    }
    try {
      decrypted.push(await decryptMessage(message));
    } catch {
      decrypted.push({ ...message, text: "[Не удалось расшифровать сообщение]" });
    }
  }

  state.messagesByChatId.set(Number(chatId), decrypted);
}

async function loadNews() {
  const payload = await api("/api/news");
  state.newsPosts = payload.posts || [];
  renderNews();
}

async function loadCallsHistory() {
  const payload = await api("/api/calls");
  state.callLogs = payload.rows || [];
  renderCallsPlaceholder();
}

async function loadActiveCallSessions() {
  const payload = await api("/api/calls/active");
  state.activeCallSessionsByChatId = new Map((payload.rows || []).map((session) => [Number(session.chatId), session]));
  updateHeader(findChatById(state.activeChatId));
}

async function recordCallLog(entry) {
  const payload = await api("/api/calls/finish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry)
  });
  const row = payload.row;
  if (!row) return null;
  const index = state.callLogs.findIndex((item) => Number(item.id) === Number(row.id));
  if (index >= 0) state.callLogs[index] = row;
  else state.callLogs.unshift(row);
  state.callLogs.sort((a, b) => Number(b.startedAt || 0) - Number(a.startedAt || 0));
  renderCallsPlaceholder();
  return row;
}

async function openChat(chatId) {
  state.activeChatId = Number(chatId);
  setActiveTab("chats");
  const chat = findChatById(chatId);
  if (chat && chat.type !== "private") {
    await loadChatMembers(chatId).catch(() => []);
  }
  await loadMessages(chatId);
  renderChatList();
  renderMessages(chatId);
  if (window.innerWidth <= 768) document.body.classList.add("mobile-chat-open");
}

async function createOrOpenPrivateChat(userId) {
  try {
    setStatus(el.appStatusBar, "Создаю защищённый диалог...");
    const payload = await api("/api/chats/private", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId })
    });
    upsertChat(payload.chat);
    renderChatList();
    await openChat(payload.chat.id);
    setStatus(el.appStatusBar, payload.created ? "Диалог создан." : "Диалог открыт.", "success");
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  }
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    loadActiveCallSessions().catch(() => {});
    setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
    loadActiveCallSessions().catch(() => {});
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      loadActiveCallSessions().catch(() => {});
      if (state.call.active && state.call.isGroup && state.call.chatId && state.call.callId) {
        notifyGroupJoin().catch(() => {});
        for (const peer of getCallPeers()) {
          if (["disconnected", "reconnecting"].includes(String(peer.status || ""))) {
            schedulePeerReconnect(peer.userId, { immediate: true });
          }
        }
      }
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      upsertChat(payload.chat);
      renderChatList();
      return;
    }

    if (payload.type === "message" && payload.message) {
      const decrypted = await decryptMessage(payload.message).catch(() => ({
        ...payload.message,
        text: "[Не удалось расшифровать сообщение]"
      }));
      const chatId = Number(decrypted.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(decrypted);
      state.messagesByChatId.set(chatId, list);
      const chat = findChatById(chatId);
      if (chat) upsertChat({ ...chat, lastMessageAt: decrypted.createdAt });
      renderChatList();
      if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "Не удалось отправить сообщение.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

function canPinMessage(chat, message = null) {
  if (!chat || !message || message.kind === "system") return false;
  if (chat.type === "channel") return Number(chat.ownerId || 0) === Number(state.me?.id || 0);
  return true;
}

function isMessagePinned(chatId, messageId) {
  const chat = findChatById(chatId);
  return Boolean(chat && Number(chat.pinnedMessageId || 0) === Number(messageId || 0));
}

function getForwardSourceLabel(message) {
  if (!message) return "Переслано";
  if (Number(message.senderId || 0) === Number(state.me?.id || 0)) return "Вы";
  return displayName(getUserLikeById(message.senderId));
}

function getForwardSourcePreview(message) {
  if (!message) return "";
  const text = getMessageTextPreview(message);
  return `${getForwardSourceLabel(message)}: ${text || "Без текста"}`;
}

function getPinnedMessage(chat) {
  if (!chat || !chat.pinnedMessageId) return null;
  return findMessageInChat(chat.id, chat.pinnedMessageId);
}

function clearSelectedMessage() {
  state.selectedMessageId = null;
  state.selectedMessageChatId = null;
}

function toggleSelectedMessage(chatId, messageId) {
  const normalizedChatId = Number(chatId || 0);
  const normalizedMessageId = Number(messageId || 0);
  const sameSelection = Number(state.selectedMessageChatId || 0) === normalizedChatId &&
    Number(state.selectedMessageId || 0) === normalizedMessageId;
  if (sameSelection) clearSelectedMessage();
  else {
    state.selectedMessageChatId = normalizedChatId;
    state.selectedMessageId = normalizedMessageId;
  }
}

function scrollToMessage(messageId) {
  const node = el.messages?.querySelector(`[data-message-id="${Number(messageId || 0)}"]`);
  if (!node) return;
  node.scrollIntoView({ block: "center", behavior: "smooth" });
  node.classList.add("active");
  window.setTimeout(() => {
    if (Number(state.selectedMessageId || 0) !== Number(messageId || 0)) {
      node.classList.remove("active");
    }
  }, 1400);
}

function renderPinnedBar(chat = null) {
  const activeChat = chat || findChatById(state.activeChatId);
  const pinnedMessage = getPinnedMessage(activeChat);
  if (!activeChat || !pinnedMessage || state.activeTab !== "chats") {
    el.pinnedBar?.classList.add("hidden");
    if (el.pinnedBarText) el.pinnedBarText.textContent = "";
    el.pinnedBarClearBtn?.classList.add("hidden");
    return;
  }

  const label = pinnedMessage.kind === "system"
    ? "Системное сообщение"
    : getForwardSourceLabel(pinnedMessage);
  if (el.pinnedBarText) {
    el.pinnedBarText.textContent = `${label}: ${getMessageTextPreview(pinnedMessage) || "Без текста"}`;
  }
  el.pinnedBar?.classList.remove("hidden");
  el.pinnedBarClearBtn?.classList.toggle("hidden", !canPinMessage(activeChat, pinnedMessage));
}

function closeForwardModal() {
  state.forwardMessageRef = null;
  if (el.forwardPreviewText) el.forwardPreviewText.textContent = "";
  if (el.forwardTargets) el.forwardTargets.innerHTML = "";
  closeModal(el.forwardModal);
}

function renderForwardTargets() {
  if (!el.forwardTargets) return;
  el.forwardTargets.innerHTML = "";

  const allowedChats = state.chats.filter((chat) => chat.type !== "channel" || Number(chat.ownerId || 0) === Number(state.me?.id || 0));
  if (!allowedChats.length) {
    const empty = document.createElement("div");
    empty.className = "empty-chat";
    empty.style.margin = "0";
    empty.textContent = "Пока некуда переслать сообщение.";
    el.forwardTargets.appendChild(empty);
    return;
  }

  allowedChats.forEach((chat) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "forward-target";

    const title = document.createElement("div");
    title.className = "forward-target-title";
    title.textContent = getChatTitle(chat);

    const subtitle = document.createElement("div");
    subtitle.className = "forward-target-subtitle";
    subtitle.textContent = chat.lastPreviewText || (chat.type === "private" ? "Личный диалог" : chat.type === "channel" ? "Канал" : "Группа");

    button.append(title, subtitle);
    button.addEventListener("click", () => {
      forwardMessageToChat(chat.id).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    el.forwardTargets.appendChild(button);
  });
}

function openForwardModal(chatId, messageId) {
  const message = findMessageInChat(chatId, messageId);
  if (!message || message.kind === "system" || !String(message.text || "").trim()) return;
  state.forwardMessageRef = {
    chatId: Number(chatId),
    messageId: Number(messageId)
  };
  if (el.forwardPreviewText) el.forwardPreviewText.textContent = getForwardSourcePreview(message);
  renderForwardTargets();
  showModal(el.forwardModal);
}

async function sendMessageToChat(chat, text, extra = {}) {
  if (!chat) throw new Error("CHAT_NOT_FOUND");
  if (!state.socket || state.socket.readyState !== WebSocket.OPEN) {
    throw new Error("Соединение с сервером ещё не готово.");
  }

  const payload = {
    type: "message",
    chatId: Number(chat.id),
    replyToMessageId: Number(extra.replyToMessageId || 0) || 0,
    forwardedFromChatId: Number(extra.forwardedFromChatId || 0) || 0,
    forwardedFromMessageId: Number(extra.forwardedFromMessageId || 0) || 0,
    forwardedFromUserId: Number(extra.forwardedFromUserId || 0) || 0
  };

  if (chat.type === "private") {
    const encrypted = await encryptTextForChat(text, chat);
    state.socket.send(JSON.stringify({ ...payload, ...encrypted }));
    return;
  }

  if (chat.type === "channel" && Number(chat.ownerId || 0) !== Number(state.me?.id || 0)) {
    throw new Error("FORWARD_FORBIDDEN");
  }

  const members = await loadChatMembers(chat.id);
  const encrypted = await encryptTextForGroupChat(text, members);
  state.socket.send(JSON.stringify({ ...payload, ...encrypted }));
}

async function forwardMessageToChat(targetChatId) {
  const ref = state.forwardMessageRef;
  if (!ref) return;

  const source = findMessageInChat(ref.chatId, ref.messageId);
  const targetChat = findChatById(targetChatId);
  if (!source || !targetChat) throw new Error("FORWARD_SOURCE_MISSING");

  await sendMessageToChat(targetChat, String(source.text || ""), {
    forwardedFromChatId: Number(source.chatId || ref.chatId),
    forwardedFromMessageId: Number(source.id || ref.messageId),
    forwardedFromUserId: Number(source.senderId || 0)
  });

  closeForwardModal();
  clearSelectedMessage();
  if (Number(state.activeChatId || 0) === Number(ref.chatId || 0)) renderMessages(ref.chatId);
  setStatus(el.appStatusBar, `Сообщение переслано в ${getChatTitle(targetChat)}.`, "success");
}

async function togglePinnedMessage(chatId, messageId) {
  const chat = findChatById(chatId);
  const message = findMessageInChat(chatId, messageId);
  if (!chat || !message || !canPinMessage(chat, message)) return;
  const wasPinned = isMessagePinned(chatId, messageId);

  try {
    const payload = wasPinned
      ? await api(`/api/chats/${chatId}/pin`, { method: "DELETE" })
      : await api(`/api/chats/${chatId}/pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId })
      });
    if (payload.chat) upsertChat(payload.chat);
    await loadMessages(chatId);
    renderChatList();
    if (Number(state.activeChatId || 0) === Number(chatId)) renderMessages(chatId);
    setStatus(el.appStatusBar, wasPinned ? "Сообщение откреплено." : "Сообщение закреплено.", "success");
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  }
}

async function openChat(chatId) {
  ensureMessengerMetaState();
  const normalizedChatId = Number(chatId);
  if (state.replyTarget && Number(state.replyTarget.chatId) !== normalizedChatId) {
    clearReplyTarget();
  }
  clearSelectedMessage();
  closeForwardModal();
  state.activeChatId = normalizedChatId;
  setActiveTab("chats");
  const chat = findChatById(chatId);
  if (chat && chat.type !== "private") {
    await loadChatMembers(chatId).catch(() => []);
  }
  await loadMessages(chatId);
  await markChatRead(chatId);
  renderChatList();
  renderMessages(chatId);
  renderReplyBar();
  if (window.innerWidth <= 768) document.body.classList.add("mobile-chat-open");
}

async function submitMessage() {
  const text = String(el.textInput.value || "").trim();
  const chat = findChatById(state.activeChatId);
  if (!text || !chat) return;

  const replyToMessageId = state.replyTarget && Number(state.replyTarget.chatId) === Number(chat.id)
    ? Number(state.replyTarget.messageId || 0)
    : 0;

  el.sendBtn.disabled = true;
  setStatus(el.appStatusBar, chat.type === "private" ? "Шифрую сообщение..." : "Отправляю сообщение...");

  try {
    await sendMessageToChat(chat, text, { replyToMessageId });
    el.textInput.value = "";
    clearReplyTarget(chat.id);
    clearSelectedMessage();
    await sendTypingState(false, chat.id).catch(() => {});
    setStatus(el.appStatusBar, "Сообщение отправлено.", "success");
    renderTypingBar();
    renderMessages(chat.id);
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  } finally {
    el.sendBtn.disabled = false;
  }
}

function renderMessages(chatId) {
  clearBodyModes();
  const chat = findChatById(chatId);
  const messages = state.messagesByChatId.get(Number(chatId)) || [];

  if (!chat) {
    updateHeader(null);
    renderPinnedBar(null);
    renderEmptyMessageState("Откройте диалог слева. Этот слой уже работает на новом ядре v2.");
    renderTypingBar();
    renderReplyBar();
    return;
  }

  updateHeader(chat);
  renderPinnedBar(chat);
  el.messages.innerHTML = "";

  if (!messages.length) {
    renderEmptyMessageState(chat.type === "private"
      ? "Диалог создан. Отправьте первое сообщение, оно будет зашифровано до отправки."
      : "Чат создан. Здесь будут появляться сообщения и системные события.");
    renderTypingBar();
    renderReplyBar();
    return;
  }

  messages.forEach((message) => {
    if (message.kind === "system") {
      const node = document.createElement("div");
      node.className = "message system";
      node.dataset.messageId = String(message.id);
      const content = document.createElement("div");
      content.className = "system-content";
      content.textContent = message.text;
      node.appendChild(content);
      el.messages.appendChild(node);
      return;
    }

    const mine = Number(message.senderId) === Number(state.me?.id || 0);
    const node = document.createElement("div");
    const isSelected = Number(state.selectedMessageChatId || 0) === Number(chat.id) &&
      Number(state.selectedMessageId || 0) === Number(message.id);
    node.className = `message ${mine ? "out" : "in"}${isSelected ? " active" : ""}`;
    node.dataset.messageId = String(message.id);
    node.title = "Нажмите, чтобы открыть действия";
    node.addEventListener("click", () => {
      toggleSelectedMessage(chat.id, message.id);
      renderMessages(chat.id);
    });

    if (!mine && chat.type !== "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(getUserLikeById(message.senderId));
      node.appendChild(sender);
    } else if (!mine && chat.type === "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(chat.peer);
      node.appendChild(sender);
    }

    if (message.forwardedFromMessageId || message.forwardedFromUserId) {
      const forward = document.createElement("div");
      forward.className = "forward-preview";

      const forwardLabel = document.createElement("div");
      forwardLabel.className = "forward-preview-label";
      forwardLabel.textContent = "Переслано";

      const forwardText = document.createElement("div");
      forwardText.className = "forward-preview-text";
      const forwardedUser = getUserLikeById(message.forwardedFromUserId);
      forwardText.textContent = forwardedUser ? displayName(forwardedUser) : "Неизвестный источник";

      forward.append(forwardLabel, forwardText);
      node.appendChild(forward);
    }

    if (message.replyToMessageId) {
      const preview = buildReplyPreview(chat.id, message.replyToMessageId);
      const reply = document.createElement("div");
      reply.className = "reply-preview";

      const replyLabel = document.createElement("div");
      replyLabel.className = "reply-preview-label";
      replyLabel.textContent = preview.label;

      const replyText = document.createElement("div");
      replyText.className = "reply-preview-text";
      replyText.textContent = preview.text;

      reply.append(replyLabel, replyText);
      node.appendChild(reply);
    }

    const content = document.createElement("div");
    content.className = "content";
    content.textContent = message.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = mine && chat.type === "private"
      ? `${formatTime(message.createdAt)} • ${message.isSeen ? "прочитано" : "отправлено"}`
      : formatTime(message.createdAt);

    node.append(content, meta);

    if (isSelected) {
      const actions = document.createElement("div");
      actions.className = "message-actions";

      const replyBtn = document.createElement("button");
      replyBtn.type = "button";
      replyBtn.className = "message-action-btn";
      replyBtn.textContent = "Ответить";
      replyBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        setReplyTarget(chat.id, message.id);
        el.textInput?.focus();
      });
      actions.appendChild(replyBtn);

      const forwardBtn = document.createElement("button");
      forwardBtn.type = "button";
      forwardBtn.className = "message-action-btn";
      forwardBtn.textContent = "Переслать";
      forwardBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        openForwardModal(chat.id, message.id);
      });
      actions.appendChild(forwardBtn);

      if (canPinMessage(chat, message)) {
        const pinBtn = document.createElement("button");
        pinBtn.type = "button";
        pinBtn.className = "message-action-btn";
        pinBtn.textContent = isMessagePinned(chat.id, message.id) ? "Открепить" : "Закрепить";
        pinBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          togglePinnedMessage(chat.id, message.id).catch(() => {});
        });
        actions.appendChild(pinBtn);
      }

      node.appendChild(actions);
    }

    el.messages.appendChild(node);
  });

  if (!state.selectedMessageId || Number(state.selectedMessageChatId || 0) !== Number(chat.id)) {
    el.messages.scrollTop = el.messages.scrollHeight;
  }
  renderTypingBar();
  renderReplyBar();
}

function renderChatList() {
  ensureMessengerMetaState();
  const query = String(el.userSearchInput.value || "").trim().toLowerCase();
  el.chatListContent.innerHTML = "";

  if (state.activeTab !== "chats") {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = state.activeTab === "calls"
      ? "Раздел звонков вынесен в центральную панель."
      : "Раздел новостей вынесен в центральную панель.";
    el.chatListContent.appendChild(box);
    return;
  }

  const existingPeerIds = new Set(
    state.chats
      .filter((chat) => chat.type === "private" && chat.peer?.id)
      .map((chat) => Number(chat.peer.id))
  );
  const filteredChats = state.chats.filter((chat) => {
    const preview = (state.messagesByChatId.get(Number(chat.id)) || []).at(-1)?.text || chat.lastPreviewText || "";
    return !query || getChatTitle(chat).toLowerCase().includes(query) || preview.toLowerCase().includes(query);
  });
  const filteredUsers = state.users.filter((user) => !existingPeerIds.has(Number(user.id)) && (!query || displayName(user).toLowerCase().includes(query)));

  const addItem = ({ title, subtitle, active = false, online = false, unreadCount = 0, onClick }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `chatItem ${active ? "active" : ""}`;
    button.innerHTML = `
      <div class="avatar">${shortName(title)}</div>
      <div class="info">
        <div class="name">${title}</div>
        <div class="last-message">${subtitle}</div>
      </div>
      ${unreadCount > 0 ? `<div class="chat-unread-badge">${unreadCount > 99 ? "99+" : unreadCount}</div>` : ""}
      <div class="chat-presence-dot ${online ? "online" : ""}"></div>
    `;
    button.addEventListener("click", onClick);
    el.chatListContent.appendChild(button);
  };

  filteredChats.forEach((chat) => {
    const messages = state.messagesByChatId.get(Number(chat.id)) || [];
    const lastMessage = messages[messages.length - 1];
    const activeSession = chat.type === "group" ? getActiveCallSession(chat.id) : null;
    const typingUserIds = pruneTypingUsers(chat.id);
    const typingText = typingUserIds.length
      ? (chat.type === "private"
        ? `${displayName(chat.peer)} печатает...`
        : `${displayName(getUserLikeById(typingUserIds[0]))}${typingUserIds.length > 1 ? ` и ещё ${typingUserIds.length - 1}` : ""} печатает...`)
      : "";
    const callSuffix = activeSession?.callId
      ? ` • ${activeSession.callType === "video" ? "идёт видеозвонок" : "идёт звонок"}`
      : "";
    const subtitleBase = typingText || lastMessage?.text || chat.lastPreviewText || (chat.type === "private" ? "Сквозное шифрование активно" : (chat.type === "channel" ? "Канал" : "Группа"));
    const unreadCount = Number(chat.id) === Number(state.activeChatId) ? 0 : getUnreadCount(chat.id);

    addItem({
      title: getChatTitle(chat),
      subtitle: `${subtitleBase}${typingText ? "" : callSuffix}`,
      active: Number(chat.id) === Number(state.activeChatId),
      online: chat.type === "private"
        ? state.onlineUserIds.has(Number(chat.peer?.id || 0))
        : Boolean(activeSession?.callId),
      unreadCount,
      onClick: () => openChat(chat.id)
    });
  });

  filteredUsers.forEach((user) => {
    addItem({
      title: displayName(user),
      subtitle: user.tag ? `@${user.tag}` : "Откройте защищённый диалог",
      online: state.onlineUserIds.has(Number(user.id)),
      unreadCount: 0,
      onClick: () => createOrOpenPrivateChat(user.id)
    });
  });

  if (!el.chatListContent.children.length) {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = query ? "Ничего не найдено." : "Пока нет чатов. Выберите пользователя ниже или создайте группу.";
    el.chatListContent.appendChild(box);
  }
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    loadActiveCallSessions().catch(() => {});
    setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      loadActiveCallSessions().catch(() => {});
      if (state.call.active && state.call.isGroup && state.call.chatId && state.call.callId) {
        notifyGroupJoin().catch(() => {});
        for (const peer of getCallPeers()) {
          if (["disconnected", "reconnecting"].includes(String(peer.status || ""))) {
            schedulePeerReconnect(peer.userId, { immediate: true });
          }
        }
      }
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderTypingBar();
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      state.chatMembersByChatId.delete(Number(payload.chat.id));
      upsertChat(payload.chat);
      renderChatList();
      if (Number(payload.chat.id) === Number(state.activeChatId) && state.activeTab === "chats") {
        renderMessages(payload.chat.id);
      } else {
        updateHeader(findChatById(state.activeChatId));
      }
      renderTypingBar();
      return;
    }

    if (payload.type === "typing") {
      setTypingUser(payload.chatId, payload.fromUserId, payload.isTyping);
      renderChatList();
      if (Number(payload.chatId) === Number(state.activeChatId)) renderTypingBar();
      return;
    }

    if (payload.type === "chat_read") {
      applyChatReadEvent(payload.chatId, payload.userId, payload.lastReadMessageId);
      if (Number(payload.chatId) === Number(state.activeChatId) && state.activeTab === "chats") {
        renderMessages(payload.chatId);
      }
      return;
    }

    if (payload.type === "call_presence") {
      if (payload.session) setActiveCallSession(payload.session);
      else clearActiveCallSession(payload.chatId);

      if (state.call.active && state.call.isGroup && Number(payload.chatId) === Number(state.call.chatId)) {
        if (payload.session?.callId === state.call.callId) {
          state.call.memberIds = (payload.session.participantIds || [])
            .map((id) => Number(id))
            .filter((id) => id && Number(id) !== Number(state.me?.id));
        } else if (!payload.session) {
          cleanupCall({ sendHangup: false, reason: "Групповой звонок завершён." }).catch(() => {});
        }
      }

      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "message" && payload.message) {
      const resolved = payload.message.kind === "system" || payload.message.kind === "plain"
        ? payload.message
        : await decryptMessage(payload.message).catch(() => ({
          ...payload.message,
          text: "[Не удалось расшифровать сообщение]"
        }));

      const chatId = Number(resolved.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(resolved);
      state.messagesByChatId.set(chatId, list);
      setTypingUser(chatId, resolved.senderId, false);
      const isOwn = Number(resolved.senderId) === Number(state.me?.id || 0);
      const isActive = Number(state.activeChatId) === chatId && state.activeTab === "chats";
      const chat = findChatById(chatId);
      if (chat) {
        const nextUnread = isOwn || isActive ? 0 : getUnreadCount(chatId) + (resolved.kind === "system" ? 0 : 1);
        upsertChat({
          ...chat,
          lastMessageAt: resolved.createdAt,
          lastPreviewText: resolved.text || "",
          unreadCount: nextUnread
        });
      }

      if (isActive) {
        renderMessages(chatId);
        markChatRead(chatId).catch(() => {});
      }
      renderChatList();
      renderTypingBar();
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "Не удалось отправить действие на сервер.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...", "error");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

if (el.pinnedBarMain && !el.pinnedBarMain.dataset.bound) {
  el.pinnedBarMain.dataset.bound = "1";
  el.pinnedBarMain.addEventListener("click", () => {
    if (el.pinnedBarMain?.dataset.overrideBound) return;
    const chat = findChatById(state.activeChatId);
    const pinnedMessage = getPinnedMessage(chat);
    if (!pinnedMessage) return;
    toggleSelectedMessage(chat.id, pinnedMessage.id);
    renderMessages(chat.id);
    scrollToMessage(pinnedMessage.id);
  });
}

if (el.pinnedBarClearBtn && !el.pinnedBarClearBtn.dataset.bound) {
  el.pinnedBarClearBtn.dataset.bound = "1";
  el.pinnedBarClearBtn.addEventListener("click", (event) => {
    if (el.pinnedBarClearBtn?.dataset.overrideBound) return;
    event.stopPropagation();
    const chat = findChatById(state.activeChatId);
    const pinnedMessage = getPinnedMessage(chat);
    if (!chat || !pinnedMessage) return;
    togglePinnedMessage(chat.id, pinnedMessage.id).catch(() => {});
  });
}

if (el.forwardCloseBtn && !el.forwardCloseBtn.dataset.bound) {
  el.forwardCloseBtn.dataset.bound = "1";
  el.forwardCloseBtn.addEventListener("click", closeForwardModal);
}

[el.forwardModal].forEach((modal) => {
  if (modal && !modal.dataset.bound) {
    modal.dataset.bound = "1";
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeForwardModal();
    });
  }
});

function ensureTypingState() {
  if (!(state.typingUsersByChatId instanceof Map)) state.typingUsersByChatId = new Map();
  if (!state.typingCompose || typeof state.typingCompose !== "object") {
    state.typingCompose = { chatId: 0, active: false, idleTimer: 0 };
  }
}

function setTypingUser(chatId, userId, isTyping) {
  ensureTypingState();
  const normalizedChatId = Number(chatId || 0);
  const normalizedUserId = Number(userId || 0);
  if (!normalizedChatId || !normalizedUserId || normalizedUserId === Number(state.me?.id || 0)) return;

  const current = state.typingUsersByChatId.get(normalizedChatId) || new Map();
  if (isTyping) {
    current.set(normalizedUserId, Date.now() + 3600);
    state.typingUsersByChatId.set(normalizedChatId, current);
  } else {
    current.delete(normalizedUserId);
    if (current.size) state.typingUsersByChatId.set(normalizedChatId, current);
    else state.typingUsersByChatId.delete(normalizedChatId);
  }
}

function pruneTypingUsers(chatId) {
  ensureTypingState();
  const normalizedChatId = Number(chatId || 0);
  const current = state.typingUsersByChatId.get(normalizedChatId);
  if (!current) return [];
  const now = Date.now();
  for (const [userId, expiresAt] of current.entries()) {
    if (Number(expiresAt || 0) <= now) current.delete(userId);
  }
  if (!current.size) {
    state.typingUsersByChatId.delete(normalizedChatId);
    return [];
  }
  return Array.from(current.keys()).map((id) => Number(id));
}

function renderTypingBar() {
  ensureTypingState();
  const chat = findChatById(state.activeChatId);
  if (!chat || state.activeTab !== "chats") {
    el.typingBar?.classList.add("hidden");
    el.typingBar?.classList.remove("active");
    if (el.typingBar) el.typingBar.textContent = "";
    return;
  }

  const typingUserIds = pruneTypingUsers(chat.id);
  if (!typingUserIds.length) {
    el.typingBar?.classList.add("hidden");
    el.typingBar?.classList.remove("active");
    if (el.typingBar) el.typingBar.textContent = "";
    return;
  }

  const names = typingUserIds
    .map((userId) => displayName(chat.type === "private" ? chat.peer : getUserLikeById(userId)))
    .filter(Boolean);

  let text = "";
  if (names.length === 1) text = `${names[0]} \u043f\u0435\u0447\u0430\u0442\u0430\u0435\u0442...`;
  else if (names.length === 2) text = `${names[0]} \u0438 ${names[1]} \u043f\u0435\u0447\u0430\u044e\u0442...`;
  else text = `${names[0]}, ${names[1]} \u0438 \u0435\u0449\u0451 ${names.length - 2} \u043f\u0435\u0447\u0430\u044e\u0442...`;

  if (el.typingBar) {
    el.typingBar.textContent = text;
    el.typingBar.classList.remove("hidden");
    el.typingBar.classList.add("active");
  }
}

async function sendTypingState(isTyping, explicitChatId = null) {
  ensureTypingState();
  const chatId = Number(explicitChatId || state.activeChatId || 0);
  const chat = findChatById(chatId);
  if (!chat || chat.type === "channel") return;
  if (!state.socket || state.socket.readyState !== WebSocket.OPEN) return;
  state.socket.send(JSON.stringify({
    type: "typing",
    chatId,
    isTyping: Boolean(isTyping)
  }));
  state.typingCompose.chatId = chatId;
  state.typingCompose.active = Boolean(isTyping);
}

function resetTypingIdleTimer() {
  ensureTypingState();
  if (state.typingCompose.idleTimer) window.clearTimeout(state.typingCompose.idleTimer);
  state.typingCompose.idleTimer = window.setTimeout(() => {
    const chatId = Number(state.typingCompose.chatId || 0);
    if (chatId) sendTypingState(false, chatId).catch(() => {});
  }, 2200);
}

async function handleComposerInput() {
  ensureTypingState();
  const chat = findChatById(state.activeChatId);
  const text = String(el.textInput?.value || "").trim();
  if (!chat || chat.type === "channel") {
    renderTypingBar();
    return;
  }

  const previousChatId = Number(state.typingCompose.chatId || 0);
  const currentChatId = Number(chat.id);
  if (state.typingCompose.active && previousChatId && previousChatId !== currentChatId) {
    await sendTypingState(false, previousChatId).catch(() => {});
  }

  if (!text) {
    if (state.typingCompose.active) await sendTypingState(false, currentChatId).catch(() => {});
    if (state.typingCompose.idleTimer) {
      window.clearTimeout(state.typingCompose.idleTimer);
      state.typingCompose.idleTimer = 0;
    }
    return;
  }

  if (!state.typingCompose.active || previousChatId !== currentChatId) {
    await sendTypingState(true, currentChatId).catch(() => {});
  }
  resetTypingIdleTimer();
}

function ensureCallAudioMeters() {
  if (!state.call.audioMeters || typeof state.call.audioMeters !== "object") state.call.audioMeters = {};
  if (!state.call.audioContext) state.call.audioContext = null;
}

function clearPeerAudioMeter(peerUserId) {
  ensureCallAudioMeters();
  const key = String(Number(peerUserId || 0));
  const meter = state.call.audioMeters[key];
  if (!meter) return;
  window.clearInterval(meter.intervalId);
  try { meter.source?.disconnect?.(); } catch {}
  try { meter.analyser?.disconnect?.(); } catch {}
  delete state.call.audioMeters[key];
  const peer = getCallPeerState(peerUserId);
  if (peer) {
    peer.audioLevel = 0;
    peer.isSpeaking = false;
  }
}

function syncPeerAudioMeter(peer) {
  ensureCallAudioMeters();
  if (!peer?.remoteStream?.getAudioTracks?.().length) {
    clearPeerAudioMeter(peer?.userId);
    return;
  }

  const key = String(Number(peer.userId || 0));
  const streamId = String(peer.remoteStream.id || key);
  const existing = state.call.audioMeters[key];
  if (existing?.streamId === streamId) return;
  if (existing) clearPeerAudioMeter(peer.userId);

  try {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return;
    const audioContext = state.call.audioContext || new AudioContextCtor();
    state.call.audioContext = audioContext;
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});

    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    const source = audioContext.createMediaStreamSource(peer.remoteStream);
    source.connect(analyser);
    const buffer = new Uint8Array(analyser.frequencyBinCount);

    const intervalId = window.setInterval(() => {
      analyser.getByteFrequencyData(buffer);
      const average = buffer.reduce((sum, value) => sum + value, 0) / Math.max(1, buffer.length);
      peer.audioLevel = average / 255;
      const speakingNow = peer.status === "connected" && peer.audioLevel > 0.12;
      if (peer.isSpeaking !== speakingNow) {
        peer.isSpeaking = speakingNow;
        renderCallRemoteMedia();
      }
    }, 180);

    state.call.audioMeters[key] = { streamId, analyser, source, intervalId };
  } catch {
    // ignore meter failures
  }
}

function syncCallAudioMeters(peers = []) {
  ensureCallAudioMeters();
  const activeIds = new Set(peers.map((peer) => String(Number(peer.userId || 0))));
  for (const key of Object.keys(state.call.audioMeters || {})) {
    if (!activeIds.has(key)) clearPeerAudioMeter(Number(key));
  }
  for (const peer of peers) syncPeerAudioMeter(peer);
}

async function submitMessage() {
  const text = String(el.textInput.value || "").trim();
  const chat = findChatById(state.activeChatId);
  if (!text || !chat) return;

  if (!state.socket || state.socket.readyState !== WebSocket.OPEN) {
    setStatus(el.appStatusBar, "\u0421\u043e\u0435\u0434\u0438\u043d\u0435\u043d\u0438\u0435 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043e\u043c \u0435\u0449\u0451 \u043d\u0435 \u0433\u043e\u0442\u043e\u0432\u043e.", "error");
    return;
  }

  el.sendBtn.disabled = true;
  setStatus(el.appStatusBar, chat.type === "private" ? "\u0428\u0438\u0444\u0440\u0443\u044e \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435..." : "\u041e\u0442\u043f\u0440\u0430\u0432\u043b\u044f\u044e \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435...");

  try {
    if (chat.type === "private") {
      const encrypted = await encryptTextForChat(text, chat);
      state.socket.send(JSON.stringify({ type: "message", chatId: chat.id, ...encrypted }));
    } else {
      const members = await loadChatMembers(chat.id);
      const encrypted = await encryptTextForGroupChat(text, members);
      state.socket.send(JSON.stringify({ type: "message", chatId: chat.id, ...encrypted }));
    }
    el.textInput.value = "";
    await sendTypingState(false, chat.id).catch(() => {});
    setStatus(el.appStatusBar, "\u0421\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u043e\u0442\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u043e.", "success");
    renderTypingBar();
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  } finally {
    el.sendBtn.disabled = false;
  }
}

function renderMessages(chatId) {
  clearBodyModes();
  const chat = findChatById(chatId);
  const messages = state.messagesByChatId.get(Number(chatId)) || [];

  if (!chat) {
    updateHeader(null);
    renderEmptyMessageState("\u041e\u0442\u043a\u0440\u043e\u0439\u0442\u0435 \u0434\u0438\u0430\u043b\u043e\u0433 \u0441\u043b\u0435\u0432\u0430. \u042d\u0442\u043e\u0442 \u0441\u043b\u043e\u0439 \u0443\u0436\u0435 \u0440\u0430\u0431\u043e\u0442\u0430\u0435\u0442 \u043d\u0430 \u043d\u043e\u0432\u043e\u043c \u044f\u0434\u0440\u0435 v2.");
    renderTypingBar();
    return;
  }

  updateHeader(chat);
  el.messages.innerHTML = "";

  if (!messages.length) {
    renderEmptyMessageState(chat.type === "private"
      ? "\u0414\u0438\u0430\u043b\u043e\u0433 \u0441\u043e\u0437\u0434\u0430\u043d. \u041e\u0442\u043f\u0440\u0430\u0432\u044c\u0442\u0435 \u043f\u0435\u0440\u0432\u043e\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435, \u043e\u043d\u043e \u0431\u0443\u0434\u0435\u0442 \u0437\u0430\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u043e \u0434\u043e \u043e\u0442\u043f\u0440\u0430\u0432\u043a\u0438."
      : "\u0427\u0430\u0442 \u0441\u043e\u0437\u0434\u0430\u043d. \u0417\u0434\u0435\u0441\u044c \u0431\u0443\u0434\u0443\u0442 \u043f\u043e\u044f\u0432\u043b\u044f\u0442\u044c\u0441\u044f \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u0438 \u0441\u0438\u0441\u0442\u0435\u043c\u043d\u044b\u0435 \u0441\u043e\u0431\u044b\u0442\u0438\u044f.");
    renderTypingBar();
    return;
  }

  messages.forEach((message) => {
    if (message.kind === "system") {
      const node = document.createElement("div");
      node.className = "message system";
      const content = document.createElement("div");
      content.className = "system-content";
      content.textContent = message.text;
      node.appendChild(content);
      el.messages.appendChild(node);
      return;
    }

    const mine = Number(message.senderId) === Number(state.me?.id || 0);
    const node = document.createElement("div");
    node.className = `message ${mine ? "out" : "in"}`;

    if (!mine && chat.type !== "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(getUserLikeById(message.senderId));
      node.appendChild(sender);
    } else if (!mine && chat.type === "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(chat.peer);
      node.appendChild(sender);
    }

    const content = document.createElement("div");
    content.className = "content";
    content.textContent = message.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = formatTime(message.createdAt);

    node.append(content, meta);
    el.messages.appendChild(node);
  });

  el.messages.scrollTop = el.messages.scrollHeight;
  renderTypingBar();
}

function renderCallRemoteMedia() {
  ensureCallStateShape();
  const peers = getCallPeers();

  if (!state.call.active && !state.call.pendingOffer) {
    syncCallAudioMeters([]);
    clearCallMediaElements();
    return;
  }

  syncCallAudioMeters(peers);
  el.localVideo.srcObject = state.call.screenStream || state.call.localStream || null;

  if (!state.call.isGroup) {
    el.remoteVideo.classList.remove("hidden");
    el.callRemoteGrid.innerHTML = "";
    const peer = peers[0] || null;
    const remoteStream = peer?.remoteStream || null;
    el.remoteVideo.srcObject = remoteStream;
    el.remoteAudio.srcObject = remoteStream;
    return;
  }

  el.remoteVideo.srcObject = null;
  el.remoteAudio.srcObject = null;
  el.remoteVideo.classList.add("hidden");
  el.callRemoteGrid.innerHTML = "";

  if (!peers.length) {
    const empty = document.createElement("div");
    empty.className = "call-peer-empty";
    empty.textContent = "\u0416\u0434\u0451\u043c \u0443\u0447\u0430\u0441\u0442\u043d\u0438\u043a\u043e\u0432 \u0433\u0440\u0443\u043f\u043f\u044b...";
    el.callRemoteGrid.appendChild(empty);
    return;
  }

  const statusLabels = {
    connected: "\u0412 \u044d\u0444\u0438\u0440\u0435",
    reconnecting: "\u0412\u043e\u0441\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u0435\u043c \u0441\u0432\u044f\u0437\u044c",
    declined: "\u041e\u0442\u043a\u043b\u043e\u043d\u0438\u043b",
    left: "\u041f\u043e\u043a\u0438\u043d\u0443\u043b \u0437\u0432\u043e\u043d\u043e\u043a",
    disconnected: "\u041e\u0442\u043a\u043b\u044e\u0447\u0438\u043b\u0441\u044f"
  };
  const featuredPeerId = peers
    .filter((peer) => peer.status === "connected" && peer.isSpeaking)
    .sort((a, b) => Number(b.audioLevel || 0) - Number(a.audioLevel || 0))[0]?.userId || 0;

  peers
    .sort((a, b) => {
      if (Number(a.userId) === Number(featuredPeerId)) return -1;
      if (Number(b.userId) === Number(featuredPeerId)) return 1;
      return String(displayName(getUserLikeById(a.userId))).localeCompare(String(displayName(getUserLikeById(b.userId))));
    })
    .forEach((peer) => {
      const card = document.createElement("div");
      card.className = "call-peer-tile";
      if (peer.isSpeaking && peer.status === "connected") card.classList.add("speaking");
      if (featuredPeerId && Number(peer.userId) === Number(featuredPeerId) && peers.length > 2) {
        card.style.gridColumn = "span 2";
      }

      const hasVideoTrack = Boolean(peer.remoteStream?.getVideoTracks?.().length);
      const showVideo = hasVideoTrack && (peer.screenSharing || peer.cameraEnabled !== false);

      if (showVideo) {
        const video = document.createElement("video");
        video.className = "call-peer-video";
        video.autoplay = true;
        video.playsInline = true;
        video.srcObject = peer.remoteStream;
        card.appendChild(video);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "call-peer-placeholder";
        placeholder.textContent = shortName(displayName(getUserLikeById(peer.userId)));
        card.appendChild(placeholder);
      }

      const badges = [];
      if (peer.screenSharing) badges.push("\u042d\u043a\u0440\u0430\u043d");
      if (peer.micEnabled === false) badges.push("\u0411\u0435\u0437 \u0437\u0432\u0443\u043a\u0430");
      if (!peer.screenSharing && peer.cameraEnabled === false && state.call.callType === "video") badges.push("\u041a\u0430\u043c\u0435\u0440\u0430 \u0432\u044b\u043a\u043b");
      if (badges.length) {
        const badgesRow = document.createElement("div");
        badgesRow.className = "call-peer-badges";
        badges.forEach((labelText) => {
          const badge = document.createElement("div");
          badge.className = "call-peer-badge";
          badge.textContent = labelText;
          badgesRow.appendChild(badge);
        });
        card.appendChild(badgesRow);
      }

      const audio = document.createElement("audio");
      audio.autoplay = true;
      audio.srcObject = peer.remoteStream;
      card.appendChild(audio);

      const footer = document.createElement("div");
      footer.className = "call-peer-footer";

      const label = document.createElement("div");
      label.className = "call-peer-label";
      label.textContent = displayName(getUserLikeById(peer.userId));

      const status = document.createElement("div");
      status.className = "call-peer-state";
      status.textContent = statusLabels[peer.status] || "\u041f\u043e\u0434\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435...";

      footer.append(label, status);
      card.appendChild(footer);
      el.callRemoteGrid.appendChild(card);
    });
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    loadActiveCallSessions().catch(() => {});
    setStatus(el.appStatusBar, "Realtime-\u043a\u0430\u043d\u0430\u043b \u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0451\u043d.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      loadActiveCallSessions().catch(() => {});
      if (state.call.active && state.call.isGroup && state.call.chatId && state.call.callId) {
        notifyGroupJoin().catch(() => {});
        for (const peer of getCallPeers()) {
          if (["disconnected", "reconnecting"].includes(String(peer.status || ""))) {
            schedulePeerReconnect(peer.userId, { immediate: true });
          }
        }
      }
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderTypingBar();
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      state.chatMembersByChatId.delete(Number(payload.chat.id));
      upsertChat(payload.chat);
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderTypingBar();
      return;
    }

    if (payload.type === "typing") {
      setTypingUser(payload.chatId, payload.fromUserId, payload.isTyping);
      if (Number(payload.chatId) === Number(state.activeChatId)) renderTypingBar();
      return;
    }

    if (payload.type === "call_presence") {
      if (payload.session) setActiveCallSession(payload.session);
      else clearActiveCallSession(payload.chatId);

      if (state.call.active && state.call.isGroup && Number(payload.chatId) === Number(state.call.chatId)) {
        if (payload.session?.callId === state.call.callId) {
          state.call.memberIds = (payload.session.participantIds || [])
            .map((id) => Number(id))
            .filter((id) => id && Number(id) !== Number(state.me?.id));
        } else if (!payload.session) {
          cleanupCall({ sendHangup: false, reason: "\u0413\u0440\u0443\u043f\u043f\u043e\u0432\u043e\u0439 \u0437\u0432\u043e\u043d\u043e\u043a \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043d." }).catch(() => {});
        }
      }

      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "message" && payload.message) {
      const resolved = payload.message.kind === "system" || payload.message.kind === "plain"
        ? payload.message
        : await decryptMessage(payload.message).catch(() => ({
          ...payload.message,
          text: "[\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0440\u0430\u0441\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u0442\u044c \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435]"
        }));

      const chatId = Number(resolved.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(resolved);
      state.messagesByChatId.set(chatId, list);
      setTypingUser(chatId, resolved.senderId, false);
      const chat = findChatById(chatId);
      if (chat) upsertChat({ ...chat, lastMessageAt: resolved.createdAt, lastPreviewText: resolved.text || "" });
      renderChatList();
      if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
      else renderTypingBar();
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u0442\u043f\u0440\u0430\u0432\u0438\u0442\u044c \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u043d\u0430 \u0441\u0435\u0440\u0432\u0435\u0440.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "\u0421\u043e\u0435\u0434\u0438\u043d\u0435\u043d\u0438\u0435 \u0437\u0430\u043a\u0440\u044b\u0442\u043e. \u041f\u044b\u0442\u0430\u044e\u0441\u044c \u043f\u0435\u0440\u0435\u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0438\u0442\u044c\u0441\u044f...", "error");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

async function openChat(chatId) {
  ensureMessengerMetaState();
  const normalizedChatId = Number(chatId);
  if (state.replyTarget && Number(state.replyTarget.chatId) !== normalizedChatId) {
    clearReplyTarget();
  }
  clearSelectedMessage();
  closeForwardModal();
  state.activeChatId = normalizedChatId;
  setActiveTab("chats");
  const chat = findChatById(chatId);
  if (chat && chat.type !== "private") {
    await loadChatMembers(chatId).catch(() => []);
  }
  await loadMessages(chatId);
  await markChatRead(chatId);
  renderChatList();
  renderMessages(chatId);
  renderReplyBar();
  if (window.innerWidth <= 768) document.body.classList.add("mobile-chat-open");
}

async function submitMessage() {
  const text = String(el.textInput.value || "").trim();
  const chat = findChatById(state.activeChatId);
  if (!text || !chat) return;

  const replyToMessageId = state.replyTarget && Number(state.replyTarget.chatId) === Number(chat.id)
    ? Number(state.replyTarget.messageId || 0)
    : 0;

  el.sendBtn.disabled = true;
  setStatus(el.appStatusBar, chat.type === "private" ? "Шифрую сообщение..." : "Отправляю сообщение...");

  try {
    await sendMessageToChat(chat, text, { replyToMessageId });
    el.textInput.value = "";
    clearReplyTarget(chat.id);
    clearSelectedMessage();
    await sendTypingState(false, chat.id).catch(() => {});
    setStatus(el.appStatusBar, "Сообщение отправлено.", "success");
    renderTypingBar();
    renderMessages(chat.id);
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  } finally {
    el.sendBtn.disabled = false;
  }
}

function renderMessages(chatId) {
  clearBodyModes();
  const chat = findChatById(chatId);
  const messages = state.messagesByChatId.get(Number(chatId)) || [];

  if (!chat) {
    updateHeader(null);
    renderPinnedBar(null);
    renderEmptyMessageState("Откройте диалог слева. Этот слой уже работает на новом ядре v2.");
    renderTypingBar();
    renderReplyBar();
    return;
  }

  updateHeader(chat);
  renderPinnedBar(chat);
  el.messages.innerHTML = "";

  if (!messages.length) {
    renderEmptyMessageState(chat.type === "private"
      ? "Диалог создан. Отправьте первое сообщение, оно будет зашифровано до отправки."
      : "Чат создан. Здесь будут появляться сообщения и системные события.");
    renderTypingBar();
    renderReplyBar();
    return;
  }

  messages.forEach((message) => {
    if (message.kind === "system") {
      const node = document.createElement("div");
      node.className = "message system";
      node.dataset.messageId = String(message.id);
      const content = document.createElement("div");
      content.className = "system-content";
      content.textContent = message.text;
      node.appendChild(content);
      el.messages.appendChild(node);
      return;
    }

    const mine = Number(message.senderId) === Number(state.me?.id || 0);
    const node = document.createElement("div");
    const isSelected = Number(state.selectedMessageChatId || 0) === Number(chat.id) &&
      Number(state.selectedMessageId || 0) === Number(message.id);
    node.className = `message ${mine ? "out" : "in"}${isSelected ? " active" : ""}`;
    node.dataset.messageId = String(message.id);
    node.title = "Нажмите, чтобы открыть действия";
    node.addEventListener("click", () => {
      toggleSelectedMessage(chat.id, message.id);
      renderMessages(chat.id);
    });

    if (!mine && chat.type !== "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(getUserLikeById(message.senderId));
      node.appendChild(sender);
    } else if (!mine && chat.type === "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(chat.peer);
      node.appendChild(sender);
    }

    if (message.forwardedFromMessageId || message.forwardedFromUserId) {
      const forward = document.createElement("div");
      forward.className = "forward-preview";

      const forwardLabel = document.createElement("div");
      forwardLabel.className = "forward-preview-label";
      forwardLabel.textContent = "Переслано";

      const forwardText = document.createElement("div");
      forwardText.className = "forward-preview-text";
      const forwardedUser = getUserLikeById(message.forwardedFromUserId);
      forwardText.textContent = forwardedUser ? displayName(forwardedUser) : "Неизвестный источник";

      forward.append(forwardLabel, forwardText);
      node.appendChild(forward);
    }

    if (message.replyToMessageId) {
      const preview = buildReplyPreview(chat.id, message.replyToMessageId);
      const reply = document.createElement("div");
      reply.className = "reply-preview";

      const replyLabel = document.createElement("div");
      replyLabel.className = "reply-preview-label";
      replyLabel.textContent = preview.label;

      const replyText = document.createElement("div");
      replyText.className = "reply-preview-text";
      replyText.textContent = preview.text;

      reply.append(replyLabel, replyText);
      node.appendChild(reply);
    }

    const content = document.createElement("div");
    content.className = "content";
    content.textContent = message.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = mine && chat.type === "private"
      ? `${formatTime(message.createdAt)} • ${message.isSeen ? "прочитано" : "отправлено"}`
      : formatTime(message.createdAt);

    node.append(content, meta);

    if (isSelected) {
      const actions = document.createElement("div");
      actions.className = "message-actions";

      const replyBtn = document.createElement("button");
      replyBtn.type = "button";
      replyBtn.className = "message-action-btn";
      replyBtn.textContent = "Ответить";
      replyBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        setReplyTarget(chat.id, message.id);
        el.textInput?.focus();
      });
      actions.appendChild(replyBtn);

      const forwardBtn = document.createElement("button");
      forwardBtn.type = "button";
      forwardBtn.className = "message-action-btn";
      forwardBtn.textContent = "Переслать";
      forwardBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        openForwardModal(chat.id, message.id);
      });
      actions.appendChild(forwardBtn);

      if (canPinMessage(chat, message)) {
        const pinBtn = document.createElement("button");
        pinBtn.type = "button";
        pinBtn.className = "message-action-btn";
        pinBtn.textContent = isMessagePinned(chat.id, message.id) ? "Открепить" : "Закрепить";
        pinBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          togglePinnedMessage(chat.id, message.id).catch(() => {});
        });
        actions.appendChild(pinBtn);
      }

      node.appendChild(actions);
    }

    el.messages.appendChild(node);
  });

  if (!state.selectedMessageId || Number(state.selectedMessageChatId || 0) !== Number(chat.id)) {
    el.messages.scrollTop = el.messages.scrollHeight;
  }
  renderTypingBar();
  renderReplyBar();
}

function renderChatList() {
  ensureMessengerMetaState();
  const query = String(el.userSearchInput.value || "").trim().toLowerCase();
  el.chatListContent.innerHTML = "";

  if (state.activeTab !== "chats") {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = state.activeTab === "calls"
      ? "Раздел звонков вынесен в центральную панель."
      : "Раздел новостей вынесен в центральную панель.";
    el.chatListContent.appendChild(box);
    return;
  }

  const existingPeerIds = new Set(
    state.chats
      .filter((chat) => chat.type === "private" && chat.peer?.id)
      .map((chat) => Number(chat.peer.id))
  );
  const filteredChats = state.chats.filter((chat) => {
    const preview = (state.messagesByChatId.get(Number(chat.id)) || []).at(-1)?.text || chat.lastPreviewText || "";
    return !query || getChatTitle(chat).toLowerCase().includes(query) || preview.toLowerCase().includes(query);
  });
  const filteredUsers = state.users.filter((user) => !existingPeerIds.has(Number(user.id)) && (!query || displayName(user).toLowerCase().includes(query)));

  const addItem = ({ title, subtitle, active = false, online = false, unreadCount = 0, onClick }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `chatItem ${active ? "active" : ""}`;
    button.innerHTML = `
      <div class="avatar">${shortName(title)}</div>
      <div class="info">
        <div class="name">${title}</div>
        <div class="last-message">${subtitle}</div>
      </div>
      ${unreadCount > 0 ? `<div class="chat-unread-badge">${unreadCount > 99 ? "99+" : unreadCount}</div>` : ""}
      <div class="chat-presence-dot ${online ? "online" : ""}"></div>
    `;
    button.addEventListener("click", onClick);
    el.chatListContent.appendChild(button);
  };

  filteredChats.forEach((chat) => {
    const messages = state.messagesByChatId.get(Number(chat.id)) || [];
    const lastMessage = messages[messages.length - 1];
    const activeSession = chat.type === "group" ? getActiveCallSession(chat.id) : null;
    const typingUserIds = pruneTypingUsers(chat.id);
    const typingText = typingUserIds.length
      ? (chat.type === "private"
        ? `${displayName(chat.peer)} печатает...`
        : `${displayName(getUserLikeById(typingUserIds[0]))}${typingUserIds.length > 1 ? ` и ещё ${typingUserIds.length - 1}` : ""} печатает...`)
      : "";
    const callSuffix = activeSession?.callId
      ? ` • ${activeSession.callType === "video" ? "идёт видеозвонок" : "идёт звонок"}`
      : "";
    const subtitleBase = typingText || lastMessage?.text || chat.lastPreviewText || (chat.type === "private" ? "Сквозное шифрование активно" : (chat.type === "channel" ? "Канал" : "Группа"));
    const unreadCount = Number(chat.id) === Number(state.activeChatId) ? 0 : getUnreadCount(chat.id);

    addItem({
      title: getChatTitle(chat),
      subtitle: `${subtitleBase}${typingText ? "" : callSuffix}`,
      active: Number(chat.id) === Number(state.activeChatId),
      online: chat.type === "private"
        ? state.onlineUserIds.has(Number(chat.peer?.id || 0))
        : Boolean(activeSession?.callId),
      unreadCount,
      onClick: () => openChat(chat.id)
    });
  });

  filteredUsers.forEach((user) => {
    addItem({
      title: displayName(user),
      subtitle: user.tag ? `@${user.tag}` : "Откройте защищённый диалог",
      online: state.onlineUserIds.has(Number(user.id)),
      unreadCount: 0,
      onClick: () => createOrOpenPrivateChat(user.id)
    });
  });

  if (!el.chatListContent.children.length) {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = query ? "Ничего не найдено." : "Пока нет чатов. Выберите пользователя ниже или создайте группу.";
    el.chatListContent.appendChild(box);
  }
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    loadActiveCallSessions().catch(() => {});
    setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      loadActiveCallSessions().catch(() => {});
      if (state.call.active && state.call.isGroup && state.call.chatId && state.call.callId) {
        notifyGroupJoin().catch(() => {});
        for (const peer of getCallPeers()) {
          if (["disconnected", "reconnecting"].includes(String(peer.status || ""))) {
            schedulePeerReconnect(peer.userId, { immediate: true });
          }
        }
      }
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderTypingBar();
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      state.chatMembersByChatId.delete(Number(payload.chat.id));
      upsertChat(payload.chat);
      renderChatList();
      if (Number(payload.chat.id) === Number(state.activeChatId) && state.activeTab === "chats") {
        renderMessages(payload.chat.id);
      } else {
        updateHeader(findChatById(state.activeChatId));
      }
      renderTypingBar();
      return;
    }

    if (payload.type === "typing") {
      setTypingUser(payload.chatId, payload.fromUserId, payload.isTyping);
      renderChatList();
      if (Number(payload.chatId) === Number(state.activeChatId)) renderTypingBar();
      return;
    }

    if (payload.type === "chat_read") {
      applyChatReadEvent(payload.chatId, payload.userId, payload.lastReadMessageId);
      if (Number(payload.chatId) === Number(state.activeChatId) && state.activeTab === "chats") {
        renderMessages(payload.chatId);
      }
      return;
    }

    if (payload.type === "call_presence") {
      if (payload.session) setActiveCallSession(payload.session);
      else clearActiveCallSession(payload.chatId);

      if (state.call.active && state.call.isGroup && Number(payload.chatId) === Number(state.call.chatId)) {
        if (payload.session?.callId === state.call.callId) {
          state.call.memberIds = (payload.session.participantIds || [])
            .map((id) => Number(id))
            .filter((id) => id && Number(id) !== Number(state.me?.id));
        } else if (!payload.session) {
          cleanupCall({ sendHangup: false, reason: "Групповой звонок завершён." }).catch(() => {});
        }
      }

      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "message" && payload.message) {
      const resolved = payload.message.kind === "system" || payload.message.kind === "plain"
        ? payload.message
        : await decryptMessage(payload.message).catch(() => ({
          ...payload.message,
          text: "[Не удалось расшифровать сообщение]"
        }));

      const chatId = Number(resolved.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(resolved);
      state.messagesByChatId.set(chatId, list);
      setTypingUser(chatId, resolved.senderId, false);
      const isOwn = Number(resolved.senderId) === Number(state.me?.id || 0);
      const isActive = Number(state.activeChatId) === chatId && state.activeTab === "chats";
      const chat = findChatById(chatId);
      if (chat) {
        const nextUnread = isOwn || isActive ? 0 : getUnreadCount(chatId) + (resolved.kind === "system" ? 0 : 1);
        upsertChat({
          ...chat,
          lastMessageAt: resolved.createdAt,
          lastPreviewText: resolved.text || "",
          unreadCount: nextUnread
        });
      }

      if (isActive) {
        renderMessages(chatId);
        markChatRead(chatId).catch(() => {});
      }
      renderChatList();
      renderTypingBar();
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "Не удалось отправить действие на сервер.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...", "error");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

if (el.textInput && !el.textInput.dataset.typingBound) {
  el.textInput.dataset.typingBound = "1";
  el.textInput.addEventListener("input", () => {
    handleComposerInput().catch(() => {});
  });
  el.textInput.addEventListener("blur", () => {
    const chatId = Number(state.typingCompose?.chatId || state.activeChatId || 0);
    if (chatId) sendTypingState(false, chatId).catch(() => {});
  });
}

window.setInterval(() => {
  renderTypingBar();
}, 1000);

function ensureMessengerMetaState() {
  if (!(state.unreadCountsByChatId instanceof Map)) state.unreadCountsByChatId = new Map();
  if (!(state.typingUsersByChatId instanceof Map)) state.typingUsersByChatId = new Map();
  if (!state.typingCompose || typeof state.typingCompose !== "object") {
    state.typingCompose = { chatId: 0, active: false, idleTimer: 0 };
  }
  if (!("replyTarget" in state)) state.replyTarget = null;
}

function getUnreadCount(chatId) {
  ensureMessengerMetaState();
  const normalizedChatId = Number(chatId || 0);
  if (!normalizedChatId) return 0;

  // The initial /api/bootstrap payload already contains unreadCount.
  // Keep using the live map when it has a value, but fall back to the
  // chat object so unread badges are shown immediately after login/reload.
  const mapValue = state.unreadCountsByChatId.get(normalizedChatId);
  if (mapValue != null) return Math.max(0, Number(mapValue || 0));

  const chat = findChatById(normalizedChatId);
  return Math.max(0, Number(chat?.unreadCount || 0));
}

function setUnreadCount(chatId, count) {
  ensureMessengerMetaState();
  const normalizedChatId = Number(chatId || 0);
  const normalizedCount = Math.max(0, Number(count || 0));
  if (!normalizedChatId) return;
  if (normalizedCount > 0) state.unreadCountsByChatId.set(normalizedChatId, normalizedCount);
  else state.unreadCountsByChatId.delete(normalizedChatId);
  const chat = findChatById(normalizedChatId);
  if (chat) chat.unreadCount = normalizedCount;
}

function getMessageTextPreview(message) {
  if (!message) return "";
  const text = String(message.text || "").trim();
  return text.length > 90 ? `${text.slice(0, 90)}...` : text;
}

function findMessageInChat(chatId, messageId) {
  const messages = state.messagesByChatId.get(Number(chatId)) || [];
  return messages.find((message) => Number(message.id) === Number(messageId)) || null;
}

function buildReplyPreview(chatId, replyToMessageId) {
  const source = findMessageInChat(chatId, replyToMessageId);
  if (!source) {
    return {
      label: "Ответ",
      text: "Исходное сообщение не найдено"
    };
  }
  return {
    label: Number(source.senderId) === Number(state.me?.id || 0)
      ? "Вы"
      : displayName(getUserLikeById(source.senderId)),
    text: source.kind === "system" ? String(source.text || "Системное событие") : getMessageTextPreview(source)
  };
}

function setReplyTarget(chatId, messageId) {
  const message = findMessageInChat(chatId, messageId);
  if (!message || message.kind === "system") return;
  state.replyTarget = {
    chatId: Number(chatId),
    messageId: Number(messageId)
  };
  renderReplyBar();
}

function clearReplyTarget(chatId = null) {
  if (!state.replyTarget) return;
  if (chatId != null && Number(state.replyTarget.chatId) !== Number(chatId)) return;
  state.replyTarget = null;
  renderReplyBar();
}

function renderReplyBar() {
  const chatId = Number(state.activeChatId || 0);
  if (!state.replyTarget || Number(state.replyTarget.chatId) !== chatId) {
    el.replyBar?.classList.add("hidden");
    if (el.replyBarText) el.replyBarText.textContent = "";
    return;
  }
  const preview = buildReplyPreview(chatId, state.replyTarget.messageId);
  if (el.replyBarText) el.replyBarText.textContent = `${preview.label}: ${preview.text}`;
  el.replyBar?.classList.remove("hidden");
}

async function markChatRead(chatId) {
  const normalizedChatId = Number(chatId || 0);
  if (!normalizedChatId || !state.token) return;
  try {
    const payload = await api(`/api/chats/${normalizedChatId}/read`, { method: "POST" });
    if (payload.chat) upsertChat(payload.chat);
    setUnreadCount(normalizedChatId, 0);
  } catch {
    // ignore read sync failures
  }
}

function upsertChat(chat) {
  if (!chat) return;
  ensureMessengerMetaState();
  const normalized = {
    ...chat,
    unreadCount: Math.max(0, Number((chat.unreadCount ?? getUnreadCount(chat.id)) || 0)),
    lastMessageAt: Number(chat.lastMessageAt || chat.createdAt || Date.now())
  };
  setUnreadCount(normalized.id, normalized.unreadCount);
  const index = state.chats.findIndex((item) => Number(item.id) === Number(normalized.id));
  if (index >= 0) state.chats[index] = { ...state.chats[index], ...normalized };
  else state.chats.unshift(normalized);
  state.chats.sort((a, b) => Number(b.lastMessageAt || 0) - Number(a.lastMessageAt || 0));
}

async function loadMessages(chatId) {
  const payload = await api(`/api/chats/${chatId}/messages`);
  const resolved = [];
  for (const message of payload.messages || []) {
    if (message.kind === "system" || message.kind === "plain") {
      resolved.push(message);
      continue;
    }
    try {
      resolved.push(await decryptMessage(message));
    } catch {
      resolved.push({ ...message, text: "[Не удалось расшифровать сообщение]" });
    }
  }
  state.messagesByChatId.set(Number(chatId), resolved);
}

async function openChat(chatId) {
  ensureMessengerMetaState();
  const normalizedChatId = Number(chatId);
  if (state.replyTarget && Number(state.replyTarget.chatId) !== normalizedChatId) {
    clearReplyTarget();
  }
  state.activeChatId = normalizedChatId;
  setActiveTab("chats");
  const chat = findChatById(chatId);
  if (chat && chat.type !== "private") {
    await loadChatMembers(chatId).catch(() => []);
  }
  await loadMessages(chatId);
  await markChatRead(chatId);
  renderChatList();
  renderMessages(chatId);
  renderReplyBar();
  if (window.innerWidth <= 768) document.body.classList.add("mobile-chat-open");
}

async function submitMessage() {
  const text = String(el.textInput.value || "").trim();
  const chat = findChatById(state.activeChatId);
  if (!text || !chat) return;

  if (!state.socket || state.socket.readyState !== WebSocket.OPEN) {
    setStatus(el.appStatusBar, "Соединение с сервером ещё не готово.", "error");
    return;
  }

  const replyToMessageId = state.replyTarget && Number(state.replyTarget.chatId) === Number(chat.id)
    ? Number(state.replyTarget.messageId || 0)
    : 0;

  el.sendBtn.disabled = true;
  setStatus(el.appStatusBar, chat.type === "private" ? "Шифрую сообщение..." : "Отправляю сообщение...");

  try {
    if (chat.type === "private") {
      const encrypted = await encryptTextForChat(text, chat);
      state.socket.send(JSON.stringify({ type: "message", chatId: chat.id, replyToMessageId, ...encrypted }));
    } else {
      const members = await loadChatMembers(chat.id);
      const encrypted = await encryptTextForGroupChat(text, members);
      state.socket.send(JSON.stringify({ type: "message", chatId: chat.id, replyToMessageId, ...encrypted }));
    }
    el.textInput.value = "";
    clearReplyTarget(chat.id);
    await sendTypingState(false, chat.id).catch(() => {});
    setStatus(el.appStatusBar, "Сообщение отправлено.", "success");
    renderTypingBar();
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  } finally {
    el.sendBtn.disabled = false;
  }
}

function renderMessages(chatId) {
  clearBodyModes();
  const chat = findChatById(chatId);
  const messages = state.messagesByChatId.get(Number(chatId)) || [];

  if (!chat) {
    updateHeader(null);
    renderEmptyMessageState("Откройте диалог слева. Этот слой уже работает на новом ядре v2.");
    renderTypingBar();
    renderReplyBar();
    return;
  }

  updateHeader(chat);
  el.messages.innerHTML = "";

  if (!messages.length) {
    renderEmptyMessageState(chat.type === "private"
      ? "Диалог создан. Отправьте первое сообщение, оно будет зашифровано до отправки."
      : "Чат создан. Здесь будут появляться сообщения и системные события.");
    renderTypingBar();
    renderReplyBar();
    return;
  }

  messages.forEach((message) => {
    if (message.kind === "system") {
      const node = document.createElement("div");
      node.className = "message system";
      const content = document.createElement("div");
      content.className = "system-content";
      content.textContent = message.text;
      node.appendChild(content);
      el.messages.appendChild(node);
      return;
    }

    const mine = Number(message.senderId) === Number(state.me?.id || 0);
    const node = document.createElement("div");
    node.className = `message ${mine ? "out" : "in"}`;
    node.title = "Нажмите, чтобы ответить";
    node.addEventListener("click", () => {
      setReplyTarget(chat.id, message.id);
      el.textInput?.focus();
    });

    if (!mine && chat.type !== "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(getUserLikeById(message.senderId));
      node.appendChild(sender);
    } else if (!mine && chat.type === "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(chat.peer);
      node.appendChild(sender);
    }

    if (message.replyToMessageId) {
      const preview = buildReplyPreview(chat.id, message.replyToMessageId);
      const reply = document.createElement("div");
      reply.className = "reply-preview";

      const replyLabel = document.createElement("div");
      replyLabel.className = "reply-preview-label";
      replyLabel.textContent = preview.label;

      const replyText = document.createElement("div");
      replyText.className = "reply-preview-text";
      replyText.textContent = preview.text;

      reply.append(replyLabel, replyText);
      node.appendChild(reply);
    }

    const content = document.createElement("div");
    content.className = "content";
    content.textContent = message.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = formatTime(message.createdAt);

    node.append(content, meta);
    el.messages.appendChild(node);
  });

  el.messages.scrollTop = el.messages.scrollHeight;
  renderTypingBar();
  renderReplyBar();
}

function renderChatList() {
  ensureMessengerMetaState();
  const query = String(el.userSearchInput.value || "").trim().toLowerCase();
  el.chatListContent.innerHTML = "";

  if (state.activeTab !== "chats") {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = state.activeTab === "calls"
      ? "Раздел звонков вынесен в центральную панель."
      : "Раздел новостей вынесен в центральную панель.";
    el.chatListContent.appendChild(box);
    return;
  }

  const existingPeerIds = new Set(
    state.chats
      .filter((chat) => chat.type === "private" && chat.peer?.id)
      .map((chat) => Number(chat.peer.id))
  );
  const filteredChats = state.chats.filter((chat) => {
    const preview = (state.messagesByChatId.get(Number(chat.id)) || []).at(-1)?.text || chat.lastPreviewText || "";
    return !query || getChatTitle(chat).toLowerCase().includes(query) || preview.toLowerCase().includes(query);
  });
  const filteredUsers = state.users.filter((user) => !existingPeerIds.has(Number(user.id)) && (!query || displayName(user).toLowerCase().includes(query)));

  const addItem = ({ title, subtitle, active = false, online = false, unreadCount = 0, onClick }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `chatItem ${active ? "active" : ""}`;
    button.innerHTML = `
      <div class="avatar">${shortName(title)}</div>
      <div class="info">
        <div class="name">${title}</div>
        <div class="last-message">${subtitle}</div>
      </div>
      ${unreadCount > 0 ? `<div class="chat-unread-badge">${unreadCount > 99 ? "99+" : unreadCount}</div>` : ""}
      <div class="chat-presence-dot ${online ? "online" : ""}"></div>
    `;
    button.addEventListener("click", onClick);
    el.chatListContent.appendChild(button);
  };

  filteredChats.forEach((chat) => {
    const messages = state.messagesByChatId.get(Number(chat.id)) || [];
    const lastMessage = messages[messages.length - 1];
    const activeSession = chat.type === "group" ? getActiveCallSession(chat.id) : null;
    const typingUserIds = pruneTypingUsers(chat.id);
    const typingText = typingUserIds.length
      ? (chat.type === "private"
        ? `${displayName(chat.peer)} печатает...`
        : `${displayName(getUserLikeById(typingUserIds[0]))}${typingUserIds.length > 1 ? ` и ещё ${typingUserIds.length - 1}` : ""} печатает...`)
      : "";
    const callSuffix = activeSession?.callId
      ? ` • ${activeSession.callType === "video" ? "идёт видеозвонок" : "идёт звонок"}`
      : "";
    const subtitleBase = typingText || lastMessage?.text || chat.lastPreviewText || (chat.type === "private" ? "Сквозное шифрование активно" : (chat.type === "channel" ? "Канал" : "Группа"));
    const unreadCount = Number(chat.id) === Number(state.activeChatId) ? 0 : getUnreadCount(chat.id);

    addItem({
      title: getChatTitle(chat),
      subtitle: `${subtitleBase}${typingText ? "" : callSuffix}`,
      active: Number(chat.id) === Number(state.activeChatId),
      online: chat.type === "private"
        ? state.onlineUserIds.has(Number(chat.peer?.id || 0))
        : Boolean(activeSession?.callId),
      unreadCount,
      onClick: () => openChat(chat.id)
    });
  });

  filteredUsers.forEach((user) => {
    addItem({
      title: displayName(user),
      subtitle: user.tag ? `@${user.tag}` : "Откройте защищённый диалог",
      online: state.onlineUserIds.has(Number(user.id)),
      unreadCount: 0,
      onClick: () => createOrOpenPrivateChat(user.id)
    });
  });

  if (!el.chatListContent.children.length) {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = query ? "Ничего не найдено." : "Пока нет чатов. Выберите пользователя ниже или создайте группу.";
    el.chatListContent.appendChild(box);
  }
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    loadActiveCallSessions().catch(() => {});
    setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      loadActiveCallSessions().catch(() => {});
      if (state.call.active && state.call.isGroup && state.call.chatId && state.call.callId) {
        notifyGroupJoin().catch(() => {});
        for (const peer of getCallPeers()) {
          if (["disconnected", "reconnecting"].includes(String(peer.status || ""))) {
            schedulePeerReconnect(peer.userId, { immediate: true });
          }
        }
      }
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderTypingBar();
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      state.chatMembersByChatId.delete(Number(payload.chat.id));
      upsertChat(payload.chat);
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderTypingBar();
      return;
    }

    if (payload.type === "typing") {
      setTypingUser(payload.chatId, payload.fromUserId, payload.isTyping);
      renderChatList();
      if (Number(payload.chatId) === Number(state.activeChatId)) renderTypingBar();
      return;
    }

    if (payload.type === "call_presence") {
      if (payload.session) setActiveCallSession(payload.session);
      else clearActiveCallSession(payload.chatId);

      if (state.call.active && state.call.isGroup && Number(payload.chatId) === Number(state.call.chatId)) {
        if (payload.session?.callId === state.call.callId) {
          state.call.memberIds = (payload.session.participantIds || [])
            .map((id) => Number(id))
            .filter((id) => id && Number(id) !== Number(state.me?.id));
        } else if (!payload.session) {
          cleanupCall({ sendHangup: false, reason: "Групповой звонок завершён." }).catch(() => {});
        }
      }

      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "message" && payload.message) {
      const resolved = payload.message.kind === "system" || payload.message.kind === "plain"
        ? payload.message
        : await decryptMessage(payload.message).catch(() => ({
          ...payload.message,
          text: "[Не удалось расшифровать сообщение]"
        }));

      const chatId = Number(resolved.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(resolved);
      state.messagesByChatId.set(chatId, list);
      setTypingUser(chatId, resolved.senderId, false);
      const isOwn = Number(resolved.senderId) === Number(state.me?.id || 0);
      const isActive = Number(state.activeChatId) === chatId && state.activeTab === "chats";
      const chat = findChatById(chatId);
      if (chat) {
        const nextUnread = isOwn || isActive ? 0 : getUnreadCount(chatId) + (resolved.kind === "system" ? 0 : 1);
        upsertChat({
          ...chat,
          lastMessageAt: resolved.createdAt,
          lastPreviewText: resolved.text || "",
          unreadCount: nextUnread
        });
      }

      if (isActive) {
        renderMessages(chatId);
        markChatRead(chatId).catch(() => {});
      }
      renderChatList();
      renderTypingBar();
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "Не удалось отправить действие на сервер.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...", "error");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

if (el.replyBarCloseBtn && !el.replyBarCloseBtn.dataset.bound) {
  el.replyBarCloseBtn.dataset.bound = "1";
  el.replyBarCloseBtn.addEventListener("click", () => clearReplyTarget());
}

function applyChatReadEvent(chatId, userId, lastReadMessageId) {
  const chat = findChatById(chatId);
  if (!chat || chat.type !== "private") return;
  if (Number(userId || 0) === Number(state.me?.id || 0)) return;

  const messages = state.messagesByChatId.get(Number(chatId)) || [];
  let changed = false;
  for (const message of messages) {
    if (Number(message.senderId || 0) !== Number(state.me?.id || 0)) continue;
    if (Number(message.id || 0) > Number(lastReadMessageId || 0)) continue;
    if (message.isSeen) continue;
    message.isSeen = true;
    changed = true;
  }
  if (changed) {
    state.messagesByChatId.set(Number(chatId), messages);
  }
}

function renderMessages(chatId) {
  clearBodyModes();
  const chat = findChatById(chatId);
  const messages = state.messagesByChatId.get(Number(chatId)) || [];

  if (!chat) {
    updateHeader(null);
    renderEmptyMessageState("Откройте диалог слева. Этот слой уже работает на новом ядре v2.");
    renderTypingBar();
    renderReplyBar();
    return;
  }

  updateHeader(chat);
  el.messages.innerHTML = "";

  if (!messages.length) {
    renderEmptyMessageState(chat.type === "private"
      ? "Диалог создан. Отправьте первое сообщение, оно будет зашифровано до отправки."
      : "Чат создан. Здесь будут появляться сообщения и системные события.");
    renderTypingBar();
    renderReplyBar();
    return;
  }

  messages.forEach((message) => {
    if (message.kind === "system") {
      const node = document.createElement("div");
      node.className = "message system";
      const content = document.createElement("div");
      content.className = "system-content";
      content.textContent = message.text;
      node.appendChild(content);
      el.messages.appendChild(node);
      return;
    }

    const mine = Number(message.senderId) === Number(state.me?.id || 0);
    const node = document.createElement("div");
    node.className = `message ${mine ? "out" : "in"}`;
    node.title = "Нажмите, чтобы ответить";
    node.addEventListener("click", () => {
      setReplyTarget(chat.id, message.id);
      el.textInput?.focus();
    });

    if (!mine && chat.type !== "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(getUserLikeById(message.senderId));
      node.appendChild(sender);
    } else if (!mine && chat.type === "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(chat.peer);
      node.appendChild(sender);
    }

    if (message.replyToMessageId) {
      const preview = buildReplyPreview(chat.id, message.replyToMessageId);
      const reply = document.createElement("div");
      reply.className = "reply-preview";

      const replyLabel = document.createElement("div");
      replyLabel.className = "reply-preview-label";
      replyLabel.textContent = preview.label;

      const replyText = document.createElement("div");
      replyText.className = "reply-preview-text";
      replyText.textContent = preview.text;

      reply.append(replyLabel, replyText);
      node.appendChild(reply);
    }

    const content = document.createElement("div");
    content.className = "content";
    content.textContent = message.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = mine && chat.type === "private"
      ? `${formatTime(message.createdAt)} • ${message.isSeen ? "прочитано" : "отправлено"}`
      : formatTime(message.createdAt);

    node.append(content, meta);
    el.messages.appendChild(node);
  });

  el.messages.scrollTop = el.messages.scrollHeight;
  renderTypingBar();
  renderReplyBar();
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    loadActiveCallSessions().catch(() => {});
    setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      loadActiveCallSessions().catch(() => {});
      if (state.call.active && state.call.isGroup && state.call.chatId && state.call.callId) {
        notifyGroupJoin().catch(() => {});
        for (const peer of getCallPeers()) {
          if (["disconnected", "reconnecting"].includes(String(peer.status || ""))) {
            schedulePeerReconnect(peer.userId, { immediate: true });
          }
        }
      }
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderTypingBar();
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      state.chatMembersByChatId.delete(Number(payload.chat.id));
      upsertChat(payload.chat);
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderTypingBar();
      return;
    }

    if (payload.type === "typing") {
      setTypingUser(payload.chatId, payload.fromUserId, payload.isTyping);
      renderChatList();
      if (Number(payload.chatId) === Number(state.activeChatId)) renderTypingBar();
      return;
    }

    if (payload.type === "chat_read") {
      applyChatReadEvent(payload.chatId, payload.userId, payload.lastReadMessageId);
      if (Number(payload.chatId) === Number(state.activeChatId) && state.activeTab === "chats") {
        renderMessages(payload.chatId);
      }
      return;
    }

    if (payload.type === "call_presence") {
      if (payload.session) setActiveCallSession(payload.session);
      else clearActiveCallSession(payload.chatId);

      if (state.call.active && state.call.isGroup && Number(payload.chatId) === Number(state.call.chatId)) {
        if (payload.session?.callId === state.call.callId) {
          state.call.memberIds = (payload.session.participantIds || [])
            .map((id) => Number(id))
            .filter((id) => id && Number(id) !== Number(state.me?.id));
        } else if (!payload.session) {
          cleanupCall({ sendHangup: false, reason: "Групповой звонок завершён." }).catch(() => {});
        }
      }

      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "message" && payload.message) {
      const resolved = payload.message.kind === "system" || payload.message.kind === "plain"
        ? payload.message
        : await decryptMessage(payload.message).catch(() => ({
          ...payload.message,
          text: "[Не удалось расшифровать сообщение]"
        }));

      const chatId = Number(resolved.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(resolved);
      state.messagesByChatId.set(chatId, list);
      setTypingUser(chatId, resolved.senderId, false);
      const isOwn = Number(resolved.senderId) === Number(state.me?.id || 0);
      const isActive = Number(state.activeChatId) === chatId && state.activeTab === "chats";
      const chat = findChatById(chatId);
      if (chat) {
        const nextUnread = isOwn || isActive ? 0 : getUnreadCount(chatId) + (resolved.kind === "system" ? 0 : 1);
        upsertChat({
          ...chat,
          lastMessageAt: resolved.createdAt,
          lastPreviewText: resolved.text || "",
          unreadCount: nextUnread
        });
      }

      if (isActive) {
        renderMessages(chatId);
        markChatRead(chatId).catch(() => {});
      }
      renderChatList();
      renderTypingBar();
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "Не удалось отправить действие на сервер.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...", "error");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

function getOwnCallMediaState() {
  const audioTrack = state.call.localStream?.getAudioTracks?.()[0] || null;
  const videoTrack = state.call.localStream?.getVideoTracks?.()[0] || null;
  return {
    micEnabled: Boolean(audioTrack ? audioTrack.enabled : state.call.micEnabled),
    cameraEnabled: state.call.callType === "video"
      ? Boolean(state.call.screenStream || (videoTrack ? videoTrack.enabled : state.call.cameraEnabled))
      : false,
    screenSharing: Boolean(state.call.screenStream)
  };
}

function applyPeerMediaState(peerUserId, mediaState = {}) {
  const peer = getCallPeerState(peerUserId, true);
  if (!peer) return;
  if (typeof mediaState.micEnabled === "boolean") peer.micEnabled = mediaState.micEnabled;
  if (typeof mediaState.cameraEnabled === "boolean") peer.cameraEnabled = mediaState.cameraEnabled;
  if (typeof mediaState.screenSharing === "boolean") peer.screenSharing = mediaState.screenSharing;
}

async function sendMediaStateToPeer(peerUserId) {
  if (!state.call.active || !state.call.callId || !state.call.chatId) return;
  await sendCallSignal("media_state", {
    toUserId: Number(peerUserId),
    chatId: state.call.chatId,
    callId: state.call.callId,
    callType: state.call.callType,
    payload: getOwnCallMediaState()
  });
}

async function broadcastOwnMediaState(targetUserIds = null) {
  if (!state.call.active) return;
  const targets = Array.isArray(targetUserIds)
    ? targetUserIds.map((id) => Number(id)).filter(Boolean)
    : (state.call.isGroup
      ? getCallParticipantIds().filter((userId) => Number(userId) !== Number(state.me?.id))
      : [Number(state.call.peerUserId || 0)].filter(Boolean));
  await Promise.all(targets.map((userId) => sendMediaStateToPeer(userId).catch(() => {})));
}

async function sendOfferToPeer(peerUserId) {
  const peer = createPeerConnectionForUser(peerUserId);
  if (!peer?.pc || peer.makingOffer) return;
  if (peer.pc.signalingState !== "stable") return;

  peer.makingOffer = true;
  peer.status = "ringing";
  try {
    const offer = await peer.pc.createOffer();
    await peer.pc.setLocalDescription(offer);
    await sendCallSignal("offer", {
      toUserId: Number(peerUserId),
      chatId: state.call.chatId,
      callId: state.call.callId,
      callType: state.call.callType,
      payload: peer.pc.localDescription
    });
    await sendMediaStateToPeer(peerUserId).catch(() => {});
  } finally {
    peer.makingOffer = false;
    renderCallRemoteMedia();
  }
}

async function answerOfferFromPeer(signal) {
  const peer = createPeerConnectionForUser(signal.fromUserId);
  await peer.pc.setRemoteDescription(new RTCSessionDescription(signal.payload));
  await flushPeerPendingCandidates(signal.fromUserId);
  const answer = await peer.pc.createAnswer();
  await peer.pc.setLocalDescription(answer);
  peer.status = "connecting";
  await sendCallSignal("answer", {
    toUserId: Number(signal.fromUserId),
    chatId: state.call.chatId,
    callId: state.call.callId,
    callType: state.call.callType,
    payload: peer.pc.localDescription
  });
  await sendMediaStateToPeer(signal.fromUserId).catch(() => {});
}

async function handleCallSignal(signal) {
  if (!signal?.event) return;

  if (signal.event === "media_state") {
    if (!state.call.active || !state.call.isGroup) return;
    if (String(signal.callId || "") !== String(state.call.callId || "")) return;
    if (Number(signal.chatId || 0) !== Number(state.call.chatId || 0)) return;
    try {
      const mediaState = await decryptEnvelopePayload(signal.payload);
      applyPeerMediaState(signal.fromUserId, mediaState || {});
      renderCallRemoteMedia();
      renderCallsPlaceholder();
    } catch {
      // ignore malformed media state payloads
    }
    return;
  }

  const chat = findChatById(signal.chatId);
  const isGroupSignal = chat?.type === "group";

  if (signal.event === "join") {
    if (!state.call.active || !state.call.isGroup) return;
    if (signal.callId !== state.call.callId || Number(signal.chatId) !== Number(state.call.chatId)) return;
    if (getCallPeerState(signal.fromUserId)?.pc) return;
    await sendOfferToPeer(signal.fromUserId).catch(() => {});
    return;
  }

  if (signal.event === "offer") {
    if (state.call.active && signal.callId !== state.call.callId) {
      await sendCallSignal("decline", {
        toUserId: Number(signal.fromUserId),
        chatId: Number(signal.chatId),
        callId: signal.callId,
        callType: signal.callType,
        payload: null
      }).catch(() => {});
      return;
    }

    try {
      const offer = await decryptEnvelopePayload(signal.payload);
      const prepared = { ...signal, payload: offer, receivedAt: Date.now() };

      if (!state.call.active) {
        ensureCallStateShape();
        state.call.pendingOffersByUserId[String(Number(signal.fromUserId))] = prepared;
        if (!state.call.pendingOffer) {
          state.call.pendingOffer = prepared;
          state.call.isGroup = Boolean(isGroupSignal);
          setCallUi("incoming", isGroupSignal
            ? `${displayName(getUserLikeById(signal.fromUserId))} приглашает в ${signal.callType === "video" ? "групповой видеозвонок" : "групповой звонок"}`
            : `${displayName(chat?.peer || getUserLikeById(signal.fromUserId))} звонит`, signal.callType);
          renderCallsPlaceholder();
        }
        return;
      }

      if (signal.callId !== state.call.callId || Number(signal.chatId) !== Number(state.call.chatId)) return;
      if (!state.call.isGroup) return;
      await answerOfferFromPeer(prepared);
      setCallUi("active", buildCallStatusText(), state.call.callType);
    } catch {
      setStatus(el.appStatusBar, "Не удалось обработать входящий звонок.", "error");
    }
    return;
  }

  if (signal.event === "candidate") {
    try {
      const candidate = await decryptEnvelopePayload(signal.payload);
      const peer = getCallPeerState(signal.fromUserId, true);
      if (!state.call.active || signal.callId !== state.call.callId) {
        ensureCallStateShape();
        const key = String(Number(signal.fromUserId));
        state.call.pendingCandidatesByUserId[key] = state.call.pendingCandidatesByUserId[key] || [];
        state.call.pendingCandidatesByUserId[key].push(candidate);
        return;
      }
      if (peer.pc?.remoteDescription) {
        await peer.pc.addIceCandidate(candidate);
      } else {
        peer.pendingCandidates.push(candidate);
      }
    } catch {
      // ignore malformed candidate payloads
    }
    return;
  }

  if (signal.event === "answer") {
    if (!state.call.active || signal.callId !== state.call.callId) return;
    try {
      const answer = await decryptEnvelopePayload(signal.payload);
      const peer = getCallPeerState(signal.fromUserId);
      if (!peer?.pc) return;
      await peer.pc.setRemoteDescription(new RTCSessionDescription(answer));
      await flushPeerPendingCandidates(signal.fromUserId);
      peer.status = "connecting";
      state.call.connecting = false;
      await sendMediaStateToPeer(signal.fromUserId).catch(() => {});
      setCallUi("active", buildCallStatusText(), state.call.callType);
    } catch {
      if (!state.call.isGroup) {
        await cleanupCall();
        setStatus(el.appStatusBar, "Не удалось завершить подключение звонка.", "error");
      }
    }
    return;
  }

  if (signal.event === "decline") {
    if (!state.call.active && !(state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId)) return;

    if (!state.call.isGroup) {
      const isCurrentCall = state.call.active && signal.callId === state.call.callId;
      const isPending = state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId;
      if (!isCurrentCall && !isPending) return;
      const pending = state.call.pendingOffer;
      if (pending && !state.call.active) {
        await recordCallLog({
          chatId: Number(pending.chatId),
          callId: pending.callId,
          peerUserId: Number(pending.fromUserId),
          callType: pending.callType,
          direction: "incoming",
          status: "missed",
          startedAt: pending.receivedAt || Date.now(),
          connectedAt: 0,
          endedAt: Date.now(),
          durationSec: 0
        }).catch(() => {});
      } else if (state.call.active) {
        await saveActiveCallLog({
          chatId: state.call.chatId,
          callId: state.call.callId,
          peerUserId: state.call.peerUserId,
          callType: state.call.callType,
          direction: state.call.direction,
          startedAt: state.call.startedAt,
          connectedAt: state.call.connectedAt,
          historySaved: false
        }, "declined");
      }
      resetCallState();
      setStatus(el.appStatusBar, "Собеседник отклонил звонок.", "error");
      return;
    }

    const peer = getCallPeerState(signal.fromUserId);
    if (peer) {
      peer.status = "declined";
      detachCallPeer(signal.fromUserId);
    }
    setCallUi("active", buildCallStatusText(), state.call.callType);
    return;
  }

  if (signal.event === "hangup") {
    if (!state.call.active && !(state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId)) return;

    if (!state.call.isGroup) {
      const isCurrentCall = state.call.active && signal.callId === state.call.callId;
      const isPending = state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId;
      if (!isCurrentCall && !isPending) return;
      const pending = state.call.pendingOffer;
      if (pending && !state.call.active) {
        await recordCallLog({
          chatId: Number(pending.chatId),
          callId: pending.callId,
          peerUserId: Number(pending.fromUserId),
          callType: pending.callType,
          direction: "incoming",
          status: "missed",
          startedAt: pending.receivedAt || Date.now(),
          connectedAt: 0,
          endedAt: Date.now(),
          durationSec: 0
        }).catch(() => {});
      } else if (state.call.active) {
        await saveActiveCallLog({
          chatId: state.call.chatId,
          callId: state.call.callId,
          peerUserId: state.call.peerUserId,
          callType: state.call.callType,
          direction: state.call.direction,
          startedAt: state.call.startedAt,
          connectedAt: state.call.connectedAt,
          historySaved: false
        }, state.call.connectedAt ? "completed" : "missed");
      }
      resetCallState();
      setStatus(el.appStatusBar, "Собеседник завершил звонок.", "success");
      return;
    }

    detachCallPeer(signal.fromUserId);
    setCallUi("active", buildCallStatusText(), state.call.callType);
  }
}

function toggleMic() {
  const track = state.call.localStream?.getAudioTracks?.()[0];
  if (!track) return;
  state.call.micEnabled = !state.call.micEnabled;
  track.enabled = state.call.micEnabled;
  syncCallControlButtons();
  broadcastOwnMediaState().catch(() => {});
}

function toggleCamera() {
  const track = state.call.localStream?.getVideoTracks?.()[0];
  if (!track) return;
  state.call.cameraEnabled = !state.call.cameraEnabled;
  track.enabled = state.call.cameraEnabled;
  syncCallControlButtons();
  broadcastOwnMediaState().catch(() => {});
}

async function toggleScreenShare() {
  const currentCallType = state.call.callType;
  if (currentCallType !== "video") return;
  const peers = getCallPeers();
  if (!peers.length) return;

  if (state.call.screenStream) {
    const cameraTrack = state.call.localStream?.getVideoTracks?.()[0] || null;
    for (const peer of peers) {
      const sender = peer.pc?.getSenders?.().find((item) => item.track?.kind === "video");
      if (sender && cameraTrack) await sender.replaceTrack(cameraTrack).catch(() => {});
    }
    try {
      state.call.screenStream.getTracks().forEach((track) => track.stop());
    } catch {
      // noop
    }
    state.call.screenStream = null;
    el.localVideo.srcObject = state.call.localStream;
    syncCallControlButtons();
    broadcastOwnMediaState().catch(() => {});
    renderCallRemoteMedia();
    return;
  }

  if (!navigator.mediaDevices?.getDisplayMedia) return;

  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const screenTrack = stream.getVideoTracks()[0];
    await Promise.all(peers.map(async (peer) => {
      const sender = peer.pc?.getSenders?.().find((item) => item.track?.kind === "video");
      if (sender && screenTrack) await sender.replaceTrack(screenTrack);
    }));
    state.call.screenStream = stream;
    el.localVideo.srcObject = stream;
    broadcastOwnMediaState().catch(() => {});
    screenTrack.addEventListener("ended", () => {
      if (state.call.screenStream === stream) toggleScreenShare().catch(() => {});
    }, { once: true });
    syncCallControlButtons();
    renderCallRemoteMedia();
  } catch {
    setStatus(el.appStatusBar, "Не удалось включить демонстрацию экрана.", "error");
  }
}

function renderCallRemoteMedia() {
  ensureCallStateShape();
  const peers = getCallPeers();

  if (!state.call.active && !state.call.pendingOffer) {
    clearCallMediaElements();
    return;
  }

  el.localVideo.srcObject = state.call.screenStream || state.call.localStream || null;

  if (!state.call.isGroup) {
    el.remoteVideo.classList.remove("hidden");
    el.callRemoteGrid.innerHTML = "";
    const peer = peers[0] || null;
    const remoteStream = peer?.remoteStream || null;
    el.remoteVideo.srcObject = remoteStream;
    el.remoteAudio.srcObject = remoteStream;
    return;
  }

  el.remoteVideo.srcObject = null;
  el.remoteAudio.srcObject = null;
  el.remoteVideo.classList.add("hidden");
  el.callRemoteGrid.innerHTML = "";

  if (!peers.length) {
    const empty = document.createElement("div");
    empty.className = "call-peer-empty";
    empty.textContent = "Ждём участников группы...";
    el.callRemoteGrid.appendChild(empty);
    return;
  }

  const statusLabels = {
    connected: "В эфире",
    reconnecting: "Восстанавливаем связь",
    declined: "Отклонил",
    left: "Покинул звонок",
    disconnected: "Отключился"
  };

  peers
    .sort((a, b) => String(displayName(getUserLikeById(a.userId))).localeCompare(String(displayName(getUserLikeById(b.userId)))))
    .forEach((peer) => {
      const card = document.createElement("div");
      card.className = "call-peer-tile";

      const hasVideoTrack = Boolean(peer.remoteStream?.getVideoTracks?.().length);
      const showVideo = hasVideoTrack && (peer.screenSharing || peer.cameraEnabled !== false);

      if (showVideo) {
        const video = document.createElement("video");
        video.className = "call-peer-video";
        video.autoplay = true;
        video.playsInline = true;
        video.srcObject = peer.remoteStream;
        card.appendChild(video);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "call-peer-placeholder";
        placeholder.textContent = shortName(displayName(getUserLikeById(peer.userId)));
        card.appendChild(placeholder);
      }

      const badges = [];
      if (peer.screenSharing) badges.push("Экран");
      if (peer.micEnabled === false) badges.push("Без звука");
      if (!peer.screenSharing && peer.cameraEnabled === false && state.call.callType === "video") badges.push("Камера выкл");
      if (badges.length) {
        const badgesRow = document.createElement("div");
        badgesRow.className = "call-peer-badges";
        badges.forEach((labelText) => {
          const badge = document.createElement("div");
          badge.className = "call-peer-badge";
          badge.textContent = labelText;
          badgesRow.appendChild(badge);
        });
        card.appendChild(badgesRow);
      }

      const audio = document.createElement("audio");
      audio.autoplay = true;
      audio.srcObject = peer.remoteStream;
      card.appendChild(audio);

      const footer = document.createElement("div");
      footer.className = "call-peer-footer";

      const label = document.createElement("div");
      label.className = "call-peer-label";
      label.textContent = displayName(getUserLikeById(peer.userId));

      const status = document.createElement("div");
      status.className = "call-peer-state";
      status.textContent = statusLabels[peer.status] || "Подключение...";

      footer.append(label, status);
      card.appendChild(footer);
      el.callRemoteGrid.appendChild(card);
    });
}

async function bootstrapApp() {
  const payload = await api("/api/bootstrap", { timeoutMs: 15000 });
  if (!state.crypto.privateKey) {
    const sessionPassword = getSessionPassword();
    if (!sessionPassword) throw new Error("SESSION_PASSWORD_MISSING");
    await unlockIdentity(payload.me, sessionPassword);
  }
  state.me = payload.me;
  updateSidebarAccountIdentity();
  state.users = payload.users || [];
  state.chats = payload.chats || [];
  state.messagesByChatId = new Map();
  state.chatMembersByChatId = new Map();
  state.activeCallSessionsByChatId = new Map((payload.activeCalls || []).map((session) => [Number(session.chatId), session]));

  const profileTheme = state.me?.themeJson && typeof state.me.themeJson === "object"
    ? state.me.themeJson
    : loadStoredTheme();
  applyTheme(profileTheme);

  renderProfileHome();
  syncThemeControls();
  renderChatList();
  renderMessages(null);
  connectSocket();
  registerNativePushToken();
  window.setTimeout(() => {
    loadCallsHistory().catch(() => {});
    loadActiveCallSessions().catch(() => {});
  }, 0);
}

function resetAppState() {
  if (state.socket) {
    state.socket.close();
    state.socket = null;
  }
  state.me = null;
  if (el.sidebarAccountName) el.sidebarAccountName.textContent = "ScpGram";
  if (el.sidebarAccountUsername) el.sidebarAccountUsername.textContent = "@username";
  if (el.sidebarAccountAvatar) {
    el.sidebarAccountAvatar.textContent = "S";
    el.sidebarAccountAvatar.style.backgroundImage = "";
    el.sidebarAccountAvatar.style.backgroundSize = "";
    el.sidebarAccountAvatar.style.backgroundPosition = "";
  }
  state.users = [];
  state.chats = [];
  state.newsPosts = [];
  state.callLogs = [];
  state.activeChatId = null;
  state.managingChatId = null;
  state.editingNewsId = null;
  state.selectedMessageId = null;
  state.selectedMessageChatId = null;
  state.forwardMessageRef = null;
  state.messagesByChatId = new Map();
  state.chatMembersByChatId = new Map();
  state.activeCallSessionsByChatId = new Map();
  state.unreadCountsByChatId = new Map();
  state.typingUsersByChatId = new Map();
  state.replyTarget = null;
  state.typingCompose = { chatId: 0, active: false, idleTimer: 0 };
  state.onlineUserIds = new Set();
  state.crypto.privateKey = null;
  state.crypto.publicKey = null;
  state.crypto.publicKeyJwk = null;
  resetCallState();
  clearBodyModes();
  document.body.classList.remove("mobile-chat-open");
}


function closeDesktopSettingsSurface() {
  try {
    closeModal(el.settingsModal);
    el.settingsHome?.classList.add("hidden");
    el.settingsHome?.classList.remove("scp-settings-section-open", "encrypted-temple-active");
    el.settingsModal?.classList.remove("encrypted-temple-active");
    document.body.classList.remove("settings-home-mode", "encrypted-temple-mode");
  } catch {}
}

function toggleSidebarAccountMenu(force) {
  const menu = el.sidebarAccountMenu;
  if (!menu) return;
  const open = typeof force === "boolean"
    ? force
    : menu.classList.contains("hidden");
  menu.classList.toggle("hidden", !open);
  el.sidebarAccountMore?.setAttribute("aria-expanded", open ? "true" : "false");
  const account = document.querySelector("#sidebar .sidebar-account");
  account?.classList.toggle("account-open", open);
  if (open) renderSidebarAccountsMenu();
}

function logout() {
  const currentLogin = String(state.me?.login || "").trim().toLowerCase();
  if (currentLogin) removeSidebarAccountSession(currentLogin);
  resetAppState();
  saveToken("");
  clearSessionPassword();
  showAuth();
  setStatus(el.authStatus, "Сессия завершена.");
  setStatus(el.appStatusBar, "");
}

async function saveProfileChanges(profilePatch = {}) {
  if (!state.me) return;
  const payload = await api("/api/users/me/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nickname: profilePatch.nickname ?? state.me.nickname ?? "",
      tag: profilePatch.tag ?? state.me.tag ?? "",
      wallpaper_url: profilePatch.wallpaperUrl ?? state.me.wallpaperUrl ?? "",
      theme_json: profilePatch.themeJson ?? state.theme
    })
  });
  state.me = payload.profile;
  updateSidebarAccountIdentity();
  if (profilePatch.themeJson) applyTheme(profilePatch.themeJson);
  renderProfileHome();
  renderChatList();
}

async function handleRegister(login, password) {
  const bundle = await generateIdentityBundle(password);
  const payload = await api("/api/register", {
    method: "POST",
    timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      login,
      password,
      publicKeyJwk: bundle.publicKeyJwk,
      encryptedPrivateKey: bundle.encryptedPrivateKey
    })
  });

  saveToken(payload.token);
  saveSessionPassword(password);
  await unlockIdentity(payload.user, password);
  saveSidebarAccountSession(login, payload.token, password);
  localStorage.setItem(STORAGE_KEYS.lastLogin, login);
}

async function handleLogin(login, password) {
  const payload = await api("/api/login", {
    method: "POST",
    timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ login, password })
  });

  saveToken(payload.token);
  saveSessionPassword(password);
  await unlockIdentity(payload.user, password);
  localStorage.setItem(STORAGE_KEYS.lastLogin, login);
}

async function submitAuth(event) {
  event.preventDefault();
  if (state.authSubmitInFlight) return;
  const login = String(el.loginInput.value || "").trim().toLowerCase();
  const password = String(el.passwordInput.value || "");
  const confirm = String(el.confirmInput.value || "");

  if (state.mode === "register" && password !== confirm) {
    setStatus(el.authStatus, "Пароли не совпадают.", "error");
    return;
  }

  state.authSubmitInFlight = true;
  el.authSubmitBtn.disabled = true;
  el.modeToggleBtn.disabled = true;
  setStatus(el.authStatus, state.mode === "register" ? "Создаю аккаунт и генерирую ключи..." : "Открываю защищённую сессию...");

  let authReady = false;
  try {
    if (state.mode === "register") await withClientTimeout(handleRegister(login, password), AUTH_REQUEST_TIMEOUT_MS + 12000, "AUTH_FLOW_TIMEOUT");
    else await withClientTimeout(handleLogin(login, password), AUTH_REQUEST_TIMEOUT_MS + 12000, "AUTH_FLOW_TIMEOUT");
    authReady = true;
    showApp();
    setStatus(el.authStatus, "");
    try {
      await withClientTimeout(bootstrapApp(), API_REQUEST_TIMEOUT_MS + 15000, "BOOTSTRAP_TIMEOUT");
    } catch (bootstrapError) {
      console.error("Bootstrap failed after successful auth", bootstrapError);
      setStatus(el.appStatusBar, describeError(bootstrapError), "error");
    }
  } catch (error) {
    if (!authReady) {
      saveToken("");
      clearSessionPassword();
      resetAppState();
      showAuth();
      setStatus(el.authStatus, describeError(error), "error");
    } else {
      showApp();
      setStatus(el.appStatusBar, describeError(error), "error");
    }
  } finally {
    state.authSubmitInFlight = false;
    el.authSubmitBtn.disabled = false;
    el.modeToggleBtn.disabled = false;
  }
}

async function submitMessage() {
  const text = String(el.textInput.value || "").trim();
  const chat = findChatById(state.activeChatId);
  if (!text || !chat) return;

  if (!state.socket || state.socket.readyState !== WebSocket.OPEN) {
    setStatus(el.appStatusBar, "Соединение с сервером ещё не готово.", "error");
    return;
  }

  el.sendBtn.disabled = true;
  setStatus(el.appStatusBar, "Шифрую сообщение...");

  try {
    const encrypted = await encryptTextForChat(text, chat);
    state.socket.send(JSON.stringify({ type: "message", chatId: chat.id, ...encrypted }));
    el.textInput.value = "";
    setStatus(el.appStatusBar, "Сообщение отправлено.", "success");
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  } finally {
    el.sendBtn.disabled = false;
  }
}

function openProfileHome() {
  renderProfileHome();
  clearBodyModes();
  document.body.classList.add("profile-home-mode");
}

function backToChats() {
  clearBodyModes();
  setActiveTab("chats");
  if (window.innerWidth <= 768) document.body.classList.remove("mobile-chat-open");
}

function openProfileModal() {
  if (!state.me) return;
  el.profileNickname.value = state.me.nickname || "";
  el.profileTag.value = state.me.tag || "";
  el.profileWallpaper.value = state.me.wallpaperUrl || "";
  showModal(el.profileModal);
}

function openSettingsModal() {
  // Legacy settings were intentionally removed. A new surface is built separately.
}

function resetNewsEditor() {
  state.editingNewsId = null;
  el.newsEditor.value = "";
  el.newsEditor.classList.add("hidden");
  el.newsEditorActions.classList.add("hidden");
}

function bindEvents() {
  el.serverUrlSaveBtn?.addEventListener("click", async () => {
    try {
      setServerSetupStatus("Проверяю сервер...");
      const normalized = await testServerUrl(el.serverUrlInput?.value || "");
      saveServerUrl(normalized);
      hideServerSetup();
      showAuth();
      checkForAppUpdate().catch(() => {});
      syncDesktopClientPatch().catch(() => {});
      setStatus(el.authStatus, `Сервер подключён: ${normalized}`, "success");
    } catch (error) {
      setServerSetupStatus("Не удалось подключиться. Проверьте URL и HTTPS.", "error");
    }
  });
  el.serverUrlClearBtn?.addEventListener("click", () => {
    saveServerUrl("");
    if (el.serverUrlInput) el.serverUrlInput.value = "";
    setServerSetupStatus("Адрес сервера сброшен.");
  });
  el.serverUrlInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") el.serverUrlSaveBtn?.click();
  });
  el.serverSwitchBtn?.addEventListener("click", () => {
    resetClientServerConfig();
  });
  el.updateDownloadBtn?.addEventListener("click", () => {
    installAppUpdateFromDialog();
  });
  const closeUpdate = () => {
    if (state.pendingUpdate?.required) return;
    closeModal(el.updateModal);
  };
  el.updateLaterBtn?.addEventListener("click", closeUpdate);
  el.updateSkipBtn?.addEventListener("click", closeUpdate);

  el.authForm.addEventListener("submit", submitAuth);
  el.modeToggleBtn.addEventListener("click", () => {
    setStatus(el.authStatus, "");
    setAuthMode(state.mode === "login" ? "register" : "login");
  });

  el.profileBtn.addEventListener("click", (event) => {
    if (event.target?.closest?.("#sidebarAccountMore")) return;
    closeDesktopSettingsSurface();
    toggleSidebarAccountMenu(false);
    openProfileHome();
  });
  el.profileBtnMobile.addEventListener("click", () => {
    closeDesktopSettingsSurface();
    openProfileHome();
  });
  el.profileHomeBackBtn.addEventListener("click", backToChats);
  el.profileHomeLogoutBtn.addEventListener("click", logout);
  el.logoutBtn.addEventListener("click", logout);

  el.settingsBtn?.addEventListener("click", () => {
    closeDesktopSettingsSurface();
    openSettingsModal();
  });
  el.profileHomeThemeBtn?.addEventListener("click", openSettingsModal);
  el.profileHomeApplyThemeBtn?.addEventListener("click", openProfileModal);
  el.sidebarAccountMore?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleSidebarAccountMenu();
  });

  el.sidebarAccountMore?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    event.stopPropagation();
    toggleSidebarAccountMenu();
  });

  el.sidebarAddAccountBtn?.addEventListener("click", () => {
    openAddAccount();
  });

  el.sidebarLogoutBtn?.addEventListener("click", () => {
    toggleSidebarAccountMenu(false);
    logout();
  });

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest("#sidebarAccountMenu, #sidebarAccountMore")) return;
    toggleSidebarAccountMenu(false);
  });



  el.createChatBtn.addEventListener("click", () => {
    el.userSearchInput.focus();
    setStatus(el.appStatusBar, "Найдите пользователя в списке и откройте новый защищённый диалог.");
  });

  el.callAudioBtn.addEventListener("click", () => startOutgoingCall("audio"));
  el.callVideoBtn.addEventListener("click", () => startOutgoingCall("video"));
  el.callAccept.addEventListener("click", acceptIncomingCall);
  el.callDecline.addEventListener("click", declineIncomingCall);
  el.callHangup.addEventListener("click", () => cleanupCall({ sendHangup: true, reason: "Звонок завершён." }));
  el.callCloseBtn.addEventListener("click", () => cleanupCall({ sendHangup: state.call.active }));
  el.callMicBtn.addEventListener("click", toggleMic);
  el.callCamBtn.addEventListener("click", toggleCamera);
  el.callScreenBtn.addEventListener("click", () => toggleScreenShare());
  el.callFullscreenBtn.addEventListener("click", () => toggleCallFullscreen());

  el.tabChatsBtn.addEventListener("click", () => {
    closeDesktopSettingsSurface();
    setActiveTab("chats");
    renderChatList();
  });

  el.tabCallsBtn.addEventListener("click", async () => {
    closeDesktopSettingsSurface();
    setActiveTab("calls");
    renderChatList();
    await loadCallsHistory().catch(() => {});
  });

  el.tabNewsBtn.addEventListener("click", async () => {
    setActiveTab("news");
    renderChatList();
    try {
      await loadNews();
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    }
  });

  el.newsBackBtn.addEventListener("click", () => {
    setActiveTab("chats");
    renderChatList();
  });

  el.callsBackBtn.addEventListener("click", () => {
    setActiveTab("chats");
    renderChatList();
  });

  el.newsEditBtn.addEventListener("click", () => {
    state.editingNewsId = null;
    el.newsEditor.value = "";
    el.newsEditor.classList.remove("hidden");
    el.newsEditorActions.classList.remove("hidden");
    el.newsEditor.focus();
  });

  el.newsCancelBtn.addEventListener("click", resetNewsEditor);
  el.newsSaveBtn.addEventListener("click", async () => {
    try {
      await api("/api/news", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: state.editingNewsId || undefined,
          content: el.newsEditor.value
        })
      });
      resetNewsEditor();
      await loadNews();
      setStatus(el.appStatusBar, "Новость сохранена.", "success");
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    }
  });

  el.settingsCloseBtn?.addEventListener("click", () => closeModal(el.settingsModal));
  el.profileCloseBtn.addEventListener("click", () => closeModal(el.profileModal));

  el.themeSaveBtn?.addEventListener("click", async () => {
    const theme = themeFromControls();
    applyTheme(theme);
    try {
      await saveProfileChanges({ themeJson: theme });
      closeModal(el.settingsModal);
      setStatus(el.appStatusBar, "Тема сохранена.", "success");
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    }
  });

  el.themeResetBtn?.addEventListener("click", () => {
    applyTheme(DEFAULT_THEME);
    syncThemeControls();
  });

  el.profileHomeName.addEventListener("click", openProfileModal);
  el.profileSaveBtn.addEventListener("click", async () => {
    try {
      await saveProfileChanges({
        nickname: el.profileNickname.value.trim(),
        tag: el.profileTag.value.trim(),
        wallpaperUrl: el.profileWallpaper.value.trim()
      });
      closeModal(el.profileModal);
      setStatus(el.appStatusBar, "Профиль сохранён.", "success");
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    }
  });

  el.userSearchInput.addEventListener("input", renderChatList);
  el.backBtn.addEventListener("click", backToChats);
  el.sendBtn.addEventListener("click", submitMessage);
  el.textInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitMessage();
    }
  });

  [el.settingsModal, el.profileModal, el.callModal].forEach((modal) => {
    modal?.addEventListener("click", (event) => {
      if (event.target !== modal) return;
      if (modal === el.callModal) {
        if (state.call.pendingOffer && !state.call.active) {
          declineIncomingCall().catch(() => {});
          return;
        }
        cleanupCall({ sendHangup: state.call.active }).catch(() => {});
        return;
      }
      closeModal(modal);
    });
  });
}

function renderCallsPlaceholder() {
  el.callsContent.innerHTML = "";
  const box = document.createElement("div");
  box.className = "empty-chat";
  if (state.call.active) {
    box.textContent = `Сейчас идёт ${state.call.callType === "video" ? "видеозвонок" : "звонок"} с ${displayName(getUserLikeById(state.call.peerUserId))}.`;
  } else if (state.call.pendingOffer) {
    box.textContent = `Входящий ${state.call.pendingOffer.callType === "video" ? "видеозвонок" : "звонок"} уже ожидает ответа. Откройте модалку вызова.`;
  } else {
    box.textContent =
      "Звонки уже работают прямо из чата: аудио и видео через WebRTC, а сигнальный обмен SDP и ICE дополнительно шифруется на клиенте. Историю вызовов и расширенные настройки перенесу следующим шагом.";
  }
  el.callsContent.appendChild(box);
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      upsertChat(payload.chat);
      renderChatList();
      return;
    }

    if (payload.type === "message" && payload.message) {
      const decrypted = await decryptMessage(payload.message).catch(() => ({
        ...payload.message,
        text: "[Не удалось расшифровать сообщение]"
      }));
      const chatId = Number(decrypted.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(decrypted);
      state.messagesByChatId.set(chatId, list);
      const chat = findChatById(chatId);
      if (chat) upsertChat({ ...chat, lastMessageAt: decrypted.createdAt });
      renderChatList();
      if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "Не удалось отправить действие на сервер.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

function renderCallsPlaceholder() {
  el.callsContent.innerHTML = "";

  if (state.call.active || state.call.pendingOffer) {
    const live = document.createElement("div");
    live.className = "empty-chat";
    if (state.call.active) {
      live.textContent = `Сейчас идёт ${state.call.callType === "video" ? "видеозвонок" : "звонок"} с ${displayName(getUserLikeById(state.call.peerUserId))}.`;
    } else {
      live.textContent = `Входящий ${state.call.pendingOffer.callType === "video" ? "видеозвонок" : "звонок"} ожидает ответа.`;
    }
    el.callsContent.appendChild(live);
  }

  if (!state.callLogs.length) {
    if (!state.call.active && !state.call.pendingOffer) {
      const empty = document.createElement("div");
      empty.className = "empty-chat";
      empty.textContent =
        "История звонков пока пустая. Начните аудио или видеозвонок из любого личного чата, и он появится здесь.";
      el.callsContent.appendChild(empty);
    }
    return;
  }

  state.callLogs.forEach((row) => {
    const card = document.createElement("article");
    card.className = "call-log-card";

    const head = document.createElement("div");
    head.className = "call-log-head";

    const title = document.createElement("div");
    title.className = "call-log-title";
    title.textContent = displayName(row.peer);

    const meta = document.createElement("div");
    meta.className = "call-log-meta";
    meta.textContent = formatDateTime(row.startedAt);

    head.append(title, meta);

    const status = document.createElement("div");
    status.className = "call-log-status";
    status.textContent = getCallStatusLabel(row);

    const direction = document.createElement("div");
    direction.className = "call-log-direction";
    direction.textContent = row.direction === "incoming" ? "Входящий" : "Исходящий";

    const action = document.createElement("button");
    action.type = "button";
    action.className = "btn-secondary";
    action.textContent = "Открыть чат";
    action.addEventListener("click", async () => {
      setActiveTab("chats");
      renderChatList();
      await openChat(row.chatId).catch(() => {});
    });

    card.append(head, status, direction, action);
    el.callsContent.appendChild(card);
  });
}

function describeError(error) {
  const code = String(error?.message || "");
  if (code === "REQUEST_TIMEOUT") {
    return "\u0421\u0435\u0440\u0432\u0435\u0440 \u043d\u0435 \u043e\u0442\u0432\u0435\u0442\u0438\u043b \u0432\u043e\u0432\u0440\u0435\u043c\u044f. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435 \u0438 \u043f\u043e\u043f\u0440\u043e\u0431\u0443\u0439\u0442\u0435 \u0441\u043d\u043e\u0432\u0430.";
  }
  const map = {
    LOGIN_INVALID: "Логин: только латиница, цифры и подчёркивания, от 3 до 24 символов.",
    PASSWORD_SHORT: "Пароль должен быть не короче 6 символов.",
    LOGIN_TAKEN: "Такой логин уже занят.",
    BAD_CREDENTIALS: "Неверный логин или пароль.",
    HTTP_401: "Неверный логин или пароль.",
    HTTP_403: "Нет доступа. Войдите в аккаунт ещё раз.",
    "Failed to fetch": "Не удалось связаться с сервером. Проверьте, что ScpGram запущен.",
    Failed: "Не удалось связаться с сервером. Проверьте, что ScpGram запущен.",
    FIREBASE_NOT_CONFIGURED: "Firebase ещё не настроен на сервере. Использую локальную проверку, если она доступна.",
    FIREBASE_CREDENTIALS_INVALID: "GOOGLE_APPLICATION_CREDENTIALS не найден или содержит неверный JSON.",
    FIREBASE_TOKEN_INVALID: "Firebase-токен не прошёл проверку.",
    FIREBASE_PHONE_MISSING: "Firebase не вернул подтверждённый номер телефона.",
    FIREBASE_EMAIL_MISSING: "Firebase не вернул почту.",
    FIREBASE_EMAIL_NOT_VERIFIED: "Почта в Firebase ещё не подтверждена.",
    FIREBASE_PHONE_SESSION_MISSING: "Сначала запросите SMS-код Firebase.",
    PRIVATE_KEY_MISSING: "Не найден приватный контейнер ключа.",
    OperationError: "Не удалось открыть приватный ключ. Проверьте пароль.",
    NEWS_EMPTY: "Новость не может быть пустой.",
    TITLE_REQUIRED: "Укажите название чата.",
    MEMBERS_REQUIRED: "Нужен хотя бы ещё один участник.",
    CHAT_NOT_GROUP: "Это действие доступно только для группы или канала.",
    NOT_OWNER: "Менять состав и название может только владелец чата.",
    GROUP_KEYS_MISSING: "Не хватает ключей участников для шифрования группы."
  };
  return map[code] || "Произошла ошибка. Попробуйте ещё раз.";
}

function updateHeader(chat = null) {
  if (!chat) {
    el.chatAvatar.textContent = "S";
    el.chatName.textContent = "Выберите чат";
    el.chatStatus.textContent = "Дизайн из v1, шифрование и realtime из v2.";
    el.textInput.disabled = true;
    el.sendBtn.disabled = true;
    el.callAudioBtn.classList.add("hidden");
    el.callVideoBtn.classList.add("hidden");
    el.chatManageBtn.classList.add("hidden");
    return;
  }

  const title = getChatTitle(chat);
  el.chatAvatar.textContent = shortName(title);
  el.chatName.textContent = title;

  if (chat.type === "private") {
    const online = state.onlineUserIds.has(Number(chat.peer?.id || 0));
    el.chatStatus.textContent = online
      ? "В сети. Сообщения шифруются на вашем устройстве."
      : "Не в сети. Сообщение останется зашифрованным до получения.";
    el.textInput.disabled = false;
    el.sendBtn.disabled = false;
  } else if (chat.type === "group") {
    el.chatStatus.textContent = `Группа • участников: ${Number(chat.membersCount || 0)} • системные события уже работают`;
    el.textInput.disabled = true;
    el.sendBtn.disabled = true;
  } else {
    el.chatStatus.textContent = `Канал • участников: ${Number(chat.membersCount || 0)} • текстовый поток ещё переносится`;
    el.textInput.disabled = true;
    el.sendBtn.disabled = true;
  }

  el.callAudioBtn.classList.toggle("hidden", !canCallInChat(chat));
  el.callVideoBtn.classList.toggle("hidden", !canCallInChat(chat));
  el.chatManageBtn.classList.toggle("hidden", !canManageChat(chat));
}

function renderChatList() {
  const query = String(el.userSearchInput.value || "").trim().toLowerCase();
  el.chatListContent.innerHTML = "";

  if (state.activeTab !== "chats") {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = state.activeTab === "calls"
      ? "Раздел звонков вынесен в центральную панель."
      : "Раздел новостей вынесен в центральную панель.";
    el.chatListContent.appendChild(box);
    return;
  }

  const existingPeerIds = new Set(
    state.chats
      .filter((chat) => chat.type === "private" && chat.peer?.id)
      .map((chat) => Number(chat.peer.id))
  );
  const filteredChats = state.chats.filter((chat) => {
    const preview = (state.messagesByChatId.get(Number(chat.id)) || []).at(-1)?.text || chat.lastPreviewText || "";
    return !query || getChatTitle(chat).toLowerCase().includes(query) || preview.toLowerCase().includes(query);
  });
  const filteredUsers = state.users.filter((user) => !existingPeerIds.has(Number(user.id)) && (!query || displayName(user).toLowerCase().includes(query)));

  const addItem = ({ title, subtitle, active = false, online = false, onClick }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `chatItem ${active ? "active" : ""}`;
    button.innerHTML = `
      <div class="avatar">${shortName(title)}</div>
      <div class="info">
        <div class="name">${title}</div>
        <div class="last-message">${subtitle}</div>
      </div>
      <div class="chat-presence-dot ${online ? "online" : ""}"></div>
    `;
    button.addEventListener("click", onClick);
    el.chatListContent.appendChild(button);
  };

  filteredChats.forEach((chat) => {
    const messages = state.messagesByChatId.get(Number(chat.id)) || [];
    const lastMessage = messages[messages.length - 1];
    addItem({
      title: getChatTitle(chat),
      subtitle: lastMessage?.text || chat.lastPreviewText || (chat.type === "private" ? "Сквозное шифрование активно" : (chat.type === "channel" ? "Канал" : "Группа")),
      active: Number(chat.id) === Number(state.activeChatId),
      online: chat.type === "private" ? state.onlineUserIds.has(Number(chat.peer?.id || 0)) : false,
      onClick: () => openChat(chat.id)
    });
  });

  filteredUsers.forEach((user) => {
    addItem({
      title: displayName(user),
      subtitle: "Новый защищённый диалог",
      online: state.onlineUserIds.has(Number(user.id)),
      onClick: () => createOrOpenPrivateChat(user.id)
    });
  });

  if (!filteredChats.length && !filteredUsers.length) {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = "Ничего не найдено.";
    el.chatListContent.appendChild(box);
  }
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      state.chatMembersByChatId.delete(Number(payload.chat.id));
      upsertChat(payload.chat);
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "message" && payload.message) {
      const resolved = payload.message.kind === "system"
        ? payload.message
        : await decryptMessage(payload.message).catch(() => ({
          ...payload.message,
          text: "[Не удалось расшифровать сообщение]"
        }));

      const chatId = Number(resolved.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(resolved);
      state.messagesByChatId.set(chatId, list);
      const chat = findChatById(chatId);
      if (chat) upsertChat({ ...chat, lastMessageAt: resolved.createdAt, lastPreviewText: resolved.text || "" });
      renderChatList();
      if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "Не удалось отправить действие на сервер.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

function syncCreateChatModal() {
  const isPrivate = el.chatTypeSelect.value === "private";
  el.chatTitleField.classList.toggle("hidden", isPrivate);
  const title = isPrivate ? "" : String(el.chatTitleInput.value || "");
  void title;
}

function renderCreateChatMembers() {
  const type = el.chatTypeSelect.value;
  const multi = type !== "private";
  el.createChatMembers.innerHTML = "";

  state.users.forEach((user) => {
    const row = document.createElement("label");
    row.className = "member-option";
    row.innerHTML = `
      <input type="${multi ? "checkbox" : "radio"}" name="create-chat-member" value="${user.id}">
      <div class="member-option-text">
        <div class="member-option-title">${escapeHtml(displayName(user))}</div>
        <div class="member-option-meta">@${escapeHtml(user.login || "")}</div>
      </div>
    `;
    el.createChatMembers.appendChild(row);
  });
}

function openCreateChatModal() {
  el.chatTypeSelect.value = "private";
  el.chatTitleInput.value = "";
  syncCreateChatModal();
  renderCreateChatMembers();
  showModal(el.createChatModal);
}

async function submitCreateChat() {
  const type = el.chatTypeSelect.value;
  const selectedIds = Array.from(el.createChatMembers.querySelectorAll("input:checked")).map((input) => Number(input.value));

  try {
    if (type === "private") {
      if (!selectedIds[0]) throw new Error("MEMBERS_REQUIRED");
      closeModal(el.createChatModal);
      await createOrOpenPrivateChat(selectedIds[0]);
      return;
    }

    // Validate before hitting the server so users get instant feedback
    // instead of a silent 400 Bad Request.
    const chatTitle = el.chatTitleInput.value.trim();
    if (!chatTitle) {
      el.chatTitleInput?.focus();
      throw new Error("TITLE_REQUIRED");
    }
    if (!selectedIds.length) {
      throw new Error("MEMBERS_REQUIRED");
    }

    const payload = await api("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chatType: type,
        title: chatTitle,
        memberIds: selectedIds
      })
    });
    closeModal(el.createChatModal);
    upsertChat(payload.chat);
    renderChatList();
    await openChat(payload.chat.id);
    setStatus(el.appStatusBar, type === "channel" ? "Канал создан." : "Группа создана.", "success");
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  }
}

async function loadChatMembers(chatId) {
  const normalizedChatId = Number(chatId);
  const cached = state.chatMembersByChatId.get(normalizedChatId);
  if (cached?.length) return cached;
  const payload = await api(`/api/chats/${chatId}/members`);
  return rememberChatMembers(normalizedChatId, payload.members || []);
}

async function openChatManageModal() {
  const chat = findChatById(state.activeChatId);
  if (!canManageChat(chat)) return;

  state.managingChatId = Number(chat.id);
  el.manageChatTitleInput.value = chat.title || "";

  const members = await loadChatMembers(chat.id).catch(() => []);
  const existing = new Set(members.map((member) => Number(member.id)));
  el.manageChatMembers.innerHTML = "";

  state.users
    .filter((user) => !existing.has(Number(user.id)))
    .forEach((user) => {
      const row = document.createElement("div");
      row.className = "member-option";

      const text = document.createElement("div");
      text.className = "member-option-text";
      text.innerHTML = `
        <div class="member-option-title">${escapeHtml(displayName(user))}</div>
        <div class="member-option-meta">@${escapeHtml(user.login || "")}</div>
      `;

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn-secondary";
      addBtn.textContent = "Добавить";
      addBtn.addEventListener("click", async () => {
        try {
          const payload = await api(`/api/chats/${chat.id}/members`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user.id })
          });
          state.chatMembersByChatId.delete(Number(chat.id));
          upsertChat(payload.chat);
          renderChatList();
          if (Number(state.activeChatId) === Number(chat.id)) {
            await loadChatMembers(chat.id).catch(() => []);
            await loadMessages(chat.id);
            renderMessages(chat.id);
            updateHeader(findChatById(chat.id));
          }
          await openChatManageModal();
          setStatus(el.appStatusBar, "Участник добавлен.", "success");
        } catch (error) {
          setStatus(el.appStatusBar, describeError(error), "error");
        }
      });

      row.append(text, addBtn);
      el.manageChatMembers.appendChild(row);
    });

  showModal(el.chatManageModal);
}

async function renameManagedChat() {
  if (!state.managingChatId) return;
  try {
    const payload = await api(`/api/chats/${state.managingChatId}/title`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: el.manageChatTitleInput.value.trim() })
    });
    upsertChat(payload.chat);
    renderChatList();
    if (Number(state.activeChatId) === Number(payload.chat.id)) {
      await loadMessages(payload.chat.id);
      renderMessages(payload.chat.id);
      updateHeader(findChatById(payload.chat.id));
    }
    setStatus(el.appStatusBar, "Название обновлено.", "success");
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  }
}

function bindGroupEvents() {
  if (el.createChatBtn) {
    const cleanCreateChatBtn = el.createChatBtn.cloneNode(true);
    el.createChatBtn.replaceWith(cleanCreateChatBtn);
    el.createChatBtn = cleanCreateChatBtn;
    el.createChatBtn.addEventListener("click", openCreateChatModal);
  }
  el.chatTypeSelect.addEventListener("change", () => {
    syncCreateChatModal();
    renderCreateChatMembers();
  });
  el.createChatCloseBtn.addEventListener("click", () => closeModal(el.createChatModal));
  el.createChatSubmitBtn.addEventListener("click", submitCreateChat);
  el.joinCallBtn?.addEventListener("click", () => {
    handleJoinCallButton().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
  });
  el.chatManageBtn.addEventListener("click", () => {
    openChatManageModal().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
  });
  el.chatManageCloseBtn.addEventListener("click", () => closeModal(el.chatManageModal));
  el.renameChatBtn.addEventListener("click", renameManagedChat);
  el.archiveChatBtn?.addEventListener("click", () => {
    archiveCurrentChat(!isChatArchived(findChatById(state.managingChatId)));
  });

  [el.createChatModal, el.chatManageModal].forEach((modal) => {
    modal?.addEventListener("click", (event) => {
      if (event.target === modal) closeModal(modal);
    });
  });
}

async function loadMessages(chatId) {
  const payload = await api(`/api/chats/${chatId}/messages`);
  const resolved = [];

  for (const message of payload.messages || []) {
    if (message.kind === "system" || message.kind === "plain") {
      resolved.push(message);
      continue;
    }
    try {
      resolved.push(await decryptMessage(message));
    } catch {
      resolved.push({ ...message, text: "[Не удалось расшифровать сообщение]" });
    }
  }

  state.messagesByChatId.set(Number(chatId), resolved);
}

function updateHeader(chat = null) {
  if (!chat) {
    el.chatAvatar.textContent = "S";
    el.chatName.textContent = "Выберите чат";
    el.chatStatus.textContent = "Дизайн из v1, шифрование и realtime из v2.";
    el.textInput.disabled = true;
    el.sendBtn.disabled = true;
    el.callAudioBtn.classList.add("hidden");
    el.callVideoBtn.classList.add("hidden");
    el.chatManageBtn.classList.add("hidden");
    return;
  }

  const title = getChatTitle(chat);
  el.chatAvatar.textContent = shortName(title);
  el.chatName.textContent = title;

  if (chat.type === "private") {
    const online = state.onlineUserIds.has(Number(chat.peer?.id || 0));
    el.chatStatus.textContent = online
      ? "В сети. Сообщения шифруются на вашем устройстве."
      : "Не в сети. Сообщение останется зашифрованным до получения.";
    el.textInput.disabled = false;
    el.sendBtn.disabled = false;
  } else if (chat.type === "group") {
    el.chatStatus.textContent = `Группа • участников: ${Number(chat.membersCount || 0)}`;
    el.textInput.disabled = false;
    el.sendBtn.disabled = false;
  } else {
    const isOwner = Number(chat.ownerId || 0) === Number(state.me?.id || 0);
    el.chatStatus.textContent = `Канал • участников: ${Number(chat.membersCount || 0)}${isOwner ? " • вы можете публиковать" : ""}`;
    el.textInput.disabled = !isOwner;
    el.sendBtn.disabled = !isOwner;
  }

  el.callAudioBtn.classList.toggle("hidden", !canCallInChat(chat));
  el.callVideoBtn.classList.toggle("hidden", !canCallInChat(chat));
  el.chatManageBtn.classList.toggle("hidden", !canManageChat(chat));
}

function renderMessages(chatId) {
  clearBodyModes();
  const chat = findChatById(chatId);
  const messages = state.messagesByChatId.get(Number(chatId)) || [];

  if (!chat) {
    updateHeader(null);
    renderEmptyMessageState("Откройте диалог слева. Этот слой уже работает на новом ядре v2.");
    return;
  }

  updateHeader(chat);
  el.messages.innerHTML = "";

  if (!messages.length) {
    renderEmptyMessageState(chat.type === "private"
      ? "Диалог создан. Отправьте первое сообщение, оно будет зашифровано до отправки."
      : "Чат создан. Здесь будут появляться сообщения и системные события.");
    return;
  }

  messages.forEach((message) => {
    if (message.kind === "system") {
      const node = document.createElement("div");
      node.className = "message system";
      const content = document.createElement("div");
      content.className = "system-content";
      content.textContent = message.text;
      node.appendChild(content);
      el.messages.appendChild(node);
      return;
    }

    const mine = Number(message.senderId) === Number(state.me?.id || 0);
    const node = document.createElement("div");
    node.className = `message ${mine ? "out" : "in"}`;

    if (!mine && chat.type !== "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(getUserLikeById(message.senderId));
      node.appendChild(sender);
    } else if (!mine && chat.type === "private") {
      const sender = document.createElement("div");
      sender.className = "sender";
      sender.textContent = displayName(chat.peer);
      node.appendChild(sender);
    }

    const content = document.createElement("div");
    content.className = "content";
    content.textContent = message.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = formatTime(message.createdAt);

    node.append(content, meta);
    el.messages.appendChild(node);
  });

  el.messages.scrollTop = el.messages.scrollHeight;
}

async function submitMessage() {
  const text = String(el.textInput.value || "").trim();
  const chat = findChatById(state.activeChatId);
  if (!text || !chat) return;

  if (!state.socket || state.socket.readyState !== WebSocket.OPEN) {
    setStatus(el.appStatusBar, "Соединение с сервером ещё не готово.", "error");
    return;
  }

  el.sendBtn.disabled = true;
  setStatus(el.appStatusBar, chat.type === "private" ? "Шифрую сообщение..." : "Отправляю сообщение...");

  try {
    if (chat.type === "private") {
      const encrypted = await encryptTextForChat(text, chat);
      state.socket.send(JSON.stringify({ type: "message", chatId: chat.id, ...encrypted }));
    } else {
      const members = await loadChatMembers(chat.id);
      const encrypted = await encryptTextForGroupChat(text, members);
      state.socket.send(JSON.stringify({ type: "message", chatId: chat.id, ...encrypted }));
    }
    el.textInput.value = "";
    setStatus(el.appStatusBar, "Сообщение отправлено.", "success");
  } catch (error) {
    setStatus(el.appStatusBar, describeError(error), "error");
  } finally {
    el.sendBtn.disabled = false;
  }
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      state.chatMembersByChatId.delete(Number(payload.chat.id));
      upsertChat(payload.chat);
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "message" && payload.message) {
      const resolved = payload.message.kind === "system" || payload.message.kind === "plain"
        ? payload.message
        : await decryptMessage(payload.message).catch(() => ({
          ...payload.message,
          text: "[Не удалось расшифровать сообщение]"
        }));

      const chatId = Number(resolved.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(resolved);
      state.messagesByChatId.set(chatId, list);
      const chat = findChatById(chatId);
      if (chat) upsertChat({ ...chat, lastMessageAt: resolved.createdAt, lastPreviewText: resolved.text || "" });
      renderChatList();
      if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "Не удалось отправить действие на сервер.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

function ensureCallStateShape() {
  if (!state.call.peers || typeof state.call.peers !== "object") state.call.peers = {};
  if (!state.call.pendingOffersByUserId || typeof state.call.pendingOffersByUserId !== "object") state.call.pendingOffersByUserId = {};
  if (!state.call.pendingCandidatesByUserId || typeof state.call.pendingCandidatesByUserId !== "object") state.call.pendingCandidatesByUserId = {};
  if (!Array.isArray(state.call.memberIds)) state.call.memberIds = [];
  if (typeof state.call.isGroup !== "boolean") state.call.isGroup = false;
}

function getCallPeerState(peerUserId, createIfMissing = false) {
  ensureCallStateShape();
  const key = String(Number(peerUserId || 0));
  if (!key || key === "0") return null;
  if (!state.call.peers[key] && createIfMissing) {
    state.call.peers[key] = {
      userId: Number(peerUserId),
      pc: null,
      remoteStream: null,
      pendingCandidates: [],
      status: "new",
      connectedAt: 0,
      makingOffer: false,
      reconnectTimer: 0,
      reconnectAttempts: 0
    };
  }
  return state.call.peers[key] || null;
}

function getCallPeers() {
  ensureCallStateShape();
  return Object.values(state.call.peers || {});
}

function getCallChatTitle() {
  const chat = findChatById(state.call.chatId);
  return chat ? getChatTitle(chat) : "звонок";
}

function buildCallStatusText() {
  ensureCallStateShape();
  const peers = getCallPeers();
  if (!state.call.active) {
    if (state.call.pendingOffer) {
      const caller = displayName(getUserLikeById(state.call.pendingOffer.fromUserId));
      if (state.call.isGroup) return `${caller} приглашает в ${state.call.callType === "video" ? "групповой видеозвонок" : "групповой звонок"}.`;
      return `${caller} звонит.`;
    }
    return "";
  }

  if (!state.call.isGroup) {
    const peer = displayName(getUserLikeById(state.call.peerUserId));
    const connected = peers.some((item) => item.status === "connected");
    return connected ? `Защищённое соединение с ${peer} установлено.` : `Ожидаем ответ от ${peer}.`;
  }

  const connected = peers.filter((item) => item.status === "connected").length;
  const total = Math.max(1, connected + 1);
  if (connected > 0) {
    return `Групповой звонок активен • участников в эфире: ${total}`;
  }

  const pending = state.call.memberIds.filter((userId) => {
    const peer = getCallPeerState(userId);
    return !peer || ["new", "ringing", "connecting"].includes(String(peer.status || "new"));
  }).length;
  if (pending > 0) return "Ожидаем подключения участников...";
  return "Вы в звонке один.";
}

function clearCallMediaElements() {
  el.remoteVideo.srcObject = null;
  el.localVideo.srcObject = null;
  el.remoteAudio.srcObject = null;
  el.remoteVideo.classList.remove("hidden");
  el.callRemoteGrid.innerHTML = "";
}

function renderCallRemoteMedia() {
  ensureCallStateShape();
  const peers = getCallPeers();

  if (!state.call.active && !state.call.pendingOffer) {
    clearCallMediaElements();
    return;
  }

  el.localVideo.srcObject = state.call.screenStream || state.call.localStream || null;

  if (!state.call.isGroup) {
    el.remoteVideo.classList.remove("hidden");
    el.callRemoteGrid.innerHTML = "";
    const peer = peers[0] || null;
    const remoteStream = peer?.remoteStream || null;
    el.remoteVideo.srcObject = remoteStream;
    el.remoteAudio.srcObject = remoteStream;
    return;
  }

  el.remoteVideo.srcObject = null;
  el.remoteAudio.srcObject = null;
  el.remoteVideo.classList.add("hidden");
  el.callRemoteGrid.innerHTML = "";

  if (!peers.length) {
    const empty = document.createElement("div");
    empty.className = "call-peer-empty";
    empty.textContent = "Ждём участников группы...";
    el.callRemoteGrid.appendChild(empty);
    return;
  }

  peers
    .sort((a, b) => String(displayName(getUserLikeById(a.userId))).localeCompare(String(displayName(getUserLikeById(b.userId)))))
    .forEach((peer) => {
      const card = document.createElement("div");
      card.className = "call-peer-tile";

      const hasVideo = Boolean(peer.remoteStream?.getVideoTracks?.().length);
      if (hasVideo) {
        const video = document.createElement("video");
        video.className = "call-peer-video";
        video.autoplay = true;
        video.playsInline = true;
        video.srcObject = peer.remoteStream;
        card.appendChild(video);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "call-peer-placeholder";
        placeholder.textContent = shortName(displayName(getUserLikeById(peer.userId)));
        card.appendChild(placeholder);
      }

      const audio = document.createElement("audio");
      audio.autoplay = true;
      audio.srcObject = peer.remoteStream;
      card.appendChild(audio);

      const footer = document.createElement("div");
      footer.className = "call-peer-footer";

      const label = document.createElement("div");
      label.className = "call-peer-label";
      label.textContent = displayName(getUserLikeById(peer.userId));

      const status = document.createElement("div");
      status.className = "call-peer-state";
      status.textContent = peer.status === "connected"
        ? "В эфире"
        : peer.status === "reconnecting"
          ? "Р’РѕСЃСЃС‚Р°РЅР°РІР»РёРІР°РµРј СЃРІСЏР·СЊ"
        : peer.status === "declined"
          ? "Отклонил"
          : peer.status === "left"
            ? "Покинул звонок"
            : "Подключение...";

      footer.append(label, status);
      card.appendChild(footer);
      el.callRemoteGrid.appendChild(card);
    });
}

function resetCallState() {
  ensureCallStateShape();

  getCallPeers().forEach((peer) => {
    try {
      clearPeerReconnectTimer(peer);
      peer.pc && (peer.pc.onicecandidate = null);
      peer.pc && (peer.pc.ontrack = null);
      peer.pc && (peer.pc.onconnectionstatechange = null);
      peer.pc?.close?.();
    } catch {
      // ignore teardown issues
    }
  });

  for (const stream of [state.call.localStream, state.call.screenStream, ...getCallPeers().map((peer) => peer.remoteStream).filter(Boolean)]) {
    try {
      stream?.getTracks?.().forEach((track) => track.stop());
    } catch {
      // noop
    }
  }

  clearCallMediaElements();
  Object.assign(state.call, {
    active: false,
    pendingOffer: null,
    callId: null,
    chatId: null,
    peerUserId: null,
    callType: "audio",
    direction: null,
    pc: null,
    localStream: null,
    remoteStream: null,
    screenStream: null,
    pendingCandidates: [],
    pendingOffersByUserId: {},
    pendingCandidatesByUserId: {},
    memberIds: [],
    peers: {},
    isGroup: false,
    micEnabled: true,
    cameraEnabled: true,
    connecting: false,
    startedAt: 0,
    connectedAt: 0,
    historySaved: false
  });

  el.callModal.classList.add("hidden");
  el.callModal.querySelector(".call-modal")?.classList.remove("audio");
  if (el.callsContent) renderCallsPlaceholder();
}

function setCallUi(mode, statusText = "", callType = state.call.callType) {
  const isAudioOnly = callType !== "video";
  const modal = el.callModal.querySelector(".call-modal");
  el.callModal.classList.remove("hidden");
  modal?.classList.toggle("audio", !state.call.isGroup && isAudioOnly);
  el.callTitle.textContent = state.call.isGroup
    ? (callType === "video" ? "Групповой видеозвонок" : "Групповой звонок")
    : (callType === "video" ? "Видеозвонок" : "Звонок");
  el.callStatus.textContent = statusText || buildCallStatusText();
  el.callAccept.classList.toggle("hidden", mode !== "incoming");
  el.callDecline.classList.toggle("hidden", mode !== "incoming");
  el.callHangup.classList.toggle("hidden", mode === "incoming");
  el.callCloseBtn.classList.toggle("hidden", mode === "incoming");
  el.callMicBtn.classList.toggle("hidden", mode === "incoming");
  el.callCamBtn.classList.toggle("hidden", mode === "incoming" || isAudioOnly);
  el.callScreenBtn.classList.toggle("hidden", mode === "incoming" || isAudioOnly);
  el.callFullscreenBtn.classList.toggle("hidden", mode === "incoming");
  syncCallControlButtons();
  renderCallRemoteMedia();
}

function addLocalTracksToPeerConnection(pc) {
  const localStream = state.call.localStream;
  if (!localStream) return;

  const audioTrack = localStream.getAudioTracks?.()[0] || null;
  if (audioTrack) pc.addTrack(audioTrack, localStream);

  if (state.call.callType === "video") {
    const sourceStream = state.call.screenStream || localStream;
    const videoTrack = sourceStream.getVideoTracks?.()[0] || null;
    if (videoTrack) pc.addTrack(videoTrack, sourceStream);
  }
}

function detachCallPeer(peerUserId) {
  const peer = getCallPeerState(peerUserId);
  if (!peer) return;
  try {
    peer.pc && (peer.pc.onicecandidate = null);
    peer.pc && (peer.pc.ontrack = null);
    peer.pc && (peer.pc.onconnectionstatechange = null);
    peer.pc?.close?.();
  } catch {
    // noop
  }
  delete state.call.peers[String(Number(peerUserId))];
  renderCallRemoteMedia();
  renderCallsPlaceholder();
}

async function flushPeerPendingCandidates(peerUserId) {
  const peer = getCallPeerState(peerUserId);
  if (!peer?.pc || !peer.pendingCandidates?.length) return;
  const queued = peer.pendingCandidates.splice(0, peer.pendingCandidates.length);
  for (const candidate of queued) {
    try {
      await peer.pc.addIceCandidate(candidate);
    } catch {
      // ignore malformed candidates
    }
  }
}

function getCallParticipantIds() {
  ensureCallStateShape();
  return Array.from(new Set((state.call.memberIds || []).map((id) => Number(id)).filter(Boolean)));
}

function clearPeerReconnectTimer(peer) {
  if (!peer?.reconnectTimer) return;
  window.clearTimeout(peer.reconnectTimer);
  peer.reconnectTimer = 0;
}

function shouldInitiatePeerReconnect(peerUserId) {
  return Number(state.me?.id || 0) < Number(peerUserId || 0);
}

function schedulePeerReconnect(peerUserId, { immediate = false } = {}) {
  const peer = getCallPeerState(peerUserId);
  if (!peer || !state.call.active || !state.call.isGroup) return;
  if (["declined", "left"].includes(String(peer.status || ""))) return;
  if (peer.reconnectTimer) return;

  const nextAttempt = Number(peer.reconnectAttempts || 0) + 1;
  if (nextAttempt > 3) {
    detachCallPeer(peerUserId, "disconnected");
    setCallUi("active", buildCallStatusText(), state.call.callType);
    return;
  }

  peer.status = "reconnecting";
  peer.reconnectAttempts = nextAttempt;
  renderCallRemoteMedia();
  renderCallsPlaceholder();
  setCallUi("active", buildCallStatusText(), state.call.callType);

  const snapshotCallId = String(state.call.callId || "");
  const delay = immediate ? 350 : Math.min(1800, 500 + ((nextAttempt - 1) * 450));
  peer.reconnectTimer = window.setTimeout(async () => {
    clearPeerReconnectTimer(peer);
    if (!state.call.active || !state.call.isGroup) return;
    if (String(state.call.callId || "") !== snapshotCallId) return;

    if (!shouldInitiatePeerReconnect(peerUserId)) {
      renderCallRemoteMedia();
      renderCallsPlaceholder();
      return;
    }

    detachCallPeer(peerUserId, "reconnecting", { skipGroupAutoCleanup: true });
    const refreshedPeer = getCallPeerState(peerUserId, true);
    refreshedPeer.status = "reconnecting";
    refreshedPeer.reconnectAttempts = nextAttempt;

    try {
      await sendOfferToPeer(peerUserId);
      setCallUi("active", buildCallStatusText(), state.call.callType);
    } catch {
      schedulePeerReconnect(peerUserId, { immediate: false });
    }
  }, delay);
}

function createPeerConnectionForUser(peerUserId) {
  const peer = getCallPeerState(peerUserId, true);
  if (peer.pc) return peer;

  const pc = new RTCPeerConnection(RTC_CONFIG);
  peer.pc = pc;
  peer.remoteStream = new MediaStream();
  peer.pendingCandidates = state.call.pendingCandidatesByUserId?.[String(Number(peerUserId))] || peer.pendingCandidates || [];
  delete state.call.pendingCandidatesByUserId?.[String(Number(peerUserId))];
  clearPeerReconnectTimer(peer);
  peer.status = peer.status === "declined" ? "declined" : "connecting";

  addLocalTracksToPeerConnection(pc);

  pc.onicecandidate = async (event) => {
    if (!event.candidate || !state.call.active || !state.call.chatId || !state.call.callId) return;
    const candidatePayload = event.candidate.toJSON ? event.candidate.toJSON() : {
      candidate: event.candidate.candidate,
      sdpMid: event.candidate.sdpMid,
      sdpMLineIndex: event.candidate.sdpMLineIndex
    };
    try {
      await sendCallSignal("candidate", {
        toUserId: Number(peerUserId),
        chatId: state.call.chatId,
        callId: state.call.callId,
        callType: state.call.callType,
        payload: candidatePayload
      });
    } catch {
      // transient candidate errors are safe to ignore
    }
  };

  pc.ontrack = (event) => {
    const remoteStream = peer.remoteStream;
    event.streams[0]?.getTracks?.().forEach((track) => {
      const exists = remoteStream.getTracks().some((item) => item.id === track.id);
      if (!exists) remoteStream.addTrack(track);
    });
    if (!event.streams[0] && event.track) {
      const exists = remoteStream.getTracks().some((item) => item.id === event.track.id);
      if (!exists) remoteStream.addTrack(event.track);
    }
    peer.status = "connected";
    peer.connectedAt = peer.connectedAt || Date.now();
    peer.reconnectAttempts = 0;
    clearPeerReconnectTimer(peer);
    state.call.connectedAt = state.call.connectedAt || Date.now();
    state.call.connecting = false;
    setCallUi("active", buildCallStatusText(), state.call.callType);
    renderCallsPlaceholder();
  };

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "connected") {
      peer.status = "connected";
      peer.connectedAt = peer.connectedAt || Date.now();
      peer.reconnectAttempts = 0;
      clearPeerReconnectTimer(peer);
      state.call.connectedAt = state.call.connectedAt || Date.now();
      state.call.connecting = false;
      setCallUi("active", buildCallStatusText(), state.call.callType);
      renderCallsPlaceholder();
      return;
    }

    if (pc.connectionState === "disconnected" && state.call.active && state.call.isGroup) {
      schedulePeerReconnect(peerUserId, { immediate: false });
      return;
    }

    if (pc.connectionState === "failed" && state.call.active && state.call.isGroup) {
      schedulePeerReconnect(peerUserId, { immediate: true });
      return;
    }

    if (["failed", "closed"].includes(pc.connectionState)) {
      if (!state.call.active) return;
      if (!state.call.isGroup) {
        cleanupCall({ sendHangup: false, reason: "Звонок завершён." }).catch(() => {});
        return;
      }

      peer.status = pc.connectionState === "closed" ? "left" : "disconnected";
      detachCallPeer(peerUserId);
      setCallUi("active", buildCallStatusText(), state.call.callType);
    }
  };

  renderCallRemoteMedia();
  return peer;
}

async function sendOfferToPeer(peerUserId) {
  const peer = createPeerConnectionForUser(peerUserId);
  if (!peer?.pc || peer.makingOffer) return;
  if (peer.pc.signalingState !== "stable") return;

  peer.makingOffer = true;
  peer.status = "ringing";
  try {
    const offer = await peer.pc.createOffer();
    await peer.pc.setLocalDescription(offer);
    await sendCallSignal("offer", {
      toUserId: Number(peerUserId),
      chatId: state.call.chatId,
      callId: state.call.callId,
      callType: state.call.callType,
      payload: peer.pc.localDescription
    });
  } finally {
    peer.makingOffer = false;
    renderCallRemoteMedia();
  }
}

async function answerOfferFromPeer(signal) {
  const peer = createPeerConnectionForUser(signal.fromUserId);
  await peer.pc.setRemoteDescription(new RTCSessionDescription(signal.payload));
  await flushPeerPendingCandidates(signal.fromUserId);
  const answer = await peer.pc.createAnswer();
  await peer.pc.setLocalDescription(answer);
  peer.status = "connecting";
  await sendCallSignal("answer", {
    toUserId: Number(signal.fromUserId),
    chatId: state.call.chatId,
    callId: state.call.callId,
    callType: state.call.callType,
    payload: peer.pc.localDescription
  });
}

async function notifyGroupJoin(exceptUserIds = []) {
  if (!state.call.isGroup) return;
  const excluded = new Set((exceptUserIds || []).map((id) => Number(id)));
  const targets = getCallParticipantIds().filter((userId) => Number(userId) !== Number(state.me?.id) && !excluded.has(Number(userId)));
  await Promise.all(targets.map((userId) => sendCallSignal("join", {
    toUserId: Number(userId),
    chatId: state.call.chatId,
    callId: state.call.callId,
    callType: state.call.callType,
    payload: null
  }).catch(() => {})));
}

async function cleanupCall({ sendHangup = false, reason = "" } = {}) {
  ensureCallStateShape();
  const snapshot = {
    active: state.call.active,
    chatId: state.call.chatId,
    peerUserId: state.call.peerUserId,
    callId: state.call.callId,
    callType: state.call.callType,
    direction: state.call.direction,
    startedAt: state.call.startedAt,
    connectedAt: state.call.connectedAt,
    historySaved: state.call.historySaved,
    isGroup: state.call.isGroup,
    memberIds: [...getCallParticipantIds()]
  };

  if (sendHangup && snapshot.active && snapshot.chatId && snapshot.callId) {
    const targets = snapshot.isGroup
      ? snapshot.memberIds.filter((userId) => Number(userId) !== Number(state.me?.id))
      : [snapshot.peerUserId].filter(Boolean);
    await Promise.all(targets.map((userId) => sendCallSignal("hangup", {
      toUserId: Number(userId),
      chatId: snapshot.chatId,
      callId: snapshot.callId,
      callType: snapshot.callType
    }).catch(() => {})));
  }

  resetCallState();

  if (!snapshot.isGroup) {
    let status = "completed";
    if (!snapshot.connectedAt) status = snapshot.direction === "incoming" ? "missed" : "cancelled";
    await saveActiveCallLog(snapshot, status).catch(() => {});
  }

  if (reason) setStatus(el.appStatusBar, reason, "success");
}

async function startOutgoingCall(callType) {
  const chat = findChatById(state.activeChatId);
  if (!chat) return;

  if (!canUseCalls()) {
    setStatus(el.appStatusBar, "Этот браузер не поддерживает WebRTC-звонки.", "error");
    return;
  }

  if (state.call.active || state.call.pendingOffer) {
    setStatus(el.appStatusBar, "Сначала завершите текущий звонок.", "error");
    return;
  }

  const isGroup = chat.type === "group";
  let participants = [];
  if (isGroup) {
    participants = await loadChatMembers(chat.id).catch(() => []);
    participants = participants.filter((member) => Number(member.id) !== Number(state.me?.id));
    if (!participants.length) {
      setStatus(el.appStatusBar, "В группе нет других участников для звонка.", "error");
      return;
    }
  } else {
    participants = [chat.peer].filter(Boolean);
  }

  Object.assign(state.call, {
    active: true,
    pendingOffer: null,
    callId: createCallId(),
    chatId: Number(chat.id),
    peerUserId: Number(participants[0]?.id || 0),
    callType,
    direction: "outgoing",
    pendingCandidates: [],
    pendingOffersByUserId: {},
    pendingCandidatesByUserId: {},
    memberIds: participants.map((member) => Number(member.id)),
    peers: {},
    isGroup,
    connecting: true,
    startedAt: Date.now(),
    connectedAt: 0,
    historySaved: false
  });

  setCallUi("outgoing", isGroup ? `Запускаем звонок в ${getChatTitle(chat)}...` : `Звоним: ${displayName(chat.peer)}`, callType);
  setStatus(el.appStatusBar, "Готовлю защищённый звонок...");

  try {
    await ensureLocalCallStream(callType);
    for (const member of participants) {
      await sendOfferToPeer(member.id);
    }
    setCallUi("outgoing", buildCallStatusText(), callType);
    renderCallsPlaceholder();
  } catch (error) {
    await cleanupCall();
    setStatus(el.appStatusBar, isGroup
      ? "Не удалось начать групповой звонок. Проверьте доступ к микрофону и камере."
      : "Не удалось начать звонок. Проверьте доступ к микрофону и камере.", "error");
  }
}

async function acceptIncomingCall() {
  const incoming = state.call.pendingOffer;
  if (!incoming) return;

  const chat = findChatById(incoming.chatId);
  const isGroup = chat?.type === "group";
  const queuedOffers = { ...(state.call.pendingOffersByUserId || {}) };
  const memberRows = isGroup ? await loadChatMembers(incoming.chatId).catch(() => []) : [];
  const memberIds = isGroup
    ? memberRows.filter((member) => Number(member.id) !== Number(state.me?.id)).map((member) => Number(member.id))
    : [Number(incoming.fromUserId)];

  Object.assign(state.call, {
    active: true,
    pendingOffer: null,
    callId: incoming.callId,
    chatId: Number(incoming.chatId),
    peerUserId: Number(incoming.fromUserId),
    callType: incoming.callType,
    direction: "incoming",
    pendingCandidates: [],
    pendingOffersByUserId: {},
    memberIds,
    peers: {},
    isGroup,
    connecting: true,
    startedAt: incoming.receivedAt || Date.now(),
    connectedAt: 0,
    historySaved: false
  });

  setCallUi("active", isGroup ? `Подключаемся к ${getChatTitle(chat)}...` : `Подключаем ${displayName(chat?.peer || getUserLikeById(incoming.fromUserId))}...`, incoming.callType);

  try {
    await ensureLocalCallStream(incoming.callType);
    await answerOfferFromPeer(incoming);
    if (isGroup) {
      await notifyGroupJoin([incoming.fromUserId]);
    }

    for (const offer of Object.values(queuedOffers)) {
      if (!offer || Number(offer.fromUserId) === Number(incoming.fromUserId)) continue;
      try {
        await answerOfferFromPeer(offer);
      } catch {
        // ignore stale offers from peers that already renegotiated
      }
    }

    if (chat) {
      state.activeChatId = Number(chat.id);
      renderChatList();
      renderMessages(chat.id);
    }
    setCallUi("active", buildCallStatusText(), incoming.callType);
  } catch {
    await cleanupCall({ sendHangup: true });
    setStatus(el.appStatusBar, "Не удалось принять звонок.", "error");
  }
}

async function declineIncomingCall() {
  const incoming = state.call.pendingOffer;
  if (!incoming) return;

  if (!findChatById(incoming.chatId)?.type || findChatById(incoming.chatId)?.type === "private") {
    await recordCallLog({
      chatId: Number(incoming.chatId),
      callId: incoming.callId,
      peerUserId: Number(incoming.fromUserId),
      callType: incoming.callType,
      direction: "incoming",
      status: "declined",
      startedAt: incoming.receivedAt || Date.now(),
      connectedAt: 0,
      endedAt: Date.now(),
      durationSec: 0
    }).catch(() => {});
  }

  await sendCallSignal("decline", {
    toUserId: Number(incoming.fromUserId),
    chatId: Number(incoming.chatId),
    callId: incoming.callId,
    callType: incoming.callType,
    payload: null
  }).catch(() => {});

  resetCallState();
  setStatus(el.appStatusBar, "Вызов отклонён.", "success");
}

async function handleCallSignal(signal) {
  if (!signal?.event) return;
  const chat = findChatById(signal.chatId);
  const isGroupSignal = chat?.type === "group";

  if (signal.event === "join") {
    if (!state.call.active || !state.call.isGroup) return;
    if (signal.callId !== state.call.callId || Number(signal.chatId) !== Number(state.call.chatId)) return;
    if (getCallPeerState(signal.fromUserId)?.pc) return;
    await sendOfferToPeer(signal.fromUserId).catch(() => {});
    return;
  }

  if (signal.event === "offer") {
    if (state.call.active && signal.callId !== state.call.callId) {
      await sendCallSignal("decline", {
        toUserId: Number(signal.fromUserId),
        chatId: Number(signal.chatId),
        callId: signal.callId,
        callType: signal.callType,
        payload: null
      }).catch(() => {});
      return;
    }

    try {
      const offer = await decryptEnvelopePayload(signal.payload);
      const prepared = { ...signal, payload: offer, receivedAt: Date.now() };

      if (!state.call.active) {
        ensureCallStateShape();
        state.call.pendingOffersByUserId[String(Number(signal.fromUserId))] = prepared;
        if (!state.call.pendingOffer) {
          state.call.pendingOffer = prepared;
          state.call.isGroup = Boolean(isGroupSignal);
          setCallUi("incoming", isGroupSignal
            ? `${displayName(getUserLikeById(signal.fromUserId))} приглашает в ${signal.callType === "video" ? "групповой видеозвонок" : "групповой звонок"}`
            : `${displayName(chat?.peer || getUserLikeById(signal.fromUserId))} звонит`, signal.callType);
          renderCallsPlaceholder();
        }
        return;
      }

      if (signal.callId !== state.call.callId || Number(signal.chatId) !== Number(state.call.chatId)) return;
      if (!state.call.isGroup) return;
      await answerOfferFromPeer(prepared);
      setCallUi("active", buildCallStatusText(), state.call.callType);
    } catch {
      setStatus(el.appStatusBar, "Не удалось обработать входящий звонок.", "error");
    }
    return;
  }

  if (signal.event === "candidate") {
    try {
      const candidate = await decryptEnvelopePayload(signal.payload);
      const peer = getCallPeerState(signal.fromUserId, true);
      if (!state.call.active || signal.callId !== state.call.callId) {
        ensureCallStateShape();
        const key = String(Number(signal.fromUserId));
        state.call.pendingCandidatesByUserId[key] = state.call.pendingCandidatesByUserId[key] || [];
        state.call.pendingCandidatesByUserId[key].push(candidate);
        return;
      }
      if (peer.pc?.remoteDescription) {
        await peer.pc.addIceCandidate(candidate);
      } else {
        peer.pendingCandidates.push(candidate);
      }
    } catch {
      // ignore malformed candidate payloads
    }
    return;
  }

  if (signal.event === "answer") {
    if (!state.call.active || signal.callId !== state.call.callId) return;
    try {
      const answer = await decryptEnvelopePayload(signal.payload);
      const peer = getCallPeerState(signal.fromUserId);
      if (!peer?.pc) return;
      await peer.pc.setRemoteDescription(new RTCSessionDescription(answer));
      await flushPeerPendingCandidates(signal.fromUserId);
      peer.status = "connecting";
      state.call.connecting = false;
      setCallUi("active", buildCallStatusText(), state.call.callType);
    } catch {
      if (!state.call.isGroup) {
        await cleanupCall();
        setStatus(el.appStatusBar, "Не удалось завершить подключение звонка.", "error");
      }
    }
    return;
  }

  if (signal.event === "decline") {
    if (!state.call.active && !(state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId)) return;

    if (!state.call.isGroup) {
      const isCurrentCall = state.call.active && signal.callId === state.call.callId;
      const isPending = state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId;
      if (!isCurrentCall && !isPending) return;
      const pending = state.call.pendingOffer;
      if (pending && !state.call.active) {
        await recordCallLog({
          chatId: Number(pending.chatId),
          callId: pending.callId,
          peerUserId: Number(pending.fromUserId),
          callType: pending.callType,
          direction: "incoming",
          status: "missed",
          startedAt: pending.receivedAt || Date.now(),
          connectedAt: 0,
          endedAt: Date.now(),
          durationSec: 0
        }).catch(() => {});
      } else if (state.call.active) {
        await saveActiveCallLog({
          chatId: state.call.chatId,
          callId: state.call.callId,
          peerUserId: state.call.peerUserId,
          callType: state.call.callType,
          direction: state.call.direction,
          startedAt: state.call.startedAt,
          connectedAt: state.call.connectedAt,
          historySaved: false
        }, "declined");
      }
      resetCallState();
      setStatus(el.appStatusBar, "Собеседник отклонил звонок.", "error");
      return;
    }

    const peer = getCallPeerState(signal.fromUserId);
    if (peer) {
      peer.status = "declined";
      detachCallPeer(signal.fromUserId);
    }
    setCallUi("active", buildCallStatusText(), state.call.callType);
    return;
  }

  if (signal.event === "hangup") {
    if (!state.call.active && !(state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId)) return;

    if (!state.call.isGroup) {
      const isCurrentCall = state.call.active && signal.callId === state.call.callId;
      const isPending = state.call.pendingOffer && signal.callId === state.call.pendingOffer.callId;
      if (!isCurrentCall && !isPending) return;
      const pending = state.call.pendingOffer;
      if (pending && !state.call.active) {
        await recordCallLog({
          chatId: Number(pending.chatId),
          callId: pending.callId,
          peerUserId: Number(pending.fromUserId),
          callType: pending.callType,
          direction: "incoming",
          status: "missed",
          startedAt: pending.receivedAt || Date.now(),
          connectedAt: 0,
          endedAt: Date.now(),
          durationSec: 0
        }).catch(() => {});
      } else if (state.call.active) {
        await saveActiveCallLog({
          chatId: state.call.chatId,
          callId: state.call.callId,
          peerUserId: state.call.peerUserId,
          callType: state.call.callType,
          direction: state.call.direction,
          startedAt: state.call.startedAt,
          connectedAt: state.call.connectedAt,
          historySaved: false
        }, state.call.connectedAt ? "completed" : "missed");
      }
      resetCallState();
      setStatus(el.appStatusBar, "Собеседник завершил звонок.", "success");
      return;
    }

    detachCallPeer(signal.fromUserId);
    setCallUi("active", buildCallStatusText(), state.call.callType);
  }
}

async function toggleScreenShare() {
  if (state.call.callType !== "video") return;
  const peers = getCallPeers();
  if (!peers.length) return;

  if (state.call.screenStream) {
    const cameraTrack = state.call.localStream?.getVideoTracks?.()[0] || null;
    for (const peer of peers) {
      const sender = peer.pc?.getSenders?.().find((item) => item.track?.kind === "video");
      if (sender && cameraTrack) await sender.replaceTrack(cameraTrack).catch(() => {});
    }
    try {
      state.call.screenStream.getTracks().forEach((track) => track.stop());
    } catch {
      // noop
    }
    state.call.screenStream = null;
    el.localVideo.srcObject = state.call.localStream;
    syncCallControlButtons();
    return;
  }

  if (!navigator.mediaDevices?.getDisplayMedia) return;

  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const screenTrack = stream.getVideoTracks()[0];
    await Promise.all(peers.map(async (peer) => {
      const sender = peer.pc?.getSenders?.().find((item) => item.track?.kind === "video");
      if (sender && screenTrack) await sender.replaceTrack(screenTrack);
    }));
    state.call.screenStream = stream;
    el.localVideo.srcObject = stream;
    screenTrack.addEventListener("ended", () => {
      if (state.call.screenStream === stream) toggleScreenShare().catch(() => {});
    }, { once: true });
    syncCallControlButtons();
  } catch {
    setStatus(el.appStatusBar, "Не удалось включить демонстрацию экрана.", "error");
  }
}

function renderCallsPlaceholder() {
  el.callsContent.innerHTML = "";

  if (state.call.active || state.call.pendingOffer) {
    const live = document.createElement("div");
    live.className = "empty-chat";
    live.textContent = buildCallStatusText() || "Звонок активен.";
    el.callsContent.appendChild(live);
  }

  if (!state.call.active && !state.call.pendingOffer && !state.callLogs.length) {
    const empty = document.createElement("div");
    empty.className = "empty-chat";
    empty.textContent = "Звонки уже работают прямо из чата: личные и первые групповые аудио/видео-сессии через WebRTC.";
    el.callsContent.appendChild(empty);
    return;
  }

  if (!state.callLogs.length) return;

  state.callLogs.forEach((row) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "call-log-card";

    const top = document.createElement("div");
    top.className = "call-log-top";

    const name = document.createElement("div");
    name.className = "call-log-name";
    name.textContent = displayName(row.peer);

    const time = document.createElement("div");
    time.className = "call-log-time";
    time.textContent = formatDateTime(row.startedAt);

    top.append(name, time);

    const meta = document.createElement("div");
    meta.className = "call-log-meta";
    meta.textContent = getCallStatusLabel(row);

    card.append(top, meta);
    card.addEventListener("click", async () => {
      try {
        await openChat(row.chatId);
      } catch {
        // ignore broken history links
      }
    });

    el.callsContent.appendChild(card);
  });
}

function getCallLogTitle(row) {
  if (row?.chatType === "group" || row?.chatType === "channel") {
    return String(row.chatTitle || `Чат #${row.chatId || ""}`);
  }
  return displayName(row?.peer);
}

function getCallStatusLabel(row) {
  const type = row?.chatType === "group"
    ? (row.callType === "video" ? "Групповой видеозвонок" : "Групповой звонок")
    : (row?.callType === "video" ? "Видеозвонок" : "Звонок");
  const statusMap = {
    completed: row?.durationSec > 0 ? `Завершён • ${formatDuration(row.durationSec)}` : "Завершён",
    declined: row?.direction === "incoming" ? "Отклонён" : "Отклонён собеседником",
    missed: "Пропущен",
    cancelled: "Отменён",
    failed: "Не удался"
  };
  return `${type} • ${statusMap[row?.status] || "Завершён"}`;
}

function buildCallStatusText() {
  ensureCallStateShape();
  const peers = getCallPeers();
  if (!state.call.active) {
    if (state.call.pendingOffer) {
      const caller = displayName(getUserLikeById(state.call.pendingOffer.fromUserId));
      if (state.call.isGroup) {
        return `${caller} приглашает в ${state.call.callType === "video" ? "групповой видеозвонок" : "групповой звонок"}.`;
      }
      return `${caller} звонит.`;
    }
    return "";
  }

  if (!state.call.isGroup) {
    const peer = displayName(getUserLikeById(state.call.peerUserId));
    const connected = peers.some((item) => item.status === "connected");
    return connected ? `Защищённое соединение с ${peer} установлено.` : `Ожидаем ответ от ${peer}.`;
  }

  const liveStatuses = new Set(["new", "ringing", "connecting", "connected", "reconnecting"]);
  const connected = peers.filter((item) => item.status === "connected").length;
  const livePeers = peers.filter((item) => liveStatuses.has(String(item.status || ""))).length;
  const reconnecting = peers.filter((item) => item.status === "reconnecting").length;
  if (connected > 0) {
    return `Групповой звонок активен • участников в эфире: ${connected + 1}`;
  }
  if (reconnecting > 0) {
    return "Р’РѕСЃСЃС‚Р°РЅР°РІР»РёРІР°РµРј СЃРѕРµРґРёРЅРµРЅРёРµ СЃ СѓС‡Р°СЃС‚РЅРёРєР°РјРё...";
  }
  if (livePeers > 0) {
    return "Ожидаем подключения участников...";
  }
  return "Вы остались в звонке один.";
}

function renderCallRemoteMedia() {
  ensureCallStateShape();
  const peers = getCallPeers();

  if (!state.call.active && !state.call.pendingOffer) {
    clearCallMediaElements();
    return;
  }

  el.localVideo.srcObject = state.call.screenStream || state.call.localStream || null;

  if (!state.call.isGroup) {
    el.remoteVideo.classList.remove("hidden");
    el.callRemoteGrid.innerHTML = "";
    const peer = peers[0] || null;
    const remoteStream = peer?.remoteStream || null;
    el.remoteVideo.srcObject = remoteStream;
    el.remoteAudio.srcObject = remoteStream;
    return;
  }

  el.remoteVideo.srcObject = null;
  el.remoteAudio.srcObject = null;
  el.remoteVideo.classList.add("hidden");
  el.callRemoteGrid.innerHTML = "";

  if (!peers.length) {
    const empty = document.createElement("div");
    empty.className = "call-peer-empty";
    empty.textContent = "Ждём участников группы...";
    el.callRemoteGrid.appendChild(empty);
    return;
  }

  peers
    .sort((a, b) => String(displayName(getUserLikeById(a.userId))).localeCompare(String(displayName(getUserLikeById(b.userId)))))
    .forEach((peer) => {
      const card = document.createElement("div");
      card.className = "call-peer-tile";

      const hasVideo = Boolean(peer.remoteStream?.getVideoTracks?.().length);
      if (hasVideo) {
        const video = document.createElement("video");
        video.className = "call-peer-video";
        video.autoplay = true;
        video.playsInline = true;
        video.srcObject = peer.remoteStream;
        card.appendChild(video);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "call-peer-placeholder";
        placeholder.textContent = shortName(displayName(getUserLikeById(peer.userId)));
        card.appendChild(placeholder);
      }

      const audio = document.createElement("audio");
      audio.autoplay = true;
      audio.srcObject = peer.remoteStream;
      card.appendChild(audio);

      const footer = document.createElement("div");
      footer.className = "call-peer-footer";

      const label = document.createElement("div");
      label.className = "call-peer-label";
      label.textContent = displayName(getUserLikeById(peer.userId));

      const status = document.createElement("div");
      status.className = "call-peer-state";
      status.textContent = peer.status === "connected"
        ? "В эфире"
        : peer.status === "declined"
          ? "Отклонил"
          : peer.status === "left"
            ? "Покинул звонок"
            : peer.status === "disconnected"
              ? "Отключился"
              : "Подключение...";

      footer.append(label, status);
      card.appendChild(footer);
      el.callRemoteGrid.appendChild(card);
    });
}

function detachCallPeer(peerUserId, finalStatus = null, options = {}) {
  const { skipGroupAutoCleanup = false } = options;
  const peer = getCallPeerState(peerUserId);
  if (!peer) return;
  clearPeerReconnectTimer(peer);

  try {
    peer.pc && (peer.pc.onicecandidate = null);
    peer.pc && (peer.pc.ontrack = null);
    peer.pc && (peer.pc.onconnectionstatechange = null);
    peer.pc?.close?.();
  } catch {
    // noop
  }

  try {
    peer.remoteStream?.getTracks?.().forEach((track) => track.stop());
  } catch {
    // noop
  }

  peer.pc = null;
  peer.remoteStream = null;
  peer.makingOffer = false;
  peer.pendingCandidates = [];
  peer.status = finalStatus || peer.status || "left";

  renderCallRemoteMedia();
  renderCallsPlaceholder();

  if (!skipGroupAutoCleanup && state.call.active && state.call.isGroup) {
    const hasLivePeers = getCallPeers().some((item) => ["new", "ringing", "connecting", "connected", "reconnecting"].includes(String(item.status || "")));
    if (!hasLivePeers) {
      cleanupCall({ sendHangup: false, reason: "Групповой звонок завершён." }).catch(() => {});
    }
  }
}

async function cleanupCall({ sendHangup = false, reason = "" } = {}) {
  ensureCallStateShape();
  const snapshot = {
    active: state.call.active,
    chatId: state.call.chatId,
    peerUserId: state.call.peerUserId,
    callId: state.call.callId,
    callType: state.call.callType,
    direction: state.call.direction,
    startedAt: state.call.startedAt,
    connectedAt: state.call.connectedAt,
    historySaved: state.call.historySaved,
    isGroup: state.call.isGroup,
    memberIds: [...getCallParticipantIds()]
  };

  if (sendHangup && snapshot.active && snapshot.chatId && snapshot.callId) {
    const targets = snapshot.isGroup
      ? snapshot.memberIds.filter((userId) => Number(userId) !== Number(state.me?.id))
      : [snapshot.peerUserId].filter(Boolean);
    await Promise.all(targets.map((userId) => sendCallSignal("hangup", {
      toUserId: Number(userId),
      chatId: snapshot.chatId,
      callId: snapshot.callId,
      callType: snapshot.callType
    }).catch(() => {})));
  }

  resetCallState();

  let status = "completed";
  if (!snapshot.connectedAt) {
    status = snapshot.direction === "incoming" ? "missed" : "cancelled";
  }

  await recordCallLog({
    chatId: snapshot.chatId,
    callId: snapshot.callId,
    peerUserId: snapshot.isGroup ? 0 : Number(snapshot.peerUserId || 0),
    callType: snapshot.callType,
    direction: snapshot.direction,
    status,
    startedAt: snapshot.startedAt || Date.now(),
    connectedAt: snapshot.connectedAt || 0,
    endedAt: Date.now(),
    durationSec: snapshot.connectedAt ? Math.max(0, Math.floor((Date.now() - snapshot.connectedAt) / 1000)) : 0
  }).catch(() => {});

  if (snapshot.isGroup && snapshot.chatId) {
    const session = getActiveCallSession(snapshot.chatId);
    if (session) {
      const remaining = (session.participantIds || []).filter((id) => Number(id) !== Number(state.me?.id));
      if (remaining.length) setActiveCallSession({ ...session, participantIds: remaining });
      else clearActiveCallSession(snapshot.chatId);
    }
    updateHeader(findChatById(snapshot.chatId));
    renderChatList();
  }

  if (reason) setStatus(el.appStatusBar, reason, "success");
}

async function declineIncomingCall() {
  const incoming = state.call.pendingOffer;
  if (!incoming) return;
  const chat = findChatById(incoming.chatId);
  const isGroup = chat?.type === "group";

  await recordCallLog({
    chatId: Number(incoming.chatId),
    callId: incoming.callId,
    peerUserId: isGroup ? 0 : Number(incoming.fromUserId),
    callType: incoming.callType,
    direction: "incoming",
    status: "declined",
    startedAt: incoming.receivedAt || Date.now(),
    connectedAt: 0,
    endedAt: Date.now(),
    durationSec: 0
  }).catch(() => {});

  await sendCallSignal("decline", {
    toUserId: Number(incoming.fromUserId),
    chatId: Number(incoming.chatId),
    callId: incoming.callId,
    callType: incoming.callType,
    payload: null
  }).catch(() => {});

  resetCallState();
  setStatus(el.appStatusBar, "Вызов отклонён.", "success");
}

function renderCallsPlaceholder() {
  el.callsContent.innerHTML = "";

  if (state.call.active || state.call.pendingOffer) {
    const live = document.createElement("div");
    live.className = "empty-chat";
    live.textContent = buildCallStatusText() || "Звонок активен.";
    el.callsContent.appendChild(live);
  }

  if (!state.call.active && !state.call.pendingOffer && !state.callLogs.length) {
    const empty = document.createElement("div");
    empty.className = "empty-chat";
    empty.textContent = "Звонки уже работают прямо из чата: личные и первые групповые аудио/видео-сессии через WebRTC.";
    el.callsContent.appendChild(empty);
    return;
  }

  if (!state.callLogs.length) return;

  state.callLogs.forEach((row) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "call-log-card";

    const top = document.createElement("div");
    top.className = "call-log-top";

    const name = document.createElement("div");
    name.className = "call-log-name";
    name.textContent = getCallLogTitle(row);

    const time = document.createElement("div");
    time.className = "call-log-time";
    time.textContent = formatDateTime(row.startedAt);

    top.append(name, time);

    const meta = document.createElement("div");
    meta.className = "call-log-meta";
    meta.textContent = getCallStatusLabel(row);

    card.append(top, meta);
    card.addEventListener("click", async () => {
      try {
        await openChat(row.chatId);
      } catch {
        // ignore broken history links
      }
    });

    el.callsContent.appendChild(card);
  });
}

function getActiveCallSession(chatId) {
  return state.activeCallSessionsByChatId.get(Number(chatId)) || null;
}

function setActiveCallSession(session) {
  if (!session?.chatId || !session?.callId) return;
  state.activeCallSessionsByChatId.set(Number(session.chatId), {
    ...session,
    chatId: Number(session.chatId),
    participantIds: Array.isArray(session.participantIds)
      ? session.participantIds.map((id) => Number(id)).filter(Boolean)
      : []
  });
}

function clearActiveCallSession(chatId) {
  state.activeCallSessionsByChatId.delete(Number(chatId));
}

function getGroupChatStatus(chat) {
  const activeSession = getActiveCallSession(chat.id);
  const base = `Группа • участников: ${Number(chat.membersCount || 0)} • сообщения шифруются на устройствах участников`;
  if (!activeSession) return base;
  const liveCount = Math.max(1, Number(activeSession.participantCount || activeSession.participantIds?.length || 0));
  return `${base} • активен ${activeSession.callType === "video" ? "видеозвонок" : "звонок"} (${liveCount})`;
}

async function joinExistingGroupCall(chat, session, requestedCallType = "audio") {
  const participantIds = (session?.participantIds || [])
    .map((id) => Number(id))
    .filter((id) => id && Number(id) !== Number(state.me?.id));
  if (!participantIds.length) throw new Error("GROUP_CALL_EMPTY");

  Object.assign(state.call, {
    active: true,
    pendingOffer: null,
    callId: String(session.callId),
    chatId: Number(chat.id),
    peerUserId: Number(participantIds[0] || 0),
    callType: session.callType === "video" ? "video" : requestedCallType,
    direction: "outgoing",
    pendingCandidates: [],
    pendingOffersByUserId: {},
    pendingCandidatesByUserId: {},
    memberIds: participantIds,
    peers: {},
    isGroup: true,
    connecting: true,
    startedAt: Number(session.startedAt || Date.now()),
    connectedAt: 0,
    historySaved: false
  });

  setCallUi("outgoing", `Подключаемся к активному звонку в ${getChatTitle(chat)}...`, state.call.callType);
  setStatus(el.appStatusBar, "Подключаюсь к активному групповому звонку...");

  try {
    await ensureLocalCallStream(state.call.callType);
    await notifyGroupJoin();
    setActiveCallSession({
      ...session,
      participantIds: Array.from(new Set([...(session.participantIds || []), Number(state.me?.id || 0)]))
    });
    setCallUi("active", buildCallStatusText(), state.call.callType);
    renderCallsPlaceholder();
  } catch (error) {
    await cleanupCall();
    throw error;
  }
}

function updateHeader(chat = null) {
  if (!chat) {
    el.chatAvatar.textContent = "S";
    el.chatName.textContent = "Выберите чат";
    el.chatStatus.textContent = "Дизайн из v1, шифрование и realtime из v2.";
    el.textInput.disabled = true;
    el.sendBtn.disabled = true;
    el.callAudioBtn.classList.add("hidden");
    el.callVideoBtn.classList.add("hidden");
    el.chatManageBtn.classList.add("hidden");
    return;
  }

  const title = getChatTitle(chat);
  el.chatAvatar.textContent = shortName(title);
  el.chatName.textContent = title;

  if (chat.type === "private") {
    const online = state.onlineUserIds.has(Number(chat.peer?.id || 0));
    el.chatStatus.textContent = online
      ? "В сети. Сообщения шифруются на вашем устройстве."
      : "Не в сети. Сообщение останется зашифрованным до получения.";
    el.textInput.disabled = false;
    el.sendBtn.disabled = false;
  } else if (chat.type === "group") {
    el.chatStatus.textContent = getGroupChatStatus(chat);
    el.textInput.disabled = false;
    el.sendBtn.disabled = false;
  } else {
    const isOwner = Number(chat.ownerId || 0) === Number(state.me?.id || 0);
    el.chatStatus.textContent = `Канал • участников: ${Number(chat.membersCount || 0)} • защищённая публикация${isOwner ? " • вы можете публиковать" : ""}`;
    el.textInput.disabled = !isOwner;
    el.sendBtn.disabled = !isOwner;
  }

  el.callAudioBtn.classList.toggle("hidden", !canCallInChat(chat));
  el.callVideoBtn.classList.toggle("hidden", !canCallInChat(chat));
  el.chatManageBtn.classList.toggle("hidden", !canManageChat(chat));
}

async function startOutgoingCall(callType) {
  const chat = findChatById(state.activeChatId);
  if (!chat) return;

  if (!canUseCalls()) {
    setStatus(el.appStatusBar, "Этот браузер не поддерживает WebRTC-звонки.", "error");
    return;
  }

  if (state.call.active || state.call.pendingOffer) {
    setStatus(el.appStatusBar, "Сначала завершите текущий звонок.", "error");
    return;
  }

  if (chat.type === "group") {
    const activeSession = getActiveCallSession(chat.id);
    const otherParticipants = (activeSession?.participantIds || [])
      .map((id) => Number(id))
      .filter((id) => id && Number(id) !== Number(state.me?.id));
    if (activeSession?.callId && otherParticipants.length) {
      try {
        await joinExistingGroupCall(chat, activeSession, callType);
      } catch {
        setStatus(el.appStatusBar, "Не удалось подключиться к активному групповому звонку.", "error");
      }
      return;
    }
    if (activeSession?.callId && !otherParticipants.length) {
      clearActiveCallSession(chat.id);
      updateHeader(chat);
    }
  }

  if (chat.type === "group") {
    const participants = await loadChatMembers(chat.id).catch(() => []);
    const others = participants.filter((member) => Number(member.id) !== Number(state.me?.id));
    if (!others.length) {
      setStatus(el.appStatusBar, "В группе нет других участников для звонка.", "error");
      return;
    }
  }

  const isGroup = chat.type === "group";
  let participants = [];
  if (isGroup) {
    participants = await loadChatMembers(chat.id).catch(() => []);
    participants = participants.filter((member) => Number(member.id) !== Number(state.me?.id));
  } else {
    participants = [chat.peer].filter(Boolean);
  }

  Object.assign(state.call, {
    active: true,
    pendingOffer: null,
    callId: createCallId(),
    chatId: Number(chat.id),
    peerUserId: Number(participants[0]?.id || 0),
    callType,
    direction: "outgoing",
    pendingCandidates: [],
    pendingOffersByUserId: {},
    pendingCandidatesByUserId: {},
    memberIds: participants.map((member) => Number(member.id)),
    peers: {},
    isGroup,
    connecting: true,
    startedAt: Date.now(),
    connectedAt: 0,
    historySaved: false
  });

  setCallUi("outgoing", isGroup ? `Запускаем звонок в ${getChatTitle(chat)}...` : `Звоним: ${displayName(chat.peer)}`, callType);
  setStatus(el.appStatusBar, "Готовлю защищённый звонок...");

  try {
    await ensureLocalCallStream(callType);
    for (const member of participants) {
      await sendOfferToPeer(member.id);
    }
    if (isGroup) {
      setActiveCallSession({
        chatId: Number(chat.id),
        callId: state.call.callId,
        callType,
        startedAt: state.call.startedAt,
        participantIds: [Number(state.me?.id || 0)]
      });
      updateHeader(chat);
    }
    setCallUi("outgoing", buildCallStatusText(), callType);
    renderCallsPlaceholder();
  } catch (error) {
    await cleanupCall();
    setStatus(el.appStatusBar, isGroup
      ? "Не удалось начать групповой звонок. Проверьте доступ к микрофону и камере."
      : "Не удалось начать звонок. Проверьте доступ к микрофону и камере.", "error");
  }
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      state.chatMembersByChatId.delete(Number(payload.chat.id));
      upsertChat(payload.chat);
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "call_presence") {
      if (payload.session) setActiveCallSession(payload.session);
      else clearActiveCallSession(payload.chatId);

      if (state.call.active && state.call.isGroup && Number(payload.chatId) === Number(state.call.chatId)) {
        if (payload.session?.callId === state.call.callId) {
          state.call.memberIds = (payload.session.participantIds || [])
            .map((id) => Number(id))
            .filter((id) => id && Number(id) !== Number(state.me?.id));
        } else if (!payload.session) {
          cleanupCall({ sendHangup: false, reason: "Групповой звонок завершён." }).catch(() => {});
        }
      }

      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "message" && payload.message) {
      const resolved = payload.message.kind === "system" || payload.message.kind === "plain"
        ? payload.message
        : await decryptMessage(payload.message).catch(() => ({
          ...payload.message,
          text: "[Не удалось расшифровать сообщение]"
        }));

      const chatId = Number(resolved.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(resolved);
      state.messagesByChatId.set(chatId, list);
      const chat = findChatById(chatId);
      if (chat) upsertChat({ ...chat, lastMessageAt: resolved.createdAt, lastPreviewText: resolved.text || "" });
      renderChatList();
      if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "Не удалось отправить действие на сервер.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...");
      window.setTimeout(connectSocket, 1500);
    }
  });
}

function canJoinActiveCall(chat) {
  if (!chat || chat.type !== "group") return false;
  const session = getActiveCallSession(chat.id);
  if (!session?.callId) return false;
  const others = (session.participantIds || [])
    .map((id) => Number(id))
    .filter((id) => id && Number(id) !== Number(state.me?.id));
  if (!others.length) return false;

  const alreadyInSameCall = state.call.active &&
    state.call.isGroup &&
    Number(state.call.chatId) === Number(chat.id) &&
    String(state.call.callId || "") === String(session.callId || "");
  return !alreadyInSameCall;
}

async function handleJoinCallButton() {
  const chat = findChatById(state.activeChatId);
  if (!chat || chat.type !== "group") return;

  const session = getActiveCallSession(chat.id);
  if (!session?.callId) {
    setStatus(el.appStatusBar, "Активный звонок в этой группе уже завершён.");
    updateHeader(chat);
    renderChatList();
    return;
  }

  if (state.call.active && state.call.isGroup && Number(state.call.chatId) === Number(chat.id) && String(state.call.callId || "") === String(session.callId || "")) {
    setCallUi("active", buildCallStatusText(), state.call.callType);
    return;
  }

  if (state.call.active || state.call.pendingOffer) {
    setStatus(el.appStatusBar, "Сначала завершите текущий звонок.", "error");
    return;
  }

  try {
    await joinExistingGroupCall(chat, session, session.callType || "audio");
    updateHeader(chat);
    renderChatList();
  } catch {
    setStatus(el.appStatusBar, "Не удалось подключиться к активному групповому звонку.", "error");
  }
}

function updateHeader(chat = null) {
  if (!chat) {
    el.chatAvatar.textContent = "S";
    el.chatName.textContent = "Выберите чат";
    el.chatStatus.textContent = "Дизайн из v1, шифрование и realtime из v2.";
    el.textInput.disabled = true;
    el.sendBtn.disabled = true;
    el.joinCallBtn?.classList.add("hidden");
    el.callAudioBtn.classList.add("hidden");
    el.callVideoBtn.classList.add("hidden");
    el.chatManageBtn.classList.add("hidden");
    return;
  }

  const title = getChatTitle(chat);
  const activeSession = chat.type === "group" ? getActiveCallSession(chat.id) : null;
  const canJoin = canJoinActiveCall(chat);
  el.chatAvatar.textContent = shortName(title);
  el.chatName.textContent = title;

  if (chat.type === "private") {
    const online = state.onlineUserIds.has(Number(chat.peer?.id || 0));
    el.chatStatus.textContent = online
      ? "В сети. Сообщения шифруются на вашем устройстве."
      : "Не в сети. Сообщение останется зашифрованным до получения.";
    el.textInput.disabled = false;
    el.sendBtn.disabled = false;
  } else if (chat.type === "group") {
    let status = getGroupChatStatus(chat);
    if (activeSession?.callId) {
      const participants = Math.max(1, Number(activeSession.participantCount || activeSession.participantIds?.length || 0));
      status = `${status}${canJoin ? " • можно войти сейчас" : ""}`;
      if (state.call.active && state.call.isGroup && Number(state.call.chatId) === Number(chat.id) && String(state.call.callId || "") === String(activeSession.callId || "")) {
        status = `Групповой звонок активен • участников в эфире: ${participants}`;
      }
    }
    el.chatStatus.textContent = status;
    el.textInput.disabled = false;
    el.sendBtn.disabled = false;
  } else {
    const isOwner = Number(chat.ownerId || 0) === Number(state.me?.id || 0);
    el.chatStatus.textContent = `Канал • участников: ${Number(chat.membersCount || 0)} • защищённая публикация${isOwner ? " • вы можете публиковать" : ""}`;
    el.textInput.disabled = !isOwner;
    el.sendBtn.disabled = !isOwner;
  }

  el.joinCallBtn?.classList.toggle("hidden", !canJoin);
  el.callAudioBtn.classList.toggle("hidden", !canCallInChat(chat));
  el.callVideoBtn.classList.toggle("hidden", !canCallInChat(chat));
  el.chatManageBtn.classList.toggle("hidden", !canManageChat(chat));
}

function renderChatList() {
  const query = String(el.userSearchInput.value || "").trim().toLowerCase();
  el.chatListContent.innerHTML = "";

  if (state.activeTab !== "chats") {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = state.activeTab === "calls"
      ? "Раздел звонков вынесен в центральную панель."
      : "Раздел новостей вынесен в центральную панель.";
    el.chatListContent.appendChild(box);
    return;
  }

  const existingPeerIds = new Set(
    state.chats
      .filter((chat) => chat.type === "private" && chat.peer?.id)
      .map((chat) => Number(chat.peer.id))
  );
  const filteredChats = state.chats.filter((chat) => {
    const preview = (state.messagesByChatId.get(Number(chat.id)) || []).at(-1)?.text || chat.lastPreviewText || "";
    return !query || getChatTitle(chat).toLowerCase().includes(query) || preview.toLowerCase().includes(query);
  });
  const filteredUsers = state.users.filter((user) => !existingPeerIds.has(Number(user.id)) && (!query || displayName(user).toLowerCase().includes(query)));

  const addItem = ({ title, subtitle, active = false, online = false, onClick }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `chatItem ${active ? "active" : ""}`;
    button.innerHTML = `
      <div class="avatar">${shortName(title)}</div>
      <div class="info">
        <div class="name">${title}</div>
        <div class="last-message">${subtitle}</div>
      </div>
      <div class="chat-presence-dot ${online ? "online" : ""}"></div>
    `;
    button.addEventListener("click", onClick);
    el.chatListContent.appendChild(button);
  };

  filteredChats.forEach((chat) => {
    const messages = state.messagesByChatId.get(Number(chat.id)) || [];
    const lastMessage = messages[messages.length - 1];
    const activeSession = chat.type === "group" ? getActiveCallSession(chat.id) : null;
    const callSuffix = activeSession?.callId
      ? ` • ${activeSession.callType === "video" ? "идёт видеозвонок" : "идёт звонок"}`
      : "";
    addItem({
      title: getChatTitle(chat),
      subtitle: `${lastMessage?.text || chat.lastPreviewText || (chat.type === "private" ? "Сквозное шифрование активно" : (chat.type === "channel" ? "Канал" : "Группа"))}${callSuffix}`,
      active: Number(chat.id) === Number(state.activeChatId),
      online: chat.type === "private"
        ? state.onlineUserIds.has(Number(chat.peer?.id || 0))
        : Boolean(activeSession?.callId),
      onClick: () => openChat(chat.id)
    });
  });

  filteredUsers.forEach((user) => {
    addItem({
      title: displayName(user),
      subtitle: user.tag ? `@${user.tag}` : "Откройте защищённый диалог",
      online: state.onlineUserIds.has(Number(user.id)),
      onClick: () => createOrOpenPrivateChat(user.id)
    });
  });

  if (!el.chatListContent.children.length) {
    const box = document.createElement("div");
    box.className = "empty-chat";
    box.style.margin = "20px";
    box.textContent = query ? "Ничего не найдено." : "Пока нет чатов. Выберите пользователя ниже или создайте группу.";
    el.chatListContent.appendChild(box);
  }
}

async function init() {
  applyServerUrlFromQuery();
  if (isClientShellMode() && !getServerBaseUrl()) {
    saveServerUrl(getDefaultServerBaseUrl());
  }
  const lastLogin = localStorage.getItem(STORAGE_KEYS.lastLogin) || "";
  el.loginInput.value = lastLogin;
  setAuthMode("login");
  applyTheme(state.theme);
  bindEvents();
  checkForAppUpdate().catch(() => {});
  syncDesktopClientPatch().catch(() => {});

  if (isClientShellMode() && !getServerBaseUrl()) {
    showServerSetup();
    return;
  }

  if (state.token) {
    setStatus(el.authStatus, "Для доступа к зашифрованным чатам войдите повторно.");
  }
}

init().catch(() => {
  resetAppState();
  saveToken("");
  clearSessionPassword();
  showAuth();
});
bindGroupEvents();

function buildCallStatusText() {
  ensureCallStateShape();
  const peers = getCallPeers();
  if (!state.call.active) {
    if (state.call.pendingOffer) {
      const caller = displayName(getUserLikeById(state.call.pendingOffer.fromUserId));
      if (state.call.isGroup) {
        return `${caller} \u043f\u0440\u0438\u0433\u043b\u0430\u0448\u0430\u0435\u0442 \u0432 ${state.call.callType === "video" ? "\u0433\u0440\u0443\u043f\u043f\u043e\u0432\u043e\u0439 \u0432\u0438\u0434\u0435\u043e\u0437\u0432\u043e\u043d\u043e\u043a" : "\u0433\u0440\u0443\u043f\u043f\u043e\u0432\u043e\u0439 \u0437\u0432\u043e\u043d\u043e\u043a"}.`;
      }
      return `${caller} \u0437\u0432\u043e\u043d\u0438\u0442.`;
    }
    return "";
  }

  if (!state.call.isGroup) {
    const peer = displayName(getUserLikeById(state.call.peerUserId));
    const connected = peers.some((item) => item.status === "connected");
    return connected
      ? `\u0417\u0430\u0449\u0438\u0449\u0451\u043d\u043d\u043e\u0435 \u0441\u043e\u0435\u0434\u0438\u043d\u0435\u043d\u0438\u0435 \u0441 ${peer} \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u043b\u0435\u043d\u043e.`
      : `\u041e\u0436\u0438\u0434\u0430\u0435\u043c \u043e\u0442\u0432\u0435\u0442 \u043e\u0442 ${peer}.`;
  }

  const connected = peers.filter((item) => item.status === "connected").length;
  const reconnecting = peers.filter((item) => item.status === "reconnecting").length;
  const liveStatuses = new Set(["new", "ringing", "connecting", "connected", "reconnecting"]);
  const livePeers = peers.filter((item) => liveStatuses.has(String(item.status || ""))).length;
  if (connected > 0) {
    return `\u0413\u0440\u0443\u043f\u043f\u043e\u0432\u043e\u0439 \u0437\u0432\u043e\u043d\u043e\u043a \u0430\u043a\u0442\u0438\u0432\u0435\u043d • \u0443\u0447\u0430\u0441\u0442\u043d\u0438\u043a\u043e\u0432 \u0432 \u044d\u0444\u0438\u0440\u0435: ${connected + 1}`;
  }
  if (reconnecting > 0) {
    return "\u0412\u043e\u0441\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u0435\u043c \u0441\u043e\u0435\u0434\u0438\u043d\u0435\u043d\u0438\u0435 \u0441 \u0443\u0447\u0430\u0441\u0442\u043d\u0438\u043a\u0430\u043c\u0438...";
  }
  if (livePeers > 0) {
    return "\u041e\u0436\u0438\u0434\u0430\u0435\u043c \u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u044f \u0443\u0447\u0430\u0441\u0442\u043d\u0438\u043a\u043e\u0432...";
  }
  return "\u0412\u044b \u043e\u0441\u0442\u0430\u043b\u0438\u0441\u044c \u0432 \u0437\u0432\u043e\u043d\u043a\u0435 \u043e\u0434\u0438\u043d.";
}

function renderCallRemoteMedia() {
  ensureCallStateShape();
  const peers = getCallPeers();

  if (!state.call.active && !state.call.pendingOffer) {
    clearCallMediaElements();
    return;
  }

  el.localVideo.srcObject = state.call.screenStream || state.call.localStream || null;

  if (!state.call.isGroup) {
    el.remoteVideo.classList.remove("hidden");
    el.callRemoteGrid.innerHTML = "";
    const peer = peers[0] || null;
    const remoteStream = peer?.remoteStream || null;
    el.remoteVideo.srcObject = remoteStream;
    el.remoteAudio.srcObject = remoteStream;
    return;
  }

  el.remoteVideo.srcObject = null;
  el.remoteAudio.srcObject = null;
  el.remoteVideo.classList.add("hidden");
  el.callRemoteGrid.innerHTML = "";

  if (!peers.length) {
    const empty = document.createElement("div");
    empty.className = "call-peer-empty";
    empty.textContent = "\u0416\u0434\u0451\u043c \u0443\u0447\u0430\u0441\u0442\u043d\u0438\u043a\u043e\u0432 \u0433\u0440\u0443\u043f\u043f\u044b...";
    el.callRemoteGrid.appendChild(empty);
    return;
  }

  const statusLabels = {
    connected: "\u0412 \u044d\u0444\u0438\u0440\u0435",
    reconnecting: "\u0412\u043e\u0441\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u0435\u043c \u0441\u0432\u044f\u0437\u044c",
    declined: "\u041e\u0442\u043a\u043b\u043e\u043d\u0438\u043b",
    left: "\u041f\u043e\u043a\u0438\u043d\u0443\u043b \u0437\u0432\u043e\u043d\u043e\u043a",
    disconnected: "\u041e\u0442\u043a\u043b\u044e\u0447\u0438\u043b\u0441\u044f"
  };

  peers
    .sort((a, b) => String(displayName(getUserLikeById(a.userId))).localeCompare(String(displayName(getUserLikeById(b.userId)))))
    .forEach((peer) => {
      const card = document.createElement("div");
      card.className = "call-peer-tile";

      const hasVideo = Boolean(peer.remoteStream?.getVideoTracks?.().length);
      if (hasVideo) {
        const video = document.createElement("video");
        video.className = "call-peer-video";
        video.autoplay = true;
        video.playsInline = true;
        video.srcObject = peer.remoteStream;
        card.appendChild(video);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "call-peer-placeholder";
        placeholder.textContent = shortName(displayName(getUserLikeById(peer.userId)));
        card.appendChild(placeholder);
      }

      const audio = document.createElement("audio");
      audio.autoplay = true;
      audio.srcObject = peer.remoteStream;
      card.appendChild(audio);

      const footer = document.createElement("div");
      footer.className = "call-peer-footer";

      const label = document.createElement("div");
      label.className = "call-peer-label";
      label.textContent = displayName(getUserLikeById(peer.userId));

      const status = document.createElement("div");
      status.className = "call-peer-state";
      status.textContent = statusLabels[peer.status] || "\u041f\u043e\u0434\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435...";

      footer.append(label, status);
      card.appendChild(footer);
      el.callRemoteGrid.appendChild(card);
    });
}

function connectSocket() {
  if (!state.token) return;
  if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

  const socket = new WebSocket(buildSocketUrl());
  state.socket = socket;

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "auth", token: state.token }));
    loadActiveCallSessions().catch(() => {});
    setStatus(el.appStatusBar, "Realtime-\u043a\u0430\u043d\u0430\u043b \u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0451\u043d.", "success");
  });

  socket.addEventListener("message", async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "presence_state") {
      state.onlineUserIds = new Set((payload.userIds || []).map((id) => Number(id)));
      loadActiveCallSessions().catch(() => {});
      if (state.call.active && state.call.isGroup && state.call.chatId && state.call.callId) {
        notifyGroupJoin().catch(() => {});
        for (const peer of getCallPeers()) {
          if (["disconnected", "reconnecting"].includes(String(peer.status || ""))) {
            schedulePeerReconnect(peer.userId, { immediate: true });
          }
        }
      }
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_online") {
      state.onlineUserIds.add(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "user_offline") {
      state.onlineUserIds.delete(Number(payload.userId));
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "chat_created" && payload.chat) {
      state.chatMembersByChatId.delete(Number(payload.chat.id));
      upsertChat(payload.chat);
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (payload.type === "call_presence") {
      if (payload.session) setActiveCallSession(payload.session);
      else clearActiveCallSession(payload.chatId);

      if (state.call.active && state.call.isGroup && Number(payload.chatId) === Number(state.call.chatId)) {
        if (payload.session?.callId === state.call.callId) {
          state.call.memberIds = (payload.session.participantIds || [])
            .map((id) => Number(id))
            .filter((id) => id && Number(id) !== Number(state.me?.id));
        } else if (!payload.session) {
          cleanupCall({ sendHangup: false, reason: "\u0413\u0440\u0443\u043f\u043f\u043e\u0432\u043e\u0439 \u0437\u0432\u043e\u043d\u043e\u043a \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043d." }).catch(() => {});
        }
      }

      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "message" && payload.message) {
      const resolved = payload.message.kind === "system" || payload.message.kind === "plain"
        ? payload.message
        : await decryptMessage(payload.message).catch(() => ({
          ...payload.message,
          text: "[\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0440\u0430\u0441\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u0442\u044c \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435]"
        }));

      const chatId = Number(resolved.chatId);
      const list = state.messagesByChatId.get(chatId) || [];
      list.push(resolved);
      state.messagesByChatId.set(chatId, list);
      const chat = findChatById(chatId);
      if (chat) upsertChat({ ...chat, lastMessageAt: resolved.createdAt, lastPreviewText: resolved.text || "" });
      renderChatList();
      if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
      return;
    }

    if (payload.type === "call_signal") {
      await handleCallSignal(payload);
      renderCallsPlaceholder();
      return;
    }

    if (payload.type === "error") {
      setStatus(el.appStatusBar, "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u0442\u043f\u0440\u0430\u0432\u0438\u0442\u044c \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u043d\u0430 \u0441\u0435\u0440\u0432\u0435\u0440.", "error");
    }
  });

  socket.addEventListener("close", () => {
    if (state.socket === socket) {
      state.socket = null;
      setStatus(el.appStatusBar, "\u0421\u043e\u0435\u0434\u0438\u043d\u0435\u043d\u0438\u0435 \u0437\u0430\u043a\u0440\u044b\u0442\u043e. \u041f\u044b\u0442\u0430\u044e\u0441\u044c \u043f\u0435\u0440\u0435\u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0438\u0442\u044c\u0441\u044f...", "error");
      window.setTimeout(connectSocket, 1500);
    }
  });
}


/* ============================================================
   ScpGram desktop navigation + resizable columns
   ============================================================ */
(() => {
  const desktop = window.matchMedia("(min-width: 769px)");
  const root = document.documentElement;

  const sidebarChatsBtn = document.getElementById("sidebarChatsBtn");
  const sidebarCallsBtn = document.getElementById("sidebarCallsBtn");
  const sidebarNewsBtn = document.getElementById("sidebarNewsBtn");
  const sidebarSettingsBtn = document.getElementById("sidebarSettingsBtn");
  const sidebarCreateChatBtn = document.getElementById("sidebarCreateChatBtn");

  const sidebarResizer = document.querySelector('[data-resizer="sidebar"]');
  const chatListResizer = document.querySelector('[data-resizer="chat-list"]');

  const STORAGE_KEY = "scpgram.desktop.columns.v2";
  const defaults = { sidebar: 260, chatList: 360 };

  function readSizes() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        sidebar: Number.isFinite(saved.sidebar) ? saved.sidebar : defaults.sidebar,
        chatList: Number.isFinite(saved.chatList) ? saved.chatList : defaults.chatList
      };
    } catch {
      return { ...defaults };
    }
  }

  function clampSidebar(value) {
    return Math.round(Math.min(Math.max(value, 220), 420));
  }

  function clampChatList(value) {
    const width = Math.max(window.innerWidth || 1280, 769);
    const sidebar = clampSidebar(readSizes().sidebar);
    const max = Math.max(300, width - sidebar - 520);
    return Math.round(Math.min(Math.max(value, 300), Math.min(620, max)));
  }

  function applySizes(sizes, save = true) {
    const sidebar = clampSidebar(sizes.sidebar);
    const chatList = clampChatList(sizes.chatList);

    root.style.setProperty("--scp-sidebar-width", `${sidebar}px`);
    root.style.setProperty("--scp-chat-list-width", `${chatList}px`);

    if (save) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ sidebar, chatList }));
    }
  }

  function setDesktopActive(name) {
    const buttons = {
      chats: sidebarChatsBtn,
      calls: sidebarCallsBtn,
      news: sidebarNewsBtn,
      settings: sidebarSettingsBtn
    };

    Object.entries(buttons).forEach(([key, button]) => {
      button?.classList.toggle("active", key === name);
    });
  }

  sidebarChatsBtn?.addEventListener("click", () => {
    document.body.classList.remove("sidebar-archive-mode");
    setDesktopActive("chats");
    document.getElementById("tabChatsBtn")?.click();
    document.getElementById("chatListTitle").textContent = "Чаты";
  });

  sidebarCallsBtn?.addEventListener("click", () => {
    document.body.classList.remove("sidebar-archive-mode");
    setDesktopActive("calls");
    document.getElementById("tabCallsBtn")?.click();
  });

  sidebarNewsBtn?.addEventListener("click", () => {
    document.body.classList.remove("sidebar-archive-mode");
    setDesktopActive("news");
    // Use the application's existing News tab handler.
    document.getElementById("tabNewsBtn")?.click();
  });

  sidebarSettingsBtn?.addEventListener("click", () => {
    document.body.classList.remove("sidebar-archive-mode");
    setDesktopActive("settings");

    const settingsButton = document.getElementById("settingsBtn");
    if (typeof window.__SCPGRAM_OPEN_SETTINGS_MODAL__ === "function") {
      window.__SCPGRAM_OPEN_SETTINGS_MODAL__();
    } else {
      settingsButton?.click();
    }
  });

  sidebarCreateChatBtn?.addEventListener("click", () => {
    document.getElementById("createChatBtn")?.click();
  });

  function setupResizer(handle, type) {
    if (!handle) return;

    let startX = 0;
    let startSidebar = 0;
    let startChatList = 0;

    const onMove = (event) => {
      if (!desktop.matches) return;

      const dx = event.clientX - startX;
      applySizes({
        sidebar: type === "sidebar" ? startSidebar + dx : startSidebar,
        chatList: type === "chat-list" ? startChatList + dx : startChatList
      }, false);
    };

    const onUp = () => {
      document.body.classList.remove("is-resizing-layout");
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);

      const sidebar = parseInt(getComputedStyle(root).getPropertyValue("--scp-sidebar-width"), 10);
      const chatList = parseInt(getComputedStyle(root).getPropertyValue("--scp-chat-list-width"), 10);
      applySizes({ sidebar, chatList }, true);
    };

    handle.addEventListener("pointerdown", (event) => {
      if (!desktop.matches) return;

      event.preventDefault();
      startX = event.clientX;

      const sizes = readSizes();
      startSidebar = sizes.sidebar;
      startChatList = sizes.chatList;

      document.body.classList.add("is-resizing-layout");
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
    });
  }

  applySizes(readSizes(), false);
  setupResizer(sidebarResizer, "sidebar");
  setupResizer(chatListResizer, "chat-list");

  window.addEventListener("resize", () => {
    if (desktop.matches) applySizes(readSizes(), false);
  });

  desktop.addEventListener("change", (event) => {
    if (event.matches) applySizes(readSizes(), false);
  });
})();
;
