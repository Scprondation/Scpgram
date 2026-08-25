(function () {
  const bootParams = new URLSearchParams(window.location.search || "");
  if (bootParams.has("safe") || bootParams.get("overrides") === "0") {
    window.__SCPGRAM_OVERRIDES_DISABLED__ = true;
    return;
  }

  // The settings modal markup ships inside <template id="removedSettingsModal">
  // so it is inert (getElementById finds nothing). Import it into the document
  // before anything captures references to it (el.settingsModal, themeExtEl...).
  if (!document.getElementById("settingsModal")) {
    const removedSettingsTemplate = document.getElementById("removedSettingsModal");
    const settingsSource = removedSettingsTemplate?.content?.querySelector("#settingsModal");
    if (settingsSource) document.body.appendChild(document.importNode(settingsSource, true));
  }
  if (el && !el.settingsModal) el.settingsModal = document.getElementById("settingsModal");

  const DRAFTS_STORAGE_KEY = "scpgram_v2_chat_drafts";
  const CHAT_PREFS_STORAGE_KEY = "scpgram_v2_chat_prefs";
  const SETTINGS_PREFS_STORAGE_KEY = "scpgram_v2_settings_prefs";
  const TRANSLATION_STORAGE_KEY = "scpgram_v2_translation_pack";
  const LANGUAGE_STORAGE_KEY = "scpgram_v2_language";
  const CHAT_FOLDERS_STORAGE_KEY = "scpgram_v2_chat_folders";
  const STICKER_PACKS_STORAGE_KEY = "scpgram_v2_sticker_packs";
  const CUSTOM_EMOJI_STORAGE_KEY = "scpgram_v2_custom_emoji";
  const NOTIFICATION_PREF_STORAGE_KEY = "scpgram_v2_notifications";
  const AD_SEEN_STORAGE_KEY = "scpgram_v2_seen_ads";
  const PUSH_VAPID_STORAGE_KEY = "scpgram_v2_push_vapid_key";
  const PUSH_PROMPT_SESSION_KEY = "scpgram_v2_push_prompted_session";
  const FIREBASE_EMAIL_STORAGE_KEY = "scpgram_v2_firebase_email_verify";
  const PERSISTENT_SESSION_PASSWORD_KEY = "scpgram_v2_persistent_session_password";
  const SESSION_RESTORE_FAIL_PREFIX = "scpgram_v2_session_restore_failed";
  const MUSIC_PLATFORM_PREFS_STORAGE_KEY = "scpgram_v2_music_platform_prefs";
  const MUSIC_PLATFORM_LIBRARY_STORAGE_KEY = "scpgram_v2_music_platform_library";
  const MUSIC_PLATFORM_SUBSCRIPTIONS_STORAGE_KEY = "scpgram_v2_music_platform_subscriptions";
  const MUSIC_PLATFORM_SEEN_RELEASES_STORAGE_KEY = "scpgram_v2_music_platform_seen_releases";
  const MUSIC_PLATFORM_FALLBACK_QUERY = "";
  const INDEXED_DB_NAME = "scpgram_v2_client_db";
  const INDEXED_DB_VERSION = 4;
  const INDEXED_DB_OUTBOX = "outbox";
  const INDEXED_DB_SNAPSHOTS = "snapshots";
  const INDEXED_DB_MUSIC_FILES = "musicFiles";
  const INDEXED_DB_STICKER_PACKS = "stickerPacks";
  const INDEXED_DB_MEDIA_CACHE = "mediaCache";
  const TOKEN_COOKIE_NAME = "scpgram_v2_token";
  const SESSION_PASSWORD_COOKIE_NAME = "scpgram_v2_session_password";
  const DEVICE_ID_STORAGE_KEY = "scpgram_v2_device_id";
  const INITIAL_MESSAGE_LIMIT = 60;
  const MESSAGE_FULL_LOAD_LIMIT = 500;
  const MESSAGE_FULL_LOAD_MAX = 5000;
  const MESSAGE_VIRTUAL_THRESHOLD = 90;
  const MESSAGE_VIRTUAL_BUFFER = 10;
  const MESSAGE_VIRTUAL_DEFAULT_HEIGHT = 86;
  const ENABLE_MESSAGE_VIRTUALIZATION = bootParams.get("virtual-messages") === "1";
  const MESSAGE_HISTORY_STEP = 20;
  const DECRYPT_CACHE_LIMIT = 1200;
  const OUTBOX_ACK_TIMEOUT_MS = 20000;
  const WS_AUTH_CLOSE_CODE = 4401;
  const STICKER_PACK_PREVIEW_LIMIT = 4;
  const MAX_TEXT_MESSAGE_CHARS = 1000;
  const CHAT_PREVIEW_DESKTOP_CHARS = 84;
  const CHAT_PREVIEW_MOBILE_CHARS = 42;
  const FIREBASE_SDK_VERSION = "10.14.1";
  let scpIndexedDbPromise = null;
  const DEFAULT_RU_TRANSLATIONS = {
    "Presets": "Готовые темы",
    "Preview": "Предпросмотр",
    "Colors": "Цвета",
    "Layout": "Макет",
    "Effects": "Эффекты",
    "ScpGram settings": "Настройки ScpGram",
    "Reply": "Ответить",
    "Forward": "Переслать",
    "Edit": "Изменить",
    "Delete": "Удалить",
    "Open": "Открыть",
    "Close": "Закрыть",
    "Cancel": "Отмена",
    "Save": "Сохранить",
    "Search": "Поиск",
    "Settings": "Настройки",
    "Profile": "Профиль",
    "Fullscreen": "Во весь экран",
    "Audio position": "Позиция аудио",
    "Theme preset": "Тема",
    "Aurora": "1",
    "Sand": "2",
    "Mono": "3",
    "Negative": "4",
    "English": "Английский",
    "YouTube style": "5",
    "One UI": "6",
    "E2EE": "СКШ"
  };
  const DEFAULT_EN_TRANSLATIONS = {
    "Чаты": "Chats",
    "Звонки": "Calls",
    "Новости": "News",
    "Настройки": "Settings",
    "Редактировать профиль": "Edit Profile",
    "Выйти": "Log Out",
    "Написать сообщение...": "Write a message...",
    "Отправить": "Send",
    "Ответить": "Reply",
    "Переслать": "Forward",
    "Изменить": "Edit",
    "Удалить": "Delete",
    "Закрепить": "Pin",
    "Открепить": "Unpin",
    "Открыть": "Open",
    "Закрыть": "Close",
    "Отмена": "Cancel",
    "Сохранить": "Save",
    "Поиск": "Search",
    "Поиск по логину...": "Search by login...",
    "Поиск по сообщениям...": "Search messages...",
    "Уведомления и звуки": "Notifications and Sounds",
    "Конфиденциальность": "Privacy",
    "Настройки чатов": "Chat Settings",
    "Папки с чатами": "Chat Folders",
    "Продвинутые настройки": "Advanced Settings",
    "Звук и камера": "Sound and Camera",
    "Заряд батареи и анимация": "Battery and Animations",
    "Язык": "Language",
    "Русский": "Russian",
    "Английский": "English",
    "Свои файлы перевода": "Custom Translation Files",
    "Загрузить JSON": "Upload JSON",
    "Скачать пример": "Download Example",
    "Сбросить перевод": "Reset Translation",
    "Готовые темы": "Presets",
    "Предпросмотр": "Preview",
    "Цвета": "Colors",
    "Макет": "Layout",
    "Эффекты": "Effects",
    "Профиль сохранён.": "Profile saved.",
    "Сообщение отправлено.": "Message sent.",
    "Сообщение удалено.": "Message deleted.",
    "Сессия восстановлена.": "Session restored.",
    "Сквозное шифрование активно": "End-to-end encryption active",
    "Голосовое сообщение": "Voice message",
    "Кружок": "Video note",
    "Видео": "Video",
    "Фото": "Photo",
    "Файл": "File"
  };
  const EXTENDED_THEME_DEFAULTS = {
    density: "comfortable",
    bubbles: "tails",
    pattern: "dots",
    glass: 18,
    fontScale: 100,
    bubbleIn: "#161616",
    bubbleOut: "#5cd372",
    vibe: "calm",
    motion: 58,
    glow: 22,
    patternScale: 28,
    wallpaperOpacity: 16,
    messageWidth: 65,
    composer: "glass",
    avatars: "squircle",
    chrome: "glass",
    noise: 6
  };
  const THEME_PRESETS = {
    forest: {
      accent: "#5cd372",
      bg: "#18201b",
      panel: "#202a24",
      panel2: "#101511",
      text: "#edf4e8",
      chatBg: "#172019",
      bubbleIn: "#121a15",
      bubbleOut: "#5cd372",
      pattern: "dots",
      density: "comfortable",
      bubbles: "tails",
      glass: 18,
      fontScale: 100,
      vibe: "calm",
      motion: 58,
      glow: 22,
      patternScale: 28,
      wallpaperOpacity: 16,
      messageWidth: 65,
      composer: "glass",
      avatars: "squircle",
      chrome: "glass",
      noise: 6
    },
    neon: {
      accent: "#4df0ff",
      bg: "#121322",
      panel: "#1a1d32",
      panel2: "#0b0d18",
      text: "#eef7ff",
      chatBg: "#101322",
      bubbleIn: "#111728",
      bubbleOut: "#4df0ff",
      pattern: "grid",
      density: "compact",
      bubbles: "block",
      glass: 22,
      fontScale: 98,
      vibe: "radar",
      motion: 78,
      glow: 42,
      patternScale: 34,
      wallpaperOpacity: 12,
      messageWidth: 70,
      composer: "terminal",
      avatars: "cut",
      chrome: "rail",
      noise: 10
    },
    ocean: {
      accent: "#6fb6ff",
      bg: "#111923",
      panel: "#172433",
      panel2: "#0c1219",
      text: "#e8f3ff",
      chatBg: "#101c28",
      bubbleIn: "#0e1721",
      bubbleOut: "#6fb6ff",
      pattern: "waves",
      density: "spacious",
      bubbles: "soft",
      glass: 20,
      fontScale: 102,
      vibe: "aurora",
      motion: 66,
      glow: 32,
      patternScale: 58,
      wallpaperOpacity: 20,
      messageWidth: 68,
      composer: "glass",
      avatars: "circle",
      chrome: "glass",
      noise: 5
    },
    sand: {
      accent: "#f0b35f",
      bg: "#211c16",
      panel: "#2b241b",
      panel2: "#16120d",
      text: "#f5ead9",
      chatBg: "#211b14",
      bubbleIn: "#19130d",
      bubbleOut: "#f0b35f",
      pattern: "none",
      density: "comfortable",
      bubbles: "soft",
      glass: 14,
      fontScale: 101,
      vibe: "luminous",
      motion: 42,
      glow: 28,
      patternScale: 46,
      wallpaperOpacity: 18,
      messageWidth: 64,
      composer: "solid",
      avatars: "squircle",
      chrome: "solid",
      noise: 4
    },
    negative: {
      accent: "#ff2f45",
      bg: "#050505",
      panel: "#111111",
      panel2: "#000000",
      text: "#f7f7f7",
      chatBg: "#060606",
      bubbleIn: "#111111",
      bubbleOut: "#ffffff",
      pattern: "grid",
      density: "compact",
      bubbles: "block",
      glass: 8,
      fontScale: 100,
      vibe: "radar",
      motion: 64,
      glow: 36,
      patternScale: 38,
      wallpaperOpacity: 8,
      messageWidth: 66,
      composer: "terminal",
      avatars: "cut",
      chrome: "rail",
      noise: 12
    },
    graphite: {
      accent: "#f0b35f",
      bg: "#171717",
      panel: "#24211d",
      panel2: "#0f0e0c",
      text: "#fff4df",
      chatBg: "#191714",
      bubbleIn: "#221f1a",
      bubbleOut: "#f0b35f",
      pattern: "none",
      density: "comfortable",
      bubbles: "soft",
      glass: 10,
      fontScale: 100,
      vibe: "luminous",
      motion: 46,
      glow: 24,
      patternScale: 38,
      wallpaperOpacity: 10,
      messageWidth: 66,
      composer: "solid",
      avatars: "squircle",
      chrome: "solid",
      noise: 5
    },
    amoled: {
      accent: "#43d7ff",
      bg: "#000000",
      panel: "#090909",
      panel2: "#030303",
      text: "#f8fbff",
      chatBg: "#000000",
      bubbleIn: "#101010",
      bubbleOut: "#43d7ff",
      pattern: "none",
      density: "compact",
      bubbles: "block",
      glass: 4,
      fontScale: 100,
      vibe: "calm",
      motion: 38,
      glow: 18,
      patternScale: 30,
      wallpaperOpacity: 0,
      messageWidth: 64,
      composer: "solid",
      avatars: "circle",
      chrome: "solid",
      noise: 0
    },
    midnight: {
      accent: "#8ab4ff",
      bg: "#0b1020",
      panel: "#151b2e",
      panel2: "#080c18",
      text: "#edf3ff",
      chatBg: "#0b1222",
      bubbleIn: "#111827",
      bubbleOut: "#8ab4ff",
      pattern: "grid",
      density: "comfortable",
      bubbles: "tails",
      glass: 16,
      fontScale: 100,
      vibe: "aurora",
      motion: 54,
      glow: 30,
      patternScale: 42,
      wallpaperOpacity: 10,
      messageWidth: 68,
      composer: "glass",
      avatars: "squircle",
      chrome: "glass",
      noise: 6
    },
    obsidian: {
      accent: "#b8f07a",
      bg: "#0a0d0b",
      panel: "#121812",
      panel2: "#050806",
      text: "#eff8eb",
      chatBg: "#090d0a",
      bubbleIn: "#10160f",
      bubbleOut: "#b8f07a",
      pattern: "dots",
      density: "comfortable",
      bubbles: "soft",
      glass: 14,
      fontScale: 99,
      vibe: "calm",
      motion: 48,
      glow: 22,
      patternScale: 32,
      wallpaperOpacity: 8,
      messageWidth: 65,
      composer: "glass",
      avatars: "circle",
      chrome: "solid",
      noise: 4
    },
    nordNight: {
      accent: "#88c0d0",
      bg: "#1b2430",
      panel: "#253041",
      panel2: "#121922",
      text: "#eceff4",
      chatBg: "#17202b",
      bubbleIn: "#202b3a",
      bubbleOut: "#88c0d0",
      pattern: "waves",
      density: "spacious",
      bubbles: "soft",
      glass: 12,
      fontScale: 102,
      vibe: "aurora",
      motion: 42,
      glow: 24,
      patternScale: 58,
      wallpaperOpacity: 12,
      messageWidth: 69,
      composer: "solid",
      avatars: "squircle",
      chrome: "solid",
      noise: 3
    },
    violetNight: {
      accent: "#c084fc",
      bg: "#120c1d",
      panel: "#20142f",
      panel2: "#0b0712",
      text: "#f6efff",
      chatBg: "#140d20",
      bubbleIn: "#1d132b",
      bubbleOut: "#c084fc",
      pattern: "grid",
      density: "comfortable",
      bubbles: "tails",
      glass: 18,
      fontScale: 100,
      vibe: "radar",
      motion: 62,
      glow: 38,
      patternScale: 36,
      wallpaperOpacity: 10,
      messageWidth: 67,
      composer: "glass",
      avatars: "cut",
      chrome: "glass",
      noise: 7
    },
    emeraldNight: {
      accent: "#34d399",
      bg: "#071511",
      panel: "#10231d",
      panel2: "#040c09",
      text: "#e9fff6",
      chatBg: "#07140f",
      bubbleIn: "#0e2119",
      bubbleOut: "#34d399",
      pattern: "dots",
      density: "compact",
      bubbles: "tails",
      glass: 15,
      fontScale: 99,
      vibe: "calm",
      motion: 52,
      glow: 26,
      patternScale: 28,
      wallpaperOpacity: 8,
      messageWidth: 65,
      composer: "glass",
      avatars: "squircle",
      chrome: "solid",
      noise: 5
    },
    whiteSnow: {
      accent: "#111827",
      bg: "#f8fafc",
      panel: "#ffffff",
      panel2: "#edf2f7",
      text: "#0f172a",
      chatBg: "#f1f5f9",
      bubbleIn: "#ffffff",
      bubbleOut: "#111827",
      pattern: "none",
      density: "comfortable",
      bubbles: "soft",
      glass: 8,
      fontScale: 100,
      vibe: "calm",
      motion: 42,
      glow: 10,
      patternScale: 36,
      wallpaperOpacity: 4,
      messageWidth: 66,
      composer: "solid",
      avatars: "circle",
      chrome: "solid",
      noise: 0
    },
    whitePaper: {
      accent: "#d97706",
      bg: "#fbfaf7",
      panel: "#ffffff",
      panel2: "#f2eee7",
      text: "#1c1917",
      chatBg: "#f6f3ee",
      bubbleIn: "#ffffff",
      bubbleOut: "#d97706",
      pattern: "dots",
      density: "comfortable",
      bubbles: "tails",
      glass: 6,
      fontScale: 101,
      vibe: "luminous",
      motion: 38,
      glow: 18,
      patternScale: 34,
      wallpaperOpacity: 8,
      messageWidth: 65,
      composer: "solid",
      avatars: "squircle",
      chrome: "solid",
      noise: 2
    },
    whiteMint: {
      accent: "#0f766e",
      bg: "#f0fdfa",
      panel: "#ffffff",
      panel2: "#ccfbf1",
      text: "#0f172a",
      chatBg: "#ecfdf5",
      bubbleIn: "#ffffff",
      bubbleOut: "#0f766e",
      pattern: "waves",
      density: "comfortable",
      bubbles: "soft",
      glass: 10,
      fontScale: 100,
      vibe: "calm",
      motion: 44,
      glow: 16,
      patternScale: 52,
      wallpaperOpacity: 10,
      messageWidth: 67,
      composer: "glass",
      avatars: "circle",
      chrome: "glass",
      noise: 1
    },
    whiteSky: {
      accent: "#2563eb",
      bg: "#eff6ff",
      panel: "#ffffff",
      panel2: "#dbeafe",
      text: "#111827",
      chatBg: "#eef6ff",
      bubbleIn: "#ffffff",
      bubbleOut: "#2563eb",
      pattern: "grid",
      density: "spacious",
      bubbles: "soft",
      glass: 12,
      fontScale: 102,
      vibe: "aurora",
      motion: 50,
      glow: 20,
      patternScale: 44,
      wallpaperOpacity: 9,
      messageWidth: 70,
      composer: "glass",
      avatars: "squircle",
      chrome: "glass",
      noise: 1
    },
    whiteMono: {
      accent: "#27272a",
      bg: "#f4f4f5",
      panel: "#ffffff",
      panel2: "#e4e4e7",
      text: "#18181b",
      chatBg: "#f4f4f5",
      bubbleIn: "#ffffff",
      bubbleOut: "#27272a",
      pattern: "none",
      density: "compact",
      bubbles: "block",
      glass: 0,
      fontScale: 98,
      vibe: "calm",
      motion: 32,
      glow: 6,
      patternScale: 30,
      wallpaperOpacity: 0,
      messageWidth: 64,
      composer: "solid",
      avatars: "cut",
      chrome: "solid",
      noise: 0
    },
    whiteRose: {
      accent: "#e11d48",
      bg: "#fff1f2",
      panel: "#ffffff",
      panel2: "#ffe4e6",
      text: "#1f2937",
      chatBg: "#fff5f6",
      bubbleIn: "#ffffff",
      bubbleOut: "#e11d48",
      pattern: "dots",
      density: "comfortable",
      bubbles: "tails",
      glass: 10,
      fontScale: 100,
      vibe: "luminous",
      motion: 48,
      glow: 22,
      patternScale: 34,
      wallpaperOpacity: 8,
      messageWidth: 66,
      composer: "glass",
      avatars: "circle",
      chrome: "glass",
      noise: 1
    },
    whiteAmber: {
      accent: "#f59e0b",
      bg: "#fffdf4",
      panel: "#ffffff",
      panel2: "#fef3c7",
      text: "#1c1917",
      chatBg: "#fffbeb",
      bubbleIn: "#ffffff",
      bubbleOut: "#f59e0b",
      pattern: "waves",
      density: "comfortable",
      bubbles: "soft",
      glass: 8,
      fontScale: 100,
      vibe: "luminous",
      motion: 42,
      glow: 20,
      patternScale: 48,
      wallpaperOpacity: 8,
      messageWidth: 66,
      composer: "solid",
      avatars: "squircle",
      chrome: "solid",
      noise: 1
    }
  };
  const THEME_PRESET_LABELS = {
    forest: "Forest",
    neon: "Neon",
    ocean: "Ocean",
    sand: "Sand",
    negative: "Negative",
    graphite: "Dark Graphite",
    amoled: "AMOLED Black",
    midnight: "Midnight Blue",
    obsidian: "Obsidian",
    nordNight: "Nord Night",
    violetNight: "Violet Night",
    emeraldNight: "Emerald Night",
    whiteSnow: "White Snow",
    whitePaper: "White Paper",
    whiteMint: "White Mint",
    whiteSky: "White Sky",
    whiteMono: "White Mono",
    whiteRose: "White Rose",
    whiteAmber: "White Amber"
  };
  const baseApplyTheme = applyTheme;
  const baseSyncThemeControls = syncThemeControls;
  const baseThemeFromControls = themeFromControls;
  const baseUpdateHeader = updateHeader;
  const baseRenderProfileHome = renderProfileHome;
  const baseBootstrapApp = bootstrapApp;
  const baseDescribeError = describeError;
  const baseLogout = typeof logout === "function" ? logout : null;
  const themeExtEl = {
    presets: document.getElementById("themePresets"),
    density: document.getElementById("themeDensity"),
    bubbles: document.getElementById("themeBubbles"),
    pattern: document.getElementById("themePattern"),
    glass: document.getElementById("themeGlass"),
    fontScale: document.getElementById("themeFontScale"),
    bubbleIn: document.getElementById("themeBubbleIn"),
    bubbleOut: document.getElementById("themeBubbleOut"),
    vibe: document.getElementById("themeVibe"),
    motion: document.getElementById("themeMotion"),
    glow: document.getElementById("themeGlow"),
    patternScale: document.getElementById("themePatternScale"),
    wallpaperOpacity: document.getElementById("themeWallpaperOpacity"),
    messageWidth: document.getElementById("themeMessageWidth"),
    composer: document.getElementById("themeComposer"),
    avatars: document.getElementById("themeAvatars"),
    chrome: document.getElementById("themeChrome"),
    noise: document.getElementById("themeNoise"),
    scrollNav: document.getElementById("settingsScrollNav")
  };

  function syncThemePresetButtons() {
    const presets = themeExtEl.presets;
    if (!presets) return;
    const signature = Object.keys(THEME_PRESETS).join("|");
    if (presets.dataset.themePresetSignature === signature) return;
    presets.dataset.themePresetSignature = signature;
    presets.textContent = "";
    Object.keys(THEME_PRESETS).forEach((presetName) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.themePreset = presetName;
      button.textContent = THEME_PRESET_LABELS[presetName] || presetName;
      presets.appendChild(button);
    });
  }

  function getChatPreviewLimit() {
    return window.innerWidth <= 520 ? CHAT_PREVIEW_MOBILE_CHARS : CHAT_PREVIEW_DESKTOP_CHARS;
  }

  function truncateChatPreview(value = "", limit = getChatPreviewLimit()) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    if (!text) return "";
    const max = Math.max(18, Number(limit || CHAT_PREVIEW_DESKTOP_CHARS));
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
  }

  function isOfficialChat(chat = null) {
    return Boolean(chat && chat.type === "official");
  }

  function isLegacySavedChat(chat = null) {
    if (!chat || chat.type !== "group") return false;
    const ownId = Number(state.me?.id || 0);
    const ownerId = Number(chat.ownerId || 0);
    const title = String(chat.title || "").trim().toLowerCase();
    return Boolean(ownId && ownerId === ownId && title === "избранное" && Number(chat.membersCount || 1) <= 1);
  }

  function isSavedChat(chat = null) {
    return Boolean(chat && (chat.type === "saved" || isLegacySavedChat(chat)));
  }

  function normalizeSavedChatLocal(chat = null) {
    if (!chat || !isSavedChat(chat)) return chat;
    return {
      ...chat,
      type: "saved",
      title: "Избранное",
      ownerId: Number(chat.ownerId || state.me?.id || 0),
      membersCount: 1,
      permissions: {
        sendMessages: true,
        sendMedia: true,
        inviteUsers: false,
        pinMessages: true,
        changeInfo: false,
        ...(chat.permissions || {})
      },
      lastPreviewText: chat.lastPreviewText || "Избранные сообщения"
    };
  }

  function normalizeSavedChatsInState() {
    if (!Array.isArray(state.chats)) return;
    const hasRealSaved = state.chats.some((chat) => chat?.type === "saved");
    state.chats = state.chats
      .filter((chat) => !(hasRealSaved && isLegacySavedChat(chat)))
      .map((chat) => normalizeSavedChatLocal(chat));
  }

  function isFriendUser(user = null) {
    if (!user) return false;
    if (user.friendshipStatus === "friend") return true;
    return state.chats.some((chat) => chat.type === "private" && Number(chat.peer?.id || 0) === Number(user.id || 0));
  }

  function upsertKnownUser(user = null) {
    if (!user?.id) return;
    const index = state.users.findIndex((item) => Number(item.id) === Number(user.id));
    if (index >= 0) state.users[index] = { ...state.users[index], ...user };
  }

  function updateUserPresenceCache(userId, patch = {}) {
    const normalizedUserId = Number(userId || 0);
    if (!normalizedUserId) return;
    if (Number(state.me?.id || 0) === normalizedUserId) state.me = { ...state.me, ...patch };
    const index = state.users.findIndex((user) => Number(user.id) === normalizedUserId);
    if (index >= 0) state.users[index] = { ...state.users[index], ...patch };
    state.chats.forEach((chat) => {
      if (Number(chat.peer?.id || 0) === normalizedUserId) chat.peer = { ...chat.peer, ...patch };
    });
  }

  async function ensureSavedChatAvailable() {
    if (!state.me?.id || !state.token) return null;
    normalizeSavedChatsInState();
    const existing = state.chats.find((chat) => isSavedChat(chat));
    if (existing) return normalizeSavedChatLocal(existing);
    const payload = await api("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chatType: "group",
        title: "Избранное",
        memberIds: []
      })
    });
    if (payload?.chat) {
      const savedChat = normalizeSavedChatLocal(payload.chat);
      upsertChat(savedChat);
      normalizeSavedChatsInState();
      renderChatList();
      return savedChat;
    }
    return null;
  }

  function getFriendRequestSubtitle(user = null) {
    if (!user) return "Отправить заявку в друзья";
    if (user.friendshipStatus === "outgoing") return "Заявка уже отправлена";
    if (user.friendshipStatus === "incoming") return "Заявка ожидает ответа в официальном чате";
    if (user.friendshipStatus === "friend") return "Друг";
    return "Отправить заявку в друзья";
  }

  function clampTextInputToLimit() {
    if (!el.textInput) return;
    const value = String(el.textInput.value || "");
    if (value.length <= MAX_TEXT_MESSAGE_CHARS) return;
    el.textInput.value = value.slice(0, MAX_TEXT_MESSAGE_CHARS);
    setStatus(el.appStatusBar, `Сообщение ограничено ${MAX_TEXT_MESSAGE_CHARS} символами.`, "error");
  }

  describeError = function describeError(error) {
    const code = String(error?.message || error || "");
    const map = {
      PROFILE_POST_IMAGE_INVALID: "Фото не подходит или слишком большое. Выберите другое изображение.",
      PROFILE_POST_NOT_FOUND: "Эта публикация уже удалена.",
      CANNOT_FOLLOW_SELF: "На себя подписываться не нужно.",
      NOT_FRIEND: "В группы и каналы можно добавлять только друзей.",
      OFFICIAL_CHAT_READONLY: "В официальный чат нельзя писать.",
      FRIEND_REQUEST_NOT_FOUND: "Заявка в друзья не найдена.",
      FRIEND_REQUEST_CLOSED: "Эта заявка уже обработана.",
      NOT_FRIEND_REQUEST_RECIPIENT: "Эта заявка адресована другому пользователю.",
      SESSION_REVOKED: "Это устройство отвязано от аккаунта.",
      SESSION_NOT_FOUND: "Устройство уже отвязано.",
      GROUP_KEYS_MISSING: "Не удалось получить ключи всех участников. Обновите чат и попробуйте снова.",
      MESSAGE_KEY_MISSING: "Для этого сообщения нет ключа на текущем устройстве.",
      MESSAGE_INVALID: "Сообщение отклонено сервером: неполный зашифрованный пакет.",
      PASSWORD_SHORT: "Пароль должен быть не короче 6 символов.",
      BAD_CREDENTIALS: "Неверный логин или пароль.",
      HTTP_401: "Неверный логин или пароль.",
      HTTP_403: "Нет доступа. Войдите в аккаунт ещё раз.",
      "Unexpected end of JSON input": "Сервер вернул пустой ответ. Попробуйте ещё раз.",
      Failed: "Не удалось связаться с сервером."
    };
    return map[code] || baseDescribeError(error);
  };

  function getClientDeviceId() {
    let id = String(localStorage.getItem(DEVICE_ID_STORAGE_KEY) || "").trim();
    if (!id) {
      id = (crypto.randomUUID?.() || `device_${Date.now()}_${Math.random().toString(16).slice(2)}`).replace(/[^\w.-]/g, "");
      localStorage.setItem(DEVICE_ID_STORAGE_KEY, id);
    }
    return id;
  }

  function getClientDeviceName() {
    const platform = typeof getClientPlatform === "function" ? getClientPlatform() : "web";
    if (platform === "android") return "Android client";
    if (platform === "desktop") return "Desktop client";
    return "Web client";
  }

  const baseGetAuthHeadersForDeviceSessions = getAuthHeaders;
  getAuthHeaders = function getAuthHeadersWithDeviceSession(extra = {}) {
    const headers = baseGetAuthHeadersForDeviceSessions(extra);
    headers["X-Scpgram-Device-Id"] = getClientDeviceId();
    headers["X-Scpgram-Platform"] = typeof getClientPlatform === "function" ? getClientPlatform() : "web";
    headers["X-Scpgram-Device-Name"] = getClientDeviceName();
    return headers;
  };

  handleLogin = async function handleLoginWithDeviceSession(login, password) {
    const payload = await api("/api/login", {
      method: "POST",
      timeoutMs: typeof AUTH_REQUEST_TIMEOUT_MS === "number" ? AUTH_REQUEST_TIMEOUT_MS : 20000,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login, password })
    });
    saveToken(payload.token);
    saveSessionPassword(password);
    await unlockIdentity(payload.user, password);
    localStorage.setItem(STORAGE_KEYS.lastLogin, login);
  };

  function getCustomTranslations() {
    try {
      const parsed = JSON.parse(localStorage.getItem(TRANSLATION_STORAGE_KEY) || "{}");
      const source = parsed?.translations && typeof parsed.translations === "object"
        ? parsed.translations
        : parsed;
      return source && typeof source === "object" ? source : {};
    } catch {
      return {};
    }
  }

  function getActiveLanguage() {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY) === "en" ? "en" : "ru";
  }

  function getTranslations() {
    const builtIn = getActiveLanguage() === "en" ? DEFAULT_EN_TRANSLATIONS : DEFAULT_RU_TRANSLATIONS;
    return {
      ...builtIn,
      ...getCustomTranslations()
    };
  }

  function setActiveLanguage(language) {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language === "en" ? "en" : "ru");
    localStorage.removeItem(TRANSLATION_STORAGE_KEY);
    window.location.reload();
  }

  function translateValue(value) {
    const raw = String(value || "");
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    const translated = getTranslations()[trimmed];
    if (!translated) return raw;
    return raw.replace(trimmed, translated);
  }

  function applyTranslations(root = document) {
    const scope = root || document;
    const walkerRoot = scope.nodeType === Node.DOCUMENT_NODE ? scope.body : scope;
    if (!walkerRoot) return;
    const walker = document.createTreeWalker(walkerRoot, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || ["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "OPTION"].includes(parent.tagName)) {
          return NodeFilter.FILTER_REJECT;
        }
        return node.nodeValue?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const translated = translateValue(node.nodeValue);
      if (translated !== node.nodeValue) node.nodeValue = translated;
    });
    const attrRoot = scope.nodeType === Node.DOCUMENT_NODE ? scope : walkerRoot;
    attrRoot.querySelectorAll?.("[title], [placeholder], [aria-label], [alt]").forEach((node) => {
      ["title", "placeholder", "aria-label", "alt"].forEach((attr) => {
        if (!node.hasAttribute(attr)) return;
        const value = node.getAttribute(attr);
        const translated = translateValue(value);
        if (translated !== value) node.setAttribute(attr, translated);
      });
    });
  }

  function saveCustomTranslations(pack = {}) {
    localStorage.setItem(TRANSLATION_STORAGE_KEY, JSON.stringify(pack || {}, null, 2));
    applyTranslations(document);
  }

  function createTranslationTools(languageGroup) {
    if (!languageGroup || languageGroup.querySelector(".translation-tools")) return;
    const tools = document.createElement("div");
    tools.className = "translation-tools";
    tools.innerHTML = `
      <div class="translation-tools-head">
        <strong>Свои файлы перевода</strong>
        <span>JSON словарь вида { "Reply": "Ответить" } или { "translations": { ... } }.</span>
      </div>
      <div class="translation-tools-actions">
        <button type="button" data-translation-upload>Загрузить JSON</button>
        <button type="button" data-translation-sample>Скачать пример</button>
        <button type="button" data-translation-reset>Сбросить перевод</button>
      </div>
      <textarea class="translation-editor" spellcheck="false" aria-label="Пользовательский перевод"></textarea>
    `;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.className = "hidden";
    const editor = tools.querySelector(".translation-editor");
    const syncEditor = () => {
      if (editor) editor.value = JSON.stringify(getCustomTranslations(), null, 2);
    };
    syncEditor();
    tools.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target.closest("button") : null;
      if (!target) return;
      if (target.dataset.translationUpload !== undefined) {
        input.click();
        return;
      }
      if (target.dataset.translationSample !== undefined) {
        const sample = {
          name: "Мой перевод",
          translations: {
            "Reply": "Ответить",
            "Forward": "Переслать",
            "E2EE": "Сквозное шифрование",
            "YouTube style": "Видео как YouTube"
          }
        };
        const blob = new Blob([JSON.stringify(sample, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "scpgram-translation.example.json";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 500);
        return;
      }
      if (target.dataset.translationReset !== undefined) {
        localStorage.removeItem(TRANSLATION_STORAGE_KEY);
        syncEditor();
        applyTranslations(document);
        setStatus(el.appStatusBar, "Пользовательский перевод сброшен.", "success");
      }
    });
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      input.value = "";
      if (!file) return;
      file.text()
        .then((text) => {
          const parsed = JSON.parse(text);
          const source = parsed?.translations && typeof parsed.translations === "object"
            ? parsed.translations
            : parsed;
          if (!source || typeof source !== "object" || Array.isArray(source)) throw new Error("BAD_TRANSLATION_FILE");
          saveCustomTranslations(source);
          syncEditor();
          setStatus(el.appStatusBar, "Файл перевода применён.", "success");
        })
        .catch(() => setStatus(el.appStatusBar, "Не удалось прочитать JSON перевода.", "error"));
    });
    editor?.addEventListener("change", () => {
      try {
        const parsed = JSON.parse(editor.value || "{}");
        const source = parsed?.translations && typeof parsed.translations === "object"
          ? parsed.translations
          : parsed;
        if (!source || typeof source !== "object" || Array.isArray(source)) throw new Error("BAD_TRANSLATION_JSON");
        saveCustomTranslations(source);
        setStatus(el.appStatusBar, "Перевод из редактора применён.", "success");
      } catch {
        setStatus(el.appStatusBar, "В редакторе неверный JSON.", "error");
      }
    });
    languageGroup.append(tools, input);
  }

  function initChatFoldersBar() {
    if (!el.chatListContent?.parentElement || document.getElementById("chatFoldersBar")) return;
    const bar = document.createElement("div");
    bar.id = "chatFoldersBar";
    bar.className = "chat-folders-bar";
    el.chatListContent.parentElement.insertBefore(bar, el.chatListContent);
    renderChatFoldersBar();
  }

  function renderChatFoldersBar() {
    const bar = document.getElementById("chatFoldersBar");
    if (!bar) return;
    const folders = getChatFolders();
    const activeId = state.activeChatFolderId || "all";
    bar.innerHTML = "";
    bar.classList.remove("hidden");
    const addButton = (id, label) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = activeId === id ? "active" : "";
      button.textContent = label;
      button.addEventListener("click", () => {
        state.activeChatFolderId = id;
        renderChatFoldersBar();
        renderChatList();
      });
      bar.appendChild(button);
    };
    addButton("all", "Все");
    folders.forEach((folder) => addButton(folder.id, folder.name));
    renderFoldersSettingsTools();
  }

  function renderFoldersSettingsTools() {
    const box = document.getElementById("chatFoldersSettingsTools");
    if (!box) return;
    const folders = getChatFolders();
    const chats = sortChatsForSidebar(state.chats || []).filter((chat) => !isChatDeletedLocal(chat.id));
    box.innerHTML = "";

    const creator = document.createElement("div");
    creator.className = "folder-settings-create";
    creator.innerHTML = `
      <input type="text" maxlength="28" placeholder="Название новой папки">
      <button type="button" data-folder-settings-create>Создать</button>
    `;
    creator.querySelector("button")?.addEventListener("click", () => {
      const input = creator.querySelector("input");
      const folder = createChatFolder(input?.value || "");
      if (!folder) return;
      if (input) input.value = "";
      state.activeChatFolderId = folder.id;
      renderChatFoldersBar();
      renderChatList();
    });
    box.appendChild(creator);

    if (!folders.length) {
      const empty = document.createElement("div");
      empty.className = "folder-settings-empty";
      empty.textContent = "Папок пока нет. Создайте папку и добавьте в нее чаты через чекбоксы или ПКМ по чату.";
      box.appendChild(empty);
      return;
    }

    folders.forEach((folder) => {
      const card = document.createElement("div");
      card.className = "folder-settings-card";
      const title = document.createElement("div");
      title.className = "folder-settings-title";
      title.innerHTML = `<strong>${escapeHtml(folder.name)}</strong><button type="button" data-delete-folder data-folder-id="${escapeHtml(folder.id)}">Удалить</button>`;
      title.querySelector("[data-delete-folder]")?.addEventListener("click", () => {
        saveChatFolders(getChatFolders().filter((item) => item.id !== folder.id));
        if (state.activeChatFolderId === folder.id) state.activeChatFolderId = "all";
        renderChatFoldersBar();
        renderChatList();
      });
      card.appendChild(title);

      const grid = document.createElement("div");
      grid.className = "folder-settings-chat-grid";
      const activeChatIds = new Set((folder.chatIds || []).map((id) => Number(id)));
      chats.forEach((chat) => {
        const label = document.createElement("label");
        label.className = "folder-settings-chat";
        label.innerHTML = `
          <input type="checkbox" value="${Number(chat.id)}" data-folder-id="${escapeHtml(folder.id)}" data-folder-chat-id="${Number(chat.id)}" ${activeChatIds.has(Number(chat.id)) ? "checked" : ""}>
          <span>${escapeHtml(getChatTitle(chat))}</span>
        `;
        label.querySelector("input")?.addEventListener("change", (event) => {
          updateChatFolderMembership(folder.id, chat.id, Boolean(event.target.checked));
          renderChatFoldersBar();
          renderChatList();
        });
        grid.appendChild(label);
      });
      card.appendChild(grid);
      box.appendChild(card);
    });
  }

  function initStickerComposer() {
    if (!el.messageInput || document.getElementById("stickerToggleBtn")) return;
    const button = document.createElement("button");
    button.id = "stickerToggleBtn";
    button.type = "button";
    button.className = "action-btn composer-media-btn";
    button.title = "Стикеры и эмодзи";
    button.innerHTML = '<img src="icons/sticker.svg" width="20" height="20" alt="stickers">';
    el.messageInput.insertBefore(button, el.messageInput.querySelector(".input-wrapper"));

    const panel = document.createElement("div");
    panel.id = "stickerPanel";
    panel.className = "sticker-panel hidden";
    panel.innerHTML = `
      <div class="sticker-tabs">
        <button type="button" data-sticker-tab="emoji" class="active">Эмодзи</button>
        <button type="button" data-sticker-tab="stickers">Стикеры</button>
      </div>
      <label class="sticker-search-row">
        <input type="search" class="sticker-search-input" placeholder="поиск по названию...">
      </label>
      <div class="sticker-content" data-sticker-content="emoji">
        <div class="custom-emoji-create">
          <input type="text" class="custom-emoji-source" maxlength="16" placeholder="Символ эмодзи, например 🧪">
          <input type="text" class="custom-emoji-label" maxlength="40" placeholder="Название эмодзи">
          <input type="file" class="custom-emoji-file-source" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif">
          <button type="button" data-create-emoji>Добавить эмодзи</button>
        </div>
      </div>
      <div class="sticker-content hidden" data-sticker-content="stickers">
        <div class="sticker-create-box">
          <input type="text" class="sticker-pack-name" placeholder="Название пака">
          <input type="text" class="sticker-label" placeholder="Название стикера">
          <input type="file" class="sticker-file-source" accept="*/*">
          <button type="button" data-create-sticker>Добавить стикер</button>
        </div>
      </div>
    `;
    el.messageInput.appendChild(panel);

    const renderPanel = () => {
      const emojiBox = panel.querySelector('[data-sticker-content="emoji"]');
      const stickerBox = panel.querySelector('[data-sticker-content="stickers"]');
      const query = String(panel.querySelector(".sticker-search-input")?.value || "").trim().toLowerCase();
      const matchesQuery = (...parts) => {
        if (!query) return true;
        return parts.some((part) => String(part || "").toLowerCase().includes(query));
      };
      const stickerPacks = getStickerPacks();
      hydrateStickerPacksFromServer();
      prefetchIncompleteStickerPacks(stickerPacks);
      const emojiList = getEmojiPaletteItems().filter((emojiItem) => matchesQuery(
        emojiItem?.label,
        emojiItem?.value,
        emojiItem?.id
      ));
      if (emojiBox) {
        const createBox = emojiBox.querySelector(".custom-emoji-create");
        emojiBox.querySelectorAll(".emoji-item, .sticker-empty").forEach((item) => item.remove());
        emojiList.forEach((emojiItem) => {
          const item = document.createElement("button");
          item.type = "button";
          item.className = "emoji-item";
          if (emojiItem?.type === "image") {
            item.classList.add("is-custom-image");
            item.title = emojiItem.label || "Эмодзи";
            item.innerHTML = `<img src="${emojiItem.dataUrl}" alt="">`;
          } else {
            const emoji = String(emojiItem?.value || emojiItem || "");
            item.textContent = emoji;
            item.title = emojiItem?.label || emoji;
          }
          item.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation?.();
            if (emojiItem?.type === "image") insertComposerText(getCustomEmojiToken(emojiItem));
            else insertComposerText(String(emojiItem?.value || emojiItem || ""));
          }, true);
          item.addEventListener("click", () => {
            if (emojiItem?.type === "image") {
              sendSticker({
                id: emojiItem.id,
                label: emojiItem.label || "Эмодзи",
                dataUrl: emojiItem.dataUrl,
                packId: "custom_emoji"
              }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
              panel.classList.add("hidden");
            } else {
              const emoji = String(emojiItem?.value || emojiItem || "");
              el.textInput.value = `${el.textInput.value || ""}${emoji}`.trimStart();
              el.textInput.focus();
            }
          });
          if (createBox) emojiBox.insertBefore(item, createBox);
          else emojiBox.appendChild(item);
        });
        if (!emojiList.length) {
          const empty = document.createElement("div");
          empty.className = "sticker-empty";
          empty.textContent = "Эмодзи не найдены.";
          if (createBox) emojiBox.insertBefore(empty, createBox);
          else emojiBox.appendChild(empty);
        }
      }
      if (stickerBox) {
        stickerBox.querySelectorAll(".sticker-pack-row, .sticker-pack-title, .sticker-grid, .sticker-empty").forEach((node) => node.remove());
        const createBox = stickerBox.querySelector(".sticker-create-box");
        let visibleCount = 0;
        stickerPacks.forEach((pack) => {
          const stickers = (pack.stickers || []).filter((sticker) => matchesQuery(pack.name, sticker.label, sticker.emoji, sticker.id));
          const packCount = Math.max(Number(pack.stickerCount || 0), pack.stickers?.length || 0);
          const isPackIncomplete = Boolean(packCount && (pack.stickersLoaded === false || (pack.stickers?.length || 0) < packCount));
          const isLoadingPack = !stickers.length && isPackIncomplete;
          if (!stickers.length && !isLoadingPack) return;
          const displayStickers = [...stickers].sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
          visibleCount += Math.max(1, displayStickers.length);
          if (isPackIncomplete && pack.id && pack.id !== "built_in") {
            ensureStickerPackLoaded(pack.id).then((loadedPack) => {
              if (panel.classList.contains("hidden")) return;
              if ((loadedPack?.stickers?.length || 0) > (pack.stickers?.length || 0)) renderPanel();
            }).catch(() => {});
          }
          const row = document.createElement("div");
          row.className = "sticker-pack-row";
          const title = document.createElement("button");
          title.type = "button";
          title.className = "sticker-pack-title";
          title.textContent = pack.name || "Пак";
          title.textContent = `${pack.name || title.textContent || "Pack"}${packCount ? ` · ${packCount}` : ""}${isLoadingPack ? " · загрузка" : ""}`;
          title.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            openSharedPackModal({ type: "stickerPack", pack, local: true });
          });
          row.appendChild(title);
          if (pack.id !== "built_in") {
            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.className = "sticker-pack-delete";
            deleteBtn.title = "Удалить пак";
            deleteBtn.setAttribute("aria-label", "Удалить пак стикеров");
            deleteBtn.textContent = "×";
            deleteBtn.addEventListener("click", (event) => {
              event.preventDefault();
              event.stopPropagation();
              const confirmed = window.confirm(`Удалить пак «${pack.name || "Sticker pack"}»?`);
              if (!confirmed) return;
              if (deleteStickerPackFromLibrary(pack.id)) {
                renderPanel();
                setStatus(el.appStatusBar, "Пак стикеров удалён.", "success");
              }
            });
            row.appendChild(deleteBtn);
          }
          if (createBox) stickerBox.insertBefore(row, createBox);
          else stickerBox.appendChild(row);
          const grid = document.createElement("div");
          grid.className = "sticker-grid";
          if (isLoadingPack) {
            const loading = document.createElement("div");
            loading.className = "sticker-empty";
            loading.textContent = "Загружаю стикеры...";
            grid.appendChild(loading);
          }
          displayStickers.forEach((sticker) => {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "sticker-item";
            item.title = sticker.label || "Стикер";
            const stickerMime = String(sticker.mimeType || sticker.dataUrl || "").toLowerCase();
            if (sticker.dataUrl && (stickerMime.startsWith("video/") || sticker.dataUrl.startsWith("data:video/"))) {
              item.classList.add("sticker-item-live");
              item.innerHTML = `<video src="${escapeHtml(sticker.dataUrl)}" autoplay loop muted playsinline preload="metadata" aria-label="${escapeHtml(sticker.label || "live sticker")}"></video>`;
              const preview = item.querySelector("video");
              preview?.addEventListener("loadedmetadata", () => preview.play?.().catch(() => {}));
            }
            else if (sticker.dataUrl && (stickerMime.startsWith("image/") || sticker.dataUrl.startsWith("data:image/"))) item.innerHTML = `<img src="${escapeHtml(sticker.dataUrl)}" alt="">`;
            else if (sticker.dataUrl) {
              item.classList.add("sticker-item-file");
              item.innerHTML = `<span>FILE</span><small>${escapeHtml(sticker.label || "file")}</small>`;
            }
            else item.textContent = sticker.emoji || "🙂";
            item.addEventListener("click", () => {
              sendSticker({
                ...sticker,
                packId: pack.id,
                packName: pack.name,
                packStickers: pack.stickers
              }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
              panel.classList.add("hidden");
            });
            grid.appendChild(item);
          });
          if (displayStickers.length && isPackIncomplete) {
            const loading = document.createElement("div");
            loading.className = "sticker-empty sticker-pack-loading-more";
            loading.textContent = "Гружу остальные...";
            grid.appendChild(loading);
          }
          if (createBox) stickerBox.insertBefore(grid, createBox);
          else stickerBox.appendChild(grid);
        });
        if (!visibleCount) {
          const empty = document.createElement("div");
          empty.className = "sticker-empty";
          empty.textContent = "Стикеры не найдены.";
          if (createBox) stickerBox.insertBefore(empty, createBox);
          else stickerBox.appendChild(empty);
        }
      }
    };

    window.addEventListener("scpgram:stickers-updated", () => {
      if (!panel.classList.contains("hidden")) renderPanel();
    });

    button.addEventListener("click", () => {
      renderPanel();
      panel.classList.toggle("hidden");
    });
    panel.addEventListener("click", (event) => {
      const tab = event.target instanceof Element ? event.target.closest("[data-sticker-tab]") : null;
      if (tab) {
        panel.querySelectorAll("[data-sticker-tab]").forEach((node) => node.classList.toggle("active", node === tab));
        panel.querySelectorAll("[data-sticker-content]").forEach((node) => node.classList.toggle("hidden", node.dataset.stickerContent !== tab.dataset.stickerTab));
        renderPanel();
      }
      const create = event.target instanceof Element ? event.target.closest("[data-create-sticker]") : null;
      if (create) {
        const packName = panel.querySelector(".sticker-pack-name")?.value?.trim() || "Мой пак";
        const label = panel.querySelector(".sticker-label")?.value?.trim() || "Стикер";
        const file = panel.querySelector(".sticker-file-source")?.files?.[0] || null;
        if (!file) {
          setStatus(el.appStatusBar, "Выбери файл стикера.", "error");
          return;
        }
        const saveSticker = (dataUrl = "") => {
          const packs = getStickerPacks().filter((pack) => pack.id !== "built_in");
          let pack = packs.find((item) => item.name === packName);
          if (!pack) {
            pack = { id: `pack_${Date.now()}`, name: packName, stickers: [] };
            packs.push(pack);
          }
          pack.stickers.push({ id: `sticker_${Date.now()}`, label, dataUrl, mimeType: file.type || "" });
          saveStickerPacks(packs);
          const labelInput = panel.querySelector(".sticker-label");
          const fileInput = panel.querySelector(".sticker-file-source");
          if (labelInput) labelInput.value = "";
          if (fileInput) fileInput.value = "";
          renderPanel();
          setStatus(el.appStatusBar, "Стикер добавлен в пак.", "success");
        };
        blobToDataUrl(file).then(saveSticker).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }
      const createEmoji = event.target instanceof Element ? event.target.closest("[data-create-emoji]") : null;
      if (createEmoji) {
        const input = panel.querySelector(".custom-emoji-source");
        const labelInput = panel.querySelector(".custom-emoji-label");
        const fileInput = panel.querySelector(".custom-emoji-file-source");
        const emoji = String(input?.value || "").trim().slice(0, 16);
        const file = fileInput?.files?.[0] || null;
        const saveEmoji = (nextEmoji) => {
          saveCustomEmoji([...getCustomEmoji(), nextEmoji]);
          if (input) input.value = "";
          if (labelInput) labelInput.value = "";
          if (fileInput) fileInput.value = "";
          renderPanel();
          renderEmojiStatusPicker();
          setStatus(el.appStatusBar, "Эмодзи добавлен в сетку.", "success");
        };
        if (file) {
          blobToDataUrl(file)
            .then((dataUrl) => saveEmoji({
              id: `emoji_${Date.now()}`,
              type: "image",
              label: String(labelInput?.value || file.name || "Эмодзи").trim().slice(0, 40) || "Эмодзи",
              dataUrl
            }))
            .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
          return;
        }
        if (!emoji) {
          setStatus(el.appStatusBar, "Введи эмодзи или выбери файл.", "error");
          return;
        }
        saveEmoji(emoji);
      }
    });
    panel.querySelector(".sticker-search-input")?.addEventListener("input", renderPanel);
    document.addEventListener("click", (event) => {
      if (panel.classList.contains("hidden")) return;
      if (event.target instanceof Element && (event.target.closest("#stickerPanel") || event.target.closest("#stickerToggleBtn"))) return;
      panel.classList.add("hidden");
    });
  }

  function renderAdminBadgesTools() {
    const box = document.getElementById("adminBadgesTools");
    if (!box) return;
    if (Number(state.me?.id || 0) !== 1 && state.me?.role !== "admin") {
      box.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    const users = [state.me, ...(state.users || [])].filter(Boolean);
    box.innerHTML = `
      <div class="tg-settings-group-title">
        <strong>Системные статусы</strong>
        <span>Выдаются администратором и отображаются как медальки рядом с именем.</span>
      </div>
      <div class="admin-badges-panel">
        <select data-admin-user></select>
        <label><input type="checkbox" value="beta"> Бета-тестер</label>
        <label><input type="checkbox" value="verified"> Верифицированный аккаунт</label>
        <label><input type="checkbox" value="supporter"> Поддержал проект</label>
        <label><input type="checkbox" value="confirmed"> Подтверждённый аккаунт</label>
        <label><input type="checkbox" data-phone-verified> Телефон подтверждён</label>
        <label><input type="checkbox" data-email-verified> Почта подтверждена</label>
        <button type="button" data-save-admin-badges>Сохранить медальки</button>
      </div>
    `;
    const select = box.querySelector("[data-admin-user]");
    users.forEach((user) => {
      const option = document.createElement("option");
      option.value = String(user.id);
      option.textContent = `${displayName(user)} (@${user.login || user.tag || user.id})`;
      select.appendChild(option);
    });
    const sync = () => {
      const user = users.find((item) => Number(item.id) === Number(select.value));
      const badges = new Set(user?.systemBadges || []);
      box.querySelectorAll('input[type="checkbox"][value]').forEach((input) => {
        input.checked = badges.has(input.value);
      });
      const phone = box.querySelector("[data-phone-verified]");
      const email = box.querySelector("[data-email-verified]");
      if (phone) phone.checked = Boolean(user?.phoneVerified);
      if (email) email.checked = Boolean(user?.emailVerified);
    };
    select.addEventListener("change", sync);
    box.querySelector("[data-save-admin-badges]")?.addEventListener("click", async () => {
      const userId = Number(select.value || 0);
      const systemBadges = Array.from(box.querySelectorAll('input[type="checkbox"][value]:checked')).map((input) => input.value);
      const payload = await api(`/api/admin/users/${userId}/system-statuses`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_badges: systemBadges,
          phone_verified: Boolean(box.querySelector("[data-phone-verified]")?.checked),
          email_verified: Boolean(box.querySelector("[data-email-verified]")?.checked)
        })
      });
      const profile = payload.profile;
      if (Number(profile?.id || 0) === Number(state.me?.id || 0)) state.me = { ...state.me, ...profile };
      const index = state.users.findIndex((user) => Number(user.id) === Number(profile?.id || 0));
      if (index >= 0) state.users[index] = { ...state.users[index], ...profile };
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      setStatus(el.appStatusBar, "Системные статусы сохранены.", "success");
    });
    sync();
  }

  function isCurrentUserGlobalAdmin() {
    return Number(state.me?.id || 0) === 1 || state.me?.role === "admin";
  }

  function getLocalSeenAdIds() {
    try {
      const parsed = JSON.parse(localStorage.getItem(AD_SEEN_STORAGE_KEY) || "[]");
      return new Set(Array.isArray(parsed) ? parsed.map((id) => Number(id)).filter(Boolean) : []);
    } catch {
      return new Set();
    }
  }

  function saveLocalSeenAdId(adId) {
    const seen = getLocalSeenAdIds();
    seen.add(Number(adId));
    localStorage.setItem(AD_SEEN_STORAGE_KEY, JSON.stringify(Array.from(seen)));
  }

  function isAllowedAdImageDataUrl(value) {
    return /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(String(value || "").trim());
  }

  function renderAdminAdsTools() {
    const box = document.getElementById("adminAdsTools");
    if (!box) return;
    if (!isCurrentUserGlobalAdmin()) {
      box.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    if (!Array.isArray(state.adminAdDraftPages)) state.adminAdDraftPages = [];
    box.innerHTML = `
      <div class="tg-settings-group-title">
        <strong>Реклама при запуске</strong>
        <span>Новая реклама показывается каждому пользователю один раз при запуске приложения.</span>
      </div>
      <div class="admin-ads-panel">
        <input type="file" class="hidden" accept="image/png,image/jpeg,image/webp,image/gif" multiple data-admin-ad-files>
        <div class="admin-ads-actions">
          <button type="button" data-admin-ad-upload>Добавить фото</button>
          <button type="button" data-admin-ad-clear>Очистить черновик</button>
        </div>
        <div class="admin-ad-pages" data-admin-ad-pages></div>
        <label class="admin-ad-link">
          <span>Ссылка, если нужна</span>
          <input type="url" data-admin-ad-link placeholder="https://example.com">
        </label>
        <button type="button" class="btn-primary" data-admin-ad-save>Создать рекламу</button>
        <div class="admin-ads-list" data-admin-ads-list></div>
      </div>
    `;

    const renderDraft = () => {
      const pagesBox = box.querySelector("[data-admin-ad-pages]");
      if (!pagesBox) return;
      const pages = state.adminAdDraftPages || [];
      pagesBox.innerHTML = pages.length ? "" : "<div class=\"admin-ad-empty\">Добавьте одно или несколько фото.</div>";
      pages.forEach((page, index) => {
        const row = document.createElement("div");
        row.className = "admin-ad-page-editor";
        row.innerHTML = `
          <img src="${page.imageDataUrl}" alt="Фото рекламы ${index + 1}">
          <div>
            <strong>Страница ${index + 1}</strong>
            <textarea rows="3" data-admin-ad-text="${index}" placeholder="Текст под фото">${escapeHtml(page.text || "")}</textarea>
            <button type="button" data-admin-ad-remove="${index}">Удалить фото</button>
          </div>
        `;
        pagesBox.appendChild(row);
      });
    };

    const refreshList = async () => {
      const list = box.querySelector("[data-admin-ads-list]");
      if (!list) return;
      list.innerHTML = "<div class=\"admin-ad-empty\">Загружаю список...</div>";
      try {
        const payload = await api("/api/admin/ads");
        const ads = payload.ads || [];
        list.innerHTML = ads.length ? "" : "<div class=\"admin-ad-empty\">Активной рекламы пока нет.</div>";
        ads.forEach((ad) => {
          const row = document.createElement("div");
          row.className = `admin-ad-row ${ad.active === false ? "inactive" : ""}`;
          row.innerHTML = `
            <div class="admin-ad-row-preview">
              <img src="${ad.pages?.[0]?.imageDataUrl || ""}" alt="Реклама">
              <div>
                <strong>Реклама #${Number(ad.id)}</strong>
                <span>${Number(ad.pages?.length || 0)} стр. ${ad.linkUrl ? "• ссылка есть" : ""}</span>
              </div>
            </div>
            ${ad.active === false ? "<em>Отключена</em>" : `<button type="button" data-admin-ad-disable="${Number(ad.id)}">Отключить</button>`}
          `;
          list.appendChild(row);
        });
      } catch (error) {
        list.innerHTML = `<div class="admin-ad-empty">${escapeHtml(describeError(error))}</div>`;
      }
    };

    renderDraft();
    refreshList();

    box.oninput = (event) => {
      const input = event.target instanceof Element ? event.target.closest("[data-admin-ad-text]") : null;
      if (!input) return;
      const index = Number(input.dataset.adminAdText || -1);
      if (state.adminAdDraftPages?.[index]) state.adminAdDraftPages[index].text = input.value;
    };

    box.onclick = async (event) => {
      const target = event.target instanceof Element ? event.target.closest("button") : null;
      if (!target) return;
      if (target.dataset.adminAdUpload !== undefined) {
        box.querySelector("[data-admin-ad-files]")?.click();
        return;
      }
      if (target.dataset.adminAdClear !== undefined) {
        state.adminAdDraftPages = [];
        renderDraft();
        return;
      }
      if (target.dataset.adminAdRemove !== undefined) {
        const index = Number(target.dataset.adminAdRemove || -1);
        state.adminAdDraftPages.splice(index, 1);
        renderDraft();
        return;
      }
      if (target.dataset.adminAdDisable !== undefined) {
        await api(`/api/admin/ads/${Number(target.dataset.adminAdDisable)}`, { method: "DELETE" });
        await refreshList();
        setStatus(el.appStatusBar, "Реклама отключена.", "success");
        return;
      }
      if (target.dataset.adminAdSave !== undefined) {
        const pages = (state.adminAdDraftPages || []).map((page, index) => ({
          imageDataUrl: page.imageDataUrl,
          text: String(box.querySelector(`[data-admin-ad-text="${index}"]`)?.value || page.text || "").trim()
        })).filter((page) => isAllowedAdImageDataUrl(page.imageDataUrl));
        if (!pages.length) {
          setStatus(el.appStatusBar, "Добавьте хотя бы одно фото для рекламы.", "error");
          return;
        }
        await api("/api/admin/ads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pages,
            link_url: String(box.querySelector("[data-admin-ad-link]")?.value || "").trim()
          })
        });
        state.adminAdDraftPages = [];
        const linkInput = box.querySelector("[data-admin-ad-link]");
        if (linkInput) linkInput.value = "";
        renderDraft();
        await refreshList();
        setStatus(el.appStatusBar, "Реклама создана и будет показана пользователям при запуске.", "success");
      }
    };

    box.querySelector("[data-admin-ad-files]")?.addEventListener("change", async (event) => {
      const input = event.target;
      const files = Array.from(input.files || []).filter((file) => file.type?.startsWith("image/"));
      input.value = "";
      if (!files.length) {
        setStatus(el.appStatusBar, "Выберите фото для рекламы.", "error");
        return;
      }
      try {
        const pages = await Promise.all(files.map(async (file) => ({
          imageDataUrl: await blobToDataUrl(file),
          text: ""
        })));
        state.adminAdDraftPages = [...(state.adminAdDraftPages || []), ...pages];
        renderDraft();
      } catch (error) {
        setStatus(el.appStatusBar, describeError(error), "error");
      }
    });
  }

  function getActiveAdPage() {
    const ad = state.activeAd?.ad;
    const pages = Array.isArray(ad?.pages) ? ad.pages : [];
    const index = Math.max(0, Math.min(pages.length - 1, Number(state.activeAd?.pageIndex || 0)));
    return { ad, pages, index, page: pages[index] || null };
  }

  async function markAdSeen(adId) {
    const normalizedId = Number(adId || 0);
    if (!normalizedId) return;
    saveLocalSeenAdId(normalizedId);
    await api(`/api/ads/${normalizedId}/seen`, { method: "POST" }).catch(() => {});
  }

  function renderActiveAdPage() {
    const { ad, pages, index, page } = getActiveAdPage();
    if (!ad || !page || !el.adModal) return;
    if (el.adImage) el.adImage.src = page.imageDataUrl || "";
    if (el.adText) el.adText.textContent = page.text || "";
    if (el.adCounter) el.adCounter.textContent = pages.length > 1 ? `${index + 1} / ${pages.length}` : "";
    const isLast = index >= pages.length - 1;
    if (el.adNextBtn) el.adNextBtn.textContent = isLast ? (ad.linkUrl ? "Перейти" : "Готово") : "Далее";
  }

  async function closeActiveAd({ openLink = false } = {}) {
    const ad = state.activeAd?.ad;
    closeModal(el.adModal);
    state.activeAd = null;
    if (ad?.id) await markAdSeen(ad.id);
    if (openLink && ad?.linkUrl) {
      window.open(ad.linkUrl, "_blank", "noopener,noreferrer");
    }
  }

  function openStartupAd(ad) {
    const pages = Array.isArray(ad?.pages) ? ad.pages.filter((page) => isAllowedAdImageDataUrl(page.imageDataUrl)) : [];
    if (!ad?.id || !pages.length || getLocalSeenAdIds().has(Number(ad.id))) return;
    state.activeAd = { ad: { ...ad, pages }, pageIndex: 0 };
    renderActiveAdPage();
    showModal(el.adModal);
  }

  async function showPendingAdOnStartup() {
    if (state.adStartupChecked) return;
    state.adStartupChecked = true;
    const payload = await api("/api/ads/pending").catch(() => null);
    if (payload?.ad) openStartupAd(payload.ad);
  }
  el.editBar = document.getElementById("editBar");
  el.editBarText = document.getElementById("editBarText");
  el.editBarCloseBtn = document.getElementById("editBarCloseBtn");
  el.messageInput = document.getElementById("messageInput");
  el.profileHome = document.getElementById("profileHome");
  el.chatSearchBtn = document.getElementById("chatSearchBtn");
  el.chatSearchBar = document.getElementById("chatSearchBar");
  el.chatSearchInput = document.getElementById("chatSearchInput");
  el.chatSearchCount = document.getElementById("chatSearchCount");
  el.chatSearchPrevBtn = document.getElementById("chatSearchPrevBtn");
  el.chatSearchNextBtn = document.getElementById("chatSearchNextBtn");
  el.chatSearchCloseBtn = document.getElementById("chatSearchCloseBtn");
  el.voiceRecordBtn = document.getElementById("voiceRecordBtn");
  el.videoNoteBtn = document.getElementById("videoNoteBtn");
  el.fileAttachBtn = document.getElementById("fileAttachBtn");
  el.fileAttachInput = document.getElementById("fileAttachInput");
  el.settingsBtnMobile = document.getElementById("settingsBtnMobile");
  el.settingsHome = document.getElementById("settingsHome");
  if (el.textInput) {
    el.textInput.maxLength = MAX_TEXT_MESSAGE_CHARS;
    el.textInput.setAttribute("maxlength", String(MAX_TEXT_MESSAGE_CHARS));
  }
  el.messageContextMenu = document.createElement("div");
  el.messageContextMenu.className = "message-context-menu hidden";
  document.body.appendChild(el.messageContextMenu);
  el.chatContextMenu = document.createElement("div");
  el.chatContextMenu.className = "message-context-menu chat-context-menu hidden";
  document.body.appendChild(el.chatContextMenu);
  el.commentModal = document.createElement("div");
  el.commentModal.className = "modal comment-modal hidden";
  el.commentModal.innerHTML = `
    <div class="modal-card comment-modal-card comment-chat-card">
      <div class="comment-chat-header">
        <button class="comment-chat-back" type="button" data-comment-close aria-label="Назад">
          <img src="icons/angle-left.svg" width="18" height="18" alt="">
          <span>назад</span>
        </button>
        <div class="comment-chat-avatar" id="commentChatAvatar"></div>
        <div class="comment-chat-heading">
          <div class="comment-chat-title" id="commentChatTitle">Комментарии</div>
          <div class="comment-chat-meta" id="commentChatMeta">комментарии к посту</div>
        </div>
      </div>
      <div class="comment-post-preview" id="commentPostPreview"></div>
      <div class="comment-thread-list" id="commentThreadList"></div>
      <div class="comment-reply-bar hidden" id="commentReplyBar">
        <span id="commentReplyText"></span>
        <button type="button" data-comment-cancel-reply>&times;</button>
      </div>
      <div class="comment-compose">
        <textarea id="commentInput" rows="1" placeholder="Написать комментарий..."></textarea>
        <button type="button" id="commentSendBtn" aria-label="Отправить">
          <img src="icons/send.svg" width="20" height="20" alt="">
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(el.commentModal);
  el.commentChatAvatar = el.commentModal.querySelector("#commentChatAvatar");
  el.commentChatTitle = el.commentModal.querySelector("#commentChatTitle");
  el.commentChatMeta = el.commentModal.querySelector("#commentChatMeta");
  el.commentPostPreview = el.commentModal.querySelector("#commentPostPreview");
  el.commentThreadList = el.commentModal.querySelector("#commentThreadList");
  el.commentReplyBar = el.commentModal.querySelector("#commentReplyBar");
  el.commentReplyText = el.commentModal.querySelector("#commentReplyText");
  el.commentInput = el.commentModal.querySelector("#commentInput");
  el.commentSendBtn = el.commentModal.querySelector("#commentSendBtn");
  el.mediaViewer = document.createElement("div");
  el.mediaViewer.className = "media-viewer hidden";
  el.mediaViewer.innerHTML = `
    <button type="button" class="media-viewer-back" data-media-viewer-close>
      <img src="icons/angle-left.svg" width="20" height="20" alt="">
      <span>назад</span>
    </button>
    <div class="media-viewer-stage" id="mediaViewerStage"></div>
  `;
  document.body.appendChild(el.mediaViewer);
  el.mediaViewerStage = el.mediaViewer.querySelector("#mediaViewerStage");
  el.mediaViewer.querySelector("[data-media-viewer-close]")?.addEventListener("click", () => closeMediaViewer());
  el.mediaViewer.addEventListener("click", (event) => {
    if (event.target === el.mediaViewer) closeMediaViewer();
  });
  el.musicNotification = document.createElement("div");
  el.musicNotification.className = "music-notification hidden";
  el.musicNotification.tabIndex = 0;
  el.musicNotification.innerHTML = `
    <div class="music-notification-glow"></div>
    <div class="music-notification-main">
      <div class="music-notification-cover" id="musicNotificationCover"><span>S</span></div>
      <button type="button" class="music-notification-play" data-music-action="toggle" aria-label="Пауза"></button>
      <div class="music-notification-body">
        <div class="music-notification-title" id="musicNotificationTitle">Музыка</div>
        <div class="music-notification-artist" id="musicNotificationArtist">ScpGram</div>
        <input type="range" min="0" max="100" value="0" class="music-notification-seek" id="musicNotificationSeek" aria-label="Перемотка">
        <div class="music-notification-time" id="musicNotificationTime">0:00 / 0:00</div>
      </div>
      <input type="range" min="0" max="1" step="0.01" value="1" class="music-notification-volume" id="musicNotificationVolume" aria-label="Громкость">
      <button type="button" class="music-notification-stop" data-music-action="stop">Стоп</button>
      <button type="button" class="music-notification-close" data-music-action="close" aria-label="Закрыть">&times;</button>
    </div>
  `;
  document.body.appendChild(el.musicNotification);
  el.musicNotificationCover = el.musicNotification.querySelector("#musicNotificationCover");
  el.musicNotificationTitle = el.musicNotification.querySelector("#musicNotificationTitle");
  el.musicNotificationArtist = el.musicNotification.querySelector("#musicNotificationArtist");
  el.musicNotificationSeek = el.musicNotification.querySelector("#musicNotificationSeek");
  el.musicNotificationTime = el.musicNotification.querySelector("#musicNotificationTime");
  el.musicNotificationVolume = el.musicNotification.querySelector("#musicNotificationVolume");
  el.transferIndicator = document.createElement("div");
  el.transferIndicator.className = "transfer-indicator hidden";
  el.transferIndicator.innerHTML = `
    <div class="transfer-indicator-ring"></div>
    <div class="transfer-indicator-body">
      <strong id="transferIndicatorTitle">Загрузка</strong>
      <span id="transferIndicatorDetail">Готовлю данные...</span>
      <div class="transfer-indicator-track"><i id="transferIndicatorBar"></i></div>
      <button type="button" class="transfer-indicator-cancel hidden" id="transferIndicatorCancel">Отмена</button>
    </div>`;
  document.body.appendChild(el.transferIndicator);
  el.transferIndicatorTitle = el.transferIndicator.querySelector("#transferIndicatorTitle");
  el.transferIndicatorDetail = el.transferIndicator.querySelector("#transferIndicatorDetail");
  el.transferIndicatorBar = el.transferIndicator.querySelector("#transferIndicatorBar");
  el.transferIndicatorCancel = el.transferIndicator.querySelector("#transferIndicatorCancel");
  el.transferIndicatorCancel?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    state.activeMediaUploadController?.abort?.();
  });
  el.avatarFileInput = document.createElement("input");
  el.avatarFileInput.type = "file";
  el.avatarFileInput.accept = "image/png,image/jpeg,image/webp";
  el.avatarFileInput.className = "hidden";
  document.body.appendChild(el.avatarFileInput);
  el.profileWallpaperFileInput = document.createElement("input");
  el.profileWallpaperFileInput.type = "file";
  el.profileWallpaperFileInput.accept = "image/png,image/jpeg,image/webp,image/gif,image/svg+xml,video/mp4,video/webm,video/ogg,video/quicktime,video/x-m4v";
  el.profileWallpaperFileInput.className = "hidden";
  document.body.appendChild(el.profileWallpaperFileInput);
  el.avatarCropModal = document.createElement("div");
  el.avatarCropModal.className = "modal hidden";
  el.avatarCropModal.innerHTML = `
    <div class="modal-content avatar-crop-modal">
      <div class="modal-header">
        <h2>Обрезка аватарки</h2>
        <button class="modal-close" data-avatar-crop="cancel" type="button">&times;</button>
      </div>
      <div class="modal-body">
        <div class="avatar-crop-frame"><canvas id="avatarCropCanvas" width="320" height="320"></canvas></div>
        <div class="avatar-crop-actions">
          <button class="btn-primary" data-avatar-crop="save" type="button">Сохранить 1x1</button>
          <button class="btn-secondary" data-avatar-crop="cancel" type="button">Отмена</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(el.avatarCropModal);
  el.avatarCropCanvas = el.avatarCropModal.querySelector("#avatarCropCanvas");
  el.recordingIndicator = document.createElement("div");
  el.recordingIndicator.className = "recording-indicator hidden";
  el.recordingIndicator.innerHTML = "<span></span><strong>Запись</strong>";
  document.body.appendChild(el.recordingIndicator);
  el.userProfileModal = document.createElement("div");
  el.userProfileModal.className = "modal hidden";
  el.userProfileModal.innerHTML = `
    <div class="modal-content tg-profile-modal">
      <div class="tg-profile-cover">
        <button class="modal-close tg-profile-close" data-user-profile-close type="button" aria-label="Закрыть">&times;</button>
        <div class="profile-home-avatar tg-profile-avatar" id="viewProfileAvatar">S</div>
        <div class="tg-profile-name" id="viewProfileName">ScpGram</div>
        <div class="tg-profile-username" id="viewProfileUsername">@username</div>
      </div>
      <div class="modal-body tg-profile-body">
        <div id="viewProfileMusic" class="tg-profile-music hidden"></div>
        <div id="viewProfileChannel" class="tg-profile-channel hidden"></div>
        <div class="tg-profile-info-grid" id="viewProfileInfoGrid"></div>
        <div class="tg-profile-share">
          <div class="tg-profile-qr" id="viewProfileQr" aria-label="QR профиля"></div>
          <div class="tg-profile-link-box">
            <div class="tg-profile-label">Ссылка на профиль</div>
            <a id="viewProfileLink" href="#" target="_blank" rel="noreferrer"></a>
            <button class="btn-secondary" id="viewProfileCopyBtn" type="button">Скопировать</button>
          </div>
        </div>
      </div>
    </div>`;
  document.body.appendChild(el.userProfileModal);
  el.viewProfileAvatar = el.userProfileModal.querySelector("#viewProfileAvatar");
  el.viewProfileCover = el.userProfileModal.querySelector(".tg-profile-cover");
  el.viewProfileName = el.userProfileModal.querySelector("#viewProfileName");
  el.viewProfileUsername = el.userProfileModal.querySelector("#viewProfileUsername");
  el.viewProfileMusic = el.userProfileModal.querySelector("#viewProfileMusic");
  el.viewProfileChannel = el.userProfileModal.querySelector("#viewProfileChannel");
  el.viewProfileInfoGrid = el.userProfileModal.querySelector("#viewProfileInfoGrid");
  el.viewProfileQr = el.userProfileModal.querySelector("#viewProfileQr");
  el.viewProfileLink = el.userProfileModal.querySelector("#viewProfileLink");
  el.viewProfileCopyBtn = el.userProfileModal.querySelector("#viewProfileCopyBtn");
  el.viewProfileShare = el.userProfileModal.querySelector(".tg-profile-share");
  el.adModal = document.createElement("div");
  el.adModal.className = "modal scp-ad-modal hidden";
  el.adModal.innerHTML = `
    <div class="scp-ad-card">
      <button class="modal-close scp-ad-close" type="button" data-ad-close aria-label="Закрыть">&times;</button>
      <div class="scp-ad-kicker">ScpGram</div>
      <img class="scp-ad-image" id="scpAdImage" alt="Реклама">
      <div class="scp-ad-text" id="scpAdText"></div>
      <div class="scp-ad-footer">
        <span id="scpAdCounter"></span>
        <button class="btn-primary" type="button" id="scpAdNextBtn">Далее</button>
      </div>
    </div>`;
  document.body.appendChild(el.adModal);
  el.adImage = el.adModal.querySelector("#scpAdImage");
  el.adText = el.adModal.querySelector("#scpAdText");
  el.adCounter = el.adModal.querySelector("#scpAdCounter");
  el.adNextBtn = el.adModal.querySelector("#scpAdNextBtn");
  el.adModal.addEventListener("click", (event) => {
    if (event.target === el.adModal || (event.target instanceof Element && event.target.closest("[data-ad-close]"))) {
      closeActiveAd().catch(() => {});
    }
  });
  el.adNextBtn?.addEventListener("click", () => {
    const { ad, pages, index } = getActiveAdPage();
    if (!ad) return;
    if (index < pages.length - 1) {
      state.activeAd.pageIndex = index + 1;
      renderActiveAdPage();
      return;
    }
    closeActiveAd({ openLink: Boolean(ad.linkUrl) }).catch(() => {});
  });
  el.chatProfileModal = document.createElement("div");
  el.chatProfileModal.className = "modal hidden";
  el.chatProfileModal.innerHTML = `
    <div class="modal-content tg-profile-modal chat-profile-modal">
      <div class="tg-profile-cover" id="viewChatProfileCover">
        <button class="modal-close tg-profile-close" data-chat-profile-close type="button" aria-label="Закрыть">&times;</button>
        <div class="profile-home-avatar tg-profile-avatar" id="viewChatProfileAvatar">G</div>
        <div class="tg-profile-name" id="viewChatProfileName">Группа</div>
        <div class="tg-profile-username" id="viewChatProfileUsername">Ссылка</div>
      </div>
      <div class="modal-body tg-profile-body">
        <div class="tg-profile-info-grid" id="viewChatProfileInfoGrid"></div>
        <div class="tg-profile-share">
          <div class="tg-profile-qr" id="viewChatProfileQr" aria-label="QR группы"></div>
          <div class="tg-profile-link-box">
            <div class="tg-profile-label">Ссылка на группу/канал</div>
            <a id="viewChatProfileLink" href="#" target="_blank" rel="noreferrer"></a>
            <button class="btn-secondary" id="viewChatProfileCopyBtn" type="button">Скопировать</button>
          </div>
        </div>
        <div class="chat-profile-actions">
          <button class="btn-primary" id="viewChatJoinBtn" type="button">Вступить</button>
          <button class="btn-secondary" id="viewChatOpenBtn" type="button">Открыть чат</button>
          <button class="btn-secondary" id="viewChatManageBtn" type="button">Настройки</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(el.chatProfileModal);
  el.viewChatProfileCover = el.chatProfileModal.querySelector("#viewChatProfileCover");
  el.viewChatProfileAvatar = el.chatProfileModal.querySelector("#viewChatProfileAvatar");
  el.viewChatProfileName = el.chatProfileModal.querySelector("#viewChatProfileName");
  el.viewChatProfileUsername = el.chatProfileModal.querySelector("#viewChatProfileUsername");
  el.viewChatProfileInfoGrid = el.chatProfileModal.querySelector("#viewChatProfileInfoGrid");
  el.viewChatProfileQr = el.chatProfileModal.querySelector("#viewChatProfileQr");
  el.viewChatProfileLink = el.chatProfileModal.querySelector("#viewChatProfileLink");
  el.viewChatProfileCopyBtn = el.chatProfileModal.querySelector("#viewChatProfileCopyBtn");
  el.viewChatJoinBtn = el.chatProfileModal.querySelector("#viewChatJoinBtn");
  el.viewChatOpenBtn = el.chatProfileModal.querySelector("#viewChatOpenBtn");
  el.viewChatManageBtn = el.chatProfileModal.querySelector("#viewChatManageBtn");
  el.chatProfileModal.querySelector("[data-chat-profile-close]")?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    closeModal(el.chatProfileModal);
  });
  el.chatProfileModal.addEventListener("click", (event) => {
    if (event.target === el.chatProfileModal) closeModal(el.chatProfileModal);
  });
  if (el.profileModal && !document.getElementById("profileBio")) {
    const profileBody = el.profileModal.querySelector(".modal-body");
    profileBody?.insertAdjacentHTML("beforeend", `
      <div class="form-group">
        <label>О себе</label>
        <input type="text" id="profileBio" maxlength="120" placeholder="Короткое описание профиля">
      </div>
      <div class="form-group">
        <label>Музыка профиля</label>
        <input type="url" id="profileMusicUrl" placeholder="https://.../track.mp3">
      </div>
      <div class="form-group">
        <label>Личный канал</label>
        <input type="text" id="profilePersonalChannel" placeholder="@channel или ссылка">
        <select id="profilePersonalChannelSelect" class="profile-channel-select"></select>
        <small id="profilePersonalChannelHint" class="profile-channel-hint">Показаны только каналы, где вы владелец.</small>
      </div>
      <div class="form-group">
        <label>Дата рождения</label>
        <input type="date" id="profileBirthDate">
      </div>
      <div class="form-group profile-verification-tools" id="profilePhoneVerification">
        <label>Телефон</label>
        <div class="verification-line">
          <input type="tel" id="profilePhone" placeholder="+79990000000">
          <button type="button" data-verification-request="phone">Получить код</button>
        </div>
        <div class="verification-line">
          <input type="text" id="profilePhoneCode" inputmode="numeric" maxlength="6" placeholder="Код из SMS">
          <button type="button" data-verification-confirm="phone">Подтвердить</button>
        </div>
        <small id="profilePhoneStatus"></small>
      </div>
      <div class="form-group profile-verification-tools" id="profileEmailVerification">
        <label>Почта</label>
        <div class="verification-line">
          <input type="email" id="profileEmail" placeholder="name@example.com">
          <button type="button" data-verification-request="email">Получить код</button>
        </div>
        <div class="verification-line">
          <input type="text" id="profileEmailCode" inputmode="numeric" maxlength="6" placeholder="Код из письма">
          <button type="button" data-verification-confirm="email">Подтвердить</button>
        </div>
        <small id="profileEmailStatus"></small>
      </div>`);
  }
  el.profileBio = document.getElementById("profileBio");
  el.profileMusicUrl = document.getElementById("profileMusicUrl");
  el.profilePersonalChannel = document.getElementById("profilePersonalChannel");
  if (el.profilePersonalChannel && !document.getElementById("profilePersonalChannelSelect")) {
    el.profilePersonalChannel.insertAdjacentHTML("afterend", `
      <select id="profilePersonalChannelSelect" class="profile-channel-select"></select>
      <small id="profilePersonalChannelHint" class="profile-channel-hint">Показаны только каналы, где вы владелец.</small>
    `);
  }
  el.profilePersonalChannelSelect = document.getElementById("profilePersonalChannelSelect");
  el.profilePersonalChannelHint = document.getElementById("profilePersonalChannelHint");
  if (el.profilePersonalChannel) {
    el.profilePersonalChannel.classList.add("profile-channel-hidden-input");
    el.profilePersonalChannel.tabIndex = -1;
  }
  el.profileBirthDate = document.getElementById("profileBirthDate");
  el.profilePhone = document.getElementById("profilePhone");
  el.profilePhoneCode = document.getElementById("profilePhoneCode");
  el.profilePhoneStatus = document.getElementById("profilePhoneStatus");
  el.profileEmail = document.getElementById("profileEmail");
  el.profileEmailCode = document.getElementById("profileEmailCode");
  el.profileEmailStatus = document.getElementById("profileEmailStatus");
  if (el.profileModal && !document.getElementById("profileEditorPreview")) {
    const profileBody = el.profileModal.querySelector(".modal-body");
    profileBody?.insertAdjacentHTML("afterbegin", `
      <section id="profileEditorPreview" class="profile-editor-preview">
        <div id="profileEditorPreviewCover" class="tg-profile-cover profile-editor-cover">
          <div class="profile-home-avatar tg-profile-avatar" id="profileEditorPreviewAvatar">S</div>
          <div class="tg-profile-name" id="profileEditorPreviewName">ScpGram</div>
          <div class="tg-profile-username" id="profileEditorPreviewUsername">@username</div>
        </div>
        <div class="tg-profile-body profile-editor-preview-body">
          <div id="profileEditorPreviewMusic" class="tg-profile-music"></div>
          <div class="tg-profile-info-grid" id="profileEditorPreviewInfo"></div>
          <div class="tg-profile-share profile-editor-share">
            <div class="tg-profile-qr" id="profileEditorPreviewQr" aria-label="QR профиля"></div>
            <div class="tg-profile-link-box">
              <div class="tg-profile-label">Ссылка на профиль</div>
              <a id="profileEditorPreviewLink" href="#" target="_blank" rel="noreferrer"></a>
              <button class="btn-secondary" id="profileEditorPreviewCopy" type="button">Скопировать</button>
            </div>
          </div>
        </div>
      </section>`);
  }
  el.profileEditorPreview = document.getElementById("profileEditorPreview");
  el.profileEditorPreviewCover = document.getElementById("profileEditorPreviewCover");
  el.profileEditorPreviewAvatar = document.getElementById("profileEditorPreviewAvatar");
  el.profileEditorPreviewName = document.getElementById("profileEditorPreviewName");
  el.profileEditorPreviewUsername = document.getElementById("profileEditorPreviewUsername");
  el.profileEditorPreviewMusic = document.getElementById("profileEditorPreviewMusic");
  el.profileEditorPreviewInfo = document.getElementById("profileEditorPreviewInfo");
  el.profileEditorPreviewQr = document.getElementById("profileEditorPreviewQr");
  el.profileEditorPreviewLink = document.getElementById("profileEditorPreviewLink");
  el.profileEditorPreviewCopy = document.getElementById("profileEditorPreviewCopy");
  el.profileModal?.querySelector(".modal-content")?.classList.add("tg-profile-modal", "profile-editor-modal");

  // M3 profile editor: organize flat form fields into titled card sections.
  if (el.profileModal && !el.profileModal.dataset.m3SectionsBound) {
    el.profileModal.dataset.m3SectionsBound = "1";
    const editorBody = el.profileModal.querySelector(".modal-body");
    if (editorBody) {
      const m3Sections = [
        { title: "Основное", ids: ["profileNickname", "profileTag", "profileBirthDate"] },
        { title: "Оформление", ids: ["profileWallpaper"] },
        { title: "О себе", ids: ["profileBio", "profileMusicUrl", "profilePersonalChannel"] },
        { title: "Контакты и подтверждение", ids: ["profilePhoneVerification", "profileEmailVerification"] }
      ];
      const builtSections = [];
      for (const { title, ids } of m3Sections) {
        const controls = ids
          .map((id) => document.getElementById(id)?.closest(".form-group"))
          .filter(Boolean);
        if (!controls.length) continue;
        const section = document.createElement("section");
        section.className = "m3-profile-section";
        const heading = document.createElement("h3");
        heading.className = "m3-profile-section-title";
        heading.textContent = title;
        section.append(heading, ...controls);
        builtSections.push(section);
      }
      const anchorNode = document.getElementById("profileEditorPreview")?.nextSibling || null;
      for (const section of builtSections) editorBody.insertBefore(section, anchorNode);
    }
    el.profileModal.querySelector(".modal-footer")?.classList.add("m3-profile-footer");
    document.getElementById("profileSaveBtn")?.classList.add("m3-save-btn");
  }

  function relabelSetting(controlId, labelText, hintText = "") {
    const control = document.getElementById(controlId);
    const group = control?.closest(".form-group");
    const label = group?.querySelector("label");
    if (!group || !label) return group;
    label.textContent = labelText;
    group.classList.add("tg-setting-control");
    if (hintText && !group.querySelector(".tg-setting-hint")) {
      const hint = document.createElement("div");
      hint.className = "tg-setting-hint";
      hint.textContent = hintText;
      label.after(hint);
    }
    return group;
  }

  function createSettingsPanel(panelId, title, subtitle) {
    const panel = document.createElement("section");
    panel.className = "tg-settings-panel";
    panel.dataset.settingsPanel = panelId;
    panel.innerHTML = `
      <div class="tg-settings-panel-head">
        <div class="tg-settings-kicker">Настройки ScpGram</div>
        <h3>${title}</h3>
        <p>${subtitle}</p>
      </div>`;
    return panel;
  }

  function createSettingsGroup(title, subtitle = "") {
    const group = document.createElement("div");
    group.className = "tg-settings-group";
    group.innerHTML = `
      <div class="tg-settings-group-title">
        <strong>${title}</strong>
        ${subtitle ? `<span>${subtitle}</span>` : ""}
      </div>`;
    return group;
  }

  function appendControls(group, controls) {
    controls.forEach(([id, label, hint]) => {
      const controlGroup = relabelSetting(id, label, hint);
      if (controlGroup) group.appendChild(controlGroup);
    });
  }

  function svgWallpaperDataUrl(a, b, c, label) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900"><defs><radialGradient id="g" cx="32%" cy="18%"><stop offset="0" stop-color="${a}"/><stop offset=".42" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values=".32"/><feComponentTransfer><feFuncA type="table" tableValues="0 .18"/></feComponentTransfer></filter></defs><rect width="900" height="900" fill="url(%23g)"/><rect width="900" height="900" filter="url(%23n)" opacity=".52"/><circle cx="720" cy="160" r="260" fill="${a}" opacity=".12"/><circle cx="180" cy="740" r="330" fill="${b}" opacity=".14"/><text x="56" y="826" fill="white" opacity=".16" font-family="Arial" font-size="42" font-weight="700">${label}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function setThemeWallpaper(value) {
    if (!el.themeChatBgImage) return;
    el.themeChatBgImage.value = value || "";
    applyTheme(themeFromControls());
    syncThemeControls();
  }

  function imageFileToThemeWallpaper(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type?.startsWith("image/")) {
        reject(new Error("Выберите файл изображения."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error || new Error("Не удалось прочитать файл."));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("Не удалось открыть изображение."));
        image.onload = () => {
          const maxSide = 720;
          const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
          const width = Math.max(1, Math.round(image.width * scale));
          const height = Math.max(1, Math.round(image.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(image, 0, 0, width, height);
          let dataUrl = canvas.toDataURL("image/jpeg", 0.78);
          if (dataUrl.length > 850000) dataUrl = canvas.toDataURL("image/jpeg", 0.62);
          resolve(dataUrl);
        };
        image.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  function createWallpaperTools() {
    const imageControl = el.themeChatBgImage?.closest(".form-group");
    if (!imageControl || imageControl.querySelector(".theme-wallpaper-tools")) return;
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/png,image/jpeg,image/webp,image/svg+xml";
    fileInput.className = "hidden";

    const tools = document.createElement("div");
    tools.className = "theme-wallpaper-tools";
    tools.innerHTML = `
      <div class="theme-wallpaper-preview" id="themeWallpaperPreview"></div>
      <div class="theme-wallpaper-actions">
        <button type="button" data-wallpaper-upload>Загрузить свои обои</button>
        <button type="button" data-wallpaper-clear>Убрать</button>
      </div>
      <div class="theme-wallpaper-examples">
        <button type="button" data-wallpaper-example="aurora"><span></span>Aurora</button>
        <button type="button" data-wallpaper-example="sand"><span></span>Sand</button>
        <button type="button" data-wallpaper-example="mono"><span></span>Mono</button>
      </div>`;
    tools.appendChild(fileInput);
    imageControl.appendChild(tools);

    const examples = {
      aurora: svgWallpaperDataUrl("#5cd372", "#2c355f", "#101511", "Aurora"),
      sand: svgWallpaperDataUrl("#f0b35f", "#4a321d", "#16120d", "Sand"),
      mono: svgWallpaperDataUrl("#9aa4b2", "#2a2d33", "#0f1012", "Mono")
    };
    const syncPreview = () => {
      const value = safeImageUrl(el.themeChatBgImage?.value || "");
      const preview = tools.querySelector("#themeWallpaperPreview");
      if (preview) preview.style.backgroundImage = value ? `url("${value.replaceAll("\"", "\\\"")}")` : "";
      tools.classList.toggle("has-wallpaper", Boolean(value));
    };
    el.themeChatBgImage?.addEventListener("input", syncPreview);
    tools.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target.closest("button") : null;
      if (!target) return;
      if (target.dataset.wallpaperUpload !== undefined) {
        fileInput.click();
        return;
      }
      if (target.dataset.wallpaperClear !== undefined) {
        setThemeWallpaper("");
        syncPreview();
        return;
      }
      const example = target.dataset.wallpaperExample;
      if (example && examples[example]) {
        setThemeWallpaper(examples[example]);
        syncPreview();
      }
    });
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0] || null;
      fileInput.value = "";
      imageFileToThemeWallpaper(file)
        .then((dataUrl) => {
          setThemeWallpaper(dataUrl);
          syncPreview();
          setStatus(el.appStatusBar, "Обои темы загружены.", "success");
        })
        .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    syncPreview();
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer || new ArrayBuffer(0));
    let binary = "";
    const chunkSize = 0x8000;
    for (let index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
    }
    return btoa(binary);
  }

  function readSynchsafeSize(view, offset) {
    return ((view.getUint8(offset) & 0x7f) << 21)
      | ((view.getUint8(offset + 1) & 0x7f) << 14)
      | ((view.getUint8(offset + 2) & 0x7f) << 7)
      | (view.getUint8(offset + 3) & 0x7f);
  }

  function decodeId3Text(bytes, encoding = 0) {
    if (!bytes?.length) return "";
    try {
      if (encoding === 1) return new TextDecoder("utf-16").decode(bytes).replace(/\0+$/g, "").trim();
      if (encoding === 2) return new TextDecoder("utf-16be").decode(bytes).replace(/\0+$/g, "").trim();
      if (encoding === 3) return new TextDecoder("utf-8").decode(bytes).replace(/\0+$/g, "").trim();
      return new TextDecoder("iso-8859-1").decode(bytes).replace(/\0+$/g, "").trim();
    } catch {
      return Array.from(bytes).map((byte) => String.fromCharCode(byte)).join("").replace(/\0+$/g, "").trim();
    }
  }

  function findId3Terminator(bytes, offset, encoding) {
    const step = encoding === 1 || encoding === 2 ? 2 : 1;
    for (let index = offset; index < bytes.length - (step - 1); index += step) {
      if (step === 2 && bytes[index] === 0 && bytes[index + 1] === 0) return index;
      if (step === 1 && bytes[index] === 0) return index;
    }
    return -1;
  }

  function decodeUtf8Bytes(bytes) {
    if (!bytes?.length) return "";
    try {
      return new TextDecoder("utf-8").decode(bytes).replace(/\0+$/g, "").trim();
    } catch {
      return decodeId3Text(bytes, 0);
    }
  }

  function decodeLatinBytes(bytes) {
    return Array.from(bytes || []).map((byte) => String.fromCharCode(byte)).join("");
  }

  function readUint24(view, offset) {
    return (view.getUint8(offset) << 16) | (view.getUint8(offset + 1) << 8) | view.getUint8(offset + 2);
  }

  function sniffImageMime(bytes, fallback = "") {
    if (!bytes?.length) return "";
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
    if (decodeLatinBytes(bytes.subarray(0, 4)) === "RIFF" && decodeLatinBytes(bytes.subarray(8, 12)) === "WEBP") return "image/webp";
    const normalized = String(fallback || "").toLowerCase().replace("image/jpg", "image/jpeg");
    return /^image\/(png|jpeg|webp)$/i.test(normalized) ? normalized : "";
  }

  function imageBytesToDataUrl(bytes, mime = "") {
    const imageBytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || new ArrayBuffer(0));
    const normalizedMime = sniffImageMime(imageBytes, mime);
    if (!imageBytes.length || !normalizedMime) return "";
    return `data:${normalizedMime};base64,${arrayBufferToBase64(imageBytes.buffer.slice(imageBytes.byteOffset, imageBytes.byteOffset + imageBytes.byteLength))}`;
  }

  function getProfileMusicMime(file) {
    const rawType = String(file?.type || "").trim().toLowerCase();
    const name = String(file?.name || "").toLowerCase();
    const ext = (name.match(/\.([a-z0-9]+)$/i)?.[1] || "").toLowerCase();
    const byExt = {
      mp3: "audio/mpeg",
      mpeg: "audio/mpeg",
      m4a: "audio/mp4",
      mp4: "audio/mp4",
      aac: "audio/aac",
      flac: "audio/flac",
      wav: "audio/wav",
      wave: "audio/wav",
      ogg: "audio/ogg",
      oga: "audio/ogg",
      opus: "audio/ogg",
      webm: "audio/webm",
      mid: "audio/midi",
      midi: "audio/midi",
      amr: "audio/amr",
      mka: "audio/x-matroska"
    };
    if (byExt[ext]) return byExt[ext];
    if (rawType.startsWith("audio/")) return rawType;
    return "audio/mpeg";
  }

  function readMp4AtomType(bytes, offset) {
    if (offset + 4 > bytes.length) return "";
    const raw = bytes.subarray(offset, offset + 4);
    if (raw[0] === 0xa9) return `©${decodeLatinBytes(raw.subarray(1))}`;
    return decodeLatinBytes(raw);
  }

  function parseMp4MusicMetadata(bytes, metadata) {
    if (bytes.length < 16) return;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const textKeys = new Map([
      ["©nam", "title"],
      ["©ART", "artist"],
      ["aART", "artist"]
    ]);
    const parseIlstItem = (start, end, key) => {
      let offset = start + 8;
      while (offset + 8 <= end) {
        let size = view.getUint32(offset, false);
        const type = readMp4AtomType(bytes, offset + 4);
        let header = 8;
        if (size === 1 && offset + 16 <= end) {
          const large = Number(view.getBigUint64(offset + 8, false));
          if (!Number.isSafeInteger(large)) break;
          size = large;
          header = 16;
        }
        if (size < header || offset + size > end) break;
        if (type === "data" && offset + header + 8 <= offset + size) {
          const dataType = view.getUint32(offset + header, false) & 0xff;
          const payloadStart = offset + header + 8;
          const payload = bytes.subarray(payloadStart, offset + size);
          const textField = textKeys.get(key);
          if (textField) {
            const text = decodeUtf8Bytes(payload);
            if (text) metadata[textField] = text;
          }
          if (key === "covr" && !metadata.coverDataUrl && payload.length) {
            const mime = dataType === 14 ? "image/png" : dataType === 13 ? "image/jpeg" : "";
            metadata.coverDataUrl = imageBytesToDataUrl(payload, mime);
          }
        }
        offset += size;
      }
    };
    const walk = (start, end) => {
      let offset = start;
      while (offset + 8 <= end) {
        let size = view.getUint32(offset, false);
        const type = readMp4AtomType(bytes, offset + 4);
        let header = 8;
        if (size === 1 && offset + 16 <= end) {
          const large = Number(view.getBigUint64(offset + 8, false));
          if (!Number.isSafeInteger(large)) break;
          size = large;
          header = 16;
        } else if (size === 0) {
          size = end - offset;
        }
        if (size < header || offset + size > end) break;
        const contentStart = offset + header + (type === "meta" ? 4 : 0);
        const contentEnd = offset + size;
        if (type === "ilst") {
          let itemOffset = contentStart;
          while (itemOffset + 8 <= contentEnd) {
            let itemSize = view.getUint32(itemOffset, false);
            const itemType = readMp4AtomType(bytes, itemOffset + 4);
            if (itemSize < 8 || itemOffset + itemSize > contentEnd) break;
            parseIlstItem(itemOffset, itemOffset + itemSize, itemType);
            itemOffset += itemSize;
          }
        } else if (["moov", "udta", "meta"].includes(type)) {
          walk(contentStart, contentEnd);
        }
        offset += size;
      }
    };
    walk(0, bytes.length);
  }

  function parseFlacVorbisComment(block, metadata) {
    const view = new DataView(block.buffer, block.byteOffset, block.byteLength);
    let offset = 0;
    if (offset + 4 > block.length) return;
    const vendorLength = view.getUint32(offset, true);
    offset += 4 + vendorLength;
    if (offset + 4 > block.length) return;
    const count = view.getUint32(offset, true);
    offset += 4;
    for (let index = 0; index < count && offset + 4 <= block.length; index += 1) {
      const length = view.getUint32(offset, true);
      offset += 4;
      if (offset + length > block.length) break;
      const text = decodeUtf8Bytes(block.subarray(offset, offset + length));
      offset += length;
      const split = text.indexOf("=");
      if (split <= 0) continue;
      const key = text.slice(0, split).toUpperCase();
      const value = text.slice(split + 1).trim();
      if (key === "TITLE" && value) metadata.title = value;
      if ((key === "ARTIST" || key === "ALBUMARTIST") && value && !metadata.artist) metadata.artist = value;
      if (key === "METADATA_BLOCK_PICTURE" && value && !metadata.coverDataUrl) {
        try {
          const pictureBytes = Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
          parseFlacPictureBlock(pictureBytes, metadata);
        } catch {}
      }
    }
  }

  function parseFlacPictureBlock(block, metadata) {
    if (!block?.length || metadata.coverDataUrl) return;
    const view = new DataView(block.buffer, block.byteOffset, block.byteLength);
    let offset = 0;
    if (offset + 8 > block.length) return;
    offset += 4;
    const mimeLength = view.getUint32(offset, false);
    offset += 4;
    if (offset + mimeLength + 4 > block.length) return;
    const mime = decodeLatinBytes(block.subarray(offset, offset + mimeLength));
    offset += mimeLength;
    const descriptionLength = view.getUint32(offset, false);
    offset += 4 + descriptionLength;
    if (offset + 20 > block.length) return;
    offset += 16;
    const dataLength = view.getUint32(offset, false);
    offset += 4;
    if (offset + dataLength > block.length) return;
    metadata.coverDataUrl = imageBytesToDataUrl(block.subarray(offset, offset + dataLength), mime);
  }

  function parseFlacMusicMetadata(bytes, metadata) {
    if (bytes.length < 8 || decodeLatinBytes(bytes.subarray(0, 4)) !== "fLaC") return;
    let offset = 4;
    while (offset + 4 <= bytes.length) {
      const header = bytes[offset];
      const type = header & 0x7f;
      const length = readUint24(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), offset + 1);
      offset += 4;
      if (offset + length > bytes.length) break;
      const block = bytes.subarray(offset, offset + length);
      if (type === 4) parseFlacVorbisComment(block, metadata);
      if (type === 6) parseFlacPictureBlock(block, metadata);
      offset += length;
      if (header & 0x80) break;
    }
  }

  function parseProfileMusicMetadata(buffer, file) {
    const fallbackTitle = String(file?.name || "Название песни").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_]+/g, " ").trim();
    const metadata = { title: fallbackTitle || "Название песни", artist: "", coverDataUrl: "" };
    const bytes = new Uint8Array(buffer || new ArrayBuffer(0));
    if (bytes.length < 10) return metadata;
    parseFlacMusicMetadata(bytes, metadata);
    parseMp4MusicMetadata(bytes, metadata);
    if (decodeId3Text(bytes.subarray(0, 3), 3) !== "ID3") return metadata;
    const version = bytes[3];
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const tagEnd = Math.min(bytes.length, 10 + readSynchsafeSize(view, 6));
    if (version === 2) {
      let offset = 10;
      while (offset + 6 <= tagEnd) {
        const frameId = decodeId3Text(bytes.subarray(offset, offset + 3), 3).replace(/\0/g, "");
        if (!frameId.trim()) break;
        const frameSize = readUint24(view, offset + 3);
        const frameStart = offset + 6;
        const frameEnd = Math.min(tagEnd, frameStart + frameSize);
        if (frameSize <= 0 || frameEnd <= frameStart) break;
        const frame = bytes.subarray(frameStart, frameEnd);
        if (frameId === "TT2" || frameId === "TP1") {
          const text = decodeId3Text(frame.subarray(1), frame[0]).replace(/^\uFEFF/, "");
          if (frameId === "TT2" && text) metadata.title = text;
          if (frameId === "TP1" && text) metadata.artist = text;
        }
        if (frameId === "PIC" && !metadata.coverDataUrl && frame.length > 8) {
          const encoding = frame[0] || 0;
          const format = decodeLatinBytes(frame.subarray(1, 4)).toUpperCase();
          const mime = format === "PNG" ? "image/png" : "image/jpeg";
          let cursor = 5;
          const descriptionEnd = findId3Terminator(frame, cursor, encoding);
          cursor = (descriptionEnd > -1 ? descriptionEnd : cursor) + (encoding === 1 || encoding === 2 ? 2 : 1);
          metadata.coverDataUrl = imageBytesToDataUrl(frame.subarray(Math.min(cursor, frame.length)), mime);
        }
        offset = frameEnd;
      }
      return metadata;
    }
    let offset = 10;
    while (offset + 10 <= tagEnd) {
      const frameId = decodeId3Text(bytes.subarray(offset, offset + 4), 3).replace(/\0/g, "");
      if (!frameId.trim()) break;
      const frameSize = version === 4 ? readSynchsafeSize(view, offset + 4) : view.getUint32(offset + 4, false);
      const frameStart = offset + 10;
      const frameEnd = Math.min(tagEnd, frameStart + frameSize);
      if (frameSize <= 0 || frameEnd <= frameStart) break;
      const frame = bytes.subarray(frameStart, frameEnd);
      if (frameId === "TIT2" || frameId === "TPE1") {
        const text = decodeId3Text(frame.subarray(1), frame[0]).replace(/^\uFEFF/, "");
        if (frameId === "TIT2" && text) metadata.title = text;
        if (frameId === "TPE1" && text) metadata.artist = text;
      }
      if (frameId === "APIC" && !metadata.coverDataUrl && frame.length > 8) {
        const encoding = frame[0] || 0;
        let cursor = 1;
        const mimeEnd = findId3Terminator(frame, cursor, 0);
        const mime = decodeId3Text(frame.subarray(cursor, mimeEnd > -1 ? mimeEnd : cursor), 3) || "image/jpeg";
        cursor = (mimeEnd > -1 ? mimeEnd : cursor) + 1;
        cursor += 1;
        const descriptionEnd = findId3Terminator(frame, cursor, encoding);
        cursor = (descriptionEnd > -1 ? descriptionEnd : cursor) + (encoding === 1 || encoding === 2 ? 2 : 1);
        const imageBytes = frame.subarray(Math.min(cursor, frame.length));
        if (imageBytes.length) metadata.coverDataUrl = imageBytesToDataUrl(imageBytes, mime);
      }
      offset = frameEnd;
    }
    return metadata;
  }

  function readAudioFileBuffer(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error("Выберите аудиофайл."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error || new Error("Не удалось прочитать аудио."));
      reader.onload = () => resolve(reader.result instanceof ArrayBuffer ? reader.result : new ArrayBuffer(0));
      reader.readAsArrayBuffer(file);
    });
  }

  function readAudioDurationMs(file) {
    return new Promise((resolve) => {
      if (!file || !window.URL?.createObjectURL) {
        resolve(0);
        return;
      }
      const audio = document.createElement("audio");
      const url = URL.createObjectURL(file);
      let settled = false;
      const finish = (value = 0) => {
        if (settled) return;
        settled = true;
        try { URL.revokeObjectURL(url); } catch {}
        resolve(Number.isFinite(value) && value > 0 ? Math.round(value * 1000) : 0);
      };
      audio.preload = "metadata";
      audio.addEventListener("loadedmetadata", () => finish(Number(audio.duration || 0)), { once: true });
      audio.addEventListener("error", () => finish(0), { once: true });
      window.setTimeout(() => finish(0), 3500);
      audio.src = url;
    });
  }

  async function fetchTidalArtworkFallback(title = "", artist = "") {
    const query = `${artist || ""} ${title || ""}`.replace(/\s+/g, " ").trim();
    if (!query) return "";
    try {
      const params = new URLSearchParams({ q: query, limit: "8" });
      const payload = await api(`/api/music/search?${params.toString()}`);
      const wantedTitle = normalizeMusicPlatformComparable(title);
      const wantedArtist = normalizeMusicPlatformComparable(artist);
      const candidates = (payload.tracks || [])
        .map(normalizeMusicPlatformTrack)
        .filter((track) => track?.artworkUrl);
      const exact = candidates.find((track) => {
        const trackTitle = normalizeMusicPlatformComparable(track.title);
        const trackArtist = normalizeMusicPlatformComparable(track.artist);
        return (!wantedTitle || trackTitle.includes(wantedTitle) || wantedTitle.includes(trackTitle))
          && (!wantedArtist || trackArtist.includes(wantedArtist) || wantedArtist.includes(trackArtist));
      });
      return safeImageUrl((exact || candidates[0])?.artworkUrl || "");
    } catch {
      return "";
    }
  }

  async function readMusicFileInfo(file, options = {}) {
    if (!file) throw new Error("Выберите аудиофайл.");
    const buffer = await readAudioFileBuffer(file);
    const mime = getProfileMusicMime(file);
    const metadata = parseProfileMusicMetadata(buffer, file);
    if (!metadata.coverDataUrl && options.coverFallback !== false) {
      metadata.coverDataUrl = await fetchTidalArtworkFallback(metadata.title, metadata.artist);
    }
    const durationMs = await readAudioDurationMs(file);
    const info = {
      mime,
      durationMs,
      ...metadata
    };
    if (options.includeDataUrl) {
      info.dataUrl = `data:${mime};base64,${arrayBufferToBase64(buffer)}`;
    }
    return info;
  }

  function audioFileToProfileMusic(file) {
    return readMusicFileInfo(file, { includeDataUrl: true, coverFallback: true });
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error("Выберите аудиофайл."));
        return;
      }
      if (file.size > 3200000) {
        reject(new Error("Музыка профиля должна быть меньше 3 MB."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error || new Error("Не удалось прочитать аудио."));
      reader.onload = () => {
        const buffer = reader.result instanceof ArrayBuffer ? reader.result : new ArrayBuffer(0);
        const mime = getProfileMusicMime(file);
        resolve({
          dataUrl: `data:${mime};base64,${arrayBufferToBase64(buffer)}`,
          ...parseProfileMusicMetadata(buffer, file)
        });
      };
      reader.readAsArrayBuffer(file);
    });
  }

  function createProfileMusicUploadTools() {
    const group = el.profileMusicUrl?.closest(".form-group");
    if (!group || group.querySelector(".profile-music-tools")) return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "";
    input.className = "hidden";
    const tools = document.createElement("div");
    tools.className = "profile-music-tools";
    tools.innerHTML = `
      <button type="button" data-profile-music-upload>Загрузить аудио</button>
      <button type="button" data-profile-music-clear>Убрать музыку</button>
      <small>Можно ссылку или файл до 3 MB.</small>`;
    tools.appendChild(input);
    group.appendChild(tools);
    tools.addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      if (!button) return;
      if (button.dataset.profileMusicUpload !== undefined) input.click();
      if (button.dataset.profileMusicClear !== undefined && el.profileMusicUrl) {
        el.profileMusicUrl.value = "";
        saveProfileChanges({
          nickname: el.profileNickname?.value.trim() || state.me?.nickname || "",
          tag: el.profileTag?.value.trim() || state.me?.tag || "",
          wallpaperUrl: el.profileWallpaper?.value.trim() || state.me?.wallpaperUrl || "",
          bio: el.profileBio?.value.trim() || state.me?.bio || "",
          musicUrl: "",
          musicTitle: "",
          musicArtist: "",
          musicCoverDataUrl: "",
          musicSourceId: "",
          musicPlaylist: [],
          personalChannel: el.profilePersonalChannel?.value.trim() || state.me?.personalChannel || "",
          birthDate: el.profileBirthDate?.value || state.me?.birthDate || "",
          emojiStatus: el.profileEmojiStatus?.value.trim() || state.me?.emojiStatus || ""
        })
          .then(() => setStatus(el.appStatusBar, "Музыка профиля убрана и сохранена.", "success"))
          .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }
    });
    input.addEventListener("change", () => {
      const file = input.files?.[0] || null;
      input.value = "";
      audioFileToProfileMusic(file)
        .then(async (music) => {
          const uploadedTracks = await saveUploadedMusicFiles([file], { knownInfoByName: { [file.name]: music } }).catch(() => []);
          const uploadedTrack = uploadedTracks[0] || null;
          cacheMediaPayload({
            type: "music",
            mimeType: file?.type || "audio/mpeg",
            dataUrl: music.dataUrl,
            name: file?.name || music.title || "profile music",
            size: file?.size || 0
          }, { category: "music" });
          if (music.coverDataUrl) {
            cacheMediaPayload({
              type: "image",
              mimeType: "image/*",
              dataUrl: music.coverDataUrl,
              name: `${music.title || "music"} cover`
            }, { category: "photos" });
          }
          if (el.profileMusicUrl) el.profileMusicUrl.value = music.dataUrl;
          return saveProfileChanges({
            nickname: el.profileNickname?.value.trim() || state.me?.nickname || "",
            tag: el.profileTag?.value.trim() || state.me?.tag || "",
            wallpaperUrl: el.profileWallpaper?.value.trim() || state.me?.wallpaperUrl || "",
            bio: el.profileBio?.value.trim() || state.me?.bio || "",
            musicUrl: music.dataUrl,
            musicTitle: music.title,
            musicArtist: music.artist,
            musicCoverDataUrl: music.coverDataUrl,
            musicSourceId: uploadedTrack?.id || "",
            musicPlaylist: buildProfileMusicPlaylistPatch(uploadedTrack || {
              id: `profile-upload:${Date.now()}`,
              title: music.title,
              artist: music.artist,
              artworkUrl: music.coverDataUrl,
              audioUrl: music.dataUrl
            }, music.dataUrl),
            personalChannel: el.profilePersonalChannel?.value.trim() || state.me?.personalChannel || "",
            birthDate: el.profileBirthDate?.value || state.me?.birthDate || "",
            emojiStatus: el.profileEmojiStatus?.value.trim() || state.me?.emojiStatus || ""
          });
        })
        .then(() => {
          setStatus(el.appStatusBar, "Музыка профиля загружена и сохранена.", "success");
        })
        .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
  }

  createProfileMusicUploadTools();

  function setVerificationStatus(type, text = "", tone = "") {
    const node = type === "phone" ? el.profilePhoneStatus : el.profileEmailStatus;
    if (!node) return;
    node.textContent = text;
    node.classList.remove("success", "error");
    if (tone) node.classList.add(tone);
  }

  function syncVerificationFields() {
    if (el.profilePhone) el.profilePhone.value = state.me?.phone || "";
    if (el.profileEmail) el.profileEmail.value = state.me?.email || "";
    setVerificationStatus("phone", state.me?.phoneVerified ? "Телефон подтверждён" : (state.me?.phone ? "Телефон ожидает подтверждения" : "Можно подтвердить номер телефона"), state.me?.phoneVerified ? "success" : "");
    setVerificationStatus("email", state.me?.emailVerified ? "Почта подтверждена" : (state.me?.email ? "Почта ожидает подтверждения" : "Можно подтвердить почту"), state.me?.emailVerified ? "success" : "");
  }

  async function loadFirebaseAuth() {
    if (state.firebaseAuth?.auth) return state.firebaseAuth;
    const configPayload = await api("/api/firebase/config");
    if (!configPayload?.enabled) throw new Error("FIREBASE_NOT_CONFIGURED");
    const [appModule, authModule] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-auth.js`)
    ]);
    const app = appModule.getApps().length
      ? appModule.getApp()
      : appModule.initializeApp(configPayload.config);
    const auth = authModule.getAuth(app);
    auth.languageCode = getActiveLanguage() === "en" ? "en" : "ru";
    state.firebaseAuth = { app, auth, authModule, config: configPayload.config };
    return state.firebaseAuth;
  }

  function ensureFirebaseRecaptchaContainer() {
    let node = document.getElementById("firebaseRecaptchaContainer");
    if (!node) {
      node = document.createElement("div");
      node.id = "firebaseRecaptchaContainer";
      node.className = "firebase-recaptcha-container";
      document.body.appendChild(node);
    }
    return node;
  }

  async function getFirebaseRecaptchaVerifier() {
    const ctx = await loadFirebaseAuth();
    if (state.firebaseAuth?.recaptchaVerifier) return state.firebaseAuth.recaptchaVerifier;
    ensureFirebaseRecaptchaContainer();
    state.firebaseAuth.recaptchaVerifier = new ctx.authModule.RecaptchaVerifier(ctx.auth, "firebaseRecaptchaContainer", {
      size: "invisible"
    });
    return state.firebaseAuth.recaptchaVerifier;
  }

  async function applyFirebaseVerification(type, idToken) {
    const payload = await api("/api/users/me/firebase/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, idToken })
    });
    state.me = { ...state.me, ...payload.profile };
    syncVerificationFields();
    renderProfileHome();
    renderChatList();
    return payload;
  }

  async function requestFirebasePhoneVerification(value) {
    const ctx = await loadFirebaseAuth();
    const verifier = await getFirebaseRecaptchaVerifier();
    state.firebaseAuth.confirmationResult = await ctx.authModule.signInWithPhoneNumber(ctx.auth, value, verifier);
    setVerificationStatus("phone", "SMS отправлено через Firebase. Введите код из сообщения.", "success");
    return true;
  }

  async function confirmFirebasePhoneVerification(code) {
    await loadFirebaseAuth();
    if (!state.firebaseAuth?.confirmationResult) throw new Error("FIREBASE_PHONE_SESSION_MISSING");
    const credential = await state.firebaseAuth.confirmationResult.confirm(code);
    const idToken = await credential.user.getIdToken(true);
    await applyFirebaseVerification("phone", idToken);
    state.firebaseAuth.confirmationResult = null;
    setVerificationStatus("phone", "Телефон подтверждён через Firebase.", "success");
    return true;
  }

  async function requestFirebaseEmailVerification(email) {
    const ctx = await loadFirebaseAuth();
    const actionCodeSettings = {
      url: `${location.origin}${location.pathname}?firebaseEmailVerify=1`,
      handleCodeInApp: true
    };
    localStorage.setItem(FIREBASE_EMAIL_STORAGE_KEY, email);
    await ctx.authModule.sendSignInLinkToEmail(ctx.auth, email, actionCodeSettings);
    setVerificationStatus("email", "Ссылка Firebase отправлена на почту. Откройте письмо на этом устройстве.", "success");
    return true;
  }

  async function completeFirebaseEmailLinkIfNeeded() {
    if (!state.token || !location.href.includes("firebaseEmailVerify")) return false;
    const ctx = await loadFirebaseAuth().catch(() => null);
    if (!ctx || !ctx.authModule.isSignInWithEmailLink(ctx.auth, location.href)) return false;
    const email = localStorage.getItem(FIREBASE_EMAIL_STORAGE_KEY) || state.me?.email || "";
    if (!email) {
      setStatus(el.appStatusBar, "Для завершения Firebase-подтверждения снова введите почту в профиле.", "error");
      return false;
    }
    const credential = await ctx.authModule.signInWithEmailLink(ctx.auth, email, location.href);
    localStorage.removeItem(FIREBASE_EMAIL_STORAGE_KEY);
    const idToken = await credential.user.getIdToken(true);
    await applyFirebaseVerification("email", idToken);
    history.replaceState({}, document.title, location.origin + location.pathname);
    setStatus(el.appStatusBar, "Почта подтверждена через Firebase.", "success");
    return true;
  }

  async function requestProfileVerification(type) {
    const input = type === "phone" ? el.profilePhone : el.profileEmail;
    const value = String(input?.value || "").trim();
    if (!value) {
      setVerificationStatus(type, type === "phone" ? "Введите номер телефона." : "Введите почту.", "error");
      return;
    }
    try {
      if (type === "phone") {
        await requestFirebasePhoneVerification(value);
        return;
      }
      if (type === "email") {
        await requestFirebaseEmailVerification(value);
        return;
      }
    } catch (error) {
      if (String(error?.message || "") !== "FIREBASE_NOT_CONFIGURED") throw error;
    }
    const payload = await api("/api/users/me/verification/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, value })
    });
    state.me = { ...state.me, ...payload.profile };
    syncVerificationFields();
    setVerificationStatus(type, `Код отправлен. Dev-код: ${payload.devCode}`, "success");
  }

  async function confirmProfileVerification(type) {
    const codeInput = type === "phone" ? el.profilePhoneCode : el.profileEmailCode;
    const code = String(codeInput?.value || "").trim();
    try {
      if (type === "phone" && state.firebaseAuth?.confirmationResult) {
        if (!code) {
          setVerificationStatus(type, "Введите код из SMS Firebase.", "error");
          return;
        }
        await confirmFirebasePhoneVerification(code);
        if (codeInput) codeInput.value = "";
        return;
      }
      if (type === "email") {
        const ctx = await loadFirebaseAuth();
        const user = ctx.auth.currentUser;
        if (user?.emailVerified) {
          const idToken = await user.getIdToken(true);
          await applyFirebaseVerification("email", idToken);
          setVerificationStatus("email", "Почта подтверждена через Firebase.", "success");
          return;
        }
        if (!code) {
          setVerificationStatus("email", "Откройте ссылку Firebase из письма. Код для Firebase не нужен.", "error");
          return;
        }
      }
    } catch (error) {
      if (String(error?.message || "") !== "FIREBASE_NOT_CONFIGURED") throw error;
    }
    if (!code) {
      setVerificationStatus(type, "Введите код подтверждения.", "error");
      return;
    }
    const payload = await api("/api/users/me/verification/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, code })
    });
    state.me = { ...state.me, ...payload.profile };
    if (codeInput) codeInput.value = "";
    syncVerificationFields();
    renderProfileHome();
    renderChatList();
    setVerificationStatus(type, type === "phone" ? "Телефон подтверждён." : "Почта подтверждена.", "success");
  }

  if (el.profileModal && !el.profileModal.dataset.verificationBound) {
    el.profileModal.dataset.verificationBound = "1";
    el.profileModal.addEventListener("click", (event) => {
      const request = event.target instanceof Element ? event.target.closest("[data-verification-request]") : null;
      const confirm = event.target instanceof Element ? event.target.closest("[data-verification-confirm]") : null;
      if (request) {
        event.preventDefault();
        requestProfileVerification(request.dataset.verificationRequest)
          .catch((error) => setVerificationStatus(request.dataset.verificationRequest, describeError(error), "error"));
      }
      if (confirm) {
        event.preventDefault();
        confirmProfileVerification(confirm.dataset.verificationConfirm)
          .catch((error) => setVerificationStatus(confirm.dataset.verificationConfirm, describeError(error), "error"));
      }
    });
  }

  function renderEmojiStatusPicker() {
    const picker = document.getElementById("profileEmojiStatusPicker");
    if (!picker) return;
    const current = String(el.profileEmojiStatus?.value || state.me?.emojiStatus || "").trim();
    picker.innerHTML = "";
    getEmojiPaletteItems().forEach((emojiItem) => {
      const item = document.createElement("button");
      item.type = "button";
      const isCustomImage = emojiItem?.type === "image";
      const value = isCustomImage ? String(emojiItem.label || "Эмодзи").trim() : String(emojiItem?.value || emojiItem || "").trim();
      item.className = current === value ? "active" : "";
      item.title = `Выбрать ${isCustomImage ? value : (emojiItem?.label || value)}`;
      if (isCustomImage) {
        item.classList.add("is-custom-image");
        item.innerHTML = `<img src="${escapeHtml(emojiItem.dataUrl)}" alt="">`;
      } else {
        item.textContent = value;
      }
      item.addEventListener("click", () => {
        if (isCustomImage) {
          setEmojiStatusInput(value, {
            id: emojiItem.id,
            label: value,
            dataUrl: emojiItem.dataUrl
          });
        } else {
          setEmojiStatusInput(value, null);
        }
        renderEmojiStatusPicker();
      });
      picker.appendChild(item);
    });
  }

  function createEmojiStatusProfileTools() {
    if (!el.profileTag || document.getElementById("profileEmojiStatus")) return;
    const group = el.profileTag.closest(".form-group") || el.profileTag.parentElement;
    if (!group) return;
    const tools = document.createElement("div");
    tools.className = "emoji-status-tools";
    tools.innerHTML = `
      <label for="profileEmojiStatus">Эмодзи-статус рядом с ником</label>
      <div>
        <input id="profileEmojiStatus" type="text" maxlength="64" placeholder="⭐ или свой статус">
        <button type="button" data-clear-emoji-status>Убрать</button>
      </div>
      <div class="emoji-status-picker" id="profileEmojiStatusPicker"></div>
    `;
    group.insertAdjacentElement("afterend", tools);
    el.profileEmojiStatus = tools.querySelector("#profileEmojiStatus");
    el.profileEmojiStatus?.addEventListener("input", () => {
      setEmojiStatusInput(el.profileEmojiStatus.value, null);
      renderEmojiStatusPicker();
    });
    tools.querySelector("[data-clear-emoji-status]")?.addEventListener("click", () => {
      setEmojiStatusInput("", null);
      renderEmojiStatusPicker();
    });
    renderEmojiStatusPicker();
  }

  createEmojiStatusProfileTools();

  function getSettingsPrefs() {
    try {
      const parsed = JSON.parse(localStorage.getItem(SETTINGS_PREFS_STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function setSettingsPref(key, value) {
    const prefs = getSettingsPrefs();
    prefs[key] = value;
    localStorage.setItem(SETTINGS_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  }

  const PRIVACY_OPTIONS = ["everyone", "contacts", "nobody"];
  const PRIVACY_LABELS = {
    everyone: "Все",
    contacts: "Контакты",
    nobody: "Никто"
  };
  const PRIVACY_DESCRIPTIONS = {
    profileVisibility: "Разрешает или запрещает открывать вашу карточку профиля.",
    phone: "Кто увидит подтверждённый номер телефона.",
    email: "Кто увидит подтверждённую почту.",
    birthDate: "Кто увидит дату рождения в профиле.",
    music: "Кто сможет слушать музыку профиля.",
    personalChannel: "Кто увидит личный канал.",
    wallpaper: "Кто увидит обои в шапке профиля.",
    profileLink: "Кто увидит QR и ссылку на профиль."
  };

  function getPrivacySettings() {
    const source = state.me?.privacySettings && typeof state.me.privacySettings === "object"
      ? state.me.privacySettings
      : {};
    return {
      profileVisibility: source.profileVisibility || "everyone",
      phone: source.phone || "contacts",
      email: source.email || "contacts",
      birthDate: source.birthDate || "everyone",
      music: source.music || "everyone",
      personalChannel: source.personalChannel || "everyone",
      wallpaper: source.wallpaper || "everyone",
      profileLink: source.profileLink || "everyone"
    };
  }

  async function savePrivacySettings(nextSettings) {
    const payload = await api("/api/users/me/privacy", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ privacySettings: nextSettings })
    });
    if (payload.profile) {
      state.me = { ...state.me, ...payload.profile };
      const ownUserIndex = state.users.findIndex((user) => Number(user.id) === Number(state.me.id));
      if (ownUserIndex >= 0) state.users[ownUserIndex] = { ...state.users[ownUserIndex], ...state.me };
    }
    renderProfileHome();
    renderPrivacyRows();
    renderChatList();
    return payload;
  }

  function appendPrivacyRow(group, key, title) {
    const settings = getPrivacySettings();
    const current = PRIVACY_OPTIONS.includes(settings[key]) ? settings[key] : "everyone";
    const row = document.createElement("button");
    row.type = "button";
    row.className = "tg-settings-row privacy-choice-row";
    row.dataset.privacyKey = key;
    row.innerHTML = `
      <span class="tg-settings-row-icon" aria-hidden="true"></span>
      <span class="tg-settings-row-text">
        <strong>${escapeHtml(title)}</strong>
        <small>${escapeHtml(PRIVACY_DESCRIPTIONS[key] || "")}</small>
      </span>
      <span class="tg-settings-row-value">${escapeHtml(PRIVACY_LABELS[current] || current)}</span>`;
    row.addEventListener("click", () => {
      const activeSettings = getPrivacySettings();
      const active = PRIVACY_OPTIONS.includes(activeSettings[key]) ? activeSettings[key] : "everyone";
      const next = PRIVACY_OPTIONS[(PRIVACY_OPTIONS.indexOf(active) + 1) % PRIVACY_OPTIONS.length];
      savePrivacySettings({ ...activeSettings, [key]: next })
        .then(() => setStatus(el.appStatusBar, `${title}: ${PRIVACY_LABELS[next]}`, "success"))
        .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    group.appendChild(row);
  }

  function renderPrivacyRows() {
    const group = document.getElementById("privacySettingsGroup");
    if (!group) return;
    group.querySelectorAll(".privacy-choice-row").forEach((node) => node.remove());
    appendPrivacyRow(group, "profileVisibility", "Профиль");
    appendPrivacyRow(group, "phone", "Номер телефона");
    appendPrivacyRow(group, "email", "Почта");
    appendPrivacyRow(group, "birthDate", "Дата рождения");
    appendPrivacyRow(group, "music", "Музыка профиля");
    appendPrivacyRow(group, "personalChannel", "Личный канал");
    appendPrivacyRow(group, "wallpaper", "Обои профиля");
    appendPrivacyRow(group, "profileLink", "QR и ссылка профиля");
  }

  function formatSecurityTime(timestamp) {
    const value = Number(timestamp || 0);
    if (!value) return "нет данных";
    return new Date(value).toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatLastSeenAt(timestamp) {
    const value = Number(timestamp || 0);
    if (!value) return "не в сети";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "не в сети";
    const diffMs = Math.max(0, Date.now() - value);
    const minute = 60000;
    const hour = 60 * minute;
    if (diffMs < minute) return "был(а) в сети только что";
    if (diffMs < hour) {
      const minutes = Math.max(1, Math.floor(diffMs / minute));
      return `был(а) в сети ${minutes} мин. назад`;
    }
    const now = new Date();
    const today = date.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const time = date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    if (today) return `был(а) в сети сегодня в ${time}`;
    if (date.toDateString() === yesterday.toDateString()) return `был(а) в сети вчера в ${time}`;
    return `был(а) в сети ${date.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" })} в ${time}`;
  }

  function renderAccountDevices(statusText = "") {
    const group = document.getElementById("accountDevicesSettingsGroup");
    if (!group) return;
    group.querySelectorAll(".account-security-panel").forEach((node) => node.remove());
    const sessions = Array.isArray(state.accountDevices) ? state.accountDevices : [];
    const panel = document.createElement("div");
    panel.className = "account-security-panel account-devices-panel";
    const rows = sessions.length
      ? sessions.map((session) => `
        <div class="account-device-row">
          <span class="account-device-icon">${escapeHtml(String(session.platform || "web").slice(0, 1).toUpperCase())}</span>
          <span class="account-device-text">
            <strong>${escapeHtml(session.deviceName || "Устройство")}${session.current ? " • это устройство" : ""}</strong>
            <small>${escapeHtml(session.platform || "web")} • ${escapeHtml(formatSecurityTime(session.lastSeenAt))}</small>
          </span>
          <button type="button" data-revoke-device="${escapeHtml(session.id)}">отвязать</button>
        </div>`)
      : [`<div class="account-device-empty">Устройства пока не загружены.</div>`];
    panel.innerHTML = `
      <div class="account-security-actions account-security-actions-top">
        <button type="button" data-refresh-account-devices>Обновить</button>
        <button type="button" data-revoke-other-sessions>Кикнуть все, кроме этой</button>
      </div>
      ${statusText ? `<div class="account-device-status">${escapeHtml(statusText)}</div>` : ""}
      <div class="account-device-list">${rows.join("")}</div>`;
    group.appendChild(panel);
  }

  async function refreshAccountSecuritySettings() {
    const devices = await api("/api/users/me/devices").catch((error) => ({ error }));
    if (!devices.error) state.accountDevices = devices.sessions || [];
    renderAccountDevices(devices.error ? describeError(devices.error) : "");
  }

  async function revokeAccountDevice(sessionId) {
    if (!sessionId) return;
    if (!window.confirm("Отвязать это устройство? Если это текущий клиент, он выйдет из аккаунта.")) return;
    const payload = await api(`/api/users/me/devices/${encodeURIComponent(sessionId)}`, { method: "DELETE" });
    if (payload.currentRevoked) {
      saveToken("");
      clearSessionPassword();
      location.reload();
      return;
    }
    await refreshAccountSecuritySettings();
    setStatus(el.appStatusBar, "Устройство отвязано.", "success");
  }

  async function revokeOtherAccountSessions() {
    if (!window.confirm("Завершить все другие сессии? Все устройства, кроме этого, выйдут из аккаунта.")) return;
    const payload = await api("/api/users/me/devices/revoke-others", { method: "POST" }).catch((error) => ({ error }));
    if (payload.error) throw payload.error;
    await refreshAccountSecuritySettings();
    setStatus(el.appStatusBar, `Завершено сессий: ${Number(payload.revokedCount || 0)}.`, "success");
  }

  function applySettingsPrefsToUi() {
    const prefs = getSettingsPrefs();
    document.body.classList.toggle("settings-save-motion", prefs.batterySaver === true);
    document.body.classList.toggle("settings-profile-link-disabled", prefs.profileLinks === false);
    document.body.classList.toggle("settings-compact-voice-player", prefs.voicePlayer === false);
    document.body.classList.toggle("settings-hide-video-notes", prefs.videoNotes === false);
    document.body.classList.toggle("settings-compact-video-player", prefs.videoPlayer === false);
    document.body.dataset.notifyPrivate = prefs.notifyPrivate === false ? "off" : "on";
    document.body.dataset.notifyGroups = prefs.notifyGroups === false ? "off" : "on";
    document.body.dataset.notifyCalls = prefs.notifyCalls === false ? "off" : "on";
  }

  function appendStaticRow(group, title, value, description = "", active = false, key = "", options = {}) {
    const prefs = getSettingsPrefs();
    const enabled = key ? (key in prefs ? Boolean(prefs[key]) : Boolean(active)) : Boolean(active);
    const row = document.createElement("button");
    row.type = "button";
    row.className = "tg-settings-row";
    if (key) {
      row.dataset.settingsToggle = key;
      row.dataset.settingsLabel = title;
      row.dataset.settingsOnValue = options.onValue || value;
      row.dataset.settingsOffValue = options.offValue || "Выкл";
      if (options.applyThemeOnToggle) row.dataset.applyThemeOnToggle = "1";
    }
    row.innerHTML = `
      <span class="tg-settings-row-icon" aria-hidden="true"></span>
      <span class="tg-settings-row-text">
        <strong>${title}</strong>
        ${description ? `<small>${description}</small>` : ""}
      </span>
      <span class="tg-settings-row-value">${enabled ? (options.onValue || value) : (options.offValue || "Выкл")}</span>`;
    row.addEventListener("click", () => {
      if (!key) {
        row.classList.add("touched");
        window.setTimeout(() => row.classList.remove("touched"), 420);
        setStatus(el.appStatusBar, `${title}: скоро подключим полноценное действие.`, "success");
        return;
      }
      const next = !row.classList.contains("enabled");
      setSettingsPref(key, next);
      row.classList.toggle("enabled", next);
      const valueNode = row.querySelector(".tg-settings-row-value");
      if (valueNode) valueNode.textContent = next ? (options.onValue || value) : (options.offValue || "Выкл");
      applySettingsPrefsToUi();
      if (options.applyThemeOnToggle) applyTheme(themeFromControls());
      setStatus(el.appStatusBar, `${title}: ${next ? (options.onValue || "включено") : (options.offValue || "выключено")}`, "success");
    });
    if (enabled) row.classList.add("enabled");
    group.appendChild(row);
    applySettingsPrefsToUi();
  }

  function appendLanguageChoiceRow(group, language, title, description = "") {
    const selected = getActiveLanguage() === language;
    const row = document.createElement("button");
    row.type = "button";
    row.className = "tg-settings-row language-choice-row";
    row.dataset.languageChoice = language;
    if (selected) row.classList.add("enabled");
    row.innerHTML = `
      <span class="tg-settings-row-icon" aria-hidden="true"></span>
      <span class="tg-settings-row-text">
        <strong>${title}</strong>
        ${description ? `<small>${description}</small>` : ""}
      </span>
      <span class="tg-settings-row-value">${selected ? "Выбран" : "Доступен"}</span>`;
    row.addEventListener("click", () => {
      if (selected) {
        setStatus(el.appStatusBar, `${title}: уже выбран`, "success");
        return;
      }
      setStatus(el.appStatusBar, `Переключаю язык на ${title}...`, "success");
      setActiveLanguage(language);
    });
    group.appendChild(row);
  }

  function appendPanel(parent, panel, groups) {
    groups.forEach((group) => panel.appendChild(group));
    parent.appendChild(panel);
  }

  function ensureSettingsHome() {
    const chat = document.getElementById("chat");
    // Self-heal: make sure el.settingsModal always points to a real element.
    // The markup lives inside <template id="removedSettingsModal"> until we
    // import it, so re-resolve here instead of trusting the cached reference.
    if (!(el.settingsModal instanceof Element)) {
      const tpl = document.getElementById("removedSettingsModal");
      const source = tpl && tpl.content ? tpl.content.querySelector("#settingsModal") : null;
      let resolved = document.getElementById("settingsModal") || null;
      if (!resolved && source) {
        const imported = document.importNode(source, true);
        document.body.appendChild(imported);
        resolved = document.getElementById("settingsModal") || imported;
      }
      el.settingsModal = resolved;
    }
    if (!(el.settingsHome instanceof Element)) {
      const section = document.createElement("section");
      section.id = "settingsHome";
      section.className = "settings-home-panel hidden";
      if (chat) chat.insertBefore(section, el.messages instanceof Element ? el.messages : null);
      el.settingsHome = section;
    }
    if (el.settingsModal instanceof Element && el.settingsModal.parentElement !== el.settingsHome) {
      el.settingsHome.appendChild(el.settingsModal);
    }
    return el.settingsHome;
  }

  function closeSettingsHome() {
    dismissSettingsSurface();
    setActiveTab("chats");
    if (window.innerWidth <= 768 && !state.activeChatId) document.body.classList.remove("mobile-chat-open");
  }

  function dismissSettingsSurface() {
    restoreSettingsPanelsFromInlineSlots();
    closeModal(el.settingsModal);
    el.settingsHome?.classList.add("hidden");
    el.settingsHome?.classList.remove("scp-settings-section-open", "encrypted-temple-active");
    el.settingsModal?.classList.remove("encrypted-temple-active");
    document.body.classList.remove("settings-home-mode", "encrypted-temple-mode");
  }

  function showSettingsHome(panelId = "") {
    rememberAppBackView("settings");
    const home = ensureSettingsHome();
    const requestedPanel = typeof panelId === "string" ? panelId : "";
    prepareSettingsModal(requestedPanel);
    clearBodyModes();
    state.activeTab = "settings";
    [el.tabChatsBtn, el.tabCallsBtn, el.tabNewsBtn].forEach((button) => button?.classList.remove("active"));
    document.body.classList.add("settings-home-mode");
    home?.classList.remove("hidden");
    setSettingsHomePanelOpen(false);
    showModal(el.settingsModal);
    if (requestedPanel) {
      refreshSettingsPanelContent(requestedPanel);
      mountSettingsPanelInsideNav(requestedPanel);
    }
    updateSettingsHomeHeader(requestedPanel || "chats");
  }

  function ensurePrivacyLogoutAction() {
    const panel = el.settingsModal?.querySelector('.tg-settings-panel[data-settings-panel="privacy"]');
    if (!panel || panel.querySelector("#privacyLogoutGroup")) return;
    const group = createSettingsGroup("Аккаунт", "Выход из текущей сессии ScpGram.");
    group.id = "privacyLogoutGroup";
    group.classList.add("privacy-logout-group");
    const button = document.createElement("button");
    button.id = "settingsPrivacyLogoutBtn";
    button.type = "button";
    button.className = "btn-secondary settings-privacy-logout";
    button.textContent = "Выйти";
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      logout();
    });
    group.appendChild(button);
    panel.appendChild(group);
  }

  function activateSettingsPanel(panelId) {
    const modal = el.settingsModal;
    if (!modal) return;
    const nextPanelId = panelId || "chats";
    state.activeSettingsPanelId = nextPanelId;
    const isEncryptedTemple = nextPanelId === "encryptedTemple";
    document.body.classList.toggle("encrypted-temple-mode", isEncryptedTemple);
    modal.classList.toggle("encrypted-temple-active", isEncryptedTemple);
    el.settingsHome?.classList?.toggle("encrypted-temple-active", isEncryptedTemple);
    unlockPrivacySettingsTab(modal);
    modal.querySelectorAll("[data-settings-panel]").forEach((node) => {
      node.classList.toggle("active", node.dataset.settingsPanel === nextPanelId);
    });
    modal.querySelectorAll(".tg-settings-panel").forEach((node) => {
      node.classList.toggle("active", node.dataset.settingsPanel === nextPanelId);
    });
    modal.querySelector(".tg-settings-panels")?.scrollTo({ top: 0, behavior: "smooth" });
    updateSettingsHomeHeader(nextPanelId);
  }

  function getSettingsPanelLabel(panelId = "chats") {
    const button = el.settingsModal?.querySelector(`.tg-settings-nav [data-settings-panel="${panelId}"]`);
    return button?.querySelector("span:not(.tg-settings-nav-icon)")?.textContent?.trim()
      || button?.textContent?.trim()
      || "\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438";
  }

  function updateSettingsHomeHeader(panelId = state.activeSettingsPanelId || "chats") {
    const title = el.settingsModal?.querySelector(".modal-header h2");
    const closeButton = el.settingsModal?.querySelector("#settingsCloseBtn, .modal-close");
    const sectionOpen = Boolean(el.settingsHome?.classList?.contains("scp-settings-section-open"));
    const isMobile = window.innerWidth <= 768;
    if (title) title.textContent = sectionOpen ? getSettingsPanelLabel(panelId) : "Настройки";
    if (closeButton) {
      closeButton.textContent = isMobile ? "‹" : (sectionOpen ? "‹" : "×");
      closeButton.title = isMobile ? "Назад к чатам" : (sectionOpen ? "Назад" : "Закрыть");
      closeButton.setAttribute("aria-label", closeButton.title);
    }
  }

  function setSettingsHomePanelOpen(open) {
    const home = ensureSettingsHome();
    home?.classList.toggle("scp-settings-section-open", Boolean(open));
    updateSettingsHomeHeader(state.activeSettingsPanelId || "chats");
  }

  function findSettingsNavButton(panelId = "") {
    const nav = el.settingsModal?.querySelector(".tg-settings-nav");
    if (!nav) return null;
    return Array.from(nav.querySelectorAll("button[data-settings-panel]"))
      .find((button) => String(button.dataset.settingsPanel || "") === String(panelId || "")) || null;
  }

  function findSettingsPanel(panelId = "") {
    const modal = el.settingsModal;
    if (!modal) return null;
    return Array.from(modal.querySelectorAll(".tg-settings-panel[data-settings-panel]"))
      .find((panel) => String(panel.dataset.settingsPanel || "") === String(panelId || "")) || null;
  }

  function restoreSettingsPanelsFromInlineSlots() {
    const modal = el.settingsModal;
    const panels = modal?.querySelector(".tg-settings-panels");
    if (!modal || !panels) return;
    modal.querySelectorAll(".scp-settings-inline-panel").forEach((slot) => {
      const panel = slot.querySelector(".tg-settings-panel[data-settings-panel]");
      if (panel) panels.appendChild(panel);
      slot.remove();
    });
    modal.querySelectorAll(".tg-settings-nav button[data-settings-panel]").forEach((button) => {
      button.setAttribute("aria-expanded", "false");
      button.classList.remove("active");
    });
    document.body.classList.remove("encrypted-temple-mode");
    modal.classList.remove("encrypted-temple-active");
    el.settingsHome?.classList?.remove("encrypted-temple-active");
  }

  function getSettingsInlineSlot(panelId = "") {
    const modal = el.settingsModal;
    if (!modal) return null;
    return Array.from(modal.querySelectorAll(".scp-settings-inline-panel"))
      .find((slot) => String(slot.dataset.settingsInlinePanel || "") === String(panelId || "")) || null;
  }

  function isSettingsPanelInlineOpen(panelId = "") {
    return Boolean(getSettingsInlineSlot(panelId));
  }

  function syncSettingsInlineState() {
    const modal = el.settingsModal;
    if (!modal) return;
    const openIds = Array.from(modal.querySelectorAll(".scp-settings-inline-panel"))
      .map((slot) => String(slot.dataset.settingsInlinePanel || ""))
      .filter(Boolean);
    modal.querySelectorAll(".tg-settings-nav button[data-settings-panel]").forEach((button) => {
      const open = openIds.includes(String(button.dataset.settingsPanel || ""));
      button.classList.toggle("active", open);
      button.setAttribute("aria-expanded", open ? "true" : "false");
    });
    modal.querySelectorAll(".tg-settings-panel[data-settings-panel]").forEach((panel) => {
      const panelId = String(panel.dataset.settingsPanel || "");
      panel.classList.toggle("active", openIds.includes(panelId));
    });
    const encryptedOpen = openIds.includes("encryptedTemple");
    document.body.classList.toggle("encrypted-temple-mode", encryptedOpen);
    modal.classList.toggle("encrypted-temple-active", encryptedOpen);
    el.settingsHome?.classList?.toggle("encrypted-temple-active", encryptedOpen);
  }

  function unmountSettingsPanelFromNav(panelId = "") {
    const modal = el.settingsModal;
    const panels = modal?.querySelector(".tg-settings-panels");
    const slot = getSettingsInlineSlot(panelId);
    if (!modal || !panels || !slot) return false;
    const panel = slot.querySelector(".tg-settings-panel[data-settings-panel]");
    if (panel) panels.appendChild(panel);
    slot.remove();
    syncSettingsInlineState();
    return true;
  }

  function mountSettingsPanelInsideNav(panelId = "chats") {
    const modal = el.settingsModal;
    const homeMode = document.body.classList.contains("settings-home-mode");
    const nav = modal?.querySelector(".tg-settings-nav");
    const panels = modal?.querySelector(".tg-settings-panels");
    if (!modal || !nav || !panels) return;
    if (!homeMode) return;
    const button = findSettingsNavButton(panelId);
    const panel = findSettingsPanel(panelId);
    if (getSettingsInlineSlot(panelId)) {
      syncSettingsInlineState();
      return;
    }
    if (!button || !panel || button.classList.contains("hidden")) return;
    const slot = document.createElement("div");
    slot.className = "scp-settings-inline-panel";
    slot.dataset.settingsInlinePanel = String(panelId || "");
    button.insertAdjacentElement("afterend", slot);
    slot.appendChild(panel);
    panel.classList.add("active");
    button.classList.add("active");
    button.setAttribute("aria-expanded", "true");
    state.activeSettingsPanelId = String(panelId || "chats");
    updateSettingsHomeHeader(state.activeSettingsPanelId);
    syncSettingsInlineState();
    window.requestAnimationFrame(() => {
      button.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function openSettingsHomePanel(panelId = "chats") {
    const nextPanelId = panelId || "chats";
    if (document.body.classList.contains("settings-home-mode")) {
      setSettingsHomePanelOpen(false);
      if (isSettingsPanelInlineOpen(nextPanelId)) {
        unmountSettingsPanelFromNav(nextPanelId);
        return;
      }
      refreshSettingsPanelContent(nextPanelId);
      mountSettingsPanelInsideNav(nextPanelId);
      updateSettingsHomeHeader(nextPanelId);
      return;
    }
    applySettingsPanel(nextPanelId);
  }

  function handleSettingsHomeClose() {
    document.body.classList.remove("encrypted-temple-mode");
    closeSettingsHome();
    setActiveTab("chats");
    renderChatList();
  }

  function unlockPrivacySettingsTab(root = document) {
    const scope = root?.querySelectorAll ? root : document;
    scope.querySelectorAll('[data-settings-panel="privacy"]').forEach((button) => {
      button.removeAttribute("data-settings-locked");
      button.removeAttribute("disabled");
      button.removeAttribute("aria-disabled");
      button.disabled = false;
      button.tabIndex = 0;
      button.classList.remove("locked", "disabled", "is-disabled", "unavailable");
    });
  }

  async function saveThemeFromSettingsModal() {
    const theme = themeFromControls();
    applyTheme(theme);
    try {
      if (state.me) await saveProfileChanges({ themeJson: theme });
      setStatus(el.appStatusBar, "Тема сохранена.", "success");
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    }
  }

  let themeAutosaveTimer = 0;
  let themeAutosaveInFlight = false;
  let themeAutosavePending = false;
  let lastThemeAutosaveSignature = "";

  function getThemeAutosaveSignature(theme) {
    try {
      return JSON.stringify(normalizeTheme(theme));
    } catch {
      return String(Date.now());
    }
  }

  async function flushThemeAutosave() {
    const theme = themeFromControls();
    applyTheme(theme);
    const signature = getThemeAutosaveSignature(theme);
    if (signature === lastThemeAutosaveSignature) return;
    if (!state.me) {
      lastThemeAutosaveSignature = signature;
      return;
    }
    if (themeAutosaveInFlight) {
      themeAutosavePending = true;
      return;
    }
    themeAutosaveInFlight = true;
    themeAutosavePending = false;
    try {
      await saveProfileChanges({ themeJson: theme });
      lastThemeAutosaveSignature = signature;
      setStatus(el.appStatusBar, "РќР°СЃС‚СЂРѕР№РєРё СЃРѕС…СЂР°РЅРµРЅС‹.", "success");
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    } finally {
      themeAutosaveInFlight = false;
      if (themeAutosavePending) scheduleThemeAutosave(260);
    }
  }

  function scheduleThemeAutosave(delay = 520) {
    window.clearTimeout(themeAutosaveTimer);
    themeAutosaveTimer = window.setTimeout(() => {
      flushThemeAutosave().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    }, delay);
  }

  function resetThemeFromSettingsModal() {
    applyTheme(DEFAULT_THEME);
    syncThemeControls();
    scheduleThemeAutosave(80);
    setStatus(el.appStatusBar, "Настройки темы сброшены.", "success");
  }

  function runSettingsAction(event, action) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    Promise.resolve()
      .then(action)
      .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
  }

  function getSettingsRowTitle(row) {
    return row?.dataset?.settingsLabel
      || row?.querySelector?.(".tg-settings-row-text strong")?.textContent?.trim()
      || "Настройка";
  }

  function toggleSettingsRow(row) {
    const key = row?.dataset?.settingsToggle || "";
    if (!key) return;
    const next = !row.classList.contains("enabled");
    setSettingsPref(key, next);
    row.classList.toggle("enabled", next);
    const valueNode = row.querySelector(".tg-settings-row-value");
    const onValue = row.dataset.settingsOnValue || "Вкл";
    const offValue = row.dataset.settingsOffValue || "Выкл";
    if (valueNode) valueNode.textContent = next ? onValue : offValue;
    if (key === "notifyPrivate") saveNotificationPrefs({ private: next });
    if (key === "notifyGroups") saveNotificationPrefs({ groups: next, channels: next });
    applySettingsPrefsToUi();
    if (row.dataset.applyThemeOnToggle === "1") applyTheme(themeFromControls());
    setStatus(el.appStatusBar, `${getSettingsRowTitle(row)}: ${next ? onValue : offValue}`, "success");
  }

  function handlePrivacySettingsRow(row) {
    const key = row?.dataset?.privacyKey || "";
    if (!key) return;
    const activeSettings = getPrivacySettings();
    const active = PRIVACY_OPTIONS.includes(activeSettings[key]) ? activeSettings[key] : "everyone";
    const next = PRIVACY_OPTIONS[(PRIVACY_OPTIONS.indexOf(active) + 1) % PRIVACY_OPTIONS.length];
    savePrivacySettings({ ...activeSettings, [key]: next })
      .then(() => setStatus(el.appStatusBar, `${getSettingsRowTitle(row)}: ${PRIVACY_LABELS[next]}`, "success"))
      .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
  }

  function handleLanguageChoice(row) {
    const language = row?.dataset?.languageChoice || "";
    if (!language) return;
    if (getActiveLanguage() === language) {
      setStatus(el.appStatusBar, `${getSettingsRowTitle(row)} уже выбран.`, "success");
      return;
    }
    setActiveLanguage(language);
  }

  function refreshSettingsPanelContent(panelId = "chats") {
    unlockPrivacySettingsTab(el.settingsModal || document);
    if (panelId !== "encryptedTemple") document.body.classList.remove("encrypted-temple-mode");
    if (panelId === "folders") renderFoldersSettingsTools();
    if (panelId === "notifications") renderNotificationSettingsTools();
    if (panelId === "privacy") {
      renderAccountDevices("загружаю...");
      refreshAccountSecuritySettings().catch((error) => {
        renderAccountDevices(describeError(error));
      });
    }
    if (panelId === "advanced") {
      renderAdminAdsTools();
      renderAdminBadgesTools();
    }
    if (panelId === "media") renderMediaDeviceSettingsTools();
  }

  function applySettingsPanel(panelId = "chats") {
    const nextPanelId = panelId || "chats";
    unlockPrivacySettingsTab(el.settingsModal || document);
    activateSettingsPanel(nextPanelId);
    refreshSettingsPanelContent(nextPanelId);
  }

  function applyThemePresetFromButton(button) {
    const presetName = button?.dataset?.themePreset || "";
    const preset = THEME_PRESETS[presetName];
    if (!preset) return;
    applyTheme({ ...state.theme, ...preset });
    syncThemeControls();
    scheduleThemeAutosave(80);
    setStatus(el.appStatusBar, `Тема применена: ${presetName}`, "success");
  }

  function renderMediaDeviceSettingsTools(statusText = "") {
    const box = document.getElementById("mediaDeviceSettingsTools");
    if (!box) return;
    const devices = state.settingsMediaDevices || [];
    const microphones = devices.filter((device) => device.kind === "audioinput");
    const cameras = devices.filter((device) => device.kind === "videoinput");
    const activeStream = state.settingsMediaTestStream;
    box.innerHTML = `
      <div class="media-device-panel">
        <div class="media-device-actions">
          <button type="button" data-refresh-media-devices>Обновить устройства</button>
          <button type="button" data-test-microphone>Проверить микрофон</button>
          <button type="button" data-test-camera>Проверить камеру</button>
          <button type="button" data-stop-media-test ${activeStream ? "" : "disabled"}>Остановить</button>
        </div>
        <small>${escapeHtml(statusText || "Можно проверить доступ к микрофону и камере без начала звонка.")}</small>
        <div class="media-device-grid">
          <div><strong>Микрофоны</strong><span>${microphones.length ? microphones.map((device, index) => escapeHtml(device.label || `Микрофон ${index + 1}`)).join("<br>") : "Не запрошены"}</span></div>
          <div><strong>Камеры</strong><span>${cameras.length ? cameras.map((device, index) => escapeHtml(device.label || `Камера ${index + 1}`)).join("<br>") : "Не запрошены"}</span></div>
        </div>
        <video id="settingsCameraPreview" class="settings-camera-preview ${activeStream ? "" : "hidden"}" muted playsinline autoplay></video>
      </div>
    `;
    const preview = box.querySelector("#settingsCameraPreview");
    if (preview && activeStream) preview.srcObject = activeStream;
  }

  async function refreshMediaDeviceSettings() {
    if (!navigator.mediaDevices?.enumerateDevices) {
      renderMediaDeviceSettingsTools("Браузер не отдаёт список устройств.");
      return;
    }
    state.settingsMediaDevices = await navigator.mediaDevices.enumerateDevices();
    renderMediaDeviceSettingsTools("Список устройств обновлён.");
  }

  function stopMediaDeviceSettingsTest() {
    state.settingsMediaTestStream?.getTracks?.().forEach((track) => track.stop());
    state.settingsMediaTestStream = null;
    renderMediaDeviceSettingsTools("Проверка устройств остановлена.");
  }

  async function testMicrophoneFromSettings() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("MEDIA_NOT_SUPPORTED");
    stopMediaDeviceSettingsTest();
    state.settingsMediaTestStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    await refreshMediaDeviceSettings();
    renderMediaDeviceSettingsTools("Микрофон доступен. Разрешение получено.");
  }

  async function testCameraFromSettings() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("MEDIA_NOT_SUPPORTED");
    stopMediaDeviceSettingsTest();
    state.settingsMediaTestStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
    await refreshMediaDeviceSettings();
    renderMediaDeviceSettingsTools("Камера доступна. Превью включено ниже.");
  }

  function createMediaDeviceTools(group) {
    if (!group || document.getElementById("mediaDeviceSettingsTools")) return;
    const tools = document.createElement("div");
    tools.id = "mediaDeviceSettingsTools";
    tools.className = "media-device-tools";
    group.appendChild(tools);
    renderMediaDeviceSettingsTools();
    refreshMediaDeviceSettings().catch(() => renderMediaDeviceSettingsTools("Разрешите доступ к устройствам, чтобы увидеть названия."));
  }

  function createSettingsUtilityTools(panel) {
    if (!panel || document.getElementById("settingsUtilityTools")) return;
    const group = createSettingsGroup("Сервис", "Быстрые действия для проверки и обслуживания клиента.");
    group.id = "settingsUtilityTools";
    group.innerHTML += `
      <div class="settings-utility-grid">
        <button type="button" data-export-ui-settings>Скачать настройки</button>
        <button type="button" data-import-ui-settings>Загрузить настройки</button>
        <button type="button" data-clear-ui-cache>Очистить кеш интерфейса</button>
      </div>
      <div class="settings-cache-panel">
        <strong>Кэш медиа</strong>
        <small>Очистка локальной памяти по типам файлов. Сообщения на сервере не удаляются.</small>
        <div class="settings-cache-grid">
          <button type="button" data-clear-media-cache="stickers">Стикеры</button>
          <button type="button" data-clear-media-cache="emojis">Эмодзи</button>
          <button type="button" data-clear-media-cache="avatars">Аватарки</button>
          <button type="button" data-clear-media-cache="photos">Фото</button>
          <button type="button" data-clear-media-cache="videos">Видео</button>
          <button type="button" data-clear-media-cache="music">Музыка</button>
          <button type="button" data-clear-media-cache="files">Другие файлы</button>
        </div>
      </div>
      <input type="file" class="hidden" accept="application/json,.json" data-import-ui-settings-file>
    `;
    panel.appendChild(group);
  }

  function exportUiSettings() {
    const snapshot = {};
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith("scpgram_v2_")) snapshot[key] = localStorage.getItem(key);
    }
    snapshot.exportedAt = new Date().toISOString();
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "scpgram-ui-settings.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  async function importUiSettings(file) {
    if (!file) return;
    const parsed = JSON.parse(await file.text());
    Object.entries(parsed).forEach(([key, value]) => {
      if (key.startsWith("scpgram_v2_") && typeof value === "string") localStorage.setItem(key, value);
    });
    applyTheme(state.theme);
    applySettingsPrefsToUi();
    setStatus(el.appStatusBar, "Настройки интерфейса загружены. Если язык менялся, обновите приложение.", "success");
  }

  function clearUiCacheOnly() {
    [DRAFTS_STORAGE_KEY, PUSH_PROMPT_SESSION_KEY].forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
    setStatus(el.appStatusBar, "Временный кеш интерфейса очищен. Серверные данные не тронуты.", "success");
  }

  function syncSettingsHomeSubtitle() {
    const header = el.settingsModal?.querySelector(".modal-header");
    const title = header?.querySelector("h2");
    if (!header || !title) return;
    let subtitle = header.querySelector(".scp-settings-user-subtitle");
    if (!subtitle) {
      subtitle = document.createElement("p");
      subtitle.className = "scp-settings-user-subtitle";
      title.insertAdjacentElement("afterend", subtitle);
    }
    const profile = state.me || {};
    const name = (typeof displayName === "function" ? displayName(profile) : "") || profile.nickname || profile.login || "ScpGram";
    const username = typeof getProfileUsername === "function" ? getProfileUsername(profile) : (profile.login ? `@${profile.login}` : "");
    subtitle.textContent = username && username !== name ? `${name} · ${username}` : name;
  }

  function prepareSettingsModal(panelId = "") {
    buildTelegramSettingsLayout();
    const title = el.settingsModal?.querySelector(".modal-header h2");
    if (title) title.textContent = "Настройки";
    syncSettingsHomeSubtitle();
    syncThemeControls();
    unlockPrivacySettingsTab(el.settingsModal || document);
    renderPrivacyRows();
    ensurePrivacyLogoutAction();
    renderNotificationSettingsTools();
    renderFoldersSettingsTools();
    renderAdminAdsTools();
    renderAdminBadgesTools();
    renderMediaDeviceSettingsTools();
    const languageName = getActiveLanguage() === "en" ? "English" : "Русский";
    const languageNote = el.settingsModal?.querySelector('[data-settings-panel="language"] em');
    if (languageNote) languageNote.textContent = languageName;
    applySettingsPanel(panelId || el.settingsModal?.querySelector("[data-settings-panel].active")?.dataset?.settingsPanel || "chats");
  }

  function bindReliableSettingsController() {
    if (document.body.dataset.reliableSettingsBound) return;
    document.body.dataset.reliableSettingsBound = "1";
    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const modal = el.settingsModal;
      if (!target || !modal || !modal.contains(target)) return;

      const closeButton = target.closest("#settingsCloseBtn, .modal-close");
      if (closeButton) {
        runSettingsAction(event, () => handleSettingsHomeClose());
        return;
      }

      const exitSettingsButton = target.closest("#settingsExitBtn");
      if (exitSettingsButton) {
        runSettingsAction(event, () => handleSettingsHomeClose());
        return;
      }

      const panelButton = target.closest("button[data-settings-panel]");
      if (panelButton && panelButton.closest(".tg-settings-nav")) {
        runSettingsAction(event, () => openSettingsHomePanel(panelButton.dataset.settingsPanel || "chats"));
        return;
      }

      const privacyRow = target.closest(".privacy-choice-row");
      if (privacyRow) {
        runSettingsAction(event, () => handlePrivacySettingsRow(privacyRow));
        return;
      }

      if (target.closest("[data-refresh-account-devices]")) {
        runSettingsAction(event, () => refreshAccountSecuritySettings().catch((error) => setStatus(el.appStatusBar, describeError(error), "error")));
        return;
      }

      const revokeDeviceButton = target.closest("[data-revoke-device]");
      if (revokeDeviceButton) {
        runSettingsAction(event, () => revokeAccountDevice(revokeDeviceButton.dataset.revokeDevice || "").catch((error) => setStatus(el.appStatusBar, describeError(error), "error")));
        return;
      }

      if (target.closest("[data-revoke-other-sessions]")) {
        runSettingsAction(event, () => revokeOtherAccountSessions().catch((error) => setStatus(el.appStatusBar, describeError(error), "error")));
        return;
      }

      const languageRow = target.closest(".language-choice-row");
      if (languageRow) {
        runSettingsAction(event, () => handleLanguageChoice(languageRow));
        return;
      }

      const toggleRow = target.closest("[data-settings-toggle]");
      if (toggleRow) {
        runSettingsAction(event, () => toggleSettingsRow(toggleRow));
        return;
      }

      const presetButton = target.closest("[data-theme-preset]");
      if (presetButton) {
        runSettingsAction(event, () => applyThemePresetFromButton(presetButton));
        return;
      }

      if (target.closest("#themeSaveBtn")) {
        runSettingsAction(event, () => saveThemeFromSettingsModal());
        return;
      }

      if (target.closest("#themeResetBtn")) {
        runSettingsAction(event, () => resetThemeFromSettingsModal());
        return;
      }

      if (target.closest("[data-enable-notifications]")) {
        runSettingsAction(event, () => enableNotifications({ showSample: true }));
        return;
      }

      if (target.closest("[data-test-push]")) {
        runSettingsAction(event, () => sendTestPushNotification());
        return;
      }

      if (target.closest("[data-refresh-push]")) {
        runSettingsAction(event, () => refreshPushStatus());
        return;
      }

      const folderCreate = target.closest("[data-folder-settings-create]");
      if (folderCreate) {
        runSettingsAction(event, () => {
          const input = folderCreate.closest(".folder-settings-create")?.querySelector("input");
          const folder = createChatFolder(input?.value || "");
          if (!folder) return;
          if (input) input.value = "";
          state.activeChatFolderId = folder.id;
          renderChatFoldersBar();
          renderFoldersSettingsTools();
          renderChatList();
        });
        return;
      }

      const folderDelete = target.closest("[data-delete-folder][data-folder-id]");
      if (folderDelete) {
        runSettingsAction(event, () => {
          const folderId = folderDelete.dataset.folderId || "";
          saveChatFolders(getChatFolders().filter((item) => item.id !== folderId));
          if (state.activeChatFolderId === folderId) state.activeChatFolderId = "all";
          renderChatFoldersBar();
          renderFoldersSettingsTools();
          renderChatList();
        });
        return;
      }

      if (target.closest("[data-refresh-media-devices]")) {
        runSettingsAction(event, () => refreshMediaDeviceSettings());
        return;
      }

      if (target.closest("[data-test-microphone]")) {
        runSettingsAction(event, () => testMicrophoneFromSettings());
        return;
      }

      if (target.closest("[data-test-camera]")) {
        runSettingsAction(event, () => testCameraFromSettings());
        return;
      }

      if (target.closest("[data-stop-media-test]")) {
        runSettingsAction(event, () => stopMediaDeviceSettingsTest());
        return;
      }

      if (target.closest("[data-export-ui-settings]")) {
        runSettingsAction(event, () => exportUiSettings());
        return;
      }

      if (target.closest("[data-import-ui-settings]")) {
        runSettingsAction(event, () => document.querySelector("[data-import-ui-settings-file]")?.click());
        return;
      }

      if (target.closest("[data-clear-ui-cache]")) {
        runSettingsAction(event, () => clearUiCacheOnly());
        return;
      }

      const mediaCacheButton = target.closest("[data-clear-media-cache]");
      if (mediaCacheButton) {
        runSettingsAction(event, () => clearMediaCacheCategory(mediaCacheButton.dataset.clearMediaCache || ""));
      }
    }, true);

    document.addEventListener("change", (event) => {
      const target = event.target instanceof HTMLInputElement ? event.target : null;
      const modal = el.settingsModal;
      if (!target || !modal || !modal.contains(target)) return;

      if (target.matches("[data-notify-private], [data-notify-groups], [data-notify-channels]")) {
        event.stopPropagation();
        saveNotificationPrefs({
          private: modal.querySelector("[data-notify-private]")?.checked !== false,
          groups: modal.querySelector("[data-notify-groups]")?.checked !== false,
          channels: modal.querySelector("[data-notify-channels]")?.checked !== false
        });
        renderNotificationSettingsTools();
        return;
      }

      if (target.matches("[data-folder-id][data-folder-chat-id]")) {
        event.stopPropagation();
        updateChatFolderMembership(target.dataset.folderId || "", Number(target.dataset.folderChatId || 0), target.checked);
        renderChatFoldersBar();
        renderChatList();
        return;
      }

      if (target.matches("[data-import-ui-settings-file]")) {
        event.stopPropagation();
        const file = target.files?.[0] || null;
        target.value = "";
        importUiSettings(file).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }
    }, true);
  }

  function bindSettingsModalClickFallback() {
    if (!el.settingsModal || el.settingsModal.dataset.safeClickFallbackBound) return;
    el.settingsModal.dataset.safeClickFallbackBound = "1";
    el.settingsModal.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target === el.settingsModal && document.body.classList.contains("settings-home-mode")) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      const closeButton = target.closest("#settingsCloseBtn, .modal-close");
      if (closeButton) {
        event.preventDefault();
        event.stopImmediatePropagation();
        handleSettingsHomeClose();
        return;
      }

      const saveButton = target.closest("#themeSaveBtn");
      if (saveButton) {
        event.preventDefault();
        event.stopImmediatePropagation();
        saveThemeFromSettingsModal();
        return;
      }

      const resetButton = target.closest("#themeResetBtn");
      if (resetButton) {
        event.preventDefault();
        event.stopImmediatePropagation();
        resetThemeFromSettingsModal();
        return;
      }

      const panelButton = target.closest("button[data-settings-panel]");
      if (panelButton && panelButton.closest(".tg-settings-nav") && el.settingsModal.contains(panelButton)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        unlockPrivacySettingsTab(el.settingsModal);
        openSettingsHomePanel(panelButton.dataset.settingsPanel || "chats");
      }
    }, true);
  }

  function decorateSettingsHomeNavigation(nav) {
    if (!nav) return;
    nav.querySelectorAll(".scp-settings-nav-section").forEach((node) => node.remove());
    const labels = [
      ["notifications", "Уведомления"],
      ["privacy", "Конфиденциальность"],
      ["chats", "Настройки чатов"],
      ["folders", "Папки с чатами"],
      ["media", "Звук и камера"],
      ["advanced", "Расширенные настройки"],
      ["language", "Язык"],
      ["encryptedTemple", "Храм"]
    ];
    labels.forEach(([panel, label]) => {
      const button = nav.querySelector(`[data-settings-panel="${panel}"]`);
      const labelNode = button?.querySelector("span:not(.tg-settings-nav-icon)");
      if (labelNode) labelNode.textContent = label;
      button?.querySelector("em")?.remove();
    });
    nav.querySelector('[data-settings-panel="battery"]')?.classList.add("hidden");
    [
      ["notifications", "АККАУНТ"],
      ["chats", "ЧАТЫ"],
      ["advanced", "ПРОЧЕЕ"]
    ].forEach(([beforePanel, label]) => {
      const before = nav.querySelector(`[data-settings-panel="${beforePanel}"]`);
      if (!before) return;
      const section = document.createElement("div");
      section.className = "scp-settings-nav-section";
      section.textContent = label;
      nav.insertBefore(section, before);
    });

    let exitButton = nav.querySelector("#settingsExitBtn");
    if (!exitButton) {
      exitButton = document.createElement("button");
      exitButton.id = "settingsExitBtn";
      exitButton.type = "button";
      exitButton.className = "settings-exit-btn";
      exitButton.innerHTML = '<span class="tg-settings-nav-icon"><img src="icons/angle-left.svg" alt=""></span><span>Выйти из настроек</span>';
      nav.appendChild(exitButton);
    }
  }

  function buildTelegramSettingsLayout() {
    const modal = el.settingsModal;
    const body = modal?.querySelector(".modal-body");
    const nav = themeExtEl.scrollNav;
    const presets = themeExtEl.presets;
    const formGrid = body?.querySelector(".form-grid");
    if (!modal || !body || !nav || body.dataset.telegramSettingsBuilt) return;
    body.dataset.telegramSettingsBuilt = "1";
    syncThemePresetButtons();
    modal.classList.add("tg-settings-modal");

    nav.className = "settings-scroll-nav tg-settings-nav";
    nav.innerHTML = `
      <button type="button" data-settings-panel="notifications"><span class="tg-settings-nav-icon"><img src="icons/settings-notifications.svg" alt=""></span><span>Уведомления и звуки</span></button>
      <button type="button" data-settings-panel="privacy"><span class="tg-settings-nav-icon"><img src="icons/settings-privacy.svg" alt=""></span><span>Конфиденциальность</span></button>
      <button type="button" data-settings-panel="chats"><span class="tg-settings-nav-icon"><img src="icons/comment.svg" alt=""></span><span>Настройки чатов</span></button>
      <button type="button" data-settings-panel="folders"><span class="tg-settings-nav-icon"><img src="icons/settings-folders.svg" alt=""></span><span>Папки с чатами</span></button>
      <button type="button" data-settings-panel="advanced"><span class="tg-settings-nav-icon"><img src="icons/settings-advanced.svg" alt=""></span><span>Расширенные настройки</span></button>
      <button type="button" data-settings-panel="media"><span class="tg-settings-nav-icon"><img src="icons/settings-media.svg" alt=""></span><span>Звук и камера</span></button>
      <button type="button" data-settings-panel="battery"><span class="tg-settings-nav-icon"><img src="icons/settings-advanced.svg" alt=""></span><span>Заряд батареи и анимация</span></button>
      <button type="button" data-settings-panel="language"><span class="tg-settings-nav-icon"><img src="icons/settings-language.svg" alt=""></span><span>Язык</span><em>Русский</em></button>
      <button type="button" data-settings-panel="encryptedTemple"><span class="tg-settings-nav-icon"><img src="icons/settings-temple.svg" alt=""></span><span>Храм поклонения ошибке</span></button>`;
    [
      ["notifications", "\u0423\u0432\u0435\u0434\u043e\u043c\u043b\u0435\u043d\u0438\u044f"],
      ["privacy", "\u041a\u043e\u043d\u0444\u0438\u0434\u0435\u043d\u0446\u0438\u0430\u043b\u044c\u043d\u043e\u0441\u0442\u044c"],
      ["chats", "\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438 \u0447\u0430\u0442\u043e\u0432"],
      ["folders", "\u041f\u0430\u043f\u043a\u0438 \u0441 \u0447\u0430\u0442\u0430\u043c\u0438"],
      ["advanced", "\u0420\u0430\u0441\u0448\u0438\u0440\u0435\u043d\u043d\u044b\u0435"],
      ["media", "\u0417\u0432\u0443\u043a \u0438 \u043a\u0430\u043c\u0435\u0440\u0430"],
      ["battery", "\u0430\u043d\u0438\u043c\u0430\u0446\u0438\u0438"],
      ["language", "\u042f\u0437\u044b\u043a"],
      ["encryptedTemple", "\u0425\u0440\u0430\u043c \u043f\u043e\u043a\u043b\u043e\u043d\u0435\u043d\u0438\u044f \u043e\u0448\u0438\u0431\u043a\u0435"]
    ].forEach(([panel, label]) => {
      const button = nav.querySelector(`[data-settings-panel="${panel}"]`);
      const labelNode = button?.querySelector("span:not(.tg-settings-nav-icon)");
      if (labelNode) labelNode.textContent = label;
      button?.querySelector("em")?.remove();
    });
    const privacyNavButton = nav.querySelector('[data-settings-panel="privacy"]');
    unlockPrivacySettingsTab(nav);
    privacyNavButton?.querySelector("em")?.remove();
    decorateSettingsHomeNavigation(nav);

    const shell = document.createElement("div");
    shell.className = "tg-settings-shell";
    const panels = document.createElement("div");
    panels.className = "tg-settings-panels";

    const notifications = createSettingsPanel("notifications", "Уведомления и звуки", "Быстрые переключатели для поведения уведомлений.");
    const notificationsGroup = createSettingsGroup("Уведомления", "Пока локальные, дальше подключим системные уведомления.");
    appendStaticRow(notificationsGroup, "Личные сообщения", "Вкл", "Показывать уведомления из личных чатов.", true, "notifyPrivate", { onValue: "Вкл", offValue: "Выкл" });
    appendStaticRow(notificationsGroup, "Группы и каналы", "Вкл", "Отдельные уведомления для групповых диалогов.", true, "notifyGroups", { onValue: "Вкл", offValue: "Выкл" });
    appendStaticRow(notificationsGroup, "Звук входящего звонка", "Вкл", "Звонки будут выделяться поверх интерфейса.", true, "notifyCalls", { onValue: "Вкл", offValue: "Выкл" });
    const notificationTools = document.createElement("div");
    notificationTools.id = "notificationSettingsTools";
    notificationsGroup.appendChild(notificationTools);

    const privacy = createSettingsPanel("privacy", "Конфиденциальность", "Управляйте тем, какие элементы профиля видят другие пользователи.");
    const privacyGroup = createSettingsGroup("Видимость профиля", "Нажимайте на строку, чтобы переключать: Все -> Контакты -> Никто. Изменения сохраняются на сервере.");
    privacyGroup.id = "privacySettingsGroup";
    appendPrivacyRow(privacyGroup, "profileVisibility", "Профиль");
    appendPrivacyRow(privacyGroup, "phone", "Номер телефона");
    appendPrivacyRow(privacyGroup, "email", "Почта");
    appendPrivacyRow(privacyGroup, "birthDate", "Дата рождения");
    appendPrivacyRow(privacyGroup, "music", "Музыка профиля");
    appendPrivacyRow(privacyGroup, "personalChannel", "Личный канал");
    appendPrivacyRow(privacyGroup, "wallpaper", "Обои профиля");
    appendPrivacyRow(privacyGroup, "profileLink", "QR и ссылка профиля");
    const accountDevicesGroup = createSettingsGroup("Сессии", "Активные сессии этого аккаунта. Текущая помечена как «это устройство». Кик всех остальных сессий мгновенно выведет другие устройства из аккаунта.");
    accountDevicesGroup.id = "accountDevicesSettingsGroup";

    const chats = createSettingsPanel("chats", "Настройки чатов", "Внешний вид сообщений, фона и списка чатов.");
    if (presets) {
      const presetGroup = createSettingsGroup("Быстрые темы", "Выберите готовый стиль, потом можно докрутить руками.");
      presetGroup.appendChild(presets);
      chats.appendChild(presetGroup);
    }
    const folders = createSettingsPanel("folders", "Папки с чатами", "Организация списка диалогов.");
    const foldersGroup = createSettingsGroup("Папки", "Создавайте свои списки и выбирайте, какие чаты туда входят.");
    appendStaticRow(foldersGroup, "Архив", "Работает", "Чаты можно переносить в архив через ПКМ.", true, "archiveFeature", { onValue: "Работает", offValue: "Скрыто" });
    appendStaticRow(foldersGroup, "Закреплённые", "Работает", "Закреплённые диалоги остаются сверху.", true, "pinFeature", { onValue: "Работает", offValue: "Скрыто" });
    const foldersTools = document.createElement("div");
    foldersTools.id = "chatFoldersSettingsTools";
    foldersTools.className = "chat-folders-settings";
    foldersGroup.appendChild(foldersTools);

    const advanced = createSettingsPanel("advanced", "Продвинутые настройки", "Точные параметры оболочки, цвета и стекла.");
    const colorsGroup = createSettingsGroup("Цвета");
    appendControls(colorsGroup, [
      ["themeAccent", "Акцент", "Кнопки, активные элементы и подсветка."],
      ["themeBg", "Фон приложения", "Главный фон оболочки."],
      ["themePanel", "Панели", "Сайдбар, модалки и крупные поверхности."],
      ["themePanel2", "Тёмные панели", "Глубина и контраст вторичных блоков."],
      ["themeText", "Текст", "Основной цвет текста."],
      ["themeBubbleIn", "Входящие сообщения", "Цвет пузырьков собеседника."],
      ["themeBubbleOut", "Исходящие сообщения", "Цвет ваших сообщений."]
    ]);
    const advancedControls = createSettingsGroup("Оболочка и эффекты");
    appendControls(advancedControls, [
      ["themeRadius", "Скругление", "Общий радиус карточек и полей."],
      ["themeGlass", "Стекло", "Сила blur-эффекта у панелей."],
      ["themeFontScale", "Размер текста", "Масштаб интерфейсной типографики."],
      ["themeVibe", "Вайб эффектов", "Calm, luminous, aurora или radar."],
      ["themeChrome", "Chrome интерфейса", "Glass, solid или rail."],
      ["themeNoise", "Шум", "Лёгкая текстура поверх фона."]
    ]);
    const adminAdsGroup = createSettingsGroup("Реклама", "Стартовая реклама с фото, текстом и ссылкой. Показывается каждому пользователю один раз.");
    adminAdsGroup.id = "adminAdsTools";
    advanced.appendChild(adminAdsGroup);
    const adminGroup = createSettingsGroup("Системные статусы", "Медальки выдаёт только администратор. Подтверждённый аккаунт требует телефон и почту.");
    adminGroup.id = "adminBadgesTools";
    advanced.appendChild(adminGroup);

    const media = createSettingsPanel("media", "Звук и камера", "Поведение голосовых, кружков и звонков.");
    const mediaGroup = createSettingsGroup("Медиа", "Плееры уже кастомные, дальше добавим устройства.");
    appendStaticRow(mediaGroup, "Голосовые сообщения", "One UI", "Одна плавная полоска прослушивания.", true, "voicePlayer", { onValue: "One UI", offValue: "Мини" });
    appendStaticRow(mediaGroup, "Кружки 1x1", "Вкл", "Круглый плеер с play/pause.", true, "videoNotes", { onValue: "Вкл", offValue: "Выкл" });
    appendStaticRow(mediaGroup, "Видео", "Стиль YouTube", "Плеер с полноэкранным режимом.", true, "videoPlayer", { onValue: "Стиль YouTube", offValue: "Мини" });
    createMediaDeviceTools(mediaGroup);

    const battery = createSettingsPanel("battery", "Заряд батареи и анимация", "Баланс плавности и нагрузки.");
    const batteryGroup = createSettingsGroup("Анимации");
    appendControls(batteryGroup, [
      ["themeMotion", "Скорость анимаций", "От почти статично до очень живого интерфейса."],
      ["themeGlow", "Свечение", "Интенсивность подсветок и активных состояний."],
      ["themePatternScale", "Масштаб узора", "Размер фонового паттерна."]
    ]);
    appendStaticRow(batteryGroup, "Экономия батареи", "Авто", "Учитывает системный prefers-reduced-motion.", false, "batterySaver", { onValue: "Вкл", offValue: "Авто", applyThemeOnToggle: true });

    const language = createSettingsPanel("language", "Язык", "Язык интерфейса и региональные форматы.");
    const languageGroup = createSettingsGroup("Язык приложения");
    appendLanguageChoiceRow(languageGroup, "ru", "Русский", "Основной язык интерфейса.");
    appendLanguageChoiceRow(languageGroup, "en", "Английский", "Built-in English translation pack.");
    createTranslationTools(languageGroup);

    const encryptedTemple = createSettingsPanel("encryptedTemple", "[encrypted message unavailable]", "");
    encryptedTemple.classList.add("encrypted-temple-panel");
    encryptedTemple.innerHTML = `
      <div class="encrypted-temple-text">[encrypted message unavailable]</div>
    `;

    appendPanel(panels, notifications, [notificationsGroup]);
    appendPanel(panels, privacy, [privacyGroup, accountDevicesGroup]);
    appendPanel(panels, chats, []);
    appendPanel(panels, folders, [foldersGroup]);
    appendPanel(panels, advanced, [colorsGroup, advancedControls]);
    createSettingsUtilityTools(advanced);
    appendPanel(panels, media, [mediaGroup]);
    appendPanel(panels, battery, [batteryGroup]);
    appendPanel(panels, language, [languageGroup]);
    appendPanel(panels, encryptedTemple, []);

    formGrid?.remove();
    shell.append(nav, panels);
    body.innerHTML = "";
    body.appendChild(shell);
    unlockPrivacySettingsTab(body);
    nav.addEventListener("click", (event) => {
      unlockPrivacySettingsTab(body);
      const button = event.target instanceof Element
        ? event.target.closest("button[data-settings-panel]")
        : null;
      if (!button || !button.closest(".tg-settings-nav")) return;
      openSettingsHomePanel(button.dataset.settingsPanel || "chats");
    });
    if (!document.body.dataset.privacySettingsClickGuard) {
      document.body.dataset.privacySettingsClickGuard = "1";
      document.addEventListener("click", (event) => {
        const button = event.target instanceof Element
          ? event.target.closest('button[data-settings-panel="privacy"]')
          : null;
        if (!button || !button.closest(".tg-settings-nav") || !el.settingsModal?.contains(button)) return;
        event.preventDefault();
        event.stopPropagation();
        unlockPrivacySettingsTab(el.settingsModal);
        openSettingsHomePanel("privacy");
      }, true);
    }
    activateSettingsPanel("chats");
  }

  if (el.settingsModal) {
    buildTelegramSettingsLayout();
    bindSettingsModalClickFallback();
    bindReliableSettingsController();
    unlockPrivacySettingsTab(document);
    renderNotificationSettingsTools();
  }
  registerNotificationWorker();
  window.__SCPGRAM_OPEN_SETTINGS_MODAL__ = function openSettingsModalFromOverride(panelId = "") {
    let failure = null;
    try {
      showSettingsHome(typeof panelId === "string" ? panelId : "");
    } catch (error) {
      failure = error;
      // Best effort: even if a sub-step failed, still surface the settings UI.
      try {
        ensureSettingsHome();
        clearBodyModes();
        state.activeTab = "settings";
        document.body.classList.add("settings-home-mode");
        el.settingsHome?.classList.remove("hidden");
        el.settingsModal?.classList.remove("hidden");
      } catch {}
    }
    highlightSidebarTab("settings");
    if (failure) console.error("[ScpGram] settings open failed:", failure);
    // Mobile safeguard + diagnostics: the settings surface must be visible.
    window.setTimeout(() => {
      try {
        if (document.body.classList.contains("settings-home-mode")) {
          el.settingsHome?.classList.remove("hidden");
          el.settingsModal?.classList.remove("hidden");
        }
        const modal = el.settingsModal;
        const home = el.settingsHome;
        console.warn("[ScpGram] settings diag:", {
          homeInDom: home ? home.isConnected : null,
          homeHidden: home ? home.classList.contains("hidden") : null,
          modalInDom: modal ? modal.isConnected : null,
          modalHidden: modal ? modal.classList.contains("hidden") : null,
          modalParent: modal?.parentElement?.id || modal?.parentElement?.tagName || null,
          navButtons: modal ? modal.querySelectorAll(".tg-settings-nav button").length : null,
          bodyChildren: modal ? modal.querySelector(".modal-body")?.children.length : null
        });
      } catch {}
    }, 250);
  };
  openSettingsModal = window.__SCPGRAM_OPEN_SETTINGS_MODAL__;

  function highlightSidebarTab(tab) {
    const buttons = {
      chats: document.getElementById("sidebarChatsBtn"),
      feed: document.getElementById("sidebarNewsBtn"),
      news: document.getElementById("sidebarNewsBtn"),
      calls: document.getElementById("sidebarCallsBtn"),
      settings: document.getElementById("sidebarSettingsBtn")
    };
    if (!buttons.settings) return;
    Object.values(buttons).forEach((button) => button?.classList.remove("active"));
    buttons[tab]?.classList.add("active");
  }

  const baseSetActiveTabForSidebarSync = setActiveTab;
  setActiveTab = function setActiveTabWithSidebarSync(tab) {
    const result = baseSetActiveTabForSidebarSync.apply(this, arguments);
    highlightSidebarTab(tab === "settings" ? "settings" : (tab === "news" ? "news" : (tab === "calls" ? "calls" : "chats")));
    return result;
  };

  const baseOpenProfileHomeAfterSettings = openProfileHome;
  openProfileHome = function openProfileHomeAfterSettingsCleanup() {
    dismissSettingsSurface();
    highlightSidebarTab("chats");
    return baseOpenProfileHomeAfterSettings.apply(this, arguments);
  };
  [el.profileBtn, el.profileBtnMobile].forEach((button) => {
    if (!button || button.dataset.settingsCleanupBound) return;
    button.dataset.settingsCleanupBound = "1";
    button.addEventListener("click", () => {
      dismissSettingsSurface();
    }, true);
  });
  [el.settingsBtn, el.settingsBtnMobile].forEach((button) => {
    if (!button || button.dataset.settingsPrepareBound) return;
    button.dataset.settingsPrepareBound = "1";
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      window.__SCPGRAM_OPEN_SETTINGS_MODAL__?.("");
    }, true);
  });
  if (!("activeChatFolderId" in state)) state.activeChatFolderId = "all";
  initChatFoldersBar();
  renderFoldersSettingsTools();
  initStickerComposer();
  if (!("editMessageRef" in state)) state.editMessageRef = null;
  if (!("mediaRecorder" in state)) state.mediaRecorder = null;
  if (!("mediaRecordStarting" in state)) state.mediaRecordStarting = false;
  if (!("mediaRecordCancelRequested" in state)) state.mediaRecordCancelRequested = false;
  if (!("mediaRecordStopAfterStart" in state)) state.mediaRecordStopAfterStart = false;
  if (!("mediaRecordCleanup" in state)) state.mediaRecordCleanup = null;
  if (!("recordingKind" in state)) state.recordingKind = "";
  if (!("mediaRecordMode" in state)) state.mediaRecordMode = "voice";
  if (!("mediaRecordHoldTimer" in state)) state.mediaRecordHoldTimer = null;
  if (!("mediaRecordHoldStarted" in state)) state.mediaRecordHoldStarted = false;
  if (!("mediaRecordPointerActive" in state)) state.mediaRecordPointerActive = false;
  if (!("mediaRecordSuppressClickUntil" in state)) state.mediaRecordSuppressClickUntil = 0;
  if (!("activeMediaUploadController" in state)) state.activeMediaUploadController = null;
  if (!("multiSelectedMessageIdsByChatId" in state)) state.multiSelectedMessageIdsByChatId = new Map();
  if (!(state.multiSelectedMessageIdsByChatId instanceof Map)) state.multiSelectedMessageIdsByChatId = new Map();
  if (!("outboxInFlightClientTempIds" in state)) state.outboxInFlightClientTempIds = new Set();
  if (!(state.outboxInFlightClientTempIds instanceof Set)) state.outboxInFlightClientTempIds = new Set();
  if (!("outboxAckTimersByKey" in state)) state.outboxAckTimersByKey = new Map();
  if (!(state.outboxAckTimersByKey instanceof Map)) state.outboxAckTimersByKey = new Map();
  if (!("chatMembersLoadedAtByChatId" in state)) state.chatMembersLoadedAtByChatId = new Map();
  if (!(state.chatMembersLoadedAtByChatId instanceof Map)) state.chatMembersLoadedAtByChatId = new Map();
  if (!("messageSubmitInFlight" in state)) state.messageSubmitInFlight = false;
  if (!("avatarUploadTarget" in state)) state.avatarUploadTarget = null;
  if (!("avatarCropSource" in state)) state.avatarCropSource = null;
  if (!("chatSearch" in state)) {
    state.chatSearch = {
      chatId: 0,
      query: "",
      resultIds: [],
      index: -1,
      open: false,
      expandedChatIds: new Set()
    };
  }
  if (!("open" in state.chatSearch)) state.chatSearch.open = false;
  if (!("showArchivedChats" in state)) state.showArchivedChats = false;

  safeImageUrl = function safeImageUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);/i.test(raw)) return raw;
    try {
      const parsed = new URL(raw, location.origin);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
      return parsed.href;
    } catch {
      return "";
    }
  };

  function safeProfileWallpaperUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(raw)) return raw;
    if (/^data:video\/(mp4|webm|ogg|quicktime|x-m4v);base64,[a-z0-9+/=]+$/i.test(raw)) return raw;
    if (/^data:audio\//i.test(raw)) return "";
    try {
      const parsed = new URL(raw, location.origin);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
      return parsed.href;
    } catch {
      return "";
    }
  }

  function isProfileWallpaperVideoUrl(url) {
    const raw = String(url || "").trim();
    if (/^data:video\//i.test(raw)) return true;
    try {
      const parsed = new URL(raw, location.origin);
      return /\.(mp4|webm|ogv|ogg|mov|m4v)(?:$|[?#])/i.test(parsed.pathname);
    } catch {
      return /\.(mp4|webm|ogv|ogg|mov|m4v)(?:$|[?#])/i.test(raw);
    }
  }

  function renderProfileWallpaperMediaHtml(url, className = "scp-profile-wallpaper-img") {
    const safeUrl = safeProfileWallpaperUrl(url);
    if (!safeUrl) return "";
    const escaped = escapeHtml(safeUrl);
    if (isProfileWallpaperVideoUrl(safeUrl)) {
      return `<video class="${className} is-video" src="${escaped}" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>`;
    }
    return `<img class="${className}" src="${escaped}" alt="" aria-hidden="true" decoding="async">`;
  }

  loadChatMembers = async function loadChatMembersFresh(chatId, options = {}) {
    const normalizedChatId = Number(chatId);
    const chat = findChatById(normalizedChatId);
    // The members endpoint exists only for groups and channels. Saved,
    // service and other special chats can have a membersCount too, but the
    // server rightly rejects them with CHAT_NOT_GROUP.
    if (!chat || (chat.type !== "group" && chat.type !== "channel")) return [];
    const cached = state.chatMembersByChatId.get(normalizedChatId);
    const loadedAt = Number(state.chatMembersLoadedAtByChatId.get(normalizedChatId) || 0);
    const expectedCount = Number(chat?.membersCount || 0);
    const cacheFresh = Date.now() - loadedAt < 45000;
    const cacheComplete = cached?.length && (!expectedCount || cached.length >= expectedCount);
    if (!options?.force && cacheFresh && cacheComplete) return cached;
    const payload = await api(`/api/chats/${normalizedChatId}/members`, options?.signal ? { signal: options.signal } : {});
    const members = rememberChatMembers(normalizedChatId, payload.members || []);
    state.chatMembersLoadedAtByChatId.set(normalizedChatId, Date.now());
    return members;
  };

  function normalizeTheme(nextTheme = {}) {
    const merged = { ...DEFAULT_THEME, ...EXTENDED_THEME_DEFAULTS, ...(nextTheme || {}) };
    merged.density = ["compact", "comfortable", "spacious"].includes(merged.density) ? merged.density : EXTENDED_THEME_DEFAULTS.density;
    merged.bubbles = ["tails", "soft", "block"].includes(merged.bubbles) ? merged.bubbles : EXTENDED_THEME_DEFAULTS.bubbles;
    merged.pattern = ["dots", "grid", "waves", "none"].includes(merged.pattern) ? merged.pattern : EXTENDED_THEME_DEFAULTS.pattern;
    merged.vibe = ["calm", "luminous", "aurora", "radar"].includes(merged.vibe) ? merged.vibe : EXTENDED_THEME_DEFAULTS.vibe;
    merged.composer = ["glass", "solid", "terminal"].includes(merged.composer) ? merged.composer : EXTENDED_THEME_DEFAULTS.composer;
    merged.avatars = ["squircle", "circle", "cut"].includes(merged.avatars) ? merged.avatars : EXTENDED_THEME_DEFAULTS.avatars;
    merged.chrome = ["glass", "solid", "rail"].includes(merged.chrome) ? merged.chrome : EXTENDED_THEME_DEFAULTS.chrome;
    merged.glass = Math.max(0, Math.min(24, Number(merged.glass || EXTENDED_THEME_DEFAULTS.glass)));
    merged.fontScale = Math.max(92, Math.min(112, Number(merged.fontScale || EXTENDED_THEME_DEFAULTS.fontScale)));
    merged.motion = Math.max(0, Math.min(100, Number(merged.motion ?? EXTENDED_THEME_DEFAULTS.motion)));
    merged.glow = Math.max(0, Math.min(48, Number(merged.glow ?? EXTENDED_THEME_DEFAULTS.glow)));
    merged.patternScale = Math.max(22, Math.min(96, Number(merged.patternScale ?? EXTENDED_THEME_DEFAULTS.patternScale)));
    merged.wallpaperOpacity = Math.max(0, Math.min(40, Number(merged.wallpaperOpacity ?? EXTENDED_THEME_DEFAULTS.wallpaperOpacity)));
    merged.messageWidth = Math.max(52, Math.min(82, Number(merged.messageWidth ?? EXTENDED_THEME_DEFAULTS.messageWidth)));
    merged.noise = Math.max(0, Math.min(18, Number(merged.noise ?? EXTENDED_THEME_DEFAULTS.noise)));
    merged.bubbleIn = String(merged.bubbleIn || EXTENDED_THEME_DEFAULTS.bubbleIn);
    merged.bubbleOut = String(merged.bubbleOut || merged.accent || EXTENDED_THEME_DEFAULTS.bubbleOut);
    return merged;
  }

  function parseThemeHex(value) {
    const raw = String(value || "").trim();
    const match = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!match) return null;
    const hex = match[1].length === 3
      ? match[1].split("").map((part) => part + part).join("")
      : match[1];
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16)
    };
  }

  function themeHexFromRgb(color) {
    const clamp = (part) => Math.max(0, Math.min(255, Math.round(part)));
    return `#${[clamp(color.r), clamp(color.g), clamp(color.b)]
      .map((part) => part.toString(16).padStart(2, "0"))
      .join("")}`;
  }

  function mixThemeHex(left, right, rightWeight = 0.5) {
    const a = parseThemeHex(left);
    const b = parseThemeHex(right);
    if (!a || !b) return String(left || right || "");
    const weight = Math.max(0, Math.min(1, Number(rightWeight) || 0));
    return themeHexFromRgb({
      r: a.r * (1 - weight) + b.r * weight,
      g: a.g * (1 - weight) + b.g * weight,
      b: a.b * (1 - weight) + b.b * weight
    });
  }

  function themeLuminance(value) {
    const color = parseThemeHex(value);
    if (!color) return 0.2;
    const channel = (part) => {
      const normalized = part / 255;
      return normalized <= 0.03928
        ? normalized / 12.92
        : Math.pow((normalized + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
  }

  function readableThemeTextOn(color, dark = "#111111", light = "#ffffff") {
    return themeLuminance(color) > 0.54 ? dark : light;
  }

  function setDerivedThemeVariables(theme) {
    const root = document.documentElement.style;
    const bg = theme.bg || DEFAULT_THEME.bg;
    const panel = theme.panel || DEFAULT_THEME.panel;
    const panel2 = theme.panel2 || DEFAULT_THEME.panel2;
    const text = theme.text || DEFAULT_THEME.text;
    const accent = theme.accent || DEFAULT_THEME.accent;
    const isLightTheme = themeLuminance(bg) > 0.58;
    const avatarBg = mixThemeHex(panel, text, isLightTheme ? 0.14 : 0.76);
    const border = mixThemeHex(panel, text, isLightTheme ? 0.20 : 0.16);

    root.setProperty("--accent-text", readableThemeTextOn(accent));
    root.setProperty("--accent-hover", mixThemeHex(accent, readableThemeTextOn(accent), 0.14));
    root.setProperty("--border", border);
    root.setProperty("--muted", mixThemeHex(panel, text, isLightTheme ? 0.56 : 0.50));
    root.setProperty("--hint", mixThemeHex(panel, text, isLightTheme ? 0.48 : 0.42));
    root.setProperty("--input-bg", mixThemeHex(panel2, panel, isLightTheme ? 0.72 : 0.42));
    root.setProperty("--input-bg-focus", mixThemeHex(panel2, accent, isLightTheme ? 0.10 : 0.16));
    root.setProperty("--avatar-bg", avatarBg);
    root.setProperty("--avatar-text", readableThemeTextOn(avatarBg));
    root.setProperty("--surface-raised", mixThemeHex(panel, bg, isLightTheme ? 0.08 : 0.14));
    root.setProperty("--surface-sunken", mixThemeHex(panel2, bg, isLightTheme ? 0.08 : 0.20));
    root.setProperty("--theme-icon-filter", isLightTheme ? "invert(1)" : "none");
    if (document.body) document.body.dataset.themeTone = isLightTheme ? "light" : "dark";
  }

  function getProfileTheme(profile, isOwnProfile = false) {
    let raw = profile?.themeJson || profile?.theme_json || null;
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch {
        raw = null;
      }
    }
    if (!raw || typeof raw !== "object") raw = isOwnProfile ? state.theme : DEFAULT_THEME;
    return normalizeTheme(raw);
  }

  function applyScopedProfileTheme(root, profile, isOwnProfile = false) {
    if (!root) return;
    const theme = getProfileTheme(profile, isOwnProfile);
    const style = root.style;
    const bg = theme.bg || DEFAULT_THEME.bg;
    const panel = theme.panel || DEFAULT_THEME.panel;
    const panel2 = theme.panel2 || DEFAULT_THEME.panel2;
    const text = theme.text || DEFAULT_THEME.text;
    const accent = theme.accent || DEFAULT_THEME.accent;
    const chatBg = theme.chatBg || bg;
    const isLightTheme = themeLuminance(bg) > 0.58;
    const avatarBg = mixThemeHex(panel, text, isLightTheme ? 0.14 : 0.76);
    const border = mixThemeHex(panel, text, isLightTheme ? 0.20 : 0.16);
    const muted = mixThemeHex(panel, text, isLightTheme ? 0.56 : 0.50);
    const hint = mixThemeHex(panel, text, isLightTheme ? 0.48 : 0.42);

    style.setProperty("--accent", accent);
    style.setProperty("--bg", bg);
    style.setProperty("--panel", panel);
    style.setProperty("--panel2", panel2);
    style.setProperty("--text", text);
    style.setProperty("--chat-bg", chatBg);
    style.setProperty("--bubble-in", theme.bubbleIn || panel2);
    style.setProperty("--bubble-out", theme.bubbleOut || accent);
    style.setProperty("--accent-text", readableThemeTextOn(accent));
    style.setProperty("--accent-hover", mixThemeHex(accent, readableThemeTextOn(accent), 0.14));
    style.setProperty("--border", border);
    style.setProperty("--muted", muted);
    style.setProperty("--hint", hint);
    style.setProperty("--input-bg", mixThemeHex(panel2, panel, isLightTheme ? 0.72 : 0.42));
    style.setProperty("--avatar-bg", avatarBg);
    style.setProperty("--avatar-text", readableThemeTextOn(avatarBg));
    style.setProperty("--surface-raised", mixThemeHex(panel, bg, isLightTheme ? 0.08 : 0.14));
    style.setProperty("--surface-sunken", mixThemeHex(panel2, bg, isLightTheme ? 0.08 : 0.20));
    style.setProperty("--scp-mobile-bg", bg);
    style.setProperty("--scp-mobile-panel", panel);
    style.setProperty("--scp-mobile-line", border);
    style.setProperty("--scp-mobile-cream", text);
    style.setProperty("--scp-mobile-muted", muted);
    style.setProperty("--scp-mobile-accent", accent);
    style.setProperty("--scp-mobile-on-accent", readableThemeTextOn(accent));
  }

  applyTheme = function applyTheme(nextTheme = {}) {
    const normalized = normalizeTheme(nextTheme);
    baseApplyTheme(normalized);
    state.theme = normalizeTheme(state.theme);
    const root = document.documentElement.style;
    setDerivedThemeVariables(state.theme);
    root.setProperty("--bubble-in", state.theme.bubbleIn);
    root.setProperty("--bubble-out", state.theme.bubbleOut);
    root.setProperty("--glass-blur", `${Number(state.theme.glass)}px`);
    root.setProperty("--font-scale", `${Number(state.theme.fontScale) / 100}`);
    root.setProperty("--motion-scale", `${Number(state.theme.motion) / 100}`);
    root.setProperty("--motion-fast", `${(0.18 + (Number(state.theme.motion) / 100) * 0.16).toFixed(3)}s`);
    root.setProperty("--motion-shell", `${(0.16 + (Number(state.theme.motion) / 100) * 0.24).toFixed(3)}s`);
    root.setProperty("--motion-message", `${(0.10 + (Number(state.theme.motion) / 100) * 0.22).toFixed(3)}s`);
    root.setProperty("--glow-strength", `${Number(state.theme.glow)}px`);
    root.setProperty("--pattern-scale", `${Number(state.theme.patternScale)}px`);
    root.setProperty("--wallpaper-opacity", `${Number(state.theme.wallpaperOpacity) / 100}`);
    const wallpaperAlpha = Math.max(0.2, Math.min(1, 1 - (Number(state.theme.wallpaperOpacity) / 100) * 1.55));
    root.setProperty("--chat-wallpaper-dim", `rgba(0, 0, 0, ${wallpaperAlpha.toFixed(2)})`);
    root.setProperty("--message-max-width", `${Number(state.theme.messageWidth)}%`);
    root.setProperty("--noise-opacity", `${Number(state.theme.noise) / 100}`);
    document.body.dataset.density = state.theme.density;
    document.body.dataset.bubbles = state.theme.bubbles;
    document.body.dataset.pattern = state.theme.pattern;
    document.body.dataset.vibe = state.theme.vibe;
    document.body.dataset.composer = state.theme.composer;
    document.body.dataset.avatars = state.theme.avatars;
    document.body.dataset.chrome = state.theme.chrome;
  };

  syncThemeControls = function syncThemeControls() {
    baseSyncThemeControls();
    const theme = normalizeTheme(state.theme);
    if (themeExtEl.density) themeExtEl.density.value = theme.density;
    if (themeExtEl.bubbles) themeExtEl.bubbles.value = theme.bubbles;
    if (themeExtEl.pattern) themeExtEl.pattern.value = theme.pattern;
    if (themeExtEl.glass) themeExtEl.glass.value = String(theme.glass);
    if (themeExtEl.fontScale) themeExtEl.fontScale.value = String(theme.fontScale);
    if (themeExtEl.bubbleIn) themeExtEl.bubbleIn.value = theme.bubbleIn;
    if (themeExtEl.bubbleOut) themeExtEl.bubbleOut.value = theme.bubbleOut;
    if (themeExtEl.vibe) themeExtEl.vibe.value = theme.vibe;
    if (themeExtEl.motion) themeExtEl.motion.value = String(theme.motion);
    if (themeExtEl.glow) themeExtEl.glow.value = String(theme.glow);
    if (themeExtEl.patternScale) themeExtEl.patternScale.value = String(theme.patternScale);
    if (themeExtEl.wallpaperOpacity) themeExtEl.wallpaperOpacity.value = String(theme.wallpaperOpacity);
    if (themeExtEl.messageWidth) themeExtEl.messageWidth.value = String(theme.messageWidth);
    if (themeExtEl.composer) themeExtEl.composer.value = theme.composer;
    if (themeExtEl.avatars) themeExtEl.avatars.value = theme.avatars;
    if (themeExtEl.chrome) themeExtEl.chrome.value = theme.chrome;
    if (themeExtEl.noise) themeExtEl.noise.value = String(theme.noise);
  };

  themeFromControls = function themeFromControls() {
    const baseTheme = baseThemeFromControls();
    return normalizeTheme({
      ...baseTheme,
      density: themeExtEl.density?.value || EXTENDED_THEME_DEFAULTS.density,
      bubbles: themeExtEl.bubbles?.value || EXTENDED_THEME_DEFAULTS.bubbles,
      pattern: themeExtEl.pattern?.value || EXTENDED_THEME_DEFAULTS.pattern,
      glass: Number(themeExtEl.glass?.value || EXTENDED_THEME_DEFAULTS.glass),
      fontScale: Number(themeExtEl.fontScale?.value || EXTENDED_THEME_DEFAULTS.fontScale),
      bubbleIn: themeExtEl.bubbleIn?.value || state.theme?.bubbleIn || EXTENDED_THEME_DEFAULTS.bubbleIn,
      bubbleOut: themeExtEl.bubbleOut?.value || state.theme?.bubbleOut || baseTheme.accent || EXTENDED_THEME_DEFAULTS.bubbleOut,
      vibe: themeExtEl.vibe?.value || EXTENDED_THEME_DEFAULTS.vibe,
      motion: Number(themeExtEl.motion?.value || EXTENDED_THEME_DEFAULTS.motion),
      glow: Number(themeExtEl.glow?.value || EXTENDED_THEME_DEFAULTS.glow),
      patternScale: Number(themeExtEl.patternScale?.value || EXTENDED_THEME_DEFAULTS.patternScale),
      wallpaperOpacity: Number(themeExtEl.wallpaperOpacity?.value || EXTENDED_THEME_DEFAULTS.wallpaperOpacity),
      messageWidth: Number(themeExtEl.messageWidth?.value || EXTENDED_THEME_DEFAULTS.messageWidth),
      composer: themeExtEl.composer?.value || EXTENDED_THEME_DEFAULTS.composer,
      avatars: themeExtEl.avatars?.value || EXTENDED_THEME_DEFAULTS.avatars,
      chrome: themeExtEl.chrome?.value || EXTENDED_THEME_DEFAULTS.chrome,
      noise: Number(themeExtEl.noise?.value || EXTENDED_THEME_DEFAULTS.noise)
    });
  };

  async function gzipBytes(bytes) {
    if (!window.CompressionStream || !window.DecompressionStream) return null;
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch {
      return null;
    }
  }

  async function gunzipBytes(bytes) {
    if (!window.DecompressionStream) return null;
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch {
      return null;
    }
  }

  async function encodePackedPayload(payloadObject = {}) {
    const raw = encoder.encode(JSON.stringify(payloadObject || { text: "" }));
    const compressed = await gzipBytes(raw);
    if (!compressed || compressed.length + 96 >= raw.length) return raw;
    return encoder.encode(JSON.stringify({
      __scpgramPacked: "gzip-json-v1",
      originalSize: raw.length,
      data: bytesToBase64(compressed)
    }));
  }

  async function decodePackedPayload(bytes) {
    const rawText = decoder.decode(bytes);
    const parsed = JSON.parse(rawText);
    if (parsed?.__scpgramPacked !== "gzip-json-v1") return parsed;
    const compressed = base64ToBytes(parsed.data || "");
    const unpacked = await gunzipBytes(compressed);
    if (!unpacked) throw new Error("PAYLOAD_DECOMPRESSION_FAILED");
    return JSON.parse(decoder.decode(unpacked));
  }

  function buildPlainMessagePayload(payloadObject = {}) {
    const source = payloadObject && typeof payloadObject === "object" ? payloadObject : {};
    const plain = { ...source };
    const plainText = String(plain.text || "");
    delete plain.text;
    return { plainText, ...plain };
  }

  // Messages are sent as-is (no end-to-end encryption). Kept async so all
  // call sites continue to work unchanged.
  async function encryptPayloadForChat(payloadObject, _chat) {
    return buildPlainMessagePayload(payloadObject);
  }

  async function encryptPayloadForGroupChat(payloadObject, _members) {
    return buildPlainMessagePayload(payloadObject);
  }

  encryptTextForChat = async function encryptTextForChat(text, chat) {
    const source = String(text || "");
    return encryptPayloadForChat({
      text: source,
      customEmojiEntities: getCustomEmojiEntitiesForText(source)
    }, chat);
  };

  encryptTextForGroupChat = async function encryptTextForGroupChat(text, members) {
    const source = String(text || "");
    return encryptPayloadForGroupChat({
      text: source,
      customEmojiEntities: getCustomEmojiEntitiesForText(source)
    }, members);
  };

  decryptMessage = async function decryptMessage(message) {
    if (!String(message?.wrappedKey || "").trim()) {
      const error = new Error("MESSAGE_KEY_MISSING");
      error.code = "MESSAGE_KEY_MISSING";
      throw error;
    }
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
    let payload = await unlockIncomingMediaPayload(await decodePackedPayload(new Uint8Array(plaintext)), message);
    payload = await expandStickerTokenPayload(payload, message);
    if (payload?.media?.dataUrl) {
      cacheMediaPayload(payload.media, {
        category: payload.mediaType || payload.media.type || "",
        id: message.id || message.clientTempId || "",
        chatId: message.chatId || state.activeChatId || 0
      });
    }

    return {
      ...message,
      ...payload,
      text: String(payload.text || "")
    };
  };

  function getDraftBucket() {
    try {
      const parsed = JSON.parse(localStorage.getItem(DRAFTS_STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveDraftBucket(bucket) {
    localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(bucket || {}));
  }

  function getDraftUserKey() {
    const userId = Number(state.me?.id || (typeof decodeTokenUserId === "function" ? decodeTokenUserId() : 0));
    return userId ? String(userId) : "";
  }

  function getDraftText(chatId) {
    const userKey = getDraftUserKey();
    if (!userKey || !chatId) return "";
    const bucket = getDraftBucket();
    return String(bucket[userKey]?.[String(Number(chatId))] || "");
  }

  function setDraftText(chatId, text) {
    const userKey = getDraftUserKey();
    if (!userKey || !chatId) return;
    const bucket = getDraftBucket();
    const chatKey = String(Number(chatId));
    if (!bucket[userKey] || typeof bucket[userKey] !== "object") bucket[userKey] = {};
    const normalized = String(text || "").trim();
    if (normalized) bucket[userKey][chatKey] = normalized;
    else delete bucket[userKey][chatKey];
    if (bucket[userKey] && !Object.keys(bucket[userKey]).length) delete bucket[userKey];
    saveDraftBucket(bucket);
  }

  function clearDraftText(chatId) {
    setDraftText(chatId, "");
  }

  function clearSentTextDraft(chatId, text, force = false) {
    const sentText = String(text || "").trim();
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId) return;
    if (force || (sentText && String(getDraftText(normalizedChatId)).trim() === sentText)) clearDraftText(normalizedChatId);
    if (Number(state.activeChatId || 0) === normalizedChatId && el.textInput && (force || (sentText && String(el.textInput.value || "").trim() === sentText))) {
      el.textInput.value = "";
      clearDraftText(normalizedChatId);
      updateRichComposerPreview();
    }
    updateChatListPreviewOnly(normalizedChatId);
    if (state.activeTab === "chats") window.setTimeout(() => renderChatList(), 0);
    if (typeof scheduleDeviceCacheWrite === "function") scheduleDeviceCacheWrite();
  }

  function syncComposerDraft(chatId) {
    if (!el.textInput || state.editMessageRef) return;
    const chat = findChatById(chatId);
    if (chat && !canWriteToChatLocal(chat)) {
      el.textInput.value = "";
      clearDraftText(chatId);
      updateRichComposerPreview();
      return;
    }
    el.textInput.value = getDraftText(chatId);
    updateRichComposerPreview();
  }

  function persistActiveDraft() {
    const chatId = Number(state.activeChatId || 0);
    if (!chatId || state.editMessageRef) return;
    const chat = findChatById(chatId);
    if (chat && !canWriteToChatLocal(chat)) {
      clearDraftText(chatId);
      return;
    }
    setDraftText(chatId, String(el.textInput?.value || ""));
  }

  function getChatPrefsBucket() {
    if (!state.me?.id) return {};
    try {
      const parsed = JSON.parse(localStorage.getItem(CHAT_PREFS_STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveChatPrefsBucket(bucket) {
    localStorage.setItem(CHAT_PREFS_STORAGE_KEY, JSON.stringify(bucket || {}));
  }

  function getChatPrefs(chatId) {
    if (!state.me?.id || !chatId) return {};
    const bucket = getChatPrefsBucket();
    return bucket[String(state.me.id)]?.[String(Number(chatId))] || {};
  }

  function setChatPrefs(chatId, patch) {
    if (!state.me?.id || !chatId) return;
    const bucket = getChatPrefsBucket();
    const userKey = String(state.me.id);
    const chatKey = String(Number(chatId));
    if (!bucket[userKey] || typeof bucket[userKey] !== "object") bucket[userKey] = {};
    bucket[userKey][chatKey] = {
      ...(bucket[userKey][chatKey] || {}),
      ...(patch || {})
    };
    saveChatPrefsBucket(bucket);
  }

  function readJsonStorage(key, fallback) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "null");
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeJsonStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value || null));
      return true;
    } catch (error) {
      console.warn("[ScpGram] localStorage write skipped", key, error);
      return false;
    }
  }

  function getChatFolders() {
    const folders = readJsonStorage(CHAT_FOLDERS_STORAGE_KEY, []);
    return Array.isArray(folders) ? folders.filter((folder) => folder?.id && folder?.name) : [];
  }

  function saveChatFolders(folders) {
    writeJsonStorage(CHAT_FOLDERS_STORAGE_KEY, folders || []);
  }

  function createChatFolder(name) {
    const title = String(name || "").trim().slice(0, 28);
    if (!title) return null;
    const folders = getChatFolders();
    const folder = {
      id: `folder_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      name: title,
      chatIds: []
    };
    folders.push(folder);
    saveChatFolders(folders);
    return folder;
  }

  function updateChatFolderMembership(folderId, chatId, enabled) {
    const folders = getChatFolders();
    const folder = folders.find((item) => item.id === folderId);
    if (!folder) return;
    const normalizedChatId = Number(chatId || 0);
    const current = new Set((folder.chatIds || []).map((id) => Number(id || 0)).filter(Boolean));
    if (enabled) current.add(normalizedChatId);
    else current.delete(normalizedChatId);
    folder.chatIds = Array.from(current);
    saveChatFolders(folders);
  }

  function stickerTokenPart(value = "", fallback = "item") {
    return String(value || "")
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 80) || fallback;
  }

  function getStickerMessageToken(sticker = {}) {
    const stickerId = stickerTokenPart(sticker.id || sticker.stickerId || sticker.label, "sticker");
    const packId = stickerTokenPart(sticker.packId || sticker.stickerPackId || "built_in", "pack");
    return `:sticker_${stickerId}__${packId}:`;
  }

  function parseStickerMessageToken(value = "") {
    const source = String(value || "").trim();
    const pair = source.match(/^:(?:sticker|stiker)_([^:\s]+?)__([^:\s]+):$/i);
    if (pair) {
      return {
        token: source,
        stickerPart: stickerTokenPart(pair[1], "sticker"),
        packPart: stickerTokenPart(pair[2], "pack")
      };
    }
    const legacy = source.match(/^:(?:sticker|stiker)_([^:\s]+):$/i);
    if (!legacy) return null;
    const compactPart = stickerTokenPart(legacy[1], "sticker");
    const separatorIndex = compactPart.lastIndexOf("_");
    if (separatorIndex > 0 && separatorIndex < compactPart.length - 1) {
      return {
        token: source,
        compactPart,
        stickerPart: compactPart.slice(0, separatorIndex),
        packPart: compactPart.slice(separatorIndex + 1)
      };
    }
    return { token: source, compactPart };
  }

  function findStickerInPackByTokenPart(pack = {}, stickerPart = "") {
    const target = stickerTokenPart(stickerPart, "");
    if (!target) return null;
    return (pack.stickers || []).find((sticker) => (
      String(sticker.id || "") === target ||
      stickerTokenPart(sticker.id || sticker.label, "") === target
    )) || null;
  }

  function findStickerTokenCandidate(ref = {}, packs = getStickerPacks()) {
    if (!ref) return null;
    if (ref.packPart && ref.stickerPart) {
      const pack = (packs || []).find((item) => (
        String(item.id || "") === ref.packPart ||
        stickerTokenPart(item.id || item.name, "") === ref.packPart
      )) || null;
      const sticker = pack ? findStickerInPackByTokenPart(pack, ref.stickerPart) : null;
      return { pack, sticker };
    }
    const compact = stickerTokenPart(ref.compactPart, "");
    if (!compact) return { pack: null, sticker: null };
    for (const pack of packs || []) {
      const packPart = stickerTokenPart(pack.id || pack.name, "");
      if (!packPart || !compact.endsWith(`_${packPart}`)) continue;
      const stickerPart = compact.slice(0, Math.max(0, compact.length - packPart.length - 1));
      const sticker = findStickerInPackByTokenPart(pack, stickerPart);
      if (sticker) return { pack, sticker };
    }
    return { pack: null, sticker: null };
  }

  async function resolveStickerMessageToken(ref = {}) {
    if (!ref) return null;
    let resolved = findStickerTokenCandidate(ref);
    let pack = resolved?.pack || null;
    if ((!pack || !resolved?.sticker) && ref.packPart && ref.packPart !== "built_in") {
      const loadedPack = await ensureStickerPackLoaded(ref.packPart).catch(() => null);
      if (loadedPack) {
        resolved = findStickerTokenCandidate(ref, [loadedPack]);
        pack = loadedPack;
      }
    }
    const sticker = resolved?.sticker || null;
    if (!pack && ref.packPart) {
      pack = { id: ref.packPart, name: ref.packPart, stickers: [], stickerCount: 1, stickersLoaded: false };
    }
    return { pack, sticker };
  }

  function stickerTokenToMedia(ref = {}, resolved = {}) {
    const pack = resolved?.pack || {};
    const sticker = resolved?.sticker || {};
    const dataUrl = String(sticker.dataUrl || "").trim() || stickerEmojiToDataUrl(sticker.emoji || "🙂", sticker.label || "Sticker");
    const mimeMatch = dataUrl.match(/^data:([^;,]+)/i);
    const previewItems = getStickerPackPreviewItems(pack, STICKER_PACK_PREVIEW_LIMIT)
      .map((item) => ({
        id: item.id,
        label: item.label,
        emoji: item.emoji,
        mimeType: item.mimeType
      }));
    return {
      type: "sticker",
      mimeType: sticker.mimeType || mimeMatch?.[1] || (dataUrl.startsWith("data:image/svg") ? "image/svg+xml" : "image/png"),
      dataUrl,
      name: sticker.label || "Sticker",
      size: String(ref.token || "").length,
      stickerId: sticker.id || ref.stickerPart || "sticker",
      stickerLabel: sticker.label || "Sticker",
      stickerPackId: pack.id || ref.packPart || "built_in",
      stickerPackName: pack.name || "Sticker pack",
      stickerPackItems: previewItems,
      stickerPackCount: Math.max(Number(pack.stickerCount || 0), pack.stickers?.length || previewItems.length || 1),
      emoji: sticker.emoji || ""
    };
  }

  async function expandStickerTokenPayload(payloadObject = {}, message = {}) {
    const ref = parseStickerMessageToken(payloadObject.text);
    if (!ref) return payloadObject;
    const resolved = await resolveStickerMessageToken(ref);
    return {
      ...payloadObject,
      text: "",
      stickerToken: ref.token,
      mediaType: "sticker",
      media: stickerTokenToMedia(ref, resolved)
    };
  }

  function normalizeStickerItem(sticker = {}) {
    const dataUrl = String(sticker.dataUrl || "").trim();
    const emoji = String(sticker.emoji || "").trim().slice(0, 16);
    if (!dataUrl && !emoji) return null;
    const mimeMatch = dataUrl.match(/^data:([^;,]+)/i);
    return {
      id: String(sticker.id || `sticker_${Date.now()}_${Math.random().toString(16).slice(2)}`).trim(),
      label: String(sticker.label || sticker.name || "Sticker").trim().slice(0, 80) || "Sticker",
      emoji,
      dataUrl,
      mimeType: String(sticker.mimeType || mimeMatch?.[1] || "").trim(),
      createdAt: Number(sticker.createdAt || Date.now())
    };
  }

  function normalizeStickerPack(pack = {}) {
    const stickers = (Array.isArray(pack.stickers) ? pack.stickers : [])
      .map((sticker) => normalizeStickerItem(sticker))
      .filter(Boolean)
      .slice(0, 500);
    const stickerCount = Math.max(stickers.length, Number(pack.stickerCount || pack.count || 0));
    const remoteMeta = Boolean(pack.serverStored || pack.remote || pack.stickersLoaded === false || stickerCount);
    if (!stickers.length && !remoteMeta) return null;
    return {
      id: String(pack.id || `pack_${Date.now()}_${Math.random().toString(16).slice(2)}`).trim(),
      name: String(pack.name || "Sticker pack").trim().slice(0, 80) || "Sticker pack",
      stickers,
      stickerCount,
      stickersLoaded: pack.stickersLoaded !== false
        && (stickers.length > 0 || !remoteMeta)
        && (!stickerCount || stickers.length >= stickerCount),
      serverStored: Boolean(pack.serverStored || pack.remote),
      ownerId: Number(pack.ownerId || 0),
      updatedAt: Number(pack.updatedAt || Date.now())
    };
  }

  function getStickerPackById(packId = "") {
    const id = String(packId || "").trim();
    if (!id) return null;
    return getStickerPacks().find((pack) => String(pack.id) === id) || null;
  }

  function getStickerPackForSend(sticker = {}) {
    const pack = getStickerPackById(sticker.packId);
    if (pack) return pack;
    return normalizeStickerPack({
      id: sticker.packId || "shared",
      name: sticker.packName || "Sticker pack",
      stickers: [sticker]
    });
  }

  function isStickerPackAlreadyAdded(sourcePack = {}) {
    const normalized = normalizeStickerPack(sourcePack);
    if (!normalized || normalized.id === "built_in") return false;
    return getStickerPacks().some((pack) => {
      if (!pack || pack.id === "built_in") return false;
      return String(pack.id || "") === String(normalized.id || "")
        || (normalized.name && String(pack.name || "") === String(normalized.name || ""));
    });
  }

  function getSharedStickerPackFromPayload(payload = {}) {
    if (payload.pack) return normalizeStickerPack(payload.pack);
    return normalizeStickerPack({
      id: payload.packId || "shared",
      name: payload.packName || payload.sticker?.label || "Sticker pack",
      stickerCount: Number(payload.stickerPackCount || payload.packCount || (payload.sticker ? 1 : 0)),
      stickersLoaded: payload.stickersLoaded !== false && Boolean(payload.sticker),
      serverStored: payload.serverStored !== false,
      stickers: payload.sticker ? [payload.sticker] : []
    });
  }

  function getSharedStickerPackFromMessage(message = {}) {
    const media = message.media || {};
    const packItems = Array.isArray(media.stickerPackItems) && media.stickerPackItems.length ? media.stickerPackItems : [];
    const stickerCount = Math.max(Number(media.stickerPackCount || 0), packItems.length || 1);
    return normalizeStickerPack({
      id: media.stickerPackId || "shared",
      name: media.stickerPackName || media.name || "Sticker pack",
      stickerCount,
      stickersLoaded: packItems.length >= stickerCount,
      serverStored: true,
      stickers: packItems.length
        ? packItems
        : [{
          id: media.stickerId || media.name || `sticker_${Date.now()}`,
          label: media.stickerLabel || media.name || "sticker",
          dataUrl: media.dataUrl || "",
          mimeType: media.mimeType || "",
          emoji: media.emoji || ""
        }]
    });
  }

  function getStickerPackScopeKey() {
    const userId = Number(state.me?.id || decodeTokenUserId() || 0);
    let origin = "local";
    try {
      origin = typeof getDeviceCacheOrigin === "function" ? getDeviceCacheOrigin() : location.origin;
    } catch {
      origin = location.origin || "local";
    }
    return `${origin}:${userId || "guest"}`;
  }

  function makeStickerPackLocalFallback(packs = []) {
    const normalized = (packs || [])
      .map((pack) => normalizeStickerPack(pack))
      .filter((pack) => pack && pack.id !== "built_in");
    const fallback = [];
    let budget = 750000;
    normalized.forEach((pack) => {
      const next = {
        id: pack.id,
        name: pack.name,
        stickerCount: pack.stickerCount || pack.stickers.length,
        stickersLoaded: pack.stickersLoaded,
        serverStored: pack.serverStored,
        updatedAt: pack.updatedAt,
        stickers: []
      };
      pack.stickers.forEach((sticker) => {
        const candidate = {
          id: sticker.id,
          label: sticker.label,
          emoji: sticker.emoji,
          dataUrl: sticker.dataUrl,
          mimeType: sticker.mimeType
        };
        const size = JSON.stringify(candidate).length;
        if (sticker.dataUrl && size > 120000) {
          next.stickers.push({
            id: sticker.id,
            label: sticker.label,
            emoji: sticker.emoji,
            dataUrl: "",
            mimeType: sticker.mimeType
          });
          return;
        }
        if (budget - size < 0) return;
        budget -= size;
        next.stickers.push(candidate);
      });
      if (next.stickers.length || next.stickerCount) fallback.push(next);
    });
    return fallback;
  }

  async function saveIndexedStickerPacks(packs = []) {
    const scopeKey = getStickerPackScopeKey();
    const normalized = (packs || [])
      .map((pack) => normalizeStickerPack(pack))
      .filter((pack) => pack && pack.id !== "built_in");
    await indexedStoreOperation(INDEXED_DB_STICKER_PACKS, "readwrite", (store) => store.put({
      key: scopeKey,
      scopeKey,
      packs: normalized,
      updatedAt: Date.now()
    }));
    return normalized;
  }

  async function listIndexedStickerPacks() {
    const scopeKey = getStickerPackScopeKey();
    const record = await indexedStoreOperation(INDEXED_DB_STICKER_PACKS, "readonly", (store) => indexedRequest(store.get(scopeKey)));
    return (Array.isArray(record?.packs) ? record.packs : [])
      .map((pack) => normalizeStickerPack(pack))
      .filter(Boolean)
      .sort((a, b) => String(a.name).localeCompare(String(b.name), "ru"));
  }

  function notifyStickerPacksUpdated() {
    window.dispatchEvent(new CustomEvent("scpgram:stickers-updated"));
  }

  function isStickerPackComplete(pack = {}) {
    const normalized = normalizeStickerPack(pack);
    if (!normalized) return false;
    const count = Number(normalized.stickerCount || 0);
    const loaded = Array.isArray(normalized.stickers) ? normalized.stickers.length : 0;
    return normalized.stickersLoaded !== false && loaded > 0 && (!count || loaded >= count);
  }

  function getStickerPackPreviewItems(pack = {}, limit = STICKER_PACK_PREVIEW_LIMIT) {
    return [...(pack.stickers || [])]
      .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
      .slice(0, Math.max(1, Number(limit || STICKER_PACK_PREVIEW_LIMIT)));
  }

  function mergeStickerPackCache(incomingPacks = [], options = {}) {
    const scopeKey = getStickerPackScopeKey();
    const current = (Array.isArray(state.stickerPackCache) && state.stickerPackCacheScopeKey === scopeKey
      ? state.stickerPackCache
      : readJsonStorage(STICKER_PACKS_STORAGE_KEY, []))
      .map((pack) => normalizeStickerPack(pack))
      .filter((pack) => pack && pack.id !== "built_in");
    const byId = new Map(current.map((pack) => [String(pack.id), pack]));
    (incomingPacks || [])
      .map((pack) => normalizeStickerPack(pack))
      .filter((pack) => pack && pack.id !== "built_in")
      .forEach((pack) => {
        const previous = byId.get(String(pack.id));
        const shouldReplaceStickers = options.replaceStickers || !previous?.stickers?.length || pack.stickers.length;
        byId.set(String(pack.id), normalizeStickerPack({
          ...(previous || {}),
          ...pack,
          stickers: shouldReplaceStickers ? pack.stickers : previous.stickers,
          stickerCount: Math.max(Number(previous?.stickerCount || 0), Number(pack.stickerCount || 0), pack.stickers.length, previous?.stickers?.length || 0),
          stickersLoaded: pack.stickersLoaded !== false && (shouldReplaceStickers ? Boolean(pack.stickers.length) : previous?.stickersLoaded !== false),
          serverStored: Boolean(previous?.serverStored || pack.serverStored)
        }));
      });
    const merged = Array.from(byId.values()).filter(Boolean)
      .sort((a, b) => String(a.name).localeCompare(String(b.name), "ru"));
    state.stickerPackCache = merged;
    state.stickerPackCacheScopeKey = scopeKey;
    saveIndexedStickerPacks(merged).catch(() => {});
    return merged;
  }

  function serverStickerPackToLocal(pack = {}, loaded = false) {
    return normalizeStickerPack({
      ...pack,
      serverStored: true,
      stickersLoaded: loaded || pack.stickersLoaded === true,
      stickers: loaded ? (pack.stickers || []) : (pack.stickers || [])
    });
  }

  function hydrateStickerPacksFromServer(force = false) {
    if (!state.token || !force && state.serverStickerPackIndexLoaded) return;
    if (state.serverStickerPackIndexLoading) return;
    state.serverStickerPackIndexLoading = true;
    api("/api/sticker-packs")
      .then((payload) => {
        const packs = (Array.isArray(payload?.packs) ? payload.packs : [])
          .map((pack) => serverStickerPackToLocal(pack, false))
          .filter(Boolean);
        if (packs.length) {
          mergeStickerPackCache(packs, { replaceStickers: false });
          notifyStickerPacksUpdated();
        }
        state.serverStickerPackIndexLoaded = true;
      })
      .catch(() => {})
      .finally(() => {
        state.serverStickerPackIndexLoading = false;
      });
  }

  function getStickerPackLoadPromises() {
    if (!(state.stickerPackLoadPromises instanceof Map)) state.stickerPackLoadPromises = new Map();
    return state.stickerPackLoadPromises;
  }

  async function ensureStickerPackLoaded(packId = "") {
    const id = String(packId || "").trim();
    if (!id || id === "built_in" || !state.token) return getStickerPackById(id);
    const existing = getStickerPackById(id);
    const expected = Number(existing?.stickerCount || 0);
    if (existing?.stickersLoaded && existing.stickers?.length && (!expected || existing.stickers.length >= expected)) return existing;
    const promises = getStickerPackLoadPromises();
    if (promises.has(id)) return promises.get(id);
    const promise = api(`/api/sticker-packs/${encodeURIComponent(id)}`)
      .then((payload) => {
        const loaded = serverStickerPackToLocal(payload?.pack, true);
        if (!loaded) return existing || null;
        mergeStickerPackCache([loaded], { replaceStickers: true });
        notifyStickerPacksUpdated();
        return loaded;
      })
      .catch(() => existing || null)
      .finally(() => {
        promises.delete(id);
      });
    promises.set(id, promise);
    return promise;
  }

  function prefetchIncompleteStickerPacks(packs = []) {
    (packs || []).forEach((pack) => {
      const expected = Number(pack?.stickerCount || 0);
      if (!pack?.id || pack.id === "built_in") return;
      if (pack.stickersLoaded && pack.stickers?.length && (!expected || pack.stickers.length >= expected)) return;
      ensureStickerPackLoaded(pack.id).catch(() => {});
    });
  }

  function syncStickerPackToServer(pack = {}, options = {}) {
    if (!state.token || !pack || pack.id === "built_in") return Promise.resolve(null);
    const normalized = normalizeStickerPack(pack);
    if (!normalized?.stickers?.length) return Promise.resolve(null);
    if (!isStickerPackComplete(normalized)) return Promise.resolve(null);
    const endpoint = options.import ? "/api/sticker-packs/import" : "/api/sticker-packs";
    return api(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pack: normalized })
    }).then((payload) => {
      const meta = serverStickerPackToLocal({
        ...(payload?.pack || {}),
        stickers: normalized.stickers,
        stickersLoaded: true,
        stickerCount: normalized.stickerCount || normalized.stickers.length
      }, true);
      if (meta) mergeStickerPackCache([meta], { replaceStickers: true });
      return meta;
    }).catch(() => null);
  }

  function syncStickerPacksToServer(packs = []) {
    if (!state.token) return;
    (packs || [])
      .filter((pack) => pack?.id !== "built_in" && pack?.stickers?.length && isStickerPackComplete(pack))
      .forEach((pack) => {
        syncStickerPackToServer(pack).catch(() => {});
      });
  }

  function hydrateStickerPacksFromIndexedDb() {
    const scopeKey = getStickerPackScopeKey();
    if (state.stickerPackHydrationStarted && state.stickerPackHydrationScopeKey === scopeKey) return;
    state.stickerPackHydrationStarted = true;
    state.stickerPackHydrationScopeKey = scopeKey;
    listIndexedStickerPacks()
      .then(async (indexedPacks) => {
        const localPacks = (readJsonStorage(STICKER_PACKS_STORAGE_KEY, []) || [])
          .map((pack) => normalizeStickerPack(pack))
          .filter((pack) => pack && pack.id !== "built_in");
        if (indexedPacks.length) {
          state.stickerPackCache = indexedPacks;
          state.stickerPackCacheScopeKey = scopeKey;
          notifyStickerPacksUpdated();
          hydrateStickerPacksFromServer();
          return;
        }
        if (localPacks.length) {
          state.stickerPackCache = localPacks;
          state.stickerPackCacheScopeKey = scopeKey;
          await saveIndexedStickerPacks(localPacks).catch(() => {});
          notifyStickerPacksUpdated();
        }
        hydrateStickerPacksFromServer();
      })
      .catch(() => {});
  }

  function addStickerPackToLibrary(sourcePack = {}, options = {}) {
    const normalized = normalizeStickerPack(sourcePack);
    if (!normalized) return { added: 0, total: 0, name: "Sticker pack" };
    const safeSourceId = String(normalized.id || normalized.name || "shared")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 56) || "shared";
    const targetId = normalized.id === "built_in"
      ? "shared_built_in"
      : (normalized.serverStored || sourcePack.serverStored || options.keepId ? normalized.id : `shared_${safeSourceId}`);
    const packs = getStickerPacks()
      .filter((pack) => pack?.id !== "built_in")
      .map((pack) => normalizeStickerPack(pack))
      .filter(Boolean);
    let pack = packs.find((item) => item.id === targetId || item.id === normalized.id || item.name === normalized.name);
    if (!pack) {
      pack = { id: targetId, name: normalized.name, stickers: [] };
      packs.push(pack);
    }
    pack.stickerCount = Math.max(Number(pack.stickerCount || 0), Number(normalized.stickerCount || 0), normalized.stickers.length);
    pack.serverStored = Boolean(pack.serverStored || normalized.serverStored || sourcePack.serverStored);
    pack.stickersLoaded = pack.stickersLoaded !== false || normalized.stickersLoaded;
    const seen = new Set(pack.stickers.map((item) => (
      item.dataUrl ? `data:${item.dataUrl.slice(0, 160)}` : `emoji:${item.emoji || item.id}`
    )));
    let added = 0;
    normalized.stickers.forEach((sticker) => {
      const key = sticker.dataUrl ? `data:${sticker.dataUrl.slice(0, 160)}` : `emoji:${sticker.emoji || sticker.id}`;
      if (seen.has(key)) return;
      seen.add(key);
      pack.stickers.push({ ...sticker });
      added += 1;
    });
    const fullyLoaded = normalized.stickersLoaded !== false && normalized.stickers.length >= Number(normalized.stickerCount || normalized.stickers.length || 0);
    if (normalized.stickers.length) pack.stickersLoaded = fullyLoaded;
    else if (normalized.stickerCount) pack.stickersLoaded = false;
    saveStickerPacks(packs);
    return {
      id: pack.id,
      added: added || (!normalized.stickers.length && normalized.stickerCount && !pack.stickers.length ? normalized.stickerCount : 0),
      total: normalized.stickerCount || normalized.stickers.length,
      name: normalized.name,
      loaded: fullyLoaded
    };
  }

  function deleteStickerPackFromLibrary(packId = "") {
    const id = String(packId || "").trim();
    if (!id || id === "built_in") return false;
    const packs = getStickerPacks()
      .filter((pack) => pack?.id !== "built_in" && String(pack.id || "") !== id)
      .map((pack) => normalizeStickerPack(pack))
      .filter(Boolean);
    saveStickerPacks(packs);
    if (state.token) {
      api(`/api/sticker-packs/${encodeURIComponent(id)}`, { method: "DELETE" })
        .catch(() => {});
    }
    return true;
  }

  function getStickerPacks() {
    const scopeKey = getStickerPackScopeKey();
    if (state.stickerPackCacheScopeKey && state.stickerPackCacheScopeKey !== scopeKey) {
      state.stickerPackCache = null;
    }
    const builtIn = {
      id: "built_in",
      name: "ScpGram",
      stickers: [
        { id: "hello", label: "Привет", emoji: "👋" },
        { id: "fire", label: "Огонь", emoji: "🔥" },
        { id: "ok", label: "Ок", emoji: "👌" },
        { id: "love", label: "Любовь", emoji: "❤️" },
        { id: "skull", label: "Жёстко", emoji: "💀" },
        { id: "cat", label: "Кот", emoji: "🐈" }
      ]
    };
    hydrateStickerPacksFromIndexedDb();
    const cachedPacks = Array.isArray(state.stickerPackCache) && state.stickerPackCacheScopeKey === scopeKey ? state.stickerPackCache : null;
    const packs = cachedPacks || readJsonStorage(STICKER_PACKS_STORAGE_KEY, []);
    const customPacks = Array.isArray(packs) ? packs.filter((pack) => pack?.id !== "built_in") : [];
    return [builtIn, ...customPacks]
      .map((pack) => ({
        id: String(pack.id || `pack_${Date.now()}`),
        stickerCount: Math.max(
          Number(pack.stickerCount || pack.count || 0),
          Array.isArray(pack.stickers) ? pack.stickers.length : 0
        ),
        stickersLoaded: pack.stickersLoaded !== false
          && (!Number(pack.stickerCount || pack.count || 0)
            || (Array.isArray(pack.stickers) ? pack.stickers.length : 0) >= Number(pack.stickerCount || pack.count || 0)),
        serverStored: Boolean(pack.serverStored || pack.remote),
        ownerId: Number(pack.ownerId || 0),
        updatedAt: Number(pack.updatedAt || Date.now()),
        name: String(pack.name || "Пак").trim().slice(0, 80) || "Пак",
        stickers: Array.isArray(pack.stickers) ? pack.stickers.map((sticker) => ({
          id: String(sticker.id || `sticker_${Date.now()}`),
          label: String(sticker.label || sticker.name || "Стикер").trim().slice(0, 80) || "Стикер",
          emoji: String(sticker.emoji || "").trim().slice(0, 16),
          dataUrl: String(sticker.dataUrl || "").trim(),
          mimeType: String(sticker.mimeType || "").trim(),
          createdAt: Number(sticker.createdAt || Date.now())
        })).filter((sticker) => sticker.emoji || sticker.dataUrl) : []
      }))
      .filter((pack) => pack.stickers.length || pack.stickerCount);
  }

  function saveStickerPacks(packs) {
    const normalized = (packs || [])
      .map((pack) => normalizeStickerPack(pack))
      .filter((pack) => pack && pack.id !== "built_in");
    state.stickerPackCache = normalized;
    state.stickerPackCacheScopeKey = getStickerPackScopeKey();
    cacheStickerPackMedia(normalized);
    syncStickerPacksToServer(normalized);
    saveIndexedStickerPacks(normalized)
      .then(() => {
        try {
          localStorage.removeItem(STICKER_PACKS_STORAGE_KEY);
        } catch {}
        writeJsonStorage(STICKER_PACKS_STORAGE_KEY, makeStickerPackLocalFallback(normalized));
        notifyStickerPacksUpdated();
      })
      .catch(() => {
        const ok = writeJsonStorage(STICKER_PACKS_STORAGE_KEY, makeStickerPackLocalFallback(normalized));
        if (!ok) {
          try {
            localStorage.removeItem(STICKER_PACKS_STORAGE_KEY);
          } catch {}
        }
        notifyStickerPacksUpdated();
      });
  }

  function getCustomEmoji() {
    const items = readJsonStorage(CUSTOM_EMOJI_STORAGE_KEY, []);
    if (!Array.isArray(items)) return [];
    return items
      .map((item) => {
        if (typeof item === "string") return String(item || "").trim();
        if (item?.type === "image" && item.dataUrl) {
          return {
            id: String(item.id || `emoji_${Date.now()}`),
            type: "image",
            label: String(item.label || "Эмодзи").trim().slice(0, 40) || "Эмодзи",
            dataUrl: String(item.dataUrl || "")
          };
        }
        return "";
      })
      .filter((item) => typeof item === "string" ? Boolean(item) : Boolean(item?.dataUrl))
      .slice(0, 200);
  }

  function getAvailableEmoji() {
    return Array.from(new Set(["😀", "😂", "😍", "😎", "😭", "😡", "👍", "❤️", "🔥", "💀", "🎉", "🙏", "🤝", "👀", "✅", "⭐", "🚀", "🍀", "🐈", " SCP", ...getCustomEmoji().filter((item) => typeof item === "string")]));
  }

  function getEmojiPaletteItems() {
    const labels = {
      "😀": "улыбка радость",
      "😂": "смех смешно",
      "😍": "любовь сердечки",
      "😎": "круто очки",
      "😭": "плач грусть",
      "😡": "злость",
      "👍": "лайк хорошо",
      "❤️": "сердце любовь",
      "🔥": "огонь",
      "💀": "жестко череп",
      "🎉": "праздник",
      "🙏": "спасибо просьба",
      "🤝": "договор",
      "👀": "глаза смотрю",
      "✅": "готово галочка",
      "⭐": "звезда",
      "🚀": "ракета",
      "🍀": "удача",
      "🐈": "кот",
      " SCP": "scp статус"
    };
    return [
      ...getAvailableEmoji().map((emoji) => ({ type: "text", value: emoji, label: labels[emoji] || emoji })),
      ...getCustomEmoji().filter((item) => item?.type === "image")
    ];
  }

  function getCustomEmojiToken(emojiItem = {}) {
    const id = String(emojiItem?.id || emojiItem?.label || `emoji_${Date.now()}`)
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 48) || "custom";
    return `:emoji_${id}:`;
  }

  function normalizeCustomEmojiEntity(entity = {}) {
    const dataUrl = String(entity.dataUrl || "").trim();
    if (!dataUrl) return null;
    return {
      id: String(entity.id || `emoji_${Date.now()}`).trim(),
      type: "image",
      token: String(entity.token || getCustomEmojiToken(entity)).trim(),
      label: String(entity.label || "emoji").trim().slice(0, 40) || "emoji",
      dataUrl,
      mimeType: String(entity.mimeType || "").trim()
    };
  }

  function getCustomEmojiEntityByToken(token = "") {
    const normalizedToken = String(token || "").trim();
    if (!normalizedToken) return null;
    return getCustomEmoji()
      .filter((item) => item?.type === "image")
      .map((item) => normalizeCustomEmojiEntity({ ...item, token: getCustomEmojiToken(item) }))
      .find((item) => item?.token === normalizedToken) || null;
  }

  function getCustomEmojiEntitiesForText(text = "", extraEntities = []) {
    const source = String(text || "");
    const byToken = new Map();
    (extraEntities || []).forEach((entity) => {
      const normalized = normalizeCustomEmojiEntity(entity);
      if (normalized?.token && source.includes(normalized.token)) byToken.set(normalized.token, normalized);
    });
    getCustomEmoji()
      .filter((item) => item?.type === "image")
      .forEach((item) => {
        const token = getCustomEmojiToken(item);
        if (!source.includes(token) || byToken.has(token)) return;
        const normalized = normalizeCustomEmojiEntity({ ...item, token });
        if (normalized) byToken.set(token, normalized);
      });
    return Array.from(byToken.values()).slice(0, 80);
  }

  function insertComposerText(value = "") {
    const input = el.textInput;
    const text = String(value || "");
    if (!input || !text) return;
    const start = Number(input.selectionStart ?? input.value.length);
    const end = Number(input.selectionEnd ?? input.value.length);
    const before = input.value.slice(0, start);
    const after = input.value.slice(end);
    const prefix = before && !/\s$/.test(before) ? " " : "";
    const suffix = after && !/^\s/.test(after) ? " " : "";
    const insert = `${prefix}${text}${suffix}`;
    input.value = `${before}${insert}${after}`;
    const caret = before.length + insert.length;
    input.focus();
    input.setSelectionRange?.(caret, caret);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    updateRichComposerPreview();
  }

  function ensureRichComposerPreview() {
    const wrapper = el.messageInput?.querySelector?.(".input-wrapper") || null;
    if (!wrapper || !el.textInput) return null;
    let preview = wrapper.querySelector(".rich-composer-preview");
    if (preview) return preview;
    preview = document.createElement("div");
    preview.className = "rich-composer-preview hidden";
    wrapper.insertBefore(preview, el.textInput);
    return preview;
  }

  function updateRichComposerPreview() {
    const preview = ensureRichComposerPreview();
    if (!preview || !el.textInput) return;
    const text = String(el.textInput.value || "");
    const entities = getCustomEmojiEntitiesForText(text);
    preview.innerHTML = "";
    const show = Boolean(text && entities.length);
    preview.classList.toggle("hidden", !show);
    el.textInput.classList.toggle("has-rich-emoji-preview", show);
    if (!show) return;
    const rich = createPrivateRichText(text, entities, { mine: false });
    rich.classList.add("composer-rich-text");
    preview.appendChild(rich);
  }

  function getEmojiStatusCustomDraft() {
    const input = el.profileEmojiStatus;
    const dataUrl = String(input?.dataset?.customDataUrl || "").trim();
    if (!dataUrl) return null;
    return {
      id: String(input?.dataset?.customId || `emoji_${Date.now()}`).trim(),
      label: String(input?.dataset?.customLabel || input?.value || "Эмодзи").trim().slice(0, 40) || "Эмодзи",
      dataUrl
    };
  }

  function setEmojiStatusInput(value = "", custom = null) {
    if (!el.profileEmojiStatus) return;
    el.profileEmojiStatus.value = String(value || "").trim();
    if (custom?.dataUrl) {
      el.profileEmojiStatus.dataset.customDataUrl = String(custom.dataUrl || "");
      el.profileEmojiStatus.dataset.customId = String(custom.id || `emoji_${Date.now()}`);
      el.profileEmojiStatus.dataset.customLabel = String(custom.label || value || "Эмодзи");
    } else {
      delete el.profileEmojiStatus.dataset.customDataUrl;
      delete el.profileEmojiStatus.dataset.customId;
      delete el.profileEmojiStatus.dataset.customLabel;
    }
  }

  function createEmojiStatusNode(user = {}) {
    const custom = user?.emojiStatusCustom;
    if (custom?.dataUrl) {
      const emoji = document.createElement("span");
      emoji.className = "emoji-status emoji-status-custom";
      emoji.title = custom.label || user.emojiStatus || "Статус";
      const image = document.createElement("img");
      image.src = custom.dataUrl;
      image.alt = "";
      image.decoding = "async";
      emoji.appendChild(image);
      return emoji;
    }
    if (!user?.emojiStatus) return null;
    const emoji = document.createElement("span");
    emoji.className = "emoji-status";
    emoji.textContent = user.emojiStatus;
    emoji.title = "Статус";
    return emoji;
  }

  function getSingleEmojiFromText(value) {
    const text = String(value || "").trim();
    if (!text || /\s/u.test(text)) return "";
    const parts = typeof Intl !== "undefined" && Intl.Segmenter
      ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (part) => part.segment)
      : Array.from(text);
    if (parts.length !== 1) return "";
    const emoji = parts[0];
    const inEmojiList = getAvailableEmoji().includes(emoji) && !/[a-z0-9]/i.test(emoji);
    const looksLikeEmoji = /\p{Extended_Pictographic}/u.test(emoji) || /[\u2600-\u27bf]/u.test(emoji);
    return inEmojiList || looksLikeEmoji ? emoji : "";
  }

  function saveCustomEmoji(items) {
    const seen = new Set();
    const normalized = [];
    (items || []).forEach((item) => {
      let next = null;
      if (typeof item === "string") {
        const value = String(item || "").trim().slice(0, 16);
        if (value) next = value;
      } else if (item?.type === "image" && item.dataUrl) {
        next = {
          id: String(item.id || `emoji_${Date.now()}`),
          type: "image",
          label: String(item.label || "Эмодзи").trim().slice(0, 40) || "Эмодзи",
          dataUrl: String(item.dataUrl || "")
        };
      }
      if (!next) return;
      const key = typeof next === "string" ? `text:${next}` : `image:${next.dataUrl.slice(0, 120)}`;
      if (seen.has(key)) return;
      seen.add(key);
      normalized.push(next);
    });
    cacheCustomEmojiMedia(normalized.filter((item) => item?.type === "image"));
    writeJsonStorage(CUSTOM_EMOJI_STORAGE_KEY, normalized.slice(0, 200));
  }

  function ensureSharedPackModal() {
    if (el.sharedPackModal) return el.sharedPackModal;
    const modal = document.createElement("div");
    modal.id = "sharedPackModal";
    modal.className = "modal hidden shared-pack-modal";
    modal.innerHTML = `
      <div class="shared-pack-card">
        <button class="shared-pack-close" type="button" data-shared-pack-close>×</button>
        <div class="shared-pack-preview" data-shared-pack-preview></div>
        <div class="shared-pack-grid hidden" data-shared-pack-grid></div>
        <div class="shared-pack-body">
          <strong data-shared-pack-title>Пак</strong>
          <span data-shared-pack-subtitle>Можно добавить себе</span>
        </div>
        <button class="shared-pack-add" type="button" data-shared-pack-add>добавить себе</button>
      </div>
    `;
    modal.addEventListener("click", (event) => {
      if (event.target === modal || (event.target instanceof Element && event.target.closest("[data-shared-pack-close]"))) {
        closeModal(modal);
      }
    });
    modal.querySelector("[data-shared-pack-add]")?.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      const payload = modal._scpSharedPackPayload || null;
      if (!payload) return;
      if (payload.type === "emoji") {
        const entity = normalizeCustomEmojiEntity(payload.emoji);
        if (!entity) return;
        saveCustomEmoji([...getCustomEmoji(), {
          id: entity.id || `emoji_${Date.now()}`,
          type: "image",
          label: entity.label || "emoji",
          dataUrl: entity.dataUrl
        }]);
        setStatus(el.appStatusBar, "Эмодзи добавлен себе.", "success");
      } else {
        let packPayload = getSharedStickerPackFromPayload(payload);
        const expectedCount = Math.max(Number(packPayload?.stickerCount || 0), packPayload?.stickers?.length || 0);
        const hasFullPack = Boolean(packPayload?.stickers?.length)
          && packPayload.stickersLoaded !== false
          && (!expectedCount || packPayload.stickers.length >= expectedCount);
        if (!hasFullPack && packPayload?.id) {
          setStatus(el.appStatusBar, `Загружаю весь пак «${packPayload.name}»...`, "success");
          const loadedPack = await ensureStickerPackLoaded(packPayload.id);
          const loadedCount = Math.max(Number(loadedPack?.stickerCount || 0), loadedPack?.stickers?.length || 0);
          const loadedAll = Boolean(loadedPack?.stickers?.length)
            && loadedPack.stickersLoaded !== false
            && (!loadedCount || loadedPack.stickers.length >= loadedCount);
          if (loadedAll) {
            packPayload = loadedPack;
          } else {
            setStatus(el.appStatusBar, "Не удалось загрузить весь пак. Попробуйте открыть его ещё раз.", "error");
            return;
          }
        }
        const packResult = addStickerPackToLibrary(packPayload, { keepId: true });
        if (packResult.total) {
          syncStickerPackToServer(packPayload, { import: true }).catch(() => {});
          setStatus(
            el.appStatusBar,
            packResult.added
              ? `Пак «${packResult.name}» добавлен: ${packResult.added}/${packResult.total}.`
              : `Пак «${packResult.name}» уже есть у тебя.`,
            "success"
          );
          closeModal(modal);
          return;
        }
        const sticker = payload.sticker || {};
        const dataUrl = String(sticker.dataUrl || "").trim();
        if (!dataUrl && !sticker.emoji) return;
        const sourcePackId = String(payload.packId || "shared").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 48) || "shared";
        const packId = `shared_${sourcePackId}`;
        const packs = getStickerPacks().filter((pack) => pack.id !== "built_in");
        let pack = packs.find((item) => item.id === packId);
        if (!pack) {
          pack = { id: packId, name: payload.packName || "Shared pack", stickers: [] };
          packs.push(pack);
        }
        const exists = pack.stickers.some((item) => (
          (dataUrl && item.dataUrl === dataUrl) || (sticker.id && item.id === sticker.id)
        ));
        if (!exists) {
          pack.stickers.push({
            id: sticker.id || `sticker_${Date.now()}`,
            label: sticker.label || sticker.name || "sticker",
            emoji: sticker.emoji || "",
            dataUrl,
            mimeType: sticker.mimeType || ""
          });
          saveStickerPacks(packs);
        }
        setStatus(el.appStatusBar, exists ? "Стикер уже есть в паке." : "Стикер добавлен себе.", "success");
      }
      closeModal(modal);
    });
    document.body.appendChild(modal);
    el.sharedPackModal = modal;
    return modal;
  }

  function renderSharedPackPreview(container, payload = {}) {
    if (!container) return;
    container.innerHTML = "";
    const pack = payload.type === "emoji" ? null : getSharedStickerPackFromPayload(payload);
    const source = payload.type === "emoji" ? payload.emoji : (pack?.stickers?.[0] || payload.sticker);
    const dataUrl = String(source?.dataUrl || "").trim();
    const mime = String(source?.mimeType || dataUrl || "").toLowerCase();
    if (dataUrl && (mime.startsWith("video/") || dataUrl.startsWith("data:video/"))) {
      const video = document.createElement("video");
      video.src = dataUrl;
      video.autoplay = true;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.preload = "metadata";
      container.appendChild(video);
      video.play?.().catch(() => {});
      return;
    }
    if (dataUrl) {
      const image = document.createElement("img");
      image.src = dataUrl;
      image.alt = source?.label || source?.name || "pack item";
      image.decoding = "async";
      container.appendChild(image);
      return;
    }
    const fallback = document.createElement("span");
    fallback.textContent = source?.emoji || "🙂";
    container.appendChild(fallback);
  }

  function renderSharedPackGrid(container, payload = {}) {
    if (!container) return;
    container.innerHTML = "";
    const pack = payload.type === "emoji" ? null : getSharedStickerPackFromPayload(payload);
    const stickers = payload.local
      ? [...(pack?.stickers || [])].sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
      : getStickerPackPreviewItems(pack || {}, STICKER_PACK_PREVIEW_LIMIT);
    const packCount = Number(pack?.stickerCount || pack?.stickers?.length || 0);
    container.classList.toggle("hidden", !stickers.length && !packCount);
    if (!stickers.length && packCount) {
      const loading = document.createElement("div");
      loading.className = "shared-pack-grid-item shared-pack-grid-loading";
      loading.textContent = "Загрузка...";
      container.appendChild(loading);
      return;
    }
    stickers.forEach((sticker) => {
      const item = document.createElement("div");
      item.className = "shared-pack-grid-item";
      item.title = sticker.label || "sticker";
      const dataUrl = String(sticker.dataUrl || "").trim();
      const mime = String(sticker.mimeType || dataUrl || "").toLowerCase();
      if (dataUrl && (mime.startsWith("video/") || dataUrl.startsWith("data:video/"))) {
        const video = document.createElement("video");
        video.src = dataUrl;
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        video.preload = "metadata";
        item.appendChild(video);
        video.play?.().catch(() => {});
      } else if (dataUrl) {
        const image = document.createElement("img");
        image.src = dataUrl;
        image.alt = sticker.label || "sticker";
        image.decoding = "async";
        item.appendChild(image);
      } else {
        const fallback = document.createElement("span");
        fallback.textContent = sticker.emoji || "🙂";
        item.appendChild(fallback);
      }
      container.appendChild(item);
    });
  }

  function openSharedPackModal(payload = {}) {
    const modal = ensureSharedPackModal();
    modal._scpSharedPackPayload = payload;
    renderSharedPackPreview(modal.querySelector("[data-shared-pack-preview]"), payload);
    renderSharedPackGrid(modal.querySelector("[data-shared-pack-grid]"), payload);
    const title = modal.querySelector("[data-shared-pack-title]");
    const subtitle = modal.querySelector("[data-shared-pack-subtitle]");
    const addBtn = modal.querySelector("[data-shared-pack-add]");
    if (payload.type === "emoji") {
      if (title) title.textContent = payload.emoji?.label || "Custom emoji";
      addBtn?.classList.remove("hidden");
      if (subtitle) subtitle.textContent = "Эмодзи можно добавить себе";
    } else {
      if (title) title.textContent = payload.packName || payload.sticker?.label || "Sticker pack";
      if (subtitle) subtitle.textContent = "Стикер можно добавить себе";
    }
    if (payload.type !== "emoji") {
      const pack = getSharedStickerPackFromPayload(payload);
      const packCount = Math.max(Number(pack?.stickerCount || 0), pack?.stickers?.length || 0);
      const alreadyAdded = Boolean(payload.local) || isStickerPackAlreadyAdded(pack);
      if (title) title.textContent = pack?.name || payload.packName || payload.sticker?.label || "Sticker pack";
      if (subtitle) subtitle.textContent = `${pack?.stickers?.length || 0} стикеров в паке`;
      if (subtitle) subtitle.textContent = `${packCount || 0} стикеров в паке${pack?.stickersLoaded === false ? " · загружаю файлы" : ""}`;
      addBtn?.classList.toggle("hidden", alreadyAdded);
      if (pack?.id && pack.id !== "built_in" && (pack.stickersLoaded === false || (packCount && (pack.stickers?.length || 0) < packCount))) {
        ensureStickerPackLoaded(pack.id).then((loadedPack) => {
          if (!loadedPack || modal.classList.contains("hidden")) return;
          const current = modal._scpSharedPackPayload || {};
          const currentPack = getSharedStickerPackFromPayload(current);
          if (String(currentPack?.id || "") !== String(pack.id)) return;
          modal._scpSharedPackPayload = { ...current, pack: loadedPack, packId: loadedPack.id, packName: loadedPack.name };
          renderSharedPackPreview(modal.querySelector("[data-shared-pack-preview]"), modal._scpSharedPackPayload);
          renderSharedPackGrid(modal.querySelector("[data-shared-pack-grid]"), modal._scpSharedPackPayload);
          addBtn?.classList.toggle("hidden", Boolean(current.local) || isStickerPackAlreadyAdded(loadedPack));
          if (subtitle) subtitle.textContent = `${loadedPack.stickerCount || loadedPack.stickers?.length || 0} стикеров в паке`;
        }).catch(() => {
          if (subtitle) subtitle.textContent = `${packCount || 0} стикеров в паке · не удалось загрузить`;
        });
      }
    }
    showModal(modal);
  }

  function getNotificationPrefs() {
    const prefs = readJsonStorage(NOTIFICATION_PREF_STORAGE_KEY, {});
    return {
      enabled: Boolean(prefs?.enabled),
      private: prefs?.private !== false,
      groups: prefs?.groups !== false,
      channels: prefs?.channels !== false
    };
  }

  function saveNotificationPrefs(next) {
    writeJsonStorage(NOTIFICATION_PREF_STORAGE_KEY, { ...getNotificationPrefs(), ...(next || {}) });
  }

  function isAndroidNativePushAvailable() {
    return getClientPlatform?.() === "android"
      && typeof registerNativePushToken === "function"
      && Boolean(window.ScpGramAndroid?.registerFcmToken);
  }

  function waitForNativePushRegistration(delayMs = 900) {
    return new Promise((resolve) => window.setTimeout(resolve, delayMs));
  }

  async function enableAndroidNativePush(options = {}) {
    if (!state.token || !isAndroidNativePushAvailable()) return false;
    const started = registerNativePushToken();
    if (!started) return false;
    await waitForNativePushRegistration(options.delayMs || 900);
    const status = await refreshPushStatus().catch(() => null);
    const tokenReady = Boolean(status?.fcmTokenCount);
    const serverReady = tokenReady && status?.firebaseConfigured !== false;
    saveNotificationPrefs({ enabled: serverReady });
    if (!options.silent) {
      if (serverReady) {
        setStatus(el.appStatusBar, "Android push-уведомления включены через FCM.", "success");
      } else if (tokenReady) {
        setStatus(el.appStatusBar, "FCM-токен сохранён, но на сервере не подключён Firebase Admin JSON.", "error");
      } else {
        setStatus(el.appStatusBar, "Android FCM-токен пока не зарегистрирован. Проверьте google-services.json и интернет на устройстве.", "error");
      }
    }
    renderNotificationSettingsTools();
    return serverReady;
  }

  async function registerNotificationWorker() {
    if (!("serviceWorker" in navigator)) return null;
    try {
      const registration = await navigator.serviceWorker.register("sw.js");
      return await navigator.serviceWorker.ready.catch(() => registration);
    } catch {
      return null;
    }
  }

  function urlBase64ToUint8Array(value) {
    const padding = "=".repeat((4 - String(value || "").length % 4) % 4);
    const base64 = `${value}${padding}`.replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64);
    return Uint8Array.from(raw, (char) => char.charCodeAt(0));
  }

  async function refreshPushStatus() {
    if (!state.token) return null;
    try {
      const status = await api("/api/push/status");
      state.pushStatus = status;
      renderNotificationSettingsTools();
      return status;
    } catch {
      return null;
    }
  }

  function getPushStatusText(permission, prefs) {
    const status = state.pushStatus || {};
    const nativeAndroid = isAndroidNativePushAvailable();
    if (status.fcmTokenCount && status.firebaseConfigured === false) return "Android FCM-токен сохранён, но сервер не настроен для Firebase Admin.";
    if (status.fcmTokenCount) return `Android FCM готов: ${status.fcmTokenCount}.`;
    if (nativeAndroid) return "Нажмите «Включить», чтобы сохранить Android FCM-токен на сервере.";
    if (!("Notification" in window)) return "Уведомления не поддерживаются этим браузером.";
    if (permission === "denied") return "Запрещены браузером. Разрешите уведомления в настройках сайта.";
    if (permission !== "granted") return "Нужно разрешение браузера.";
    if (!prefs.enabled) return "Разрешение есть, но push ещё не включён в ScpGram.";
    if (!status.subscriptionCount) return "Разрешение есть, но серверная подписка не создана.";
    return `Готово: подписок на сервере ${status.subscriptionCount}.`;
  }

  async function subscribeToServerPush(registration, options = {}) {
    if (!registration?.pushManager || !state.token) return false;
    const keyPayload = await api("/api/push/vapid-public-key");
    const publicKey = String(keyPayload.publicKey || "");
    const applicationServerKey = urlBase64ToUint8Array(publicKey);
    let existing = await registration.pushManager.getSubscription();
    const storedKey = localStorage.getItem(PUSH_VAPID_STORAGE_KEY) || "";
    if (existing && (options.force || (storedKey && storedKey !== publicKey))) {
      await existing.unsubscribe().catch(() => {});
      existing = null;
    }
    const subscription = existing || await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey
    });
    const payload = await api("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: subscription.toJSON() })
    });
    localStorage.setItem(PUSH_VAPID_STORAGE_KEY, publicKey);
    state.pushStatus = payload.status || null;
    return true;
  }

  async function showSimpleBrowserNotification(title = "ScpGram", options = {}) {
    if (!("Notification" in window) || Notification.permission !== "granted") return false;
    const payload = {
      body: "Уведомления ScpGram включены.",
      tag: "scpgram-local",
      data: { url: "/" },
      ...options
    };
    try {
      new Notification(title, payload);
      return true;
    } catch {
      const registration = await navigator.serviceWorker?.ready?.catch?.(() => null);
      if (registration?.showNotification) {
        await registration.showNotification(title, payload);
        return true;
      }
    }
    return false;
  }

  async function enableNotifications(options = {}) {
    if (!("Notification" in window)) {
      setStatus(el.appStatusBar, "Браузер не поддерживает уведомления.", "error");
      return false;
    }
    const registration = await registerNotificationWorker();
    const permission = Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
    const enabled = permission === "granted";
    let pushReady = false;
    if (enabled) {
      pushReady = await subscribeToServerPush(registration).catch((error) => {
        setStatus(el.appStatusBar, describeError(error), "error");
        return false;
      });
    }
    saveNotificationPrefs({ enabled: enabled && pushReady });
    if (enabled && options.showSample !== false) {
      await showSimpleBrowserNotification("ScpGram", {
        body: pushReady ? "Уведомления включены. Push-подписка создана." : "Разрешение получено, но push-подписка пока не создана.",
        tag: "scpgram-notifications-enabled"
      });
    }
    setStatus(el.appStatusBar, enabled && pushReady ? "Push-уведомления включены." : "Уведомления не разрешены или подписка не создана.", enabled && pushReady ? "success" : "error");
    renderNotificationSettingsTools();
    return enabled && pushReady;
  }

  enableNotifications = async function enableNotifications(options = {}) {
    if (isAndroidNativePushAvailable()) {
      const nativeReady = await enableAndroidNativePush(options);
      if (nativeReady || !("Notification" in window)) return nativeReady;
    }
    if (!("Notification" in window)) {
      setStatus(el.appStatusBar, "Браузер не поддерживает уведомления.", "error");
      return false;
    }
    const permission = Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
    const enabled = permission === "granted";
    let pushReady = false;
    if (enabled) {
      const registration = await registerNotificationWorker();
      pushReady = await subscribeToServerPush(registration, { force: true }).catch((error) => {
        setStatus(el.appStatusBar, describeError(error), "error");
        return false;
      });
    }
    saveNotificationPrefs({ enabled: enabled && pushReady });
    if (enabled && options.showSample !== false) {
      await showSimpleBrowserNotification("ScpGram", {
        body: pushReady ? "Уведомления включены. Push-подписка создана." : "Разрешение получено, но push-подписка пока не создана.",
        tag: "scpgram-notifications-enabled"
      });
    }
    setStatus(el.appStatusBar, enabled && pushReady ? "Push-уведомления включены." : "Уведомления не разрешены или подписка не создана.", enabled && pushReady ? "success" : "error");
    renderNotificationSettingsTools();
    return enabled && pushReady;
  };

  async function sendTestPushNotification() {
    if (isAndroidNativePushAvailable()) {
      registerNativePushToken();
      await waitForNativePushRegistration(900);
      const status = await refreshPushStatus();
      if (status?.fcmTokenCount) {
        if (status.firebaseConfigured === false) throw new Error("FIREBASE_NOT_CONFIGURED");
        await api("/api/push/test", { method: "POST" });
        setStatus(el.appStatusBar, "Тестовое FCM-уведомление отправлено.", "success");
        return;
      }
    }
    const ready = await enableNotifications({ showSample: true });
    if (!ready) return;
    await showSimpleBrowserNotification("ScpGram", {
      body: "Локальное уведомление через Notification API работает.",
      tag: "scpgram-local-test"
    });
    await api("/api/push/test", { method: "POST" });
    await refreshPushStatus();
    setStatus(el.appStatusBar, "Тестовое push-уведомление отправлено.", "success");
  }

  function closePushOptInPrompt() {
    document.querySelector(".push-optin-prompt")?.remove();
  }

  function showPushOptInPrompt() {
    if (document.querySelector(".push-optin-prompt")) return;
    const prompt = document.createElement("div");
    prompt.className = "push-optin-prompt";
    prompt.innerHTML = `
      <div class="push-optin-card">
        <div class="push-optin-icon">S</div>
        <div class="push-optin-body">
          <strong>Включить push-уведомления?</strong>
          <span>ScpGram будет присылать короткие уведомления о новых сообщениях, даже если вкладка закрыта. Сервис: встроенный Web Push.</span>
        </div>
        <div class="push-optin-actions">
          <button type="button" data-push-optin-allow>Разрешить</button>
          <button type="button" data-push-optin-later>Позже</button>
        </div>
      </div>
    `;
    prompt.querySelector("[data-push-optin-allow]")?.addEventListener("click", () => {
      closePushOptInPrompt();
      enableNotifications({ showSample: true }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    prompt.querySelector("[data-push-optin-later]")?.addEventListener("click", closePushOptInPrompt);
    document.body.appendChild(prompt);
  }

  async function requestPushPermissionOnEntry() {
    if (!state.token) return false;
    if (isAndroidNativePushAvailable()) {
      return enableAndroidNativePush({ silent: true, delayMs: 700 }).catch(() => false);
    }
    if (!("Notification" in window)) return false;
    if (Notification.permission !== "default") {
      if (Notification.permission === "granted") {
        const registration = await registerNotificationWorker();
        const ready = await subscribeToServerPush(registration).catch(() => false);
        if (ready) saveNotificationPrefs({ enabled: true });
        await refreshPushStatus();
        return ready;
      }
      return false;
    }
    if (sessionStorage.getItem(PUSH_PROMPT_SESSION_KEY) === "1") return false;
    sessionStorage.setItem(PUSH_PROMPT_SESSION_KEY, "1");
    window.setTimeout(showPushOptInPrompt, 800);
    return true;
  }

  async function notifyIncomingMessage(chat, message) {
    const prefs = getNotificationPrefs();
    if (!prefs.enabled || !chat || !message || message.kind === "system") return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (chat.type === "private" && !prefs.private) return;
    if (chat.type === "group" && !prefs.groups) return;
    if (chat.type === "channel" && !prefs.channels) return;
    const title = getChatTitle(chat);
    const sender = chat.type === "private" ? "" : `${displayName(getUserLikeById(message.senderId))}: `;
    const body = `${sender}${getMessageTextPreview(message) || "Новое сообщение"}`;
    const options = {
      body,
      tag: `scpgram-chat-${chat.id}`,
      renotify: false,
      data: { chatId: Number(chat.id), url: location.href }
    };
    await showSimpleBrowserNotification(title, options);
  }

  function renderNotificationSettingsTools() {
    const box = document.getElementById("notificationSettingsTools");
    if (!box) return;
    const prefs = getNotificationPrefs();
    const permission = "Notification" in window ? Notification.permission : "unsupported";
    box.innerHTML = `
      <div class="notification-settings-panel">
        <div>
          <strong>Пуш-уведомления</strong>
          <span>${permission === "granted" ? "Разрешены" : permission === "denied" ? "Запрещены браузером" : "Нужно разрешение"}</span>
        </div>
        <button type="button" data-enable-notifications>${prefs.enabled ? "Проверить доступ" : "Включить"}</button>
        <label><input type="checkbox" data-notify-private ${prefs.private ? "checked" : ""}> Личные сообщения</label>
        <label><input type="checkbox" data-notify-groups ${prefs.groups ? "checked" : ""}> Группы</label>
        <label><input type="checkbox" data-notify-channels ${prefs.channels ? "checked" : ""}> Каналы</label>
        <small>Push работает через Service Worker и серверную подписку. На localhost можно тестировать в Chromium; в продакшене нужен HTTPS.</small>
      </div>
    `;
    box.querySelector("[data-enable-notifications]")?.addEventListener("click", () => enableNotifications());
    box.querySelector("[data-notify-private]")?.addEventListener("change", (event) => saveNotificationPrefs({ private: Boolean(event.target.checked) }));
    box.querySelector("[data-notify-groups]")?.addEventListener("change", (event) => saveNotificationPrefs({ groups: Boolean(event.target.checked) }));
    box.querySelector("[data-notify-channels]")?.addEventListener("change", (event) => saveNotificationPrefs({ channels: Boolean(event.target.checked) }));
  }

  renderNotificationSettingsTools = function renderNotificationSettingsTools() {
    const box = document.getElementById("notificationSettingsTools");
    if (!box) return;
    const prefs = getNotificationPrefs();
    const permission = "Notification" in window ? Notification.permission : "unsupported";
    const statusText = getPushStatusText(permission, prefs);
    box.innerHTML = `
      <div class="notification-settings-panel">
        <div class="notification-settings-head">
          <strong>Push-уведомления</strong>
          <span>${permission === "granted" ? "Разрешены" : permission === "denied" ? "Запрещены браузером" : "Нужно разрешение"}</span>
        </div>
        <small class="notification-push-status">${escapeHtml(statusText)}</small>
        <div class="notification-settings-actions">
          <button type="button" data-enable-notifications>${prefs.enabled ? "Переподключить" : "Включить"}</button>
          <button type="button" data-test-push>Тест push</button>
          <button type="button" data-refresh-push>Статус</button>
        </div>
        <label><input type="checkbox" data-notify-private ${prefs.private ? "checked" : ""}> Личные сообщения</label>
        <label><input type="checkbox" data-notify-groups ${prefs.groups ? "checked" : ""}> Группы</label>
        <label><input type="checkbox" data-notify-channels ${prefs.channels ? "checked" : ""}> Каналы</label>
        <small>Для фоновых push нужна созданная серверная подписка. На localhost Chromium поддерживает это как безопасный контекст; в продакшене нужен HTTPS.</small>
      </div>
    `;
    box.querySelector("[data-enable-notifications]")?.addEventListener("click", () => enableNotifications());
    box.querySelector("[data-test-push]")?.addEventListener("click", () => sendTestPushNotification().catch((error) => setStatus(el.appStatusBar, describeError(error), "error")));
    box.querySelector("[data-refresh-push]")?.addEventListener("click", () => refreshPushStatus().catch(() => {}));
    box.querySelector("[data-notify-private]")?.addEventListener("change", (event) => saveNotificationPrefs({ private: Boolean(event.target.checked) }));
    box.querySelector("[data-notify-groups]")?.addEventListener("change", (event) => saveNotificationPrefs({ groups: Boolean(event.target.checked) }));
    box.querySelector("[data-notify-channels]")?.addEventListener("change", (event) => saveNotificationPrefs({ channels: Boolean(event.target.checked) }));
  };
  renderNotificationSettingsTools();

  function getSystemBadgeMeta(code) {
    return {
      beta: { icon: "β", src: "icons/status-beta.svg", label: "Бета-тестер" },
      verified: { icon: "✓", src: "icons/status-verified.svg", label: "Верифицированный аккаунт" },
      confirmed: { icon: "◆", src: "icons/status-confirmed.svg", label: "Подтверждённый аккаунт" },
      supporter: { icon: "★", src: "icons/status-supporter.svg", label: "Поддержал проект" }
    }[String(code || "")] || null;
  }

  function isChatAdminLocal(chat, userId = state.me?.id) {
    return Boolean(chat && (Number(chat.ownerId || 0) === Number(userId || 0) || (chat.adminIds || []).map(Number).includes(Number(userId || 0))));
  }

  function canWriteToChatLocal(chat, userId = state.me?.id) {
    if (!chat || isOfficialChat(chat)) return false;
    if (chat.type === "channel") return isChatAdminLocal(chat, userId);
    return true;
  }

  function syncComposerAccessForChat(chat = null) {
    const readonlyChat = Boolean(chat && (isOfficialChat(chat) || (chat.type === "channel" && !canWriteToChatLocal(chat))));
    el.messageInput?.classList.toggle("channel-readonly", readonlyChat);
    el.messageInput?.classList.toggle("official-readonly", Boolean(chat && isOfficialChat(chat)));
    el.messageInput?.setAttribute("aria-hidden", readonlyChat ? "true" : "false");
    if (readonlyChat) {
      if (el.textInput) {
        el.textInput.value = "";
        el.textInput.disabled = true;
        el.textInput.placeholder = isOfficialChat(chat)
          ? "Официальный чат — только системные сообщения"
          : "Писать в канал могут только администраторы";
      }
      if (el.sendBtn) el.sendBtn.disabled = true;
      clearReplyTarget(Number(chat.id || 0));
      if (state.editMessageRef?.chatId === Number(chat.id || 0)) state.editMessageRef = null;
      renderReplyBar();
      renderEditBar();
      updateMediaComposerState();
      return;
    }
    if (el.textInput && chat && chat.type === "channel" && canWriteToChatLocal(chat)) {
      el.textInput.disabled = false;
      el.textInput.placeholder = "Написать пост...";
    }
    if (el.sendBtn && chat && chat.type === "channel" && canWriteToChatLocal(chat)) {
      el.sendBtn.disabled = false;
    }
    if (chat && chat.type !== "channel" && canWriteToChatLocal(chat)) {
      if (el.textInput) {
        el.textInput.disabled = false;
        el.textInput.placeholder = "Написать сообщение...";
      }
      if (el.sendBtn) el.sendBtn.disabled = false;
    }
    updateMediaComposerState();
  }

  canManageChat = function canManageChat(chat) {
    return Boolean(chat && (chat.type === "group" || chat.type === "channel") && isChatAdminLocal(chat));
  };

  function createUserDecorations(user = {}, options = {}) {
    const wrap = document.createElement("span");
    wrap.className = "user-decorations";
    (user.systemBadges || []).forEach((badgeCode) => {
      const meta = getSystemBadgeMeta(badgeCode);
      if (!meta) return;
      const badge = document.createElement("span");
      badge.className = `system-badge system-badge-${badgeCode}`;
      if (meta.src) {
        const image = document.createElement("img");
        image.src = meta.src;
        image.alt = "";
        image.width = 18;
        image.height = 18;
        badge.appendChild(image);
      } else {
        badge.textContent = meta.icon;
      }
      badge.title = meta.label;
      wrap.appendChild(badge);
    });
    if (options.includeEmojiStatus !== false) {
      const emojiStatusNode = createEmojiStatusNode(user);
      if (emojiStatusNode) wrap.appendChild(emojiStatusNode);
    }
    return wrap;
  }

  function decorateNameNode(node, user = {}) {
    if (!node || !user) return;
    node.querySelector?.(".user-decorations")?.remove();
    const decorations = createUserDecorations(user);
    if (decorations.childNodes.length) node.appendChild(decorations);
  }

  function isChatPinnedLocal(chatId) {
    return Boolean(getChatPrefs(chatId).pinned);
  }

  function isChatMutedLocal(chatId) {
    return Boolean(getChatPrefs(chatId).muted);
  }

  function isChatArchivedLocal(chatId) {
    return Boolean(getChatPrefs(chatId).archived);
  }

  function isChatDeletedLocal(chatId) {
    return Boolean(getChatPrefs(chatId).deleted);
  }

  async function deleteCurrentChatFromList() {
    const chatId = Number(state.activeChatId || 0);
    if (!chatId) return;
    const payload = await api(`/api/chats/${chatId}/messages`, { method: "DELETE" });
    if (payload.chat) upsertChat(payload.chat);
    state.messagesByChatId.delete(chatId);
    state.chatMembersByChatId.delete(chatId);
    state.messageHistoryDoneByChatId?.delete(chatId);
    state.messageHistoryLoadingByChatId?.delete(chatId);
    state.messageOldestIdByChatId?.delete(chatId);
    renderMessages(chatId);
    renderChatList();
    setStatus(el.appStatusBar, "Все сообщения удалены.", "success");
  }

  function isChatBlockedLocal(chatId) {
    return Boolean(getChatPrefs(chatId).blocked);
  }

  function toggleChatPreference(chatId, key) {
    const prefs = getChatPrefs(chatId);
    setChatPrefs(chatId, { [key]: !Boolean(prefs[key]) });
    renderChatList();
  }

  function setChatArchivedLocal(chatId, archived) {
    setChatPrefs(chatId, { archived: Boolean(archived) });
    if (!archived) {
      const stillArchived = state.chats.some((chat) => Number(chat.id) !== Number(chatId) && isChatArchivedLocal(chat.id));
      if (!stillArchived) state.showArchivedChats = false;
    }
    renderChatList();
  }

  function toggleChatArchive(chatId) {
    const willArchive = !isChatArchivedLocal(chatId);
    setChatArchivedLocal(chatId, willArchive);
    setStatus(el.appStatusBar, willArchive ? "Чат перенесён в архив." : "Чат возвращён из архива.", "success");
  }

  function sortChatsForSidebar(chats) {
    return [...chats].sort((a, b) => {
      const pinnedDiff = Number(isChatPinnedLocal(b.id)) - Number(isChatPinnedLocal(a.id));
      if (pinnedDiff) return pinnedDiff;
      return Number(b.lastMessageAt || 0) - Number(a.lastMessageAt || 0);
    });
  }

  function setAvatarElement(node, avatarDataUrl, fallback) {
    if (!node) return;
    node.classList.toggle("has-avatar", Boolean(avatarDataUrl));
    if (avatarDataUrl) {
      cacheMediaPayload({ type: "avatar", dataUrl: avatarDataUrl, name: fallback || "avatar" }, { category: "avatars" });
      node.style.setProperty("background-image", `url("${String(avatarDataUrl).replaceAll("\"", "\\\"")}")`, "important");
      node.style.setProperty("background-size", "cover", "important");
      node.style.setProperty("background-position", "center", "important");
    } else {
      node.style.removeProperty("background-image");
      node.style.removeProperty("background-size");
      node.style.removeProperty("background-position");
    }
    node.textContent = avatarDataUrl ? "" : shortName(fallback);
  }

  function getChatAvatarDataUrl(chat) {
    if (!chat) return "";
    if (isSavedChat(chat)) return chat.avatarDataUrl || state.me?.avatarDataUrl || "";
    if (chat.type === "private") return chat.peer?.avatarDataUrl || "";
    return chat.avatarDataUrl || "";
  }

  function getProfileUsername(user) {
    const tag = String(user?.tag || user?.login || "").replace(/^@/, "").trim();
    return tag ? `@${tag}` : "@unknown";
  }

  function getPublicServerOrigin() {
    if (typeof getServerBaseUrl === "function") {
      const server = getServerBaseUrl();
      if (server) return server;
    }
    return "http://193.233.244.229:445";
  }

  function getProfileLink(user) {
    const id = Number(user?.id || 0);
    const tag = String(user?.tag || user?.login || id || "").replace(/^@/, "").trim();
    const query = `profileId=${id}${tag ? `&profile=${encodeURIComponent(tag)}` : ""}`;
    return `${getPublicServerOrigin()}/?${query}`;
  }

  function getAgeFromBirthDate(value) {
    const birth = /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) ? new Date(`${value}T00:00:00`) : null;
    if (!birth || Number.isNaN(birth.getTime())) return "";
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const monthDiff = now.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1;
    return age > 0 ? `${age} лет` : "";
  }

  function formatBirthDate(value) {
    const raw = String(value || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || raw === "0000-00-00") return "";
    const birth = new Date(`${raw}T00:00:00`);
    if (Number.isNaN(birth.getTime())) return "";
    const [year, month, day] = raw.split("-");
    const age = getAgeFromBirthDate(value);
    return `${day}.${month}.${year}${age ? ` (${age})` : ""}`;
  }

  function isLikelyEncryptedProfileValue(value) {
    const raw = String(value || "").trim();
    if (!raw) return false;
    if (/^data:(audio|image)\/[a-z0-9.+-]+;base64,/i.test(raw)) return false;
    if (/^(https?:\/\/|blob:)/i.test(raw)) return false;
    if (/\[?encrypted\s+message\s+unavailable\]?/i.test(raw)) return true;
    const compact = raw.replace(/\s+/g, "");
    if (compact.length > 120 && /^[A-Za-z0-9+/=_-]+$/.test(compact)) return true;
    if (raw.length > 240 && !/[А-Яа-яЁё]{2,}|\s{1,}/u.test(raw)) return true;
    return false;
  }

  function safeProfileDisplayText(value, fallback = "", maxLength = 220) {
    const raw = String(value || "").trim();
    if (!raw || isLikelyEncryptedProfileValue(raw)) return fallback;
    if (raw.length <= maxLength) return raw;
    return `${raw.slice(0, Math.max(0, maxLength - 1)).trim()}…`;
  }

  function normalizeProfileChannel(value) {
    const raw = String(value || "").trim();
    if (!raw || isLikelyEncryptedProfileValue(raw)) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    return raw.replace(/^@/, "");
  }

  function getOwnedPersonalChannels() {
    return (state.chats || [])
      .filter((chat) => chat?.type === "channel" && Number(chat.ownerId || 0) === Number(state.me?.id || 0))
      .sort((a, b) => String(getChatTitle(a)).localeCompare(String(getChatTitle(b)), "ru"));
  }

  function getPersonalChannelValue(chat) {
    if (!chat) return "";
    if (chat.inviteLink || chat.inviteSlug) {
      try {
        return getChatProfileLink(chat);
      } catch {
        return chat.inviteLink || (chat.inviteSlug ? `/join/${chat.inviteSlug}` : "");
      }
    }
    return String(chat.title || getChatTitle(chat) || "").trim();
  }

  function normalizePersonalChannelCompare(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    try {
      const url = new URL(raw, getPublicServerOrigin());
      return `${url.origin}${url.pathname}${url.search}`.replace(/\/+$/, "").toLowerCase();
    } catch {
      return raw.replace(/^@/, "").replace(/\/+$/, "").toLowerCase();
    }
  }

  function getPersonalChannelCompareVariants(chat) {
    if (!chat) return [];
    const chatId = Number(chat.id || 0);
    return [
      chatId ? `chat:${chatId}` : "",
      chatId ? `/?chatId=${chatId}` : "",
      chat.title || "",
      getChatTitle(chat),
      chat.inviteLink || "",
      chat.inviteSlug ? `/join/${chat.inviteSlug}` : "",
      getPersonalChannelValue(chat)
    ];
  }

  function findPersonalChannelByValue(value, options = {}) {
    const normalized = normalizePersonalChannelCompare(value);
    if (!normalized) return null;
    const chats = options.ownedOnly
      ? getOwnedPersonalChannels()
      : (state.chats || []).filter((chat) => chat?.type === "channel");
    return chats.find((chat) => {
      const variants = getPersonalChannelCompareVariants(chat);
      return variants.some((variant) => normalizePersonalChannelCompare(variant) === normalized);
    }) || null;
  }

  function findOwnedPersonalChannelByValue(value) {
    return findPersonalChannelByValue(value, { ownedOnly: true });
  }

  function getProfileChannelLabel(value) {
    const channelChat = findPersonalChannelByValue(value);
    if (channelChat) return getChatTitle(channelChat);
    const channel = normalizeProfileChannel(value);
    if (!channel) return "";
    if (/^https?:\/\//i.test(channel)) return channel;
    return `@${channel}`;
  }

  function getProfileChannelHref(value) {
    const channelChat = findPersonalChannelByValue(value);
    if (channelChat) return getPersonalChannelValue(channelChat);
    const channel = normalizeProfileChannel(value);
    if (!channel) return "";
    if (/^https?:\/\//i.test(channel)) return channel;
    return `https://t.me/${encodeURIComponent(channel)}`;
  }

  function setClickableProfileTrigger(node, userId) {
    if (!node || !userId) return;
    node.classList.add("profile-open-trigger");
    node.setAttribute("role", "button");
    node.tabIndex = 0;
    node.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      openUserProfile(userId).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    };
    node.onkeydown = (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      openUserProfile(userId).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    };
  }

  function renderQrInto(node, value, altText = "QR профиля") {
    if (!node) return;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(String(value || ""))}`;
    const image = document.createElement("img");
    image.alt = altText;
    image.src = qrUrl;
    image.loading = "lazy";
    image.addEventListener("error", () => {
      const seed = Array.from(String(value || "scpgram")).reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 3), 0);
      node.innerHTML = "";
      for (let i = 0; i < 121; i += 1) {
        const cell = document.createElement("span");
        const x = i % 11;
        const y = Math.floor(i / 11);
        const finder = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7);
        const filled = finder || ((seed + x * 17 + y * 31 + x * y * 7) % 5 < 2);
        cell.className = filled ? "filled" : "";
        node.appendChild(cell);
      }
    }, { once: true });
    node.innerHTML = "";
    node.appendChild(image);
  }

  function renderProfileQr(value) {
    if (!el.viewProfileQr) return;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(String(value || ""))}`;
    const image = document.createElement("img");
    image.alt = "QR профиля";
    image.src = qrUrl;
    image.loading = "lazy";
    image.addEventListener("error", () => renderProfileQrFallback(value), { once: true });
    el.viewProfileQr.innerHTML = "";
    el.viewProfileQr.appendChild(image);
  }

  function renderProfileQrFallback(value) {
    if (!el.viewProfileQr) return;
    const seed = Array.from(String(value || "scpgram")).reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 3), 0);
    el.viewProfileQr.innerHTML = "";
    for (let i = 0; i < 121; i += 1) {
      const cell = document.createElement("span");
      const x = i % 11;
      const y = Math.floor(i / 11);
      const finder = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7);
      const filled = finder || ((seed + x * 17 + y * 31 + x * y * 7) % 5 < 2);
      cell.className = filled ? "filled" : "";
      el.viewProfileQr.appendChild(cell);
    }
  }

  function renderProfileMusic(user) {
    if (!el.viewProfileMusic) return;
    const musicUrl = getProfileMusicUrl(user);
    el.viewProfileMusic.innerHTML = "";
    el.viewProfileMusic.classList.toggle("hidden", !musicUrl);
    if (!musicUrl) return;

    const card = document.createElement("div");
    card.className = "tg-profile-music-card";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "player-play";
    play.setAttribute("aria-label", "Play profile music");
    const body = document.createElement("div");
    body.className = "player-body";
    const title = document.createElement("div");
    title.className = "player-title";
    title.textContent = getProfileMusicTitle(user);
    const artist = document.createElement("div");
    artist.className = "player-artist";
    artist.textContent = getProfileMusicArtist(user);
    const progress = document.createElement("input");
    progress.type = "range";
    progress.min = "0";
    progress.max = "100";
    progress.value = "0";
    progress.className = "player-progress";
    const time = document.createElement("div");
    time.className = "player-time";
    time.textContent = "0:00 / 0:00";
    const identity = `profile:${normalizePlayerUrl(musicUrl)}`;
    const audio = getReusableMusicAudio(identity) || getReusableProfileAudio(musicUrl) || document.createElement("audio");
    audio.preload = "metadata";
    if (!audio.src || normalizePlayerUrl(audio._scpProfileMusicUrl || audio.src || "") !== normalizePlayerUrl(musicUrl)) {
      audio.src = getProfileMusicPlaybackUrl(musicUrl);
    }
    audio._scpProfileMusicUrl = musicUrl;
    audio._scpMusicIdentity = identity;
    body.append(title, artist, progress, time);
    card.append(play, body, audio);
    el.viewProfileMusic.appendChild(card);
    wireMediaPlayer(card, audio, progress, time, play, { title: getProfileMusicTitle(user), artist: getProfileMusicArtist(user), identity });
  }

  function normalizePlayerUrl(value) {
    try {
      return new URL(String(value || ""), location.href).href;
    } catch {
      return String(value || "").trim();
    }
  }

  function getReusableProfileAudio(musicUrl) {
    const target = normalizePlayerUrl(musicUrl);
    const candidates = [
      state.musicNotification?.mediaNode,
      state.activeMediaNode
    ];
    return candidates.find((node) => {
      if (!node || node.tagName !== "AUDIO") return false;
      return normalizePlayerUrl(node._scpProfileMusicUrl || node.currentSrc || node.src) === target;
    }) || null;
  }

  function renderProfileMusicInto(container, user, options = {}) {
    if (!container) return;
    const musicUrl = getProfileMusicUrl(user);
    container.innerHTML = "";
    container.classList.toggle("hidden", !musicUrl && options.hideWhenEmpty !== false);
    if (!musicUrl) {
      if (options.hideWhenEmpty === false) {
        const empty = document.createElement("button");
        empty.type = "button";
        empty.className = "tg-profile-music-card profile-editor-empty-music";
        empty.dataset.profileField = "musicUrl";
        empty.innerHTML = `
          <span class="player-play is-placeholder"></span>
          <span class="player-body">
            <span class="player-title">Музыка профиля</span>
            <span class="player-time">Нажмите, чтобы добавить трек</span>
          </span>`;
        empty.addEventListener("click", () => {
          if (typeof options.onEmptyClick === "function") {
            options.onEmptyClick();
            return;
          }
          setProfileEditorScope("musicUrl");
          window.setTimeout(() => el.profileMusicUrl?.focus(), 30);
        });
        container.appendChild(empty);
      }
      return;
    }

    const card = document.createElement("div");
    card.className = "tg-profile-music-card";
    if (options.variant) card.classList.add(options.variant);
    const play = document.createElement("button");
    play.type = "button";
    play.className = "player-play";
    play.setAttribute("aria-label", "Play profile music");
    const body = document.createElement("div");
    body.className = "player-body";
    const title = document.createElement("div");
    title.className = "player-title";
    title.textContent = options.title || "Музыка профиля";
    const artist = document.createElement("div");
    artist.className = "player-artist";
    artist.textContent = options.artist || getProfileMusicArtist(user);
    const progress = document.createElement("input");
    progress.type = "range";
    progress.min = "0";
    progress.max = "100";
    progress.value = "0";
    progress.className = "player-progress";
    const time = document.createElement("div");
    time.className = "player-time";
    time.textContent = "0:00 / 0:00";
    const identity = `profile:${normalizePlayerUrl(musicUrl)}`;
    const audio = getReusableMusicAudio(identity) || getReusableProfileAudio(musicUrl) || document.createElement("audio");
    audio.preload = "metadata";
    const currentIdentity = normalizePlayerUrl(audio._scpProfileMusicUrl || audio.src || "");
    if (!audio.src || currentIdentity !== normalizePlayerUrl(musicUrl)) {
      audio.src = getProfileMusicPlaybackUrl(musicUrl);
    }
    audio._scpProfileMusicUrl = musicUrl;
    audio._scpMusicIdentity = identity;
    body.append(title, artist, progress, time);
    card.append(play, body, audio);
    container.appendChild(card);
    wireMediaPlayer(card, audio, progress, time, play, { title: options.title || "Музыка профиля", artist: options.artist || getProfileMusicArtist(user), identity });
  }

  function getProfileMusicTitle(profile) {
    const stored = safeProfileDisplayText(profile?.musicTitle, "", 96);
    if (stored) return stored;
    const url = getProfileMusicUrl(profile);
    if (!url) return "Название песни";
    try {
      const parsed = new URL(url, location.origin);
      const fileName = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "");
      return fileName.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_]+/g, " ").trim() || "Название песни";
    } catch {
      return "Название песни";
    }
  }

  function getProfileMusicArtist(profile) {
    return safeProfileDisplayText(profile?.musicArtist, "", 96) || displayName(profile) || "автор";
  }

  function getProfileMusicUrl(profile) {
    const raw = String(profile?.musicUrl || "").trim();
    return raw && !isLikelyEncryptedProfileValue(raw) ? raw : "";
  }

  function getProfileMusicPlaybackUrl(musicUrl) {
    const raw = String(musicUrl || "").trim();
    if (!raw || !/^data:audio\/[a-z0-9.+-]+;base64,/i.test(raw)) return raw;
    if (!window.URL?.createObjectURL) return raw;
    if (!(state.profileMusicBlobUrls instanceof Map)) state.profileMusicBlobUrls = new Map();
    const cached = state.profileMusicBlobUrls.get(raw);
    if (cached) return cached;
    const blob = dataUrlToBlob(raw, "audio/mpeg");
    if (!blob) return raw;
    const objectUrl = URL.createObjectURL(blob);
    state.profileMusicBlobUrls.set(raw, objectUrl);
    while (state.profileMusicBlobUrls.size > 4) {
      const [oldRaw, oldUrl] = state.profileMusicBlobUrls.entries().next().value || [];
      if (!oldRaw) break;
      state.profileMusicBlobUrls.delete(oldRaw);
      try { URL.revokeObjectURL(oldUrl); } catch {}
    }
    return objectUrl;
  }

  function getProfileImageDisplayUrl(imageUrl) {
    const raw = safeImageUrl(String(imageUrl || "").trim());
    if (!raw || !/^data:image\/[a-z0-9.+-]+;base64,/i.test(raw)) return raw;
    if (!window.URL?.createObjectURL) return raw;
    if (!(state.profileImageBlobUrls instanceof Map)) state.profileImageBlobUrls = new Map();
    const cached = state.profileImageBlobUrls.get(raw);
    if (cached) return cached;
    const blob = dataUrlToBlob(raw, "image/jpeg");
    if (!blob) return raw;
    const objectUrl = URL.createObjectURL(blob);
    state.profileImageBlobUrls.set(raw, objectUrl);
    while (state.profileImageBlobUrls.size > 12) {
      const [oldRaw, oldUrl] = state.profileImageBlobUrls.entries().next().value || [];
      if (!oldRaw) break;
      state.profileImageBlobUrls.delete(oldRaw);
      try { URL.revokeObjectURL(oldUrl); } catch {}
    }
    return objectUrl;
  }

  function getProfileBadgesText(profile, options = {}) {
    const labels = [];
    if (profile?.emojiStatusCustom?.label) labels.push(profile.emojiStatusCustom.label);
    else if (profile?.emojiStatus) labels.push(profile.emojiStatus);
    (profile?.systemBadges || []).forEach((code) => {
      const meta = getSystemBadgeMeta(code);
      if (meta?.label) labels.push(meta.label);
    });
    if (profile?.phoneVerified && profile?.emailVerified) labels.push("Подтверждённый профиль");
    return labels.join(" • ") || String(options.empty ?? "тут будут все медальки и статусы");
  }

  async function copyTextToClipboard(text) {
    const value = String(text || "");
    if (!value) return false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch {
        // Some embedded browsers expose clipboard but reject writes without a prompt.
      }
    }
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "0";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, value.length);
    let copied = false;
    try {
      copied = Boolean(document.execCommand?.("copy"));
    } catch {
      copied = false;
    } finally {
      textarea.remove();
    }
    return copied;
  }

  async function copyProfileLink(button, link, successText = "Ссылка скопирована.") {
    const originalText = button?.textContent || "";
    const copied = await copyTextToClipboard(link);
    if (button) {
      button.textContent = copied ? "скопировано" : "ошибка";
      window.setTimeout(() => {
        button.textContent = originalText || "скопировать";
      }, 1400);
    }
    setStatus(
      el.appStatusBar,
      copied ? successText : "Не удалось скопировать ссылку. Нажмите ещё раз или откройте профиль в браузере.",
      copied ? "success" : "error"
    );
    return copied;
  }

  function bindProfileFieldAction(node, field, isOwnProfile) {
    if (!node || !isOwnProfile || !field || !editableProfileFields[field]) return;
    node.dataset.profileField = field;
    node.setAttribute("role", "button");
    node.tabIndex = 0;
    node.title = "Нажмите, чтобы редактировать";
    if (field === "wallpaperUrl") node.title = "Нажмите, чтобы загрузить обои";
    const openField = (event) => {
      if (event?.target instanceof Element && event.target.closest("button, a, input, audio")) return;
      event?.preventDefault?.();
      event?.stopPropagation?.();
      if (field === "wallpaperUrl") {
        openProfileWallpaperUpload();
        return;
      }
      openProfileModal({ focusField: field }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    };
    node.addEventListener("click", openField);
    node.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      openField(event);
    });
    node.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openOwnProfileFieldMenu(field, event.clientX, event.clientY);
    });
  }

  function renderUnifiedProfilePage(root, profile, options = {}) {
    if (!root || !profile) return;
    const isOwnProfile = Boolean(options.isOwnProfile);
    const isModal = options.mode === "modal";
    const idPrefix = isModal ? "viewProfile" : "profileHome";
    const wallpaperUrl = safeImageUrl(String(profile.wallpaperUrl || profile.wallpaper_url || "").trim());
    const profileLink = getProfileLink(profile);
    const safeChannelValue = isLikelyEncryptedProfileValue(profile.personalChannel) ? "" : profile.personalChannel;
    const attachedChannel = findPersonalChannelByValue(safeChannelValue);
    const channelLabel = getProfileChannelLabel(safeChannelValue);
    const channelHref = getProfileChannelHref(safeChannelValue);
    const safeBioValue = safeProfileDisplayText(profile.bio, "", 360);
    const bioText = safeBioValue;
    const birthText = formatBirthDate(profile.birthDate);
    const showLink = !profile.profileLinkHidden || isOwnProfile;
    const hidden = Boolean(profile.profileHidden && !isOwnProfile);
    const musicHidden = hidden || Boolean(profile.musicHidden && !isOwnProfile);
    const channelHidden = hidden || Boolean(profile.personalChannelHidden && !isOwnProfile);
    const birthHidden = hidden || Boolean(profile.birthDateHidden && !isOwnProfile);
    const realChannelLabel = getProfileChannelLabel(safeChannelValue);
    const realBioText = safeBioValue;
    const realBirthText = formatBirthDate(profile.birthDate);
    const revealMissingItems = Boolean(isOwnProfile && state.profileRevealMissingFields);
    const badgesText = !hidden ? getProfileBadgesText(profile, { empty: "" }) : "";
    const badgeIconCount = !hidden ? createUserDecorations(profile).childNodes.length : 0;
    const musicCover = getProfileImageDisplayUrl(profile.musicCoverDataUrl || "");
    const musicMissing = isOwnProfile && !getProfileMusicUrl(profile);
    const channelMissing = isOwnProfile && !realChannelLabel;
    const bioMissing = isOwnProfile && !realBioText;
    const birthMissing = isOwnProfile && !realBirthText;
    const badgesMissing = isOwnProfile && !badgesText;
    const showMusic = (!musicHidden && Boolean(getProfileMusicUrl(profile))) || (revealMissingItems && musicMissing);
    const showChannel = (!channelHidden && Boolean(realChannelLabel)) || (revealMissingItems && channelMissing);
    const showBio = (!hidden && Boolean(realBioText)) || (revealMissingItems && bioMissing);
    const showBirth = (!birthHidden && Boolean(realBirthText)) || (revealMissingItems && birthMissing);
    const showBadges = Boolean(badgesText || badgeIconCount) || (revealMissingItems && badgesMissing);
    const hasHiddenProfileItems = !hidden && isOwnProfile && (musicMissing || channelMissing || bioMissing || birthMissing || badgesMissing);
    const profileBackHidden = isOwnProfile && !revealMissingItems;

    root.className = isModal
      ? "modal-content tg-profile-modal scp-profile-page scp-profile-page-modal"
      : "scp-profile-page";
    root.classList.add(isOwnProfile ? "scp-profile-own" : "scp-profile-peer");
    root.classList.toggle("is-own-profile", isOwnProfile);
    root.classList.toggle("profile-hidden-view", hidden);
    applyScopedProfileTheme(root, profile, isOwnProfile);
    root.innerHTML = `
      <article class="scp-profile-card">
        <section class="scp-profile-hero ${wallpaperUrl ? "has-wallpaper" : ""}">
          ${wallpaperUrl ? `<img class="scp-profile-wallpaper-img" src="${escapeHtml(wallpaperUrl)}" alt="" aria-hidden="true" decoding="async">` : ""}
          <button id="${isModal ? "" : "profileHomeBackBtn"}" class="scp-profile-back ${profileBackHidden ? "hidden" : ""}" ${isModal ? "data-user-profile-close" : ""} type="button">
            <img src="icons/angle-left.svg" width="16" height="16" alt="">
            <span>назад</span>
          </button>
          ${hasHiddenProfileItems && !revealMissingItems ? `<button class="scp-profile-reveal-btn" type="button" data-profile-reveal-hidden aria-label="Показать скрытые элементы">+</button>` : ""}
          <div class="profile-home-avatar tg-profile-avatar scp-profile-avatar" id="${idPrefix}Avatar"></div>
          <div class="scp-profile-title-wrap">
            <h1 class="tg-profile-name scp-profile-name" id="${idPrefix}Name"></h1>
            <div class="tg-profile-username scp-profile-username" id="${idPrefix}Username"></div>
          </div>
        </section>
        ${isOwnProfile ? `
          <section class="scp-profile-edit-row">
            <button class="scp-profile-edit-btn" type="button" data-profile-edit-all>
              <img src="icons/settings.svg" width="18" height="18" alt="">
              <span>редактировать профиль</span>
            </button>
          </section>` : ""}
        <section class="scp-profile-strip scp-profile-music-row ${showMusic ? "" : "hidden"} ${musicMissing ? "profile-empty-field" : ""}">
          <div class="scp-profile-thumb"></div>
          <div class="scp-profile-strip-text">
            <strong>${escapeHtml(musicMissing ? "Название песни" : (musicHidden ? "Музыка скрыта" : getProfileMusicTitle(profile)))}</strong>
            <span>${escapeHtml(musicMissing ? "автор" : (musicHidden ? "недоступно" : (displayName(profile) || "автор")))}</span>
          </div>
        </section>
        <section class="scp-profile-strip scp-profile-channel-row ${showChannel ? "" : "hidden"} ${channelMissing ? "profile-empty-field" : ""}">
          <div class="scp-profile-thumb"></div>
          <div class="scp-profile-strip-text">
            ${channelHref && !channelHidden && !channelMissing ? `<a href="${escapeHtml(channelHref)}" target="_blank" rel="noreferrer">${escapeHtml(channelLabel)}</a>` : `<strong>${escapeHtml(channelMissing ? "Название канала" : (channelHidden ? "Канал скрыт" : channelLabel))}</strong>`}
          </div>
        </section>
        <section class="scp-profile-block scp-profile-bio-row ${showBio ? "" : "hidden"} ${bioMissing ? "profile-empty-field" : ""}">
          <h2>БИО</h2>
          <p>${escapeHtml(bioMissing ? "тут будет текст, который введёт пользователь" : (hidden ? "Пользователь скрыл детали профиля." : bioText))}</p>
        </section>
        <section class="scp-profile-line scp-profile-birth-row ${showBirth ? "" : "hidden"} ${birthMissing ? "profile-empty-field" : ""}">
          <strong>дата рождения: ${escapeHtml(birthMissing ? "00.00.0000" : (birthHidden ? "скрыта" : birthText))}</strong>
        </section>
        <section class="scp-profile-line scp-profile-badges-row scp-profile-badge-strip ${showBadges ? "" : "hidden"} ${badgesMissing ? "profile-empty-field" : ""}">
          <div class="scp-profile-badge-icons" id="${idPrefix}Badges" aria-label="Статусы"></div>
          <strong>${escapeHtml(badgesMissing ? "тут будут все медальки и статусы" : (hidden ? "статусы скрыты" : badgesText))}</strong>
        </section>
        ${showLink && !hidden ? `
          <section class="scp-profile-share-row">
            <div class="tg-profile-qr scp-profile-qr" id="${idPrefix}Qr" aria-label="QR профиля"></div>
            <div class="scp-profile-link-copy">
              <strong>ссылка</strong>
              <button class="scp-profile-copy-btn" id="${idPrefix}CopyBtn" type="button">скопировать</button>
            </div>
          </section>` : ""}
      </article>`;

    root.style.setProperty("--profile-wallpaper", wallpaperUrl ? `url("${wallpaperUrl.replaceAll("\"", "\\\"")}")` : "none");
    const avatar = root.querySelector(`#${idPrefix}Avatar`);
    const name = root.querySelector(`#${idPrefix}Name`);
    const username = root.querySelector(`#${idPrefix}Username`);
    const musicThumb = root.querySelector(".scp-profile-music-row .scp-profile-thumb");
    const channelThumb = root.querySelector(".scp-profile-channel-row .scp-profile-thumb");
    const musicArtistNode = root.querySelector(".scp-profile-music-row .scp-profile-strip-text span");
    setAvatarElement(avatar, profile.avatarDataUrl || "", displayName(profile));
    if (name) {
      name.textContent = displayName(profile);
      decorateNameNode(name, profile);
    }
    const profileDecorations = name?.querySelector?.(".user-decorations");
    const profileBadges = root.querySelector(`#${idPrefix}Badges`);
    if (profileBadges) {
      profileBadges.replaceChildren();
      if (profileDecorations) {
        Array.from(profileDecorations.childNodes).forEach((node) => profileBadges.appendChild(node));
        profileDecorations.remove();
      } else {
        const decorations = createUserDecorations(profile);
        Array.from(decorations.childNodes).forEach((node) => profileBadges.appendChild(node));
      }
      profileBadges.classList.toggle("hidden", profileBadges.childNodes.length === 0);
      profileBadges.closest(".scp-profile-badge-strip")?.classList.toggle("has-badge-icons", profileBadges.childNodes.length > 0);
    }
    if (username) username.textContent = `${getProfileUsername(profile)} • ID ${profile.id || ""}`;
    if (musicThumb) {
      if (musicCover) {
        musicThumb.classList.add("has-cover");
        musicThumb.style.setProperty("background-image", `url("${musicCover.replaceAll("\"", "\\\"")}")`, "important");
        musicThumb.style.setProperty("background-size", "cover", "important");
        musicThumb.style.setProperty("background-position", "center", "important");
        musicThumb.textContent = "";
      } else if (profile.avatarDataUrl) {
        setAvatarElement(musicThumb, profile.avatarDataUrl || "", getProfileMusicTitle(profile) || displayName(profile));
      } else {
        musicThumb.classList.add("has-cover", "music-placeholder-thumb");
        musicThumb.style.setProperty("background-image", `url("icons/music-placeholder.svg")`, "important");
        musicThumb.style.setProperty("background-size", "cover", "important");
        musicThumb.style.setProperty("background-position", "center", "important");
        musicThumb.textContent = "";
      }
    }
    if (musicArtistNode) musicArtistNode.textContent = getProfileMusicArtist(profile);
    if (channelThumb) {
      const channelAvatar = getChatAvatarDataUrl(attachedChannel);
      const channelFallback = attachedChannel ? getChatTitle(attachedChannel) : channelLabel;
      setAvatarElement(channelThumb, channelAvatar, channelFallback || safeChannelValue || displayName(profile));
    }
    renderQrInto(root.querySelector(`#${idPrefix}Qr`), profileLink, "QR профиля");
    root.querySelector(`#${idPrefix}CopyBtn`)?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      copyProfileLink(event.currentTarget, profileLink, "Ссылка на профиль скопирована.")
        .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    root.querySelector("[data-profile-reveal-hidden]")?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (isOwnProfile) {
        state.profileRevealMissingFields = true;
        renderUnifiedProfilePage(root, profile, options);
        return;
      }
      root.classList.add("show-empty-profile-sections");
    });
    root.querySelector("[data-profile-edit-all]")?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openProfileModal().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      return;
      if (!editing) {
        state.profileV3Editing = true;
        renderProfileV3Page(root, state.me || profile, { isOwnProfile: true });
        window.setTimeout(() => root.querySelector("[data-profile-inline-field]")?.focus?.(), 30);
        return;
      }
      const button = event.currentTarget;
      button.disabled = true;
      const patch = readProfileV3InlinePatch(root);
      saveProfileChanges(patch)
        .then(() => {
          state.profileV3Editing = false;
          renderProfileV3Page(root, state.me || profile, { isOwnProfile: true });
          setStatus(el.appStatusBar, "Профиль сохранён.", "success");
        })
        .catch((error) => {
          button.disabled = false;
          setStatus(el.appStatusBar, describeError(error), "error");
        });
    });

    if (!isModal) {
      el.profileHomeAvatar = avatar;
      el.profileHomeName = name;
      el.profileHomeTag = username;
      el.profileHomeBackBtn = root.querySelector("#profileHomeBackBtn");
      el.profileHomeBackBtn?.addEventListener("click", (event) => {
        if (isOwnProfile && state.profileRevealMissingFields) {
          event.preventDefault();
          event.stopPropagation();
          state.profileRevealMissingFields = false;
          renderUnifiedProfilePage(root, state.me || profile, options);
          return;
        }
        closeCentralProfilePage();
      });
    } else {
      el.viewProfileAvatar = avatar;
      el.viewProfileName = name;
      el.viewProfileUsername = username;
      el.viewProfileQr = root.querySelector(`#${idPrefix}Qr`);
      el.viewProfileCopyBtn = root.querySelector(`#${idPrefix}CopyBtn`);
    }

    bindProfileFieldAction(root.querySelector(".scp-profile-hero"), "wallpaperUrl", isOwnProfile);
    bindProfileFieldAction(name, "nickname", isOwnProfile);
    bindProfileFieldAction(username, "tag", isOwnProfile);
    bindProfileFieldAction(root.querySelector(".scp-profile-music-row"), "musicUrl", isOwnProfile);
    bindProfileFieldAction(root.querySelector(".scp-profile-channel-row"), "personalChannel", isOwnProfile);
    bindProfileFieldAction(root.querySelector(".scp-profile-bio-row"), "bio", isOwnProfile);
    bindProfileFieldAction(root.querySelector(".scp-profile-birth-row"), "birthDate", isOwnProfile);
    bindProfileFieldAction(root.querySelector(".scp-profile-badges-row"), "emojiStatus", isOwnProfile);
    placeMusicNotification();
  }

  function getProfileV3Posts(profile) {
    return Array.isArray(profile?.profilePosts)
      ? profile.profilePosts
      : Array.isArray(profile?.posts)
        ? profile.posts
        : [];
  }

  function formatProfileCompactCount(value) {
    const number = Math.max(0, Number(value || 0));
    if (number >= 1000000) return `${String(Math.round(number / 100000) / 10).replace(".", ",")}M`;
    if (number >= 1000) return `${String(Math.round(number / 100) / 10).replace(".", ",")}K`;
    return String(number);
  }

  function getProfileV3FollowersCount(profile) {
    return Number(profile?.followersCount ?? profile?.followerCount ?? profile?.followers ?? 0);
  }

  function getProfileV3PostsCount(profile) {
    const posts = getProfileV3Posts(profile);
    return Number(profile?.profilePostsCount ?? profile?.postsCount ?? posts.length ?? 0);
  }

  function getProfileV3BirthDetails(profile) {
    const raw = String(profile?.birthDate || "").trim();
    const formatted = formatBirthDate(raw);
    if (!formatted || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return { date: formatted, age: "" };
    const [year, month, day] = raw.split("-").map((part) => Number(part));
    const today = new Date();
    let age = today.getFullYear() - year;
    const birthdayThisYear = new Date(today.getFullYear(), month - 1, day);
    if (today < birthdayThisYear) age -= 1;
    return { date: formatted, age: age >= 0 && age < 130 ? `${age} лет` : "" };
  }

  function mergeProfileIntoLocalState(profile) {
    if (!profile?.id) return;
    const profileId = Number(profile.id);
    if (Number(state.me?.id || 0) === profileId) state.me = { ...state.me, ...profile };
    const userIndex = state.users.findIndex((user) => Number(user.id) === profileId);
    if (userIndex >= 0) state.users[userIndex] = { ...state.users[userIndex], ...profile };
    state.chats.forEach((chat) => {
      if (chat.peer && Number(chat.peer.id) === profileId) chat.peer = { ...chat.peer, ...profile };
    });
  }

  function getProfileV3EmojiStatusValue(profile = {}) {
    return String(profile?.emojiStatus || profile?.emojiStatusCustom?.label || "").trim();
  }

  function setProfileV3EmojiStatusDraft(input, value = "", custom = null) {
    if (!input) return;
    input.value = String(value || "").trim();
    if (custom?.dataUrl) {
      input.dataset.customDataUrl = String(custom.dataUrl || "");
      input.dataset.customId = String(custom.id || `emoji_${Date.now()}`);
      input.dataset.customLabel = String(custom.label || value || "emoji").trim().slice(0, 40) || "emoji";
    } else {
      delete input.dataset.customDataUrl;
      delete input.dataset.customId;
      delete input.dataset.customLabel;
    }
    syncProfileV3EmojiStatusPicker(input.closest?.(".scp-profile-v3-status-picker"));
  }

  function setProfileV3StatusCloudOpen(picker, open) {
    if (!picker) return;
    picker.classList.toggle("open", Boolean(open));
    picker.querySelector("[data-profile-v3-status-trigger]")?.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function toggleProfileV3StatusCloudFromTrigger(event, picker) {
    event?.preventDefault?.();
    event?.stopPropagation?.();
    const trigger = event?.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    if (event?.type === "click" && trigger?.dataset.profileV3TouchHandled === "1") return;
    if (!picker) return;
    const willOpen = !picker.classList.contains("open");
    closeProfileV3StatusClouds(picker);
    setProfileV3StatusCloudOpen(picker, willOpen);
  }

  function closeProfileV3StatusClouds(exceptPicker = null) {
    document.querySelectorAll(".scp-profile-v3-status-picker.open").forEach((picker) => {
      if (exceptPicker && picker === exceptPicker) return;
      setProfileV3StatusCloudOpen(picker, false);
    });
  }

  function syncProfileV3EmojiStatusPicker(picker) {
    if (!picker) return;
    const input = picker.querySelector('[data-profile-inline-field="emojiStatus"]');
    const currentValue = String(input?.value || "").trim();
    const currentDataUrl = String(input?.dataset?.customDataUrl || "").trim();
    const trigger = picker.querySelector("[data-profile-v3-status-trigger]");
    if (trigger) {
      trigger.replaceChildren();
      trigger.classList.toggle("empty", !currentValue && !currentDataUrl);
      if (currentDataUrl) {
        const image = document.createElement("img");
        image.src = currentDataUrl;
        image.alt = "";
        image.decoding = "async";
        trigger.appendChild(image);
      } else {
        const glyph = document.createElement("span");
        glyph.className = "scp-profile-v3-status-trigger-glyph";
        glyph.textContent = currentValue || "+";
        trigger.appendChild(glyph);
      }
      const label = document.createElement("span");
      label.textContent = currentValue ? "Статус" : "Статус";
      trigger.appendChild(label);
    }
    picker.querySelectorAll("[data-profile-v3-status-option]").forEach((button) => {
      const buttonValue = String(button.dataset.value || "").trim();
      const buttonDataUrl = String(button.dataset.customDataUrl || "").trim();
      const active = buttonValue === currentValue && (!currentDataUrl || buttonDataUrl === currentDataUrl);
      button.classList.toggle("active", active);
    });
  }

  function appendProfileV3EmojiStatusPicker(container, profile) {
    const picker = document.createElement("div");
    picker.className = "scp-profile-v3-status-picker";
    const input = document.createElement("input");
    input.type = "hidden";
    input.dataset.profileInlineField = "emojiStatus";
    picker.appendChild(input);
    setProfileV3EmojiStatusDraft(input, getProfileV3EmojiStatusValue(profile), profile?.emojiStatusCustom || null);

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "scp-profile-v3-status-trigger";
    trigger.dataset.profileV3StatusTrigger = "1";
    trigger.setAttribute("aria-haspopup", "true");
    trigger.setAttribute("aria-expanded", "false");
    trigger.title = "Изменить статус";
    trigger.addEventListener("click", (event) => toggleProfileV3StatusCloudFromTrigger(event, picker));
    trigger.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      trigger.dataset.profileV3TouchHandled = "1";
      window.setTimeout(() => delete trigger.dataset.profileV3TouchHandled, 360);
      toggleProfileV3StatusCloudFromTrigger(event, picker);
    });
    picker.appendChild(trigger);

    const cloud = document.createElement("div");
    cloud.className = "scp-profile-v3-status-cloud";
    cloud.dataset.profileV3StatusCloud = "1";

    const clearButton = document.createElement("button");
    clearButton.type = "button";
    clearButton.dataset.profileV3StatusOption = "1";
    clearButton.dataset.value = "";
    clearButton.className = "scp-profile-v3-status-option scp-profile-v3-status-clear";
    clearButton.textContent = "x";
    clearButton.title = "Clear status";
    clearButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      setProfileV3EmojiStatusDraft(input, "", null);
      setProfileV3StatusCloudOpen(picker, false);
    });
    cloud.appendChild(clearButton);

    getEmojiPaletteItems().forEach((emojiItem) => {
      const isCustomImage = emojiItem?.type === "image";
      const value = isCustomImage
        ? String(emojiItem.label || "emoji").trim()
        : String(emojiItem?.value || emojiItem || "").trim();
      if (!value && !isCustomImage) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "scp-profile-v3-status-option";
      button.dataset.profileV3StatusOption = "1";
      button.dataset.value = value;
      if (isCustomImage) {
        button.classList.add("is-custom-image");
        button.dataset.customDataUrl = String(emojiItem.dataUrl || "");
        const image = document.createElement("img");
        image.src = emojiItem.dataUrl;
        image.alt = "";
        image.decoding = "async";
        button.appendChild(image);
      } else {
        button.textContent = value;
      }
      button.title = emojiItem?.label || value;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        setProfileV3EmojiStatusDraft(input, value, isCustomImage ? {
          id: emojiItem.id,
          label: value,
          dataUrl: emojiItem.dataUrl
        } : null);
        setProfileV3StatusCloudOpen(picker, false);
      });
      cloud.appendChild(button);
    });

    picker.appendChild(cloud);
    picker.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setProfileV3StatusCloudOpen(picker, false);
      trigger.focus();
    });
    syncProfileV3EmojiStatusPicker(picker);
    container.appendChild(picker);
  }

  if (!document.body.dataset.profileV3StatusCloudBound) {
    document.body.dataset.profileV3StatusCloudBound = "1";
    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest?.(".scp-profile-v3-status-picker")) return;
      closeProfileV3StatusClouds();
    });
  }

  function getProfileV3EmojiStatusCustomDraft(input) {
    const dataUrl = String(input?.dataset?.customDataUrl || "").trim();
    if (!dataUrl) return null;
    return {
      id: String(input?.dataset?.customId || `emoji_${Date.now()}`).trim(),
      label: String(input?.dataset?.customLabel || input?.value || "emoji").trim().slice(0, 40) || "emoji",
      dataUrl
    };
  }

  function renderProfileV3BadgeStrip(container, profile, options = {}) {
    if (!container) return;
    container.replaceChildren();
    const editing = Boolean(options.editing);
    const decorations = createUserDecorations(profile, { includeEmojiStatus: !editing });
    Array.from(decorations.childNodes).forEach((node) => container.appendChild(node));
    if (editing) appendProfileV3EmojiStatusPicker(container, profile);
    container.classList.toggle("hidden", container.childNodes.length === 0 && !editing);
  }

  function getProfileV3ChannelEditorHtml(value) {
    const currentValue = String(value || "").trim();
    const channels = getOwnedPersonalChannels();
    if (!channels.length) {
      return `<input class="scp-profile-v3-inline-input" data-profile-inline-field="personalChannel" type="text" maxlength="180" value="${escapeHtml(currentValue)}" placeholder="@channel или ссылка">`;
    }
    const currentChannel = findOwnedPersonalChannelByValue(currentValue);
    const currentOptionValue = currentChannel ? getPersonalChannelValue(currentChannel) : currentValue;
    const options = [
      `<option value="">Не выбран</option>`,
      ...channels.map((chat) => {
        const value = getPersonalChannelValue(chat);
        const selected = normalizePersonalChannelCompare(value) === normalizePersonalChannelCompare(currentOptionValue) ? " selected" : "";
        return `<option value="${escapeHtml(value)}"${selected}>${escapeHtml(getChatTitle(chat))}</option>`;
      })
    ];
    if (currentValue && !currentChannel) {
      options.push(`<option value="${escapeHtml(currentValue)}" selected>${escapeHtml(getProfileChannelLabel(currentValue) || currentValue)}</option>`);
    }
    return `<select class="scp-profile-v3-inline-input" data-profile-inline-field="personalChannel">${options.join("")}</select>`;
  }

  function readProfileV3InlinePatch(root) {
    const valueOf = (field) => String(root?.querySelector(`[data-profile-inline-field="${field}"]`)?.value || "").trim();
    const emojiStatusInput = root?.querySelector('[data-profile-inline-field="emojiStatus"]');
    const emojiStatus = valueOf("emojiStatus");
    const music = root?._scpProfileMusicDraft || null;
    return {
      nickname: valueOf("nickname") || state.me?.nickname || "",
      tag: valueOf("tag").replace(/^@/, ""),
      bio: valueOf("bio"),
      personalChannel: valueOf("personalChannel"),
      birthDate: valueOf("birthDate"),
      musicUrl: music ? music.dataUrl : (state.me?.musicUrl || ""),
      musicTitle: music ? music.title : (state.me?.musicTitle || ""),
      musicArtist: music ? music.artist : (state.me?.musicArtist || ""),
      musicCoverDataUrl: music ? music.coverDataUrl : (state.me?.musicCoverDataUrl || ""),
      musicSourceId: music ? (music.sourceId || "") : (state.me?.musicSourceId || ""),
      musicPlaylist: music ? (music.playlist || []) : (state.me?.musicPlaylist || []),
      emojiStatus,
      emojiStatusCustom: getProfileV3EmojiStatusCustomDraft(emojiStatusInput)
    };
  }

  function profilePostFileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (!file || (!file.type?.startsWith("image/") && !file.type?.startsWith("video/"))) {
        reject(new Error("Выберите изображение или видео."));
        return;
      }
      const maxBytes = 12 * 1024 * 1024;
      if (file.size > maxBytes) {
        reject(new Error("Файл для поста должен быть меньше 12 MB."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error || new Error("Не удалось прочитать файл."));
      reader.onload = () => resolve({
        dataUrl: String(reader.result || ""),
        type: file.type.startsWith("video/") ? "video" : "image",
        mimeType: String(file.type || ""),
        name: String(file.name || "")
      });
      reader.readAsDataURL(file);
    });
  }

  async function toggleProfileFollow(profile, button, root) {
    if (!profile?.id || !button) return;
    const isFollowing = button.dataset.following === "1";
    button.disabled = true;
    try {
      const payload = await api(`/api/users/${Number(profile.id)}/follow`, {
        method: isFollowing ? "DELETE" : "POST"
      });
      const nextProfile = payload?.profile || { ...profile, isFollowing: !isFollowing };
      mergeProfileIntoLocalState(nextProfile);
      renderProfileV3Page(root || el.profileHome, nextProfile, {
        isOwnProfile: Number(nextProfile.id) === Number(state.me?.id || 0)
      });
      renderChatList();
      setStatus(el.appStatusBar, isFollowing ? "Подписка отменена." : "Вы подписались на профиль.", "success");
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
      button.disabled = false;
    }
  }

  async function publishProfilePost(root) {
    if (!root || !state.me?.id) return;
    const submit = root.querySelector("[data-profile-post-submit]");
    const titleInput = root.querySelector("[data-profile-post-title]");
    const descriptionInput = root.querySelector("[data-profile-post-description]");
    const mediaDataUrl = String(root.dataset.profilePostMedia || root.dataset.profilePostImage || "");
    const mediaType = String(root.dataset.profilePostType || (mediaDataUrl.startsWith("data:video/") ? "video" : "image"));
    const mimeType = String(root.dataset.profilePostMime || "");
    if (!mediaDataUrl) {
      setStatus(el.appStatusBar, "Сначала выберите фото или видео для публикации.", "error");
      return;
    }
    submit.disabled = true;
    try {
      const payload = await api("/api/users/me/profile/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // image_data_url оставлен для совместимости со старым API.
          image_data_url: mediaDataUrl,
          media_data_url: mediaDataUrl,
          media_type: mediaType,
          mime_type: mimeType,
          title: titleInput?.value || "",
          description: descriptionInput?.value || ""
        })
      });
      if (payload?.profile) updateOwnProfileCache(payload.profile);
      root.dataset.profilePostMedia = "";
      root.dataset.profilePostImage = "";
      root.dataset.profilePostType = "";
      root.dataset.profilePostMime = "";
      renderProfileV3Page(root, state.me, { isOwnProfile: true });
      renderProfileEditorPreview();
      setStatus(el.appStatusBar, mediaType === "video" ? "Видео опубликовано в профиле." : "Фото опубликовано в профиле.", "success");
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
      submit.disabled = false;
    }
  }

  async function deleteProfilePost(postId, root) {
    if (!postId || !state.me?.id) return;
    try {
      const payload = await api(`/api/users/me/profile/posts/${Number(postId)}`, { method: "DELETE" });
      if (payload?.profile) updateOwnProfileCache(payload.profile);
      renderProfileV3Page(root || el.profileHome, state.me, { isOwnProfile: true });
      setStatus(el.appStatusBar, "Пост удалён.", "success");
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    }
  }

  function renderProfileV3PostGrid(root, profile, isOwnProfile) {
    const grid = root.querySelector("[data-profile-post-grid]");
    if (!grid) return;
    const posts = getProfileV3Posts(profile);
    grid.innerHTML = "";
    if (!posts.length) {
      const empty = document.createElement("div");
      empty.className = "scp-profile-v3-empty-posts";
      empty.textContent = isOwnProfile ? "Пока нет публикаций" : "У пользователя пока нет публикаций";
      grid.appendChild(empty);
      return;
    }
    posts.forEach((post) => {
      const card = document.createElement("article");
      card.className = "scp-profile-v3-post";
      const media = String(post.mediaDataUrl || post.media_data_url || post.videoDataUrl || post.video_data_url || post.imageDataUrl || post.image_data_url || "");
      const mime = String(post.mimeType || post.mime_type || "");
      const type = String(post.mediaType || post.media_type || (mime.startsWith("video/") || media.startsWith("data:video/") ? "video" : "image"));
      const title = String(post.title || "").trim();
      const description = String(post.description || "").trim();
      const mediaHtml = type === "video"
        ? `<video class="scp-profile-v3-post-media scp-profile-v3-post-video" src="${escapeHtml(media)}" controls playsinline preload="metadata"></video>`
        : `<img class="scp-profile-v3-post-media scp-profile-v3-post-img" src="${escapeHtml(media)}" alt="${escapeHtml(title || "Фото профиля")}" loading="lazy" decoding="async">`;
      card.innerHTML = `
        <header class="scp-profile-v3-post-header">
          <span class="scp-profile-v3-post-author">${escapeHtml(shortName(displayName(profile)))}</span>
          <span><strong>${escapeHtml(displayName(profile))}</strong><small>${escapeHtml(getProfileUsername(profile) || "Публикация")}</small></span>
          <b aria-hidden="true">⋮</b>
        </header>
        <div class="scp-profile-v3-post-media-wrap" data-profile-post-media-open>${mediaHtml}</div>
        <div class="scp-profile-v3-post-text ${title || description ? "" : "hidden"}">
          ${title ? `<strong>${escapeHtml(title)}</strong>` : ""}
          ${description ? `<p>${escapeHtml(description)}</p>` : ""}
        </div>
        ${isOwnProfile ? `<button class="scp-profile-v3-post-delete" type="button" data-profile-post-delete="${Number(post.id || 0)}" aria-label="Удалить публикацию">×</button>` : ""}
      `;
      const openButton = card.querySelector("[data-profile-post-media-open]");
      openButton?.addEventListener("click", (event) => {
        if (event.target?.closest?.("video")) return;
        if (!media) return;
        openMediaViewer({ dataUrl: media, mediaDataUrl: media, mimeType: mime, name: title || "Публикация" }, type === "video" ? "video" : "image");
      });
      grid.appendChild(card);
    });
    grid.querySelectorAll("[data-profile-post-delete]").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        deleteProfilePost(Number(button.dataset.profilePostDelete || 0), root);
      });
    });
  }

  function renderProfileV3Page(root, profile, options = {}) {
    if (!root || !profile) return;
    const isOwnProfile = Boolean(options.isOwnProfile);
    const editing = Boolean(isOwnProfile && state.profileV3Editing);
    const hidden = Boolean(profile.profileHidden && !isOwnProfile);
    const posts = hidden ? [] : getProfileV3Posts(profile);
    const profileLink = getProfileLink(profile);
    const username = getProfileUsername(profile);
    const safeChannelValue = isLikelyEncryptedProfileValue(profile.personalChannel) ? "" : profile.personalChannel;
    const attachedChannel = findPersonalChannelByValue(safeChannelValue);
    const channelLabel = getProfileChannelLabel(safeChannelValue);
    const birthday = getProfileV3BirthDetails(profile);
    const bioText = safeProfileDisplayText(profile.bio, "", 600);
    const nameText = displayName(profile);
    const followLabel = profile.isFollowing ? "Вы подписаны" : "Подписаться";
    const channelAvatar = getChatAvatarDataUrl(attachedChannel);
    const wallpaperUrl = safeProfileWallpaperUrl(String(profile.wallpaperUrl || profile.wallpaper_url || "").trim());
    const wallpaperMediaHtml = renderProfileWallpaperMediaHtml(wallpaperUrl, "scp-profile-v3-wallpaper");

    root.dataset.profileUserId = String(Number(profile.id || 0));
    root.className = "scp-profile-page scp-profile-v3";
    root.classList.toggle("hidden", !document.body.classList.contains("profile-home-mode"));
    root.classList.add(isOwnProfile ? "scp-profile-own" : "scp-profile-peer");
    root.classList.toggle("is-own-profile", isOwnProfile);
    root.classList.toggle("profile-v3-editing", editing);
    root.classList.toggle("profile-hidden-view", hidden);
    applyScopedProfileTheme(root, { ...profile, themeJson: state.theme }, true);
    root.innerHTML = `
      <div class="scp-profile-v3-shell">
        <article class="scp-profile-v3-card scp-profile-v3-identity ${wallpaperUrl ? "has-wallpaper" : ""} ${isProfileWallpaperVideoUrl(wallpaperUrl) ? "has-video-wallpaper" : ""}">
          ${wallpaperMediaHtml}
          ${isOwnProfile ? "" : `<button id="profileHomeBackBtn" class="scp-profile-v3-back" type="button" aria-label="Назад">
            <img src="icons/angle-left.svg" width="20" height="20" alt="">
          </button>`}
          <div class="scp-profile-v3-avatar" id="profileHomeAvatar"></div>
          <div class="scp-profile-v3-title">
            ${editing
              ? `<input id="profileHomeName" class="scp-profile-v3-inline-input scp-profile-v3-name-input" data-profile-inline-field="nickname" type="text" maxlength="80" value="${escapeHtml(nameText)}" placeholder="Ник">`
              : `<h1 id="profileHomeName"></h1>`}
            ${editing
              ? `<input id="profileHomeTag" class="scp-profile-v3-inline-input scp-profile-v3-tag-input" data-profile-inline-field="tag" type="text" maxlength="32" value="${escapeHtml(username.replace(/^@/, ""))}" placeholder="@username">`
              : `<div id="profileHomeTag"></div>`}
            <div class="scp-profile-v3-id">ID: ${escapeHtml(String(profile.id || ""))}</div>
          </div>
          ${isOwnProfile ? `<button class="scp-profile-v3-pencil" type="button" data-profile-edit-all aria-label="${editing ? "Сохранить профиль" : "Редактировать профиль"}" title="${editing ? "Сохранить" : "Редактировать"}">
            <img src="icons/line/${editing ? "check" : "edit"}.svg" width="22" height="22" alt="">
          </button>` : ""}
          <div class="scp-profile-v3-qr" id="profileHomeQr" aria-label="QR профиля"></div>
          <div class="scp-profile-v3-badges" id="profileHomeBadges"></div>
          <div class="scp-profile-v3-actions">
            ${isOwnProfile ? `
              <button class="scp-profile-v3-action" type="button" data-profile-edit-all>${editing ? "Сохранить" : "Редактировать"}</button>
              ${editing
                ? `<button class="scp-profile-v3-action primary" type="button" data-profile-wallpaper-open>Фон</button>`
                : `<button class="scp-profile-v3-action primary" type="button" data-profile-post-open>Фото</button>`}
            ` : `
              <button class="scp-profile-v3-action primary" type="button" data-profile-follow data-following="${profile.isFollowing ? "1" : "0"}">${escapeHtml(followLabel)}</button>
            `}
          </div>
        </article>

        ${!hidden ? `
        <section class="scp-profile-v3-stats" aria-label="Статистика профиля">
          <div class="scp-profile-v3-card scp-profile-v3-stat">
            <strong>${escapeHtml(formatProfileCompactCount(getProfileV3FollowersCount(profile)))}</strong>
            <span>Подписчики</span>
          </div>
          <div class="scp-profile-v3-card scp-profile-v3-stat">
            <strong>${escapeHtml(String(profile.id || "—"))}</strong>
            <span>ID</span>
          </div>
          <div class="scp-profile-v3-card scp-profile-v3-stat">
            <strong>${escapeHtml(formatProfileCompactCount(getProfileV3PostsCount(profile)))}</strong>
            <span>Посты</span>
          </div>
        </section>` : ""}

        ${(hidden || bioText || editing) ? `
        <section class="scp-profile-v3-card scp-profile-v3-panel">
          <span class="scp-profile-v3-label">Био</span>
          <p>${escapeHtml(hidden ? "Профиль скрыт настройками приватности." : bioText)}</p>
        </section>` : ""}

        ${(channelLabel || editing) ? `
        <section class="scp-profile-v3-card scp-profile-v3-channel">
          <span class="scp-profile-v3-label">Личный канал</span>
          <div class="scp-profile-v3-channel-row">
            <div class="scp-profile-v3-channel-avatar" data-channel-avatar></div>
            <div>
              <strong>${escapeHtml(channelLabel || "Название ТГК")}</strong>
              <span>${escapeHtml(attachedChannel ? `${Number(attachedChannel.membersCount || 0)} подписчиков` : "0 подписчиков")}</span>
              <b>${escapeHtml(attachedChannel?.lastPreviewText || "последний пост")}</b>
            </div>
          </div>
        </section>` : ""}

        ${(birthday.date || editing) ? `
        <section class="scp-profile-v3-card scp-profile-v3-birth">
          <span class="scp-profile-v3-label">Дата рождения</span>
          <div class="scp-profile-v3-birth-row">
            <div class="scp-profile-v3-birth-icon"></div>
            <div>
              <strong>${escapeHtml(birthday.date || (editing ? "" : "02.02.2010"))}</strong>
              <span>${escapeHtml(birthday.age || (editing ? "" : "16 лет"))}</span>
            </div>
          </div>
        </section>` : ""}

        ${profile.createdAt ? `
        <section class="scp-profile-v3-card scp-profile-v3-registration">
          <span class="scp-profile-v3-label">День регистрации</span>
          <strong>${escapeHtml(new Date(Number(profile.createdAt)).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }))}</strong>
        </section>` : ""}

        ${(profile.musicUrl || editing) ? `
        <section class="scp-profile-v3-card scp-profile-v3-panel scp-profile-v3-music-panel">
          <span class="scp-profile-v3-label">Музыка</span>
          ${editing
            ? `<div class="scp-profile-v3-music-upload">
                <input class="hidden" data-profile-music-file type="file" accept="audio/*">
                <button class="scp-profile-v3-action" type="button" data-profile-music-pick>Выбрать файл</button>
                <span class="scp-profile-v3-music-file" data-profile-music-file-name>${escapeHtml(profile.musicTitle || "Файл не выбран")}</span>
                <small>Загрузите аудиофайл — ссылки не нужны.</small>
              </div>`
            : `<p>${escapeHtml(profile.musicTitle || "")}</p>`}
        </section>` : ""}

        ${isOwnProfile ? `
          <section class="scp-profile-v3-card scp-profile-v3-uploader hidden" data-profile-post-composer>
            <input class="hidden" type="file" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/ogg,video/quicktime" data-profile-post-file>
            <button class="scp-profile-v3-photo-pick" type="button" data-profile-post-pick>Выбрать фото или видео</button>
            <div class="scp-profile-v3-media-preview-wrap"><img class="scp-profile-v3-photo-preview hidden" data-profile-post-preview alt=""><video class="scp-profile-v3-video-preview hidden" data-profile-post-video-preview controls playsinline></video></div>
            <input type="text" maxlength="80" placeholder="Заголовок публикации" data-profile-post-title>
            <textarea maxlength="600" rows="3" placeholder="Описание" data-profile-post-description></textarea>
            <button class="scp-profile-v3-action primary" type="button" data-profile-post-submit>Опубликовать</button>
          </section>
        ` : ""}

        ${(posts.length > 0 || editing) ? `
        <section class="scp-profile-v3-card scp-profile-v3-posts-card">
          <div class="scp-profile-v3-post-grid" data-profile-post-grid></div>
        </section>` : ""}
      </div>
    `;

    const avatar = root.querySelector("#profileHomeAvatar");
    const name = root.querySelector("#profileHomeName");
    const tag = root.querySelector("#profileHomeTag");
    if (editing) {
      const bioNode = root.querySelector(".scp-profile-v3-panel p");
      if (bioNode) {
        const textarea = document.createElement("textarea");
        textarea.className = "scp-profile-v3-inline-input scp-profile-v3-bio-input";
        textarea.dataset.profileInlineField = "bio";
        textarea.maxLength = 600;
        textarea.rows = 3;
        textarea.placeholder = "Описание профиля";
        textarea.value = String(profile.bio || "");
        bioNode.replaceWith(textarea);
      }
      const channelBody = root.querySelector(".scp-profile-v3-channel-row > div:last-child");
      if (channelBody) {
        channelBody.innerHTML = getProfileV3ChannelEditorHtml(safeChannelValue);
      }
      const birthBody = root.querySelector(".scp-profile-v3-birth-row > div:last-child");
      if (birthBody) {
        birthBody.innerHTML = `<input class="scp-profile-v3-inline-input" data-profile-inline-field="birthDate" type="date" value="${escapeHtml(String(profile.birthDate || ""))}">`;
      }
    }
    setAvatarElement(avatar, profile.avatarDataUrl || "", nameText);
    if (name) {
      if (editing && "value" in name) name.value = nameText;
      else name.textContent = nameText;
    }
    if (tag) {
      if (editing && "value" in tag) tag.value = username.replace(/^@/, "");
      else tag.textContent = username;
    }
    renderProfileV3BadgeStrip(root.querySelector("#profileHomeBadges"), profile, { editing });
    const qrNode = root.querySelector("#profileHomeQr");
    if (qrNode) {
      qrNode.setAttribute("role", "button");
      qrNode.tabIndex = 0;
      qrNode.title = "Скопировать ссылку";
      const copyFromQr = async (event) => {
        event?.preventDefault?.();
        event?.stopPropagation?.();
        const copied = await copyTextToClipboard(profileLink);
        qrNode.classList.toggle("copied", copied);
        window.setTimeout(() => qrNode.classList.remove("copied"), 900);
        setStatus(el.appStatusBar, copied ? "Ссылка на профиль скопирована." : "Не удалось скопировать ссылку.", copied ? "success" : "error");
      };
      qrNode.addEventListener("click", copyFromQr);
      qrNode.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        copyFromQr(event);
      });
    }
    renderQrInto(root.querySelector("#profileHomeQr"), profileLink, "QR профиля");
    setAvatarElement(root.querySelector("[data-channel-avatar]"), channelAvatar, channelLabel || "Канал");
    const channelCard = root.querySelector(".scp-profile-v3-channel");
    if (!editing && channelCard && (attachedChannel?.id || getProfileChannelHref(safeChannelValue))) {
      channelCard.classList.add("scp-profile-v3-clickable");
      channelCard.setAttribute("role", "button");
      channelCard.tabIndex = 0;
      const openLinkedChannel = async (event) => {
        event?.preventDefault?.();
        event?.stopPropagation?.();
        if (attachedChannel?.id) {
          closeCentralProfilePage();
          await openChat(Number(attachedChannel.id));
          return;
        }
        const href = getProfileChannelHref(safeChannelValue);
        if (href) window.open(href, "_blank", "noopener,noreferrer");
      };
      channelCard.addEventListener("click", (event) => {
        openLinkedChannel(event).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      });
      channelCard.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        openLinkedChannel(event).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      });
    }
    renderProfileV3PostGrid(root, { ...profile, profilePosts: posts }, isOwnProfile);

    el.profileHomeAvatar = avatar;
    el.profileHomeName = name;
    el.profileHomeTag = tag;
    if (avatar) avatar.dataset.avatarEditable = isOwnProfile ? "1" : "0";
    el.profileHomeBackBtn = root.querySelector("#profileHomeBackBtn");
    el.profileHomeBackBtn?.addEventListener("click", closeCentralProfilePage);
    const profileMusicFileInput = root.querySelector("[data-profile-music-file]");
    const profileMusicPickBtn = root.querySelector("[data-profile-music-pick]");
    const profileMusicFileName = root.querySelector("[data-profile-music-file-name]");
    profileMusicPickBtn?.addEventListener("click", () => profileMusicFileInput?.click());
    profileMusicFileInput?.addEventListener("change", async () => {
      const file = profileMusicFileInput.files?.[0] || null;
      if (!file) return;
      if (file.size > 3200000) {
        setStatus(el.appStatusBar, "Музыка профиля должна быть меньше 3 MB.", "error");
        profileMusicFileInput.value = "";
        return;
      }
      if (!String(file.type || "").startsWith("audio/")) {
        setStatus(el.appStatusBar, "Выберите аудиофайл.", "error");
        profileMusicFileInput.value = "";
        return;
      }
      profileMusicPickBtn.disabled = true;
      if (profileMusicFileName) profileMusicFileName.textContent = "Загрузка файла…";
      try {
        const music = await audioFileToProfileMusic(file);
        const uploadedTracks = await saveUploadedMusicFiles([file], { knownInfoByName: { [file.name]: music } }).catch(() => []);
        const uploadedTrack = uploadedTracks[0] || null;
        root._scpProfileMusicDraft = {
          ...music,
          sourceId: uploadedTrack?.id || "",
          playlist: buildProfileMusicPlaylistPatch(uploadedTrack || {
            id: `profile-upload:${Date.now()}`,
            title: music.title,
            artist: music.artist,
            artworkUrl: music.coverDataUrl,
            audioUrl: music.dataUrl
          }, music.dataUrl)
        };
        cacheMediaPayload({ type: "music", mimeType: file.type || "audio/mpeg", dataUrl: music.dataUrl, name: file.name, size: file.size }, { category: "music" });
        if (profileMusicFileName) profileMusicFileName.textContent = file.name;
        setStatus(el.appStatusBar, "Музыка выбрана. Нажмите «Сохранить».", "success");
      } catch (error) {
        if (profileMusicFileName) profileMusicFileName.textContent = "Не удалось загрузить файл";
        setStatus(el.appStatusBar, describeError(error), "error");
      } finally {
        profileMusicPickBtn.disabled = false;
        profileMusicFileInput.value = "";
      }
    });

    root.querySelector("[data-profile-edit-all]")?.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!editing) {
        state.profileV3Editing = true;
        renderProfileV3Page(root, state.me || profile, { isOwnProfile: true });
        window.setTimeout(() => root.querySelector("[data-profile-inline-field]")?.focus?.(), 30);
        return;
      }
      const button = event.currentTarget;
      if (button.disabled) return;
      button.disabled = true;
      const patch = readProfileV3InlinePatch(root);
      state.profileV3Editing = false;
      renderProfileV3Page(root, { ...(state.me || profile), ...patch }, { isOwnProfile: true });
      try {
        await saveProfileChanges(patch);
        renderProfileV3Page(root, state.me || profile, { isOwnProfile: true });
        setStatus(el.appStatusBar, "Профиль сохранён.", "success");
      } catch (error) {
        state.profileV3Editing = true;
        button.disabled = false;
        renderProfileV3Page(root, { ...(state.me || profile), ...patch }, { isOwnProfile: true });
        setStatus(el.appStatusBar, describeError(error), "error");
      }
    });
    root.querySelector("[data-profile-follow]")?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleProfileFollow(profile, event.currentTarget, root);
    });
    root.querySelector("[data-profile-wallpaper-open]")?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openProfileWallpaperUpload();
    });
    root.querySelector("[data-profile-post-open]")?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      root.querySelector("[data-profile-post-composer]")?.classList.toggle("hidden");
    });
    const fileInput = root.querySelector("[data-profile-post-file]");
    root.querySelector("[data-profile-post-pick]")?.addEventListener("click", () => fileInput?.click());
    fileInput?.addEventListener("change", async () => {
      const file = fileInput.files?.[0] || null;
      fileInput.value = "";
      if (!file) return;
      try {
        setStatus(el.appStatusBar, "Готовлю медиа для публикации...", "success");
        const media = await profilePostFileToDataUrl(file);
        root.dataset.profilePostMedia = media.dataUrl;
        root.dataset.profilePostImage = media.dataUrl;
        root.dataset.profilePostType = media.type;
        root.dataset.profilePostMime = media.mimeType;
        const imagePreview = root.querySelector("[data-profile-post-preview]");
        const videoPreview = root.querySelector("[data-profile-post-video-preview]");
        if (media.type === "video") {
          if (imagePreview) { imagePreview.src = ""; imagePreview.classList.add("hidden"); }
          if (videoPreview) { videoPreview.src = media.dataUrl; videoPreview.classList.remove("hidden"); }
        } else {
          if (videoPreview) { videoPreview.pause?.(); videoPreview.removeAttribute("src"); videoPreview.load?.(); videoPreview.classList.add("hidden"); }
          if (imagePreview) { imagePreview.src = media.dataUrl; imagePreview.classList.remove("hidden"); }
        }
        setStatus(el.appStatusBar, media.type === "video" ? "Видео готово к публикации." : "Фото готово к публикации.", "success");
      } catch (error) {
        setStatus(el.appStatusBar, describeError(error), "error");
      }
    });
    root.querySelector("[data-profile-post-submit]")?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      publishProfilePost(root);
    });
    refreshAvatarBindings();
  }

  function appendProfileInfo(label, value, accent = false, options = {}) {
    if (!el.viewProfileInfoGrid) return;
    const field = options.field || "";
    const canEdit = Boolean(options.canEdit && field && editableProfileFields[field]);
    const displayValue = String(value || "").trim() || (canEdit ? "Не указано" : "");
    if (!displayValue) return;
    const item = document.createElement("div");
    item.className = `tg-profile-info-item${accent ? " accent" : ""}`;
    if (canEdit) {
      item.dataset.profileField = field;
      item.title = "Нажмите, чтобы изменить. ПКМ: меню действий";
      item.addEventListener("click", () => {
        openProfileModal({ focusField: field }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      });
      item.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openOwnProfileFieldMenu(field, event.clientX, event.clientY);
      });
    }
    const main = document.createElement("div");
    main.className = "tg-profile-info-value";
    main.textContent = displayValue;
    const sub = document.createElement("div");
    sub.className = "tg-profile-info-label";
    sub.textContent = label;
    item.append(main, sub);
    el.viewProfileInfoGrid.appendChild(item);
  }

  async function openUserProfile(userIdOrProfile) {
    let profile = typeof userIdOrProfile === "object" && userIdOrProfile
      ? userIdOrProfile
      : await api(`/api/users/${Number(userIdOrProfile)}/profile`);
    if (!profile) return;
    const isOwnProfile = Number(profile.id || 0) === Number(state.me?.id || 0);
    if (isOwnProfile) {
      try {
        profile = await refreshOwnProfileFromServer();
      } catch {
        // keep already available profile if refresh fails
      }
    }

    el.userProfileModal?.classList.add("scp-profile-modal-shell");
    renderUnifiedProfilePage(el.userProfileModal?.querySelector(".tg-profile-modal"), profile, {
      isOwnProfile,
      mode: "modal"
    });
    showModal(el.userProfileModal);
    return;

    const wallpaperUrl = safeImageUrl(String(profile.wallpaperUrl || "").trim());
    if (el.viewProfileCover) {
      el.viewProfileCover.classList.toggle("has-wallpaper", Boolean(wallpaperUrl));
      el.viewProfileCover.style.setProperty("--profile-wallpaper", wallpaperUrl ? `url("${wallpaperUrl.replaceAll("\"", "\\\"")}")` : "none");
    }
    setAvatarElement(el.viewProfileAvatar, profile.avatarDataUrl || "", displayName(profile));
    if (el.viewProfileName) {
      el.viewProfileName.textContent = displayName(profile);
      decorateNameNode(el.viewProfileName, profile);
    }
    if (el.viewProfileUsername) el.viewProfileUsername.textContent = getProfileUsername(profile);
    const profileShell = el.userProfileModal?.querySelector(".tg-profile-modal");
    profileShell?.classList.toggle("profile-hidden-view", Boolean(profile.profileHidden));
    if (profile.profileHidden) {
      renderProfileMusic({ musicUrl: "" });
      el.viewProfileChannel?.classList.add("hidden");
      el.viewProfileShare?.classList.add("hidden");
      if (el.viewProfileInfoGrid) {
        el.viewProfileInfoGrid.innerHTML = "";
        const notice = document.createElement("div");
        notice.className = "tg-profile-info-item privacy-note";
        notice.innerHTML = `
          <div class="tg-profile-info-value">\u041f\u0440\u043e\u0444\u0438\u043b\u044c \u043e\u0433\u0440\u0430\u043d\u0438\u0447\u0435\u043d</div>
          <div class="tg-profile-info-label">\u041f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u0442\u0435\u043b\u044c \u0441\u043a\u0440\u044b\u043b \u0434\u0435\u0442\u0430\u043b\u0438 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0438 \u0432 \u043d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0430\u0445 \u043a\u043e\u043d\u0444\u0438\u0434\u0435\u043d\u0446\u0438\u0430\u043b\u044c\u043d\u043e\u0441\u0442\u0438.</div>`;
        el.viewProfileInfoGrid.appendChild(notice);
      }
      showModal(el.userProfileModal);
      return;
    }
    renderProfileMusic(profile);

    const channelLabel = getProfileChannelLabel(profile.personalChannel);
    const channelHref = getProfileChannelHref(profile.personalChannel);
    if (el.viewProfileChannel) {
      el.viewProfileChannel.innerHTML = "";
      el.viewProfileChannel.classList.toggle("hidden", !channelLabel);
      if (channelLabel) {
        const label = document.createElement("div");
        label.className = "tg-profile-label";
        label.textContent = "Личный канал";
        const link = document.createElement("a");
        link.href = channelHref;
        link.target = "_blank";
        link.rel = "noreferrer";
        link.textContent = channelLabel;
        el.viewProfileChannel.append(label, link);
      }
    }

    if (el.viewProfileInfoGrid) {
      el.viewProfileInfoGrid.innerHTML = "";
      appendProfileInfo("О себе", profile.bio || "", false, { field: "bio", canEdit: isOwnProfile });
      appendProfileInfo("Музыка", profile.musicUrl ? "Трек профиля подключён" : "", false, { field: "musicUrl", canEdit: isOwnProfile });
      appendProfileInfo("Личный канал", getProfileChannelLabel(profile.personalChannel) || "", false, { field: "personalChannel", canEdit: isOwnProfile });
      appendProfileInfo("Обои", profile.wallpaperUrl ? "Установлены" : "", false, { field: "wallpaperUrl", canEdit: isOwnProfile });
      appendProfileInfo("Эмодзи-статус", profile.emojiStatus || "", false, { field: "emojiStatus", canEdit: isOwnProfile });
      appendProfileInfo("Телефон", profile.phone || "");
      appendProfileInfo("Почта", profile.email || "");
      appendProfileInfo("Дата рождения", formatBirthDate(profile.birthDate), false, { field: "birthDate", canEdit: isOwnProfile });
      appendProfileInfo("ID аккаунта", String(profile.id || ""), true);
      appendProfileInfo("Логин", profile.login ? `@${profile.login}` : "");
      appendProfileInfo("Создан", profile.createdAt ? new Date(Number(profile.createdAt)).toLocaleDateString() : "");
      const badges = (profile.systemBadges || []).map((code) => getSystemBadgeMeta(code)?.label).filter(Boolean).join(", ");
      appendProfileInfo("Медальки", badges);
      appendProfileInfo("Подтверждение", profile.phoneVerified && profile.emailVerified ? "Телефон и почта подтверждены" : "");
    }

    const link = getProfileLink(profile);
    const shareHidden = Boolean(profile.profileLinkHidden);
    el.viewProfileShare?.classList.toggle("hidden", shareHidden);
    if (el.viewProfileLink && !shareHidden) {
      el.viewProfileLink.href = link;
      el.viewProfileLink.textContent = link;
    }
    if (el.viewProfileCopyBtn) {
      el.viewProfileCopyBtn.onclick = shareHidden ? null : (event) => {
        event.preventDefault();
        event.stopPropagation();
        copyProfileLink(event.currentTarget, link, "Ссылка на профиль скопирована.")
          .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      };
    }
    if (!shareHidden) renderProfileQr(link);
    else if (el.viewProfileQr) el.viewProfileQr.innerHTML = "";
    showModal(el.userProfileModal);
  }

  function getChatInviteLink(chat) {
    const slug = String(chat?.inviteSlug || "").trim();
    if (!slug) return `${getPublicServerOrigin()}/?chat=${Number(chat?.id || 0)}`;
    return `${getPublicServerOrigin()}/join/${encodeURIComponent(slug)}`;
  }

  function appendChatProfileInfo(label, value, accent = false) {
    if (!el.viewChatProfileInfoGrid || !value) return;
    const item = document.createElement("div");
    item.className = `tg-profile-info-item${accent ? " accent" : ""}`;
    const main = document.createElement("div");
    main.className = "tg-profile-info-value";
    main.textContent = value;
    const sub = document.createElement("div");
    sub.className = "tg-profile-info-label";
    sub.textContent = label;
    item.append(main, sub);
    el.viewChatProfileInfoGrid.appendChild(item);
  }

  async function openChatProfile(chatIdOrChat) {
    const baseChat = typeof chatIdOrChat === "object" && chatIdOrChat ? chatIdOrChat : findChatById(chatIdOrChat);
    if (!baseChat || baseChat.type === "private") return;
    let profile = baseChat;
    try {
      profile = await api(`/api/chats/${Number(baseChat.id)}/profile`);
    } catch {}
    setAvatarElement(el.viewChatProfileAvatar, profile.avatarDataUrl || "", getChatTitle(profile));
    if (el.viewChatProfileName) el.viewChatProfileName.textContent = profile.title || getChatTitle(profile);
    const link = getChatInviteLink(profile);
    if (el.viewChatProfileUsername) el.viewChatProfileUsername.textContent = profile.type === "channel" ? "Канал" : "Группа";
    if (el.viewChatProfileInfoGrid) {
      el.viewChatProfileInfoGrid.innerHTML = "";
      appendChatProfileInfo("Описание", profile.description || "");
      appendChatProfileInfo("Тип", profile.type === "channel" ? "Канал" : "Группа");
      appendChatProfileInfo("Участников", String(profile.membersCount || 0), true);
      appendChatProfileInfo("Администраторов", String((profile.adminIds || []).length || 1));
      appendChatProfileInfo("Разрешения", `${profile.permissions?.sendMessages === false ? "писать нельзя" : "можно писать"} • ${profile.permissions?.sendMedia === false ? "медиа нельзя" : "медиа можно"}`);
      if (profile.discussionGroupId) appendChatProfileInfo("Комментарии", `Группа #${profile.discussionGroupId}`);
      if (profile.linkedChannelId) appendChatProfileInfo("Привязанный канал", `Канал #${profile.linkedChannelId}`);
    }
    if (el.viewChatProfileLink) {
      el.viewChatProfileLink.href = link;
      el.viewChatProfileLink.textContent = link;
    }
    if (el.viewChatProfileCopyBtn) {
      el.viewChatProfileCopyBtn.onclick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        copyProfileLink(event.currentTarget, link, "Ссылка скопирована.")
          .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      };
    }
    renderProfileQr(link);
    if (el.viewChatProfileQr && el.viewProfileQr?.innerHTML) el.viewChatProfileQr.innerHTML = el.viewProfileQr.innerHTML;
    el.viewChatJoinBtn?.classList.toggle("hidden", profile.isMember !== false);
    el.viewChatManageBtn?.classList.toggle("hidden", !profile.canManage && !canManageChat(baseChat));
    if (el.viewChatJoinBtn) {
      el.viewChatJoinBtn.onclick = async () => {
        const payload = await api(`/api/chats/${profile.id}/join`, { method: "POST" });
        if (payload.chat) upsertChat(payload.chat);
        closeModal(el.chatProfileModal);
        await openChat(profile.id);
      };
    }
    if (el.viewChatOpenBtn) {
      el.viewChatOpenBtn.onclick = () => {
        closeModal(el.chatProfileModal);
        openChat(profile.id);
      };
    }
    if (el.viewChatManageBtn) {
      el.viewChatManageBtn.onclick = () => {
        closeModal(el.chatProfileModal);
        openChatManageModal().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      };
    }
    showModal(el.chatProfileModal);
  }

  function ensureAdvancedChatManageFields() {
    const body = el.chatManageModal?.querySelector(".modal-body");
    if (!body || document.getElementById("manageChatAdvanced")) return;
    const advanced = document.createElement("div");
    advanced.id = "manageChatAdvanced";
    advanced.className = "chat-manage-advanced";
    advanced.innerHTML = `
      <div class="form-group">
        <label>Описание</label>
        <textarea id="manageChatDescriptionInput" placeholder="Описание группы или канала"></textarea>
      </div>
      <div class="chat-manage-grid">
        <label><input type="checkbox" id="permSendMessages"> Обычные пользователи могут писать</label>
        <label><input type="checkbox" id="permSendMedia"> Обычные пользователи могут отправлять медиа</label>
        <label><input type="checkbox" id="permInviteUsers"> Обычные пользователи могут приглашать</label>
        <label><input type="checkbox" id="permPinMessages"> Обычные пользователи могут закреплять</label>
        <label><input type="checkbox" id="permChangeInfo"> Обычные пользователи могут менять инфо</label>
      </div>
      <div class="form-group">
        <label>Привязанный канал для комментариев</label>
        <select id="manageLinkedChannelSelect"></select>
        <small class="tg-setting-hint">Если группа привязана к каналу, комментарии к постам будут уходить в эту группу.</small>
      </div>
      <div class="form-group">
        <label>Администраторы</label>
        <div id="manageChatAdmins" class="member-picker"></div>
      </div>
    `;
    body.appendChild(advanced);
  }

  openChatManageModal = async function openChatManageModal() {
    const chat = findChatById(state.activeChatId);
    if (!chat || !canManageChat(chat)) return;
    state.managingChatId = Number(chat.id);
    ensureAdvancedChatManageFields();
    el.manageChatTitleInput.value = chat.title || "";
    const descriptionInput = document.getElementById("manageChatDescriptionInput");
    const linkedSelect = document.getElementById("manageLinkedChannelSelect");
    const adminsBox = document.getElementById("manageChatAdmins");
    const statusBox = document.getElementById("manageChatStatusTools");
    if (descriptionInput) descriptionInput.value = chat.description || "";
    ["permSendMessages", "permSendMedia", "permInviteUsers", "permPinMessages", "permChangeInfo"].forEach((id) => {
      const input = document.getElementById(id);
      const key = id.replace(/^perm/, "");
      const normalized = key.charAt(0).toLowerCase() + key.slice(1);
      if (input) input.checked = chat.permissions?.[normalized] !== false;
    });
    if (linkedSelect) {
      linkedSelect.innerHTML = `<option value="0">Не привязан</option>`;
      state.chats
        .filter((item) => item.type === "channel" && canManageChat(item))
        .forEach((channel) => {
          const option = document.createElement("option");
          option.value = String(channel.id);
          option.textContent = getChatTitle(channel);
          linkedSelect.appendChild(option);
        });
      linkedSelect.value = String(chat.linkedChannelId || 0);
      linkedSelect.closest(".form-group")?.classList.toggle("hidden", chat.type !== "group");
    }
    const members = await loadChatMembers(chat.id).catch(() => []);
    const existing = new Set(members.map((member) => Number(member.id)));
    const adminIds = new Set((chat.adminIds || [chat.ownerId]).map((id) => Number(id)));
    if (adminsBox) {
      adminsBox.innerHTML = "";
      members.forEach((member) => {
        const row = document.createElement("label");
        row.className = "member-option";
        const disabled = Number(member.id) === Number(chat.ownerId);
        row.innerHTML = `
          <input type="checkbox" value="${Number(member.id)}" ${adminIds.has(Number(member.id)) ? "checked" : ""} ${disabled ? "disabled" : ""}>
          <div>
            <div class="member-option-title">${escapeHtml(displayName(member))}${member.isOwner ? " • владелец" : ""}</div>
            <div class="member-option-meta">@${escapeHtml(member.login || "")}</div>
          </div>`;
        adminsBox.appendChild(row);
      });
    }
    if (statusBox) {
      statusBox.innerHTML = `
        <label>Системные статусы участников</label>
        <small class="tg-setting-hint">Статусы отображаются как медальки рядом с ником и не заменяют основной emoji-статус.</small>
        <div class="admin-badges-panel chat-admin-badges-panel">
          <select data-chat-status-user></select>
          <label><input type="checkbox" value="beta"> Бета-тестер</label>
          <label><input type="checkbox" value="verified"> Верифицированный аккаунт</label>
          <label><input type="checkbox" value="supporter"> Поддержал проект</label>
          <label><input type="checkbox" value="confirmed"> Подтверждённый аккаунт</label>
          <label><input type="checkbox" data-phone-verified> Телефон подтверждён</label>
          <label><input type="checkbox" data-email-verified> Почта подтверждена</label>
          <button type="button" data-save-chat-statuses>Выдать статусы</button>
        </div>
      `;
      const statusSelect = statusBox.querySelector("[data-chat-status-user]");
      members.forEach((member) => {
        const option = document.createElement("option");
        option.value = String(member.id);
        option.textContent = `${displayName(member)} (@${member.login || member.id})`;
        statusSelect?.appendChild(option);
      });
      const syncStatusForm = () => {
        const member = members.find((item) => Number(item.id) === Number(statusSelect?.value || 0));
        const badges = new Set(member?.systemBadges || []);
        statusBox.querySelectorAll('input[type="checkbox"][value]').forEach((input) => {
          input.checked = badges.has(input.value);
        });
        const phone = statusBox.querySelector("[data-phone-verified]");
        const email = statusBox.querySelector("[data-email-verified]");
        if (phone) phone.checked = Boolean(member?.phoneVerified);
        if (email) email.checked = Boolean(member?.emailVerified);
      };
      statusSelect?.addEventListener("change", syncStatusForm);
      statusBox.querySelector("[data-save-chat-statuses]")?.addEventListener("click", async () => {
        const userId = Number(statusSelect?.value || 0);
        if (!userId) return;
        const systemBadges = Array.from(statusBox.querySelectorAll('input[type="checkbox"][value]:checked')).map((input) => input.value);
        const payload = await api(`/api/admin/users/${userId}/system-statuses`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chat.id,
            system_badges: systemBadges,
            phone_verified: Boolean(statusBox.querySelector("[data-phone-verified]")?.checked),
            email_verified: Boolean(statusBox.querySelector("[data-email-verified]")?.checked)
          })
        });
        const profile = payload.profile;
        const member = members.find((item) => Number(item.id) === Number(profile?.id || 0));
        if (member) Object.assign(member, profile);
        if (Number(profile?.id || 0) === Number(state.me?.id || 0)) state.me = { ...state.me, ...profile };
        const userIndex = state.users.findIndex((user) => Number(user.id) === Number(profile?.id || 0));
        if (userIndex >= 0) state.users[userIndex] = { ...state.users[userIndex], ...profile };
        state.chats.forEach((item) => {
          if (item.peer && Number(item.peer.id) === Number(profile?.id || 0)) item.peer = { ...item.peer, ...profile };
        });
        syncStatusForm();
        renderChatList();
        updateHeader(findChatById(state.activeChatId));
        setStatus(el.appStatusBar, "Системные статусы участника сохранены.", "success");
      });
      syncStatusForm();
    }
    el.manageChatMembers.innerHTML = "";
    state.users
      .filter((user) => !existing.has(Number(user.id)) && isFriendUser(user))
      .forEach((user) => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "member-option";
        row.innerHTML = `
          <div>
            <div class="member-option-title">${escapeHtml(displayName(user))}</div>
            <div class="member-option-meta">@${escapeHtml(user.login || "")}</div>
          </div>`;
        row.addEventListener("click", async () => {
          const payload = await api(`/api/chats/${chat.id}/members`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user.id })
          });
          if (payload.chat) upsertChat(payload.chat);
          await openChatManageModal();
        });
        el.manageChatMembers.appendChild(row);
      });
    const cleanSave = el.renameChatBtn.cloneNode(true);
    el.renameChatBtn.replaceWith(cleanSave);
    el.renameChatBtn = cleanSave;
    el.renameChatBtn.textContent = "Сохранить настройки";
    el.renameChatBtn.addEventListener("click", async () => {
      const adminIdsNext = adminsBox
        ? Array.from(adminsBox.querySelectorAll("input:checked")).map((input) => Number(input.value))
        : [];
      const payload = await api(`/api/chats/${chat.id}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: el.manageChatTitleInput.value.trim(),
          description: descriptionInput?.value?.trim() || "",
          linkedChannelId: Number(linkedSelect?.value || 0),
          adminIds: adminIdsNext,
          permissions: {
            sendMessages: Boolean(document.getElementById("permSendMessages")?.checked),
            sendMedia: Boolean(document.getElementById("permSendMedia")?.checked),
            inviteUsers: Boolean(document.getElementById("permInviteUsers")?.checked),
            pinMessages: Boolean(document.getElementById("permPinMessages")?.checked),
            changeInfo: Boolean(document.getElementById("permChangeInfo")?.checked)
          }
        })
      });
      if (payload.chat) upsertChat(payload.chat);
      renderChatList();
      updateHeader(findChatById(chat.id));
      closeModal(el.chatManageModal);
      setStatus(el.appStatusBar, "Настройки чата сохранены.", "success");
    });
    showModal(el.chatManageModal);
  };

  renderCreateChatMembers = function renderCreateChatMembers() {
    const type = el.chatTypeSelect?.value || "private";
    const multi = type !== "private";
    const candidates = type === "private"
      ? state.users
      : state.users.filter((user) => isFriendUser(user));
    el.createChatMembers.innerHTML = "";

    candidates.forEach((user) => {
      const row = document.createElement("label");
      row.className = "member-option";
      row.innerHTML = `
        <input type="${multi ? "checkbox" : "radio"}" name="create-chat-member" value="${Number(user.id)}">
        <div class="member-option-text">
          <div class="member-option-title">${escapeHtml(displayName(user))}</div>
          <div class="member-option-meta">${multi ? "Друг" : getFriendRequestSubtitle(user)}</div>
        </div>
      `;
      el.createChatMembers.appendChild(row);
    });

    if (!candidates.length) {
      const box = document.createElement("div");
      box.className = "empty-chat friend-picker-empty";
      box.textContent = multi
        ? "Сначала добавьте друзей, затем их можно будет выбрать для группы или канала."
        : "Пользователи не найдены.";
      el.createChatMembers.appendChild(box);
    }
  };

  function collectChannelComments(channelChat, message) {
    const groupId = Number(channelChat?.discussionGroupId || 0);
    const group = groupId ? findChatById(groupId) : null;
    if (!group) return { group: null, comments: [] };
    const all = state.messagesByChatId.get(groupId) || [];
    const rootIds = new Set(
      all
        .filter((item) => Number(item.forwardedFromChatId || 0) === Number(channelChat.id) &&
          Number(item.forwardedFromMessageId || 0) === Number(message.id))
        .map((item) => Number(item.id))
    );
    const threadIds = new Set(rootIds);
    let changed = true;
    while (changed) {
      changed = false;
      all.forEach((item) => {
        if (threadIds.has(Number(item.id))) return;
        if (threadIds.has(Number(item.replyToMessageId || 0))) {
          threadIds.add(Number(item.id));
          changed = true;
        }
      });
    }
    return {
      group,
      comments: all.filter((item) => threadIds.has(Number(item.id))).sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0))
    };
  }

  function renderCommentModal() {
    const ref = state.commentThreadRef || null;
    const channelChat = ref ? findChatById(ref.channelChatId) : null;
    const post = ref ? findMessageInChat(ref.channelChatId, ref.messageId) : null;
    if (!channelChat || !post) return;
    const { group, comments } = collectChannelComments(channelChat, post);
    if (el.commentChatTitle) el.commentChatTitle.textContent = group ? getChatTitle(group) : "Комментарии";
    if (el.commentChatMeta) el.commentChatMeta.textContent = `${getChatTitle(channelChat)} • комментарии к посту`;
    if (el.commentChatAvatar) setAvatarElement(el.commentChatAvatar, getChatAvatarDataUrl(group || channelChat), group ? getChatTitle(group) : getChatTitle(channelChat));
    if (el.commentPostPreview) {
      el.commentPostPreview.replaceChildren();
      const label = document.createElement("div");
      label.className = "comment-post-label";
      label.textContent = getChatTitle(channelChat);
      const text = document.createElement("div");
      text.className = "comment-post-text";
      text.textContent = getMessageTextPreview(post) || "Пост канала";
      el.commentPostPreview.append(label, text);
    }
    if (el.commentThreadList) {
      el.commentThreadList.innerHTML = "";
      if (!group) {
        el.commentThreadList.innerHTML = `<div class="comment-empty">К этому каналу не привязана группа комментариев.</div>`;
      } else if (!comments.length) {
        el.commentThreadList.innerHTML = `<div class="comment-empty">Комментариев пока нет. Будьте первым.</div>`;
      } else {
        const commentIds = new Set(comments.map((item) => Number(item.id)));
        comments.forEach((comment) => {
          const row = document.createElement("div");
          const item = document.createElement("div");
          const isReply = commentIds.has(Number(comment.replyToMessageId || 0));
          const isOwn = Number(comment.senderId) === Number(state.me?.id || 0);
          const isChatParticipantReply = isReply && Number(comment.forwardedFromChatId || 0) !== Number(channelChat.id);
          const author = getUserLikeById(comment.senderId);
          row.className = [
            "comment-chat-row",
            isOwn ? "is-own" : "is-peer"
          ].filter(Boolean).join(" ");
          item.className = [
            "comment-thread-item",
            isOwn ? "is-own" : "is-peer",
            isReply ? "is-reply" : "",
            isChatParticipantReply ? "is-chat-participant-reply" : ""
          ].filter(Boolean).join(" ");
          if (!isOwn) {
            const avatar = document.createElement("div");
            avatar.className = "comment-message-avatar";
            setAvatarElement(avatar, author?.avatarDataUrl || "", displayName(author));
            row.appendChild(avatar);
          }
          const head = document.createElement("div");
          head.className = "comment-thread-head";
          const authorNode = document.createElement("div");
          authorNode.className = "comment-thread-author";
          authorNode.textContent = displayName(author);
          decorateNameNode(authorNode, author);
          head.appendChild(authorNode);
          if (isChatParticipantReply) {
            const badge = document.createElement("span");
            badge.className = "comment-thread-badge";
            badge.textContent = "Участник чата";
            head.appendChild(badge);
          }
          const text = document.createElement("div");
          text.className = "comment-thread-text";
          text.textContent = cleanCommentPreview(comment) || "Комментарий";
          const meta = document.createElement("div");
          meta.className = "comment-thread-meta";
          meta.textContent = formatTime(comment.createdAt);
          const replyBtn = document.createElement("button");
          replyBtn.type = "button";
          replyBtn.className = "comment-thread-reply";
          replyBtn.dataset.commentReply = String(Number(comment.id));
          replyBtn.textContent = "Ответить";
          replyBtn.addEventListener("click", () => {
            state.commentReplyToMessageId = Number(comment.id);
            if (el.commentReplyText) el.commentReplyText.textContent = `Ответ на: ${cleanCommentPreview(comment) || displayName(author)}`;
            el.commentReplyBar?.classList.remove("hidden");
            el.commentInput?.focus();
          });
          item.append(head, text, meta, replyBtn);
          row.appendChild(item);
          el.commentThreadList.appendChild(row);
        });
      }
    }
    if (el.commentReplyBar) {
      el.commentReplyBar.classList.toggle("hidden", !Number(state.commentReplyToMessageId || 0));
    }
    window.requestAnimationFrame(() => {
      if (el.commentThreadList) el.commentThreadList.scrollTop = el.commentThreadList.scrollHeight;
    });
  }

  async function openChannelComments(channelChat, message) {
    const groupId = Number(channelChat?.discussionGroupId || 0);
    const group = groupId ? findChatById(groupId) : null;
    state.commentThreadRef = {
      channelChatId: Number(channelChat?.id || 0),
      messageId: Number(message?.id || 0)
    };
    state.commentReplyToMessageId = 0;
    if (group) await loadMessages(group.id).catch(() => {});
    showModal(el.commentModal);
    renderCommentModal();
    el.commentInput?.focus();
  }

  async function sendChannelComment(channelChat, message, text, replyToMessageId = 0) {
    const groupId = Number(channelChat?.discussionGroupId || 0);
    const group = groupId ? findChatById(groupId) : null;
    if (!group) throw new Error("К этому каналу не привязана группа комментариев.");
    const cleanText = String(text || "").trim();
    if (!cleanText) return;
    await sendMessageToChat(group, `Комментарий к посту #${message.id}: ${String(text).trim()}`, {
      replyToMessageId,
      forwardedFromChatId: channelChat.id,
      forwardedFromMessageId: message.id,
      forwardedFromUserId: message.senderId
    });
    setStatus(el.appStatusBar, "Комментарий отправлен в привязанную группу.", "success");
  }

  function cleanCommentPreview(message) {
    return String(message?.text || getMessageTextPreview(message) || "")
      .replace(/^Комментарий к посту #\d+:\s*/i, "")
      .trim();
  }

  el.commentModal?.querySelector("[data-comment-close]")?.addEventListener("click", () => closeModal(el.commentModal));
  el.commentModal?.querySelector("[data-comment-cancel-reply]")?.addEventListener("click", () => {
    state.commentReplyToMessageId = 0;
    renderCommentModal();
  });
  el.commentSendBtn?.addEventListener("click", async () => {
    const ref = state.commentThreadRef || null;
    const channelChat = ref ? findChatById(ref.channelChatId) : null;
    const post = ref ? findMessageInChat(ref.channelChatId, ref.messageId) : null;
    const text = String(el.commentInput?.value || "").trim();
    if (!channelChat || !post || !text) return;
    el.commentSendBtn.disabled = true;
    try {
      await sendChannelComment(channelChat, post, text, Number(state.commentReplyToMessageId || 0));
      if (el.commentInput) el.commentInput.value = "";
      state.commentReplyToMessageId = 0;
      renderCommentModal();
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    } finally {
      el.commentSendBtn.disabled = false;
    }
  });

  function getDeepLinkPath() {
    const params = new URLSearchParams(window.location.search || "");
    const value = String(params.get("deepLinkPath") || params.get("path") || "").trim();
    return value || location.pathname;
  }

  function getDeepLinkParams() {
    const params = new URLSearchParams(window.location.search || "");
    const nestedQuery = String(params.get("deepLinkQuery") || params.get("query") || "").replace(/^\?/, "");
    if (nestedQuery) return new URLSearchParams(nestedQuery);
    return params;
  }

  function clearDeepLinkUrl() {
    if (!window.history?.replaceState) return;
    const cleanUrl = `${location.origin}${location.pathname.startsWith("/join/") ? "/" : location.pathname}`;
    window.history.replaceState({}, document.title, cleanUrl);
  }

  async function openLinkedProfileFromUrl() {
    if (state.profileLinkHandled) return;
    const params = getDeepLinkParams();
    const profileId = Number(params.get("profileId") || 0);
    const profileHandle = String(params.get("profile") || "").replace(/^@/, "").trim().toLowerCase();
    if (!profileId && !profileHandle) return;
    state.profileLinkHandled = true;

    const match = profileId
      ? { id: profileId }
      : state.users.find((user) => {
        const tag = String(user.tag || "").replace(/^@/, "").toLowerCase();
        const login = String(user.login || "").toLowerCase();
        return tag === profileHandle || login === profileHandle;
    });
    if (!match?.id) return;
    await openUserProfile(match.id);
    clearDeepLinkUrl();
  }

  async function openLinkedChatInviteFromUrl() {
    const match = getDeepLinkPath().match(/^\/join\/([^/]+)$/);
    if (!match) return;
    const profile = await api(`/api/join/${encodeURIComponent(match[1])}`);
    if (profile?.id) {
      await openChatProfile(profile);
      clearDeepLinkUrl();
    }
  }

  function drawAvatarCropPreview(image) {
    const canvas = el.avatarCropCanvas;
    const ctx = canvas?.getContext?.("2d");
    if (!canvas || !ctx) return;
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    const sourceSize = Math.min(image.naturalWidth || image.width, image.naturalHeight || image.height);
    const sx = Math.max(0, ((image.naturalWidth || image.width) - sourceSize) / 2);
    const sy = Math.max(0, ((image.naturalHeight || image.height) - sourceSize) / 2);
    ctx.drawImage(image, sx, sy, sourceSize, sourceSize, 0, 0, size, size);
  }

  function openAvatarCropEditor(dataUrl, target) {
    const image = new Image();
    image.onload = () => {
      state.avatarCropSource = { image, target };
      drawAvatarCropPreview(image);
      showModal(el.avatarCropModal);
    };
    image.src = dataUrl;
  }

  async function saveAvatarDataUrl(target, dataUrl) {
    if (!target || !dataUrl) return;
    if (target.type === "activeChat") {
      const active = findChatById(state.activeChatId);
      if (!canManageChat(active)) return;
      target = { type: "chat", chatId: Number(active.id || 0) };
    }
    if (target.type === "profile") {
      const payload = await api("/api/users/me/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: state.me?.nickname || "",
          tag: state.me?.tag || "",
          wallpaper_url: state.me?.wallpaperUrl || "",
          bio: state.me?.bio || "",
          music_url: state.me?.musicUrl || "",
          music_title: state.me?.musicTitle || "",
          music_artist: state.me?.musicArtist || "",
          music_cover_data_url: state.me?.musicCoverDataUrl || "",
          personal_channel: state.me?.personalChannel || "",
          birth_date: state.me?.birthDate || "",
          emoji_status: state.me?.emojiStatus || "",
          theme_json: state.theme,
          avatar_data_url: dataUrl
        })
      });
      state.me = payload.profile;
      renderProfileHome();
      renderChatList();
      updateHeader(findChatById(state.activeChatId));
      return;
    }

    if (target.type === "chat") {
      const payload = await api(`/api/chats/${target.chatId}/avatar`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar_data_url: dataUrl })
      });
      if (payload.chat) upsertChat(payload.chat);
      renderChatList();
      updateHeader(findChatById(target.chatId));
    }
  }

  async function handleAvatarFile(file, target) {
    if (!file || !target) return;
    if (!file.type.startsWith("image/")) {
      setStatus(el.appStatusBar, "Аватарка должна быть изображением.", "error");
      return;
    }
    if (file.size > 2500000) {
      setStatus(el.appStatusBar, "Изображение аватарки слишком большое.", "error");
      return;
    }
    const dataUrl = await blobToDataUrl(file);
    const image = new Image();
    image.onload = async () => {
      if (image.naturalWidth === image.naturalHeight) {
        await saveAvatarDataUrl(target, dataUrl);
        setStatus(el.appStatusBar, "Аватарка обновлена.", "success");
      } else {
        openAvatarCropEditor(dataUrl, target);
      }
    };
    image.src = dataUrl;
  }

  function openProfileWallpaperUpload() {
    if (!state.me) return;
    el.profileWallpaperFileInput?.click();
  }

  function transcodeProfileVideoToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const sourceUrl = URL.createObjectURL(file);
      const video = document.createElement("video");

      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.src = sourceUrl;

      let recorder = null;
      let raf = 0;
      let stopTimer = 0;
      let settled = false;
      const chunks = [];

      const cleanup = () => {
        if (raf) cancelAnimationFrame(raf);
        if (stopTimer) clearTimeout(stopTimer);
        try { video.pause(); } catch {}
        try { video.removeAttribute("src"); video.load(); } catch {}
        try { URL.revokeObjectURL(sourceUrl); } catch {}
        try { video.remove(); } catch {}
      };

      const finishReject = (error) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(error instanceof Error ? error : new Error(String(error)));
      };

      video.onerror = () => finishReject(
        new Error("Не удалось открыть WebM. Браузер не смог прочитать видеофайл.")
      );

      video.addEventListener("loadedmetadata", async () => {
        try {
          const sourceWidth = Math.max(2, video.videoWidth || 640);
          const sourceHeight = Math.max(2, video.videoHeight || 360);

          // Small, predictable banner video. This keeps the profile API payload
          // small enough while preserving enough quality for the sidebar/header.
          const maxWidth = 640;
          const maxHeight = 360;
          const scale = Math.min(1, maxWidth / sourceWidth, maxHeight / sourceHeight);

          const width = Math.max(2, Math.floor(sourceWidth * scale / 2) * 2);
          const height = Math.max(2, Math.floor(sourceHeight * scale / 2) * 2);

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d", { alpha: false });
          if (!ctx) throw new Error("Не удалось подготовить видеобаннер.");

          const stream = canvas.captureStream(15);

          const mimeType =
            (window.MediaRecorder &&
             MediaRecorder.isTypeSupported("video/webm;codecs=vp8"))
              ? "video/webm;codecs=vp8"
              : "video/webm";

          recorder = new MediaRecorder(stream, {
            mimeType,
            videoBitsPerSecond: 220_000
          });

          recorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) chunks.push(event.data);
          };

          recorder.onerror = () => finishReject(
            new Error("Не удалось создать WebM для профиля.")
          );

          recorder.onstop = () => {
            if (settled) return;

            const blob = new Blob(chunks, { type: "video/webm" });
            if (!blob.size) {
              finishReject(new Error("WebM получился пустым."));
              return;
            }

            // Keep the JSON payload deliberately small.
            // Base64 adds roughly 33% overhead.
            if (blob.size > 900_000) {
              finishReject(
                new Error("Видео слишком большое после сжатия. Выберите ролик до 8 секунд или с меньшим разрешением.")
              );
              return;
            }

            const reader = new FileReader();
            reader.onerror = () => finishReject(
              reader.error || new Error("Не удалось подготовить WebM.")
            );

            reader.onload = () => {
              if (settled) return;
              settled = true;
              const dataUrl = String(reader.result || "");

              cleanup();

              if (!/^data:video\/webm;base64,/i.test(dataUrl)) {
                reject(new Error("Получен некорректный WebM."));
                return;
              }

              resolve(dataUrl);
            };

            reader.readAsDataURL(blob);
          };

          // Start recording only after the source actually starts playing.
          await video.play();

          recorder.start(250);

          const draw = () => {
            if (settled || !recorder || recorder.state === "inactive") return;

            try {
              ctx.drawImage(video, 0, 0, width, height);
            } catch {
              finishReject(new Error("Не удалось нарисовать кадр WebM."));
              return;
            }

            raf = requestAnimationFrame(draw);
          };

          draw();

          const sourceDuration = Number.isFinite(video.duration)
            ? Math.max(0.5, video.duration)
            : 8;

          const duration = Math.min(8, sourceDuration);

          stopTimer = window.setTimeout(() => {
            if (!settled && recorder && recorder.state !== "inactive") {
              try { recorder.stop(); } catch {}
            }
          }, duration * 1000 + 300);
        } catch (error) {
          finishReject(error);
        }
      }, { once: true });

      document.body.appendChild(video);
      video.load();
    });
  }
  function imageFileToProfileWallpaper(file) {
    return new Promise((resolve, reject) => {
      const type = String(file?.type || "").toLowerCase();
      const rawWallpaperLimit = 32 * 1024 * 1024;
      if (!file) {
        reject(new Error("Выберите файл фона профиля."));
        return;
      }
      if (type.startsWith("audio/")) {
        reject(new Error("Фоном профиля нельзя использовать звук."));
        return;
      }

      if (/^video\/(mp4|webm|ogg|quicktime|x-m4v)$/i.test(type)) {
        if (file.size > rawWallpaperLimit) {
          reject(new Error("Исходное видео слишком большое. Максимум 32 МБ."));
          return;
        }
        transcodeProfileVideoToDataUrl(file).then(resolve, reject);
        return;
      }

      if (/^image\/(gif|svg\+xml)$/i.test(type)) {
        if (file.size > rawWallpaperLimit) {
          reject(new Error("Фон профиля слишком большой. Максимум 32 МБ."));
          return;
        }
        blobToDataUrl(file).then(resolve, reject);
        return;
      }

      if (!file.type?.startsWith("image/")) {
        reject(new Error("Выберите файл изображения или видео."));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(reader.error || new Error("Не удалось прочитать изображение."));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("Не удалось открыть изображение."));
        image.onload = () => {
          const maxSide = 1400;
          const scale = Math.min(1, maxSide / Math.max(image.width || 1, image.height || 1));
          const width = Math.max(1, Math.round((image.width || 1) * scale));
          const height = Math.max(1, Math.round((image.height || 1) * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Не удалось подготовить изображение."));
            return;
          }
          ctx.drawImage(image, 0, 0, width, height);
          let dataUrl = canvas.toDataURL("image/webp", 0.84);
          if (!dataUrl.startsWith("data:image/webp")) dataUrl = canvas.toDataURL("image/jpeg", 0.84);
          if (dataUrl.length > 2400000) dataUrl = canvas.toDataURL("image/jpeg", 0.72);
          resolve(dataUrl);
        };
        image.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleProfileWallpaperFile(file) {
    if (!file) return;
    const type = String(file.type || "").toLowerCase();
    if (type.startsWith("audio/")) {
      setStatus(el.appStatusBar, "Фоном профиля можно поставить изображение, GIF или видео, но не звук.", "error");
      return;
    }
    if (!type.startsWith("image/") && !type.startsWith("video/")) {
      setStatus(el.appStatusBar, "Обои профиля должны быть изображением.", "error");
      return;
    }
    setTransferIndicator(
        "Загрузка обоев",
        type.startsWith("video/") ? "Оптимизирую WebM для профиля..." : "Готовлю фон профиля...",
        28
      );
    try {
      const dataUrl = await imageFileToProfileWallpaper(file);
      setTransferIndicator("Загрузка обоев", "Сохраняю фон профиля...", 72);
      await saveProfileChanges({ wallpaperUrl: dataUrl });
      if (el.profileWallpaper) el.profileWallpaper.value = dataUrl;
      fillProfileEditorFromState();
      renderProfileHome();
      setStatus(el.appStatusBar, "Обои профиля обновлены.", "success");
    } finally {
      state.suppressTransferIndicator = false;
      clearTransferIndicator();
    }
  }

  function bindAvatarDropTarget(node, target) {
    if (!node) return;
    node.classList.add("avatar-drop-target");
    node.addEventListener("click", (event) => {
      event.stopPropagation();
      if (target.type === "activeChat" && !canManageChat(findChatById(state.activeChatId))) return;
      state.avatarUploadTarget = target;
      el.avatarFileInput?.click();
    });
    node.addEventListener("dragover", (event) => {
      event.preventDefault();
      node.classList.add("drag-over");
    });
    node.addEventListener("dragleave", () => node.classList.remove("drag-over"));
    node.addEventListener("drop", (event) => {
      event.preventDefault();
      node.classList.remove("drag-over");
      if (target.type === "activeChat" && !canManageChat(findChatById(state.activeChatId))) return;
      handleAvatarFile(event.dataTransfer?.files?.[0], target)
        .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
  }

  function refreshAvatarBindings() {
    const canEditProfileAvatar = Boolean(
      state.me &&
      el.profileHomeAvatar &&
      el.profileHomeAvatar.dataset.avatarEditable === "1" &&
      el.profileHome?.classList?.contains("is-own-profile")
    );
    if (!canEditProfileAvatar && el.profileHomeAvatar) {
      el.profileHomeAvatar.classList.remove("avatar-drop-target", "drag-over");
      delete el.profileHomeAvatar.dataset.avatarBound;
    }
    if (canEditProfileAvatar && !el.profileHomeAvatar.dataset.avatarBound) {
      el.profileHomeAvatar.dataset.avatarBound = "1";
      bindAvatarDropTarget(el.profileHomeAvatar, { type: "profile" });
    }
    const chat = findChatById(state.activeChatId);
    if (chat && canManageChat(chat) && el.chatAvatar && !el.chatAvatar.dataset.avatarBound) {
      el.chatAvatar.dataset.avatarBound = "1";
      bindAvatarDropTarget(el.chatAvatar, { type: "activeChat" });
    }
  }

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll("\"", "&quot;")
      .replaceAll("'", "&#39;");
  }

  function escapeRegExp(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightMessageText(text, query) {
    const source = String(text || "");
    const normalizedQuery = String(query || "").trim();
    if (!normalizedQuery) return escapeHtml(source);
    const pattern = new RegExp(`(${escapeRegExp(normalizedQuery)})`, "gi");
    return escapeHtml(source).replace(pattern, "<mark class=\"message-search-mark\">$1</mark>");
  }

  function createPrivateTextCanvas(text = "", options = {}) {
    const canvas = document.createElement("canvas");
    canvas.className = `private-text-canvas${options.caption ? " media-caption" : ""}`;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Зашифрованный текст показан на экране");

    const source = String(text || "");
    const rootStyle = getComputedStyle(document.documentElement);
    const fontSize = Number(options.fontSize || (window.innerWidth <= 768 ? 13 : 14));
    const fontFamily = rootStyle.getPropertyValue("--font-body").trim() || "Verdana, sans-serif";
    const color = options.mine
      ? (rootStyle.getPropertyValue("--accent-text").trim() || "#111")
      : (rootStyle.getPropertyValue("--text").trim() || "#e4e2d5");
    const maxWidth = Math.max(120, Math.min(window.innerWidth <= 768 ? window.innerWidth * 0.66 : 360, 420));
    const dpr = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
    const measure = document.createElement("canvas").getContext("2d");
    measure.font = `700 ${fontSize}px ${fontFamily}`;
    const paragraphs = source.split(/\n/);
    const lines = [];
    paragraphs.forEach((paragraph) => {
      const words = paragraph.split(/(\s+)/).filter(Boolean);
      let line = "";
      words.forEach((word) => {
        const next = `${line}${word}`;
        if (line && measure.measureText(next).width > maxWidth) {
          lines.push(line.trimEnd());
          line = word.trimStart();
        } else {
          line = next;
        }
      });
      lines.push(line || " ");
    });
    const lineHeight = Math.round(fontSize * 1.45);
    const width = Math.ceil(Math.min(maxWidth, Math.max(36, ...lines.map((line) => measure.measureText(line).width))) + 2);
    const height = Math.max(lineHeight, lines.length * lineHeight);
    canvas.width = Math.ceil(width * dpr);
    canvas.height = Math.ceil(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);
      ctx.font = `700 ${fontSize}px ${fontFamily}`;
      ctx.fillStyle = color;
      ctx.textBaseline = "top";
      lines.forEach((line, index) => ctx.fillText(line, 0, index * lineHeight));
    }
    return canvas;
  }

  function createPrivateRichText(text = "", entities = [], options = {}) {
    const normalizedEntities = (entities || [])
      .map((entity) => normalizeCustomEmojiEntity(entity))
      .filter((entity) => entity?.token && entity.dataUrl)
      .sort((a, b) => b.token.length - a.token.length);
    if (!normalizedEntities.length) return createPrivateTextCanvas(text, options);

    const root = document.createElement("span");
    root.className = `private-rich-text${options.caption ? " media-caption" : ""}${options.mine ? " mine" : ""}`;
    root.setAttribute("role", "img");
    root.setAttribute("aria-label", "Encrypted text with custom emoji");

    const source = String(text || "");
    let index = 0;
    const appendText = (value) => {
      if (!value) return;
      const span = document.createElement("span");
      span.className = "private-rich-text-fragment";
      span.textContent = value;
      root.appendChild(span);
    };

    while (index < source.length) {
      let matched = null;
      let matchedAt = -1;
      for (const entity of normalizedEntities) {
        const at = source.indexOf(entity.token, index);
        if (at < 0) continue;
        if (matchedAt < 0 || at < matchedAt) {
          matchedAt = at;
          matched = entity;
        }
      }
      if (!matched) {
        appendText(source.slice(index));
        break;
      }
      appendText(source.slice(index, matchedAt));
      const image = document.createElement("img");
      image.className = "inline-custom-emoji";
      image.src = matched.dataUrl;
      image.alt = matched.label || "emoji";
      image.title = matched.label || "emoji";
      image.decoding = "async";
      image.dataset.customEmojiToken = matched.token;
      image.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openSharedPackModal({ type: "emoji", emoji: matched });
      });
      root.appendChild(image);
      index = matchedAt + matched.token.length;
    }
    return root;
  }

  function resetChatSearch(chatId = 0) {
    state.chatSearch.chatId = Number(chatId || 0);
    state.chatSearch.query = "";
    state.chatSearch.resultIds = [];
    state.chatSearch.index = -1;
    state.chatSearch.open = false;
    if (el.chatSearchInput) el.chatSearchInput.value = "";
    renderChatSearchBar();
  }

  function renderChatSearchBar() {
    const activeChat = findChatById(state.activeChatId);
    const isVisible = Boolean(activeChat && state.activeTab === "chats" && state.chatSearch.open && Number(state.chatSearch.chatId || 0) === Number(activeChat.id));
    document.body.classList.toggle("chat-search-open", isVisible);
    el.chatSearchBtn?.classList.toggle("hidden", !activeChat);
    el.chatSearchBar?.classList.toggle("hidden", !isVisible);
    if (el.chatSearchCount) {
      const total = Number(state.chatSearch.resultIds?.length || 0);
      const current = total ? Number(state.chatSearch.index || 0) + 1 : 0;
      el.chatSearchCount.textContent = total ? `${current}/${total}` : "0";
    }
  }

  function ensureMessagePagingState() {
    if (!(state.messageLoadLimitsByChatId instanceof Map)) state.messageLoadLimitsByChatId = new Map();
    if (!(state.messageHistoryDoneByChatId instanceof Set)) state.messageHistoryDoneByChatId = new Set();
    if (!(state.messageHistoryLoadingByChatId instanceof Set)) state.messageHistoryLoadingByChatId = new Set();
    if (!(state.messageOldestIdByChatId instanceof Map)) state.messageOldestIdByChatId = new Map();
    if (!Number.isFinite(Number(state.activeChatLoadToken || 0))) state.activeChatLoadToken = 0;
  }

  function abortActiveChatLoad(exceptChatId = 0) {
    const controller = state.activeChatLoadController || null;
    const controllerChatId = Number(state.activeChatLoadChatId || 0);
    if (!controller || controller.signal?.aborted || (exceptChatId && controllerChatId === Number(exceptChatId))) return;
    try { controller.abort(); } catch {}
  }

  function beginActiveChatLoad(chatId) {
    ensureMessagePagingState();
    const normalizedChatId = Number(chatId || 0);
    abortActiveChatLoad(normalizedChatId);
    const controller = new AbortController();
    const token = Number(state.activeChatLoadToken || 0) + 1;
    state.activeChatLoadToken = token;
    state.activeChatLoadChatId = normalizedChatId;
    state.activeChatLoadController = controller;
    return { token, signal: controller.signal };
  }

  function finishActiveChatLoad(token) {
    if (Number(state.activeChatLoadToken || 0) !== Number(token || 0)) return;
    state.activeChatLoadController = null;
    state.activeChatLoadChatId = 0;
  }

  function isActiveChatLoadCurrent(chatId, token) {
    return Number(state.activeChatId || 0) === Number(chatId || 0)
      && Number(state.activeChatLoadToken || 0) === Number(token || 0)
      && !state.activeChatLoadController?.signal?.aborted;
  }

  function isMessageLoadAbortError(error) {
    const message = String(error?.message || error || "");
    return error?.name === "AbortError"
      || message === "MESSAGE_LOAD_ABORTED"
      || (message === "REQUEST_TIMEOUT" && state.activeChatLoadController?.signal?.aborted);
  }

  function assertMessageLoadNotAborted(signal) {
    if (signal?.aborted) throw new Error("MESSAGE_LOAD_ABORTED");
  }

  function clearSequentialMessageRender() {
    (state.sequentialMessageRenderTimers || []).forEach((timerId) => window.clearTimeout(timerId));
    state.sequentialMessageRenderTimers = [];
    state.sequentialMessageRenderToken = Number(state.sequentialMessageRenderToken || 0) + 1;
    el.messages?.classList.remove("messages-sequential-render");
  }

  function requestSequentialMessageRender(chatId) {
    state.sequentialMessageRenderChatId = 0;
  }

  function consumeSequentialMessageRender(chatId, messages = []) {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId || Number(state.sequentialMessageRenderChatId || 0) !== normalizedChatId) return false;
    state.sequentialMessageRenderChatId = 0;
    return messages.length > 1 && !state.preserveMessageScroll;
  }

  function getMessageLoadLimit(chatId) {
    ensureMessagePagingState();
    return Number(state.messageLoadLimitsByChatId.get(Number(chatId)) || INITIAL_MESSAGE_LIMIT);
  }

  function setMessageLoadLimit(chatId, limit) {
    ensureMessagePagingState();
    const normalizedChatId = Number(chatId || 0);
    const nextLimit = Math.max(INITIAL_MESSAGE_LIMIT, Math.min(1000, Number(limit || INITIAL_MESSAGE_LIMIT)));
    state.messageLoadLimitsByChatId.set(normalizedChatId, nextLimit);
    state.messageHistoryDoneByChatId.delete(normalizedChatId);
    return nextLimit;
  }

  async function loadMessagesWithLimit(chatId, limit = INITIAL_MESSAGE_LIMIT) {
    const normalizedChatId = Number(chatId || 0);
    const normalizedLimit = Math.max(1, Math.min(1000, Number(limit || INITIAL_MESSAGE_LIMIT)));
    const payload = await api(`/api/chats/${normalizedChatId}/messages?limit=${normalizedLimit}`);
    const resolved = [];
    for (const message of payload.messages || []) {
      if (message.kind === "system" || message.kind === "plain") {
        resolved.push(message);
        continue;
      }
      try {
        resolved.push(await decryptMessage(message));
      } catch (error) {
        resolved.push(buildUnavailableEncryptedMessage(message, error));
      }
    }
    state.messagesByChatId.set(normalizedChatId, resolved);
    ensureMessagePagingState();
    if ((payload.messages || []).length < normalizedLimit) state.messageHistoryDoneByChatId.add(normalizedChatId);
    else state.messageHistoryDoneByChatId.delete(normalizedChatId);
  }

  function expandCompactMessage(row) {
    if (!Array.isArray(row)) return row;
    return {
      id: Number(row[0]),
      kind: row[1] || "text",
      chatId: Number(row[2]),
      senderId: Number(row[3] || 0),
      createdAt: Number(row[4] || 0),
      text: row[5] ?? undefined,
      ciphertext: row[6] ?? undefined,
      iv: row[7] ?? undefined,
      wrappedKey: row[8] ?? undefined,
      recipientId: row[9] ?? undefined,
      isSeen: row[10] ?? undefined,
      replyToMessageId: row[11] ?? null,
      forwardedFromChatId: row[12] ?? null,
      forwardedFromMessageId: row[13] ?? null,
      forwardedFromUserId: row[14] ?? null,
      reactions: row[15] || [],
      editedAt: row[16] ?? null,
      systemAction: row[17] ?? null,
      plainPreview: row[18] ?? undefined,
      clientTempId: row[19] ?? null
    };
  }

  function normalizeMessagesPagePayload(payload = {}) {
    const messages = Array.isArray(payload.m)
      ? payload.m.map(expandCompactMessage)
      : (payload.messages || []);
    return {
      messages,
      hasMore: Boolean(payload.h ?? payload.hasMore),
      oldestId: Number(payload.o || payload.oldestId || messages[0]?.id || 0),
      newestId: Number(payload.n || payload.newestId || messages[messages.length - 1]?.id || 0)
    };
  }

  function ensureDecryptCache() {
    if (!(state.decryptedMessageCache instanceof Map)) state.decryptedMessageCache = new Map();
    return state.decryptedMessageCache;
  }

  function getEncryptedMessageCacheKey(message = {}) {
    const id = Number(message.id || 0);
    if (!id || message.kind === "system" || message.kind === "plain") return "";
    const cipher = String(message.ciphertext || "");
    const iv = String(message.iv || "");
    const wrapped = String(message.wrappedKey || "");
    return [
      id,
      Number(message.editedAt || 0),
      cipher.length,
      cipher.slice(0, 16),
      cipher.slice(-16),
      iv,
      wrapped.slice(0, 16)
    ].join("|");
  }

  function cloneMessageForCache(message = {}) {
    return {
      ...message,
      reactions: Array.isArray(message.reactions) ? message.reactions.map((reaction) => ({ ...reaction })) : message.reactions,
      media: message.media && typeof message.media === "object" ? { ...message.media } : message.media
    };
  }

  function buildUnavailableEncryptedMessage(message = {}, error = null) {
    const code = String(error?.code || error?.message || "");
    const preview = String(message.plainPreview || "").trim();
    const missingKey = code === "MESSAGE_KEY_MISSING" || !String(message.wrappedKey || "").trim();
    return {
      ...message,
      decryptError: missingKey ? "key_missing" : "decrypt_failed",
      text: preview || (missingKey
        ? "[нет ключа для этого сообщения]"
        : "[не удалось расшифровать сообщение]")
    };
  }

  async function decryptMessagesBatch(messages = []) {
    const resolved = [];
    const cache = ensureDecryptCache();
    for (const message of messages) {
      if (message.kind === "system" || message.kind === "plain") {
        resolved.push(message);
        continue;
      }
      const cacheKey = getEncryptedMessageCacheKey(message);
      if (cacheKey && cache.has(cacheKey)) {
        resolved.push({
          ...cloneMessageForCache(cache.get(cacheKey)),
          reactions: message.reactions || cache.get(cacheKey)?.reactions || [],
          isSeen: message.isSeen ?? cache.get(cacheKey)?.isSeen ?? null,
          plainPreview: message.plainPreview ?? cache.get(cacheKey)?.plainPreview ?? "",
          clientTempId: message.clientTempId || cache.get(cacheKey)?.clientTempId || null
        });
        continue;
      }
      try {
        const decrypted = await decryptMessage(message);
        if (cacheKey) {
          cache.set(cacheKey, cloneMessageForCache(decrypted));
          if (cache.size > DECRYPT_CACHE_LIMIT) {
            const overflow = cache.size - DECRYPT_CACHE_LIMIT;
            let removed = 0;
            for (const key of cache.keys()) {
              cache.delete(key);
              removed += 1;
              if (removed >= overflow) break;
            }
          }
        }
        resolved.push(decrypted);
      } catch (error) {
        resolved.push(buildUnavailableEncryptedMessage(message, error));
      }
    }
    return resolved;
  }

  function getMessageNumericId(message) {
    const id = Number(message?.id || 0);
    return Number.isFinite(id) && id > 0 ? id : 0;
  }

  function getMessageTempId(message) {
    return String(message?.clientTempId || message?.localTempId || "").trim();
  }

  function compareMessagesForTimeline(a, b) {
    const aId = getMessageNumericId(a);
    const bId = getMessageNumericId(b);
    if (aId && bId) return aId - bId;
    const aTime = Number(a?.createdAt || 0);
    const bTime = Number(b?.createdAt || 0);
    if (aTime !== bTime) return aTime - bTime;
    if (aId && !bId) return -1;
    if (!aId && bId) return 1;
    return getMessageTempId(a).localeCompare(getMessageTempId(b));
  }

  function isLocalPendingMessage(message) {
    return !getMessageNumericId(message) && Boolean(getMessageTempId(message));
  }

  function messagesLikelySameLocalEcho(localMessage, serverMessage) {
    if (!isLocalPendingMessage(localMessage) || !getMessageNumericId(serverMessage)) return false;
    if (Number(localMessage.chatId || 0) !== Number(serverMessage.chatId || 0)) return false;
    if (Number(localMessage.senderId || 0) !== Number(serverMessage.senderId || 0)) return false;
    const localPreview = String(localMessage.text || localMessage.plainPreview || "").trim();
    const serverPreview = String(serverMessage.text || serverMessage.plainPreview || "").trim();
    const localMedia = String(localMessage.mediaType || localMessage.media?.type || "");
    const serverMedia = String(serverMessage.mediaType || serverMessage.media?.type || "");
    const sameBody = localPreview && serverPreview && localPreview === serverPreview;
    const sameMedia = localMedia && serverMedia && localMedia === serverMedia;
    const closeInTime = Math.abs(Number(localMessage.createdAt || 0) - Number(serverMessage.createdAt || 0)) < 180000;
    return closeInTime && (sameBody || sameMedia);
  }

  function mergeMessagesById(current = [], incoming = []) {
    const byId = new Map();
    const byTempId = new Map();
    const loose = [];

    [...current, ...incoming].forEach((message) => {
      if (!message) return;
      const id = getMessageNumericId(message);
      const tempId = getMessageTempId(message);
      if (id) {
        const previous = byId.get(id) || {};
        byId.set(id, {
          ...previous,
          ...message,
          localOnly: false,
          deliveryState: message.deliveryState || previous.deliveryState || "sent"
        });
        if (tempId) byTempId.delete(tempId);
        return;
      }
      if (tempId) {
        byTempId.set(tempId, { ...(byTempId.get(tempId) || {}), ...message });
        return;
      }
      loose.push(message);
    });

    for (const message of byId.values()) {
      const tempId = getMessageTempId(message);
      if (tempId) byTempId.delete(tempId);
      for (const [localTempId, localMessage] of byTempId.entries()) {
        if (messagesLikelySameLocalEcho(localMessage, message)) byTempId.delete(localTempId);
      }
    }

    const preferDuplicateTempMessage = (left, right) => {
      const leftId = getMessageNumericId(left);
      const rightId = getMessageNumericId(right);
      if (rightId && !leftId) return right;
      if (leftId && !rightId) return left;
      if (leftId && rightId && rightId < leftId) return right;
      return left;
    };
    const deduped = [];
    const tempIndex = new Map();
    [...byId.values(), ...byTempId.values(), ...loose]
      .sort(compareMessagesForTimeline)
      .forEach((message) => {
        const tempId = getMessageTempId(message);
        if (!tempId) {
          deduped.push(message);
          return;
        }
        if (!tempIndex.has(tempId)) {
          tempIndex.set(tempId, deduped.length);
          deduped.push(message);
          return;
        }
        const index = tempIndex.get(tempId);
        deduped[index] = preferDuplicateTempMessage(deduped[index], message);
      });
    return deduped.sort(compareMessagesForTimeline);
  }

  async function loadMessagesPage(chatId, { limit = INITIAL_MESSAGE_LIMIT, beforeId = 0, afterId = 0, replace = false, signal = null } = {}) {
    const normalizedChatId = Number(chatId || 0);
    const normalizedLimit = Math.max(1, Math.min(MESSAGE_FULL_LOAD_LIMIT, Number(limit || INITIAL_MESSAGE_LIMIT)));
    const params = new URLSearchParams({ limit: String(normalizedLimit), compact: "1" });
    if (Number(beforeId || 0) > 0) params.set("beforeId", String(Number(beforeId)));
    if (Number(afterId || 0) > 0) params.set("afterId", String(Number(afterId)));
    assertMessageLoadNotAborted(signal);
    const payload = normalizeMessagesPagePayload(await api(`/api/chats/${normalizedChatId}/messages?${params.toString()}`, { signal }));
    assertMessageLoadNotAborted(signal);
    const resolved = await decryptMessagesBatch(payload.messages);
    assertMessageLoadNotAborted(signal);
    const currentMessages = state.messagesByChatId.get(normalizedChatId) || [];
    const nextMessages = replace
      ? mergeMessagesById(currentMessages.filter(isLocalPendingMessage), resolved)
      : mergeMessagesById(currentMessages, resolved);
    state.messagesByChatId.set(normalizedChatId, nextMessages);
    ensureMessagePagingState();
    const oldestId = Number(nextMessages[0]?.id || payload.oldestId || 0);
    if (oldestId) state.messageOldestIdByChatId.set(normalizedChatId, oldestId);
    if (Number(afterId || 0) <= 0) {
      if (!payload.hasMore || resolved.length < normalizedLimit) state.messageHistoryDoneByChatId.add(normalizedChatId);
      else state.messageHistoryDoneByChatId.delete(normalizedChatId);
    }
    return payload;
  }

  async function loadAllMessagesForChat(chatId) {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId) return;
    ensureMessagePagingState();
    state.messagesByChatId.set(normalizedChatId, []);
    state.messageHistoryDoneByChatId.delete(normalizedChatId);
    state.messageHistoryLoadingByChatId.add(normalizedChatId);
    let beforeId = 0;
    let loadedCount = 0;
    let safety = 0;
    try {
      while (safety < 20 && loadedCount < MESSAGE_FULL_LOAD_MAX) {
        const payload = await loadMessagesPage(normalizedChatId, {
          limit: MESSAGE_FULL_LOAD_LIMIT,
          beforeId,
          replace: safety === 0
        });
        const loaded = state.messagesByChatId.get(normalizedChatId) || [];
        loadedCount = loaded.length;
        beforeId = Number(payload.oldestId || loaded[0]?.id || 0);
        safety += 1;
        if (!payload.hasMore || !beforeId) break;
      }
      state.messageHistoryDoneByChatId.add(normalizedChatId);
    } finally {
      state.messageHistoryLoadingByChatId.delete(normalizedChatId);
    }
  }

  loadMessages = async function loadMessages(chatId, options = {}) {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId) return;
    ensureMessagePagingState();
    const signal = options?.signal || null;
    assertMessageLoadNotAborted(signal);
    const cachedMessages = state.messagesByChatId.get(normalizedChatId) || [];
    const cachedNewestId = Number(cachedMessages[cachedMessages.length - 1]?.id || 0);
    state.messageHistoryLoadingByChatId.add(normalizedChatId);
    try {
      if (cachedNewestId > 0 && cachedMessages.length) {
        const cachedOldestId = Number(cachedMessages[0]?.id || 0);
        if (cachedOldestId) state.messageOldestIdByChatId.set(normalizedChatId, cachedOldestId);
        await loadMessagesPage(normalizedChatId, {
          limit: INITIAL_MESSAGE_LIMIT,
          afterId: cachedNewestId,
          replace: false,
          signal
        });
      } else {
        await loadMessagesPage(normalizedChatId, {
          limit: getMessageLoadLimit(normalizedChatId),
          beforeId: 0,
          replace: true,
          signal
        });
      }
    } finally {
      state.messageHistoryLoadingByChatId.delete(normalizedChatId);
      if (!signal?.aborted) clearSequentialMessageRender();
    }
  };

  async function loadOneOlderMessage(chatId) {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId) return;
    ensureMessagePagingState();
    if (state.messageHistoryDoneByChatId.has(normalizedChatId) || state.messageHistoryLoadingByChatId.has(normalizedChatId)) return;
    const beforeHeight = Number(el.messages?.scrollHeight || 0);
    const beforeTop = Number(el.messages?.scrollTop || 0);
    const beforeId = Number(state.messageOldestIdByChatId.get(normalizedChatId) || (state.messagesByChatId.get(normalizedChatId) || [])[0]?.id || 0);
    if (!beforeId) return;
    const currentCount = (state.messagesByChatId.get(normalizedChatId) || []).length;
    state.messageHistoryLoadingByChatId.add(normalizedChatId);
    try {
      await loadMessagesPage(normalizedChatId, {
        limit: MESSAGE_HISTORY_STEP,
        beforeId,
        replace: false
      });
      state.messageLoadLimitsByChatId.set(normalizedChatId, currentCount + MESSAGE_HISTORY_STEP);
      state.preserveMessageScroll = { chatId: normalizedChatId, beforeHeight, beforeTop };
      renderMessages(normalizedChatId);
      window.requestAnimationFrame(() => {
        if (!el.messages) {
          state.preserveMessageScroll = null;
          return;
        }
        const afterHeight = Number(el.messages.scrollHeight || 0);
        el.messages.scrollTop = Math.max(0, afterHeight - beforeHeight + beforeTop);
        state.preserveMessageScroll = null;
      });
    } finally {
      state.messageHistoryLoadingByChatId.delete(normalizedChatId);
    }
  }

  function scheduleOlderMessagesLoad(chatId) {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId || state.messageHistoryOlderLoadScheduled) return;
    const now = Date.now();
    const lastLoadAt = Number(state.messageHistoryOlderLoadAt || 0);
    const delay = Math.max(0, 180 - (now - lastLoadAt));
    state.messageHistoryOlderLoadScheduled = true;
    window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        state.messageHistoryOlderLoadScheduled = false;
        if (!el.messages || Number(state.activeChatId || 0) !== normalizedChatId || state.activeTab !== "chats") return;
        if (Number(el.messages.scrollTop || 0) >= 260) return;
        state.messageHistoryOlderLoadAt = Date.now();
        loadOneOlderMessage(normalizedChatId).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      });
    }, delay);
  }

  async function ensureSearchCorpus(chatId) {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId) return;
    if (!(state.chatSearch.expandedChatIds instanceof Set)) state.chatSearch.expandedChatIds = new Set();
    if (state.chatSearch.expandedChatIds.has(normalizedChatId)) return;
    ensureMessagePagingState();
    let safety = 0;
    while (!state.messageHistoryDoneByChatId.has(normalizedChatId) && safety < 10) {
      const loaded = state.messagesByChatId.get(normalizedChatId) || [];
      const beforeId = Number(state.messageOldestIdByChatId.get(normalizedChatId) || loaded[0]?.id || 0);
      if (!beforeId && loaded.length) break;
      await loadMessagesPage(normalizedChatId, {
        limit: 100,
        beforeId,
        replace: !loaded.length
      });
      safety += 1;
      if ((state.messagesByChatId.get(normalizedChatId) || []).length >= 1000) break;
    }
    state.chatSearch.expandedChatIds.add(normalizedChatId);
  }

  function getSearchMatches(chatId, query) {
    const normalizedQuery = String(query || "").trim().toLowerCase();
    if (!normalizedQuery) return [];
    const messages = state.messagesByChatId.get(Number(chatId)) || [];
    return messages
      .filter((message) => getMessageNumericId(message) && String(message.text || "").toLowerCase().includes(normalizedQuery))
      .map((message) => getMessageNumericId(message));
  }

  function goToSearchResult(nextIndex) {
    const total = Number(state.chatSearch.resultIds?.length || 0);
    if (!total) {
      state.chatSearch.index = -1;
      renderChatSearchBar();
      renderMessages(state.activeChatId);
      return;
    }
    let index = Number(nextIndex || 0);
    if (index < 0) index = total - 1;
    if (index >= total) index = 0;
    state.chatSearch.index = index;
    const messageId = state.chatSearch.resultIds[index];
    if (messageId) {
      clearSelectedMessage();
      scrollToMessage(messageId);
    }
    renderChatSearchBar();
    renderMessages(state.activeChatId);
  }

  async function handleChatSearchInput() {
    const chatId = Number(state.activeChatId || 0);
    if (!chatId) return;
    state.chatSearch.chatId = chatId;
    state.chatSearch.query = String(el.chatSearchInput?.value || "").trim();
    if (!state.chatSearch.query) {
      state.chatSearch.resultIds = [];
      state.chatSearch.index = -1;
      renderChatSearchBar();
      renderMessages(chatId);
      return;
    }
    await ensureSearchCorpus(chatId);
    state.chatSearch.resultIds = getSearchMatches(chatId, state.chatSearch.query);
    state.chatSearch.index = state.chatSearch.resultIds.length ? 0 : -1;
    renderChatSearchBar();
    renderMessages(chatId);
    if (state.chatSearch.resultIds.length) scrollToMessage(state.chatSearch.resultIds[0]);
  }

  function canPinMessage(chat, message = null) {
    if (!chat || !message || message.kind === "system") return false;
    if (chat.type === "channel") return isChatAdminLocal(chat);
    return true;
  }

  function isMessagePinned(chatId, messageId) {
    return getPinnedMessageIds(chatId).includes(Number(messageId || 0));
  }

  function getPinnedMessageIds(chatId) {
    const ids = [];
    const prefs = getChatPrefs(chatId);
    const localIds = Array.isArray(prefs.pinnedMessageIds) ? prefs.pinnedMessageIds : [];
    const hiddenLegacyIds = Array.isArray(prefs.unpinnedLegacyPinnedMessageIds)
      ? prefs.unpinnedLegacyPinnedMessageIds.map((id) => Number(id || 0)).filter(Boolean)
      : [];
    localIds.forEach((id) => {
      const normalized = Number(id || 0);
      if (normalized && !ids.includes(normalized)) ids.push(normalized);
    });
    const chat = findChatById(chatId);
    const legacyId = Number(chat?.pinnedMessageId || 0);
    if (legacyId && !hiddenLegacyIds.includes(legacyId) && !ids.includes(legacyId)) ids.push(legacyId);
    return ids;
  }

  function setPinnedMessageIds(chatId, ids) {
    const normalized = Array.from(new Set((ids || [])
      .map((id) => Number(id || 0))
      .filter(Boolean)))
      .slice(0, 12);
    setChatPrefs(chatId, { pinnedMessageIds: normalized });
    return normalized;
  }

  function getForwardSourceLabel(message) {
    if (!message) return "Переслано";
    if (Number(message.senderId || 0) === Number(state.me?.id || 0)) return "Вы";
    return displayName(getUserLikeById(message.senderId));
  }

  function getPinnedMessage(chat) {
    return getPinnedMessages(chat)[0] || null;
  }

  function getPinnedMessages(chat) {
    if (!chat) return [];
    return getPinnedMessageIds(chat.id)
      .map((id) => findMessageInChat(chat.id, id))
      .filter(Boolean);
  }

  function getPinnedPreviewText(message) {
    if (!message) return "Без текста";
    const type = message.mediaType || message.media?.type || "";
    if (type === "voice") return "Голосовое сообщение";
    if (type === "audio") return "Аудио";
    if (type === "video_note") return "Кружок";
    if (type === "video") return getMessageTextPreview(message) || "Видео";
    if (type === "image") return getMessageTextPreview(message) || "Фото";
    if (message.media?.dataUrl) return message.media?.name || "Файл";
    return getMessageTextPreview(message) || "Без текста";
  }

  function createPinnedThumb(message) {
    const type = message?.mediaType || message?.media?.type || "";
    if (!message?.media?.dataUrl || !["image", "video", "video_note"].includes(type)) return null;
    if (type === "image") {
      tagMediaAccess(message.media, message.chatId || state.activeChatId);
      return createSecureImageCanvas(message.media, "pinned-chip-thumb", {
        fixedSize: 76,
        alt: "Превью"
      });
    }
    const video = document.createElement("video");
    video.className = `pinned-chip-thumb${type === "video_note" ? " round" : ""}`;
    tagMediaAccess(message.media, message.chatId || state.activeChatId);
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("aria-label", type === "video_note" ? "Кружок" : "Видео");
    return video;
  }

  function clearSelectedMessage() {
    state.selectedMessageId = null;
    state.selectedMessageChatId = null;
  }

  function getMultiSelectedMessageIds(chatId = state.activeChatId) {
    ensureMessengerMetaState();
    const normalizedChatId = Number(chatId || 0);
    if (!state.multiSelectedMessageIdsByChatId.has(normalizedChatId)) {
      state.multiSelectedMessageIdsByChatId.set(normalizedChatId, new Set());
    }
    return state.multiSelectedMessageIdsByChatId.get(normalizedChatId);
  }

  function isMessageMultiSelected(chatId, messageId) {
    return getMultiSelectedMessageIds(chatId).has(Number(messageId || 0));
  }

  function getMultiSelectedMessages(chatId = state.activeChatId) {
    const normalizedChatId = Number(chatId || 0);
    const selected = getMultiSelectedMessageIds(normalizedChatId);
    const messages = state.messagesByChatId.get(normalizedChatId) || [];
    return messages.filter((message) => selected.has(getMessageNumericId(message)));
  }

  function ensureMultiSelectBar() {
    if (el.multiSelectBar) return el.multiSelectBar;
    const bar = document.createElement("div");
    bar.className = "chat-multi-select-bar hidden";
    bar.innerHTML = `
      <strong data-multi-count>0 выбрано</strong>
      <div class="chat-multi-select-actions">
        <button type="button" data-multi-forward>Переслать</button>
        <button type="button" data-multi-delete>Удалить</button>
        <button type="button" data-multi-cancel>Отмена</button>
      </div>
    `;
    document.body.appendChild(bar);
    el.multiSelectBar = bar;
    el.multiSelectCount = bar.querySelector("[data-multi-count]");
    bar.querySelector("[data-multi-forward]")?.addEventListener("click", () => {
      const chatId = Number(state.activeChatId || 0);
      const ids = getMultiSelectedMessages(chatId).map((message) => getMessageNumericId(message)).filter(Boolean);
      openForwardModalForMessages(chatId, ids);
    });
    bar.querySelector("[data-multi-delete]")?.addEventListener("click", () => {
      deleteMultiSelectedMessages().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    bar.querySelector("[data-multi-cancel]")?.addEventListener("click", () => clearMultiSelectedMessages());
    return bar;
  }

  function renderMultiSelectBar() {
    const chatId = Number(state.activeChatId || 0);
    const count = getMultiSelectedMessageIds(chatId).size;
    const bar = ensureMultiSelectBar();
    bar.classList.toggle("hidden", count <= 0 || state.activeTab !== "chats");
    if (el.multiSelectCount) el.multiSelectCount.textContent = `${count} выбрано`;
  }

  function clearMultiSelectedMessages(chatId = state.activeChatId) {
    const normalizedChatId = Number(chatId || 0);
    if (normalizedChatId) state.multiSelectedMessageIdsByChatId.set(normalizedChatId, new Set());
    renderMultiSelectBar();
    if (normalizedChatId && Number(state.activeChatId || 0) === normalizedChatId && state.activeTab === "chats") {
      renderMessages(normalizedChatId);
    }
  }

  function toggleMultiSelectedMessage(chatId, messageId) {
    const normalizedChatId = Number(chatId || 0);
    const normalizedMessageId = Number(messageId || 0);
    if (!normalizedChatId || !normalizedMessageId) return;
    const selected = getMultiSelectedMessageIds(normalizedChatId);
    if (selected.has(normalizedMessageId)) selected.delete(normalizedMessageId);
    else selected.add(normalizedMessageId);
    clearSelectedMessage();
    renderMultiSelectBar();
  }

  async function deleteMultiSelectedMessages() {
    const chatId = Number(state.activeChatId || 0);
    const selected = getMultiSelectedMessages(chatId);
    const ownMessages = selected.filter((message) => Number(message.senderId || 0) === Number(state.me?.id || 0));
    if (!ownMessages.length) {
      setStatus(el.appStatusBar, "Можно удалить только свои сообщения.", "error");
      return;
    }
    for (const message of ownMessages) {
      await deleteMessageInChat(chatId, message.id).catch(() => {});
    }
    clearMultiSelectedMessages(chatId);
    renderMessages(chatId);
    renderChatList();
  }

  function getEditingMessage(chatId) {
    if (!state.editMessageRef) return null;
    if (Number(state.editMessageRef.chatId || 0) !== Number(chatId || 0)) return null;
    return findMessageInChat(chatId, state.editMessageRef.messageId);
  }

  function renderEditBar() {
    const chatId = Number(state.activeChatId || 0);
    const message = getEditingMessage(chatId);
    if (!message) {
      state.editMessageRef = null;
      el.editBar?.classList.add("hidden");
      if (el.editBarText) el.editBarText.textContent = "";
      return;
    }
    if (el.editBarText) el.editBarText.textContent = getMessageTextPreview(message) || "Без текста";
    el.editBar?.classList.remove("hidden");
  }

  function cancelEditMessage() {
    if (!state.editMessageRef) return;
    state.editMessageRef = null;
    el.textInput.value = "";
    updateRichComposerPreview();
    renderEditBar();
  }

  function cancelActiveChatTransientActions(chatId = state.activeChatId) {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId || state.activeTab !== "chats") return false;
    let changed = false;
    if (state.replyTarget && Number(state.replyTarget.chatId || 0) === normalizedChatId) {
      clearReplyTarget(normalizedChatId);
      changed = true;
    }
    if (state.editMessageRef && Number(state.editMessageRef.chatId || 0) === normalizedChatId) {
      cancelEditMessage();
      changed = true;
    }
    if (Number(state.selectedMessageChatId || 0) === normalizedChatId && Number(state.selectedMessageId || 0)) {
      clearSelectedMessage();
      renderMessages(normalizedChatId);
      changed = true;
    }
    if (getMultiSelectedMessageIds(normalizedChatId).size > 0) {
      state.multiSelectedMessageIdsByChatId.set(normalizedChatId, new Set());
      renderMultiSelectBar();
      renderMessages(normalizedChatId);
      changed = true;
    }
    closeMessageContextMenu();
    closeChatContextMenu();
    renderReplyBar();
    renderEditBar();
    return changed;
  }

  function startEditingMessage(chatId, messageId) {
    const message = findMessageInChat(chatId, messageId);
    if (!message || message.kind === "system") return;
    if (Number(message.senderId || 0) !== Number(state.me?.id || 0)) return;
    state.editMessageRef = {
      chatId: Number(chatId),
      messageId: Number(messageId)
    };
    clearReplyTarget(chatId);
    el.textInput.value = String(message.text || "");
    updateRichComposerPreview();
    renderEditBar();
    el.textInput?.focus();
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
    const normalizedMessageId = Number(messageId || 0);
    const node = el.messages?.querySelector(`[data-message-id="${normalizedMessageId}"], [data-real-message-id="${normalizedMessageId}"]`);
    if (!node) {
      const chatId = Number(state.activeChatId || 0);
      const messages = state.messagesByChatId.get(chatId) || [];
      const index = messages.findIndex((message) => Number(message.id || 0) === normalizedMessageId);
      if (ENABLE_MESSAGE_VIRTUALIZATION && index >= 0 && el.messages && messages.length > MESSAGE_VIRTUAL_THRESHOLD) {
        el.messages.scrollTop = Math.max(0, index * getMessageVirtualAverage(chatId) - Number(el.messages.clientHeight || 0) / 2);
        state.virtualMessageScrollRender = true;
        renderMessages(chatId);
        window.requestAnimationFrame(() => scrollToMessage(messageId));
      }
      return;
    }
    if (el.messages) {
      const containerRect = el.messages.getBoundingClientRect();
      const nodeRect = node.getBoundingClientRect();
      const targetTop = Number(el.messages.scrollTop || 0)
        + (nodeRect.top - containerRect.top)
        - Math.max(24, (Number(el.messages.clientHeight || 0) - nodeRect.height) / 2);
      animateMessagesScrollTo(targetTop, { duration: 340 });
    } else {
      node.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    node.classList.add("active");
    window.setTimeout(() => {
      if (Number(state.selectedMessageId || 0) !== Number(messageId || 0)) {
        node.classList.remove("active");
      }
    }, 1400);
  }

  async function jumpToMessageInChat(chatId, messageId) {
    const normalizedChatId = Number(chatId || 0);
    const normalizedMessageId = Number(messageId || 0);
    if (!normalizedChatId || !normalizedMessageId) return;
    if (Number(state.activeChatId || 0) !== normalizedChatId) return;
    let messages = state.messagesByChatId.get(normalizedChatId) || [];
    let found = messages.some((message) => getMessageNumericId(message) === normalizedMessageId);
    let safety = 0;
    ensureMessagePagingState();
    while (!found && !state.messageHistoryDoneByChatId.has(normalizedChatId) && safety < 12) {
      const beforeId = Number(state.messageOldestIdByChatId.get(normalizedChatId) || messages[0]?.id || 0);
      if (!beforeId) break;
      await loadMessagesPage(normalizedChatId, {
        limit: 80,
        beforeId,
        replace: false
      });
      messages = state.messagesByChatId.get(normalizedChatId) || [];
      found = messages.some((message) => getMessageNumericId(message) === normalizedMessageId);
      safety += 1;
    }
    if (!found) {
      setStatus(el.appStatusBar, "Сообщение пока не найдено в загруженной истории.", "error");
      return;
    }
    state.preserveMessageScroll = null;
    renderMessages(normalizedChatId);
    window.requestAnimationFrame(() => {
      scrollToMessage(normalizedMessageId);
    });
  }

  function renderPinnedBar(chat = null) {
    const activeChat = chat || findChatById(state.activeChatId);
    const pinnedMessages = getPinnedMessages(activeChat);
    if (!activeChat || !pinnedMessages.length || state.activeTab !== "chats") {
      el.pinnedBar?.classList.add("hidden");
      if (el.pinnedBarText) el.pinnedBarText.innerHTML = "";
      el.pinnedBarClearBtn?.classList.add("hidden");
      return;
    }

    if (el.pinnedBarText) {
      el.pinnedBarText.innerHTML = "";
      const stack = document.createElement("div");
      stack.className = "pinned-stack";
      pinnedMessages.forEach((message, index) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "pinned-chip";
        chip.dataset.pinnedMessageId = String(message.id);

        const thumb = createPinnedThumb(message);
        if (thumb) chip.appendChild(thumb);

        const body = document.createElement("span");
        body.className = "pinned-chip-body";
        const title = document.createElement("strong");
        title.textContent = index === 0 ? "Закреплено" : `Закреп ${index + 1}`;
        const text = document.createElement("span");
        text.textContent = getPinnedPreviewText(message);
        body.append(title, text);
        chip.appendChild(body);
        chip.addEventListener("click", (event) => {
          event.stopPropagation();
          toggleSelectedMessage(activeChat.id, message.id);
          renderMessages(activeChat.id);
          scrollToMessage(message.id);
        });
        stack.appendChild(chip);
      });
      el.pinnedBarText.appendChild(stack);
    }
    el.pinnedBar?.classList.remove("hidden");
    el.pinnedBarClearBtn?.classList.toggle("hidden", !canPinMessage(activeChat, pinnedMessages[0]));
  }

  async function toggleReaction(chatId, messageId, emoji) {
    const payload = await api(`/api/chats/${chatId}/messages/${messageId}/reaction`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji })
    });
    return payload.message || null;
  }

  function closeForwardModal() {
    state.forwardMessageRef = null;
    state.forwardMessageRefs = [];
    if (el.forwardPreviewText) el.forwardPreviewText.textContent = "";
    if (el.forwardTargets) el.forwardTargets.innerHTML = "";
    closeModal(el.forwardModal);
  }

  function getForwardTargetProfile(chat) {
    if (!chat) return null;
    return chat.type === "private" ? (chat.peer || null) : chat;
  }

  function getForwardTargetSubtitle(chat) {
    const messages = state.messagesByChatId.get(Number(chat?.id || 0)) || [];
    const lastMessage = messages[messages.length - 1];
    const preview = String(lastMessage?.plainPreview || lastMessage?.text || chat?.lastPreviewText || "").trim();
    if (preview) return preview;
    if (chat?.type === "private") return "Личный чат";
    if (chat?.type === "channel") return "Канал";
    return "Группа";
  }

  function isForwardTargetOnline(chat) {
    if (!chat) return false;
    if (chat.type === "private") return state.onlineUserIds.has(Number(chat.peer?.id || 0));
    return Boolean(getActiveCallSession(chat.id)?.callId);
  }

  function renderForwardTargets() {
    if (!el.forwardTargets) return;
    el.forwardTargets.innerHTML = "";

    const allowedChats = state.chats.filter((chat) => chat.type !== "channel" || isChatAdminLocal(chat));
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
      button.className = "forward-target chatItem scp-forward-chat-item";

      const titleText = getChatTitle(chat);
      const profile = getForwardTargetProfile(chat);
      const avatar = document.createElement("div");
      avatar.className = "avatar";
      setAvatarElement(avatar, getChatAvatarDataUrl(chat), titleText);

      const info = document.createElement("div");
      info.className = "info";

      const title = document.createElement("div");
      title.className = "name forward-target-title";
      const titleLabel = document.createElement("span");
      titleLabel.textContent = titleText;
      title.appendChild(titleLabel);
      decorateNameNode(title, profile);

      const subtitle = document.createElement("div");
      subtitle.className = "last-message forward-target-subtitle";
      subtitle.textContent = getForwardTargetSubtitle(chat);

      const dot = document.createElement("div");
      dot.className = `chat-presence-dot ${isForwardTargetOnline(chat) ? "online" : ""}`;

      info.append(title, subtitle);
      button.append(avatar, info, dot);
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
    if (el.forwardPreviewText) {
      el.forwardPreviewText.textContent = `${getForwardSourceLabel(message)}: ${getMessageTextPreview(message) || "Без текста"}`;
    }
    el.forwardModal?.classList.add("scp-forward-modal");
    renderForwardTargets();
    showModal(el.forwardModal);
  }

  function openForwardModalForMessages(chatId, messageIds = []) {
    const normalizedChatId = Number(chatId || 0);
    const refs = (messageIds || [])
      .map((messageId) => {
        const message = findMessageInChat(normalizedChatId, messageId);
        if (!message || message.kind === "system") return null;
        if (!String(message.text || message.plainPreview || "").trim() && !message.media) return null;
        return { chatId: normalizedChatId, messageId: Number(messageId) };
      })
      .filter(Boolean);
    if (!refs.length) return;
    state.forwardMessageRefs = refs;
    state.forwardMessageRef = refs[0];
    if (el.forwardPreviewText) {
      if (refs.length === 1) {
        const message = findMessageInChat(refs[0].chatId, refs[0].messageId);
        el.forwardPreviewText.textContent = `${getForwardSourceLabel(message)}: ${getMessageTextPreview(message) || describeOptimisticMedia(message?.media || {}) || "Медиа"}`;
      } else {
        el.forwardPreviewText.textContent = `Сообщений выбрано: ${refs.length}`;
      }
    }
    el.forwardModal?.classList.add("scp-forward-modal");
    renderForwardTargets();
    showModal(el.forwardModal);
  }

  openForwardModal = function openForwardModalWithMedia(chatId, messageId) {
    openForwardModalForMessages(chatId, [messageId]);
  };

  createOrOpenPrivateChat = async function createOrOpenPrivateChat(userId) {
    try {
      setStatus(el.appStatusBar, "Проверяю дружбу...");
      const payload = await api("/api/chats/private", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId })
      });
      if (payload.user) upsertKnownUser(payload.user);
      if (!payload.chat) throw new Error("CHAT_NOT_FOUND");
      upsertChat(payload.chat);
      renderChatList();
      await openChat(payload.chat.id);
      setStatus(el.appStatusBar, payload.created ? "Диалог создан." : "Диалог открыт.", "success");
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    }
  };

  async function acceptFriendRequest(requestId) {
    const payload = await api(`/api/friends/requests/${Number(requestId)}/accept`, { method: "POST" });
    if (payload.user) upsertKnownUser(payload.user);
    if (payload.chat) upsertChat(payload.chat);
    renderChatList();
    if (payload.chat?.id) await openChat(payload.chat.id);
    setStatus(el.appStatusBar, "Заявка принята. Личный чат создан.", "success");
  }

  async function declineFriendRequest(requestId) {
    const payload = await api(`/api/friends/requests/${Number(requestId)}/decline`, { method: "POST" });
    if (payload.user) upsertKnownUser(payload.user);
    renderChatList();
    if (state.activeChatId) renderMessages(state.activeChatId);
    setStatus(el.appStatusBar, "Заявка отклонена.", "success");
  }

  function createClientTempId(chatId) {
    const userId = Number(state.me?.id || 0);
    const random = Math.random().toString(36).slice(2, 10);
    return `c${userId}:${Number(chatId || 0)}:${Date.now()}:${random}`;
  }

  function describeOptimisticMedia(media = {}) {
    const type = String(media.type || "").toLowerCase();
    if (type === "voice") return "Voice message";
    if (type === "video_note") return "Video note";
    if (type === "sticker") return media.name || "Sticker";
    if (type === "image") return media.name || "Photo";
    if (type === "video") return media.name || "Video";
    if (type === "audio") return media.name || "Audio";
    if (media.name) return String(media.name);
    return "Attachment";
  }

  function buildOptimisticMessage(chat, text, extra = {}, clientTempId = createClientTempId(chat?.id)) {
    const optimisticMedia = extra.optimisticMedia && typeof extra.optimisticMedia === "object" ? extra.optimisticMedia : null;
    const mediaSource = extra.media && typeof extra.media === "object" ? extra.media : optimisticMedia;
    const media = mediaSource ? { ...mediaSource } : null;
    const stickerToken = String(extra.stickerToken || "").trim();
    const textValue = String(text || "");
    const displayText = stickerToken && media?.type === "sticker" ? "" : textValue;
    const preview = String(extra.plainPreview ?? text ?? "").replace(/\s+/g, " ").trim()
      || (media ? describeOptimisticMedia(media) : "");
    return {
      kind: "text",
      chatId: Number(chat?.id || 0),
      senderId: Number(state.me?.id || 0),
      clientTempId,
      localOnly: true,
      deliveryState: String(extra.deliveryState || "sending"),
      createdAt: Date.now(),
      text: displayText,
      plainPreview: preview,
      stickerToken: stickerToken || null,
      replyToMessageId: Number(extra.replyToMessageId || 0) || null,
      forwardedFromChatId: Number(extra.forwardedFromChatId || 0) || null,
      forwardedFromMessageId: Number(extra.forwardedFromMessageId || 0) || null,
      forwardedFromUserId: Number(extra.forwardedFromUserId || 0) || null,
      reactions: [],
      customEmojiEntities: getCustomEmojiEntitiesForText(displayText, extra.customEmojiEntities || []),
      ...(media ? { media, mediaType: media.type } : {})
    };
  }

  function appendOptimisticMessage(chat, text, extra = {}, clientTempId = createClientTempId(chat?.id)) {
    const normalizedChatId = Number(chat?.id || 0);
    if (!normalizedChatId) return null;
    const optimistic = buildOptimisticMessage(chat, text, extra, clientTempId);
    const nextMessages = mergeMessagesById(state.messagesByChatId.get(normalizedChatId) || [], [optimistic]);
    state.messagesByChatId.set(normalizedChatId, nextMessages);
    upsertChat({
      ...chat,
      lastMessageAt: optimistic.createdAt,
      lastPreviewText: optimistic.plainPreview || optimistic.text || ""
    });
    if (Number(state.activeChatId || 0) === normalizedChatId && state.activeTab === "chats") {
      renderMessages(normalizedChatId);
      if (!isMessagesUserScrolling()) scrollMessagesToBottom(false);
    }
    renderChatList();
    if (typeof scheduleDeviceCacheWrite === "function") scheduleDeviceCacheWrite();
    return optimistic;
  }

  function markOptimisticMessageFailed(chatId, clientTempId) {
    const normalizedChatId = Number(chatId || 0);
    const tempId = String(clientTempId || "");
    if (!normalizedChatId || !tempId) return;
    const list = state.messagesByChatId.get(normalizedChatId) || [];
    const next = list.map((message) => getMessageTempId(message) === tempId
      ? { ...message, deliveryState: "failed", localOnly: true }
      : message);
    state.messagesByChatId.set(normalizedChatId, next);
    if (Number(state.activeChatId || 0) === normalizedChatId && state.activeTab === "chats") renderMessages(normalizedChatId);
    renderChatList();
    if (typeof scheduleDeviceCacheWrite === "function") scheduleDeviceCacheWrite();
  }

  function updateLocalMessageDeliveryState(chatId, clientTempId, deliveryState, patch = {}) {
    const normalizedChatId = Number(chatId || 0);
    const tempId = String(clientTempId || "");
    const nextState = String(deliveryState || "");
    if (!normalizedChatId || !tempId || !nextState) return null;
    const list = state.messagesByChatId.get(normalizedChatId) || [];
    let updated = null;
    const next = list.map((message) => {
      if (getMessageTempId(message) !== tempId) return message;
      updated = {
        ...message,
        ...patch,
        deliveryState: nextState,
        localOnly: nextState === "queued" || nextState === "sending"
      };
      return updated;
    });
    if (!updated) return null;
    state.messagesByChatId.set(normalizedChatId, next);
    const active = Number(state.activeChatId || 0) === normalizedChatId && state.activeTab === "chats";
    if (active) updateRenderedMessageReadStatuses(findChatById(normalizedChatId), next);
    renderChatList();
    if (typeof scheduleDeviceCacheWrite === "function") scheduleDeviceCacheWrite();
    return updated;
  }

  function getResolvedOwnDeliveryState(message) {
    if (Number(message?.senderId || 0) !== Number(state.me?.id || 0)) return "";
    if (String(message?.deliveryState || "") === "failed") return "failed";
    if (String(message?.deliveryState || "") === "queued") return "queued";
    if (String(message?.deliveryState || "") === "sending") return "sending";
    if (findChatById(message?.chatId)?.type === "private" && Boolean(message?.isSeen)) return "read";
    return getMessageNumericId(message) ? "delivered" : "sent";
  }

  async function enqueueOfflineOutboxItem(chat, text, extra, clientTempId, socketPayload) {
    const normalizedChatId = Number(chat?.id || 0);
    const optimistic = (state.messagesByChatId.get(normalizedChatId) || [])
      .find((message) => getMessageTempId(message) === String(clientTempId || "")) || null;
    return putIndexedOutboxItem({
      id: clientTempId,
      chatId: normalizedChatId,
      createdAt: Number(optimistic?.createdAt || Date.now()),
      previewText: String(extra?.plainPreview ?? text ?? "").replace(/\s+/g, " ").trim().slice(0, 1000),
      socketPayload,
      optimisticMessage: optimistic
    });
  }

  function getOutboxInFlightKey(chatId, clientTempId) {
    return `${Number(chatId || 0)}:${String(clientTempId || "")}`;
  }

  function clearOutboxAckTimer(chatId, clientTempId) {
    if (!(state.outboxAckTimersByKey instanceof Map)) state.outboxAckTimersByKey = new Map();
    const key = getOutboxInFlightKey(chatId, clientTempId);
    const timer = state.outboxAckTimersByKey.get(key);
    if (timer) window.clearTimeout(timer);
    state.outboxAckTimersByKey.delete(key);
  }

  function clearAllOutboxAckTimers() {
    if (!(state.outboxAckTimersByKey instanceof Map)) state.outboxAckTimersByKey = new Map();
    for (const timer of state.outboxAckTimersByKey.values()) {
      if (timer) window.clearTimeout(timer);
    }
    state.outboxAckTimersByKey.clear();
  }

  function scheduleOutboxAckTimeout(chatId, clientTempId) {
    const normalizedChatId = Number(chatId || 0);
    const tempId = String(clientTempId || "");
    if (!normalizedChatId || !tempId) return;
    clearOutboxAckTimer(normalizedChatId, tempId);
    const key = getOutboxInFlightKey(normalizedChatId, tempId);
    const timer = window.setTimeout(() => {
      if (!(state.outboxAckTimersByKey instanceof Map)) state.outboxAckTimersByKey = new Map();
      state.outboxAckTimersByKey.delete(key);
      if (!isOutboxInFlight(normalizedChatId, tempId)) return;
      state.outboxInFlightClientTempIds.delete(key);
      updateLocalMessageDeliveryState(normalizedChatId, tempId, "queued");
      setStatus(el.appStatusBar, "Message is waiting for server confirmation. Retrying...", "error");
      flushOfflineOutbox().catch(() => {});
    }, OUTBOX_ACK_TIMEOUT_MS);
    state.outboxAckTimersByKey.set(key, timer);
  }

  function markOutboxInFlight(chatId, clientTempId) {
    const key = getOutboxInFlightKey(chatId, clientTempId);
    if (!key.endsWith(":")) {
      state.outboxInFlightClientTempIds.add(key);
      scheduleOutboxAckTimeout(chatId, clientTempId);
    }
  }

  function clearOutboxInFlight(chatId, clientTempId) {
    if (clientTempId) {
      clearOutboxAckTimer(chatId, clientTempId);
      state.outboxInFlightClientTempIds.delete(getOutboxInFlightKey(chatId, clientTempId));
    }
    else {
      const prefix = `${Number(chatId || 0)}:`;
      for (const key of Array.from(state.outboxInFlightClientTempIds)) {
        if (key.startsWith(prefix)) {
          const tempId = key.slice(prefix.length);
          clearOutboxAckTimer(chatId, tempId);
          state.outboxInFlightClientTempIds.delete(key);
        }
      }
    }
  }

  function isOutboxInFlight(chatId, clientTempId) {
    return state.outboxInFlightClientTempIds.has(getOutboxInFlightKey(chatId, clientTempId));
  }

  const baseResetAppStateForOutboxCleanup = resetAppState;
  resetAppState = function resetAppStateWithOutboxCleanup() {
    clearAllOutboxAckTimers();
    state.outboxInFlightClientTempIds = new Set();
    return baseResetAppStateForOutboxCleanup();
  };

  async function sendOrQueueSocketPayload(chat, text, extra, clientTempId, socketPayload) {
    const normalizedChatId = Number(chat?.id || 0);
    const canSendNow = state.socket && state.socket.readyState === WebSocket.OPEN;
    await enqueueOfflineOutboxItem(chat, text, extra, clientTempId, socketPayload);
    if (canSendNow) {
      if (!isOutboxInFlight(normalizedChatId, clientTempId)) {
        markOutboxInFlight(normalizedChatId, clientTempId);
        state.socket.send(JSON.stringify(socketPayload));
      }
      updateLocalMessageDeliveryState(normalizedChatId, clientTempId, "sending");
      return "sending";
    }
    updateLocalMessageDeliveryState(normalizedChatId, clientTempId, "queued");
    setStatus(el.appStatusBar, "Нет соединения. Сообщение сохранено и отправится после подключения.", "success");
    return "queued";
  }

  async function flushOfflineOutbox() {
    if (!state.socket || state.socket.readyState !== WebSocket.OPEN) return;
    const items = await listIndexedOutboxItems();
    for (const item of items) {
      if (!state.socket || state.socket.readyState !== WebSocket.OPEN) return;
      if (!item.socketPayload) continue;
      if (isOutboxInFlight(item.chatId, item.id)) continue;
      markOutboxInFlight(item.chatId, item.id);
      state.socket.send(JSON.stringify(item.socketPayload));
      updateLocalMessageDeliveryState(item.chatId, item.id, "sending");
      await putIndexedOutboxItem({
        ...item,
        attempts: Number(item.attempts || 0) + 1,
        lastSentAt: Date.now()
      }).catch(() => {});
    }
  }

  async function restoreOfflineOutboxMessages() {
    const items = await listIndexedOutboxItems();
    let changed = false;
    for (const item of items) {
      if (!item.chatId || !item.optimisticMessage || !findChatById(item.chatId)) continue;
      const list = state.messagesByChatId.get(item.chatId) || [];
      if (list.some((message) => getMessageTempId(message) === item.id || Number(message.id || 0) === Number(item.optimisticMessage.id || 0))) continue;
      state.messagesByChatId.set(item.chatId, mergeMessagesById(list, [{
        ...item.optimisticMessage,
        deliveryState: state.socket?.readyState === WebSocket.OPEN ? "sending" : "queued",
        localOnly: true
      }]));
      changed = true;
    }
    if (changed) {
      if (state.activeChatId) renderMessages(state.activeChatId);
      renderChatList();
    }
  }

  function applyMessageDeliveredEvent(payload = {}) {
    const chatId = Number(payload.chatId || 0);
    const clientTempId = String(payload.clientTempId || "");
    const messageId = Number(payload.messageId || 0);
    if (!chatId || (!clientTempId && !messageId)) return;
    const list = state.messagesByChatId.get(chatId) || [];
    let changed = false;
    const next = list.map((message) => {
      const matchesTemp = clientTempId && getMessageTempId(message) === clientTempId;
      const matchesId = messageId && getMessageNumericId(message) === messageId;
      if (!matchesTemp && !matchesId) return message;
      changed = true;
      return {
        ...message,
        ...(messageId ? { id: messageId } : {}),
        ...(payload.createdAt ? { createdAt: Number(payload.createdAt) } : {}),
        ...(clientTempId ? { clientTempId } : {}),
        localOnly: false,
        deliveryState: "delivered"
      };
    });
    if (changed) {
      state.messagesByChatId.set(chatId, next);
      if (Number(state.activeChatId || 0) === chatId && state.activeTab === "chats") {
        updateRenderedMessageReadStatuses(findChatById(chatId), next);
      }
      renderChatList();
      if (typeof scheduleDeviceCacheWrite === "function") scheduleDeviceCacheWrite();
    }
    if (clientTempId) {
      clearOutboxInFlight(chatId, clientTempId);
      deleteIndexedOutboxItem(clientTempId).catch(() => {});
    }
  }

  function applyMessageFailedEvent(payload = {}) {
    const chatId = Number(payload.chatId || 0);
    const clientTempId = String(payload.clientTempId || "");
    if (!chatId || !clientTempId) return;
    clearOutboxInFlight(chatId, clientTempId);
    deleteIndexedOutboxItem(clientTempId).catch(() => {});
    markOptimisticMessageFailed(chatId, clientTempId);
    const reason = String(payload.error || "MESSAGE_REJECTED").replace(/_/g, " ").toLowerCase();
    setStatus(el.appStatusBar, `Message was not sent: ${reason}.`, "error");
  }

  async function retryLocalFailedMessage(chatId, clientTempId) {
    const normalizedChatId = Number(chatId || 0);
    const tempId = String(clientTempId || "");
    const chat = findChatById(normalizedChatId);
    const list = state.messagesByChatId.get(normalizedChatId) || [];
    const message = list.find((item) => getMessageTempId(item) === tempId && String(item.deliveryState || "") === "failed");
    if (!chat || !message) return;
    if (!state.socket || state.socket.readyState !== WebSocket.OPEN) {
      setStatus(el.appStatusBar, "Нет соединения с сервером. Повторю, когда realtime снова будет готов.", "error");
      return;
    }
    state.messagesByChatId.set(normalizedChatId, list.filter((item) => getMessageTempId(item) !== tempId));
    if (Number(state.activeChatId || 0) === normalizedChatId && state.activeTab === "chats") renderMessages(normalizedChatId);
    const isStickerTokenMessage = Boolean(message.stickerToken || parseStickerMessageToken(message.text));
    const retryText = isStickerTokenMessage ? String(message.stickerToken || message.text || "") : String(message.text || "");
    await sendMessageToChat(chat, retryText, {
      ...(message.media && !isStickerTokenMessage ? { media: message.media } : {}),
      ...(message.media && isStickerTokenMessage ? { optimisticMedia: message.media, stickerToken: message.stickerToken || String(message.text || "") } : {}),
      replyToMessageId: Number(message.replyToMessageId || 0) || 0,
      forwardedFromChatId: Number(message.forwardedFromChatId || 0) || 0,
      forwardedFromMessageId: Number(message.forwardedFromMessageId || 0) || 0,
      forwardedFromUserId: Number(message.forwardedFromUserId || 0) || 0,
      plainPreview: String(message.plainPreview || message.text || "")
    });
  }

  function upsertResolvedMessage(chatId, resolved) {
    const normalizedChatId = Number(chatId || resolved?.chatId || 0);
    if (!normalizedChatId || !resolved) return [];
    // A newly received message revives a chat that the user previously hid
    // with the clear-history action.
    if (isChatDeletedLocal(normalizedChatId)) setChatPrefs(normalizedChatId, { deleted: false });
    const next = mergeMessagesById(state.messagesByChatId.get(normalizedChatId) || [], [{
      ...resolved,
      localOnly: false,
      deliveryState: getResolvedOwnDeliveryState(resolved) || String(resolved.deliveryState || "")
    }]);
    state.messagesByChatId.set(normalizedChatId, next);
    return next;
  }

  async function sendMessageToChat(chat, text, extra = {}) {
    if (!chat) throw new Error("CHAT_NOT_FOUND");
    if (isOfficialChat(chat)) throw new Error("OFFICIAL_CHAT_READONLY");
    if (!state.socket || state.socket.readyState !== WebSocket.OPEN) {
      throw new Error("Соединение с сервером ещё не готово.");
    }
    setTransferIndicator(extra.media ? "Отправляю файл" : "Отправляю сообщение", "Сжимаю данные...", 18);

    const clientTempId = createClientTempId(chat.id);
    const payload = {
      type: "message",
      chatId: Number(chat.id),
      clientTempId,
      replyToMessageId: Number(extra.replyToMessageId || 0) || 0,
      forwardedFromChatId: Number(extra.forwardedFromChatId || 0) || 0,
      forwardedFromMessageId: Number(extra.forwardedFromMessageId || 0) || 0,
      forwardedFromUserId: Number(extra.forwardedFromUserId || 0) || 0,
      plainPreview: String(extra.plainPreview ?? text ?? "").replace(/\s+/g, " ").trim().slice(0, 1000)
    };
    appendOptimisticMessage(chat, text, extra, clientTempId);
    try {
      const encryptedPayload = await protectOutgoingPayloadMedia({
        text: String(text || ""),
        customEmojiEntities: getCustomEmojiEntitiesForText(text, extra.customEmojiEntities || []),
        ...(extra.media ? { media: extra.media, mediaType: extra.media.type } : {})
      }, chat);

      setTransferIndicator(extra.media ? "Отправляю файл" : "Отправляю сообщение", "Передаю на сервер...", 58);
      if (chat.type === "private") {
        const encrypted = await encryptPayloadForChat(encryptedPayload, chat);
        setTransferIndicator(extra.media ? "Отправляю файл" : "Отправляю сообщение", "Передаю на сервер...", 88);
        state.socket.send(JSON.stringify({ ...payload, ...encrypted }));
        clearSentTextDraft(chat.id, text);
        return;
      }

      if (chat.type === "channel" && !isChatAdminLocal(chat)) {
        throw new Error("FORWARD_FORBIDDEN");
      }

      const members = isSavedChat(chat) ? [state.me].filter(Boolean) : await loadChatMembers(chat.id, { force: true });
      const encrypted = await encryptPayloadForGroupChat(encryptedPayload, members);
      setTransferIndicator(extra.media ? "Отправляю файл" : "Отправляю сообщение", "Передаю на сервер...", 88);
      state.socket.send(JSON.stringify({ ...payload, ...encrypted }));
      clearSentTextDraft(chat.id, text);
    } catch (error) {
      markOptimisticMessageFailed(chat.id, clientTempId);
      throw error;
    } finally {
      clearTransferIndicator();
    }
  }

  sendMessageToChat = async function sendMessageToChatWithOutbox(chat, text, extra = {}) {
    if (!chat) throw new Error("CHAT_NOT_FOUND");
    if (isOfficialChat(chat)) throw new Error("OFFICIAL_CHAT_READONLY");
    if (chat.type === "channel" && !isChatAdminLocal(chat)) throw new Error("FORWARD_FORBIDDEN");

    // Sending a new message must make a locally hidden chat visible again.
    if (isChatDeletedLocal(chat.id)) setChatPrefs(chat.id, { deleted: false });

    const clientTempId = createClientTempId(chat.id);
    const canSendNow = state.socket && state.socket.readyState === WebSocket.OPEN;
    state.suppressTransferIndicator = !extra.media;
    const payload = {
      type: "message",
      chatId: Number(chat.id),
      clientTempId,
      replyToMessageId: Number(extra.replyToMessageId || 0) || 0,
      forwardedFromChatId: Number(extra.forwardedFromChatId || 0) || 0,
      forwardedFromMessageId: Number(extra.forwardedFromMessageId || 0) || 0,
      forwardedFromUserId: Number(extra.forwardedFromUserId || 0) || 0,
      plainPreview: String(extra.plainPreview ?? text ?? "").replace(/\s+/g, " ").trim().slice(0, 1000)
    };

    setTransferIndicator(extra.media ? "Отправляю файл" : "Отправляю сообщение", "Готовлю данные...", 18);
    appendOptimisticMessage(chat, text, { ...extra, deliveryState: canSendNow ? "sending" : "queued" }, clientTempId);

    try {
      const encryptedPayload = await protectOutgoingPayloadMedia({
        text: String(text || ""),
        customEmojiEntities: getCustomEmojiEntitiesForText(text, extra.customEmojiEntities || []),
        ...(extra.media ? { media: extra.media, mediaType: extra.media.type } : {})
      }, chat);

      setTransferIndicator(extra.media ? "Отправляю файл" : "Отправляю сообщение", "Передаю на сервер...", 58);
      if (chat.type === "private") {
        const encrypted = await encryptPayloadForChat(encryptedPayload, chat);
        setTransferIndicator(extra.media ? "Отправляю файл" : "Отправляю сообщение", canSendNow ? "Передаю на сервер..." : "Сохраняю в outbox...", 88);
        await sendOrQueueSocketPayload(chat, text, extra, clientTempId, { ...payload, ...encrypted });
        clearSentTextDraft(chat.id, text);
        return;
      }

      const members = isSavedChat(chat) ? [state.me].filter(Boolean) : await loadChatMembers(chat.id, { force: true });
      const encrypted = await encryptPayloadForGroupChat(encryptedPayload, members);
      setTransferIndicator(extra.media ? "Отправляю файл" : "Отправляю сообщение", canSendNow ? "Передаю на сервер..." : "Сохраняю в outbox...", 88);
      await sendOrQueueSocketPayload(chat, text, extra, clientTempId, { ...payload, ...encrypted });
      clearSentTextDraft(chat.id, text);
    } catch (error) {
      markOptimisticMessageFailed(chat.id, clientTempId);
      deleteIndexedOutboxItem(clientTempId).catch(() => {});
      throw error;
    } finally {
      clearTransferIndicator();
    }
  };

  retryLocalFailedMessage = async function retryLocalFailedMessageWithOutbox(chatId, clientTempId) {
    const normalizedChatId = Number(chatId || 0);
    const tempId = String(clientTempId || "");
    const chat = findChatById(normalizedChatId);
    const list = state.messagesByChatId.get(normalizedChatId) || [];
    const message = list.find((item) => getMessageTempId(item) === tempId && String(item.deliveryState || "") === "failed");
    if (!chat || !message) return;
    state.messagesByChatId.set(normalizedChatId, list.filter((item) => getMessageTempId(item) !== tempId));
    if (Number(state.activeChatId || 0) === normalizedChatId && state.activeTab === "chats") renderMessages(normalizedChatId);
    const isStickerTokenMessage = Boolean(message.stickerToken || parseStickerMessageToken(message.text));
    const retryText = isStickerTokenMessage ? String(message.stickerToken || message.text || "") : String(message.text || "");
    await sendMessageToChat(chat, retryText, {
      ...(message.media && !isStickerTokenMessage ? { media: message.media } : {}),
      ...(message.media && isStickerTokenMessage ? { optimisticMedia: message.media, stickerToken: message.stickerToken || String(message.text || "") } : {}),
      replyToMessageId: Number(message.replyToMessageId || 0) || 0,
      forwardedFromChatId: Number(message.forwardedFromChatId || 0) || 0,
      forwardedFromMessageId: Number(message.forwardedFromMessageId || 0) || 0,
      forwardedFromUserId: Number(message.forwardedFromUserId || 0) || 0,
      customEmojiEntities: message.customEmojiEntities || [],
      plainPreview: String(message.plainPreview || message.text || "")
    });
  };

  async function updateMessageInChat(chat, messageId, text) {
    if (!chat) throw new Error("CHAT_NOT_FOUND");
    setTransferIndicator("Обновляю сообщение", "Сохраняю изменения...", null);
    try {
      if (chat.type === "private") {
        const encrypted = await encryptTextForChat(text, chat);
        return api(`/api/chats/${chat.id}/messages/${messageId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...encrypted,
            plainPreview: String(text || "").replace(/\s+/g, " ").trim().slice(0, 1000)
          })
        });
      }

      const members = await loadChatMembers(chat.id, { force: true });
      const encrypted = await encryptTextForGroupChat(text, members);
      return api(`/api/chats/${chat.id}/messages/${messageId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...encrypted,
          plainPreview: String(text || "").replace(/\s+/g, " ").trim().slice(0, 1000)
        })
      });
    } finally {
      clearTransferIndicator();
    }
  }

  async function deleteMessageInChat(chatId, messageId) {
    const chat = findChatById(chatId);
    if (!chat) throw new Error("CHAT_NOT_FOUND");
    const payload = await api(`/api/chats/${chatId}/messages/${messageId}`, { method: "DELETE" });
    if (payload.chat) upsertChat(payload.chat);
    return payload;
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

  forwardMessageToChat = async function forwardMessageToChatMulti(targetChatId) {
    const refs = Array.isArray(state.forwardMessageRefs) && state.forwardMessageRefs.length
      ? state.forwardMessageRefs
      : (state.forwardMessageRef ? [state.forwardMessageRef] : []);
    if (!refs.length) return;
    const targetChat = findChatById(targetChatId);
    if (!targetChat) throw new Error("FORWARD_SOURCE_MISSING");

    let sent = 0;
    for (const ref of refs) {
      const source = findMessageInChat(ref.chatId, ref.messageId);
      if (!source) continue;
      await sendMessageToChat(targetChat, String(source.text || ""), {
        ...(source.media ? { media: source.media } : {}),
        forwardedFromChatId: Number(source.chatId || ref.chatId),
        forwardedFromMessageId: Number(source.id || ref.messageId),
        forwardedFromUserId: Number(source.senderId || 0),
        plainPreview: getMessageTextPreview(source) || describeOptimisticMedia(source.media || {}) || ""
      });
      sent += 1;
    }

    const sourceChatId = Number(refs[0]?.chatId || 0);
    closeForwardModal();
    clearSelectedMessage();
    clearMultiSelectedMessages(sourceChatId);
    if (Number(state.activeChatId || 0) === sourceChatId) renderMessages(sourceChatId);
    setStatus(el.appStatusBar, sent > 1 ? `Переслано сообщений: ${sent}.` : `Сообщение переслано в ${getChatTitle(targetChat)}.`, "success");
  };

  async function togglePinnedMessage(chatId, messageId) {
    const chat = findChatById(chatId);
    const message = findMessageInChat(chatId, messageId);
    if (!chat || !message || !canPinMessage(chat, message)) return;
    const normalizedMessageId = Number(messageId || 0);
    const currentIds = getPinnedMessageIds(chatId);
    const wasPinned = currentIds.includes(normalizedMessageId);
    const nextIds = wasPinned
      ? currentIds.filter((id) => id !== normalizedMessageId)
      : [normalizedMessageId, ...currentIds.filter((id) => id !== normalizedMessageId)];
    const prefs = getChatPrefs(chatId);
    const hiddenLegacyIds = Array.isArray(prefs.unpinnedLegacyPinnedMessageIds)
      ? prefs.unpinnedLegacyPinnedMessageIds.map((id) => Number(id || 0)).filter(Boolean)
      : [];
    const legacyId = Number(chat.pinnedMessageId || 0);
    const nextHiddenLegacyIds = legacyId === normalizedMessageId
      ? (wasPinned
        ? Array.from(new Set([...hiddenLegacyIds, normalizedMessageId]))
        : hiddenLegacyIds.filter((id) => id !== normalizedMessageId))
      : hiddenLegacyIds;
    setPinnedMessageIds(chatId, nextIds);
    setChatPrefs(chatId, { unpinnedLegacyPinnedMessageIds: nextHiddenLegacyIds });
    renderChatList();
    if (Number(state.activeChatId || 0) === Number(chatId)) renderMessages(chatId);
    setStatus(el.appStatusBar, wasPinned ? "Сообщение откреплено." : "Сообщение закреплено.", "success");
  }

  function closeMessageContextMenu() {
    clearSelectedMessage();
    if (el.messageContextMenu) {
      el.messageContextMenu.classList.add("hidden");
      el.messageContextMenu.innerHTML = "";
    }
  }

  function closeChatContextMenu() {
    if (el.chatContextMenu) {
      el.chatContextMenu.classList.add("hidden");
      el.chatContextMenu.innerHTML = "";
    }
  }

  function addContextMenuButton(label, onClick, danger = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = danger ? "danger" : "";
    const iconByLabel = {
      "Ответить": "reply.svg",
      "Удалить": "delete.svg",
      "Переслать": "forward.svg",
      "Закрепить": "keep.svg",
      "Открепить": "keep_off.svg",
      "Выбрать": "check.svg"
    };
    const icon = iconByLabel[String(label || "")];
    button.innerHTML = `${icon ? `<img src="icons/line/${icon}" width="20" height="20" alt="">` : ""}<span>${escapeHtml(label)}</span>`;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      closeMessageContextMenu();
      onClick();
    });
    el.messageContextMenu.appendChild(button);
  }

  function addChatContextButton(label, onClick, danger = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = danger ? "danger" : "";
    button.textContent = label;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      closeChatContextMenu();
      onClick();
    });
    el.chatContextMenu.appendChild(button);
  }

  function openChatContextMenu(chatId, clientX, clientY) {
    const chat = findChatById(chatId);
    if (!chat || isOfficialChat(chat)) return;
    el.chatContextMenu.innerHTML = "";

    addChatContextButton("Открыть", () => openChat(chat.id));
    addChatContextButton(isChatPinnedLocal(chat.id) ? "Открепить" : "Закрепить", () => toggleChatPreference(chat.id, "pinned"));
    addChatContextButton(isChatArchivedLocal(chat.id) ? "Вернуть из архива" : "Переместить в архив", () => toggleChatArchive(chat.id));
    addChatContextButton("Профиль", () => {
      if (chat.type === "private" && chat.peer?.id) openUserProfile(chat.peer.id).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      else openChatProfile(chat).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    if (canManageChat(chat)) {
      addChatContextButton("Настройки", async () => {
        await openChat(chat.id);
        openChatManageModal().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      });
    }
    if (Number(state.me?.id || 0) === 1 || state.me?.role === "admin") {
      addChatContextButton("Выдать статусы", () => {
        openSettingsModal();
        activateSettingsPanel("advanced");
        renderAdminBadgesTools();
        document.getElementById("adminBadgesTools")?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
    getChatFolders().forEach((folder) => {
      const hasChat = (folder.chatIds || []).map((id) => Number(id)).includes(Number(chat.id));
      addChatContextButton(hasChat ? `Убрать из папки: ${folder.name}` : `В папку: ${folder.name}`, () => {
        updateChatFolderMembership(folder.id, chat.id, !hasChat);
        renderChatFoldersBar();
        renderChatList();
      });
    });
    addChatContextButton(isChatMutedLocal(chat.id) ? "Включить звук" : "Без звука", () => toggleChatPreference(chat.id, "muted"));
    if (chat.type === "private") {
      addChatContextButton(isChatBlockedLocal(chat.id) ? "Разблокировать" : "Заблокировать", () => toggleChatPreference(chat.id, "blocked"), !isChatBlockedLocal(chat.id));
    }
    el.chatContextMenu.classList.remove("hidden");
    const rect = el.chatContextMenu.getBoundingClientRect();
    const left = Math.min(Math.max(10, Number(clientX || 0) - rect.width - 14), window.innerWidth - rect.width - 10);
    const top = Math.min(Math.max(10, Number(clientY || 0) - 24), window.innerHeight - rect.height - 10);
    el.chatContextMenu.style.left = `${left}px`;
    el.chatContextMenu.style.top = `${top}px`;
  }

  function openMessageContextMenu(chatId, messageId, clientX, clientY) {
    const chat = findChatById(chatId);
    const message = findMessageInChat(chatId, messageId);
    if (!chat || !message || message.kind === "system") return;

    state.selectedMessageChatId = Number(chatId);
    state.selectedMessageId = Number(messageId);
    el.messageContextMenu.innerHTML = "";

    /*
      Порядок меню:
      1. Реакции
      2. Ответить
      3. Закрепить
      4. Переслать
      5. Удалить (для своих сообщений)
      6. Выбрать
    */

    const reactions = document.createElement("div");
    reactions.className = "message-context-reactions";

    ["\u{1F44D}", "\u{1F525}", "\u{1F923}", "\u{1F622}"].forEach((emoji) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = emoji;
      button.title = `Поставить реакцию ${emoji}`;

      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        closeMessageContextMenu();

        toggleReaction(chat.id, message.id, emoji)
          .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      });

      reactions.appendChild(button);
    });

    el.messageContextMenu.appendChild(reactions);

    addContextMenuButton("Ответить", () => {
      setReplyTarget(chat.id, message.id);
      el.textInput?.focus();
    });

    if (canPinMessage(chat, message)) {
      addContextMenuButton(
        isMessagePinned(chat.id, message.id) ? "Открепить" : "Закрепить",
        () => {
          togglePinnedMessage(chat.id, message.id).catch((error) => {
            setStatus(el.appStatusBar, describeError(error), "error");
          });
        }
      );
    }

    if (Number(message.senderId || 0) === Number(state.me?.id || 0)) {
      addContextMenuButton("Удалить", () => {
        deleteMessageInChat(chat.id, message.id)
          .then(() => {
            if (
              state.replyTarget &&
              Number(state.replyTarget.messageId || 0) === Number(message.id)
            ) {
              clearReplyTarget(chat.id);
            }

            if (
              state.editMessageRef &&
              Number(state.editMessageRef.messageId || 0) === Number(message.id)
            ) {
              cancelEditMessage();
            }

            setStatus(el.appStatusBar, "Сообщение удалено.", "success");
          })
          .catch((error) => {
            setStatus(el.appStatusBar, describeError(error), "error");
          });
      }, true);
    }

    addContextMenuButton("Переслать", () => {
      openForwardModal(chat.id, message.id);
    });

    addContextMenuButton("Выбрать", () => {
      toggleMultiSelectedMessage(chat.id, message.id);
      renderMessages(chat.id);
    });

    el.messageContextMenu.classList.remove("hidden");

    const rect = el.messageContextMenu.getBoundingClientRect();
    const left = Math.min(
      Math.max(10, Number(clientX || 0) - rect.width - 14),
      window.innerWidth - rect.width - 10
    );
    const top = Math.min(
      Math.max(10, Number(clientY || 0) - 24),
      window.innerHeight - rect.height - 10
    );

    el.messageContextMenu.style.left = `${left}px`;
    el.messageContextMenu.style.top = `${top}px`;
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error || new Error("BLOB_READ_FAILED"));
      reader.readAsDataURL(blob);
    });
  }

  function setTransferIndicator(title = "", detail = "", progress = null) {
    if (!el.transferIndicator) return;
    if (state.suppressTransferIndicator) return;
    const visible = Boolean(title || detail);
    el.transferIndicator.classList.toggle("hidden", !visible);
    el.transferIndicator.classList.toggle("indeterminate", progress === null || progress === undefined);
    if (el.transferIndicatorTitle) el.transferIndicatorTitle.textContent = title || "Загрузка";
    if (el.transferIndicatorDetail) el.transferIndicatorDetail.textContent = detail || "Готовлю данные...";
    if (el.transferIndicatorBar) {
      const value = progress === null || progress === undefined
        ? 38
        : Math.min(100, Math.max(0, Number(progress || 0)));
      el.transferIndicatorBar.style.width = `${value}%`;
    }
    el.transferIndicatorCancel?.classList.toggle("hidden", !state.activeMediaUploadController);
  }

  function clearTransferIndicator(delay = 180) {
    window.setTimeout(() => setTransferIndicator("", "", 0), delay);
  }

  function blobToDataUrlWithProgress(blob, onProgress = null, signal = null) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      const abort = () => {
        try {
          if (reader.readyState === FileReader.LOADING) reader.abort();
        } catch {}
        reject(new DOMException("Upload canceled", "AbortError"));
      };
      if (signal?.aborted) {
        abort();
        return;
      }
      signal?.addEventListener?.("abort", abort, { once: true });
      reader.onprogress = (event) => {
        if (!event.lengthComputable || !onProgress) return;
        onProgress(Math.round((event.loaded / event.total) * 100));
      };
      reader.onload = () => {
        signal?.removeEventListener?.("abort", abort);
        onProgress?.(100);
        resolve(String(reader.result || ""));
      };
      reader.onerror = () => {
        signal?.removeEventListener?.("abort", abort);
        reject(reader.error || new Error("BLOB_READ_FAILED"));
      };
      reader.onabort = () => {
        signal?.removeEventListener?.("abort", abort);
        reject(new DOMException("Upload canceled", "AbortError"));
      };
      reader.readAsDataURL(blob);
    });
  }

  function normalizeComposerMediaLayout() {
    const composer = el.messageInput || document.getElementById("messageInput");
    const inputWrapper = composer?.querySelector?.(".input-wrapper") || null;
    if (!composer || !inputWrapper || !el.sendBtn) return;
    const stickerButton = document.getElementById("stickerToggleBtn");
    if (stickerButton && stickerButton.nextElementSibling !== inputWrapper) {
      composer.insertBefore(stickerButton, inputWrapper);
    }
    if (el.fileAttachBtn && el.fileAttachBtn.previousElementSibling !== inputWrapper) {
      composer.insertBefore(el.fileAttachBtn, inputWrapper.nextElementSibling);
    }
    if (el.fileAttachInput && el.fileAttachInput.previousElementSibling !== el.fileAttachBtn) {
      composer.insertBefore(el.fileAttachInput, el.fileAttachBtn?.nextElementSibling || inputWrapper.nextElementSibling);
    }
    const sendAnchor = el.fileAttachInput || el.fileAttachBtn || inputWrapper;
    if (el.sendBtn.previousElementSibling !== sendAnchor) {
      composer.insertBefore(el.sendBtn, sendAnchor.nextElementSibling);
    }
    if (el.voiceRecordBtn && el.voiceRecordBtn.previousElementSibling !== el.sendBtn) {
      composer.insertBefore(el.voiceRecordBtn, el.sendBtn.nextElementSibling);
    }
    if (el.videoNoteBtn) {
      el.videoNoteBtn.classList.add("hidden");
      el.videoNoteBtn.setAttribute("aria-hidden", "true");
      el.videoNoteBtn.tabIndex = -1;
    }
  }

  function isMobileChatViewport() {
    return window.matchMedia?.("(max-width: 768px)")?.matches || window.innerWidth <= 768;
  }

  function shouldKeepMobileComposerFocus() {
    return Boolean(isMobileChatViewport() && document.body.classList.contains("mobile-chat-open") && el.textInput && !el.textInput.disabled);
  }

  function updateComposerInputMode() {
    const composer = el.messageInput || document.getElementById("messageInput");
    const hasText = Boolean(String(el.textInput?.value || "").trim());
    const writable = Boolean(el.textInput && !el.textInput.disabled && !composer?.classList.contains("channel-readonly"));
    const active = hasText && writable;
    composer?.classList.toggle("composer-has-text", active);
    document.body.classList.toggle("composer-has-text", active);
    if (el.sendBtn) el.sendBtn.disabled = !active || Boolean(state.messageSubmitInFlight);
  }

  function focusMobileComposerSoon() {
    if (!shouldKeepMobileComposerFocus()) return;
    window.setTimeout(() => {
      if (!shouldKeepMobileComposerFocus()) return;
      try {
        el.textInput.focus({ preventScroll: true });
      } catch {
        el.textInput.focus();
      }
      updateMobileKeyboardComposerOffset();
    }, 0);
  }

  function updateMobileKeyboardComposerOffset() {
    const root = document.documentElement;
    if (!shouldKeepMobileComposerFocus() || document.activeElement !== el.textInput) {
      root.style.setProperty("--scp-keyboard-offset", "0px");
      document.body.classList.remove("mobile-keyboard-open");
      return;
    }
    const viewport = window.visualViewport;
    const keyboardOffset = viewport
      ? Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
      : 0;
    root.style.setProperty("--scp-keyboard-offset", `${keyboardOffset}px`);
    document.body.classList.toggle("mobile-keyboard-open", keyboardOffset > 24);
  }

  function installMobileKeyboardComposer() {
    if (document.body.dataset.mobileKeyboardComposerBound === "1") return;
    document.body.dataset.mobileKeyboardComposerBound = "1";
    const refresh = () => window.requestAnimationFrame(updateMobileKeyboardComposerOffset);
    window.visualViewport?.addEventListener("resize", refresh);
    window.visualViewport?.addEventListener("scroll", refresh);
    window.addEventListener("resize", refresh);
    el.textInput?.addEventListener("focus", refresh);
    el.textInput?.addEventListener("blur", () => window.setTimeout(updateMobileKeyboardComposerOffset, 80));
    el.sendBtn?.addEventListener("pointerdown", (event) => {
      if (!shouldKeepMobileComposerFocus()) return;
      event.preventDefault();
      focusMobileComposerSoon();
    }, true);
  }

  function getMediaRecordMode() {
    return state.mediaRecordMode === "video_note" ? "video_note" : "voice";
  }

  function setMediaRecordMode(mode) {
    state.mediaRecordMode = mode === "video_note" ? "video_note" : "voice";
    updateMediaRecordModeButton();
  }

  function toggleMediaRecordMode() {
    setMediaRecordMode(getMediaRecordMode() === "voice" ? "video_note" : "voice");
  }

  function updateMediaRecordModeButton() {
    const button = el.voiceRecordBtn;
    if (!button) return;
    const mode = getMediaRecordMode();
    const isVideo = mode === "video_note";
    button.dataset.recordMode = mode;
    button.classList.toggle("video-note-mode", isVideo);
    button.classList.toggle("voice-mode", !isVideo);
    button.title = isVideo ? "Кружок: зажмите для записи, короткое нажатие переключает на голос" : "Голос: зажмите для записи, короткое нажатие переключает на кружок";
    button.setAttribute("aria-label", button.title);
    const image = button.querySelector("img");
    if (image) {
      image.src = isVideo ? "icons/video.svg" : "icons/micro.svg";
      image.alt = isVideo ? "video-note" : "voice";
    }
  }

  function updateMediaComposerState() {
    normalizeComposerMediaLayout();
    updateMediaRecordModeButton();
    const chat = findChatById(state.activeChatId);
    const canSend = Boolean(chat && state.activeTab === "chats" && !el.textInput?.disabled);
    if (el.voiceRecordBtn) el.voiceRecordBtn.disabled = !canSend;
    if (el.videoNoteBtn) el.videoNoteBtn.disabled = !canSend;
    if (el.fileAttachBtn) el.fileAttachBtn.disabled = !canSend;
    updateComposerInputMode();
  }

  function formatMediaDuration(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds || 0)));
    const mins = Math.floor(total / 60);
    const secs = String(total % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function formatFileSize(bytes) {
    const size = Math.max(0, Number(bytes || 0));
    if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`;
    if (size >= 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${Math.round(size)} B`;
  }

  const mediaBlobUrlByObject = new WeakMap();
  const liveMediaBlobUrls = new Set();

  // Media is stored without encryption — only optional gzip compression.
  // The "encryptedData" envelope shape is kept so existing upload/download
  // infrastructure and previously sent messages continue to work.
  async function encryptMediaDataUrl(dataUrl) {
    const raw = encoder.encode(String(dataUrl || ""));
    const compressed = await gzipBytes(raw);
    const useCompression = Boolean(compressed && compressed.length < raw.length);
    const packedBytes = useCompression ? compressed : raw;
    return {
      version: useCompression ? 2 : 1,
      alg: "",
      compression: useCompression ? "gzip" : "",
      originalSize: raw.length,
      iv: "",
      key: "",
      ciphertext: bytesToBase64(packedBytes)
    };
  }

  async function decodeUnencryptedMediaData(encryptedData = {}) {
    const packedBytes = encryptedData.ciphertext
      ? base64ToBytes(String(encryptedData.ciphertext || "").replace(/\s+/g, ""))
      : await fetchEncryptedMediaCiphertext(encryptedData);
    if (!packedBytes.length) return "";
    let bytes = packedBytes;
    if (encryptedData.compression === "gzip") {
      const unpacked = await gunzipBytes(packedBytes);
      if (!unpacked) throw new Error("MEDIA_DECOMPRESSION_FAILED");
      bytes = unpacked;
    }
    return decoder.decode(bytes);
  }

  async function decryptMediaDataUrl(encryptedData = {}) {
    if (!String(encryptedData.key || "").trim() && !String(encryptedData.iv || "").trim()) {
      return decodeUnencryptedMediaData(encryptedData);
    }
    // Legacy path: media sent before encryption removal stays readable.
    const keyBytes = base64ToBytes(encryptedData.key || "");
    const iv = base64ToBytes(encryptedData.iv || "");
    const ciphertext = encryptedData.ciphertext
      ? base64ToBytes(encryptedData.ciphertext || "")
      : await fetchEncryptedMediaCiphertext(encryptedData);
    if (!keyBytes.length || !iv.length || !ciphertext.length) return "";
    const mediaKey = await crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, mediaKey, ciphertext);
    if (encryptedData.compression === "gzip") {
      const unpacked = await gunzipBytes(new Uint8Array(plaintext));
      if (!unpacked) throw new Error("MEDIA_DECOMPRESSION_FAILED");
      return decoder.decode(unpacked);
    }
    return decoder.decode(plaintext);
  }

  async function fetchEncryptedMediaCiphertext(encryptedData = {}) {
    const mediaId = String(encryptedData.mediaId || encryptedData.media_id || "").trim();
    const url = String(encryptedData.url || encryptedData.mediaUrl || "").trim() || (mediaId ? `/api/media/${encodeURIComponent(mediaId)}` : "");
    if (!url) return new Uint8Array();
    const response = await fetch(buildApiUrl(url), {
      headers: getAuthHeaders({}),
      cache: "force-cache"
    });
    if (!response.ok) throw new Error(`MEDIA_${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
  }

  async function uploadEncryptedMediaPayload(media = {}, encryptedData = {}, chat = null) {
    if (!encryptedData?.ciphertext) return null;
    const payload = await api("/api/media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chatId: Number(chat?.id || media.accessChatId || state.activeChatId || 0),
        media: {
          type: media.type || "file",
          mimeType: media.mimeType || "",
          name: media.name || "",
          size: Number(media.size || encryptedData.originalSize || 0),
          durationMs: Number(media.durationMs || 0),
          accessChatId: Number(chat?.id || media.accessChatId || state.activeChatId || 0)
        },
        encryptedData
      })
    });
    return payload?.media || null;
  }

  async function protectOutgoingPayloadMedia(payloadObject = {}, chat = null) {
    const payload = { ...(payloadObject || {}) };
    if (!payload.media?.dataUrl || payload.media.encryptedData) return payload;
    const encryptedData = await encryptMediaDataUrl(payload.media.dataUrl);
    let mediaRef = null;
    try {
      mediaRef = await uploadEncryptedMediaPayload(payload.media, encryptedData, chat);
    } catch {}
    const protectedEncryptedData = mediaRef
      ? {
        ...encryptedData,
        ciphertext: "",
        mediaId: mediaRef.mediaId,
        url: mediaRef.url,
        sha256: mediaRef.sha256,
        storedSize: mediaRef.size
      }
      : encryptedData;
    payload.media = {
      ...payload.media,
      access: "chat-members",
      accessChatId: Number(chat?.id || state.activeChatId || 0),
      storage: mediaRef ? "server-file" : "inline",
      mediaId: mediaRef?.mediaId || "",
      encryptedData: protectedEncryptedData
    };
    delete payload.media.dataUrl;
    return payload;
  }

  async function unlockIncomingMediaPayload(payloadObject = {}, message = {}) {
    const payload = { ...(payloadObject || {}) };
    if (!payload.media) return payload;
    payload.media = {
      ...payload.media,
      access: payload.media.access || "chat-members",
      accessChatId: Number(payload.media.accessChatId || message.chatId || state.activeChatId || 0)
    };
    if (payload.media.encryptedData && !payload.media.dataUrl) {
      try {
        payload.media.dataUrl = await decryptMediaDataUrl(payload.media.encryptedData);
      } catch {
        payload.media.locked = true;
      }
    }
    return payload;
  }

  function canAccessMedia(media = {}) {
    const chatId = Number(media.accessChatId || media.chatId || state.activeChatId || 0);
    if (!state.me?.id || !chatId) return false;
    const chat = findChatById(chatId);
    return Boolean(chat);
  }

  function tagMediaAccess(media = {}, chatId = state.activeChatId) {
    if (!media || typeof media !== "object") return media;
    media.access = media.access || "chat-members";
    media.accessChatId = Number(media.accessChatId || chatId || 0);
    return media;
  }

  function revokeSecureMediaUrls(exceptChatId = 0) {
    const activeMusic = state.musicNotification?.mediaNode || state.activeMediaNode || null;
    const activeMusicUrl = activeMusic ? String(activeMusic.currentSrc || activeMusic.getAttribute?.("src") || activeMusic._scpEphemeralUrl || "") : "";
    for (const record of Array.from(liveMediaBlobUrls)) {
      if (exceptChatId && Number(record.chatId || 0) === Number(exceptChatId)) continue;
      if (activeMusic && (record.media === activeMusic._scpSecureMedia || record.url === activeMusicUrl)) continue;
      URL.revokeObjectURL(record.url);
      if (record.media) mediaBlobUrlByObject.delete(record.media);
      liveMediaBlobUrls.delete(record);
    }
  }

  function revokeSecureMediaUrl(url) {
    if (!url || !String(url).startsWith("blob:")) return;
    URL.revokeObjectURL(url);
    for (const record of Array.from(liveMediaBlobUrls)) {
      if (record.url !== url) continue;
      if (record.media) mediaBlobUrlByObject.delete(record.media);
      liveMediaBlobUrls.delete(record);
    }
  }

  function getMediaDataUrl(media = {}) {
    tagMediaAccess(media);
    if (!canAccessMedia(media)) return "";
    const raw = String(media.dataUrl || "").trim();
    if (!raw) return "";
    if (/^data:/i.test(raw)) {
      cacheMediaPayload(media, { dataUrl: raw });
      return raw;
    }
    if (/^(blob:|https?:)/i.test(raw)) return "";
    if (media.mimeType && /^[a-z0-9+/=\s]+$/i.test(raw)) {
      const dataUrl = `data:${media.mimeType};base64,${raw.replace(/\s+/g, "")}`;
      cacheMediaPayload(media, { dataUrl });
      return dataUrl;
    }
    cacheMediaPayload(media, { dataUrl: raw });
    return raw;
  }

  function resolveMediaSource(media = {}, options = {}) {
    const dataUrl = getMediaDataUrl(media);
    if (!dataUrl || !dataUrl.startsWith("data:") || !window.URL?.createObjectURL) return dataUrl;
    const ephemeral = Boolean(options.ephemeral);
    const cached = ephemeral ? "" : mediaBlobUrlByObject.get(media);
    if (cached) return cached;

    try {
      const match = dataUrl.match(/^data:([^;,]+)?((?:;[^,]+)*),(.*)$/i);
      if (!match) return dataUrl;
      const mimeType = match[1] || media.mimeType || "application/octet-stream";
      const meta = match[2] || "";
      const body = match[3] || "";
      const binary = meta.toLowerCase().includes(";base64")
        ? atob(body.replace(/\s+/g, ""))
        : decodeURIComponent(body);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      const objectUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
      if (!ephemeral) mediaBlobUrlByObject.set(media, objectUrl);
      liveMediaBlobUrls.add({
        url: objectUrl,
        media,
        chatId: Number(media.accessChatId || state.activeChatId || 0)
      });
      return objectUrl;
    } catch {
      return dataUrl;
    }
  }

  function deferSecureMediaSource(mediaNode, media = {}) {
    if (!mediaNode) return;
    mediaNode._scpSecureMedia = media;
    mediaNode.removeAttribute("src");
    mediaNode.preload = "none";
  }

  function activateSecureMediaSource(mediaNode) {
    if (!mediaNode?._scpSecureMedia) return true;
    if (mediaNode.currentSrc || mediaNode.getAttribute("src")) return true;
    const keepAudioSource = mediaNode.tagName === "AUDIO";
    const url = resolveMediaSource(mediaNode._scpSecureMedia, { ephemeral: !keepAudioSource });
    if (!url) return false;
    mediaNode.src = url;
    if (!keepAudioSource && url.startsWith("blob:")) {
      mediaNode._scpEphemeralUrl = url;
      const revokeSoon = () => {
        const activeUrl = mediaNode._scpEphemeralUrl;
        if (!activeUrl) return;
        mediaNode._scpEphemeralUrl = "";
        mediaNode.removeAttribute("src");
        window.setTimeout(() => revokeSecureMediaUrl(activeUrl), 750);
      };
      mediaNode.addEventListener("loadeddata", revokeSoon, { once: true });
      mediaNode.addEventListener("canplay", revokeSoon, { once: true });
    }
    mediaNode.load();
    return true;
  }

  function dataUrlToBlob(dataUrl = "", fallbackType = "application/octet-stream") {
    const match = String(dataUrl || "").match(/^data:([^;,]+)?((?:;[^,]+)*),(.*)$/i);
    if (!match) return null;
    const mimeType = match[1] || fallbackType;
    const meta = match[2] || "";
    const body = match[3] || "";
    const binary = meta.toLowerCase().includes(";base64")
      ? atob(body.replace(/\s+/g, ""))
      : decodeURIComponent(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mimeType });
  }

  function drawBitmapToCanvas(canvas, bitmap, options = {}) {
    const fixedSize = Number(options.fixedSize || 0);
    const fillWidth = Number(options.fillWidth || 0);
    const fillHeight = Number(options.fillHeight || 0);
    const maxEdge = fixedSize || Number(options.maxEdge || 1200);
    const sourceWidth = Math.max(1, bitmap.width || bitmap.naturalWidth || 1);
    const sourceHeight = Math.max(1, bitmap.height || bitmap.naturalHeight || 1);
    if (fillWidth > 0 && fillHeight > 0) {
      canvas.width = fillWidth;
      canvas.height = fillHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const sourceRatio = sourceWidth / sourceHeight;
      const targetRatio = fillWidth / fillHeight;
      let sx = 0;
      let sy = 0;
      let sw = sourceWidth;
      let sh = sourceHeight;
      if (sourceRatio > targetRatio) {
        sw = sourceHeight * targetRatio;
        sx = (sourceWidth - sw) / 2;
      } else {
        sh = sourceWidth / targetRatio;
        sy = (sourceHeight - sh) / 2;
      }
      ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, fillWidth, fillHeight);
      return;
    }
    const scale = fixedSize ? 1 : Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight));
    canvas.width = fixedSize || Math.max(1, Math.round(sourceWidth * scale));
    canvas.height = fixedSize || Math.max(1, Math.round(sourceHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (fixedSize) {
      const side = Math.min(sourceWidth, sourceHeight);
      const sx = Math.max(0, (sourceWidth - side) / 2);
      const sy = Math.max(0, (sourceHeight - side) / 2);
      ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, fixedSize, fixedSize);
    } else {
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    }
  }

  function getMediaPlaceholderSize(media = {}, options = {}) {
    const fixedSize = Number(options.fixedSize || 0);
    const fillWidth = Number(options.fillWidth || 0);
    const fillHeight = Number(options.fillHeight || 0);
    const maxEdge = Number(options.maxEdge || options.defaultSize || 260);
    const mediaWidth = Number(media.width || media.naturalWidth || media.videoWidth || 0);
    const mediaHeight = Number(media.height || media.naturalHeight || media.videoHeight || 0);
    if (fillWidth > 0 && fillHeight > 0) return { width: fillWidth, height: fillHeight };
    if (fixedSize > 0) return { width: fixedSize, height: fixedSize };
    if (mediaWidth > 0 && mediaHeight > 0) {
      const scale = Math.min(1, maxEdge / Math.max(mediaWidth, mediaHeight));
      return {
        width: Math.max(1, Math.round(mediaWidth * scale)),
        height: Math.max(1, Math.round(mediaHeight * scale))
      };
    }
    const defaultWidth = Number(options.defaultWidth || maxEdge || 260);
    const defaultHeight = Number(options.defaultHeight || options.defaultWidth || defaultWidth);
    return {
      width: Math.max(1, Math.round(defaultWidth)),
      height: Math.max(1, Math.round(defaultHeight))
    };
  }

  function prepareMediaPlaceholder(node, media = {}, options = {}) {
    if (!node) return;
    const size = getMediaPlaceholderSize(media, options);
    if (node.tagName === "CANVAS") {
      node.width = size.width;
      node.height = size.height;
      const thumbnail = String(media.thumbnailDataUrl || "").trim();
      if (thumbnail.startsWith("data:image/")) {
        const image = new Image();
        image.decoding = "async";
        image.onload = () => {
          try {
            drawBitmapToCanvas(node, image, options);
          } catch {}
          image.onload = null;
          image.onerror = null;
        };
        image.onerror = () => {
          image.onload = null;
          image.onerror = null;
        };
        image.src = thumbnail;
      }
    } else {
      node.style.aspectRatio = `${size.width} / ${size.height}`;
    }
    node.classList.add("media-placeholder-loading");
    if (options.square) node.classList.add("media-placeholder-square");
  }

  function completeMediaPlaceholder(node) {
    node?.classList?.remove("media-placeholder-loading", "media-placeholder-empty");
  }

  function drawSecureImageToCanvas(canvas, media = {}, options = {}) {
    const dataUrl = getMediaDataUrl(media);
    if (!canvas || !dataUrl) {
      canvas?.classList.add("media-placeholder-empty");
      if (media?.locked) canvas?.classList.add("media-locked");
      return;
    }
    const blob = dataUrlToBlob(dataUrl, media.mimeType || "image/png");
    if (blob && window.createImageBitmap && !/svg/i.test(blob.type)) {
      createImageBitmap(blob)
        .then((bitmap) => {
          drawBitmapToCanvas(canvas, bitmap, options);
          bitmap.close?.();
          completeMediaPlaceholder(canvas);
        })
        .catch(() => {
          canvas.classList.add("media-locked");
          canvas.classList.remove("media-placeholder-loading");
        });
      return;
    }
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      drawBitmapToCanvas(canvas, image, options);
      completeMediaPlaceholder(canvas);
      image.onload = null;
      image.onerror = null;
      image.removeAttribute("src");
    };
    image.onerror = () => {
      canvas.classList.add("media-locked");
      canvas.classList.remove("media-placeholder-loading");
    };
    image.src = dataUrl;
  }

  function createSecureImageCanvas(media = {}, className = "image-attachment", options = {}) {
    const canvas = document.createElement("canvas");
    canvas.className = className;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", options.alt || media.name || "Изображение");
    prepareMediaPlaceholder(canvas, media, options);
    window.requestAnimationFrame(() => drawSecureImageToCanvas(canvas, media, options));
    return canvas;
  }

  function closeMediaViewer() {
    if (!el.mediaViewer || !el.mediaViewerStage) return;
    el.mediaViewerStage.querySelectorAll("audio, video").forEach((node) => {
      node.pause?.();
      node.removeAttribute("src");
      node.load?.();
    });
    el.mediaViewerStage.replaceChildren();
    el.mediaViewer.classList.add("hidden");
    document.body.classList.remove("media-viewer-open");
  }

  function openMediaViewer(media = {}, type = "image") {
    if (!el.mediaViewer || !el.mediaViewerStage) return;
    tagMediaAccess(media, state.activeChatId);
    const source = type === "image" ? getMediaDataUrl(media) : resolveMediaSource(media);
    if (!source) {
      setStatus(el.appStatusBar, "Медиа доступно только участникам этого чата.", "error");
      return;
    }
    el.mediaViewerStage.replaceChildren();
    if (type === "video") {
      const video = document.createElement("video");
      video.className = "media-viewer-media";
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.src = source;
      el.mediaViewerStage.appendChild(video);
      video.play?.().catch(() => {});
    } else {
      const image = document.createElement("img");
      image.className = "media-viewer-media";
      image.alt = media.name || "Изображение";
      image.src = source;
      el.mediaViewerStage.appendChild(image);
    }
    document.body.classList.add("media-viewer-open");
    el.mediaViewer.classList.remove("hidden");
  }

  function getMediaDuration(mediaNode) {
    const duration = Number(mediaNode?.duration || 0);
    return Number.isFinite(duration) && duration > 0 ? duration : 0;
  }

  function getMusicNotificationTitle(mediaNode, fallback = "Музыка") {
    return String(mediaNode?._scpMusicTitle || mediaNode?._scpSecureMedia?.name || fallback || "Музыка").trim() || "Музыка";
  }

  function getMusicNotificationArtist(mediaNode, fallback = "ScpGram") {
    return String(mediaNode?._scpMusicArtist || mediaNode?._scpSecureMedia?.artist || fallback || "ScpGram").trim() || "ScpGram";
  }

  function getMusicNotificationArtwork(mediaNode) {
    return String(
      mediaNode?._scpMusicArtwork ||
      mediaNode?._scpSecureMedia?.coverDataUrl ||
      mediaNode?._scpSecureMedia?.artworkUrl ||
      mediaNode?._scpSecureMedia?.musicCoverDataUrl ||
      ""
    ).trim();
  }

  function getMusicIdentity(mediaNode, fallback = "") {
    return String(
      mediaNode?._scpMusicIdentity ||
      mediaNode?._scpProfileMusicUrl ||
      mediaNode?._scpSecureMedia?._scpMusicIdentity ||
      mediaNode?.currentSrc ||
      mediaNode?.src ||
      fallback ||
      ""
    ).trim();
  }

  function getReusableMusicAudio(identity) {
    const target = String(identity || "").trim();
    if (!target) return null;
    return [state.musicNotification?.mediaNode, state.activeMediaNode].find((node) => {
      return node?.tagName === "AUDIO" && getMusicIdentity(node) === target;
    }) || null;
  }

  function getAudioMessageIdentity(message = {}) {
    const media = message.media || {};
    return [
      "message-audio",
      Number(message.chatId || state.activeChatId || 0),
      Number(message.id || 0),
      String(media.name || ""),
      Number(media.size || 0),
      String(media.mimeType || "")
    ].join(":");
  }

  function syncLinkedMusicPlayers(mediaNode) {
    const identity = getMusicIdentity(mediaNode);
    if (!identity) return;
    const duration = getMediaDuration(mediaNode);
    const current = Math.max(0, Number(mediaNode?.currentTime || 0));
    const percent = duration ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
    document.querySelectorAll("[data-music-identity]").forEach((wrapper) => {
      if (wrapper.dataset.musicIdentity !== identity) return;
      wrapper.classList.toggle("playing", Boolean(mediaNode && !mediaNode.paused));
      wrapper.style.setProperty("--player-progress", `${percent}%`);
      const progress = wrapper.querySelector(".player-progress");
      if (progress) {
        progress.value = String(percent);
        progress.style.setProperty("--player-progress", `${percent}%`);
        progress.disabled = !duration && mediaNode.readyState < 1;
      }
      const title = wrapper.querySelector(".player-title");
      if (title) title.textContent = getMusicNotificationTitle(mediaNode);
      const artist = wrapper.querySelector(".player-artist");
      if (artist) artist.textContent = getMusicNotificationArtist(mediaNode);
      const time = wrapper.querySelector(".player-time");
      if (time) {
        time.textContent = duration
          ? `${formatMediaDuration(current)} / ${formatMediaDuration(duration)}`
          : formatMediaDuration(current);
      }
      const play = wrapper.querySelector(".player-play");
      if (play) play.setAttribute("aria-label", mediaNode.paused ? "Воспроизвести" : "Пауза");
    });
  }

  function ensureMusicNotificationListeners(mediaNode) {
    if (!mediaNode || mediaNode._scpMusicNotificationBound === "1") return;
    mediaNode._scpMusicNotificationBound = "1";
    ["loadedmetadata", "durationchange", "loadeddata", "timeupdate", "canplay", "play", "playing", "pause", "seeked", "volumechange"].forEach((eventName) => {
      mediaNode.addEventListener(eventName, () => {
        if (state.musicNotification?.mediaNode === mediaNode) syncMusicNotification();
        syncLinkedMusicPlayers(mediaNode);
      });
    });
    mediaNode.addEventListener("ended", () => {
      syncLinkedMusicPlayers(mediaNode);
      if (handleMusicPlatformAudioEnded(mediaNode)) return;
      if (state.musicNotification?.mediaNode === mediaNode) {
        el.musicNotification?.classList.add("hidden");
        document.body?.classList.remove("global-music-visible");
        updateMediaSession(mediaNode);
      }
    });
  }

  function updateMediaSession(mediaNode) {
    if (!("mediaSession" in navigator) || !mediaNode) return;
    const title = getMusicNotificationTitle(mediaNode);
    const artist = getMusicNotificationArtist(mediaNode);
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist,
        album: "Мессенджер"
      });
      if (mediaNode._scpMusicArtwork || mediaNode._scpMusicAlbum) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist,
          album: mediaNode._scpMusicAlbum || "ScpGram Music",
          artwork: mediaNode._scpMusicArtwork ? [
            { src: mediaNode._scpMusicArtwork, sizes: "512x512", type: "image/jpeg" }
          ] : []
        });
      }
      navigator.mediaSession.playbackState = mediaNode.paused ? "paused" : "playing";
      navigator.mediaSession.setActionHandler("play", () => mediaNode.play().catch(() => {}));
      navigator.mediaSession.setActionHandler("pause", () => mediaNode.pause());
      navigator.mediaSession.setActionHandler("stop", () => stopMusicNotification(true));
      navigator.mediaSession.setActionHandler("previoustrack", () => {
        const previous = getNextMusicPlatformTrack(-1);
        if (previous) playMusicPlatformTrack(previous, { autoplay: true }).catch(() => {});
      });
      navigator.mediaSession.setActionHandler("nexttrack", () => {
        const next = getNextMusicPlatformTrack(1);
        if (next) playMusicPlatformTrack(next, { autoplay: true }).catch(() => {});
      });
      navigator.mediaSession.setActionHandler("seekbackward", () => {
        mediaNode.currentTime = Math.max(0, Number(mediaNode.currentTime || 0) - 10);
      });
      navigator.mediaSession.setActionHandler("seekforward", () => {
        const duration = getMediaDuration(mediaNode);
        mediaNode.currentTime = duration ? Math.min(duration, Number(mediaNode.currentTime || 0) + 10) : Number(mediaNode.currentTime || 0) + 10;
      });
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (typeof details.seekTime === "number") mediaNode.currentTime = details.seekTime;
      });
      const duration = getMediaDuration(mediaNode);
      if (navigator.mediaSession.setPositionState && duration) {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: Number(mediaNode.playbackRate || 1),
          position: Math.min(duration, Math.max(0, Number(mediaNode.currentTime || 0)))
        });
      }
    } catch {}
  }

  function syncMusicNotification() {
    const mediaNode = state.musicNotification?.mediaNode || null;
    document.body?.classList.toggle("global-music-visible", Boolean(mediaNode && el.musicNotification && !el.musicNotification.classList.contains("hidden")));
    if (!mediaNode || !el.musicNotification || el.musicNotification.classList.contains("hidden")) {
      el.musicNotification?.classList.remove("music-notification-expanded");
      el.musicNotification?.removeAttribute("data-music-surface");
      document.body?.classList.remove("global-music-expanded");
    }
    if (!mediaNode || !el.musicNotification || el.musicNotification.classList.contains("hidden")) return;
    placeMusicNotification();
    const duration = getMediaDuration(mediaNode);
    const current = Math.max(0, Number(mediaNode.currentTime || 0));
    const percent = duration ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
    el.musicNotification.classList.toggle("playing", !mediaNode.paused);
    if (el.musicNotificationTitle) el.musicNotificationTitle.textContent = getMusicNotificationTitle(mediaNode);
    if (el.musicNotificationArtist) el.musicNotificationArtist.textContent = getMusicNotificationArtist(mediaNode);
    if (el.musicNotificationCover) {
      const artwork = getMusicNotificationArtwork(mediaNode);
      el.musicNotificationCover.classList.toggle("has-cover", Boolean(artwork));
      el.musicNotificationCover.style.backgroundImage = artwork ? `url("${artwork.replace(/"/g, "%22")}")` : "";
      const label = el.musicNotificationCover.querySelector("span");
      if (label) label.textContent = artwork ? "" : shortName(getMusicNotificationTitle(mediaNode) || "S");
    }
    if (el.musicNotificationSeek) {
      el.musicNotificationSeek.value = String(percent);
      el.musicNotificationSeek.disabled = !duration && mediaNode.readyState < 1;
      el.musicNotificationSeek.style.setProperty("--music-progress", `${percent}%`);
    }
    if (el.musicNotificationTime) {
      el.musicNotificationTime.textContent = duration
        ? `${formatMediaDuration(current)} / ${formatMediaDuration(duration)}`
        : formatMediaDuration(current);
    }
    if (el.musicNotificationVolume) el.musicNotificationVolume.value = String(mediaNode.muted ? 0 : mediaNode.volume);
    updateMediaSession(mediaNode);
    syncLinkedMusicPlayers(mediaNode);
  }

  function insertMusicNotification(host, { before = null, after = null, surface = "chat" } = {}) {
    if (!host || !el.musicNotification) return;
    let reference = before || null;
    if (after && after.parentNode === host) reference = after.nextSibling;
    if (reference === el.musicNotification) {
      el.musicNotification.dataset.musicSurface = surface;
      return;
    }
    if (el.musicNotification.parentNode !== host || el.musicNotification.nextSibling !== reference) {
      host.insertBefore(el.musicNotification, reference);
    }
    el.musicNotification.dataset.musicSurface = surface;
  }

  function placeMusicNotification() {
    if (!el.musicNotification || el.musicNotification.classList.contains("hidden")) return;
    const chatList = document.getElementById("chatList");
    const legacyMenuPlayer = document.getElementById("scpMainMenuMusicPlayer");
    if (legacyMenuPlayer) legacyMenuPlayer.classList.add("hidden");

    if (document.body.classList.contains("profile-home-mode") && el.profileHome && !el.profileHome.classList.contains("hidden")) {
      const card = el.profileHome.querySelector(".scp-profile-card") || el.profileHome.querySelector(".profile-home-card") || el.profileHome;
      const hero = card.querySelector?.(".scp-profile-hero") || null;
      insertMusicNotification(card, { after: hero, before: card.firstChild, surface: "profile" });
      return;
    }

    if (document.body.classList.contains("settings-home-mode") && el.settingsHome && !el.settingsHome.classList.contains("hidden")) {
      const modalContent = el.settingsHome.querySelector("#settingsModal .modal-content") || el.settingsHome.querySelector(".modal-content") || el.settingsHome;
      const header = modalContent.querySelector?.(".modal-header") || null;
      insertMusicNotification(modalContent, { after: header, before: modalContent.firstChild, surface: "settings" });
      return;
    }

    const hasOpenChat = Boolean(Number(state.activeChatId || 0)) && state.activeTab === "chats";
    const chatScreenVisible = hasOpenChat && (window.innerWidth > 768 || document.body.classList.contains("mobile-chat-open"));
    if (chatScreenVisible && el.chat && !document.body.classList.contains("news-home-mode") && !document.body.classList.contains("calls-home-mode")) {
      insertMusicNotification(el.chat, { after: el.chatHeader, before: el.chat.firstChild, surface: "chat" });
      return;
    }

    if (chatList?.classList.contains("scp-main-menu") && !chatList.classList.contains("hidden")) {
      insertMusicNotification(chatList, { before: document.getElementById("chatListContent"), surface: "menu" });
      return;
    }

    if (el.chat) insertMusicNotification(el.chat, { after: el.chatHeader, before: el.chat.firstChild, surface: "chat" });
  }

  function setMusicNotificationExpanded(expanded) {
    if (!el.musicNotification || el.musicNotification.classList.contains("hidden")) {
      document.body?.classList.remove("global-music-expanded");
      return;
    }
    el.musicNotification.classList.toggle("music-notification-expanded", Boolean(expanded));
    document.body?.classList.toggle("global-music-expanded", Boolean(expanded));
  }

  function showMusicNotification(mediaNode, wrapper = null, title = "Музыка", artist = "ScpGram") {
    if (!mediaNode || mediaNode.tagName !== "AUDIO" || !el.musicNotification) return;
    mediaNode._scpMusicTitle = title || getMusicNotificationTitle(mediaNode);
    mediaNode._scpMusicArtist = artist || getMusicNotificationArtist(mediaNode);
    ensureMusicNotificationListeners(mediaNode);
    state.musicNotification = { mediaNode, wrapper };
    el.musicNotification.classList.remove("hidden");
    document.body?.classList.add("global-music-visible");
    placeMusicNotification();
    syncMusicNotification();
  }

  function stopMusicNotification(hide = false) {
    const mediaNode = state.musicNotification?.mediaNode || state.activeMediaNode || null;
    if (mediaNode) {
      mediaNode.pause();
      try { mediaNode.currentTime = 0; } catch {}
    }
    if (hide) {
      el.musicNotification?.classList.add("hidden");
      document.body?.classList.remove("global-music-visible");
      setMusicNotificationExpanded(false);
    }
    syncMusicNotification();
  }

  el.musicNotification?.addEventListener("pointerenter", () => setMusicNotificationExpanded(true));
  el.musicNotification?.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "touch") return;
    setMusicNotificationExpanded(false);
  });
  el.musicNotification?.addEventListener("pointerdown", () => setMusicNotificationExpanded(true));
  document.addEventListener("pointerdown", (event) => {
    if (!el.musicNotification || el.musicNotification.classList.contains("hidden")) return;
    if (event.target instanceof Node && el.musicNotification.contains(event.target)) return;
    setMusicNotificationExpanded(false);
  });
  new MutationObserver(() => placeMusicNotification()).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"]
  });

  el.musicNotification?.addEventListener("click", (event) => {
    const action = event.target instanceof Element ? event.target.closest("[data-music-action]")?.dataset?.musicAction : "";
    const mediaNode = state.musicNotification?.mediaNode || null;
    if (!action || !mediaNode) return;
    event.preventDefault();
    event.stopPropagation();
    if (action === "toggle") {
      if (mediaNode.paused) mediaNode.play().catch(() => {});
      else mediaNode.pause();
    }
    if (action === "stop") stopMusicNotification(false);
    if (action === "close") stopMusicNotification(true);
  });
  el.musicNotificationSeek?.addEventListener("input", (event) => {
    const mediaNode = state.musicNotification?.mediaNode || null;
    const duration = getMediaDuration(mediaNode);
    if (!mediaNode || !duration) return;
    mediaNode.currentTime = (Number(event.target.value || 0) / 100) * duration;
    syncMusicNotification();
  });
  el.musicNotificationVolume?.addEventListener("input", (event) => {
    const mediaNode = state.musicNotification?.mediaNode || null;
    if (!mediaNode) return;
    mediaNode.volume = Math.min(1, Math.max(0, Number(event.target.value || 0)));
    mediaNode.muted = mediaNode.volume <= 0;
    syncMusicNotification();
  });

  function wireMediaPlayer(wrapper, mediaNode, progress, timeNode, playBtn, options = {}) {
    if (!mediaNode) return;
    if (options.title) mediaNode._scpMusicTitle = options.title;
    if (options.artist) mediaNode._scpMusicArtist = options.artist;
    if (options.identity) mediaNode._scpMusicIdentity = options.identity;
    if (wrapper && options.identity) wrapper.dataset.musicIdentity = options.identity;
    mediaNode._scpPlayerWrapper = wrapper;
    mediaNode.controls = false;
    mediaNode.addEventListener("click", (event) => event.stopPropagation());
    progress?.addEventListener("click", (event) => event.stopPropagation());
    playBtn?.addEventListener("click", (event) => event.stopPropagation());

    const getDuration = () => getMediaDuration(mediaNode);
    const isCurrentWrapper = () => mediaNode._scpPlayerWrapper === wrapper && wrapper.isConnected;

    const sync = () => {
      if (!isCurrentWrapper()) return;
      const duration = getDuration();
      const current = Math.max(0, Number(mediaNode.currentTime || 0));
      const percent = duration ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
      wrapper.style.setProperty("--player-progress", `${percent}%`);
      if (progress) {
        progress.value = String(percent);
        progress.style.setProperty("--player-progress", `${percent}%`);
        progress.disabled = !duration && mediaNode.readyState < 1;
      }
      if (timeNode) timeNode.textContent = duration
        ? `${formatMediaDuration(current)} / ${formatMediaDuration(duration)}`
        : formatMediaDuration(current);
      wrapper.classList.toggle("is-paused", Boolean(mediaNode.paused));
      if (playBtn) {
        playBtn.classList.toggle("is-playing", !mediaNode.paused);
        playBtn.setAttribute("aria-label", mediaNode.paused ? "Воспроизвести" : "Пауза");
      }
      let bufferedPercent = 0;
      try {
        const bufferedRange = mediaNode.buffered;
        if (bufferedRange && bufferedRange.length && duration) {
          bufferedPercent = Math.min(100, (bufferedRange.end(bufferedRange.length - 1) / duration) * 100);
        }
      } catch {}
      wrapper.style.setProperty("--player-buffered", `${bufferedPercent}%`);
      if (state.musicNotification?.mediaNode === mediaNode) syncMusicNotification();
    };

    const seekFromProgress = () => {
      const duration = getDuration();
      if (!duration || !progress) return;
      mediaNode.currentTime = (Number(progress.value || 0) / 100) * duration;
      sync();
    };

    playBtn?.addEventListener("click", () => {
      mediaNode._scpPlayerWrapper = wrapper;
      if (mediaNode.paused) {
        wrapper.classList.remove("player-error");
        wrapper.classList.add("player-loading");
        if (!activateSecureMediaSource(mediaNode)) {
          wrapper.classList.remove("player-loading");
          wrapper.classList.add("player-error");
          if (timeNode) timeNode.textContent = "Нет доступа";
          return;
        }
        const activeMusic = state.musicNotification?.mediaNode || null;
        if (activeMusic && activeMusic !== mediaNode && !activeMusic.paused) activeMusic.pause();
        document.querySelectorAll("audio, video").forEach((node) => {
          if (node !== mediaNode && !node.paused) node.pause();
        });
        if (mediaNode.readyState === 0) mediaNode.load();
        mediaNode.play().catch(() => {
          wrapper.classList.remove("player-loading");
          wrapper.classList.add("player-error");
          if (timeNode) timeNode.textContent = "Не воспроизводится";
        });
      }
      else mediaNode.pause();
      sync();
    });
    progress?.addEventListener("input", seekFromProgress);
    progress?.addEventListener("change", seekFromProgress);
    mediaNode.addEventListener("loadedmetadata", sync);
    mediaNode.addEventListener("durationchange", sync);
    mediaNode.addEventListener("loadeddata", sync);
    mediaNode.addEventListener("timeupdate", sync);
    mediaNode.addEventListener("canplay", sync);
    mediaNode.addEventListener("waiting", () => {
      if (!isCurrentWrapper()) return;
      wrapper.classList.add("player-loading");
    });
    mediaNode.addEventListener("seeking", () => {
      if (!isCurrentWrapper()) return;
      wrapper.classList.add("player-loading");
    });
    mediaNode.addEventListener("seeked", () => {
      if (!isCurrentWrapper()) return;
      wrapper.classList.remove("player-loading");
      sync();
    });
    mediaNode.addEventListener("error", () => {
      if (!isCurrentWrapper()) return;
      wrapper.classList.remove("player-loading");
      wrapper.classList.add("player-error");
      mediaNode.controls = true;
      wrapper.classList.add("player-native-fallback");
      if (timeNode) timeNode.textContent = "Не воспроизводится";
    });
    mediaNode.addEventListener("play", () => {
      if (!isCurrentWrapper()) return;
      state.activeMediaNode = mediaNode;
      wrapper.classList.add("playing");
      wrapper.classList.remove("player-loading", "player-error");
      if (mediaNode.tagName === "AUDIO") showMusicNotification(mediaNode, wrapper, options.title || getMusicNotificationTitle(mediaNode), options.artist || getMusicNotificationArtist(mediaNode));
      sync();
    });
    mediaNode.addEventListener("playing", () => {
      if (!isCurrentWrapper()) return;
      wrapper.classList.add("playing");
      wrapper.classList.remove("player-loading", "player-error");
      if (mediaNode.tagName === "AUDIO") showMusicNotification(mediaNode, wrapper, options.title || getMusicNotificationTitle(mediaNode), options.artist || getMusicNotificationArtist(mediaNode));
      sync();
    });
    mediaNode.addEventListener("pause", () => {
      if (!isCurrentWrapper()) return;
      wrapper.classList.remove("playing");
      wrapper.classList.remove("player-loading");
      if (state.musicNotification?.mediaNode === mediaNode) syncMusicNotification();
      sync();
    });
    mediaNode.addEventListener("ended", () => {
      if (!isCurrentWrapper()) return;
      wrapper.classList.remove("playing");
      wrapper.classList.remove("player-loading");
      if (progress) {
        progress.value = "0";
        progress.style.setProperty("--player-progress", "0%");
      }
      if (state.musicNotification?.mediaNode === mediaNode) {
        el.musicNotification?.classList.add("hidden");
        document.body?.classList.remove("global-music-visible");
        updateMediaSession(mediaNode);
      }
      sync();
    });
    if (!mediaNode._scpSecureMedia && mediaNode.readyState === 0) mediaNode.load();
    sync();
  }

  function attachAudioVisualizer(wrapper, audio, wave) {
    if (!wrapper || !audio || !wave) return;
    const bars = Array.from(wave.querySelectorAll("span"));
    if (!bars.length) return;
    let rafId = 0;

    const setCalmWave = () => {
      bars.forEach((bar, index) => {
        const height = 22 + ((index * 7) % 20);
        bar.style.setProperty("--wave-h", `${height}%`);
      });
    };

    const ensureGraph = () => {
      if (audio._scpAudioGraph) return audio._scpAudioGraph;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      const ctx = window.scpAudioContext || new AudioContextClass();
      window.scpAudioContext = ctx;
      try {
        const source = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);
        analyser.connect(ctx.destination);
        audio._scpAudioGraph = {
          ctx,
          analyser,
          data: new Uint8Array(analyser.frequencyBinCount)
        };
        return audio._scpAudioGraph;
      } catch {
        audio._scpAudioGraph = null;
        return null;
      }
    };

    const tick = () => {
      if (audio.paused || audio.ended) {
        setCalmWave();
        rafId = 0;
        return;
      }
      const graph = ensureGraph();
      if (graph) {
        graph.analyser.getByteFrequencyData(graph.data);
        bars.forEach((bar, index) => {
          const sample = graph.data[(index * 2) % graph.data.length] || 0;
          const height = 18 + Math.min(82, Math.round((sample / 255) * 90));
          bar.style.setProperty("--wave-h", `${height}%`);
        });
      } else {
        bars.forEach((bar, index) => {
          const phase = (Date.now() / 110) + index;
          const height = 24 + Math.abs(Math.sin(phase)) * 60;
          bar.style.setProperty("--wave-h", `${height}%`);
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    audio.addEventListener("play", () => {
      const graph = ensureGraph();
      graph?.ctx?.resume?.().catch(() => {});
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    });
    audio.addEventListener("pause", () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
      setCalmWave();
    });
    audio.addEventListener("ended", setCalmWave);
    setCalmWave();
  }

  const M3_PLAYER_ICONS = {
    play: '<svg class="m3-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8.5 5.9v12.2c0 .95 1.05 1.53 1.85 1.02l9.65-6.1a1.22 1.22 0 0 0 0-2.04L10.35 4.88c-.8-.51-1.85.07-1.85 1.02Z"/></svg>',
    pause: '<svg class="m3-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5.5h3.2v13H7zM13.8 5.5H17v13h-3.2z"/></svg>',
    volumeUp: '<svg class="m3-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9.5v5c0 .55.45 1 1 1h2.7l3.3 3.15c.63.6 1.67.16 1.67-.72V6.07c0-.88-1.04-1.32-1.67-.72L7.7 8.5H5c-.55 0-1 .45-1 1Z"/><path fill="currentColor" d="M15.5 12a3.5 3.5 0 0 0-2-3.16v6.31A3.5 3.5 0 0 0 15.5 12Zm-2-7.6v2.1a5.99 5.99 0 0 1 0 11v2.1a8.01 8.01 0 0 0 0-15.2Z"/></svg>',
    volumeOff: '<svg class="m3-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9.5v5c0 .55.45 1 1 1h2.7l3.3 3.15c.63.6 1.67.16 1.67-.72V6.07c0-.88-1.04-1.32-1.67-.72L7.7 8.5H5c-.55 0-1 .45-1 1Z"/><path fill="currentColor" d="m19.3 9.3-1.3 1.3-1.3-1.3a1 1 0 1 0-1.4 1.4L16.58 12l-1.3 1.3a1 1 0 1 0 1.42 1.4L18 13.42l1.3 1.3a1 1 0 1 0 1.4-1.42L19.42 12l1.3-1.3a1 1 0 0 0-1.42-1.4Z"/></svg>',
    fullscreen: '<svg class="m3-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 14c-.55 0-1 .45-1 1v3c0 .55.45 1 1 1h3c.55 0 1-.45 1-1s-.45-1-1-1H7v-2c0-.55-.45-1-1-1Zm-1-5c0 .55.45 1 1 1s1-.45 1-1V7h2c.55 0 1-.45 1-1s-.45-1-1-1H6c-.55 0-1 .45-1 1v3Zm11 7h-2c-.55 0-1 .45-1 1s.45 1 1 1h3c.55 0 1-.45 1-1v-3c0-.55-.45-1-1-1s-1 .45-1 1v2ZM14 6c0 .55.45 1 1 1h2v2c0 .55.45 1 1 1s1-.45 1-1V6c0-.55-.45-1-1-1h-3c-.55 0-1 .45-1 1Z"/></svg>',
    speed: '<svg class="m3-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.38 8.57l-1.23 1.85a8 8 0 0 1-.22 7.58H5.07A8 8 0 0 1 15.58 6.85l1.85-1.23A10 10 0 0 0 3.35 19a2 2 0 0 0 1.72 1h13.85a2 2 0 0 0 1.74-1 10 10 0 0 0-.27-10.44Zm-9.79 6.84a2 2 0 0 0 2.83 0l5.66-8.49-8.49 5.66a2 2 0 0 0 0 2.83Z"/></svg>'
  };

  function buildPlayerIconButton(className, iconKey, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.innerHTML = M3_PLAYER_ICONS[iconKey] || "";
    button.setAttribute("aria-label", label);
    button.title = label;
    return button;
  }

  function buildPlayerSpinner() {
    const spinner = document.createElement("span");
    spinner.className = "player-spinner";
    spinner.setAttribute("aria-hidden", "true");
    return spinner;
  }

  function createAudioPlayer(message, compact = false) {
    const media = message.media || {};
    tagMediaAccess(media, message.chatId || state.activeChatId);
    const identity = getAudioMessageIdentity(message);
    media._scpMusicIdentity = identity;
    const isVoice = message.mediaType === "voice" || message.media?.type === "voice";
    const wrapper = document.createElement("div");
    wrapper.className = `custom-player tg-audio-player m3-audio-player${compact ? " compact" : ""}`;

    const audio = getReusableMusicAudio(identity) || document.createElement("audio");
    audio.preload = "metadata";
    if (!audio._scpSecureMedia || getMusicIdentity(audio) !== identity) deferSecureMediaSource(audio, media);
    audio._scpMusicIdentity = identity;
    if (media.mimeType) audio.setAttribute("type", media.mimeType);

    const playBtn = buildPlayerIconButton("player-play m3-play-fab", "play", "Воспроизвести");
    playBtn.append(buildPlayerSpinner());

    const body = document.createElement("div");
    body.className = "player-body";
    const audioTitle = isVoice ? "Голосовое сообщение" : (media.name || "Аудио");
    const sender = getUserLikeById(message.senderId);
    const audioArtist = displayName(sender) || "ScpGram";

    const headRow = document.createElement("div");
    headRow.className = "m3-player-head";
    const title = document.createElement("div");
    title.className = "player-title";
    title.textContent = audioTitle;
    title.title = audioTitle;
    const time = document.createElement("div");
    time.className = "player-time";
    time.textContent = "0:00 / 0:00";
    headRow.append(title, time);

    if (!isVoice) {
      const artist = document.createElement("div");
      artist.className = "player-artist";
      artist.textContent = audioArtist;
      headRow.appendChild(artist);
    }

    const wave = document.createElement("div");
    wave.className = "audio-waveform";
    for (let index = 0; index < 34; index += 1) {
      const bar = document.createElement("span");
      bar.style.setProperty("--i", String(index));
      wave.appendChild(bar);
    }
    const progress = document.createElement("input");
    progress.type = "range";
    progress.min = "0";
    progress.max = "100";
    progress.value = "0";
    progress.className = "player-progress";
    progress.setAttribute("aria-label", "Позиция аудио");

    const seekZone = document.createElement("div");
    seekZone.className = "m3-player-seek";
    const bufferedBar = document.createElement("span");
    bufferedBar.className = "m3-player-buffered";
    seekZone.append(wave, bufferedBar, progress);

    body.append(headRow, seekZone);
    wrapper.append(playBtn, body, audio);
    wireMediaPlayer(wrapper, audio, progress, time, playBtn, { title: audioTitle, artist: audioArtist, identity });
    attachAudioVisualizer(wrapper, audio, wave);
    return wrapper;
  }

  function createVideoPlayer(message, circle = false) {
    const media = message.media || {};
    tagMediaAccess(media, message.chatId || state.activeChatId);
    const wrapper = document.createElement("div");
    wrapper.className = `custom-player ${circle ? "tg-video-note-player" : "yt-video-player"} m3-video-player`;
    prepareMediaPlaceholder(wrapper, media, circle
      ? { fixedSize: 210, square: true }
      : { fillWidth: 720, fillHeight: 720, square: true });

    const video = document.createElement("video");
    video.preload = "metadata";
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    if (media.thumbnailDataUrl) video.poster = media.thumbnailDataUrl;
    deferSecureMediaSource(video, media);
    if (media.mimeType) video.setAttribute("type", media.mimeType);

    const playBtn = buildPlayerIconButton("player-play m3-icon-btn", "play", "Воспроизвести");
    const progress = document.createElement("input");
    progress.type = "range";
    progress.min = "0";
    progress.max = "100";
    progress.value = "0";
    progress.className = "player-progress";
    progress.setAttribute("aria-label", "Позиция видео");
    const time = document.createElement("div");
    time.className = "player-time";
    time.textContent = "0:00 / 0:00";

    const overlay = document.createElement("div");
    overlay.className = "m3-video-overlay";
    const overlayPlay = buildPlayerIconButton("m3-overlay-play", "play", "Воспроизвести");
    overlay.append(overlayPlay, buildPlayerSpinner());

    const controls = document.createElement("div");
    controls.className = "video-player-controls m3-video-controls";

    if (circle) {
      controls.append(playBtn);
    } else {
      const progressRow = document.createElement("div");
      progressRow.className = "m3-controls-row m3-progress-row";
      progressRow.append(progress);

      const buttonRow = document.createElement("div");
      buttonRow.className = "m3-controls-row";

      const muteBtn = buildPlayerIconButton("player-mute m3-icon-btn", "volumeUp", "Звук");
      const volume = document.createElement("input");
      volume.type = "range";
      volume.min = "0";
      volume.max = "1";
      volume.step = "0.01";
      volume.value = "1";
      volume.className = "player-volume m3-volume-slider";
      volume.setAttribute("aria-label", "Громкость");

      const speed = document.createElement("select");
      speed.className = "player-speed m3-speed-chip";
      speed.setAttribute("aria-label", "Скорость");
      ["0.5", "0.75", "1", "1.25", "1.5", "2"].forEach((rate) => {
        const option = document.createElement("option");
        option.value = rate;
        option.textContent = rate === "1" ? "1x" : `${rate}x`;
        speed.appendChild(option);
      });

      const fullscreenBtn = buildPlayerIconButton("player-fullscreen m3-icon-btn", "fullscreen", "Во весь экран");

      const syncMuteIcon = () => {
        const muted = video.muted || video.volume === 0;
        muteBtn.innerHTML = M3_PLAYER_ICONS[muted ? "volumeOff" : "volumeUp"] || "";
        muteBtn.title = muted ? "Включить звук" : "Выключить звук";
        muteBtn.setAttribute("aria-label", muted ? "Включить звук" : "Выключить звук");
        wrapper.classList.toggle("is-muted", muted);
      };
      muteBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        video.muted = !video.muted;
        if (!video.muted && video.volume === 0) {
          video.volume = 1;
          volume.value = "1";
        }
        syncMuteIcon();
      });
      volume.addEventListener("input", (event) => {
        event.stopPropagation();
        video.volume = Number(volume.value || 0);
        video.muted = video.volume <= 0;
        syncMuteIcon();
      });
      speed.addEventListener("change", (event) => {
        event.stopPropagation();
        video.playbackRate = Number(speed.value || 1);
      });
      fullscreenBtn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openMediaViewer(media, "video");
      });
      [muteBtn, volume, speed, fullscreenBtn].forEach((control) => {
        control.addEventListener("click", (event) => event.stopPropagation());
      });

      buttonRow.append(playBtn, time, muteBtn, volume, speed, fullscreenBtn);
      controls.append(progressRow, buttonRow);
      syncMuteIcon();
    }

    wrapper.append(video, overlay, controls);
    wireMediaPlayer(wrapper, video, progress, time, playBtn);
    overlayPlay.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      playBtn.click();
    });
    video.addEventListener("loadedmetadata", () => completeMediaPlaceholder(wrapper));
    video.addEventListener("loadeddata", () => completeMediaPlaceholder(wrapper));
    video.addEventListener("canplay", () => completeMediaPlaceholder(wrapper));
    video.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      playBtn.click();
    });
    if (!circle) {
      video.addEventListener("dblclick", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openMediaViewer(media, "video");
      });
    }
    return wrapper;
  }

  function createFileAttachment(message) {
    const media = message.media || {};
    tagMediaAccess(media, message.chatId || state.activeChatId);
    const wrapper = document.createElement("div");
    wrapper.className = "file-attachment-card";

    const icon = document.createElement("div");
    icon.className = "file-attachment-icon";
    icon.textContent = "ФАЙЛ";

    const body = document.createElement("div");
    body.className = "file-attachment-body";
    const name = document.createElement("div");
    name.className = "file-attachment-name";
    name.textContent = String(media.name || "Файл").slice(0, 120);
    const meta = document.createElement("div");
    meta.className = "file-attachment-meta";
    const sizeText = formatFileSize(Number(media.size || 0));
    const mimeText = String(media.mimeType || "").split("/").pop()?.toUpperCase() || "";
    meta.textContent = [sizeText, mimeText].filter(Boolean).join(" • ") || "Файл";

    const link = document.createElement("a");
    link.className = "file-attachment-download";
    link.href = "#";
    link.download = "scpgram-attachment";
    link.textContent = "Открыть";
    link.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const url = resolveMediaSource(media);
      if (!url) {
        setStatus(el.appStatusBar, "Файл доступен только участникам этого чата.", "error");
        return;
      }
      const tempLink = document.createElement("a");
      tempLink.href = url;
      tempLink.download = media.name || "scpgram-attachment";
      tempLink.rel = "noreferrer";
      document.body.appendChild(tempLink);
      tempLink.click();
      tempLink.remove();
    });

    body.append(name, meta, link);
    wrapper.append(icon, body);
    return wrapper;
  }

  function bindSharedStickerOpen(node, message = {}) {
    if (!node || !message?.media) return node;
    node.classList?.add?.("shared-pack-trigger");
    node.setAttribute?.("role", "button");
    node.tabIndex = 0;
    const open = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const pack = getSharedStickerPackFromMessage(message);
      openSharedPackModal({
        type: "stickerPack",
        pack,
        packId: pack?.id || message.media.stickerPackId || "shared",
        packName: pack?.name || message.media.stickerPackName || message.media.name || "Sticker pack",
        sticker: {
          id: message.media.stickerId || message.media.name || `sticker_${Date.now()}`,
          label: message.media.stickerLabel || message.media.name || "sticker",
          dataUrl: message.media.dataUrl || "",
          mimeType: message.media.mimeType || "",
          emoji: message.media.emoji || ""
        }
      });
    };
    node.addEventListener?.("click", open);
    node.addEventListener?.("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      open(event);
    });
    return node;
  }

  function renderMediaPayload(message) {
    if (!message.media) return null;
    if (message.media.dataUrl) {
      cacheMediaPayload(message.media, {
        category: message.mediaType || message.media.type || "",
        id: message.id || message.clientTempId || "",
        chatId: message.chatId || state.activeChatId || 0
      });
    }
    if (message.mediaType === "sticker" || message.media?.type === "sticker") {
      const mediaDataUrl = String(message.media.dataUrl || "");
      const stickerMime = String(message.media.mimeType || mediaDataUrl || "").toLowerCase();
      if (stickerMime.startsWith("video/") || mediaDataUrl.startsWith("data:video/")) {
        tagMediaAccess(message.media, message.chatId || state.activeChatId);
        const video = document.createElement("video");
        video.className = "sticker-message sticker-video-message";
        prepareMediaPlaceholder(video, message.media, { fixedSize: 260, square: true });
        const stickerVideoSource = resolveMediaSource(message.media);
        if (stickerVideoSource) window.requestAnimationFrame(() => { video.src = stickerVideoSource; });
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.controls = false;
        video.setAttribute("aria-label", message.media.name || "video sticker");
        video.addEventListener("loadedmetadata", () => {
          completeMediaPlaceholder(video);
          video.play?.().catch(() => {});
        });
        return bindSharedStickerOpen(video, message);
      }
      if (stickerMime.startsWith("audio/") || mediaDataUrl.startsWith("data:audio/")) {
        const file = createFileAttachment({ ...message, mediaType: "file", media: { ...message.media, type: "file" } });
        file?.classList?.add("sticker-media-file");
        return bindSharedStickerOpen(file, message);
      }
      if (!(stickerMime.startsWith("image/") || mediaDataUrl.startsWith("data:image/"))) {
        const file = createFileAttachment({ ...message, mediaType: "file", media: { ...message.media, type: "file" } });
        file?.classList?.add("sticker-media-file");
        return bindSharedStickerOpen(file, message);
      }
      if (/image\/gif/i.test(String(message.media.mimeType || message.media.dataUrl || ""))) {
        tagMediaAccess(message.media, message.chatId || state.activeChatId);
        const image = document.createElement("img");
        image.className = "sticker-message";
        prepareMediaPlaceholder(image, message.media, { fixedSize: 260, square: true });
        image.alt = message.media.name || "Стикер";
        image.decoding = "async";
        image.addEventListener("load", () => completeMediaPlaceholder(image), { once: true });
        const gifSource = resolveMediaSource(message.media);
        if (gifSource) window.requestAnimationFrame(() => { image.src = gifSource; });
        return bindSharedStickerOpen(image, message);
      }
      const sticker = createSecureImageCanvas(message.media, "sticker-message", {
        alt: message.media.name || "Стикер",
        maxEdge: 260
      });
      return bindSharedStickerOpen(sticker, message);
    }
    if (message.mediaType === "voice" || message.mediaType === "audio") return createAudioPlayer(message);
    if (message.mediaType === "video_note") return createVideoPlayer(message, true);
    if (message.mediaType === "video") return createVideoPlayer(message, false);
    if (message.mediaType === "image") {
      tagMediaAccess(message.media, message.chatId || state.activeChatId);
      const image = createSecureImageCanvas(message.media, "image-attachment media-fill", {
        alt: message.media.name || "Изображение",
        fillWidth: 720,
        fillHeight: 720
      });
      image.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openMediaViewer(message.media, "image");
      });
      return image;
    }
    return createFileAttachment(message);
  }

  function getMessageMediaKind(message = {}) {
    return String(message.mediaType || message.media?.type || "").trim().toLowerCase();
  }

  function isAudioLikeMessage(message = {}) {
    const kind = getMessageMediaKind(message);
    if (kind === "audio" || kind === "voice") return true;
    const mime = String(message.media?.mimeType || message.media?.dataUrl || "").trim().toLowerCase();
    return mime.startsWith("audio/") || mime.startsWith("data:audio/");
  }

  function isEmojiOnlyText(text = "") {
    const source = String(text || "").trim();
    if (!source || source.length > 80) return false;
    const compact = source.replace(/[\s\u200d\ufe0f]/g, "");
    if (!compact) return false;
    try {
      return /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u{1F3FB}-\u{1F3FF}])+$/u.test(compact);
    } catch {
      return /^[\u203c-\u3299\ud83c-\udfff]+$/u.test(compact);
    }
  }

  function isEmojiOnlyMessage(message = {}) {
    const kind = getMessageMediaKind(message);
    if (kind === "emoji") return true;
    if (message.media?.dataUrl) return false;
    return isEmojiOnlyText(message.text);
  }

  function isFramelessMessage(message = {}) {
    const kind = getMessageMediaKind(message);
    if (kind === "sticker" || kind === "emoji") return true;
    if (isEmojiOnlyMessage(message)) return true;
    if (kind && !isAudioLikeMessage(message) && !["audio", "voice"].includes(kind)) return true;
    if (message.media?.dataUrl && !isAudioLikeMessage(message)) return true;
    return false;
  }

  function getChatMemberRowsForHeader(chat) {
    if (!chat?.id || !state.chatMembersByChatId?.get) return [];
    const rows = state.chatMembersByChatId.get(Number(chat.id));
    return Array.isArray(rows) ? rows : [];
  }

  function getOnlineUserIdSetForHeader() {
    const onlineIds = new Set();
    if (state.onlineUserIds?.forEach) {
      state.onlineUserIds.forEach((id) => {
        const normalized = Number(id);
        if (Number.isFinite(normalized) && normalized > 0) onlineIds.add(normalized);
      });
    }
    const ownId = Number(state.me?.id || 0);
    if (ownId > 0) onlineIds.add(ownId);
    return onlineIds;
  }

  function getChatMemberCountForHeader(chat) {
    const cachedMembers = getChatMemberRowsForHeader(chat);
    const cachedCount = cachedMembers.length;
    const declaredCount = Number(chat?.membersCount || 0);
    return Math.max(cachedCount, Number.isFinite(declaredCount) ? declaredCount : 0);
  }

  function getChatOnlineCountForHeader(chat) {
    const onlineIds = getOnlineUserIdSetForHeader();
    if (chat?.type === "private") {
      return onlineIds.has(Number(chat.peer?.id || 0)) ? 1 : 0;
    }
    const members = getChatMemberRowsForHeader(chat);
    if (!members.length) return 0;
    return members.reduce((count, member) => (
      onlineIds.has(Number(member?.id || 0)) ? count + 1 : count
    ), 0);
  }

  function getChatPeopleStatusForHeader(chat) {
    return `участников ${getChatMemberCountForHeader(chat)} | в сети ${getChatOnlineCountForHeader(chat)}`;
  }

  function setHeaderPresenceDot(online, visible = true) {
    if (!el.chatAvatar) return;
    el.chatAvatar.querySelectorAll(".chat-presence-dot").forEach((node) => node.remove());
    if (!visible) return;
    const dot = document.createElement("span");
    dot.className = `chat-presence-dot ${online ? "online" : ""}`;
    dot.setAttribute("aria-label", online ? "в сети" : "не в сети");
    el.chatAvatar.appendChild(dot);
  }

  updateHeader = function updateHeader(chat = null) {
    baseUpdateHeader(chat);
    if (!chat) {
      setAvatarElement(el.chatAvatar, "", "S");
      setHeaderPresenceDot(false, false);
      syncComposerAccessForChat(null);
      return;
    }
    if (isOfficialChat(chat)) {
      setAvatarElement(el.chatAvatar, "", "S");
      setHeaderPresenceDot(false, false);
      if (el.chatName) {
        el.chatName.textContent = "ScpGram";
        decorateNameNode(el.chatName, { systemBadges: ["verified"] });
      }
      if (el.chatStatus) el.chatStatus.textContent = "Официальный чат: важные системные уведомления.";
      el.textInput.disabled = true;
      el.sendBtn.disabled = true;
      el.callAudioBtn?.classList.add("hidden");
      el.callVideoBtn?.classList.add("hidden");
      el.chatManageBtn?.classList.add("hidden");
      syncComposerAccessForChat(chat);
      return;
    }
    if (isSavedChat(chat)) {
      setAvatarElement(el.chatAvatar, chat.avatarDataUrl || "", "Избранное");
      setHeaderPresenceDot(false, false);
      if (el.chatName) el.chatName.textContent = "Избранное";
      if (el.chatStatus) el.chatStatus.textContent = "чат самому себе";
      el.callAudioBtn?.classList.add("hidden");
      el.callVideoBtn?.classList.add("hidden");
      el.chatManageBtn?.classList.add("hidden");
      [el.chatAvatar, el.chatName].forEach((node) => {
        if (!node) return;
        node.classList.remove("profile-open-trigger");
        node.removeAttribute("role");
        node.removeAttribute("tabindex");
        node.onclick = null;
        node.onkeydown = null;
      });
      syncComposerAccessForChat(chat);
      return;
    }
    if (chat.type === "channel") {
      const canPost = canWriteToChatLocal(chat);
      if (el.chatStatus) {
        const base = `Канал • участников: ${Number(chat.membersCount || 0)} • защищённая публикация`;
        el.chatStatus.textContent = canPost
          ? `${base} • вы можете публиковать`
          : `${base} • писать могут только администраторы`;
      }
    }
    setAvatarElement(el.chatAvatar, getChatAvatarDataUrl(chat), getChatTitle(chat));
    setHeaderPresenceDot(false, false);
    if (chat.type === "private" && chat.peer?.id) {
      const online = getOnlineUserIdSetForHeader().has(Number(chat.peer.id));
      const lastSeenText = formatLastSeenAt(chat.peer.lastSeenAt);
      if (el.chatStatus) el.chatStatus.textContent = online ? "в сети" : "не в сети";
      if (!online && el.chatStatus) el.chatStatus.textContent = lastSeenText;
      setHeaderPresenceDot(online, true);
    } else if (chat.type === "group" || chat.type === "channel") {
      if (el.chatStatus) el.chatStatus.textContent = getChatPeopleStatusForHeader(chat);
    }
    el.chatAvatar.classList.toggle("avatar-drop-target", canManageChat(chat));
    if (chat.type === "private" && chat.peer?.id) {
      setClickableProfileTrigger(el.chatAvatar, chat.peer.id);
      setClickableProfileTrigger(el.chatName, chat.peer.id);
      decorateNameNode(el.chatName, chat.peer);
    } else {
      [el.chatAvatar, el.chatName].forEach((node) => {
        if (!node) return;
        node.classList.add("profile-open-trigger");
        node.setAttribute("role", "button");
        node.setAttribute("tabindex", "0");
        node.onclick = () => openChatProfile(chat);
        node.onkeydown = (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openChatProfile(chat);
          }
        };
      });
    }
    refreshAvatarBindings();
    syncComposerAccessForChat(chat);
  };

  saveProfileChanges = async function saveProfileChanges(profilePatch = {}) {
    if (!state.me) return;
    const payload = await api("/api/users/me/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nickname: profilePatch.nickname ?? state.me.nickname ?? "",
        tag: profilePatch.tag ?? state.me.tag ?? "",
        wallpaper_url: profilePatch.wallpaperUrl ?? state.me.wallpaperUrl ?? "",
        bio: profilePatch.bio ?? state.me.bio ?? "",
        music_url: profilePatch.musicUrl ?? state.me.musicUrl ?? "",
        music_title: profilePatch.musicTitle ?? state.me.musicTitle ?? "",
        music_artist: profilePatch.musicArtist ?? state.me.musicArtist ?? "",
        music_cover_data_url: profilePatch.musicCoverDataUrl ?? state.me.musicCoverDataUrl ?? "",
        music_source_id: profilePatch.musicSourceId ?? state.me.musicSourceId ?? "",
        music_playlist: profilePatch.musicPlaylist ?? state.me.musicPlaylist ?? [],
        personal_channel: profilePatch.personalChannel ?? state.me.personalChannel ?? "",
        birth_date: profilePatch.birthDate ?? state.me.birthDate ?? "",
        emoji_status: profilePatch.emojiStatus ?? state.me.emojiStatus ?? "",
        emoji_status_custom: profilePatch.emojiStatusCustom !== undefined ? profilePatch.emojiStatusCustom : (state.me.emojiStatusCustom || null),
        theme_json: profilePatch.themeJson ?? state.theme
      })
    });
    state.me = payload.profile;
    const ownUserIndex = state.users.findIndex((user) => Number(user.id) === Number(state.me.id));
    if (ownUserIndex >= 0) state.users[ownUserIndex] = { ...state.users[ownUserIndex], ...state.me };
    if (profilePatch.themeJson) applyTheme(profilePatch.themeJson);
    renderProfileHome();
    renderProfileEditorPreview();
    renderChatList();
  };

  function updateOwnProfileCache(profile) {
    if (!profile) return;
    state.me = { ...state.me, ...profile };
    const ownUserIndex = state.users.findIndex((user) => Number(user.id) === Number(state.me.id));
    if (ownUserIndex >= 0) state.users[ownUserIndex] = { ...state.users[ownUserIndex], ...state.me };
    state.chats.forEach((chat) => {
      if (chat.peer && Number(chat.peer.id) === Number(state.me.id)) chat.peer = { ...chat.peer, ...state.me };
    });
  }

  function renderPersonalChannelPicker() {
    const select = el.profilePersonalChannelSelect;
    const input = el.profilePersonalChannel;
    if (!select || !input) return;
    const ownedChannels = getOwnedPersonalChannels();
    const currentValue = String(input.value || state.me?.personalChannel || "").trim();
    const selectedChannel = findOwnedPersonalChannelByValue(currentValue);
    const selectedValue = selectedChannel ? getPersonalChannelValue(selectedChannel) : currentValue;

    select.innerHTML = "";
    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    emptyOption.textContent = "Не выбран";
    select.appendChild(emptyOption);

    ownedChannels.forEach((chat) => {
      const option = document.createElement("option");
      option.value = getPersonalChannelValue(chat);
      option.textContent = getChatTitle(chat);
      option.dataset.chatId = String(Number(chat.id || 0));
      select.appendChild(option);
    });

    if (currentValue && !selectedChannel) {
      const currentOption = document.createElement("option");
      currentOption.value = currentValue;
      currentOption.textContent = `Текущий: ${getProfileChannelLabel(currentValue) || currentValue}`;
      currentOption.disabled = true;
      select.appendChild(currentOption);
    }

    select.value = selectedValue || "";
    input.value = selectedValue || "";
    select.disabled = ownedChannels.length === 0;
    if (el.profilePersonalChannelHint) {
      el.profilePersonalChannelHint.textContent = ownedChannels.length
        ? "Показаны только каналы, где вы владелец."
        : "У вас пока нет каналов, где вы владелец.";
    }
  }

  function getProfileEditorDraft() {
    return {
      ...(state.me || {}),
      nickname: el.profileNickname?.value.trim() || state.me?.nickname || "",
      tag: el.profileTag?.value.trim() || state.me?.tag || "",
      wallpaperUrl: el.profileWallpaper?.value.trim() || state.me?.wallpaperUrl || "",
      bio: el.profileBio?.value.trim() || "",
      musicUrl: el.profileMusicUrl?.value.trim() || "",
      musicTitle: state.me?.musicTitle || "",
      musicArtist: state.me?.musicArtist || "",
      musicCoverDataUrl: state.me?.musicCoverDataUrl || "",
      musicSourceId: state.me?.musicSourceId || "",
      musicPlaylist: state.me?.musicPlaylist || [],
      personalChannel: el.profilePersonalChannel?.value.trim() || "",
      birthDate: el.profileBirthDate?.value || "",
      emojiStatus: el.profileEmojiStatus?.value.trim() || "",
      emojiStatusCustom: getEmojiStatusCustomDraft() || state.me?.emojiStatusCustom || null
    };
  }

  function appendProfileEditorInfo(label, value, field = "", accent = false) {
    if (!el.profileEditorPreviewInfo) return;
    const item = document.createElement("div");
    item.className = `tg-profile-info-item${accent ? " accent" : ""}`;
    if (field) {
      item.dataset.profileField = field;
      item.title = "Нажмите, чтобы редактировать. ПКМ: меню поля";
      item.addEventListener("click", () => {
        setProfileEditorScope(field);
        window.setTimeout(() => getProfileEditorFieldInput(field)?.focus(), 30);
      });
      item.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openOwnProfileFieldMenu(field, event.clientX, event.clientY);
      });
    }
    const main = document.createElement("div");
    main.className = "tg-profile-info-value";
    main.textContent = String(value || "").trim() || "Не указано";
    const sub = document.createElement("div");
    sub.className = "tg-profile-info-label";
    sub.textContent = label;
    item.append(main, sub);
    el.profileEditorPreviewInfo.appendChild(item);
  }

  function renderProfileEditorPreview() {
    if (!el.profileEditorPreview || !state.me) return;
    const profile = getProfileEditorDraft();
    const wallpaperUrl = safeImageUrl(String(profile.wallpaperUrl || "").trim());
    el.profileEditorPreviewCover?.setAttribute("data-profile-preview", "cover");
    el.profileEditorPreviewAvatar?.setAttribute("data-profile-preview", "avatar");
    el.profileEditorPreviewName?.setAttribute("data-profile-field", "nickname");
    el.profileEditorPreviewUsername?.setAttribute("data-profile-field", "tag");
    el.profileEditorPreviewMusic?.setAttribute("data-profile-field", "musicUrl");
    el.profileEditorPreview?.querySelector(".profile-editor-share")?.setAttribute("data-profile-preview", "share");
    if (el.profileEditorPreviewCover) {
      el.profileEditorPreviewCover.classList.toggle("has-wallpaper", Boolean(wallpaperUrl));
      el.profileEditorPreviewCover.style.setProperty("--profile-wallpaper", wallpaperUrl ? `url("${wallpaperUrl.replaceAll("\"", "\\\"")}")` : "none");
    }
    setAvatarElement(el.profileEditorPreviewAvatar, profile.avatarDataUrl || "", displayName(profile));
    if (el.profileEditorPreviewName) {
      el.profileEditorPreviewName.textContent = displayName(profile);
      decorateNameNode(el.profileEditorPreviewName, profile);
    }
    if (el.profileEditorPreviewUsername) el.profileEditorPreviewUsername.textContent = getProfileUsername(profile);

    renderProfileMusicInto(el.profileEditorPreviewMusic, profile, {
      title: "Музыка профиля",
      hideWhenEmpty: false
    });

    if (el.profileEditorPreviewInfo) {
      el.profileEditorPreviewInfo.innerHTML = "";
      appendProfileEditorInfo("О себе", profile.bio || "", "bio");
      appendProfileEditorInfo("Музыка", profile.musicUrl ? "Трек профиля подключён" : "Можно добавить аудио или ссылку", "musicUrl");
      appendProfileEditorInfo("Личный канал", getProfileChannelLabel(profile.personalChannel) || "", "personalChannel");
      appendProfileEditorInfo("День рождения", formatBirthDate(profile.birthDate), "birthDate");
      appendProfileEditorInfo("ID аккаунта", String(profile.id || ""), "", true);
      appendProfileEditorInfo("Логин", getProfileUsername(profile), "tag");
      appendProfileEditorInfo("Статус", profile.emojiStatusCustom?.label || profile.emojiStatus || "Нет статуса", "emojiStatus");
      appendProfileEditorInfo("Создан", profile.createdAt ? new Date(Number(profile.createdAt)).toLocaleDateString() : "");
      const badges = (profile.systemBadges || []).map((code) => getSystemBadgeMeta(code)?.label).filter(Boolean).join(", ");
      appendProfileEditorInfo("Медальки", badges || "Нет медалек");
    }

    const link = getProfileLink(profile);
    if (el.profileEditorPreviewLink) {
      el.profileEditorPreviewLink.href = link;
      el.profileEditorPreviewLink.textContent = link;
    }
    if (el.profileEditorPreviewCopy) {
      el.profileEditorPreviewCopy.onclick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        copyProfileLink(event.currentTarget, link, "Ссылка на профиль скопирована.")
          .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      };
    }
    renderQrInto(el.profileEditorPreviewQr, link, "QR профиля");
  }

  async function refreshOwnProfileFromServer() {
    if (!state.token) return state.me;
    const profile = await api("/api/users/me/profile");
    updateOwnProfileCache(profile);
    renderProfileHome();
    renderChatList();
    return state.me;
  }

  function fillProfileEditorFromState() {
    if (!state.me) return;
    if (el.profileNickname) el.profileNickname.value = state.me.nickname || "";
    if (el.profileTag) el.profileTag.value = state.me.tag || "";
    if (el.profileWallpaper) el.profileWallpaper.value = state.me.wallpaperUrl || "";
    if (el.profileBio) el.profileBio.value = state.me.bio || "";
    if (el.profileMusicUrl) el.profileMusicUrl.value = state.me.musicUrl || "";
    if (el.profilePersonalChannel) el.profilePersonalChannel.value = state.me.personalChannel || "";
    renderPersonalChannelPicker();
    if (el.profileBirthDate) el.profileBirthDate.value = state.me.birthDate || "";
    setEmojiStatusInput(state.me.emojiStatus || "", state.me.emojiStatusCustom || null);
    syncVerificationFields();
    renderEmojiStatusPicker();
    renderProfileEditorPreview();
  }

  function getProfileEditorFieldInput(field) {
    return editableProfileFields[field]?.input?.() || null;
  }

  function setProfileEditorScope(field = "") {
    state.profileEditField = field || "";
    const modal = el.profileModal?.querySelector(".modal-content") || el.profileModal;
    modal?.classList.toggle("profile-single-field-editor", Boolean(field));
    if (modal) {
      if (field) modal.dataset.editingField = field;
      else delete modal.dataset.editingField;
    }
    el.profileEditorPreview?.classList.toggle("profile-editor-preview-focused", Boolean(field));
    if (el.profileEditorPreview) {
      if (field) el.profileEditorPreview.dataset.editingField = field;
      else delete el.profileEditorPreview.dataset.editingField;
    }
    const fieldInputs = Object.entries(editableProfileFields)
      .map(([key, meta]) => [key, meta.input?.()])
      .filter(([, input]) => input);
    fieldInputs.forEach(([key, input]) => {
      const group = input.closest(".form-group") || input.closest(".emoji-status-tools") || input.parentElement;
      group?.classList.toggle("hidden", Boolean(field) && key !== field);
    });
    el.profileModal?.querySelectorAll(".profile-verification-tools").forEach((node) => {
      node.classList.toggle("hidden", Boolean(field));
    });
    const title = el.profileModal?.querySelector(".modal-header h2");
    if (title) title.textContent = field ? `Редактировать: ${editableProfileFields[field]?.label || "поле"}` : "Редактировать профиль";
    if (el.profileSaveBtn) el.profileSaveBtn.textContent = field ? "Сохранить поле" : "Сохранить";
  }

  function readProfilePatchFromEditor(field = "") {
    const values = {
      nickname: el.profileNickname?.value.trim() || "",
      tag: el.profileTag?.value.trim() || "",
      wallpaperUrl: el.profileWallpaper?.value.trim() || "",
      bio: el.profileBio?.value.trim() || "",
      musicUrl: el.profileMusicUrl?.value.trim() || "",
      musicTitle: state.me?.musicTitle || "",
      musicArtist: state.me?.musicArtist || "",
      musicCoverDataUrl: state.me?.musicCoverDataUrl || "",
      musicSourceId: state.me?.musicSourceId || "",
      musicPlaylist: state.me?.musicPlaylist || [],
      personalChannel: el.profilePersonalChannel?.value.trim() || "",
      birthDate: el.profileBirthDate?.value || "",
      emojiStatus: el.profileEmojiStatus?.value.trim() || "",
      emojiStatusCustom: getEmojiStatusCustomDraft()
    };
    if (values.musicUrl !== String(state.me?.musicUrl || "")) {
      values.musicTitle = "";
      values.musicArtist = "";
      values.musicCoverDataUrl = "";
    }
    if (field === "musicUrl") {
      return {
        musicUrl: values.musicUrl,
        musicTitle: values.musicTitle,
        musicArtist: values.musicArtist,
        musicCoverDataUrl: values.musicCoverDataUrl,
        musicSourceId: values.musicSourceId,
        musicPlaylist: values.musicPlaylist
      };
    }
    if (field === "emojiStatus") return { emojiStatus: values.emojiStatus || "", emojiStatusCustom: values.emojiStatusCustom || null };
    if (field && editableProfileFields[field]) return { [field]: values[field] || "" };
    return values;
  }

  openProfileModal = async function openProfileModal(options = {}) {
    if (!state.me) return;
    const focusField = typeof options === "string" ? options : options?.focusField;
    state.profileEditField = focusField || "";
    setStatus(el.appStatusBar, "Обновляю профиль с сервера...");
    try {
      await refreshOwnProfileFromServer();
      setStatus(el.appStatusBar, "");
    } catch (error) {
      setStatus(el.appStatusBar, `Не удалось обновить профиль: ${describeError(error)}`, "error");
    }
    fillProfileEditorFromState();
    setProfileEditorScope(focusField || "");
    showModal(el.profileModal);
    const target = getProfileEditorFieldInput(focusField);
    if (target) {
      window.setTimeout(() => {
        target.focus();
        target.select?.();
      }, 30);
    }
  };

  const editableProfileFields = {
    nickname: { label: "Ник", input: () => el.profileNickname },
    tag: { label: "Публичный @username", input: () => el.profileTag },
    wallpaperUrl: { label: "Обои профиля", input: () => el.profileWallpaper },
    bio: { label: "О себе", input: () => el.profileBio },
    musicUrl: { label: "Музыка", input: () => el.profileMusicUrl },
    personalChannel: { label: "Личный канал", input: () => el.profilePersonalChannelSelect || el.profilePersonalChannel },
    birthDate: { label: "День рождения", input: () => el.profileBirthDate },
    emojiStatus: { label: "Эмодзи-статус", input: () => el.profileEmojiStatus }
  };

  function getOwnProfileFieldValue(field) {
    if (field === "emojiStatus") return String(state.me?.emojiStatus || state.me?.emojiStatusCustom?.label || "").trim();
    const values = {
      nickname: state.me?.nickname || "",
      tag: state.me?.tag || "",
      wallpaperUrl: state.me?.wallpaperUrl || "",
      bio: state.me?.bio || "",
      musicUrl: state.me?.musicUrl || "",
      personalChannel: state.me?.personalChannel || "",
      birthDate: state.me?.birthDate || "",
      emojiStatus: state.me?.emojiStatus || ""
    };
    return String(values[field] || "").trim();
  }

  async function clearOwnProfileField(field) {
    if (!editableProfileFields[field]) return;
    await saveProfileChanges(field === "emojiStatus" ? { emojiStatus: "", emojiStatusCustom: null } : { [field]: "" });
    fillProfileEditorFromState();
    setStatus(el.appStatusBar, `${editableProfileFields[field].label} удалено.`, "success");
  }

  function openOwnProfileFieldMenu(field, clientX, clientY) {
    if (!editableProfileFields[field]) return;
    closeMessageContextMenu();
    closeChatContextMenu();
    const hasValue = Boolean(getOwnProfileFieldValue(field));
    el.chatContextMenu.innerHTML = "";
    if (field === "wallpaperUrl") {
      addChatContextButton("Загрузить", openProfileWallpaperUpload);
    }
    addChatContextButton(hasValue ? "Редактировать" : "Создать", () => {
      openProfileModal({ focusField: field }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    if (hasValue) {
      addChatContextButton("Удалить", () => {
        clearOwnProfileField(field).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }, true);
    }
    addChatContextButton("Открыть редактор", () => {
      openProfileModal({ focusField: field }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    el.chatContextMenu.classList.remove("hidden");
    const rect = el.chatContextMenu.getBoundingClientRect();
    const left = Math.min(Math.max(10, Number(clientX || 0) - rect.width - 14), window.innerWidth - rect.width - 10);
    const top = Math.min(Math.max(10, Number(clientY || 0) - 24), window.innerHeight - rect.height - 10);
    el.chatContextMenu.style.left = `${left}px`;
    el.chatContextMenu.style.top = `${top}px`;
  }

  renderProfileHome = function renderProfileHome() {
    baseRenderProfileHome();
    if (!state.me) return;
    renderProfileV3Page(el.profileHome, state.me, { isOwnProfile: true });
    refreshAvatarBindings();
    return;
    setAvatarElement(el.profileHomeAvatar, state.me.avatarDataUrl || "", displayName(state.me));
    if (el.profileHomeName) el.profileHomeName.textContent = displayName(state.me);
    decorateNameNode(el.profileHomeName, state.me);
    if (el.profileHomeTag) el.profileHomeTag.textContent = `${getProfileUsername(state.me)} • ID ${state.me.id}`;
    el.profileHomeBackBtn?.classList.remove("hidden");
    const card = el.profileHome?.querySelector(".profile-home-card");
    const homeWallpaper = safeImageUrl(state.me.wallpaperUrl || "");
    if (card) {
      card.classList.add("tg-profile-modal", "own-profile-card");
      card.classList.toggle("has-wallpaper", Boolean(homeWallpaper));
      card.style.setProperty("--profile-home-wallpaper", homeWallpaper ? `url("${homeWallpaper.replaceAll("\"", "\\\"")}")` : "none");
    }
    el.profileHomeApplyThemeBtn?.classList.add("hidden");
    if (card && !card.querySelector(".tg-profile-home-details")) {
      const details = document.createElement("div");
      details.className = "tg-profile-home-details";
      const actions = card.querySelector(".profile-home-actions");
      if (actions) card.insertBefore(details, actions);
      else card.appendChild(details);
    }
    if (card && !card.querySelector(".tg-profile-home-music")) {
      const music = document.createElement("div");
      music.className = "tg-profile-home-music";
      const details = card.querySelector(".tg-profile-home-details");
      const actions = card.querySelector(".profile-home-actions");
      if (details) card.insertBefore(music, details);
      else if (actions) card.insertBefore(music, actions);
      else card.appendChild(music);
    }
    const musicSlot = card?.querySelector(".tg-profile-home-music");
    if (musicSlot) {
      renderProfileMusicInto(musicSlot, state.me, {
        title: "Музыка профиля",
        hideWhenEmpty: false,
        onEmptyClick: () => {
          openProfileModal({ focusField: "musicUrl" }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        }
      });
    }
    const details = card?.querySelector(".tg-profile-home-details");
    if (details) {
      const profileLink = getProfileLink(state.me);
      details.innerHTML = "";
      [
        { field: "bio", label: "О себе", value: state.me.bio || "Добавьте описание профиля" },
        { field: "musicUrl", label: "Музыка", value: state.me.musicUrl ? "Трек профиля подключён" : "Можно добавить ссылку на трек" },
        { field: "personalChannel", label: "Личный канал", value: getProfileChannelLabel(state.me.personalChannel) || "Не указан" },
        { field: "birthDate", label: "День рождения", value: formatBirthDate(state.me.birthDate) || "Не указан" },
        { field: "wallpaperUrl", label: "Обои", value: state.me.wallpaperUrl ? "Установлены" : "Не установлены" },
        { field: "emojiStatus", label: "Эмодзи-статус", value: state.me.emojiStatus || "Не указан" },
        { field: "", label: "Ссылка", value: profileLink }
      ].forEach(({ field, label, value }) => {
        const row = document.createElement("div");
        row.className = "tg-profile-home-row";
        if (field) {
          row.dataset.profileField = field;
          row.title = "ПКМ: редактировать, удалить или создать";
          row.addEventListener("contextmenu", (event) => {
            event.preventDefault();
            event.stopPropagation();
            openOwnProfileFieldMenu(field, event.clientX, event.clientY);
          });
          row.addEventListener("click", () => {
            openProfileModal({ focusField: field }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
          });
        }
        row.innerHTML = `<span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong>`;
        details.appendChild(row);
      });
    }
    if (el.profileHomeName && !el.profileHomeName.dataset.profileFieldMenuBound) {
      el.profileHomeName.dataset.profileFieldMenuBound = "1";
      el.profileHomeName.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openOwnProfileFieldMenu("nickname", event.clientX, event.clientY);
      });
    }
    if (el.profileHomeTag && !el.profileHomeTag.dataset.profileFieldMenuBound) {
      el.profileHomeTag.dataset.profileFieldMenuBound = "1";
      el.profileHomeTag.addEventListener("click", () => {
        openProfileModal({ focusField: "tag" }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      });
      el.profileHomeTag.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openOwnProfileFieldMenu("tag", event.clientX, event.clientY);
      });
    }
    refreshAvatarBindings();
  };

  if (baseLogout) {
    logout = function logout() {
      revokeSecureMediaUrls();
      return baseLogout();
    };
  }

  bootstrapApp = async function bootstrapApp() {
    const result = await baseBootstrapApp();
    renderAdminAdsTools();
    renderAdminBadgesTools();
    renderChatFoldersBar();
    if (isAndroidNativePushAvailable()) {
      enableAndroidNativePush({ silent: true, delayMs: 900 }).catch(() => refreshPushStatus().catch(() => {}));
    } else if ("Notification" in window && Notification.permission === "granted") {
      const registration = await registerNotificationWorker();
      subscribeToServerPush(registration).then((ready) => {
        if (ready) saveNotificationPrefs({ enabled: true });
        refreshPushStatus().catch(() => {});
      }).catch(() => refreshPushStatus().catch(() => {}));
    } else {
      refreshPushStatus().catch(() => {});
    }
    if (!isAndroidNativePushAvailable()) requestPushPermissionOnEntry().catch(() => {});
    await completeFirebaseEmailLinkIfNeeded().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    await openLinkedProfileFromUrl().catch(() => {});
    await openLinkedChatInviteFromUrl().catch(() => {});
    await showPendingAdOnStartup().catch(() => {});
    return result;
  };

  function getBestMimeType(kind) {
    const candidates = kind === "video_note"
      ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
      : ["audio/webm;codecs=opus", "audio/webm"];
    return candidates.find((type) => window.MediaRecorder?.isTypeSupported?.(type)) || "";
  }

  function getSpeechRecognitionCtor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function startVoiceTranscription() {
    state.voiceTranscript = "";
    state.voiceTranscriptInterim = "";
    const SpeechRecognition = getSpeechRecognitionCtor();
    if (!SpeechRecognition) {
      state.voiceTranscriptUnsupported = true;
      return;
    }
    state.voiceTranscriptUnsupported = false;
    const recognition = new SpeechRecognition();
    recognition.lang = "ru-RU";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.addEventListener("result", (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = String(result?.[0]?.transcript || "").trim();
        if (!text) continue;
        if (result.isFinal) finalText += `${text} `;
        else interimText += `${text} `;
      }
      if (finalText) state.voiceTranscript = `${state.voiceTranscript || ""} ${finalText}`.trim();
      state.voiceTranscriptInterim = interimText.trim();
      if (el.recordingIndicator) {
        const label = state.voiceTranscriptInterim || state.voiceTranscript || "Слушаю голос...";
        el.recordingIndicator.querySelector("strong").textContent = label.slice(0, 54);
      }
    });
    recognition.addEventListener("error", () => {
      state.voiceTranscriptUnsupported = true;
    });
    recognition.addEventListener("end", () => {
      if (state.mediaRecorder && state.recordingKind === "voice" && state.voiceRecognition === recognition) {
        try {
          recognition.start();
        } catch {}
      }
    });
    state.voiceRecognition = recognition;
    try {
      recognition.start();
    } catch {
      state.voiceTranscriptUnsupported = true;
    }
  }

  function stopVoiceTranscription() {
    const recognition = state.voiceRecognition;
    state.voiceRecognition = null;
    if (recognition) {
      try {
        recognition.stop();
      } catch {}
    }
    return String(`${state.voiceTranscript || ""} ${state.voiceTranscriptInterim || ""}`).replace(/\s+/g, " ").trim();
  }

  async function sendMediaMessage(kind, blob, durationMs, transcriptText = "") {
    const chat = findChatById(state.activeChatId);
    if (!chat || !blob) return;
    setTransferIndicator(kind === "video_note" ? "Готовлю кружок" : "Готовлю голосовое", "Читаю запись...", 8);
    const dataUrl = await blobToDataUrlWithProgress(blob, (progress) => {
      setTransferIndicator(kind === "video_note" ? "Готовлю кружок" : "Готовлю голосовое", "Читаю запись...", Math.min(42, progress * 0.42));
    });
    await sendMessageToChat(chat, "", {
      media: {
        type: kind,
        mimeType: blob.type || (kind === "video_note" ? "video/webm" : "audio/webm"),
        dataUrl,
        durationMs: Math.max(0, Number(durationMs || 0)),
        ...(kind === "voice" ? {
          transcript: transcriptText || (state.voiceTranscriptUnsupported ? "Расшифровка недоступна в этом браузере" : "")
        } : {})
      }
    });
    setStatus(el.appStatusBar, kind === "video_note" ? "Кружок отправлен." : "Голосовое сообщение отправлено.", "success");
  }

  function canvasToBlob(canvas, type = "image/webp", quality = 0.82) {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), type, quality);
    });
  }

  async function createImageThumbnailDataUrl(file) {
    if (!file?.type?.startsWith?.("image/") || /svg|gif/i.test(file.type)) return "";
    try {
      const bitmap = await createImageBitmap(file);
      const maxSide = 360;
      const scale = Math.min(1, maxSide / Math.max(bitmap.width || 1, bitmap.height || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((bitmap.width || 1) * scale));
      canvas.height = Math.max(1, Math.round((bitmap.height || 1) * scale));
      canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      return canvas.toDataURL("image/webp", 0.68);
    } catch {
      return "";
    }
  }

  async function createVideoThumbnailDataUrl(file) {
    if (!file?.type?.startsWith?.("video/")) return "";
    const url = URL.createObjectURL(file);
    try {
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.preload = "metadata";
      await new Promise((resolve, reject) => {
        video.addEventListener("loadeddata", resolve, { once: true });
        video.addEventListener("error", reject, { once: true });
        video.src = url;
      });
      const width = Number(video.videoWidth || 1);
      const height = Number(video.videoHeight || 1);
      const maxSide = 360;
      const scale = Math.min(1, maxSide / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", 0.68);
    } catch {
      return "";
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function prepareOutgoingAttachmentFile(file) {
    if (!file) return { file, thumbnailDataUrl: "" };
    if (file.type?.startsWith?.("image/") && !/webp|svg|gif/i.test(file.type)) {
      try {
        const bitmap = await createImageBitmap(file);
        const maxSide = 1920;
        const scale = Math.min(1, maxSide / Math.max(bitmap.width || 1, bitmap.height || 1));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round((bitmap.width || 1) * scale));
        canvas.height = Math.max(1, Math.round((bitmap.height || 1) * scale));
        canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close?.();
        const blob = await canvasToBlob(canvas, "image/webp", 0.82);
        if (blob?.size) {
          const baseName = String(file.name || "image").replace(/\.[^.]+$/, "") || "image";
          const webpFile = new File([blob], `${baseName}.webp`, { type: "image/webp", lastModified: file.lastModified || Date.now() });
          return { file: webpFile, thumbnailDataUrl: canvas.toDataURL("image/webp", 0.55) };
        }
      } catch {}
    }
    const thumbnailDataUrl = file.type?.startsWith?.("image/")
      ? await createImageThumbnailDataUrl(file)
      : await createVideoThumbnailDataUrl(file);
    return { file, thumbnailDataUrl };
  }

  sendMediaMessage = async function sendMediaMessageCancelable(kind, blob, durationMs, transcriptText = "") {
    const chat = findChatById(state.activeChatId);
    if (!chat || !blob) return;
    const controller = new AbortController();
    state.activeMediaUploadController = controller;
    try {
      const title = kind === "video_note" ? "Готовлю кружок" : "Готовлю голосовое";
      setTransferIndicator(title, "Читаю запись...", 8);
      const dataUrl = await blobToDataUrlWithProgress(blob, (progress) => {
        setTransferIndicator(title, "Читаю запись...", Math.min(42, progress * 0.42));
      }, controller.signal);
      cacheMediaPayload({
        type: kind,
        mimeType: blob.type || (kind === "video_note" ? "video/webm" : "audio/webm"),
        dataUrl,
        durationMs: Math.max(0, Number(durationMs || 0))
      }, { category: kind });
      await sendMessageToChat(chat, "", {
        media: {
          type: kind,
          mimeType: blob.type || (kind === "video_note" ? "video/webm" : "audio/webm"),
          dataUrl,
          durationMs: Math.max(0, Number(durationMs || 0)),
          ...(kind === "voice" ? {
            transcript: transcriptText || (state.voiceTranscriptUnsupported ? "Расшифровка недоступна в этом браузере" : "")
          } : {})
        }
      });
      setStatus(el.appStatusBar, kind === "video_note" ? "Кружок отправлен." : "Голосовое сообщение отправлено.", "success");
    } catch (error) {
      if (error?.name === "AbortError") {
        setStatus(el.appStatusBar, "Загрузка отменена.", "success");
        return;
      }
      throw error;
    } finally {
      if (state.activeMediaUploadController === controller) state.activeMediaUploadController = null;
      clearTransferIndicator();
    }
  };

  async function sendFileAttachment(file) {
    const chat = findChatById(state.activeChatId);
    if (!chat || !file) return;
    setTransferIndicator("Готовлю файл", `${file.name || "attachment"} • читаю файл...`, 4);
    const dataUrl = await blobToDataUrlWithProgress(file, (progress) => {
      setTransferIndicator("Готовлю файл", `${file.name || "attachment"} • читаю файл...`, Math.min(46, progress * 0.46));
    });
    const mimeType = file.type || "application/octet-stream";
    const mediaType = mimeType.startsWith("image/")
      ? "image"
      : mimeType.startsWith("audio/")
        ? "audio"
        : mimeType.startsWith("video/")
          ? "video"
          : "file";

    await sendMessageToChat(chat, "", {
      media: {
        type: mediaType,
        mimeType,
        dataUrl,
        name: file.name || "attachment",
        size: Number(file.size || 0),
        durationMs: 0
      }
    });
    setStatus(el.appStatusBar, "Файл отправлен.", "success");
  }

  sendFileAttachment = async function sendFileAttachmentCancelable(file) {
    const chat = findChatById(state.activeChatId);
    if (!chat || !file) return;
    const controller = new AbortController();
    state.activeMediaUploadController = controller;
    try {
      setTransferIndicator("Готовлю файл", `${file.name || "attachment"} • читаю файл...`, 4);
      const prepared = await prepareOutgoingAttachmentFile(file);
      const uploadFile = prepared.file || file;
      const dataUrl = await blobToDataUrlWithProgress(uploadFile, (progress) => {
        setTransferIndicator("Готовлю файл", `${file.name || "attachment"} • читаю файл...`, Math.min(46, progress * 0.46));
      }, controller.signal);
      const mimeType = uploadFile.type || file.type || "application/octet-stream";
      const mediaType = mimeType.startsWith("image/")
        ? "image"
        : mimeType.startsWith("audio/")
          ? "audio"
          : mimeType.startsWith("video/")
            ? "video"
            : "file";
      cacheMediaPayload({
        type: mediaType,
        mimeType,
        dataUrl,
        name: uploadFile.name || file.name || "attachment",
        size: Number(uploadFile.size || file.size || 0)
      }, { category: mediaType });
      await sendMessageToChat(chat, "", {
        media: {
          type: mediaType,
          mimeType,
          dataUrl,
          name: uploadFile.name || file.name || "attachment",
          size: Number(uploadFile.size || file.size || 0),
          durationMs: 0,
          thumbnailDataUrl: prepared.thumbnailDataUrl || ""
        }
      });
      setStatus(el.appStatusBar, "Файл отправлен.", "success");
    } catch (error) {
      if (error?.name === "AbortError") {
        setStatus(el.appStatusBar, "Загрузка отменена.", "success");
        return;
      }
      throw error;
    } finally {
      if (state.activeMediaUploadController === controller) state.activeMediaUploadController = null;
      clearTransferIndicator();
    }
  };

  function getPendingChatDropFiles() {
    if (!Array.isArray(state.pendingChatDropFiles)) state.pendingChatDropFiles = [];
    return state.pendingChatDropFiles;
  }

  function canAttachDroppedFilesToChat() {
    const chat = findChatById(state.activeChatId);
    return Boolean(chat && state.activeTab === "chats" && !el.fileAttachBtn?.disabled && !el.textInput?.disabled);
  }

  function ensurePendingAttachmentTray() {
    let tray = document.getElementById("pendingAttachmentTray");
    if (tray) return tray;
    tray = document.createElement("div");
    tray.id = "pendingAttachmentTray";
    tray.className = "pending-attachment-tray hidden";
    el.messageInput?.parentElement?.insertBefore(tray, el.messageInput);
    tray.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const removeNode = target?.closest?.("[data-pending-remove]");
      if (removeNode) {
        event.preventDefault();
        const index = Number(removeNode.dataset.pendingRemove || -1);
        const files = getPendingChatDropFiles();
        if (index >= 0) files.splice(index, 1);
        renderPendingAttachmentTray();
        return;
      }
      const action = target?.closest?.("[data-pending-action]")?.dataset?.pendingAction || "";
      if (action === "clear") {
        event.preventDefault();
        getPendingChatDropFiles().splice(0);
        state.pendingChatDropChatId = 0;
        renderPendingAttachmentTray();
        return;
      }
      if (action === "send") {
        event.preventDefault();
        sendPendingChatDropFiles().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }
    });
    return tray;
  }

  function renderPendingAttachmentTray() {
    const tray = ensurePendingAttachmentTray();
    const files = getPendingChatDropFiles();
    tray.classList.toggle("hidden", !files.length);
    if (!files.length) {
      state.pendingChatDropChatId = 0;
      tray.innerHTML = "";
      return;
    }
    const items = files.map((file, index) => `
      <div class="pending-attachment-item">
        <span class="pending-attachment-icon">${escapeHtml((file.type || "").split("/")[0] || "file")}</span>
        <span class="pending-attachment-name">${escapeHtml(file.name || "attachment")}</span>
        <span class="pending-attachment-size">${escapeHtml(formatFileSize(file.size || 0))}</span>
        <button type="button" data-pending-remove="${index}" aria-label="Убрать">×</button>
      </div>
    `).join("");
    tray.innerHTML = `
      <div class="pending-attachment-head">
        <strong>Файлы прикреплены</strong>
        <span>${files.length}</span>
      </div>
      <div class="pending-attachment-list">${items}</div>
      <div class="pending-attachment-actions">
        <button type="button" data-pending-action="clear">Отмена</button>
        <button type="button" data-pending-action="send">Отправить</button>
      </div>
    `;
  }

  function addPendingChatDropFiles(fileList = []) {
    if (!canAttachDroppedFilesToChat()) return;
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    const pending = getPendingChatDropFiles();
    const chatId = Number(state.activeChatId || 0);
    if (pending.length && Number(state.pendingChatDropChatId || 0) !== chatId) pending.splice(0);
    state.pendingChatDropChatId = chatId;
    pending.push(...files.slice(0, 12));
    renderPendingAttachmentTray();
    setStatus(el.appStatusBar, `Прикреплено файлов: ${pending.length}.`, "success");
  }

  async function sendPendingChatDropFiles() {
    const chatId = Number(state.pendingChatDropChatId || state.activeChatId || 0);
    const files = getPendingChatDropFiles().splice(0);
    if (chatId && Number(state.activeChatId || 0) !== chatId) {
      state.pendingChatDropFiles = files;
      renderPendingAttachmentTray();
      setStatus(el.appStatusBar, "Открой чат, куда прикреплены файлы.", "error");
      return;
    }
    renderPendingAttachmentTray();
    for (const file of files) {
      await sendFileAttachment(file);
    }
    state.pendingChatDropChatId = 0;
  }

  function installChatFileDropAttachment() {
    if (document.body.dataset.chatFileDropBound === "1") return;
    document.body.dataset.chatFileDropBound = "1";
    const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes("Files");
    document.addEventListener("dragover", (event) => {
      if (!hasFiles(event) || !canAttachDroppedFilesToChat()) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      document.body.classList.add("chat-file-drag-over");
    });
    document.addEventListener("dragleave", (event) => {
      if (event.clientX <= 0 || event.clientY <= 0 || event.clientX >= window.innerWidth || event.clientY >= window.innerHeight) {
        document.body.classList.remove("chat-file-drag-over");
      }
    });
    document.addEventListener("drop", (event) => {
      document.body.classList.remove("chat-file-drag-over");
      if (!hasFiles(event) || !canAttachDroppedFilesToChat()) return;
      event.preventDefault();
      event.stopPropagation();
      addPendingChatDropFiles(event.dataTransfer?.files || []);
    });
  }

  function stickerEmojiToDataUrl(emoji, label = "Sticker") {
    const safeEmoji = escapeHtml(String(emoji || "🙂").slice(0, 8));
    const safeLabel = escapeHtml(String(label || "Sticker").slice(0, 40));
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
        <defs>
          <radialGradient id="bg" cx="35%" cy="20%" r="80%">
            <stop offset="0" stop-color="#fff4c4"/>
            <stop offset="0.55" stop-color="#f0b35f"/>
            <stop offset="1" stop-color="#17120d"/>
          </radialGradient>
        </defs>
        <rect width="512" height="512" rx="128" fill="url(#bg)"/>
        <text x="256" y="296" text-anchor="middle" font-size="214" font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji">${safeEmoji}</text>
        <text x="256" y="422" text-anchor="middle" font-size="34" font-weight="800" fill="#21160b" font-family="Verdana">${safeLabel}</text>
      </svg>`;
    return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
  }

  async function sendSticker(sticker, extra = {}) {
    const chat = findChatById(state.activeChatId);
    if (!chat || !sticker) return;
    const dataUrl = sticker.dataUrl || stickerEmojiToDataUrl(sticker.emoji, sticker.label);
    const mimeMatch = String(dataUrl || "").match(/^data:([^;,]+)/i);
    const mimeType = sticker.mimeType || mimeMatch?.[1] || (dataUrl.startsWith("data:image/svg") ? "image/svg+xml" : "image/png");
    const stickerId = sticker.id || `sticker_${Date.now()}`;
    const normalizedSticker = {
      ...sticker,
      id: stickerId,
      label: sticker.label || "sticker",
      dataUrl,
      mimeType
    };
    const pack = normalizeStickerPack({
      id: sticker.packId || "custom",
      name: sticker.packName || "Sticker pack",
      stickers: Array.isArray(sticker.packStickers) && sticker.packStickers.length
        ? sticker.packStickers
        : (getStickerPackForSend(normalizedSticker)?.stickers || [normalizedSticker])
    }) || normalizeStickerPack({
      id: sticker.packId || "custom",
      name: sticker.packName || "Sticker pack",
      stickers: [normalizedSticker]
    });
    if (pack?.id !== "built_in" && !pack?.serverStored) {
      await syncStickerPackToServer(pack).catch(() => null);
    }
    const token = getStickerMessageToken({
      ...normalizedSticker,
      packId: pack?.id || sticker.packId || "custom"
    });
    const optimisticMedia = stickerTokenToMedia(parseStickerMessageToken(token), {
      pack,
      sticker: {
        ...normalizedSticker,
        packId: pack?.id || sticker.packId || "custom",
        packName: pack?.name || sticker.packName || "Sticker pack"
      }
    });
    await sendMessageToChat(chat, token, {
      replyToMessageId: Number(extra.replyToMessageId || 0) || 0,
      optimisticMedia,
      stickerToken: token,
      plainPreview: normalizedSticker.label || "Sticker"
    });
    setStatus(el.appStatusBar, "Стикер отправлен.", "success");
  }

  function waitForMediaWarmup(ms = 240) {
    return new Promise((resolve) => window.setTimeout(resolve, Math.max(0, Number(ms || 0))));
  }

  function stopMediaRecordTracks(stream) {
    stream?.getTracks?.().forEach((track) => {
      try {
        track.stop();
      } catch {}
    });
  }

  async function createSquareVideoNoteStream(sourceStream) {
    const videoTrack = sourceStream?.getVideoTracks?.()[0] || null;
    if (!videoTrack || !document.createElement("canvas").captureStream) {
      return {
        stream: sourceStream,
        cleanup: () => stopMediaRecordTracks(sourceStream)
      };
    }

    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = new MediaStream([videoTrack]);
    await video.play().catch(() => {});

    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 640;
    const ctx = canvas.getContext("2d", { alpha: false });
    let frameId = 0;
    let stopped = false;

    const drawFrame = () => {
      if (stopped) return;
      const width = Math.max(1, video.videoWidth || 640);
      const height = Math.max(1, video.videoHeight || 640);
      const edge = Math.min(width, height);
      const sx = Math.max(0, (width - edge) / 2);
      const sy = Math.max(0, (height - edge) / 2);
      if (ctx) {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(video, sx, sy, edge, edge, 0, 0, canvas.width, canvas.height);
      }
      frameId = window.requestAnimationFrame(drawFrame);
    };
    drawFrame();

    const squareStream = canvas.captureStream(30);
    sourceStream.getAudioTracks?.().forEach((track) => squareStream.addTrack(track));
    return {
      stream: squareStream,
      cleanup: () => {
        stopped = true;
        if (frameId) window.cancelAnimationFrame(frameId);
        video.pause();
        video.srcObject = null;
        stopMediaRecordTracks(sourceStream);
        stopMediaRecordTracks(squareStream);
      }
    };
  }

  async function toggleMediaRecording(kind) {
    if (state.mediaRecorder) {
      state.mediaRecorder.stop();
      return;
    }
    if (state.mediaRecordStarting) {
      state.mediaRecordCancelRequested = true;
      return;
    }

    const chat = findChatById(state.activeChatId);
    if (!chat) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setStatus(el.appStatusBar, "Запись не поддерживается в этом браузере.", "error");
      return;
    }

    const audioConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
      sampleRate: 48000
    };
    const constraints = kind === "video_note"
      ? {
        audio: audioConstraints,
        video: {
          width: { ideal: 720 },
          height: { ideal: 720 },
          aspectRatio: { ideal: 1 },
          facingMode: "user"
        }
      }
      : { audio: audioConstraints };
    state.mediaRecordStarting = true;
    state.mediaRecordCancelRequested = false;
    state.mediaRecordStopAfterStart = false;
    el.recordingIndicator?.classList.remove("hidden");
    if (el.recordingIndicator) {
      el.recordingIndicator.querySelector("strong").textContent = kind === "video_note" ? "Готовлю камеру..." : "Готовлю микрофон...";
    }
    setStatus(el.appStatusBar, kind === "video_note" ? "Готовлю запись кружка..." : "Готовлю запись голоса...");
    let prepared = null;
    try {
      const rawStream = await navigator.mediaDevices.getUserMedia(constraints);
      prepared = kind === "video_note"
        ? await createSquareVideoNoteStream(rawStream)
        : { stream: rawStream, cleanup: () => stopMediaRecordTracks(rawStream) };
      await waitForMediaWarmup(kind === "video_note" ? 90 : 120);
    } catch (error) {
      state.mediaRecordStarting = false;
      state.mediaRecordCancelRequested = false;
      state.mediaRecordStopAfterStart = false;
      el.recordingIndicator?.classList.add("hidden");
      throw error;
    }
    if (state.mediaRecordCancelRequested) {
      prepared.cleanup?.();
      state.mediaRecordStarting = false;
      state.mediaRecordCancelRequested = false;
      state.mediaRecordStopAfterStart = false;
      el.recordingIndicator?.classList.add("hidden");
      return;
    }
    const stream = prepared.stream;
    const chunks = [];
    const mimeType = getBestMimeType(kind);
    let recorder = null;
    try {
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch (error) {
      prepared.cleanup?.();
      state.mediaRecordStarting = false;
      state.mediaRecordCancelRequested = false;
      state.mediaRecordStopAfterStart = false;
      el.recordingIndicator?.classList.add("hidden");
      throw error;
    }
    const startedAt = Date.now();

    state.mediaRecordStarting = false;
    state.mediaRecordCleanup = prepared.cleanup;
    state.mediaRecorder = recorder;
    state.recordingKind = kind;
    if (kind === "voice") startVoiceTranscription();
    el.voiceRecordBtn?.classList.toggle("recording", kind === "voice" || kind === "video_note");
    el.videoNoteBtn?.classList.toggle("recording", kind === "video_note");
    el.recordingIndicator?.classList.remove("hidden");
    if (el.recordingIndicator) {
      el.recordingIndicator.querySelector("strong").textContent = kind === "video_note" ? "Запись кружка" : "Запись голоса";
    }
    setStatus(el.appStatusBar, kind === "video_note" ? "Записываю кружок..." : "Записываю голосовое сообщение...");

    recorder.addEventListener("dataavailable", (event) => {
      if (event.data?.size) chunks.push(event.data);
    });
    recorder.addEventListener("stop", () => {
      const transcriptText = kind === "voice" ? stopVoiceTranscription() : "";
      const cleanup = state.mediaRecordCleanup;
      if (typeof cleanup === "function") cleanup();
      else stopMediaRecordTracks(stream);
      const blob = new Blob(chunks, { type: recorder.mimeType || (kind === "video_note" ? "video/webm" : "audio/webm") });
      state.mediaRecorder = null;
      state.mediaRecordStarting = false;
      state.mediaRecordCancelRequested = false;
      state.mediaRecordStopAfterStart = false;
      state.mediaRecordCleanup = null;
      state.recordingKind = "";
      state.mediaRecordHoldStarted = false;
      el.voiceRecordBtn?.classList.remove("recording");
      el.videoNoteBtn?.classList.remove("recording");
      el.recordingIndicator?.classList.add("hidden");
      if (blob.size < 600 || Date.now() - startedAt < 350) {
        setStatus(el.appStatusBar, "Запись слишком короткая.", "error");
        return;
      }
      sendMediaMessage(kind, blob, Date.now() - startedAt, transcriptText)
        .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    }, { once: true });

    recorder.start(250);
    if (state.mediaRecordStopAfterStart || !state.mediaRecordPointerActive) {
      window.setTimeout(() => {
        if (state.mediaRecorder === recorder && recorder.state !== "inactive") recorder.stop();
      }, 520);
    }
    window.setTimeout(() => {
      if (state.mediaRecorder === recorder && recorder.state !== "inactive") recorder.stop();
    }, kind === "video_note" ? 30000 : 60000);
  }

  openChat = async function openChat(chatId) {
    ensureMessengerMetaState();
    dismissSettingsSurface();
    const normalizedChatId = Number(chatId);
    const loadSession = beginActiveChatLoad(normalizedChatId);
    revokeSecureMediaUrls(normalizedChatId);
    el.chat?.classList.add("chat-switching");
    if (Number(state.activeChatId || 0) && Number(state.activeChatId || 0) !== normalizedChatId) {
      persistActiveDraft();
    }
    if (state.replyTarget && Number(state.replyTarget.chatId) !== normalizedChatId) {
      clearReplyTarget();
    }
    if (Number(state.chatSearch.chatId || 0) !== normalizedChatId) resetChatSearch(normalizedChatId);
    clearSelectedMessage();
    closeForwardModal();
    state.activeChatId = normalizedChatId;
    setMessageLoadLimit(normalizedChatId, INITIAL_MESSAGE_LIMIT);
    setActiveTab("chats");
    const chat = findChatById(chatId);
    if (chat && (chat.type === "group" || chat.type === "channel")) {
      loadChatMembers(chatId)
        .then(() => {
          if (Number(state.activeChatId || 0) !== normalizedChatId) return;
          updateHeader(findChatById(normalizedChatId));
          renderChatList();
        })
        .catch(() => {});
    }
    try {
      await loadMessages(chatId, { signal: loadSession.signal });
      if (!isActiveChatLoadCurrent(normalizedChatId, loadSession.token)) return;
      await markChatRead(chatId);
      if (!isActiveChatLoadCurrent(normalizedChatId, loadSession.token)) return;
      setActiveNewMessageCount(normalizedChatId, 0);
      if (window.innerWidth <= 768) document.body.classList.add("mobile-chat-open");
      renderChatList();
      renderMessages(chatId);
      placeMusicNotification();
      forceScrollMessagesToLatest(normalizedChatId);
      syncComposerDraft(chatId);
      renderReplyBar();
      renderEditBar();
      renderChatSearchBar();
      syncComposerAccessForChat(chat);
    } catch (error) {
      if (isMessageLoadAbortError(error) || !isActiveChatLoadCurrent(normalizedChatId, loadSession.token)) return;
      setStatus(el.appStatusBar, describeError(error), "error");
    } finally {
      finishActiveChatLoad(loadSession.token);
      window.requestAnimationFrame(() => {
        window.setTimeout(() => el.chat?.classList.remove("chat-switching"), 120);
      });
    }
  };

  submitMessage = async function submitMessage() {
    if (state.messageSubmitInFlight) return;
    const text = String(el.textInput.value || "").trim();
    const chat = findChatById(state.activeChatId);
    if (!text || !chat) return;
    if (!canWriteToChatLocal(chat)) {
      syncComposerAccessForChat(chat);
      return;
    }
    if (text.length > MAX_TEXT_MESSAGE_CHARS) {
      setStatus(el.appStatusBar, `Сообщение ограничено ${MAX_TEXT_MESSAGE_CHARS} символами.`, "error");
      el.textInput.value = text.slice(0, MAX_TEXT_MESSAGE_CHARS);
      updateRichComposerPreview();
      updateComposerInputMode();
      return;
    }

    const editMessageId = state.editMessageRef && Number(state.editMessageRef.chatId) === Number(chat.id)
      ? Number(state.editMessageRef.messageId || 0)
      : 0;
    const replyToMessageId = state.replyTarget && Number(state.replyTarget.chatId) === Number(chat.id)
      ? Number(state.replyTarget.messageId || 0)
      : 0;

    state.messageSubmitInFlight = true;
    el.sendBtn.disabled = true;
    setStatus(el.appStatusBar, editMessageId
      ? "Обновляю сообщение..."
      : ("Отправляю сообщение..."));

    try {
      if (editMessageId) {
        await updateMessageInChat(chat, editMessageId, text);
        cancelEditMessage();
        setStatus(el.appStatusBar, "Сообщение обновлено.", "success");
      } else {
        const stickerRef = parseStickerMessageToken(text);
        let stickerExtra = null;
        if (stickerRef) {
          const resolvedSticker = await resolveStickerMessageToken(stickerRef);
          stickerExtra = {
            optimisticMedia: stickerTokenToMedia(stickerRef, resolvedSticker),
            stickerToken: stickerRef.token,
            plainPreview: resolvedSticker?.sticker?.label || "Sticker"
          };
        }
        const singleEmoji = "";
        if (singleEmoji) {
          await sendSticker({
            id: `emoji_${singleEmoji.codePointAt(0)?.toString(16) || Date.now()}`,
            label: "Эмодзи",
            emoji: singleEmoji,
            packId: "emoji"
          }, { replyToMessageId });
        } else {
          await sendMessageToChat(chat, text, { replyToMessageId, ...(stickerExtra || {}) });
        }
        el.textInput.value = "";
        updateRichComposerPreview();
        updateComposerInputMode();
        clearSentTextDraft(chat.id, text, true);
        clearReplyTarget(chat.id);
        focusMobileComposerSoon();
        setStatus(el.appStatusBar, singleEmoji ? "Эмодзи отправлен как стикер." : "Сообщение отправлено.", "success");
      }
      clearSelectedMessage();
      await sendTypingState(false, chat.id).catch(() => {});
      renderTypingBar();
      if (editMessageId) renderMessages(chat.id);
    } catch (error) {
      setStatus(el.appStatusBar, describeError(error), "error");
    } finally {
      state.messageSubmitInFlight = false;
      syncComposerAccessForChat(chat);
      focusMobileComposerSoon();
    }
  };

  function submitMessageFromOverride(event = null) {
    event?.preventDefault?.();
    event?.stopImmediatePropagation?.();
    if (state.messageSubmitInFlight || el.sendBtn?.disabled) return;
    submitMessage().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
  }

  if (el.sendBtn && !el.sendBtn.dataset.overrideSubmitBound) {
    el.sendBtn.dataset.overrideSubmitBound = "1";
    el.sendBtn.addEventListener("click", submitMessageFromOverride, true);
  }

  if (el.textInput && !el.textInput.dataset.overrideSubmitBound) {
    el.textInput.dataset.overrideSubmitBound = "1";
    el.textInput.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.shiftKey) return;
      submitMessageFromOverride(event);
    }, true);
  }

  function getMessageRenderId(message, index = 0) {
    const tempId = getMessageTempId(message);
    if (tempId) return `tmp:${tempId}`;
    const numericId = getMessageNumericId(message);
    if (numericId) return String(numericId);
    return String(`${message?.createdAt || 0}:${message?.senderId || 0}:${index}`);
  }

  function getMessageRenderIds(messages = []) {
    return messages.map((message, index) => getMessageRenderId(message, index));
  }

  function getMessageRenderSignature(message, index = 0) {
    const tempId = getMessageTempId(message);
    const deliveryState = String(message?.deliveryState || "");
    const stableCreatedAt = tempId && deliveryState !== "failed" ? "" : (message?.createdAt || "");
    const media = message?.media || {};
    const reactions = Array.isArray(message?.reactions)
      ? message.reactions.map((reaction) => `${reaction.emoji}:${reaction.count}:${reaction.isMine ? 1 : 0}`).join(",")
      : "";
    const mediaSignature = [
      message?.mediaType || media.type || "",
      media.name || "",
      media.mimeType || "",
      media.duration || "",
      media.width || "",
      media.height || "",
      media.dataUrl ? String(media.dataUrl).length : 0,
      media.coverDataUrl ? String(media.coverDataUrl).length : 0,
      media.transcript || ""
    ].join(":");
    return [
      getMessageRenderId(message, index),
      tempId,
      message?.kind || "",
      message?.senderId || 0,
      stableCreatedAt,
      message?.editedAt || "",
      deliveryState === "failed" ? "failed" : "",
      message?.text || "",
      message?.plainPreview || "",
      message?.replyToMessageId || "",
      message?.forwardedFromMessageId || "",
      message?.forwardedFromUserId || "",
      mediaSignature,
      reactions
    ].join("|");
  }

  function getMessageRenderSignatures(messages = []) {
    return messages.map((message, index) => getMessageRenderSignature(message, index));
  }

  function sameArrayValues(left = [], right = []) {
    return left.length === right.length && left.every((value, index) => value === right[index]);
  }

  function getMessagesUiSignature(chat) {
    const selected = `${Number(state.selectedMessageChatId || 0)}:${Number(state.selectedMessageId || 0)}`;
    const search = state.chatSearch || {};
    const searchIds = Array.isArray(search.resultIds) ? search.resultIds.join(",") : "";
    const searchSignature = `${Number(search.chatId || 0)}:${String(search.query || "")}:${searchIds}`;
    const edit = `${Number(state.editMessageRef?.chatId || 0)}:${Number(state.editMessageRef?.messageId || 0)}`;
    const pinned = Number(chat?.pinnedMessageId || 0);
    return `${selected}|${searchSignature}|${edit}|${pinned}`;
  }

  function getMessageDayKey(message) {
    const createdAt = Number(message?.createdAt || 0);
    if (!createdAt) return "";
    const date = new Date(createdAt);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function getMessageDayLabel(message) {
    const createdAt = Number(message?.createdAt || 0);
    if (!createdAt) return "";
    const date = new Date(createdAt);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const sameDate = (left, right) =>
      left.getFullYear() === right.getFullYear() &&
      left.getMonth() === right.getMonth() &&
      left.getDate() === right.getDate();
    if (sameDate(date, today)) return "Сегодня";
    if (sameDate(date, yesterday)) return "Вчера";
    return date.toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: date.getFullYear() === today.getFullYear() ? undefined : "numeric"
    });
  }

  function canGroupMessage(message) {
    return Boolean(message && message.kind !== "system");
  }

  function messagesBelongToSameVisualGroup(previous, message) {
    if (!canGroupMessage(previous) || !canGroupMessage(message)) return false;
    if (Number(previous.senderId || 0) !== Number(message.senderId || 0)) return false;
    if (Number(previous.chatId || 0) !== Number(message.chatId || 0)) return false;
    if (getMessageDayKey(previous) !== getMessageDayKey(message)) return false;
    const diff = Math.abs(Number(message.createdAt || 0) - Number(previous.createdAt || 0));
    return diff <= 5 * 60 * 1000;
  }

  function getMessageGroupClass(sourceMessages = [], index = -1) {
    const message = sourceMessages[index];
    if (!canGroupMessage(message)) return "";
    const withPrevious = messagesBelongToSameVisualGroup(sourceMessages[index - 1], message);
    const withNext = messagesBelongToSameVisualGroup(message, sourceMessages[index + 1]);
    if (withPrevious && withNext) return "message-group-middle grouped-with-prev grouped-with-next";
    if (withPrevious) return "message-group-last grouped-with-prev";
    if (withNext) return "message-group-first grouped-with-next";
    return "message-group-single";
  }

  function appendMessageDateSeparator(message, index, sourceMessages = []) {
    if (!el.messages || !message || !getMessageDayKey(message)) return;
    const previous = sourceMessages[index - 1];
    if (previous && getMessageDayKey(previous) === getMessageDayKey(message)) return;
    const node = document.createElement("div");
    node.className = "message-date-separator";
    node.dataset.day = getMessageDayKey(message);
    node.textContent = getMessageDayLabel(message);
    el.messages.appendChild(node);
  }

  function appendNewMessagesSeparator(message) {
    if (!el.messages || !message) return;
    const chatId = Number(message.chatId || state.activeChatId || 0);
    const firstNewId = getActiveNewMessageFirstId(chatId);
    if (!firstNewId || getMessageNumericId(message) !== firstNewId) return;
    const node = document.createElement("div");
    node.className = "message-new-separator";
    node.textContent = "Новые сообщения";
    el.messages.appendChild(node);
  }

  function messagesAreNearBottom(threshold = 120) {
    if (!el.messages) return true;
    const distance = Number(el.messages.scrollHeight || 0)
      - Number(el.messages.clientHeight || 0)
      - Number(el.messages.scrollTop || 0);
    return distance <= threshold;
  }

  function markMessagesUserScrollIntent() {
    state.messagesUserScrollUntil = performance.now() + 850;
    cancelMessageScrollAnimation();
  }

  function isMessagesUserScrolling() {
    return performance.now() < Number(state.messagesUserScrollUntil || 0);
  }

  function cancelMessageScrollAnimation() {
    if (state.messageScrollAnimationFrame) {
      window.cancelAnimationFrame(state.messageScrollAnimationFrame);
      state.messageScrollAnimationFrame = 0;
    }
  }

  function easeOutMessageScroll(t) {
    const normalized = Math.max(0, Math.min(1, Number(t || 0)));
    return 1 - Math.pow(1 - normalized, 3);
  }

  function animateMessagesScrollTo(targetTop, { duration = 280 } = {}) {
    if (!el.messages) return;
    if (isMessagesUserScrolling()) return;
    cancelMessageScrollAnimation();
    const startTop = Number(el.messages.scrollTop || 0);
    const maxTop = Math.max(0, Number(el.messages.scrollHeight || 0) - Number(el.messages.clientHeight || 0));
    const endTop = Math.max(0, Math.min(maxTop, Number(targetTop || 0)));
    const distance = endTop - startTop;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      el.messages.scrollTop = endTop;
      updateChatScrollBottomButton(state.activeChatId);
      return;
    }
    if (Math.abs(distance) < 1) {
      el.messages.scrollTop = endTop;
      updateChatScrollBottomButton(state.activeChatId);
      return;
    }
    const startedAt = performance.now();
    const tick = (now) => {
      if (isMessagesUserScrolling()) {
        state.messageScrollAnimationFrame = 0;
        updateChatScrollBottomButton(state.activeChatId);
        return;
      }
      const progress = Math.min(1, (now - startedAt) / Math.max(80, Number(duration || 280)));
      el.messages.scrollTop = startTop + distance * easeOutMessageScroll(progress);
      if (progress < 1) {
        state.messageScrollAnimationFrame = window.requestAnimationFrame(tick);
        return;
      }
      state.messageScrollAnimationFrame = 0;
      el.messages.scrollTop = endTop;
      updateChatScrollBottomButton(state.activeChatId);
    };
    state.messageScrollAnimationFrame = window.requestAnimationFrame(tick);
  }

  function scrollMessagesToBottom(smooth = false) {
    if (!el.messages) return;
    const top = Math.max(0, Number(el.messages.scrollHeight || 0) - Number(el.messages.clientHeight || 0));
    if (smooth) {
      animateMessagesScrollTo(top, { duration: 320 });
      return;
    }
    cancelMessageScrollAnimation();
    el.messages.scrollTop = top;
    updateChatScrollBottomButton(state.activeChatId);
  }

  function ensureChatUxState() {
    if (!(state.activeNewMessagesByChatId instanceof Map)) state.activeNewMessagesByChatId = new Map();
    if (!(state.activeNewMessageFirstIdByChatId instanceof Map)) state.activeNewMessageFirstIdByChatId = new Map();
  }

  function getActiveNewMessageCount(chatId) {
    ensureChatUxState();
    return Number(state.activeNewMessagesByChatId.get(Number(chatId || 0)) || 0);
  }

  function setActiveNewMessageCount(chatId, count) {
    ensureChatUxState();
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId) return;
    const normalizedCount = Math.max(0, Number(count || 0));
    if (normalizedCount) state.activeNewMessagesByChatId.set(normalizedChatId, normalizedCount);
    else {
      state.activeNewMessagesByChatId.delete(normalizedChatId);
      state.activeNewMessageFirstIdByChatId.delete(normalizedChatId);
      if (Number(state.activeChatId || 0) === normalizedChatId) {
        el.messages?.querySelectorAll?.(".message-new-separator")?.forEach((node) => node.remove());
      }
    }
    updateChatScrollBottomButton(normalizedChatId);
  }

  function getActiveNewMessageFirstId(chatId) {
    ensureChatUxState();
    return Number(state.activeNewMessageFirstIdByChatId.get(Number(chatId || 0)) || 0);
  }

  function bumpActiveNewMessageCount(chatId, message = null) {
    ensureChatUxState();
    const normalizedChatId = Number(chatId || 0);
    const messageId = getMessageNumericId(message);
    if (normalizedChatId && messageId && !state.activeNewMessageFirstIdByChatId.has(normalizedChatId)) {
      state.activeNewMessageFirstIdByChatId.set(normalizedChatId, messageId);
    }
    setActiveNewMessageCount(chatId, getActiveNewMessageCount(chatId) + 1);
  }

  function ensureChatScrollBottomButton() {
    if (el.chatScrollBottomBtn) return el.chatScrollBottomBtn;
    if (!el.chat) return null;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chat-scroll-bottom-btn hidden";
    button.setAttribute("aria-label", "Scroll to latest message");
    button.textContent = "↓";
    button.addEventListener("click", () => {
      const chatId = Number(state.activeChatId || 0);
      if (!chatId) return;
      setActiveNewMessageCount(chatId, 0);
      scrollMessagesToBottom(false);
      window.setTimeout(() => {
        forceScrollMessagesToLatest(chatId, 3);
        markChatRead(chatId).catch(() => {});
      }, 340);
    });
    el.chat.appendChild(button);
    el.chatScrollBottomBtn = button;
    return button;
  }

  function updateChatScrollBottomButton(chatId = state.activeChatId) {
    const button = ensureChatScrollBottomButton();
    if (!button) return;
    const normalizedChatId = Number(chatId || 0);
    const isActiveChat = normalizedChatId && Number(state.activeChatId || 0) === normalizedChatId && state.activeTab === "chats";
    const count = getActiveNewMessageCount(normalizedChatId);
    const shouldShow = Boolean(isActiveChat && el.messages && (!messagesAreNearBottom(180) || count > 0));
    button.classList.toggle("hidden", !shouldShow);
    button.classList.toggle("has-new", count > 0);
    button.textContent = count > 0 ? `↓ ${count}` : "↓";
  }

  function forceScrollMessagesToLatest(chatId, attempts = 8, smooth = false) {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId) return;
    const delays = [0, 16, 48, 96, 180, 320, 520, 820].slice(0, Math.max(1, attempts));
    const scroll = () => {
      if (!el.messages || Number(state.activeChatId || 0) !== normalizedChatId) return;
      const top = Math.max(0, Number(el.messages.scrollHeight || 0) - Number(el.messages.clientHeight || 0));
      if (smooth) animateMessagesScrollTo(top, { duration: 300 });
      else {
        cancelMessageScrollAnimation();
        el.messages.scrollTop = top;
      }
      const lastMessage = el.messages.querySelector(":scope > .message[data-message-id]:last-of-type");
      if (!smooth) lastMessage?.scrollIntoView?.({ block: "end", inline: "nearest", behavior: "auto" });
      updateChatScrollBottomButton(normalizedChatId);
    };
    scroll();
    window.requestAnimationFrame(scroll);
    if (!smooth) delays.forEach((delay) => window.setTimeout(scroll, delay));
  }

  function getMessagesScrollAnchor() {
    if (!el.messages) return null;
    const containerRect = el.messages.getBoundingClientRect?.();
    if (!containerRect) return null;
    const nodes = Array.from(el.messages.querySelectorAll(":scope > .message[data-message-id]"));
    const anchorNode = nodes.find((node) => {
      const rect = node.getBoundingClientRect?.();
      return rect && rect.bottom >= containerRect.top + 8;
    }) || nodes[0] || null;
    if (!anchorNode) return null;
    const rect = anchorNode.getBoundingClientRect();
    return {
      id: anchorNode.dataset.messageId || "",
      offset: rect.top - containerRect.top,
      scrollTop: Number(el.messages.scrollTop || 0)
    };
  }

  function restoreMessagesScrollAnchor(anchor = null) {
    if (!el.messages) return;
    if (!anchor?.id) {
      el.messages.scrollTop = Math.max(0, Number(anchor?.scrollTop || el.messages.scrollTop || 0));
      return;
    }
    const escapedId = window.CSS?.escape ? CSS.escape(anchor.id) : String(anchor.id).replace(/["\\]/g, "\\$&");
    const node = el.messages.querySelector(`:scope > .message[data-message-id="${escapedId}"]`);
    if (!node) {
      el.messages.scrollTop = Math.max(0, Number(anchor.scrollTop || 0));
      return;
    }
    const containerRect = el.messages.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    const delta = (rect.top - containerRect.top) - Number(anchor.offset || 0);
    if (Number.isFinite(delta) && Math.abs(delta) > 0.5) {
      el.messages.scrollTop = Math.max(0, Number(el.messages.scrollTop || 0) + delta);
    }
  }

  function getMessageVirtualAverage(chatId) {
    if (!(state.messageVirtualAverageByChatId instanceof Map)) state.messageVirtualAverageByChatId = new Map();
    return Math.max(44, Number(state.messageVirtualAverageByChatId.get(Number(chatId)) || MESSAGE_VIRTUAL_DEFAULT_HEIGHT));
  }

  function setMessageVirtualAverage(chatId) {
    if (!el.messages) return;
    const nodes = Array.from(el.messages.querySelectorAll(":scope > .message[data-message-id]"));
    if (!nodes.length) return;
    const styles = window.getComputedStyle?.(el.messages);
    const gap = Number.parseFloat(styles?.rowGap || styles?.gap || "0") || 0;
    const measured = nodes.reduce((total, node) => total + Number(node.getBoundingClientRect?.().height || 0) + gap, 0) / nodes.length;
    if (!Number.isFinite(measured) || measured <= 0) return;
    if (!(state.messageVirtualAverageByChatId instanceof Map)) state.messageVirtualAverageByChatId = new Map();
    const previous = getMessageVirtualAverage(chatId);
    state.messageVirtualAverageByChatId.set(Number(chatId), Math.round((previous * 0.65) + (measured * 0.35)));
  }

  function getVirtualMessageWindow(chatId, messages, options = {}) {
    const total = messages.length;
    // Native scrolling is more reliable here than rebuilding a moving virtual window:
    // stable DOM measurements keep scrollTop from fighting freshly mounted messages.
    if (!ENABLE_MESSAGE_VIRTUALIZATION) {
      return {
        virtual: false,
        start: 0,
        end: total,
        topHeight: 0,
        bottomHeight: 0,
        items: messages
      };
    }
    if (total <= MESSAGE_VIRTUAL_THRESHOLD || !el.messages) {
      return {
        virtual: false,
        start: 0,
        end: total,
        topHeight: 0,
        bottomHeight: 0,
        items: messages
      };
    }
    const avg = getMessageVirtualAverage(chatId);
    const viewport = Math.max(320, Number(el.messages.clientHeight || window.innerHeight || 640));
    const visibleCount = Math.max(8, Math.ceil(viewport / avg));
    const renderCount = Math.min(total, visibleCount + MESSAGE_VIRTUAL_BUFFER * 2);
    const anchorBottom = Boolean(options.anchorBottom);
    let start = anchorBottom
      ? Math.max(0, total - renderCount)
      : Math.max(0, Math.floor(Number(el.messages.scrollTop || 0) / avg) - MESSAGE_VIRTUAL_BUFFER);
    let end = Math.min(total, start + renderCount);
    if (anchorBottom) end = total;
    if (end - start < renderCount) start = Math.max(0, end - renderCount);
    return {
      virtual: true,
      start,
      end,
      topHeight: Math.max(0, start * avg),
      bottomHeight: Math.max(0, (total - end) * avg),
      items: messages.slice(start, end)
    };
  }

  function appendVirtualMessageSpacer(height, className) {
    if (!el.messages || height <= 0) return;
    const spacer = document.createElement("div");
    spacer.className = `message-virtual-spacer ${className || ""}`.trim();
    spacer.style.height = `${Math.round(height)}px`;
    el.messages.appendChild(spacer);
  }

  function shouldRefreshVirtualMessages(chatId, messages = []) {
    if (!ENABLE_MESSAGE_VIRTUALIZATION) return false;
    if (!el.messages || messages.length <= MESSAGE_VIRTUAL_THRESHOLD) return false;
    const current = state.messageVirtualWindowState || null;
    if (!current || Number(current.chatId || 0) !== Number(chatId) || !current.virtual) return true;
    const avg = getMessageVirtualAverage(chatId);
    const firstVisible = Math.max(0, Math.floor(Number(el.messages.scrollTop || 0) / avg));
    const visibleCount = Math.max(1, Math.ceil(Number(el.messages.clientHeight || window.innerHeight || 640) / avg));
    const lastVisible = firstVisible + visibleCount;
    const edge = Math.max(3, Math.floor(MESSAGE_VIRTUAL_BUFFER / 2));
    return firstVisible < current.start + edge || lastVisible > current.end - edge;
  }

  function scheduleVirtualMessagesRender() {
    if (!el.messages || state.messageVirtualScrollTimer) return;
    const chatId = Number(state.activeChatId || 0);
    const messages = state.messagesByChatId.get(chatId) || [];
    if (!shouldRefreshVirtualMessages(chatId, messages)) return;
    state.messageVirtualScrollTimer = window.requestAnimationFrame(() => {
      state.messageVirtualScrollTimer = 0;
      const nextChatId = Number(state.activeChatId || 0);
      const nextMessages = state.messagesByChatId.get(nextChatId) || [];
      if (!nextChatId || !shouldRefreshVirtualMessages(nextChatId, nextMessages)) return;
      state.virtualMessageScrollRender = true;
      renderMessages(nextChatId);
    });
  }

  function rememberMessagesRender(chat, messages, uiSignature) {
    const messageIds = getMessageRenderIds(messages);
    const messageSignatures = getMessageRenderSignatures(messages);
    state.messageRenderState = {
      chatId: Number(chat?.id || 0),
      messageIds,
      messageSignatures,
      renderSignature: messageSignatures.join("\n"),
      uiSignature
    };
  }

  function updateDeliveryStatusElement(status, node, chat, message) {
    const deliveryState = String(message?.deliveryState || "");
    const queued = deliveryState === "queued";
    const pending = deliveryState === "sending";
    const failed = deliveryState === "failed";
    const seen = chat?.type === "private" && Boolean(message?.isSeen);
    const delivered = !seen && deliveryState === "delivered";
    node?.classList?.toggle("local-sending", pending || queued);
    node?.classList?.toggle("local-failed", failed);
    status.classList.toggle("failed", failed);
    status.classList.toggle("pending", pending || queued);
    status.classList.toggle("queued", queued);
    status.classList.toggle("delivered", delivered);
    status.classList.toggle("seen", !failed && !pending && !queued && seen);
    status.classList.toggle("sent", !failed && !pending && !queued && !seen && !delivered);
    status.setAttribute("aria-label", failed ? "failed" : (queued ? "queued" : (pending ? "sending" : (seen ? "read" : (delivered ? "delivered" : "sent")))));
    status.textContent = failed ? "!" : (queued ? "⏳" : (pending ? "..." : ((seen || delivered) ? "✓✓" : "✓")));
  }

  function updateRenderedMessageReadStatuses(chat, messages = []) {
    if (!el.messages || !chat) return;
    messages.forEach((message) => {
      if (Number(message.senderId || 0) !== Number(state.me?.id || 0)) return;
      const id = getMessageRenderId(message);
      const escapedId = window.CSS?.escape ? CSS.escape(id) : String(id).replace(/["\\]/g, "\\$&");
      const node = el.messages.querySelector(`:scope > .message[data-message-id="${escapedId}"]`);
      if (!node) return;
      const numericId = getMessageNumericId(message);
      if (numericId) node.dataset.realMessageId = String(numericId);
      const deliveryState = String(message.deliveryState || "");
      node.classList.toggle("local-sending", deliveryState === "sending");
      node.classList.toggle("local-failed", deliveryState === "failed");
      const meta = node.querySelector(".meta");
      if (meta?.firstChild && meta.firstChild.nodeType === Node.TEXT_NODE) {
        meta.firstChild.nodeValue = `${formatTime(message.createdAt)}${message.editedAt ? " • изменено" : ""}`;
      }
      const status = node.querySelector(".message-status");
      if (!status) return;
      updateDeliveryStatusElement(status, node, chat, message);
      return;
      const pending = deliveryState === "sending";
      const failed = deliveryState === "failed";
      const seenNow = chat.type === "private" && Boolean(message.isSeen);
      status.classList.toggle("failed", failed);
      status.classList.toggle("pending", pending);
      status.classList.toggle("seen", !failed && !pending && seenNow);
      status.classList.toggle("sent", !failed && !pending && !seenNow);
      status.setAttribute("aria-label", failed ? "failed" : (pending ? "sending" : (seenNow ? "read" : "sent")));
      status.textContent = failed ? "!" : (pending ? "..." : (seenNow ? "✓✓" : "✓"));
      return;
      const seen = Boolean(message.isSeen);
      status.classList.toggle("seen", seen);
      status.classList.toggle("sent", !seen);
      status.setAttribute("aria-label", seen ? "read" : "sent");
      status.textContent = seen ? "✓✓" : "✓";
    });
  }

  function finishMessagesRender(chat, messages, uiSignature) {
    renderTypingBar();
    renderReplyBar();
    renderEditBar();
    renderChatSearchBar();
    renderMultiSelectBar();
    updateMediaComposerState();
    rememberMessagesRender(chat, messages, uiSignature);
    state.suppressMessageEnter = false;
    el.messages?.classList.remove("messages-stable-render");
    updateChatScrollBottomButton(chat?.id);
  }

  renderMessages = function renderMessages(chatId) {
    const normalizedChatId = Number(chatId);
    clearBodyModes();
    const chat = findChatById(normalizedChatId);
    const messages = state.messagesByChatId.get(normalizedChatId) || [];
    const isVirtualScrollRender = Boolean(state.virtualMessageScrollRender);
    state.virtualMessageScrollRender = false;

    if (!chat) {
      clearSequentialMessageRender();
      el.messages?.classList.remove("messages-virtualized");
      state.messageVirtualWindowState = null;
      updateHeader(null);
      renderPinnedBar(null);
      renderEmptyMessageState("Откройте диалог слева. Этот слой уже работает на новом ядре v2.");
      renderTypingBar();
      renderReplyBar();
      renderEditBar();
      renderChatSearchBar();
      updateMediaComposerState();
      state.suppressMessageEnter = false;
      el.messages?.classList.remove("messages-stable-render");
      state.messageRenderState = null;
      el.chatScrollBottomBtn?.classList.add("hidden");
      return;
    }

    updateHeader(chat);
    renderPinnedBar(chat);
    renderChatSearchBar();
    const uiSignature = getMessagesUiSignature(chat);

    if (!messages.length) {
      el.messages?.classList.remove("messages-virtualized");
      state.messageVirtualWindowState = null;
      if (isOfficialChat(chat)) {
        renderEmptyMessageState("Здесь будут появляться системные уведомления.");
        finishMessagesRender(chat, messages, uiSignature);
        return;
      }
      renderEmptyMessageState(chat.type === "private"
        ? "Диалог создан. Диалог создан. Отправьте первое сообщение."
        : "Чат создан. Здесь будут появляться сообщения и системные события.");
      finishMessagesRender(chat, messages, uiSignature);
      return;
    }

    const nextMessageIds = getMessageRenderIds(messages);
    const nextMessageSignatures = getMessageRenderSignatures(messages);
    const nextRenderSignature = nextMessageSignatures.join("\n");
    const previousRender = state.messageRenderState || {};
    const previousMessageIds = Number(previousRender.chatId || 0) === Number(chat.id)
      && previousRender.uiSignature === uiSignature
      ? (previousRender.messageIds || [])
      : [];
    const previousMessageSignatures = Number(previousRender.chatId || 0) === Number(chat.id)
      && previousRender.uiSignature === uiSignature
      ? (previousRender.messageSignatures || [])
      : [];
    const messageNodes = Array.from(el.messages?.querySelectorAll?.(":scope > .message[data-message-id]") || []);
    const preserveScroll = Number(state.preserveMessageScroll?.chatId || 0) === Number(chat.id);
    const wasNearBottom = messagesAreNearBottom(140);
    const userScrolling = isMessagesUserScrolling();
    const scrollAnchor = !preserveScroll ? getMessagesScrollAnchor() : null;
    const shouldAutoScroll = !preserveScroll
      && !userScrolling
      && !isVirtualScrollRender
      && (!state.selectedMessageId || Number(state.selectedMessageChatId || 0) !== Number(chat.id))
      && (wasNearBottom || !previousMessageIds.length);
    const shouldAnchorBottom = shouldAutoScroll || (isVirtualScrollRender && wasNearBottom);
    const virtualWindow = getVirtualMessageWindow(chat.id, messages, { anchorBottom: shouldAnchorBottom });
    const canKeepCurrentDom = !preserveScroll
      && !isVirtualScrollRender
      && Number(previousRender.chatId || 0) === Number(chat.id)
      && previousRender.uiSignature === uiSignature
      && previousRender.renderSignature === nextRenderSignature
      && messageNodes.length === nextMessageIds.length
      && messageNodes.every((node, index) => node.dataset.messageId === nextMessageIds[index]);
    const canAppendOnly = previousMessageIds.length > 0
      && !virtualWindow.virtual
      && previousMessageIds.length < nextMessageIds.length
      && previousMessageIds.every((id, index) => id === nextMessageIds[index])
      && previousMessageSignatures.every((signature, index) => signature === nextMessageSignatures[index])
      && messageNodes.length === previousMessageIds.length
      && messageNodes.every((node, index) => node.dataset.messageId === previousMessageIds[index]);

    if (canKeepCurrentDom) {
      updateRenderedMessageReadStatuses(chat, messages);
      finishMessagesRender(chat, messages, uiSignature);
      return;
    }

    const appendMessageNode = (message, index = -1, sourceMessages = messages) => {
      if (message.kind === "system") {
        const node = document.createElement("div");
        node.className = "message system";
        if (state.suppressMessageEnter) node.classList.add("message-no-enter");
        node.dataset.messageId = getMessageRenderId(message);
        const content = document.createElement("div");
        content.className = "system-content";
        content.textContent = message.text;
        node.appendChild(content);
        if (message.systemAction?.type === "friend_request") {
          node.classList.add("friend-request-system");
          const actions = document.createElement("div");
          actions.className = "friend-request-actions";
          const status = String(message.systemAction.status || "pending");
          if (status === "pending") {
            const accept = document.createElement("button");
            accept.type = "button";
            accept.className = "btn-primary";
            accept.textContent = "Принять";
            accept.addEventListener("click", (event) => {
              event.preventDefault();
              event.stopPropagation();
              acceptFriendRequest(message.systemAction.requestId).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
            });
            const decline = document.createElement("button");
            decline.type = "button";
            decline.className = "btn-secondary";
            decline.textContent = "Отклонить";
            decline.addEventListener("click", (event) => {
              event.preventDefault();
              event.stopPropagation();
              declineFriendRequest(message.systemAction.requestId).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
            });
            actions.append(accept, decline);
          } else {
            const badge = document.createElement("span");
            badge.className = `friend-request-status ${status}`;
            badge.textContent = status === "accepted" ? "Принято" : "Отклонено";
            actions.appendChild(badge);
          }
          node.appendChild(actions);
        }
        el.messages.appendChild(node);
        return;
      }

      const mine = Number(message.senderId) === Number(state.me?.id || 0);
      const node = document.createElement("div");
      const renderId = getMessageRenderId(message);
      const numericMessageId = getMessageNumericId(message);
      const deliveryState = String(message.deliveryState || "");
      const groupClass = getMessageGroupClass(sourceMessages, index);
      const messageMediaKind = getMessageMediaKind(message);
      const stickerOnly = messageMediaKind === "sticker";
      const emojiOnly = isEmojiOnlyMessage(message);
      const framelessMessage = isFramelessMessage(message);
      const isSelected = Number(state.selectedMessageChatId || 0) === Number(chat.id) &&
        numericMessageId &&
        Number(state.selectedMessageId || 0) === numericMessageId;
      const isMultiSelected = numericMessageId && isMessageMultiSelected(chat.id, numericMessageId);
      const isSearchHit = state.chatSearch.query &&
        Number(state.chatSearch.chatId || 0) === Number(chat.id) &&
        numericMessageId &&
        state.chatSearch.resultIds.includes(numericMessageId);
      node.className = `message ${mine ? "out" : "in"} ${groupClass}${framelessMessage ? " frameless-message" : ""}${stickerOnly ? " sticker-only" : ""}${emojiOnly ? " emoji-only" : ""}${isSelected ? " active" : ""}${isMultiSelected ? " multi-selected" : ""}${isSearchHit ? " search-hit" : ""}${deliveryState === "sending" || deliveryState === "queued" ? " local-sending" : ""}${deliveryState === "failed" ? " local-failed" : ""}`;
      if (state.suppressMessageEnter) node.classList.add("message-no-enter");
      node.dataset.messageId = renderId;
      if (numericMessageId) node.dataset.realMessageId = String(numericMessageId);
      node.title = "Нажмите, чтобы открыть действия";
      node.addEventListener("click", () => {
        if (!numericMessageId) return;
        if (getMultiSelectedMessageIds(chat.id).size > 0) {
          toggleMultiSelectedMessage(chat.id, numericMessageId);
          renderMessages(chat.id);
          return;
        }
        toggleSelectedMessage(chat.id, numericMessageId);
        renderMessages(chat.id);
      });
      node.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        if (!numericMessageId) return;
        openMessageContextMenu(chat.id, numericMessageId, event.clientX, event.clientY);
      });
      node.addEventListener("click", (event) => {
        if (event.target instanceof Element && event.target.closest(".custom-player, .file-attachment-card, .image-attachment, .forward-preview, .reply-preview, .inline-custom-emoji, .shared-pack-trigger, a, button, input, video, audio")) {
          return;
        }
        event.stopImmediatePropagation();
        closeMessageContextMenu();
      }, true);

      const shouldShowGroupAvatar = !mine && chat.type === "group";
      if (shouldShowGroupAvatar) {
        const senderProfile = getUserLikeById(message.senderId);
        const avatar = document.createElement("div");
        avatar.className = "message-author-avatar";
        avatar.setAttribute("role", "button");
        avatar.tabIndex = 0;
        avatar.title = displayName(senderProfile);
        setAvatarElement(avatar, senderProfile?.avatarDataUrl || "", displayName(senderProfile));
        setClickableProfileTrigger(avatar, message.senderId);
        node.classList.add("group-message-with-avatar");
        if (groupClass.includes("message-group-single") || groupClass.includes("message-group-last")) {
          node.classList.add("show-author-avatar");
        }
        node.appendChild(avatar);
      }

      if (!mine && chat.type !== "private") {
        const sender = document.createElement("div");
        sender.className = "sender";
        const senderProfile = getUserLikeById(message.senderId);
        sender.textContent = displayName(senderProfile);
        setClickableProfileTrigger(sender, message.senderId);
        node.appendChild(sender);
      } else if (!mine && chat.type === "private") {
        const sender = document.createElement("div");
        sender.className = "sender";
        sender.textContent = displayName(chat.peer);
        setClickableProfileTrigger(sender, chat.peer?.id || message.senderId);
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
        if (message.forwardedFromUserId) {
          forward.classList.add("profile-open-trigger");
          forward.setAttribute("role", "button");
          forward.tabIndex = 0;
          const openForwardSource = (event) => {
            event.preventDefault();
            event.stopPropagation();
            openUserProfile(message.forwardedFromUserId).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
          };
          forward.addEventListener("click", openForwardSource);
          forward.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            openForwardSource(event);
          });
        }
        node.appendChild(forward);
      }

      if (message.replyToMessageId) {
        const preview = buildReplyPreview(chat.id, message.replyToMessageId);
        const reply = document.createElement("div");
        reply.className = "reply-preview reply-preview-clickable";
        reply.setAttribute("role", "button");
        reply.tabIndex = 0;

        const replyLabel = document.createElement("div");
        replyLabel.className = "reply-preview-label";
        replyLabel.textContent = preview.label;

        const replyText = document.createElement("div");
        replyText.className = "reply-preview-text";
        replyText.textContent = preview.text;

        reply.append(replyLabel, replyText);
        const jumpToReply = (event) => {
          event.preventDefault();
          event.stopPropagation();
          jumpToMessageInChat(chat.id, message.replyToMessageId)
            .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        };
        reply.addEventListener("click", jumpToReply);
        reply.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          jumpToReply(event);
        });
        node.appendChild(reply);
      }

      const content = document.createElement("div");
      content.className = "content";
      if (framelessMessage) content.classList.add("frameless-content");
      const mediaNode = renderMediaPayload(message);
      if (mediaNode) content.appendChild(mediaNode);
      if (String(message.text || "").trim()) {
        content.appendChild(createPrivateRichText(message.text, message.customEmojiEntities || [], {
          mine: mine && !framelessMessage,
          caption: Boolean(message.media?.dataUrl)
        }));
      }

      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = `${formatTime(message.createdAt)}${message.editedAt ? " • изменено" : ""}`;
      if (mine) {
        const status = document.createElement("span");
        const seen = chat.type === "private" && Boolean(message.isSeen);
        const pending = deliveryState === "sending";
        const failed = deliveryState === "failed";
        status.className = `message-status ${failed ? "failed" : (pending ? "pending" : (seen ? "seen" : "sent"))}`;
        status.setAttribute("aria-label", failed ? "failed" : (pending ? "sending" : (seen ? "read" : "sent")));
        status.textContent = seen ? "✓✓" : "✓";
        if (failed || pending) status.textContent = failed ? "!" : "...";
        meta.appendChild(status);
        updateDeliveryStatusElement(status, node, chat, message);
        if (failed && getMessageTempId(message)) {
          const retryBtn = document.createElement("button");
          retryBtn.type = "button";
          retryBtn.className = "message-retry-btn";
          retryBtn.textContent = "повторить";
          retryBtn.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            retryLocalFailedMessage(chat.id, getMessageTempId(message))
              .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
          });
          meta.appendChild(retryBtn);
        }
      }

      node.append(content, meta);

      if (chat.type === "channel" && Number(chat.discussionGroupId || 0) && numericMessageId) {
        const commentBtn = document.createElement("button");
        commentBtn.type = "button";
        commentBtn.className = "message-comment-btn";
        commentBtn.textContent = "Комментарии";
        commentBtn.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          openChannelComments(chat, message).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        });
        node.appendChild(commentBtn);
      }

      if ((message.mediaType === "voice" || message.media?.type === "voice") && String(message.media?.transcript || "").trim()) {
        const transcript = document.createElement("div");
        transcript.className = "voice-transcript-popout";
        transcript.innerHTML = `
          <span>Расшифровка</span>
          <strong>${escapeHtml(String(message.media.transcript || "").trim())}</strong>
        `;
        node.appendChild(transcript);
      }

      if (Array.isArray(message.reactions) && message.reactions.length) {
        const reactions = document.createElement("div");
        reactions.className = "message-reactions";
        message.reactions.forEach((reaction) => {
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = `message-reaction-chip${reaction.isMine ? " active" : ""}`;
          chip.textContent = `${reaction.emoji} ${reaction.count}`;
          chip.addEventListener("click", (event) => {
            event.stopPropagation();
            toggleReaction(chat.id, message.id, reaction.emoji)
              .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
          });
          reactions.appendChild(chip);
        });
        node.appendChild(reactions);
      }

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
        forwardBtn.innerHTML = '<img src="icons/angle-right.svg" width="12" height="12" alt=""><span>Переслать</span>';
        forwardBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          openForwardModal(chat.id, message.id);
        });
        actions.appendChild(forwardBtn);

        const reactionPicker = document.createElement("div");
        reactionPicker.className = "reaction-picker";
        ["👍", "❤️", "🔥", "😂"].forEach((emoji) => {
          const reactionBtn = document.createElement("button");
          reactionBtn.type = "button";
          reactionBtn.className = "message-action-btn";
          reactionBtn.textContent = emoji;
          reactionBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            toggleReaction(chat.id, message.id, emoji)
              .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
          });
          reactionPicker.appendChild(reactionBtn);
        });
        actions.appendChild(reactionPicker);

        if (mine) {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "message-action-btn";
          editBtn.textContent = "Изменить";
          editBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            startEditingMessage(chat.id, message.id);
          });
          actions.appendChild(editBtn);

          const deleteBtn = document.createElement("button");
          deleteBtn.type = "button";
          deleteBtn.className = "message-action-btn";
          deleteBtn.textContent = "Удалить";
          deleteBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            deleteMessageInChat(chat.id, message.id)
              .then(() => {
                if (state.replyTarget && Number(state.replyTarget.messageId || 0) === Number(message.id)) clearReplyTarget(chat.id);
                if (state.editMessageRef && Number(state.editMessageRef.messageId || 0) === Number(message.id)) cancelEditMessage();
                clearSelectedMessage();
                setStatus(el.appStatusBar, "Сообщение удалено.", "success");
              })
              .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
          });
          actions.appendChild(deleteBtn);
        }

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
    };

    const appendTimelineMessageNode = (message, index, sourceMessages = messages) => {
      appendMessageDateSeparator(message, index, sourceMessages);
      appendNewMessagesSeparator(message);
      appendMessageNode(message, index, sourceMessages);
    };

    const shouldSequentialRender = false && consumeSequentialMessageRender(chat.id, messages);
    if (shouldSequentialRender) {
      clearSequentialMessageRender();
      const token = Number(state.sequentialMessageRenderToken || 0);
      el.messages.replaceChildren();
      el.messages.classList.add("messages-sequential-render");
      state.suppressMessageEnter = false;
      const newestToOldest = messages.slice().reverse();
      const firstDelay = Math.min(28, Math.max(10, Math.floor(360 / Math.max(1, newestToOldest.length))));
      newestToOldest.forEach((message, index) => {
        const timerId = window.setTimeout(() => {
          if (Number(state.sequentialMessageRenderToken || 0) !== token || Number(state.activeChatId || 0) !== Number(chat.id)) return;
          const previousFirst = el.messages.firstElementChild;
          appendMessageNode(message);
          const node = el.messages.lastElementChild;
          if (node && previousFirst) el.messages.insertBefore(node, previousFirst);
          if (node) {
            node.classList.add("message-sequential-enter");
            node.style.setProperty("--message-load-index", String(index));
          }
          scrollMessagesToBottom(false);
          window.requestAnimationFrame(() => {
            if (Number(state.sequentialMessageRenderToken || 0) === token && Number(state.activeChatId || 0) === Number(chat.id)) {
              scrollMessagesToBottom(false);
            }
          });
          if (index === newestToOldest.length - 1) {
            state.sequentialMessageRenderTimers = [];
            el.messages.classList.remove("messages-sequential-render");
            finishMessagesRender(chat, messages, uiSignature);
            scrollMessagesToBottom(false);
            window.requestAnimationFrame(() => {
              if (Number(state.activeChatId || 0) === Number(chat.id)) scrollMessagesToBottom(false);
            });
          }
        }, index * firstDelay);
        state.sequentialMessageRenderTimers.push(timerId);
      });
      return;
    }

    clearSequentialMessageRender();

    if (canAppendOnly) {
      messages.slice(previousMessageIds.length).forEach((message, offset) => {
        appendTimelineMessageNode(message, previousMessageIds.length + offset, messages);
      });
      if (!userScrolling && (shouldAutoScroll || wasNearBottom)) scrollMessagesToBottom(false);
      finishMessagesRender(chat, messages, uiSignature);
      return;
    }

    el.messages.replaceChildren();
    el.messages?.classList.toggle("messages-virtualized", virtualWindow.virtual);
    state.messageVirtualWindowState = virtualWindow.virtual
      ? {
        chatId: Number(chat.id),
        start: Number(virtualWindow.start || 0),
        end: Number(virtualWindow.end || 0),
        virtual: true
      }
      : null;
    appendVirtualMessageSpacer(virtualWindow.topHeight, "message-virtual-spacer-top");
    state.suppressMessageEnter = true;
    virtualWindow.items.forEach((message, index) => {
      appendTimelineMessageNode(message, Number(virtualWindow.start || 0) + index, messages);
    });
    appendVirtualMessageSpacer(virtualWindow.bottomHeight, "message-virtual-spacer-bottom");

    if (shouldAnchorBottom) {
      scrollMessagesToBottom(false);
    } else if (!preserveScroll && scrollAnchor) {
      restoreMessagesScrollAnchor(scrollAnchor);
    }
    window.requestAnimationFrame(() => {
      setMessageVirtualAverage(chat.id);
      if (shouldAnchorBottom && Number(state.activeChatId || 0) === Number(chat.id)) scrollMessagesToBottom(false);
      else if (!preserveScroll && Number(state.activeChatId || 0) === Number(chat.id) && scrollAnchor) restoreMessagesScrollAnchor(scrollAnchor);
    });
    finishMessagesRender(chat, messages, uiSignature);
  };

  renderChatList = function renderChatList() {
    ensureMessengerMetaState();
    renderChatFoldersBar();
    const query = String(el.userSearchInput.value || "").trim().toLowerCase();
    el.chatListContent.classList.add("chat-list-soft-update");
    window.setTimeout(() => el.chatListContent?.classList.remove("chat-list-soft-update"), 140);
    el.chatListContent.replaceChildren();

    if (state.activeTab !== "chats") {
      renderMainMenuTabContent(state.activeTab, query);
      placeMusicNotification();
      return;
    }

    const existingPeerIds = new Set(
      state.chats
        .filter((chat) => chat.type === "private" && chat.peer?.id)
        .map((chat) => Number(chat.peer.id))
    );
    const filteredChats = state.chats.filter((chat) => {
      const cachedLast = (state.messagesByChatId.get(Number(chat.id)) || []).at(-1);
      const preview = cachedLast?.text || cachedLast?.plainPreview || chat.lastPreviewText || "";
      const folders = getChatFolders();
      const activeFolder = folders.find((folder) => folder.id === state.activeChatFolderId);
      const inFolder = !activeFolder || (activeFolder.chatIds || []).map((id) => Number(id)).includes(Number(chat.id));
      return inFolder && (!query || getChatTitle(chat).toLowerCase().includes(query) || preview.toLowerCase().includes(query));
    });
    const filteredUsers = activeFolder
      ? []
      : state.users.filter((user) => !existingPeerIds.has(Number(user.id)) && (!query || displayName(user).toLowerCase().includes(query)));

    const addItem = ({ title, subtitle, active = false, online = false, unreadCount = 0, profile = null, onClick }) => {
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
      decorateNameNode(button.querySelector(".name"), profile);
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
      const subtitleBase = typingText || lastMessage?.text || lastMessage?.plainPreview || chat.lastPreviewText || (chat.type === "private" ? "Напишите сообщение" : (chat.type === "channel" ? "Канал" : "Группа"));
      const unreadCount = Number(chat.id) === Number(state.activeChatId) ? 0 : getUnreadCount(chat.id);

      addItem({
        title: getChatTitle(chat),
        subtitle: `${subtitleBase}${typingText ? "" : callSuffix}`,
        active: Number(chat.id) === Number(state.activeChatId),
        profile: chat.peer || null,
        online: chat.type === "private"
          ? state.onlineUserIds.has(Number(chat.peer?.id || 0))
          : Boolean(activeSession?.callId),
        unreadCount,
        onClick: () => openChat(chat.id)
      });
    });

    filteredUsers.forEach((user) => {
      const friendSubtitle = getFriendRequestSubtitle(user);
      addItem({
        title: displayName(user),
        subtitle: user.tag ? `@${user.tag}` : "Откройте защищённый диалог",
        profile: user,
        subtitle: friendSubtitle,
        online: state.onlineUserIds.has(Number(user.id)),
        unreadCount: 0,
        avatarDataUrl: user.avatarDataUrl || "",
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
    placeMusicNotification();
  };

  connectSocket = function connectSocket() {
    if (!state.token) return;
    if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) return;

    const socket = new WebSocket(buildSocketUrl());
    state.socket = socket;

    socket.addEventListener("open", () => {
      socket.send(JSON.stringify({ type: "auth", token: state.token }));
      loadActiveCallSessions().catch(() => {});
      window.setTimeout(() => flushOfflineOutbox().catch(() => {}), 140);
      const activeChatId = Number(state.activeChatId || 0);
      if (activeChatId && state.activeTab === "chats") {
        const shouldStayAtBottom = messagesAreNearBottom(180);
        loadMessagesPage(activeChatId, { limit: INITIAL_MESSAGE_LIMIT, replace: false })
          .then(() => {
            if (Number(state.activeChatId || 0) !== activeChatId || state.activeTab !== "chats") return;
            renderMessages(activeChatId);
            if (shouldStayAtBottom) forceScrollMessagesToLatest(activeChatId, 4);
          })
          .catch(() => {});
      }
      setStatus(el.appStatusBar, "Realtime-канал подключён.", "success");
    });

    socket.addEventListener("message", async (event) => {
      let payload = null;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }

      if (payload.type === "push_notification_close") {
        closePushNotificationsForChat(payload.chatId, payload.messageId, payload.tag).catch(() => {});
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
        updateUserPresenceCache(payload.userId, { lastSeenAt: Number(payload.lastSeenAt || Date.now()) });
        renderChatList();
        updateHeader(findChatById(state.activeChatId));
        return;
      }

      if (payload.type === "profile_updated" && payload.profile) {
        mergeProfileIntoLocalState(payload.profile);
        const openProfileId = Number(el.profileHome?.dataset?.profileUserId || 0);
        if (
          openProfileId &&
          openProfileId === Number(payload.profile.id) &&
          document.body.classList.contains("profile-home-mode") &&
          el.profileHome?.classList.contains("scp-profile-v3")
        ) {
          renderProfileV3Page(el.profileHome, Number(state.me?.id || 0) === openProfileId ? state.me : payload.profile, {
            isOwnProfile: Number(state.me?.id || 0) === openProfileId
          });
        }
        renderChatList();
        updateHeader(findChatById(state.activeChatId));
        renderAdminAdsTools();
        renderAdminBadgesTools();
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

      if (payload.type === "chat_left") {
        const chatId = Number(payload.chatId || 0);
        state.chats = state.chats.filter((chat) => Number(chat.id) !== chatId);
        state.messagesByChatId.delete(chatId);
        state.chatMembersByChatId.delete(chatId);
        if (Number(state.activeChatId || 0) === chatId) {
          state.activeChatId = null;
          backToChats();
        }
        renderChatList();
        return;
      }

      if (payload.type === "message_updated" && payload.message) {
        const resolved = payload.message.kind === "system" || payload.message.kind === "plain"
          ? payload.message
          : await decryptMessage(payload.message).catch((error) => buildUnavailableEncryptedMessage(payload.message, error));
        const chatId = Number(payload.chatId || resolved.chatId);
        upsertResolvedMessage(chatId, resolved);
        if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
        if (state.commentThreadRef && !el.commentModal?.classList.contains("hidden")) renderCommentModal();
        renderChatList();
        return;
      }

      if (payload.type === "message_deleted") {
        const chatId = Number(payload.chatId || 0);
        const messageId = Number(payload.messageId || 0);
        const list = (state.messagesByChatId.get(chatId) || []).filter((message) => Number(message.id) !== messageId);
        state.messagesByChatId.set(chatId, list);
        if (state.replyTarget && Number(state.replyTarget.chatId || 0) === chatId && Number(state.replyTarget.messageId || 0) === messageId) {
          clearReplyTarget(chatId);
        }
        if (state.editMessageRef && Number(state.editMessageRef.chatId || 0) === chatId && Number(state.editMessageRef.messageId || 0) === messageId) {
          cancelEditMessage();
        }
        if (Number(state.selectedMessageChatId || 0) === chatId && Number(state.selectedMessageId || 0) === messageId) {
          clearSelectedMessage();
        }
        if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
        renderChatList();
        return;
      }

      if (payload.type === "message_history_cleared") {
        const chatId = Number(payload.chatId || 0);
        state.messagesByChatId.delete(chatId);
        state.messageHistoryDoneByChatId?.delete(chatId);
        state.messageHistoryLoadingByChatId?.delete(chatId);
        state.messageOldestIdByChatId?.delete(chatId);
        if (Number(state.activeChatId) === chatId && state.activeTab === "chats") renderMessages(chatId);
        renderChatList();
        return;
      }

      if (payload.type === "typing") {
        setTypingUser(payload.chatId, payload.fromUserId, payload.isTyping);
        if (!updateChatListPreviewOnly(payload.chatId)) renderChatList();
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

      if (payload.type === "message_delivered") {
        applyMessageDeliveredEvent(payload);
        return;
      }

      if (payload.type === "message_failed") {
        applyMessageFailedEvent(payload);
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
          : await decryptMessage(payload.message).catch((error) => buildUnavailableEncryptedMessage(payload.message, error));

        const chatId = Number(resolved.chatId);
        if (resolved.clientTempId) {
          clearOutboxInFlight(chatId, resolved.clientTempId);
          deleteIndexedOutboxItem(resolved.clientTempId).catch(() => {});
        }
        const wasNearBottomBeforeMessage = Number(state.activeChatId) === chatId && state.activeTab === "chats"
          ? messagesAreNearBottom(180)
          : true;
        upsertResolvedMessage(chatId, resolved);
        setTypingUser(chatId, resolved.senderId, false);
        const isOwn = Number(resolved.senderId) === Number(state.me?.id || 0);
        const isActive = Number(state.activeChatId) === chatId && state.activeTab === "chats";
        const chat = findChatById(chatId);
        if (chat) {
          const nextUnread = isOwn || isActive ? 0 : getUnreadCount(chatId) + (resolved.kind === "system" ? 0 : 1);
          upsertChat({
            ...chat,
            lastMessageAt: resolved.createdAt,
            lastPreviewText: resolved.text || resolved.plainPreview || "",
            unreadCount: nextUnread
          });
        }

        if (isActive) {
          if (!isOwn && !wasNearBottomBeforeMessage && resolved.kind !== "system") {
            bumpActiveNewMessageCount(chatId, resolved);
          } else {
            setActiveNewMessageCount(chatId, 0);
          }
          renderMessages(chatId);
          if (isOwn || wasNearBottomBeforeMessage) {
            if (!isMessagesUserScrolling()) scrollMessagesToBottom(false);
            markChatRead(chatId).catch(() => {});
          } else {
            updateChatScrollBottomButton(chatId);
          }
        }
        if (state.commentThreadRef && !el.commentModal?.classList.contains("hidden")) {
          renderCommentModal();
        }
        if (!isOwn && !isActive) {
          notifyIncomingMessage(chat, resolved).catch(() => {});
        }
        if (!updateChatListPreviewOnly(chatId)) renderChatList();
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

    socket.addEventListener("close", (event) => {
      if (state.socket === socket) {
        const authFailed = Number(event?.code || 0) === WS_AUTH_CLOSE_CODE || /AUTH|TOKEN|SESSION/i.test(String(event?.reason || ""));
        state.socket = null;
        state.outboxInFlightClientTempIds = new Set();
        clearAllOutboxAckTimers();
        if (authFailed) {
          saveToken("");
          clearSessionPassword();
          resetAppState();
          showAuth();
          setStatus(el.authStatus, "Сессия истекла. Войдите ещё раз.", "error");
          return;
        }
        setStatus(el.appStatusBar, "Соединение закрыто. Пытаюсь переподключиться...", "error");
        window.setTimeout(connectSocket, 1500);
      }
    });
  };

  function getChatSidebarSubtitle(chat) {
    const messages = state.messagesByChatId.get(Number(chat.id)) || [];
    const lastMessage = messages[messages.length - 1];
    const activeSession = chat.type === "group" ? getActiveCallSession(chat.id) : null;
    const typingUserIds = pruneTypingUsers(chat.id);
    const typingText = typingUserIds.length
      ? (chat.type === "private"
        ? `${displayName(chat.peer)} печатает...`
        : `${displayName(getUserLikeById(typingUserIds[0]))}${typingUserIds.length > 1 ? ` и еще ${typingUserIds.length - 1}` : ""} печатает...`)
      : "";
    const draftText = getDraftText(chat.id);
    const callSuffix = activeSession?.callId
      ? ` • ${activeSession.callType === "video" ? "идет видеозвонок" : "идет звонок"}`
      : "";
    const subtitleBase = typingText
      || (draftText ? `Черновик: ${draftText}` : "")
      || lastMessage?.text
      || lastMessage?.plainPreview
      || chat.lastPreviewText
      || (isSavedChat(chat) ? "Избранные сообщения" : "")
      || (chat.type === "private" ? "Напишите сообщение" : (chat.type === "channel" ? "Канал" : "Группа"));
    if (!subtitleBase || String(subtitleBase).includes("Сквозное шифрование активно")) {
      const fallback = isOfficialChat(chat)
        ? "Коды подтверждения и системные уведомления"
        : (chat.type === "private" ? "Личный чат" : (chat.type === "channel" ? "Канал" : "Группа"));
      return truncateChatPreview(`${fallback}${typingText || draftText ? "" : callSuffix}`);
    }
    return truncateChatPreview(`${subtitleBase}${typingText || draftText ? "" : callSuffix}`);
  }

  function updateChatListPreviewOnly(chatId) {
    const chat = findChatById(chatId);
    const item = el.chatListContent?.querySelector?.(`.chatItem[data-chat-id="${Number(chatId)}"]`);
    const subtitle = item?.querySelector?.(".last-message");
    if (!chat || !subtitle) return false;
    subtitle.textContent = getChatSidebarSubtitle(chat);
    return true;
  }

  renderChatList = function renderChatList() {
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
    const availableChats = state.chats.filter((chat) => !isChatDeletedLocal(chat.id) && !isChatBlockedLocal(chat.id));
    const archivedChats = availableChats.filter((chat) => isChatArchivedLocal(chat.id));
    const visibleSourceChats = query
      ? availableChats
      : state.showArchivedChats
        ? archivedChats
        : availableChats.filter((chat) => !isChatArchivedLocal(chat.id));
    const activeFolder = getChatFolders().find((folder) => folder.id === state.activeChatFolderId);
    const filteredChats = sortChatsForSidebar(visibleSourceChats).filter((chat) => {
      const cachedLast = (state.messagesByChatId.get(Number(chat.id)) || []).at(-1);
      const preview = cachedLast?.text || cachedLast?.plainPreview || chat.lastPreviewText || "";
      const draft = getDraftText(chat.id);
      const inFolder = !activeFolder || (activeFolder.chatIds || []).map((id) => Number(id)).includes(Number(chat.id));
      return inFolder && (!query || getChatTitle(chat).toLowerCase().includes(query) || preview.toLowerCase().includes(query) || draft.toLowerCase().includes(query));
    });
    const filteredUsers = (!activeFolder && query)
      ? state.users.filter((user) => !existingPeerIds.has(Number(user.id)) && displayName(user).toLowerCase().includes(query))
      : [];

    const addItem = ({ title, subtitle, active = false, online = false, unreadCount = 0, onClick, chat = null, profile = null, utility = false, avatarDataUrl = "", showPresence = true }) => {
      const archived = Boolean(chat && isChatArchivedLocal(chat.id));
      const official = isOfficialChat(chat);
      const metaText = chat ? formatMainMenuChatTime(chat) : "";
      const item = document.createElement("div");
      item.className = `chatItem ${active ? "active" : ""} ${utility ? "utility" : ""} ${archived ? "archived" : ""} ${official ? "official" : ""}`;
      if (chat) item.dataset.chatId = String(Number(chat.id));
      item.tabIndex = 0;
      item.setAttribute("role", "button");
      item.innerHTML = `
        <div class="avatar">${avatarDataUrl ? "" : shortName(title)}</div>
        <div class="info">
          <div class="name">
            <span>${escapeHtml(title)}</span>
            ${chat ? `<span class="chat-item-badges">
              ${isChatPinnedLocal(chat.id) ? "<span>Закреплен</span>" : ""}
              ${isChatMutedLocal(chat.id) ? "<span>Без звука</span>" : ""}
              ${isChatArchivedLocal(chat.id) ? "<span>Архив</span>" : ""}
            </span>` : ""}
          </div>
          <div class="last-message">${escapeHtml(subtitle)}</div>
          ${chat ? `<div class="chat-item-actions">
            <button type="button" data-chat-action="pin">${isChatPinnedLocal(chat.id) ? "Открепить" : "Закрепить"}</button>
            <button type="button" data-chat-action="mute">${isChatMutedLocal(chat.id) ? "Со звуком" : "Без звука"}</button>
            <button type="button" data-chat-action="archive">${isChatArchivedLocal(chat.id) ? "Вернуть" : "В архив"}</button>
          </div>` : ""}
        </div>
        ${(metaText || unreadCount > 0) ? `<div class="scp-chat-item-meta">
          ${metaText ? `<span class="scp-chat-item-time">${escapeHtml(metaText)}</span>` : ""}
          ${unreadCount > 0 ? `<span class="chat-unread-badge">${unreadCount > 99 ? "99+" : unreadCount}</span>` : ""}
        </div>` : ""}
        ${chat ? `<button class="chat-archive-quick" type="button" data-chat-archive-toggle title="${archived ? "Вернуть из архива" : "Переместить в архив"}">
          ${archived ? "Вернуть" : "Архив"}
        </button>` : ""}
        ${showPresence ? `<div class="chat-presence-dot ${online ? "online" : ""}"></div>` : ""}
      `;
      const avatarNode = item.querySelector(".avatar");
      setAvatarElement(avatarNode, avatarDataUrl, title);
      decorateNameNode(item.querySelector(".name"), official ? { systemBadges: ["verified"] } : (chat?.peer || profile || null));
      const presenceDot = item.querySelector(".chat-presence-dot");
      if (presenceDot) {
        presenceDot.removeAttribute("title");
        presenceDot.setAttribute("aria-label", online ? "в сети" : "не в сети");
        avatarNode?.appendChild(presenceDot);
      }
      item.addEventListener("click", (event) => {
        const archiveButton = event.target instanceof Element
          ? event.target.closest("[data-chat-archive-toggle]")
          : null;
        if (archiveButton && chat) {
          event.preventDefault();
          event.stopPropagation();
          toggleChatArchive(chat.id);
          return;
        }
        const actionButton = event.target instanceof Element
          ? event.target.closest("[data-chat-action]")
          : null;
        if (actionButton && chat) {
          event.preventDefault();
          event.stopPropagation();
          const action = actionButton.dataset.chatAction;
          if (action === "archive") {
            toggleChatArchive(chat.id);
          } else {
            const prefKey = action === "pin" ? "pinned" : "muted";
            toggleChatPreference(chat.id, prefKey);
          }
          return;
        }
        onClick();
      });
      item.addEventListener("contextmenu", (event) => {
        if (!chat || isOfficialChat(chat)) return;
        event.preventDefault();
        event.stopPropagation();
        openChatContextMenu(chat.id, event.clientX, event.clientY);
      });
      item.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onClick();
      });
      el.chatListContent.appendChild(item);
    };

    if (!activeFolder && !query && archivedChats.length && !state.showArchivedChats) {
      addItem({
        title: "Архив",
        subtitle: `${archivedChats.length} чатов в архиве • нажмите, чтобы открыть`,
        online: false,
        unreadCount: archivedChats.reduce((total, chat) => total + getUnreadCount(chat.id), 0),
        utility: true,
        showPresence: false,
        onClick: () => {
          state.showArchivedChats = true;
          renderChatList();
        }
      });
    }

    if (!activeFolder && !query && state.showArchivedChats) {
      addItem({
        title: "Все чаты",
        subtitle: "Вернуться к основному списку чатов",
        utility: true,
        showPresence: false,
        onClick: () => {
          state.showArchivedChats = false;
          renderChatList();
        }
      });
    }

    filteredChats.forEach((chat) => {
      const unreadCount = Number(chat.id) === Number(state.activeChatId) ? 0 : getUnreadCount(chat.id);
      const activeSession = chat.type === "group" ? getActiveCallSession(chat.id) : null;
      const showPresence = chat.type === "private" && !isOfficialChat(chat);

      addItem({
        title: getChatTitle(chat),
        subtitle: getChatSidebarSubtitle(chat),
        active: Number(chat.id) === Number(state.activeChatId),
        online: showPresence
          ? state.onlineUserIds.has(Number(chat.peer?.id || 0))
          : Boolean(activeSession?.callId),
        unreadCount,
        chat,
        avatarDataUrl: getChatAvatarDataUrl(chat),
        showPresence,
        onClick: () => openChat(chat.id)
      });
    });

    filteredUsers.forEach((user) => {
      addItem({
        title: displayName(user),
        subtitle: user.tag ? `@${user.tag}` : "Откройте защищенный диалог",
        profile: user,
        online: state.onlineUserIds.has(Number(user.id)),
        unreadCount: 0,
        avatarDataUrl: user.avatarDataUrl || user.avatar_data_url || "",
        showPresence: true,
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
  };

  if (el.textInput && !el.textInput.dataset.draftBound) {
    el.textInput.dataset.draftBound = "1";
    el.textInput.addEventListener("input", () => {
      clampTextInputToLimit();
      updateRichComposerPreview();
      updateComposerInputMode();
      updateMobileKeyboardComposerOffset();
      persistActiveDraft();
      updateChatListPreviewOnly(state.activeChatId);
    });
    window.addEventListener("beforeunload", persistActiveDraft);
  }

  const liveThemeControls = [
    themeExtEl.density,
    themeExtEl.bubbles,
    themeExtEl.pattern,
    themeExtEl.glass,
    themeExtEl.fontScale,
    themeExtEl.bubbleIn,
    themeExtEl.bubbleOut,
    themeExtEl.vibe,
    themeExtEl.motion,
    themeExtEl.glow,
    themeExtEl.patternScale,
    themeExtEl.wallpaperOpacity,
    themeExtEl.messageWidth,
    themeExtEl.composer,
    themeExtEl.avatars,
    themeExtEl.chrome,
    themeExtEl.noise,
    el.themeAccent,
    el.themeBg,
    el.themePanel,
    el.themePanel2,
    el.themeText,
    el.themeRadius,
    el.themeChatBg,
    el.themeChatBgImage
  ].filter(Boolean);

  for (const control of liveThemeControls) {
    if (control.dataset.themeLiveBound) continue;
    control.dataset.themeLiveBound = "1";
    const applyAndAutosave = () => {
      applyTheme(themeFromControls());
      scheduleThemeAutosave();
    };
    control.addEventListener("input", applyAndAutosave);
    control.addEventListener("change", applyAndAutosave);
  }

  syncThemePresetButtons();
  if (themeExtEl.presets && !themeExtEl.presets.dataset.themePresetBound) {
    themeExtEl.presets.dataset.themePresetBound = "1";
    themeExtEl.presets.addEventListener("click", (event) => {
      const button = event.target instanceof Element
        ? event.target.closest("[data-theme-preset]")
        : null;
      const presetName = button?.dataset?.themePreset;
      const preset = THEME_PRESETS[presetName];
      if (!preset) return;
      applyTheme({ ...state.theme, ...preset });
      syncThemeControls();
      scheduleThemeAutosave(80);
      setStatus(el.appStatusBar, `Тема применена: ${presetName}`, "success");
    });
  }

  if (themeExtEl.scrollNav && !themeExtEl.scrollNav.dataset.settingsScrollBound) {
    themeExtEl.scrollNav.dataset.settingsScrollBound = "1";
    themeExtEl.scrollNav.addEventListener("click", (event) => {
      const button = event.target instanceof Element
        ? event.target.closest("[data-settings-scroll]")
        : null;
      const targetId = button?.dataset?.settingsScroll;
      const target = targetId ? document.getElementById(targetId) : null;
      if (!target) return;
      target.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    });
  }

  applyTheme(state.theme);
  syncThemeControls();

  if (el.pinnedBarMain && !el.pinnedBarMain.dataset.overrideBound) {
    el.pinnedBarMain.dataset.overrideBound = "1";
    el.pinnedBarMain.addEventListener("click", () => {
      const chat = findChatById(state.activeChatId);
      const pinnedMessage = getPinnedMessage(chat);
      if (!chat || !pinnedMessage) return;
      toggleSelectedMessage(chat.id, pinnedMessage.id);
      renderMessages(chat.id);
      scrollToMessage(pinnedMessage.id);
    });
  }

  if (el.pinnedBarClearBtn && !el.pinnedBarClearBtn.dataset.overrideBound) {
    el.pinnedBarClearBtn.dataset.overrideBound = "1";
    el.pinnedBarClearBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      const chat = findChatById(state.activeChatId);
      const pinnedMessage = getPinnedMessage(chat);
      if (!chat || !pinnedMessage) return;
      togglePinnedMessage(chat.id, pinnedMessage.id).catch(() => {});
    });
  }

  if (el.forwardCloseBtn && !el.forwardCloseBtn.dataset.overrideBound) {
    el.forwardCloseBtn.dataset.overrideBound = "1";
    el.forwardCloseBtn.addEventListener("click", closeForwardModal);
  }

  if (el.forwardModal && !el.forwardModal.dataset.overrideBound) {
    el.forwardModal.dataset.overrideBound = "1";
    el.forwardModal.addEventListener("click", (event) => {
      if (event.target === el.forwardModal) closeForwardModal();
    });
  }

  if (el.editBarCloseBtn && !el.editBarCloseBtn.dataset.overrideBound) {
    el.editBarCloseBtn.dataset.overrideBound = "1";
    el.editBarCloseBtn.addEventListener("click", cancelEditMessage);
  }

  if (el.chatSearchBtn && !el.chatSearchBtn.dataset.overrideBound) {
    el.chatSearchBtn.dataset.overrideBound = "1";
    el.chatSearchBtn.addEventListener("click", () => {
      const chatId = Number(state.activeChatId || 0);
      if (!chatId) return;
      state.chatSearch.chatId = chatId;
      state.chatSearch.open = true;
      el.chatSearchBar?.classList.remove("hidden");
      el.chatSearchBar?.style.removeProperty("display");
      renderChatSearchBar();
      el.chatSearchInput?.focus();
    });
  }

  if (el.chatSearchInput && !el.chatSearchInput.dataset.overrideBound) {
    el.chatSearchInput.dataset.overrideBound = "1";
    el.chatSearchInput.addEventListener("input", () => {
      handleChatSearchInput().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
  }

  if (el.chatSearchPrevBtn && !el.chatSearchPrevBtn.dataset.overrideBound) {
    el.chatSearchPrevBtn.dataset.overrideBound = "1";
    el.chatSearchPrevBtn.addEventListener("click", () => goToSearchResult(Number(state.chatSearch.index || 0) - 1));
  }

  if (el.chatSearchNextBtn && !el.chatSearchNextBtn.dataset.overrideBound) {
    el.chatSearchNextBtn.dataset.overrideBound = "1";
    el.chatSearchNextBtn.addEventListener("click", () => goToSearchResult(Number(state.chatSearch.index || 0) + 1));
  }

  if (el.chatSearchCloseBtn && !el.chatSearchCloseBtn.dataset.overrideBound) {
    el.chatSearchCloseBtn.dataset.overrideBound = "1";
    el.chatSearchCloseBtn.addEventListener("click", () => {
      resetChatSearch(state.activeChatId);
      renderMessages(state.activeChatId);
    });
  }

  function clearMediaRecordHoldTimer() {
    if (!state.mediaRecordHoldTimer) return;
    window.clearTimeout(state.mediaRecordHoldTimer);
    state.mediaRecordHoldTimer = null;
  }

  function beginMediaRecordHold(event) {
    if (!el.voiceRecordBtn || el.voiceRecordBtn.disabled) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    // This same control becomes the Send action while there is text. Handle
    // it at pointer-down so the legacy voice-record hold/click handlers never
    // get a chance to start a microphone recording.
    if (String(el.textInput?.value || "").trim()) {
      event.preventDefault();
      event.stopPropagation?.();
      event.stopImmediatePropagation?.();
      state.mediaRecordSuppressClickUntil = Date.now() + 1400;
      submitMessage?.();
      return;
    }
    event.preventDefault();
    event.stopPropagation?.();
    event.stopImmediatePropagation?.();
    state.mediaRecordSuppressClickUntil = Date.now() + 1400;
    state.mediaRecordPointerActive = true;
    state.mediaRecordHoldStarted = false;
    state.mediaRecordStopAfterStart = false;
    clearMediaRecordHoldTimer();
    try {
      el.voiceRecordBtn.setPointerCapture?.(event.pointerId);
    } catch {}
    const mode = getMediaRecordMode();
    state.mediaRecordHoldTimer = window.setTimeout(() => {
      state.mediaRecordHoldTimer = null;
      state.mediaRecordHoldStarted = true;
      toggleMediaRecording(mode)
        .then(() => {
          if (!state.mediaRecordPointerActive && state.mediaRecorder) state.mediaRecorder.stop();
        })
        .catch((error) => {
          state.mediaRecordHoldStarted = false;
          setStatus(el.appStatusBar, describeError(error), "error");
        });
    }, 230);
  }

  function finishMediaRecordHold(event) {
    if (!el.voiceRecordBtn) return;
    if (String(el.textInput?.value || "").trim()) {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      event?.stopImmediatePropagation?.();
      return;
    }
    event?.preventDefault?.();
    event?.stopPropagation?.();
    event?.stopImmediatePropagation?.();
    state.mediaRecordSuppressClickUntil = Date.now() + 1400;
    state.mediaRecordPointerActive = false;
    if (state.mediaRecordHoldTimer) {
      clearMediaRecordHoldTimer();
      if (event?.type === "pointercancel") return;
      toggleMediaRecordMode();
      return;
    }
    if (state.mediaRecordHoldStarted && state.mediaRecordStarting) {
      state.mediaRecordStopAfterStart = true;
      return;
    }
    if (state.mediaRecordHoldStarted && state.mediaRecorder) {
      state.mediaRecordHoldStarted = false;
      state.mediaRecorder.stop();
    }
  }

  if (el.voiceRecordBtn && !el.voiceRecordBtn.dataset.overrideBound) {
    el.voiceRecordBtn.dataset.overrideBound = "1";
    el.voiceRecordBtn.addEventListener("pointerdown", beginMediaRecordHold);
    el.voiceRecordBtn.addEventListener("pointerup", finishMediaRecordHold);
    el.voiceRecordBtn.addEventListener("pointercancel", finishMediaRecordHold);
    el.voiceRecordBtn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      if (String(el.textInput?.value || "").trim()) {
        submitMessage?.();
        return;
      }
      if (Date.now() < Number(state.mediaRecordSuppressClickUntil || 0)) return;
      if (!state.mediaRecorder && !state.mediaRecordStarting && !state.mediaRecordHoldTimer) toggleMediaRecordMode();
    }, true);
    el.voiceRecordBtn.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      if (!state.mediaRecorder && !state.mediaRecordStarting) toggleMediaRecordMode();
    });
    el.voiceRecordBtn.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (el.voiceRecordBtn.disabled) return;
      toggleMediaRecordMode();
    });
    el.voiceRecordBtn.addEventListener("dblclick", (event) => {
      event.preventDefault();
      toggleMediaRecordMode();
    });
  }

  if (el.videoNoteBtn && !el.videoNoteBtn.dataset.overrideBound) {
    el.videoNoteBtn.dataset.overrideBound = "1";
    el.videoNoteBtn.addEventListener("click", () => {
      toggleMediaRecording("video_note").catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
  }

  function ensureAttachmentPanel() {
    let panel = document.getElementById("attachmentPanel");
    if (panel) return panel;
    panel = document.createElement("div");
    panel.id = "attachmentPanel";
    panel.className = "attachment-panel hidden";
    panel.innerHTML = `
      <div class="attachment-panel-title">Вложение</div>
      <div class="attachment-menu-grid">
        <button type="button" data-attach-action="media">
          <img src="icons/photo.svg" width="20" height="20" alt="">
          <span>Фото / видео</span>
        </button>
        <button type="button" data-attach-action="camera-photo">
          <img src="icons/camera.svg" width="20" height="20" alt="">
          <span>Сделать фото</span>
        </button>
        <button type="button" data-attach-action="camera-video">
          <img src="icons/video.svg" width="20" height="20" alt="">
          <span>Записать видео</span>
        </button>
        <button type="button" data-attach-action="file">
          <img src="icons/paperclip.svg" width="20" height="20" alt="">
          <span>Другой файл</span>
        </button>
      </div>
    `;
    el.messageInput?.parentElement?.insertBefore(panel, el.messageInput);
    panel.addEventListener("click", (event) => {
      const actionNode = event.target instanceof Element ? event.target.closest("[data-attach-action]") : null;
      if (!actionNode || el.fileAttachBtn?.disabled) return;
      event.preventDefault();
      event.stopPropagation();
      const action = actionNode.dataset.attachAction || "file";
      const input = el.fileAttachInput;
      if (!input) return;
      input.value = "";
      input.multiple = action === "media" || action === "file";
      input.removeAttribute("capture");
      if (action === "media") {
        input.accept = "image/*,video/*";
      } else if (action === "camera-photo") {
        input.accept = "image/*";
        input.setAttribute("capture", "environment");
        input.multiple = false;
      } else if (action === "camera-video") {
        input.accept = "video/*";
        input.setAttribute("capture", "environment");
        input.multiple = false;
      } else {
        input.accept = "";
      }
      panel.classList.add("hidden");
      input.click();
    });
    document.addEventListener("click", (event) => {
      if (panel.classList.contains("hidden")) return;
      if (event.target instanceof Element && (event.target.closest("#attachmentPanel") || event.target.closest("#fileAttachBtn"))) return;
      panel.classList.add("hidden");
    });
    return panel;
  }

  function toggleAttachmentPanel(event = null) {
    event?.preventDefault?.();
    event?.stopPropagation?.();
    if (el.fileAttachBtn?.disabled) return;
    const panel = ensureAttachmentPanel();
    document.getElementById("stickerPanel")?.classList.add("hidden");
    panel.classList.toggle("hidden");
  }

  if (el.fileAttachBtn && !el.fileAttachBtn.dataset.overrideBound) {
    el.fileAttachBtn.dataset.overrideBound = "1";
    el.fileAttachBtn.addEventListener("click", toggleAttachmentPanel);
  }

  if (el.fileAttachInput && !el.fileAttachInput.dataset.overrideBound) {
    el.fileAttachInput.dataset.overrideBound = "1";
    el.fileAttachInput.addEventListener("change", () => {
      const files = Array.from(el.fileAttachInput.files || []).filter(Boolean);
      el.fileAttachInput.value = "";
      if (!files.length) return;
      files.reduce((chain, file) => (
        chain.then(() => sendFileAttachment(file))
      ), Promise.resolve()).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
  }

  normalizeComposerMediaLayout();
  updateMediaRecordModeButton();
  installMobileKeyboardComposer();
  updateComposerInputMode();
  installChatFileDropAttachment();

  if (el.messages && !el.messages.dataset.historyPaginationBound) {
    el.messages.dataset.historyPaginationBound = "1";
    ["wheel", "touchstart", "touchmove", "pointerdown"].forEach((eventName) => {
      el.messages.addEventListener(eventName, markMessagesUserScrollIntent, { passive: true });
    });
    el.messages.addEventListener("scroll", () => {
      const chatId = Number(state.activeChatId || 0);
      if (!chatId || state.activeTab !== "chats") return;
      if (Number(el.messages.scrollTop || 0) < 260) {
        scheduleOlderMessagesLoad(chatId);
      }
      if (messagesAreNearBottom(120)) {
        setActiveNewMessageCount(chatId, 0);
        markChatRead(chatId).catch(() => {});
      } else {
        updateChatScrollBottomButton(chatId);
      }
      scheduleVirtualMessagesRender();
    }, { passive: true });
  }

  if (el.profileSaveBtn && !el.profileSaveBtn.dataset.extendedProfileBound) {
    el.profileSaveBtn.dataset.extendedProfileBound = "1";
    el.profileSaveBtn.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      try {
        const field = state.profileEditField || "";
        await saveProfileChanges(readProfilePatchFromEditor(field));
        state.profileEditField = "";
        setProfileEditorScope("");
        closeModal(el.profileModal);
        setStatus(el.appStatusBar, field ? `${editableProfileFields[field]?.label || "Поле"} сохранено.` : "Профиль сохранён.", "success");
      } catch (error) {
        setStatus(el.appStatusBar, describeError(error), "error");
      }
    }, true);
  }

  if (el.profilePersonalChannelSelect && !el.profilePersonalChannelSelect.dataset.channelPickerBound) {
    el.profilePersonalChannelSelect.dataset.channelPickerBound = "1";
    el.profilePersonalChannelSelect.addEventListener("change", () => {
      if (el.profilePersonalChannel) el.profilePersonalChannel.value = el.profilePersonalChannelSelect.value || "";
      renderProfileEditorPreview();
    });
  }

  if (el.profileModal && !el.profileModal.dataset.profilePreviewBound) {
    el.profileModal.dataset.profilePreviewBound = "1";
    const syncProfilePreviewFromForm = (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)) return;
      if (target.closest("#profileEditorPreview")) return;
      renderProfileEditorPreview();
    };
    el.profileModal.addEventListener("input", syncProfilePreviewFromForm);
    el.profileModal.addEventListener("change", syncProfilePreviewFromForm);
  }

  el.profileHomeApplyThemeBtn?.classList.add("hidden");

  if (el.profileCloseBtn && !el.profileCloseBtn.dataset.singleFieldResetBound) {
    el.profileCloseBtn.dataset.singleFieldResetBound = "1";
    el.profileCloseBtn.addEventListener("click", () => {
      state.profileEditField = "";
      setProfileEditorScope("");
    }, true);
  }

  [el.profileHomeName].forEach((node) => {
    if (!node || node.dataset.serverProfileEditBound) return;
    node.dataset.serverProfileEditBound = "1";
    node.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      openProfileModal({ focusField: "nickname" }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    }, true);
  });

  if (el.userProfileModal && !el.userProfileModal.dataset.overrideBound) {
    el.userProfileModal.dataset.overrideBound = "1";
    el.userProfileModal.addEventListener("click", (event) => {
      const closeButton = event.target instanceof Element
        ? event.target.closest("[data-user-profile-close]")
        : null;
      if (closeButton || event.target === el.userProfileModal) closeModal(el.userProfileModal);
    });
  }

  if (el.avatarFileInput && !el.avatarFileInput.dataset.overrideBound) {
    el.avatarFileInput.dataset.overrideBound = "1";
    el.avatarFileInput.addEventListener("change", () => {
      const file = el.avatarFileInput.files?.[0] || null;
      el.avatarFileInput.value = "";
      handleAvatarFile(file, state.avatarUploadTarget)
        .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
  }

  if (el.profileWallpaperFileInput && !el.profileWallpaperFileInput.dataset.overrideBound) {
    el.profileWallpaperFileInput.dataset.overrideBound = "1";
    el.profileWallpaperFileInput.addEventListener("change", () => {
      const file = el.profileWallpaperFileInput.files?.[0] || null;
      el.profileWallpaperFileInput.value = "";
      handleProfileWallpaperFile(file)
        .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
  }

  if (el.avatarCropModal && !el.avatarCropModal.dataset.overrideBound) {
    el.avatarCropModal.dataset.overrideBound = "1";
    el.avatarCropModal.addEventListener("click", (event) => {
      const action = event.target instanceof Element
        ? event.target.closest("[data-avatar-crop]")?.dataset?.avatarCrop
        : "";
      if (!action && event.target !== el.avatarCropModal) return;
      if (action === "cancel" || event.target === el.avatarCropModal) {
        state.avatarCropSource = null;
        closeModal(el.avatarCropModal);
        return;
      }
      if (action === "save") {
        const dataUrl = el.avatarCropCanvas.toDataURL("image/png");
        const target = state.avatarCropSource?.target || state.avatarUploadTarget;
        closeModal(el.avatarCropModal);
        state.avatarCropSource = null;
        saveAvatarDataUrl(target, dataUrl)
          .then(() => setStatus(el.appStatusBar, "Аватарка обновлена.", "success"))
          .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }
    });
  }

  document.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest(".message-context-menu")) return;
    closeMessageContextMenu();
    closeChatContextMenu();
  });

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
      const chatId = Number(state.activeChatId || 0);
      if (state.activeTab !== "chats" || !chatId) return;
      event.preventDefault();
      state.chatSearch.chatId = chatId;
      state.chatSearch.open = true;
      el.chatSearchBar?.classList.remove("hidden");
      el.chatSearchBar?.style.removeProperty("display");
      renderChatSearchBar();
      el.chatSearchInput?.focus();
      el.chatSearchInput?.select();
      return;
    }
    if (event.key === "Escape") {
      closeMessageContextMenu();
      closeChatContextMenu();
      if (!el.chatSearchBar?.classList.contains("hidden")) {
        event.preventDefault();
        resetChatSearch(state.activeChatId);
        renderMessages(state.activeChatId);
        return;
      }
      if (cancelActiveChatTransientActions(state.activeChatId)) {
        event.preventDefault();
      }
    }
  });

  const shouldApplyLiveTranslations = getActiveLanguage() !== "ru" || Object.keys(getCustomTranslations()).length > 0;
  if (shouldApplyLiveTranslations) applyTranslations(document);
  if (shouldApplyLiveTranslations && !document.body.dataset.translationObserverBound) {
    document.body.dataset.translationObserverBound = "1";
    const translationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) applyTranslations(node);
        });
      });
    });
    translationObserver.observe(document.body, { childList: true, subtree: true });
  }

  const baseHandleCallSignalForMediaUpgrade = handleCallSignal;

  function getCallVideoTrack(stream) {
    return stream?.getVideoTracks?.().find((track) => track.readyState !== "ended") || null;
  }

  function hasCallVideoTrack(stream) {
    return Boolean(getCallVideoTrack(stream));
  }

  function callHasVideoUpgrade() {
    return Boolean(
      state.call.screenStream ||
      hasCallVideoTrack(state.call.localStream) ||
      getCallPeers().some((peer) => hasCallVideoTrack(peer.remoteStream))
    );
  }

  function findCallVideoSender(pc) {
    return pc?.getSenders?.().find((sender) => sender.track?.kind === "video" || sender.__scpgramVideoSender) || null;
  }

  async function renegotiateCallPeer(peer) {
    if (!peer?.pc || !state.call.active || !state.call.chatId || !state.call.callId) return;
    if (peer.makingOffer || peer.pc.signalingState !== "stable") return;
    peer.makingOffer = true;
    try {
      const offer = await peer.pc.createOffer();
      await peer.pc.setLocalDescription(offer);
      await sendCallSignal("offer", {
        toUserId: Number(peer.userId),
        chatId: state.call.chatId,
        callId: state.call.callId,
        callType: state.call.callType,
        payload: peer.pc.localDescription
      });
      await sendMediaStateToPeer(peer.userId).catch(() => {});
    } finally {
      peer.makingOffer = false;
    }
  }

  async function setOutgoingCallVideoTrack(track, stream) {
    const peers = getCallPeers().filter((peer) => peer.pc);
    for (const peer of peers) {
      const sender = findCallVideoSender(peer.pc);
      if (track) {
        if (sender) {
          await sender.replaceTrack(track);
          sender.__scpgramVideoSender = true;
        } else {
          const addedSender = peer.pc.addTrack(track, stream || new MediaStream([track]));
          addedSender.__scpgramVideoSender = true;
        }
      } else if (sender) {
        try {
          peer.pc.removeTrack(sender);
        } catch {
          await sender.replaceTrack(null).catch(() => {});
        }
        sender.__scpgramVideoSender = true;
      }
    }
    await Promise.all(peers.map((peer) => renegotiateCallPeer(peer).catch(() => {})));
    await broadcastOwnMediaState().catch(() => {});
  }

  function refreshCallVideoUi() {
    el.localVideo.srcObject = state.call.screenStream || (hasCallVideoTrack(state.call.localStream) ? state.call.localStream : null);
    setCallUi(state.call.active ? "active" : "outgoing", buildCallStatusText(), state.call.callType);
    renderCallRemoteMedia();
  }

  syncCallControlButtons = function syncCallControlButtons() {
    const cameraTrack = getCallVideoTrack(state.call.localStream);
    el.callMicBtn?.classList.toggle("off", !state.call.micEnabled);
    el.callCamBtn?.classList.toggle("off", !cameraTrack || !state.call.cameraEnabled);
    el.callScreenBtn?.classList.toggle("active", Boolean(state.call.screenStream));
  };

  setCallUi = function setCallUi(mode, statusText = "", callType = state.call.callType) {
    const modal = el.callModal.querySelector(".call-modal");
    const audioShell = !state.call.isGroup && callType !== "video" && !callHasVideoUpgrade();
    el.callModal.classList.remove("hidden");
    modal?.classList.toggle("audio", audioShell);
    el.callTitle.textContent = state.call.isGroup
      ? (callType === "video" ? "Групповой видеозвонок" : "Групповой звонок")
      : (callType === "video" ? "Видеозвонок" : "Звонок");
    el.callStatus.textContent = statusText || buildCallStatusText();
    el.callAccept.classList.toggle("hidden", mode !== "incoming");
    el.callDecline.classList.toggle("hidden", mode !== "incoming");
    el.callHangup.classList.toggle("hidden", mode === "incoming");
    el.callCloseBtn.classList.toggle("hidden", mode === "incoming");
    el.callMicBtn.classList.toggle("hidden", mode === "incoming");
    el.callCamBtn.classList.toggle("hidden", mode === "incoming");
    el.callScreenBtn.classList.toggle("hidden", mode === "incoming");
    el.callFullscreenBtn.classList.toggle("hidden", mode === "incoming");
    syncCallControlButtons();
    renderCallRemoteMedia();
  };

  addLocalTracksToPeerConnection = function addLocalTracksToPeerConnection(pc) {
    const localStream = state.call.localStream;
    if (!localStream) return;
    const audioTrack = localStream.getAudioTracks?.()[0] || null;
    if (audioTrack) pc.addTrack(audioTrack, localStream);

    const sourceStream = state.call.screenStream || localStream;
    const videoTrack = getCallVideoTrack(sourceStream);
    if (videoTrack) {
      const sender = pc.addTrack(videoTrack, sourceStream);
      sender.__scpgramVideoSender = true;
    }
  };

  getOwnCallMediaState = function getOwnCallMediaState() {
    const audioTrack = state.call.localStream?.getAudioTracks?.()[0] || null;
    const videoTrack = getCallVideoTrack(state.call.localStream);
    return {
      micEnabled: Boolean(audioTrack ? audioTrack.enabled : state.call.micEnabled),
      cameraEnabled: Boolean(state.call.screenStream || (videoTrack && state.call.cameraEnabled && videoTrack.enabled)),
      screenSharing: Boolean(state.call.screenStream)
    };
  };

  toggleCamera = async function toggleCamera() {
    if (!state.call.active) return;
    let cameraTrack = getCallVideoTrack(state.call.localStream);

    if (!cameraTrack || !state.call.cameraEnabled) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        const nextTrack = getCallVideoTrack(stream);
        if (!nextTrack) throw new Error("NO_CAMERA_TRACK");
        if (!state.call.localStream) state.call.localStream = new MediaStream();
        state.call.localStream.getVideoTracks?.().forEach((track) => {
          state.call.localStream.removeTrack(track);
          track.stop();
        });
        state.call.localStream.addTrack(nextTrack);
        state.call.cameraEnabled = true;
        nextTrack.addEventListener("ended", () => {
          if (getCallVideoTrack(state.call.localStream) === nextTrack) {
            state.call.cameraEnabled = false;
            if (!state.call.screenStream) setOutgoingCallVideoTrack(null, null).catch(() => {});
            refreshCallVideoUi();
          }
        }, { once: true });
        if (!state.call.screenStream) await setOutgoingCallVideoTrack(nextTrack, state.call.localStream);
        refreshCallVideoUi();
      } catch {
        setStatus(el.appStatusBar, "Не удалось включить камеру.", "error");
      }
      return;
    }

    state.call.cameraEnabled = false;
    cameraTrack.enabled = false;
    state.call.localStream?.removeTrack?.(cameraTrack);
    cameraTrack.stop();
    if (!state.call.screenStream) await setOutgoingCallVideoTrack(null, null);
    refreshCallVideoUi();
  };

  toggleScreenShare = async function toggleScreenShare() {
    if (!state.call.active) return;

    if (state.call.screenStream) {
      try {
        state.call.screenStream.getTracks().forEach((track) => track.stop());
      } catch {
        // noop
      }
      state.call.screenStream = null;
      const fallbackTrack = state.call.cameraEnabled ? getCallVideoTrack(state.call.localStream) : null;
      await setOutgoingCallVideoTrack(fallbackTrack, fallbackTrack ? state.call.localStream : null);
      refreshCallVideoUi();
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setStatus(el.appStatusBar, "Браузер не поддерживает демонстрацию экрана.", "error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const screenTrack = getCallVideoTrack(stream);
      if (!screenTrack) throw new Error("NO_SCREEN_TRACK");
      state.call.screenStream = stream;
      await setOutgoingCallVideoTrack(screenTrack, stream);
      screenTrack.addEventListener("ended", () => {
        if (state.call.screenStream === stream) toggleScreenShare().catch(() => {});
      }, { once: true });
      refreshCallVideoUi();
    } catch {
      setStatus(el.appStatusBar, "Не удалось включить демонстрацию экрана.", "error");
    }
  };

  handleCallSignal = async function handleCallSignal(signal) {
    if (signal?.event === "media_state") {
      if (!state.call.active) return;
      if (String(signal.callId || "") !== String(state.call.callId || "")) return;
      if (Number(signal.chatId || 0) !== Number(state.call.chatId || 0)) return;
      try {
        const mediaState = await decryptEnvelopePayload(signal.payload);
        applyPeerMediaState(signal.fromUserId, mediaState || {});
        refreshCallVideoUi();
        renderCallsPlaceholder();
      } catch {
        // ignore malformed media state payloads
      }
      return;
    }

    if (signal?.event === "offer" && state.call.active) {
      const isSameCall = String(signal.callId || "") === String(state.call.callId || "") &&
        Number(signal.chatId || 0) === Number(state.call.chatId || 0);
      if (isSameCall) {
        try {
          const offer = await decryptEnvelopePayload(signal.payload);
          await answerOfferFromPeer({ ...signal, payload: offer, receivedAt: Date.now() });
          refreshCallVideoUi();
          return;
        } catch {
          setStatus(el.appStatusBar, "Не удалось обновить медиа звонка.", "error");
          return;
        }
      }
    }

    return baseHandleCallSignalForMediaUpgrade(signal);
  };

  if (!document.body.dataset.callMediaUpgradeControlsBound) {
    document.body.dataset.callMediaUpgradeControlsBound = "1";
    el.callCamBtn?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleCamera().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    }, true);
    el.callScreenBtn?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleScreenShare().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    }, true);
  }

  function setPersistentCookie(name, value, maxAgeDays = 30) {
    const maxAge = Math.max(0, Math.floor(Number(maxAgeDays || 0) * 24 * 60 * 60));
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(String(value || ""))}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
  }

  function getPersistentCookie(name) {
    const prefix = `${encodeURIComponent(name)}=`;
    return document.cookie
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(prefix))
      ?.slice(prefix.length)
      ? decodeURIComponent(document.cookie
        .split(";")
        .map((item) => item.trim())
        .find((item) => item.startsWith(prefix))
        .slice(prefix.length))
      : "";
  }

  function deletePersistentCookie(name) {
    setPersistentCookie(name, "", 0);
  }

  let appBackNavigationLock = 0;

  function getAppBackStack() {
    if (!Array.isArray(state.appBackStack)) state.appBackStack = [];
    return state.appBackStack;
  }

  function normalizeAppBackView(view) {
    const key = String(view || "").toLowerCase();
    if (key === "profile" || key === "settings" || key === "calls" || key === "news") return key;
    return "chats";
  }

  function getCurrentAppBackView() {
    if (document.body.classList.contains("profile-home-mode")) return "profile";
    if (document.body.classList.contains("settings-home-mode") || state.activeTab === "settings") return "settings";
    if (document.body.classList.contains("calls-home-mode") || state.activeTab === "calls") return "calls";
    if (document.body.classList.contains("news-home-mode") || state.activeTab === "news") return "news";
    return "chats";
  }

  function rememberAppBackView(nextView) {
    if (appBackNavigationLock > 0) return;
    const next = normalizeAppBackView(nextView);
    const current = getCurrentAppBackView();
    const stack = getAppBackStack();
    if (next === "chats") {
      stack.length = 0;
      return;
    }
    if (current === next) return;
    if (stack.at(-1) !== current) stack.push(current);
    while (stack.length > 24) stack.shift();
  }

  function takePreviousAppBackView() {
    const stack = getAppBackStack();
    const current = getCurrentAppBackView();
    while (stack.length) {
      const view = normalizeAppBackView(stack.pop());
      if (view !== current) return view;
    }
    return "chats";
  }

  function withAppBackNavigationLock(action) {
    appBackNavigationLock += 1;
    try {
      return action();
    } finally {
      appBackNavigationLock = Math.max(0, appBackNavigationLock - 1);
    }
  }

  function isBackModalVisible(node) {
    return Boolean(node && !node.classList.contains("hidden"));
  }

  function hideSettingsHomeForBack() {
    dismissSettingsSurface();
  }

  function navigateToAppBackView(view) {
    const next = normalizeAppBackView(view);
    withAppBackNavigationLock(() => {
      if (next !== "settings") hideSettingsHomeForBack();
      if (next === "profile") {
        openProfileHome();
        return;
      }
      if (next === "settings") {
        showSettingsHome("");
        return;
      }
      if (next === "calls") {
        setActiveTab("calls");
        renderChatList();
        loadCallsHistory().catch(() => {});
        return;
      }
      if (next === "news") {
        setActiveTab("news");
        renderChatList();
        loadNews().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        return;
      }
      backToChats();
      renderChatList();
    });
  }

  function closeTopModalForBack() {
    if (isBackModalVisible(el.profileModal)) {
      closeModal(el.profileModal);
      return true;
    }
    if (isBackModalVisible(el.userProfileModal)) {
      closeModal(el.userProfileModal);
      return true;
    }
    if (isBackModalVisible(el.forwardModal)) {
      if (typeof closeForwardModal === "function") closeForwardModal();
      else closeModal(el.forwardModal);
      return true;
    }
    if (isBackModalVisible(el.createChatModal)) {
      closeModal(el.createChatModal);
      return true;
    }
    if (isBackModalVisible(el.chatManageModal)) {
      closeModal(el.chatManageModal);
      return true;
    }
    if (isBackModalVisible(el.updateModal)) {
      closeModal(el.updateModal);
      return true;
    }
    if (isBackModalVisible(el.callModal)) {
      if (state.call?.pendingOffer && !state.call.active) {
        declineIncomingCall().catch(() => {});
      } else {
        cleanupCall({ sendHangup: Boolean(state.call?.active) }).catch(() => {});
      }
      return true;
    }
    if (isBackModalVisible(el.settingsModal) && getCurrentAppBackView() !== "settings") {
      dismissSettingsSurface();
      return true;
    }
    return false;
  }

  function handleAppBackNavigation() {
    if (closeTopModalForBack()) return true;
    if (document.body.classList.contains("settings-home-mode")
      && el.settingsHome?.classList?.contains("scp-settings-section-open")) {
      setSettingsHomePanelOpen(false);
      return true;
    }
    if (document.body.classList.contains("profile-home-mode")
      && el.profileHome?.classList?.contains("scp-profile-peer")) {
      closeCentralProfilePage();
      return true;
    }
    if (document.body.classList.contains("mobile-chat-open")) {
      withAppBackNavigationLock(() => {
        backToChats();
        renderChatList();
      });
      return true;
    }
    const current = getCurrentAppBackView();
    if (current === "chats") return false;
    navigateToAppBackView(takePreviousAppBackView());
    return true;
  }

  const baseSetActiveTabForBackNavigation = setActiveTab;
  setActiveTab = function setActiveTabWithBackNavigation(tab) {
    rememberAppBackView(tab);
    return baseSetActiveTabForBackNavigation.apply(this, arguments);
  };

  const baseOpenProfileHomeForBackNavigation = openProfileHome;
  openProfileHome = function openProfileHomeWithBackNavigation() {
    rememberAppBackView("profile");
    return baseOpenProfileHomeForBackNavigation.apply(this, arguments);
  };

  function bindAppBackNavigationSources() {
    if (document.body.dataset.appBackNavigationBound) return;
    document.body.dataset.appBackNavigationBound = "1";
    [el.profileBtn, el.profileBtnMobile].forEach((button) => {
      button?.addEventListener("click", () => rememberAppBackView("profile"), true);
    });
  }

  bindAppBackNavigationSources();
  window.__SCPGRAM_HANDLE_ANDROID_BACK__ = handleAppBackNavigation;

  const baseSaveTokenForPersistentSession = saveToken;
  saveToken = function saveToken(token) {
    baseSaveTokenForPersistentSession(token);
    if (token) setPersistentCookie(TOKEN_COOKIE_NAME, token, 30);
    else deletePersistentCookie(TOKEN_COOKIE_NAME);
  };

  const baseSaveSessionPasswordForPersistentSession = saveSessionPassword;
  const baseGetSessionPasswordForPersistentSession = getSessionPassword;
  const baseClearSessionPasswordForPersistentSession = clearSessionPassword;

  saveSessionPassword = function saveSessionPassword(password) {
    baseSaveSessionPasswordForPersistentSession(password);
    if (password) {
      localStorage.setItem(PERSISTENT_SESSION_PASSWORD_KEY, String(password));
      setPersistentCookie(SESSION_PASSWORD_COOKIE_NAME, String(password), 30);
    } else {
      localStorage.removeItem(PERSISTENT_SESSION_PASSWORD_KEY);
      deletePersistentCookie(SESSION_PASSWORD_COOKIE_NAME);
    }
  };

  getSessionPassword = function getSessionPassword() {
    return String(
      baseGetSessionPasswordForPersistentSession() ||
      localStorage.getItem(PERSISTENT_SESSION_PASSWORD_KEY) ||
      getPersistentCookie(SESSION_PASSWORD_COOKIE_NAME) ||
      ""
    );
  };

  clearSessionPassword = function clearSessionPassword() {
    baseClearSessionPasswordForPersistentSession();
    localStorage.removeItem(PERSISTENT_SESSION_PASSWORD_KEY);
    deletePersistentCookie(SESSION_PASSWORD_COOKIE_NAME);
  };

  const cookieToken = getPersistentCookie(TOKEN_COOKIE_NAME);
  if (!state.token && cookieToken) {
    state.token = cookieToken;
    localStorage.setItem(STORAGE_KEYS.token, cookieToken);
  }

  function setupSessionPasswordBridge() {
    if (document.body.dataset.sessionBridgeBound) return;
    document.body.dataset.sessionBridgeBound = "1";
    if (!("BroadcastChannel" in window)) return;
    const channel = new BroadcastChannel("scpgram_v2_session_bridge");
    channel.addEventListener("message", (event) => {
      const data = event.data || {};
      if (data.type !== "request_session_password") return;
      const password = getSessionPassword();
      if (!password || !state.token || String(data.token || "") !== String(state.token)) return;
      channel.postMessage({
        type: "session_password_response",
        requestId: data.requestId,
        token: state.token,
        password
      });
    });
    window.addEventListener("beforeunload", () => channel.close());
  }

  function requestSessionPasswordFromOpenTab() {
    if (!("BroadcastChannel" in window) || !state.token) return Promise.resolve("");
    return new Promise((resolve) => {
      const channel = new BroadcastChannel("scpgram_v2_session_bridge");
      const requestId = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
      const timer = window.setTimeout(() => {
        channel.close();
        resolve("");
      }, 900);
      channel.addEventListener("message", (event) => {
        const data = event.data || {};
        if (data.type !== "session_password_response") return;
        if (data.requestId !== requestId || String(data.token || "") !== String(state.token)) return;
        window.clearTimeout(timer);
        channel.close();
        resolve(String(data.password || ""));
      });
      channel.postMessage({
        type: "request_session_password",
        requestId,
        token: state.token
      });
    });
  }

  function getSessionRestoreFailKey() {
    const tokenPart = String(state.token || "").slice(-32) || "guest";
    return `${SESSION_RESTORE_FAIL_PREFIX}:${tokenPart}`;
  }

  function withSessionRestoreTimeout(promise, timeoutMs = 30000) {
    let timer = 0;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = window.setTimeout(() => reject(new Error("SESSION_RESTORE_TIMEOUT")), timeoutMs);
      })
    ]).finally(() => window.clearTimeout(timer));
  }

  async function restoreStoredSession() {
    if (!state.token || state.me) return;
    if (state.sessionRestoreInFlight) return;
    const failKey = getSessionRestoreFailKey();
    const recentFailureAt = Number(sessionStorage.getItem(failKey) || 0);
    if (recentFailureAt && Date.now() - recentFailureAt < 12000) {
      showAuth();
      setStatus(el.authStatus, "Войдите ещё раз: предыдущая защищённая сессия не восстановилась.", "error");
      return;
    }
    state.sessionRestoreInFlight = true;
    let sessionPassword = getSessionPassword();
    if (!sessionPassword) {
      setStatus(el.authStatus, "Ищу открытую вкладку ScpGram для восстановления входа...");
      sessionPassword = await requestSessionPasswordFromOpenTab();
      if (sessionPassword) saveSessionPassword(sessionPassword);
    }
    if (!sessionPassword) {
      showAuth();
      setStatus(el.authStatus, "Откройте уже авторизованную вкладку или войдите ещё раз.");
      return;
    }
    setStatus(el.appStatusBar, "Восстанавливаю защищённую сессию...");
    showApp();
    try {
      await withSessionRestoreTimeout(bootstrapApp(), 30000);
      sessionStorage.removeItem(failKey);
      setStatus(el.authStatus, "");
      setStatus(el.appStatusBar, "Сессия восстановлена.", "success");
    } catch {
      resetAppState();
      clearSessionPassword();
      showAuth();
      setStatus(el.authStatus, "Сессию не удалось восстановить. Войдите ещё раз.", "error");
    }
  }

  restoreStoredSession = async function restoreStoredSessionGuarded() {
    if (!state.token || state.me || state.sessionRestoreInFlight) return;
    const failKey = getSessionRestoreFailKey();
    const recentFailureAt = Number(sessionStorage.getItem(failKey) || 0);
    if (recentFailureAt && Date.now() - recentFailureAt < 12000) {
      showAuth();
      setStatus(el.authStatus, "Войдите ещё раз: защищённая сессия не восстановилась.", "error");
      return;
    }

    state.sessionRestoreInFlight = true;
    try {
      let sessionPassword = getSessionPassword();
      if (!sessionPassword) {
        setStatus(el.authStatus, "Ищу открытую вкладку ScpGram для восстановления входа...");
        sessionPassword = await requestSessionPasswordFromOpenTab();
        if (sessionPassword) saveSessionPassword(sessionPassword);
      }
      if (!sessionPassword) {
        showAuth();
        setStatus(el.authStatus, "Откройте уже авторизованную вкладку или войдите ещё раз.");
        return;
      }
      setStatus(el.appStatusBar, "Восстанавливаю защищённую сессию...");
      showApp();
      await withSessionRestoreTimeout(bootstrapApp(), 30000);
      sessionStorage.removeItem(failKey);
      setStatus(el.authStatus, "");
      setStatus(el.appStatusBar, "Сессия восстановлена.", "success");
    } catch (error) {
      sessionStorage.setItem(failKey, String(Date.now()));
      resetAppState();
      clearSessionPassword();
      showAuth();
      setStatus(el.authStatus, describeError(error), "error");
    } finally {
      state.sessionRestoreInFlight = false;
    }
  };

  const DEVICE_CACHE_PREFIX = "scpgram_v2_device_cache_v1";
  const profileHomeRoot = document.getElementById("profileHome");
  if (profileHomeRoot) el.profileHome = profileHomeRoot;

  function decodeTokenUserId(token = state.token) {
    try {
      const [, payloadPart] = String(token || "").split(".");
      if (!payloadPart) return 0;
      const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
      const payload = JSON.parse(atob(padded));
      return Number(payload.id || payload.userId || payload.sub || 0);
    } catch {
      return 0;
    }
  }

  function getDeviceCacheOrigin() {
    try {
      return new URL(getServerBaseUrl() || getPublicServerOrigin() || location.origin, location.origin).origin;
    } catch {
      return location.origin;
    }
  }

  function getDeviceCacheKey() {
    const userId = Number(state.me?.id || decodeTokenUserId());
    if (!userId) return "";
    return `${DEVICE_CACHE_PREFIX}:${getDeviceCacheOrigin()}:${userId}`;
  }

  function openScpIndexedDb() {
    if (!("indexedDB" in window)) return Promise.resolve(null);
    if (scpIndexedDbPromise) return scpIndexedDbPromise;
    scpIndexedDbPromise = new Promise((resolve) => {
      const request = indexedDB.open(INDEXED_DB_NAME, INDEXED_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(INDEXED_DB_OUTBOX)) {
          const outbox = db.createObjectStore(INDEXED_DB_OUTBOX, { keyPath: "id" });
          outbox.createIndex("createdAt", "createdAt");
        }
        if (!db.objectStoreNames.contains(INDEXED_DB_SNAPSHOTS)) {
          db.createObjectStore(INDEXED_DB_SNAPSHOTS, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(INDEXED_DB_MUSIC_FILES)) {
          const musicFiles = db.createObjectStore(INDEXED_DB_MUSIC_FILES, { keyPath: "id" });
          musicFiles.createIndex("createdAt", "createdAt");
          musicFiles.createIndex("scopeKey", "scopeKey");
        }
        if (!db.objectStoreNames.contains(INDEXED_DB_STICKER_PACKS)) {
          db.createObjectStore(INDEXED_DB_STICKER_PACKS, { keyPath: "key" });
        }
        const mediaCache = db.objectStoreNames.contains(INDEXED_DB_MEDIA_CACHE)
          ? request.transaction.objectStore(INDEXED_DB_MEDIA_CACHE)
          : db.createObjectStore(INDEXED_DB_MEDIA_CACHE, { keyPath: "key" });
        if (!mediaCache.indexNames.contains("scopeCategory")) mediaCache.createIndex("scopeCategory", "scopeCategory");
        if (!mediaCache.indexNames.contains("category")) mediaCache.createIndex("category", "category");
        if (!mediaCache.indexNames.contains("updatedAt")) mediaCache.createIndex("updatedAt", "updatedAt");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    });
    return scpIndexedDbPromise;
  }

  async function indexedStoreOperation(storeName, mode, handler) {
    const db = await openScpIndexedDb();
    if (!db) return null;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      let result = null;
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error || new Error("INDEXED_DB_FAILED"));
      tx.onabort = () => reject(tx.error || new Error("INDEXED_DB_ABORTED"));
      result = handler(store);
    });
  }

  function indexedRequest(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("INDEXED_DB_REQUEST_FAILED"));
    });
  }

  function normalizeMediaCacheCategory(category = "") {
    const value = String(category || "").trim().toLowerCase();
    if (["sticker", "stickers"].includes(value)) return "stickers";
    if (["emoji", "emojis", "custom_emoji"].includes(value)) return "emojis";
    if (["avatar", "avatars"].includes(value)) return "avatars";
    if (["photo", "photos", "image", "images"].includes(value)) return "photos";
    if (["video", "videos", "video_note"].includes(value)) return "videos";
    if (["music", "audio", "voice", "voices"].includes(value)) return "music";
    if (["file", "files", "other", "others"].includes(value)) return "files";
    return "";
  }

  function getMediaCacheScopeKey() {
    return getDeviceCacheKey() || `${getDeviceCacheOrigin()}:anonymous`;
  }

  function hashMediaCacheValue(value = "") {
    const source = String(value || "");
    let hash = 2166136261;
    for (let index = 0; index < source.length; index += 1) {
      hash ^= source.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  function normalizeCacheableDataUrl(media = {}, options = {}) {
    const raw = String(options.dataUrl || media.dataUrl || "").trim();
    if (!raw || /^(blob:|https?:)/i.test(raw)) return "";
    if (/^data:/i.test(raw)) return raw;
    const mimeType = String(options.mimeType || media.mimeType || "").trim();
    if (mimeType && /^[a-z0-9+/=\s]+$/i.test(raw)) {
      return `data:${mimeType};base64,${raw.replace(/\s+/g, "")}`;
    }
    return "";
  }

  function inferMediaCacheCategory(media = {}, options = {}) {
    const explicit = normalizeMediaCacheCategory(options.category || media.cacheCategory || "");
    if (explicit) return explicit;
    const type = String(options.type || media.type || media.mediaType || "").trim().toLowerCase();
    const mime = String(options.mimeType || media.mimeType || media.dataUrl || "").trim().toLowerCase();
    if (type === "sticker") return "stickers";
    if (type === "emoji" || type === "custom_emoji") return "emojis";
    if (type === "avatar") return "avatars";
    if (type === "image" || mime.startsWith("image/") || mime.startsWith("data:image/")) return "photos";
    if (type === "video" || type === "video_note" || mime.startsWith("video/") || mime.startsWith("data:video/")) return "videos";
    if (type === "audio" || type === "voice" || type === "music" || mime.startsWith("audio/") || mime.startsWith("data:audio/")) return "music";
    return "files";
  }

  function getMediaCacheWriteKeys() {
    if (!(state.mediaCacheWriteKeys instanceof Set)) state.mediaCacheWriteKeys = new Set();
    return state.mediaCacheWriteKeys;
  }

  function cacheMediaPayload(media = {}, options = {}) {
    if (!media || typeof media !== "object") return null;
    const dataUrl = normalizeCacheableDataUrl(media, options);
    if (!dataUrl) return null;
    const category = inferMediaCacheCategory(media, options);
    const scopeKey = getMediaCacheScopeKey();
    if (!scopeKey || !category) return null;
    const key = `${scopeKey}:${category}:${hashMediaCacheValue(`${dataUrl.length}:${dataUrl.slice(0, 2048)}:${dataUrl.slice(-2048)}`)}`;
    const writeKeys = getMediaCacheWriteKeys();
    if (writeKeys.has(key)) return null;
    writeKeys.add(key);
    const record = {
      key,
      scopeKey,
      scopeCategory: `${scopeKey}:${category}`,
      category,
      type: String(options.type || media.type || media.mediaType || "").trim(),
      sourceKey: String(options.sourceKey || options.id || media.id || "").trim().slice(0, 160),
      chatId: Number(options.chatId || media.chatId || media.accessChatId || 0),
      name: String(options.name || media.name || "").trim().slice(0, 240),
      mimeType: String(options.mimeType || media.mimeType || "").trim().slice(0, 120),
      size: Number(options.size || media.size || dataUrl.length || 0),
      dataUrl,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    indexedStoreOperation(INDEXED_DB_MEDIA_CACHE, "readwrite", (store) => store.put(record))
      .catch(() => writeKeys.delete(key));
    return record;
  }

  function cacheStickerPackMedia(packs = []) {
    (packs || []).forEach((pack) => {
      (pack?.stickers || []).forEach((sticker) => {
        if (!sticker?.dataUrl) return;
        cacheMediaPayload(sticker, {
          category: "stickers",
          type: "sticker",
          id: `${pack.id || pack.name || "pack"}:${sticker.id || sticker.label || ""}`,
          name: sticker.label || sticker.name || pack.name || "sticker",
          mimeType: sticker.mimeType || ""
        });
      });
    });
  }

  function cacheCustomEmojiMedia(items = []) {
    (items || []).forEach((item) => {
      if (!item?.dataUrl) return;
      cacheMediaPayload(item, {
        category: "emojis",
        type: "emoji",
        id: item.id || item.label || "",
        name: item.label || "emoji",
        mimeType: item.mimeType || ""
      });
    });
  }

  function resetMediaCacheWriteKeys(category = "") {
    const normalized = normalizeMediaCacheCategory(category);
    if (!(state.mediaCacheWriteKeys instanceof Set)) return;
    const scopeKey = getMediaCacheScopeKey();
    state.mediaCacheWriteKeys.forEach((key) => {
      if (!String(key).startsWith(`${scopeKey}:`)) return;
      if (!normalized || String(key).startsWith(`${scopeKey}:${normalized}:`)) state.mediaCacheWriteKeys.delete(key);
    });
  }

  async function clearMediaCacheRecords(category = "") {
    const normalized = normalizeMediaCacheCategory(category);
    const scopeKey = getMediaCacheScopeKey();
    if (!scopeKey) return;
    await indexedStoreOperation(INDEXED_DB_MEDIA_CACHE, "readwrite", (store) => {
      const range = normalized && typeof IDBKeyRange !== "undefined"
        ? IDBKeyRange.only(`${scopeKey}:${normalized}`)
        : null;
      const request = normalized && store.indexNames.contains("scopeCategory")
        ? store.index("scopeCategory").openCursor(range)
        : store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const value = cursor.value || {};
        if (String(value.scopeKey || "") === scopeKey && (!normalized || String(value.category || "") === normalized)) {
          cursor.delete();
        }
        cursor.continue();
      };
      return request;
    }).catch(() => {});
    resetMediaCacheWriteKeys(normalized);
  }

  async function clearUploadedMusicFileCache() {
    const scopeKey = typeof getMusicFileScopeKey === "function" ? getMusicFileScopeKey() : getMediaCacheScopeKey();
    await indexedStoreOperation(INDEXED_DB_MUSIC_FILES, "readwrite", (store) => {
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        if (String(cursor.value?.scopeKey || "") === String(scopeKey)) cursor.delete();
        cursor.continue();
      };
      return request;
    }).catch(() => {});
    try {
      const mp = typeof getMusicPlatformState === "function" ? getMusicPlatformState() : null;
      mp?.localObjectUrls?.forEach?.((url) => URL.revokeObjectURL(url));
      mp?.localObjectUrls?.clear?.();
      if (mp) {
        mp.uploadedTracks = [];
        mp.favoriteTracks = [];
        mp.tracks = [];
        mp.queue = [];
        if (mp.currentTrack?.source === "local") mp.currentTrack = null;
      }
    } catch {}
  }

  async function clearMediaCacheCategory(category = "") {
    const normalized = normalizeMediaCacheCategory(category);
    if (!normalized) return;
    await clearMediaCacheRecords(normalized);
    if (normalized === "stickers") {
      state.stickerPackCache = [];
      state.stickerPackCacheScopeKey = getStickerPackScopeKey();
      await saveIndexedStickerPacks([]).catch(() => {});
      try {
        localStorage.removeItem(STICKER_PACKS_STORAGE_KEY);
      } catch {}
      notifyStickerPacksUpdated();
    }
    if (normalized === "emojis") {
      try {
        localStorage.removeItem(CUSTOM_EMOJI_STORAGE_KEY);
      } catch {}
      saveCustomEmoji([]);
      updateRichComposerPreview();
    }
    if (normalized === "music") await clearUploadedMusicFileCache();
    const labels = {
      stickers: "стикеров",
      emojis: "эмодзи",
      avatars: "аватарок",
      photos: "фото",
      videos: "видео",
      music: "музыки",
      files: "других файлов"
    };
    setStatus(el.appStatusBar, `Кэш ${labels[normalized] || "медиа"} очищен.`, "success");
  }

  function getOutboxScope() {
    return {
      userId: Number(state.me?.id || decodeTokenUserId()),
      serverOrigin: getDeviceCacheOrigin()
    };
  }

  function normalizeOutboxItem(item = {}) {
    const scope = getOutboxScope();
    return {
      id: String(item.id || item.clientTempId || ""),
      userId: Number(item.userId || scope.userId || 0),
      serverOrigin: String(item.serverOrigin || scope.serverOrigin || ""),
      chatId: Number(item.chatId || 0),
      createdAt: Number(item.createdAt || Date.now()),
      attempts: Number(item.attempts || 0),
      lastSentAt: Number(item.lastSentAt || 0),
      previewText: String(item.previewText || ""),
      socketPayload: item.socketPayload || null,
      optimisticMessage: item.optimisticMessage || null
    };
  }

  async function putIndexedOutboxItem(item) {
    const normalized = normalizeOutboxItem(item);
    if (!normalized.id || !normalized.chatId || !normalized.userId || !normalized.socketPayload) return null;
    await indexedStoreOperation(INDEXED_DB_OUTBOX, "readwrite", (store) => store.put(normalized));
    return normalized;
  }

  async function deleteIndexedOutboxItem(id) {
    const normalizedId = String(id || "");
    if (!normalizedId) return;
    await indexedStoreOperation(INDEXED_DB_OUTBOX, "readwrite", (store) => store.delete(normalizedId));
  }

  async function listIndexedOutboxItems() {
    const scope = getOutboxScope();
    if (!scope.userId) return [];
    const items = await indexedStoreOperation(INDEXED_DB_OUTBOX, "readonly", (store) => indexedRequest(store.getAll()));
    return (Array.isArray(items) ? items : [])
      .map(normalizeOutboxItem)
      .filter((item) => Number(item.userId) === Number(scope.userId) && String(item.serverOrigin) === String(scope.serverOrigin))
      .sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0));
  }

  async function writeIndexedSnapshot(snapshot) {
    const key = getDeviceCacheKey();
    if (!key || !snapshot) return;
    await indexedStoreOperation(INDEXED_DB_SNAPSHOTS, "readwrite", (store) => store.put({
      key,
      snapshot,
      savedAt: Date.now()
    }));
  }

  async function readIndexedDeviceCacheSnapshot() {
    const key = getDeviceCacheKey();
    if (!key) return null;
    const entry = await indexedStoreOperation(INDEXED_DB_SNAPSHOTS, "readonly", (store) => indexedRequest(store.get(key)));
    const snapshot = entry?.snapshot || null;
    if (!snapshot || snapshot.version !== 1) return null;
    if (Number(snapshot.userId || 0) !== Number(state.me?.id || decodeTokenUserId())) return null;
    return snapshot;
  }

  function stripCachedMessage(message = {}) {
    const copy = {
      ...message,
      text: String(message.text || message.plainPreview || "").slice(0, 4000)
    };
    delete copy.ciphertext;
    delete copy.iv;
    delete copy.wrappedKey;
    delete copy.senderWrappedKey;
    delete copy.recipientWrappedKey;
    delete copy.wrappedKeysByUserId;
    delete copy.clientTempId;
    delete copy.localTempId;
    delete copy.localOnly;
    delete copy.deliveryState;
    if (copy.media && typeof copy.media === "object") {
      const media = {};
      ["type", "name", "mimeType", "size", "duration", "width", "height", "transcript"].forEach((key) => {
        if (copy.media[key] !== undefined) media[key] = copy.media[key];
      });
      copy.media = media;
    }
    return copy;
  }

  function stripCachedEntityMedia(entity = {}) {
    const copy = { ...entity };
    ["musicUrl", "musicCoverDataUrl", "wallpaperUrl"].forEach((key) => {
      if (String(copy[key] || "").startsWith("data:")) copy[key] = "";
    });
    if (copy.peer && typeof copy.peer === "object") copy.peer = stripCachedEntityMedia(copy.peer);
    return copy;
  }

  function readDeviceCacheSnapshot() {
    const key = getDeviceCacheKey();
    if (!key) return null;
    try {
      const snapshot = JSON.parse(localStorage.getItem(key) || "null");
      if (!snapshot || snapshot.version !== 1) return null;
      if (Number(snapshot.userId || 0) !== Number(state.me?.id || decodeTokenUserId())) return null;
      return snapshot;
    } catch {
      return null;
    }
  }

  function applyUnreadCountsFromCache(snapshot) {
    ensureMessengerMetaState();
    state.unreadCountsByChatId = new Map();
    Object.entries(snapshot?.unreadCounts || {}).forEach(([chatId, count]) => {
      setUnreadCount(Number(chatId), Number(count || 0));
    });
  }

  function applyDeviceCacheSnapshot(snapshot) {
    if (!snapshot) return false;
    const tokenUserId = Number(state.me?.id || decodeTokenUserId());
    if (tokenUserId && Number(snapshot.userId || 0) !== tokenUserId) return false;
    if (snapshot.me) state.me = { ...(state.me || {}), ...snapshot.me };
    state.users = Array.isArray(snapshot.users) ? snapshot.users : [];
    state.chats = Array.isArray(snapshot.chats) ? snapshot.chats : [];
    state.messagesByChatId = new Map();
    Object.entries(snapshot.messagesByChatId || {}).forEach(([chatId, messages]) => {
      state.messagesByChatId.set(Number(chatId), Array.isArray(messages) ? messages : []);
    });
    applyUnreadCountsFromCache(snapshot);
    renderChatList();
    if (state.activeChatId) renderMessages(state.activeChatId);
    if (state.activeTab === "profile" && state.me) renderProfileHome();
    return true;
  }

  function mergeCachedMessagesAfterBootstrap(snapshot) {
    if (!snapshot?.messagesByChatId) return;
    Object.entries(snapshot.messagesByChatId).forEach(([chatId, messages]) => {
      const normalizedChatId = Number(chatId);
      if (!normalizedChatId || !findChatById(normalizedChatId)) return;
      const current = state.messagesByChatId.get(normalizedChatId) || [];
      if (!current.length && Array.isArray(messages) && messages.length) {
        state.messagesByChatId.set(normalizedChatId, messages);
      }
    });
  }

  function writeDeviceCacheSnapshot() {
    const key = getDeviceCacheKey();
    if (!key || !state.me) return;
    ensureMessengerMetaState();
    const messagesByChatId = {};
    for (const [chatId, messages] of state.messagesByChatId.entries()) {
      if (!findChatById(Number(chatId))) continue;
      messagesByChatId[String(Number(chatId))] = (messages || [])
        .filter((message) => getMessageNumericId(message))
        .slice(-INITIAL_MESSAGE_LIMIT)
        .map(stripCachedMessage);
    }
    const unreadCounts = {};
    for (const chat of state.chats || []) {
      const count = getUnreadCount(chat.id);
      if (count > 0) unreadCounts[String(Number(chat.id))] = count;
    }
    const snapshot = {
      version: 1,
      savedAt: Date.now(),
      serverOrigin: getDeviceCacheOrigin(),
      userId: Number(state.me.id),
      me: stripCachedEntityMedia(state.me),
      users: (state.users || []).map(stripCachedEntityMedia),
      chats: (state.chats || []).map(stripCachedEntityMedia),
      unreadCounts,
      messagesByChatId
    };
    try {
      localStorage.setItem(key, JSON.stringify(snapshot));
    } catch {
      // Storage can be full on mobile WebView; the app should keep running.
    }
    writeIndexedSnapshot(snapshot).catch(() => {});
  }

  function scheduleDeviceCacheWrite() {
    window.clearTimeout(state.deviceCacheWriteTimer || 0);
    state.deviceCacheWriteTimer = window.setTimeout(writeDeviceCacheSnapshot, 300);
  }

  async function openNotificationChat(chatId, markRead = false, options = {}) {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId) return;
    if (!findChatById(normalizedChatId) && !options.skipBootstrap && !state.notificationChatBootstrapInFlight) {
      state.notificationChatBootstrapInFlight = true;
      try {
        await bootstrapApp().catch(() => {});
      } finally {
        state.notificationChatBootstrapInFlight = false;
      }
    }
    if (!findChatById(normalizedChatId)) return;
    await openChat(normalizedChatId);
    if (markRead) {
      await markChatRead(normalizedChatId).catch(() => {});
      renderChatList();
      renderMessages(normalizedChatId);
    }
  }

  async function openLinkedChatFromUrl() {
    const params = typeof getDeepLinkParams === "function"
      ? getDeepLinkParams()
      : new URLSearchParams(location.search || "");
    const chatId = Number(params.get("chatId") || 0);
    if (!chatId) return;
    const markRead = params.get("markRead") === "1";
    const replyText = String(params.get("pushReplyText") || "").trim();
    await openNotificationChat(chatId, markRead, { skipBootstrap: true });
    if (replyText) await replyFromPushNotification(chatId, replyText).catch(() => {});
    params.delete("chatId");
    params.delete("markRead");
    params.delete("pushReplyText");
    const nextSearch = params.toString();
    history.replaceState(null, "", `${location.pathname}${nextSearch ? `?${nextSearch}` : ""}${location.hash || ""}`);
  }

  async function closePushNotificationsForChat(chatId, messageId = 0, tag = "") {
    const normalizedChatId = Number(chatId || 0);
    if (!normalizedChatId) return;
    const normalizedTag = String(tag || `scpgram-chat-${normalizedChatId}`);
    const payload = {
      type: "scpgram_close_notifications",
      chatId: normalizedChatId,
      messageId: Number(messageId || 0),
      tag: normalizedTag
    };
    try {
      window.ScpGramAndroid?.closeChatNotifications?.(String(normalizedChatId));
      navigator.serviceWorker?.controller?.postMessage?.(payload);
      const registration = await navigator.serviceWorker?.ready?.catch?.(() => null);
      const notifications = await registration?.getNotifications?.({ tag: normalizedTag })?.catch?.(() => []);
      (notifications || []).forEach((notification) => notification.close());
    } catch {}
  }

  async function replyFromPushNotification(chatId, replyText = "") {
    const text = String(replyText || "").trim();
    const normalizedChatId = Number(chatId || 0);
    if (!text || !normalizedChatId) return;
    await openNotificationChat(normalizedChatId, true).catch(() => {});
    const chat = findChatById(normalizedChatId);
    if (!chat) return;
    try {
      await sendMessageToChat(chat, text, { plainPreview: text });
      clearSentTextDraft(normalizedChatId, text, true);
    } catch (error) {
      if (el.textInput) {
        el.textInput.value = text;
        el.textInput.dispatchEvent(new Event("input", { bubbles: true }));
        el.textInput.focus();
      }
      throw error;
    }
  }

  function handleNotificationClientMessage(data = {}) {
    if (!data || !["scpgram_notification_open", "scpgram_mark_read", "scpgram_notification_reply", "push_notification_close"].includes(String(data.type || ""))) return;
    if (data.type === "push_notification_close") {
      closePushNotificationsForChat(data.chatId, data.messageId, data.tag).catch(() => {});
      return;
    }
    if (data.type === "scpgram_notification_reply") {
      replyFromPushNotification(data.chatId, data.replyText)
        .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      return;
    }
    openNotificationChat(data.chatId, Boolean(data.markRead) || data.type === "scpgram_mark_read")
      .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
  }

  window.addEventListener("message", (event) => handleNotificationClientMessage(event.data || {}));
  navigator.serviceWorker?.addEventListener?.("message", (event) => handleNotificationClientMessage(event.data || {}));

  const baseDeviceBootstrapApp = bootstrapApp;
  bootstrapApp = async function bootstrapAppWithDeviceCache() {
    let cachedSnapshot = readDeviceCacheSnapshot();
    if (!cachedSnapshot) {
      cachedSnapshot = await readIndexedDeviceCacheSnapshot().catch(() => null);
    }
    if (cachedSnapshot && applyDeviceCacheSnapshot(cachedSnapshot)) showApp();
    const result = await baseDeviceBootstrapApp();
    normalizeSavedChatsInState();
    await ensureSavedChatAvailable().catch(() => {});
    initMainMenuChrome();
    mergeCachedMessagesAfterBootstrap(cachedSnapshot);
    await restoreOfflineOutboxMessages().catch(() => {});
    await openLinkedChatFromUrl().catch(() => {});
    renderChatList();
    scheduleDeviceCacheWrite();
    return result;
  };

  const baseDeviceLoadMessages = loadMessages;
  loadMessages = async function loadMessagesWithDeviceCache(chatId, options = {}) {
    const result = await baseDeviceLoadMessages(chatId, options);
    if (!options?.signal?.aborted) scheduleDeviceCacheWrite();
    return result;
  };

  const baseDeviceOpenChat = openChat;
  openChat = async function openChatWithCachedPreview(chatId) {
    const normalizedChatId = Number(chatId || 0);
    dismissSettingsSurface();
    const cachedMessages = state.messagesByChatId.get(normalizedChatId) || [];
    if (cachedMessages.length && findChatById(normalizedChatId)) {
      state.activeChatId = normalizedChatId;
      setActiveTab("chats");
      clearBodyModes();
      updateHeader(findChatById(normalizedChatId));
      requestSequentialMessageRender(normalizedChatId);
      renderMessages(normalizedChatId);
      forceScrollMessagesToLatest(normalizedChatId, 5);
    }
    const result = await baseDeviceOpenChat(chatId);
    if (Number(state.activeChatId || 0) === normalizedChatId && state.activeTab === "chats") {
      forceScrollMessagesToLatest(normalizedChatId);
    }
    scheduleDeviceCacheWrite();
    return result;
  };

  const baseDeviceUpsertChat = upsertChat;
  upsertChat = function upsertChatWithDeviceCache(chat) {
    const result = baseDeviceUpsertChat(normalizeSavedChatLocal(chat));
    normalizeSavedChatsInState();
    scheduleDeviceCacheWrite();
    return result;
  };

  const baseDeviceRenderChatList = renderChatList;
  renderChatList = function renderChatListWithDeviceCache() {
    const result = baseDeviceRenderChatList();
    scheduleDeviceCacheWrite();
    return result;
  };

  const baseDeviceMarkChatRead = markChatRead;
  markChatRead = async function markChatReadWithDeviceCache(chatId) {
    const result = await baseDeviceMarkChatRead(chatId);
    closePushNotificationsForChat(chatId).catch(() => {});
    scheduleDeviceCacheWrite();
    return result;
  };

  const baseDeviceApplyChatReadEvent = applyChatReadEvent;
  applyChatReadEvent = function applyChatReadEventWithDeviceCache(chatId, userId, lastReadMessageId) {
    const result = baseDeviceApplyChatReadEvent(chatId, userId, lastReadMessageId);
    scheduleDeviceCacheWrite();
    return result;
  };

  const baseSimpleBrowserNotification = showSimpleBrowserNotification;
  showSimpleBrowserNotification = async function showSimpleBrowserNotificationWithActions(title = "ScpGram", options = {}) {
    if (Array.isArray(options.actions) && options.actions.length && "Notification" in window && Notification.permission === "granted") {
      const registration = await navigator.serviceWorker?.ready?.catch?.(() => null);
      if (registration?.showNotification) {
        await registration.showNotification(title, {
          body: "Уведомление ScpGram",
          tag: "scpgram-local",
          data: { url: "/" },
          ...options
        });
        return true;
      }
    }
    return baseSimpleBrowserNotification(title, options);
  };

  notifyIncomingMessage = async function notifyIncomingMessageWithPreview(chat, message) {
    const prefs = getNotificationPrefs();
    if (!prefs.enabled || !chat || !message || message.kind === "system") return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (chat.type === "private" && !prefs.private) return;
    if (chat.type === "group" && !prefs.groups) return;
    if (chat.type === "channel" && !prefs.channels) return;
    const title = getChatTitle(chat);
    const sender = chat.type === "private" ? "" : `${displayName(getUserLikeById(message.senderId))}: `;
    const preview = String(message.plainPreview || getMessageTextPreview(message) || "").trim();
    const body = `${sender}${preview || "Новое сообщение"}`;
    const openUrl = new URL(location.pathname || "/", location.origin);
    openUrl.searchParams.set("chatId", String(Number(chat.id)));
    const markReadUrl = new URL(openUrl.href);
    markReadUrl.searchParams.set("markRead", "1");
    await showSimpleBrowserNotification(title, {
      body,
      tag: `scpgram-chat-${Number(chat.id)}`,
      renotify: false,
      data: {
        chatId: Number(chat.id),
        messageId: Number(message.id || 0),
        url: openUrl.href,
        markReadUrl: markReadUrl.href
      },
      actions: [
        { action: "open", title: "Открыть" },
        { action: "mark-read", title: "Прочитано" }
      ]
    });
  };

  function visibleProfileIslandChild(node) {
    return Boolean(node && !node.classList.contains("hidden"));
  }

  function startMediaPlayerFromGesture(wrapper, mediaNode, timeNode = null) {
    if (!wrapper || !mediaNode) return false;
    mediaNode._scpPlayerWrapper = wrapper;
    if (!mediaNode.paused) return true;
    wrapper.classList.remove("player-error");
    wrapper.classList.add("player-loading");
    if (!activateSecureMediaSource(mediaNode)) {
      wrapper.classList.remove("player-loading");
      wrapper.classList.add("player-error");
      if (timeNode) timeNode.textContent = "Нет доступа";
      return false;
    }
    const activeMusic = state.musicNotification?.mediaNode || null;
    if (activeMusic && activeMusic !== mediaNode && !activeMusic.paused) activeMusic.pause();
    document.querySelectorAll("audio, video").forEach((node) => {
      if (node !== mediaNode && !node.paused) node.pause();
    });
    if (mediaNode.readyState === 0) mediaNode.load();
    const playPromise = mediaNode.play();
    if (playPromise?.catch) {
      playPromise.catch(() => {
        wrapper.classList.remove("player-loading");
        wrapper.classList.add("player-error");
        if (timeNode) timeNode.textContent = "Не воспроизводится";
      });
    }
    return true;
  }

  function wrapProfileIsland(card, nodes = [], className = "") {
    const children = nodes.filter(Boolean);
    const visibleChildren = children.filter(visibleProfileIslandChild);
    if (!card || !visibleChildren.length) return;
    if (visibleChildren[0].parentElement?.classList.contains("scp-profile-island")) return;
    const island = document.createElement("section");
    island.className = `scp-profile-island ${className}`.trim();
    visibleChildren[0].before(island);
    children.forEach((node) => {
      if (node && visibleProfileIslandChild(node)) island.appendChild(node);
    });
  }

  function groupUnifiedProfileIslands(root) {
    const card = root?.querySelector?.(".scp-profile-card");
    if (!card || card.dataset.profileIslandsReady === "1") return;
    card.dataset.profileIslandsReady = "1";
    wrapProfileIsland(card, [
      card.querySelector(".scp-profile-music-row"),
      card.querySelector(".scp-profile-channel-row")
    ], "scp-profile-island-media");
    wrapProfileIsland(card, [
      card.querySelector(".scp-profile-bio-row"),
      card.querySelector(".scp-profile-birth-row"),
      card.querySelector(".scp-profile-badges-row")
    ], "scp-profile-island-about");
    wrapProfileIsland(card, [
      card.querySelector(".scp-profile-share-row")
    ], "scp-profile-island-share");
  }

  function stableProfileMusicId(value = "") {
    const text = String(value || "");
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  function normalizeProfilePlaylistTrack(row = {}, profile = {}) {
    const rawMusicUrl = String(row.musicUrl || row.music_url || row.audioUrl || row.audio_url || "").trim();
    if (!rawMusicUrl) return null;
    const title = row.title || row.musicTitle || row.music_title || getProfileMusicTitle(profile);
    const artist = row.artist || row.musicArtist || row.music_artist || getProfileMusicArtist(profile);
    return normalizeMusicPlatformTrack({
      id: row.id || row.musicSourceId || row.music_source_id || `profile:${profile.id || "user"}:${stableProfileMusicId(rawMusicUrl)}`,
      source: "profile",
      title,
      artist,
      durationMs: row.durationMs || row.duration_ms || 0,
      audioUrl: getProfileMusicPlaybackUrl(rawMusicUrl),
      artworkUrl: row.artworkUrl || row.artwork_url || row.musicCoverDataUrl || row.music_cover_data_url || profile.musicCoverDataUrl || "",
      sourceUrl: ""
    });
  }

  function rotateMusicQueueToTrack(queue = [], wantedId = "", wantedUrl = "") {
    const items = dedupeMusicTracks(queue).filter((track) => track?.audioUrl);
    if (!items.length) return [];
    const normalizedId = String(wantedId || "");
    const normalizedUrl = normalizePlayerUrl(wantedUrl || "");
    const index = items.findIndex((track) => {
      if (normalizedId && String(track.id || "") === normalizedId) return true;
      return normalizedUrl && normalizePlayerUrl(track.rawMusicUrl || track.audioUrl || "") === normalizedUrl;
    });
    if (index <= 0) return items;
    return [...items.slice(index), ...items.slice(0, index)];
  }

  async function getProfileMusicQueue(profile = {}) {
    const rawMusicUrl = getProfileMusicUrl(profile);
    if (!rawMusicUrl) return [];
    if (Number(profile.id || 0) === Number(state.me?.id || 0)) {
      const uploaded = await listUploadedMusicTracks().catch(() => []);
      const ownQueue = rotateMusicQueueToTrack(uploaded, profile.musicSourceId, rawMusicUrl);
      if (ownQueue.length) return ownQueue;
    }
    const playlist = Array.isArray(profile.musicPlaylist) ? profile.musicPlaylist : [];
    const remoteQueue = rotateMusicQueueToTrack(
      playlist.map((row) => normalizeProfilePlaylistTrack(row, profile)).filter(Boolean),
      profile.musicSourceId,
      rawMusicUrl
    );
    if (remoteQueue.length) return remoteQueue;
    const selected = normalizeProfilePlaylistTrack({
      id: profile.musicSourceId || "",
      musicUrl: rawMusicUrl,
      title: getProfileMusicTitle(profile),
      artist: getProfileMusicArtist(profile),
      artworkUrl: profile.musicCoverDataUrl || ""
    }, profile);
    return selected ? [selected] : [];
  }

  async function playProfileMusicPlaylist(profile = {}, options = {}) {
    const queue = await getProfileMusicQueue(profile);
    if (!queue.length) return;
    const mp = getMusicPlatformState();
    mp.queue = queue;
    mp.tracks = queue;
    mp.currentTrack = queue[0];
    await playMusicPlatformTrack(queue[0], { autoplay: options.autoplay !== false });
  }

  function enhanceUnifiedProfileMusic(root, profile) {
    const row = root?.querySelector?.(".scp-profile-music-row:not(.hidden)");
    if (!row || !getProfileMusicUrl(profile) || row.dataset.musicPlayerBound === "1") return;
    row.dataset.musicPlayerBound = "1";
    row.classList.add("scp-profile-music-interactive");
    const musicIdentity = `profile:${normalizePlayerUrl(getProfileMusicUrl(profile))}`;
    const activate = (event, options = {}) => {
      if (event?.target instanceof Element && event.target.closest("button, input, audio, a")) return;
      event?.preventDefault?.();
      event?.stopPropagation?.();
      if (!options.passive) {
        playProfileMusicPlaylist(profile, { autoplay: true }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        return;
      }
      row.classList.add("is-player-active");
      row.innerHTML = `<div class="scp-profile-inline-player"></div>`;
      const host = row.querySelector(".scp-profile-inline-player");
      renderProfileMusicInto(host, profile, {
        title: getProfileMusicTitle(profile),
        artist: getProfileMusicArtist(profile),
        hideWhenEmpty: true
      });
      const titleNode = row.querySelector(".player-title");
      if (titleNode) titleNode.textContent = getProfileMusicTitle(profile);
      const player = row.querySelector(".tg-profile-music-card");
      const audio = row.querySelector("audio");
      const timeNode = row.querySelector(".player-time");
      const play = row.querySelector(".player-play");
      if (!options.passive && !startMediaPlayerFromGesture(player, audio, timeNode) && play) play.click();
    };
    row.addEventListener("click", activate, true);
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") activate(event);
    }, true);
    row.tabIndex = 0;
    row.setAttribute("role", "button");
    if (getReusableMusicAudio(musicIdentity)) activate(null, { passive: true });
  }

  const baseUnifiedProfilePage = renderUnifiedProfilePage;
  renderUnifiedProfilePage = function renderUnifiedProfilePageWithMusic(root, profile, options = {}) {
    const result = baseUnifiedProfilePage(root, profile, options);
    groupUnifiedProfileIslands(root);
    enhanceUnifiedProfileMusic(root, profile);
    updateMobileTabBarState();
    return result;
  };

  function activateCentralProfilePage() {
    closeModal(el.userProfileModal);
    closeModal(el.chatProfileModal);
    state.centralProfileReturnToChat = document.body.classList.contains("mobile-chat-open")
      && Number(state.activeChatId || 0) > 0;
    dismissSettingsSurface();
    clearBodyModes();
    document.body.classList.add("profile-home-mode");
    document.body.classList.remove("mobile-chat-open");
    el.profileHome?.classList?.remove("hidden");
  }

  function closeCentralProfilePage() {
    const returnToChat = Boolean(state.centralProfileReturnToChat && Number(state.activeChatId || 0) > 0);
    state.profileRevealMissingFields = false;
    state.chatProfileEditingId = 0;
    el.profileHome?.classList?.add("hidden");
    clearBodyModes();
    if (returnToChat) {
      const chatId = Number(state.activeChatId || 0);
      const chat = findChatById(chatId);
      setActiveTab("chats");
      if (window.innerWidth <= 768) document.body.classList.add("mobile-chat-open");
      if (chat) updateHeader(chat);
      renderMessages(chatId);
      syncComposerDraft(chatId);
      renderReplyBar();
      renderEditBar();
      renderChatSearchBar();
      updateMediaComposerState();
    } else {
      backToChats();
      renderChatList();
    }
    state.centralProfileReturnToChat = false;
    if (typeof updateMobileTabBarState === "function") updateMobileTabBarState();
  }

  openUserProfile = async function openUserProfileAsPage(userIdOrProfile) {
    let profile = typeof userIdOrProfile === "object" && userIdOrProfile
      ? userIdOrProfile
      : await api(`/api/users/${Number(userIdOrProfile)}/profile`);
    if (!profile) return;
    const isOwnProfile = Number(profile.id || 0) === Number(state.me?.id || 0);
    if (isOwnProfile) {
      try {
        profile = await refreshOwnProfileFromServer();
      } catch {
        // Use the already loaded profile if the refresh is unavailable.
      }
    }
    activateCentralProfilePage();
    renderProfileV3Page(el.profileHome, profile, { isOwnProfile });
  };

  function getChatProfileLink(profile) {
    const origin = getPublicServerOrigin();
    if (profile?.inviteLink) return new URL(profile.inviteLink, origin).href;
    if (profile?.inviteSlug) return new URL(`/join/${profile.inviteSlug}`, origin).href;
    return new URL(`/?chatId=${Number(profile?.id || 0)}`, origin).href;
  }

  function renderChatProfilePage(profile, baseChat = null, members = []) {
    const root = el.profileHome;
    if (!root || !profile) return;
    const chat = baseChat || findChatById(profile.id) || profile;
    const isMember = profile.isMember !== false;
    const canManage = Boolean(profile.canManage || (isMember && canManageChat(chat)));
    const isOwner = Number(profile.ownerId || chat.ownerId || 0) === Number(state.me?.id || 0);
    const editing = Boolean(isOwner && Number(state.chatProfileEditingId || 0) === Number(profile.id || chat.id || 0));
    const membersCount = Number(profile.membersCount || chat.membersCount || 0);
    const wallpaperUrl = safeImageUrl(String(profile.wallpaperUrl || profile.wallpaper_url || chat.wallpaperUrl || chat.wallpaper_url || "").trim());
    const avatarUrl = profile.avatarDataUrl || chat.avatarDataUrl || "";
    const isChannel = profile.type === "channel" || chat.type === "channel";
    const messageCount = Number(profile.messagesCount || profile.postsCount || chat.messagesCount || (state.messagesByChatId.get(Number(profile.id)) || []).length || 0);
    const description = String(profile.description || chat.description || "").trim();
    const memberRows = Array.isArray(members) ? members.slice(0, 30) : [];
    root.className = "scp-profile-page scp-profile-v3 scp-chat-profile-v3";
    root.classList.toggle("profile-v3-editing", editing);
    root.style.setProperty("--profile-wallpaper", wallpaperUrl ? `url("${wallpaperUrl.replaceAll("\"", "\\\"")}")` : "none");
    root.innerHTML = `
      <div class="scp-profile-v3-shell">
        <article class="scp-profile-v3-card scp-profile-v3-identity ${wallpaperUrl ? "has-wallpaper" : ""}">
          ${wallpaperUrl ? `<img class="scp-profile-v3-wallpaper" src="${escapeHtml(wallpaperUrl)}" alt="" aria-hidden="true" decoding="async">` : ""}
          <button id="profileHomeBackBtn" class="scp-profile-v3-back" type="button" aria-label="Назад">
            <img src="icons/line/arrow_back.svg" width="22" height="22" alt="">
          </button>
          <div class="scp-profile-v3-avatar" id="profileHomeAvatar"></div>
          <div class="scp-profile-v3-title">
            ${editing
              ? `<input id="profileHomeName" class="scp-profile-v3-inline-input scp-profile-v3-name-input" type="text" maxlength="80" value="${escapeHtml(getChatTitle(chat))}" aria-label="Название">`
              : `<h1 id="profileHomeName">${escapeHtml(getChatTitle(chat))}</h1>`}
            <div id="profileHomeTag">${escapeHtml(isChannel ? "Канал" : "Группа")}${membersCount ? ` · ${membersCount} ${isChannel ? "подписчиков" : "участников"}` : ""}</div>
          </div>
          ${isOwner ? `<button class="scp-profile-v3-pencil" type="button" data-chat-profile-edit aria-label="${editing ? "Сохранить" : "Редактировать"}" title="${editing ? "Сохранить" : "Редактировать"}">
            <img src="icons/line/${editing ? "check" : "edit"}.svg" width="22" height="22" alt="">
          </button>` : ""}
        </article>
        <section class="scp-profile-v3-stats" aria-label="Статистика">
          <div class="scp-profile-v3-card scp-profile-v3-stat"><strong>${membersCount}</strong><span>${isChannel ? "Подписчики" : "Участники"}</span></div>
          <div class="scp-profile-v3-card scp-profile-v3-stat"><strong>${Number(profile.id || chat.id || 0)}</strong><span>ID</span></div>
          <div class="scp-profile-v3-card scp-profile-v3-stat"><strong>${messageCount}</strong><span>${isChannel ? "Посты" : "Сообщения"}</span></div>
        </section>
        <section class="scp-profile-v3-card scp-profile-v3-panel scp-chat-profile-description">
          <span class="scp-profile-v3-label">О ${isChannel ? "канале" : "группе"}</span>
          ${editing
            ? `<textarea class="scp-profile-v3-inline-input scp-chat-profile-description-input" data-chat-profile-description maxlength="240" rows="3" placeholder="Описание">${escapeHtml(description)}</textarea>`
            : `<p>${escapeHtml(description || "Описания пока нет.")}</p>`}
        </section>
        <section class="scp-profile-v3-card scp-profile-v3-panel scp-chat-profile-members">
          <span class="scp-profile-v3-label">${isChannel ? "Подписчики" : "Участники"}</span>
          <div class="scp-chat-profile-member-list" data-chat-profile-members></div>
        </section>
        ${!isMember ? `<button class="scp-chat-profile-primary" data-chat-join type="button">Вступить</button>` : ""}
        ${isMember ? `<button class="scp-chat-profile-secondary" data-chat-leave type="button">Покинуть ${isChannel ? "канал" : "группу"}</button>` : ""}
      </div>`;
    setAvatarElement(root.querySelector("#profileHomeAvatar"), avatarUrl, getChatTitle(chat));
    const list = root.querySelector("[data-chat-profile-members]");
    if (list) {
      if (!memberRows.length) {
        list.innerHTML = `<p class="scp-chat-profile-members-empty">${isMember ? "Список участников пока загружается." : "Вступите, чтобы увидеть участников."}</p>`;
      } else {
        memberRows.forEach((member) => {
          const row = document.createElement("button");
          row.type = "button";
          row.className = "scp-chat-profile-member";
          row.innerHTML = `<span class="scp-chat-profile-member-avatar"></span><span><strong>${escapeHtml(displayName(member))}</strong><small>${escapeHtml(member.isOwner ? "Владелец" : (member.isAdmin ? "Администратор" : `@${String(member.login || "").replace(/^@/, "")}` || "Участник"))}</small></span>`;
          setAvatarElement(row.querySelector(".scp-chat-profile-member-avatar"), member.avatarDataUrl || "", displayName(member));
          row.addEventListener("click", () => openUserProfile(member.id).catch((error) => setStatus(el.appStatusBar, describeError(error), "error")));
          list.appendChild(row);
        });
      }
    }
    root.querySelector("#profileHomeBackBtn")?.addEventListener("click", closeCentralProfilePage);
    root.querySelector("[data-chat-profile-edit]")?.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!editing) {
        state.chatProfileEditingId = Number(profile.id || chat.id || 0);
        renderChatProfilePage(profile, chat, memberRows);
        window.setTimeout(() => root.querySelector("#profileHomeName")?.focus?.(), 30);
        return;
      }
      const button = event.currentTarget;
      const title = String(root.querySelector("#profileHomeName")?.value || "").trim();
      const nextDescription = String(root.querySelector("[data-chat-profile-description]")?.value || "").trim();
      if (!title) {
        setStatus(el.appStatusBar, "Укажите название.", "error");
        return;
      }
      button.disabled = true;
      try {
        const payload = await api(`/api/chats/${Number(profile.id || chat.id)}/settings`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, description: nextDescription })
        });
        if (payload.chat) upsertChat(payload.chat);
        state.chatProfileEditingId = 0;
        const updatedChat = findChatById(Number(profile.id || chat.id)) || chat;
        renderChatProfilePage({ ...profile, ...payload.chat, title, description: nextDescription }, updatedChat, memberRows);
        renderChatList();
        updateHeader(updatedChat);
        setStatus(el.appStatusBar, `Профиль ${isChannel ? "канала" : "группы"} сохранён.`, "success");
      } catch (error) {
        button.disabled = false;
        setStatus(el.appStatusBar, describeError(error), "error");
      }
    });
    root.querySelector("[data-chat-join]")?.addEventListener("click", async () => {
      try {
        const payload = await api(`/api/chats/${Number(profile.id)}/join`, { method: "POST" });
        if (payload.chat) upsertChat(payload.chat);
        await openChatProfile(Number(profile.id));
        renderChatList();
      } catch (error) {
        setStatus(el.appStatusBar, describeError(error), "error");
      }
    });
    root.querySelector("[data-chat-leave]")?.addEventListener("click", async () => {
      try {
        const payload = await api(`/api/chats/${Number(profile.id)}/leave`, { method: "POST" });
        const chatId = Number(payload.chatId || profile.id);
        state.chats = state.chats.filter((item) => Number(item.id) !== chatId);
        state.messagesByChatId.delete(chatId);
        state.chatMembersByChatId.delete(chatId);
        if (payload.deleted) {
          backToChats();
        } else {
          await openChatProfile(chatId);
        }
        renderChatList();
      } catch (error) {
        setStatus(el.appStatusBar, describeError(error), "error");
      }
    });
    placeMusicNotification();
  }

  openChatProfile = async function openChatProfileAsPage(chatIdOrChat) {
    const baseChat = typeof chatIdOrChat === "object" && chatIdOrChat
      ? chatIdOrChat
      : findChatById(Number(chatIdOrChat));
    const chatId = Number(baseChat?.id || chatIdOrChat || 0);
    if (!chatId) return;
    const profile = await api(`/api/chats/${chatId}/profile`);
    let members = Array.isArray(profile?.members) ? profile.members : [];
    if (profile?.isMember !== false) {
      members = await loadChatMembers(chatId).catch(() => members);
    }
    activateCentralProfilePage();
    renderChatProfilePage(profile, baseChat, members);
  };

  function appendMainMenuEmpty(text) {
    const box = document.createElement("div");
    box.className = "empty-chat scp-menu-empty";
    box.textContent = text;
    el.chatListContent.appendChild(box);
  }

  function appendMainMenuFeedItem({ title, subtitle, body = "", avatarText = "", avatarUrl = "", meta = "", onClick = null }) {
    const item = document.createElement(onClick ? "button" : "article");
    if (onClick) item.type = "button";
    item.className = "scp-menu-feed-item";
    item.innerHTML = `
      <div class="avatar">${avatarUrl ? "" : escapeHtml(avatarText || shortName(title))}</div>
      <div class="info">
        <div class="name"><span>${escapeHtml(title)}</span></div>
        <div class="last-message">${escapeHtml(subtitle || "")}</div>
        ${body ? `<div class="scp-menu-feed-body">${escapeHtml(body)}</div>` : ""}
      </div>
      ${meta ? `<div class="scp-menu-feed-meta">${escapeHtml(meta)}</div>` : ""}`;
    setAvatarElement(item.querySelector(".avatar"), avatarUrl, title);
    if (typeof onClick === "function") item.addEventListener("click", onClick);
    el.chatListContent.appendChild(item);
  }

  function getMainMenuPostKey(post = {}) {
    return `${post.type || "news"}:${post.id || post.numericId || post.createdAt || Math.random()}`;
  }

  function getMainMenuPostImage(post = {}) {
    return String(post.imageDataUrl || post.image_data_url || "").trim();
  }

  function getMainMenuPostTitle(post = {}) {
    return String(post.title || "").trim();
  }

  function getMainMenuPostDescription(post = {}) {
    return String(post.description || post.content || "").trim();
  }

  function getMainMenuPostAuthorName(post = {}) {
    return String(post.authorName || post.authorLogin || "ScpGram").trim() || "ScpGram";
  }

  function getMainMenuPostAuthorAvatar(post = {}) {
    return String(post.authorAvatarDataUrl || "").trim();
  }

  function getMainMenuPostHaystack(post = {}) {
    return `${getMainMenuPostAuthorName(post)} ${post.authorLogin || ""} ${getMainMenuPostTitle(post)} ${getMainMenuPostDescription(post)}`.toLowerCase();
  }

  function getMainMenuFeedPosts(query = "", options = {}) {
    const normalizedQuery = String(query || "").trim().toLowerCase();
    return (state.newsPosts || [])
      .filter((post) => options.includeTextNews || post.type === "profile_post" || getMainMenuPostImage(post))
      .filter((post) => !normalizedQuery || getMainMenuPostHaystack(post).includes(normalizedQuery))
      .sort((a, b) => Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0));
  }

  function findMainMenuPostByKey(key = "") {
    const wanted = String(key || "");
    return (state.newsPosts || []).find((post) => getMainMenuPostKey(post) === wanted) || null;
  }

  function createMainMenuPostCard(post, options = {}) {
    const key = getMainMenuPostKey(post);
    const image = getMainMenuPostImage(post);
    const title = getMainMenuPostTitle(post);
    const description = getMainMenuPostDescription(post);
    const authorName = getMainMenuPostAuthorName(post);
    const avatar = getMainMenuPostAuthorAvatar(post);
    const compact = Boolean(options.compact);
    const card = document.createElement("button");
    card.type = "button";
    card.className = `scp-menu-post-card ${image ? "has-image" : "text-only"} ${compact ? "compact" : ""}`;
    card.dataset.mainMenuPostKey = key;
    card.innerHTML = `
      <span class="scp-menu-post-author">
        <span class="scp-menu-post-avatar">${avatar ? "" : escapeHtml(shortName(authorName))}</span>
        <span class="scp-menu-post-author-text">
          <strong>${escapeHtml(authorName)}</strong>
          <small>${escapeHtml(formatDateTime(post.updatedAt || post.createdAt || Date.now()))}</small>
        </span>
      </span>
      ${image ? `<span class="scp-menu-post-image"><img src="${escapeHtml(image)}" alt="${escapeHtml(title || "Фото")}" loading="lazy" decoding="async"></span>` : ""}
      <span class="scp-menu-post-copy">
        ${title ? `<strong>${escapeHtml(title)}</strong>` : ""}
        ${description ? `<span>${escapeHtml(description)}</span>` : ""}
      </span>`;
    setAvatarElement(card.querySelector(".scp-menu-post-avatar"), avatar, authorName);
    card.addEventListener("click", () => openMainMenuPostViewer(key));
    return card;
  }

  function renderMainMenuPostFeed(posts, options = {}) {
    if (!posts.length) {
      appendMainMenuEmpty(options.emptyText || "Пока нет публикаций.");
      return;
    }
    const section = document.createElement("section");
    section.className = `scp-menu-post-feed ${options.compact ? "compact" : ""}`;
    const heading = document.createElement("div");
    heading.className = "scp-menu-post-feed-head";
    heading.innerHTML = `<strong>${escapeHtml(options.title || "Посты")}</strong><span>${escapeHtml(options.subtitle || "Публикации пользователей")}</span>`;
    section.appendChild(heading);
    posts.forEach((post) => section.appendChild(createMainMenuPostCard(post, { compact: options.compact })));
    el.chatListContent.appendChild(section);
  }

  function prependMainMenuPostsFeed(query = "") {
    if (!el.chatListContent || state.activeTab !== "chats") return;
    const posts = getMainMenuFeedPosts(query).slice(0, 12);
    if (!posts.length) return;
    const section = document.createElement("section");
    section.className = "scp-menu-post-feed scp-menu-post-feed-main";
    const heading = document.createElement("div");
    heading.className = "scp-menu-post-feed-head";
    heading.innerHTML = `<strong>Лента</strong><span>Посты пользователей</span>`;
    section.appendChild(heading);
    posts.forEach((post) => section.appendChild(createMainMenuPostCard(post, { compact: true })));
    el.chatListContent.insertBefore(section, el.chatListContent.firstElementChild || null);
  }

  function ensureMainMenuPostViewer() {
    let viewer = document.getElementById("scpMainMenuPostViewer");
    if (viewer) return viewer;
    viewer = document.createElement("section");
    viewer.id = "scpMainMenuPostViewer";
    viewer.className = "scp-post-viewer hidden";
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    document.body.appendChild(viewer);
    viewer.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target === viewer || target?.closest?.("[data-post-viewer-close]")) {
        closeMainMenuPostViewer();
        return;
      }
      const author = target?.closest?.("[data-post-author-open]");
      if (author) {
        event.preventDefault();
        const userId = Number(author.dataset.postAuthorOpen || 0);
        closeMainMenuPostViewer();
        if (userId) openUserProfile(userId).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }
    });
    if (!document.body.dataset.scpPostViewerEscBound) {
      document.body.dataset.scpPostViewerEscBound = "1";
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !viewer.classList.contains("hidden")) closeMainMenuPostViewer();
      });
    }
    return viewer;
  }

  function closeMainMenuPostViewer() {
    const viewer = document.getElementById("scpMainMenuPostViewer");
    viewer?.classList.add("hidden");
    document.body.classList.remove("scp-post-viewer-open");
  }

  function openMainMenuPostViewer(postOrKey) {
    const post = typeof postOrKey === "object" && postOrKey
      ? postOrKey
      : findMainMenuPostByKey(postOrKey);
    if (!post) return;
    const viewer = ensureMainMenuPostViewer();
    const image = getMainMenuPostImage(post);
    const title = getMainMenuPostTitle(post);
    const description = getMainMenuPostDescription(post);
    const authorName = getMainMenuPostAuthorName(post);
    const avatar = getMainMenuPostAuthorAvatar(post);
    viewer.innerHTML = `
      <article class="scp-post-viewer-card">
        <header class="scp-post-viewer-head">
          <button class="scp-post-viewer-back" type="button" data-post-viewer-close aria-label="Назад">
            <img src="icons/angle-left.svg" alt="">
          </button>
          <button class="scp-post-viewer-author" type="button" data-post-author-open="${Number(post.authorId || 0)}">
            <span class="scp-post-viewer-avatar">${avatar ? "" : escapeHtml(shortName(authorName))}</span>
            <span><strong>${escapeHtml(authorName)}</strong><small>${escapeHtml(formatDateTime(post.updatedAt || post.createdAt || Date.now()))}</small></span>
          </button>
        </header>
        ${image ? `<div class="scp-post-viewer-image"><img src="${escapeHtml(image)}" alt="${escapeHtml(title || "Фото публикации")}" decoding="async"></div>` : ""}
        <div class="scp-post-viewer-text">
          ${title ? `<h2>${escapeHtml(title)}</h2>` : ""}
          ${description ? `<p>${escapeHtml(description)}</p>` : ""}
        </div>
      </article>`;
    setAvatarElement(viewer.querySelector(".scp-post-viewer-avatar"), avatar, authorName);
    viewer.classList.remove("hidden");
    document.body.classList.add("scp-post-viewer-open");
  }

  function formatMainMenuChatTime(chat = {}) {
    const value = Number(chat.lastMessageAt || chat.updatedAt || chat.createdAt || 0);
    if (!value) return "";
    const now = new Date();
    const date = new Date(value);
    const sameDay = date.toDateString() === now.toDateString();
    if (sameDay) {
      if (Math.abs(now.getTime() - value) < 5 * 60 * 1000) return "сейчас";
      return date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    }
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return "вчера";
    return date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }).replace(".", "");
  }

  function renderMainMenuNewsList(query = "") {
    const posts = (state.newsPosts || []).filter((post) => {
      const haystack = `${post.authorLogin || ""} ${post.content || ""}`.toLowerCase();
      return !query || haystack.includes(query);
    });
    if (!posts.length) {
      appendMainMenuEmpty(query ? "Ничего не найдено в новостях." : "Пока нет новостей.");
      return;
    }
    posts.forEach((post) => {
      appendMainMenuFeedItem({
        title: post.authorLogin || "ScpGram",
        subtitle: formatDateTime(post.updatedAt || post.createdAt),
        body: String(post.content || "").slice(0, 180),
        avatarText: "N"
      });
    });
  }

  function renderMainMenuCallsList(query = "") {
    const calls = (state.callLogs || []).filter((row) => {
      const chat = findChatById(row.chatId);
      const title = getChatTitle(chat) || displayName(getUserLikeById(row.peerUserId)) || "Звонок";
      return !query || title.toLowerCase().includes(query);
    });

    if (!calls.length) {
      appendMainMenuEmpty(query ? "Звонки не найдены." : "Пока нет звонков.");
      return;
    }

    calls.forEach((row) => {
      const chat = findChatById(row.chatId);
      const peer = getUserLikeById(row.peerUserId);
      const title = getChatTitle(chat) || displayName(peer) || "Звонок";
      const kind = row.callType === "video" ? "Видеозвонок" : "Звонок";
      const statusMap = {
        completed: "Завершён",
        cancelled: "Отменён",
        declined: "Отклонён",
        missed: "Пропущен",
        failed: "Ошибка"
      };
      const status = statusMap[String(row.status || "")] || String(row.status || "");
      const duration = Number(row.durationSec || 0);
      const durationText = duration > 0
        ? ` • ${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, "0")}`
        : "";

      const item = document.createElement("article");
      item.className = "scp-menu-feed-item scp-call-history-item";
      item.dataset.callId = String(row.callId || "");
      item.dataset.chatId = String(row.chatId || "");
      item.innerHTML = `
        <div class="avatar"></div>
        <div class="info">
          <div class="name"><span>${escapeHtml(title)}</span></div>
          <div class="last-message">${escapeHtml(`${kind}${status ? ` • ${status}` : ""}${durationText}`)}</div>
          <div class="scp-call-history-participants">
            ${escapeHtml(`Участник: ${displayName(peer) || title}`)}
          </div>
        </div>
        <div class="scp-menu-feed-meta">${escapeHtml(formatDateTime(row.startedAt || row.createdAt || Date.now()))}</div>
        <div class="scp-call-record-slot" data-call-record-slot></div>
      `;
      setAvatarElement(item.querySelector(".avatar"), getChatAvatarDataUrl(chat), title);

      item.addEventListener("click", (event) => {
        if (event.target instanceof Element && event.target.closest("[data-call-record-action]")) return;
        if (chat?.id) openChat(chat.id);
      });

      el.chatListContent.appendChild(item);
      decorateCallHistoryRecording(item, row).catch(() => {});
    });
  }

  function renderMainMenuTabContent(tab, query = "") {
    if (tab === "news") {
      renderMainMenuNewsList(query);
      return;
    }
    if (tab === "calls") {
      renderMainMenuCallsList(query);
      return;
    }
    appendMainMenuEmpty("Раздел пуст.");
  }

  const baseMainMenuRenderChatList = renderChatList;
  renderChatList = function renderChatListFinalMainMenu() {
    normalizeSavedChatsInState();
    initMainMenuChrome();
    renderMainMenuMusicPlayer();

    const isArchiveMode = document.body.classList.contains("sidebar-archive-mode");

    if (isArchiveMode) {
      const originalChats = state.chats;
      const originalUsers = state.users;

      try {
        const archiveIds = (() => {
          try {
            const raw = JSON.parse(localStorage.getItem("scpgram_v2_archived_chats") || "[]");
            return new Set((Array.isArray(raw) ? raw : []).map(Number).filter(Boolean));
          } catch {
            return new Set();
          }
        })();

        state.chats = originalChats.filter((chat) => {
          return Boolean(
            chat?.archived === true ||
            chat?.isArchived === true ||
            chat?.archivedAt ||
            archiveIds.has(Number(chat?.id))
          );
        });
        state.users = [];

        state.activeTab = "chats";
        el.chatListTitle && (el.chatListTitle.textContent = "Архив");

        const result = baseMainMenuRenderChatList.apply(this, arguments);
        renderMainMenuMusicPlayer();
        return result;
      } finally {
        state.chats = originalChats;
        state.users = originalUsers;
      }
    }

    if (state.activeTab === "news" || state.activeTab === "calls") {
      ensureMessengerMetaState();
      renderChatFoldersBar();
      const query = String(el.userSearchInput?.value || "").trim().toLowerCase();
      el.chatListContent?.classList.add("chat-list-soft-update");
      window.setTimeout(() => el.chatListContent?.classList.remove("chat-list-soft-update"), 140);
      el.chatListContent?.replaceChildren();
      renderMainMenuTabContent(state.activeTab, query);
      renderMainMenuMusicPlayer();
      scheduleDeviceCacheWrite();
      return;
    }

    const result = baseMainMenuRenderChatList.apply(this, arguments);
    renderMainMenuMusicPlayer();
    return result;
  };;

  const baseMainMenuLoadNews = loadNews;
  loadNews = async function loadNewsForMainMenu() {
    const result = await baseMainMenuLoadNews.apply(this, arguments);
    if (state.activeTab === "news") renderChatList();
    return result;
  };

  const baseMainMenuLoadCallsHistory = loadCallsHistory;
  loadCallsHistory = async function loadCallsHistoryForMainMenu() {
    const result = await baseMainMenuLoadCallsHistory.apply(this, arguments);
    if (state.activeTab === "calls") renderChatList();
    return result;
  };

  const baseMainMenuRenderNews = renderNews;
  renderNews = function renderNewsForMainMenu() {
    const result = baseMainMenuRenderNews.apply(this, arguments);
    if (state.activeTab === "news") renderChatList();
    return result;
  };

  const baseMainMenuRenderCallsPlaceholder = renderCallsPlaceholder;
  renderCallsPlaceholder = function renderCallsForMainMenu() {
    const result = baseMainMenuRenderCallsPlaceholder.apply(this, arguments);
    if (state.activeTab === "calls") renderChatList();
    return result;
  };

  const baseMainMenuSetActiveTab = setActiveTab;
  setActiveTab = function setActiveTabInMainMenu(tab) {
    if (tab === "news" || tab === "calls") {
      rememberAppBackView(tab);
      dismissSettingsSurface();
      state.activeTab = tab;

      el.tabChatsBtn?.classList.toggle("active", tab === "chats");
      el.tabCallsBtn?.classList.toggle("active", tab === "calls");
      el.tabNewsBtn?.classList.toggle("active", tab === "news");

      if (window.innerWidth >= 769) {
        document.body.classList.remove(
          "profile-home-mode",
          "settings-home-mode",
          "calls-home-mode",
          "sidebar-archive-mode"
        );
        document.body.classList.add(`${tab}-home-mode`);

        if (el.newsHome) el.newsHome.classList.toggle("hidden", tab !== "news");
        if (el.callsHome) el.callsHome.classList.toggle("hidden", tab !== "calls");

        if (tab === "news") {
          renderNews();
          loadNews().catch((error) => {
            setStatus(el.appStatusBar, describeError(error), "error");
          });
        } else {
          renderCallsPlaceholder();
          loadCallsHistory().catch(() => {});
        }

        updateMediaComposerState();
        return;
      }

      clearBodyModes();
      document.body.classList.remove("mobile-chat-open");
      renderChatList();
      updateMediaComposerState();
      return;
    }

    return baseMainMenuSetActiveTab.apply(this, arguments);
  };;

  function configureMainMenuButton(button, label, className = "") {
    if (!button) return;
    button.classList.add("scp-main-menu-button");
    if (className) button.classList.add(className);
    button.textContent = label;
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  function ensureMainMenuMusicPlayer() {
    const chatList = document.getElementById("chatList");
    if (!chatList) return null;
    let host = document.getElementById("scpMainMenuMusicPlayer");
    if (!host) {
      host = document.createElement("section");
      host.id = "scpMainMenuMusicPlayer";
      host.className = "scp-main-menu-music hidden";
      host.setAttribute("aria-label", "\u041c\u0443\u0437\u044b\u043a\u0430");
    }
    const content = document.getElementById("chatListContent");
    if (host.parentElement !== chatList) {
      chatList.insertBefore(host, content || null);
    } else if (content && host.nextElementSibling !== content) {
      chatList.insertBefore(host, content);
    }
    return host;
  }

  function renderMainMenuMusicPlayer() {
    const host = ensureMainMenuMusicPlayer();
    if (!host) return;
    if (state.musicNotification?.mediaNode && el.musicNotification && !el.musicNotification.classList.contains("hidden")) {
      host.classList.add("hidden");
      placeMusicNotification();
      return;
    }
    const musicUrl = getProfileMusicUrl(state.me);
    host.classList.toggle("hidden", !musicUrl);
    if (!musicUrl) {
      host.dataset.musicKey = "";
      return;
    }
    const title = getProfileMusicTitle(state.me);
    const key = `${musicUrl}\n${title}`;
    const reusableAudio = getReusableProfileAudio(musicUrl);
    if (reusableAudio && host.querySelector("audio") !== reusableAudio) {
      host.dataset.musicKey = "";
    }
    if (host.dataset.musicKey === key && host.querySelector(".tg-profile-music-card")) {
      const titleNode = host.querySelector(".player-title");
      if (titleNode) titleNode.textContent = title;
      const card = host.querySelector(".tg-profile-music-card");
      if (card && reusableAudio) card.classList.toggle("playing", !reusableAudio.paused);
      return;
    }
    host.dataset.musicKey = key;
    renderProfileMusicInto(host, state.me, {
      title,
      hideWhenEmpty: true,
      variant: "scp-main-menu-music-card"
    });
  }

  function getDefaultMusicPlatformPrefs() {
    return {
      mode: "shuffle",
      lyricsEnabled: true,
      useApi: true,
      query: ""
    };
  }

  function getMusicPlatformPrefs() {
    return {
      ...getDefaultMusicPlatformPrefs(),
      ...(readJsonStorage(MUSIC_PLATFORM_PREFS_STORAGE_KEY, {}) || {})
    };
  }

  function getMusicPlatformUseApi() {
    return getMusicPlatformPrefs().useApi === true;
  }

  function saveMusicPlatformPrefs(patch = {}) {
    const next = { ...getMusicPlatformPrefs(), ...(patch || {}) };
    writeJsonStorage(MUSIC_PLATFORM_PREFS_STORAGE_KEY, next);
    return next;
  }

  function compactMusicPlatformTrack(track = {}) {
    const normalized = normalizeMusicPlatformTrack(track);
    if (!normalized) return null;
    return {
      id: normalized.id,
      source: normalized.source,
      title: normalized.title,
      artist: normalized.artist,
      album: normalized.album,
      durationMs: normalized.durationMs,
      audioUrl: normalized.audioUrl,
      artworkUrl: normalized.artworkUrl,
      sourceUrl: normalized.sourceUrl
    };
  }

  function compactProfileMusicPlaylistItem(track = {}, musicUrl = "") {
    const url = String(musicUrl || track.musicUrl || track.audioUrl || "").trim();
    if (!url) return null;
    return {
      id: String(track.id || track.musicSourceId || url).trim(),
      musicUrl: url,
      title: String(track.title || track.musicTitle || "Музыка профиля").trim(),
      artist: String(track.artist || track.musicArtist || displayName(state.me) || "автор").trim(),
      artworkUrl: String(track.artworkUrl || track.coverDataUrl || track.musicCoverDataUrl || "").trim()
    };
  }

  function buildProfileMusicPlaylistPatch(track = {}, musicUrl = "") {
    const selected = compactProfileMusicPlaylistItem(track, musicUrl);
    const current = Array.isArray(state.me?.musicPlaylist) ? state.me.musicPlaylist : [];
    const deduped = [];
    [selected, ...current].filter(Boolean).forEach((item) => {
      const key = `${String(item.id || "")}\n${String(item.musicUrl || item.audioUrl || "")}`;
      if (!key.trim() || deduped.some((row) => `${String(row.id || "")}\n${String(row.musicUrl || row.audioUrl || "")}` === key)) return;
      deduped.push(compactProfileMusicPlaylistItem(item, item.musicUrl || item.audioUrl));
    });
    return deduped.filter(Boolean).slice(0, 40);
  }

  function getMusicPlatformLibrary() {
    const raw = readJsonStorage(MUSIC_PLATFORM_LIBRARY_STORAGE_KEY, {});
    const favorites = Array.isArray(raw?.favorites)
      ? raw.favorites.map(normalizeMusicPlatformTrack).filter(Boolean)
      : [];
    return { favorites };
  }

  function saveMusicPlatformLibrary(library = {}) {
    const favorites = Array.isArray(library.favorites)
      ? library.favorites.map(compactMusicPlatformTrack).filter(Boolean).slice(0, 500)
      : [];
    writeJsonStorage(MUSIC_PLATFORM_LIBRARY_STORAGE_KEY, { favorites });
    return { favorites };
  }

  function getMusicFileScopeKey() {
    return getDeviceCacheKey() || `${getDeviceCacheOrigin()}:anonymous`;
  }

  function parseMusicFileName(fileName = "") {
    const baseName = String(fileName || "music")
      .replace(/\.[a-z0-9]{2,8}$/i, "")
      .replace(/[_]+/g, " ")
      .trim();
    const parts = baseName.split(/\s+-\s+/).map((part) => part.trim()).filter(Boolean);
    if (parts.length >= 2) return { artist: parts[0], title: parts.slice(1).join(" - ") };
    return { artist: "local", title: baseName || "music" };
  }

  function normalizeLocalMusicRecord(record = {}) {
    const id = String(record.id || "").trim();
    const blob = record.blob || null;
    if (!id || !blob) return null;
    const parsed = parseMusicFileName(record.name || "");
    return {
      id,
      scopeKey: String(record.scopeKey || getMusicFileScopeKey()),
      name: String(record.name || parsed.title || "music"),
      type: String(record.type || blob.type || "audio/mpeg"),
      size: Number(record.size || blob.size || 0),
      lastModified: Number(record.lastModified || 0),
      createdAt: Number(record.createdAt || Date.now()),
      title: String(record.title || parsed.title || "music").trim(),
      artist: String(record.artist || parsed.artist || "local").trim(),
      artworkUrl: String(record.artworkUrl || record.coverDataUrl || "").trim(),
      coverDataUrl: String(record.coverDataUrl || record.artworkUrl || "").trim(),
      durationMs: Math.max(0, Number(record.durationMs || 0)),
      blob
    };
  }

  function ensureLocalMusicObjectUrl(record = {}) {
    const mp = getMusicPlatformState();
    if (!mp.localObjectUrls) mp.localObjectUrls = new Map();
    const id = String(record.id || "");
    if (!id) return "";
    const cached = mp.localObjectUrls.get(id);
    if (cached) return cached;
    const blob = record.blob || null;
    if (!blob) return "";
    const url = URL.createObjectURL(blob);
    mp.localObjectUrls.set(id, url);
    return url;
  }

  function localMusicRecordToTrack(record = {}) {
    const normalized = normalizeLocalMusicRecord(record);
    if (!normalized) return null;
    const audioUrl = ensureLocalMusicObjectUrl(normalized);
    if (!audioUrl) return null;
    return {
      id: normalized.id,
      source: "local",
      sources: ["local"],
      title: normalized.title,
      artist: normalized.artist || "local",
      album: "",
      durationMs: normalized.durationMs || 0,
      audioUrl,
      artworkUrl: normalized.artworkUrl || normalized.coverDataUrl || "",
      sourceUrl: "",
      local: true,
      fileName: normalized.name,
      fileType: normalized.type,
      fileSize: normalized.size,
      createdAt: normalized.createdAt,
      coverDataUrl: normalized.coverDataUrl || normalized.artworkUrl || "",
      blob: normalized.blob
    };
  }

  async function listUploadedMusicTracks() {
    const scopeKey = getMusicFileScopeKey();
    const records = await indexedStoreOperation(INDEXED_DB_MUSIC_FILES, "readonly", (store) => indexedRequest(store.getAll()));
    return (Array.isArray(records) ? records : [])
      .map(normalizeLocalMusicRecord)
      .filter((record) => record && String(record.scopeKey) === String(scopeKey))
      .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
      .map(localMusicRecordToTrack)
      .filter(Boolean);
  }

  async function saveUploadedMusicFiles(files = [], options = {}) {
    const scopeKey = getMusicFileScopeKey();
    const saved = [];
    const list = Array.from(files || []).filter(Boolean);
    for (const file of list) {
      const parsed = parseMusicFileName(file.name);
      const knownInfo = options.knownInfoByName?.[file.name] || null;
      const info = knownInfo || await readMusicFileInfo(file, { includeDataUrl: false, coverFallback: true }).catch(() => ({}));
      const id = `local:${scopeKey}:${file.name}:${file.size}:${file.lastModified || 0}`;
      const record = normalizeLocalMusicRecord({
        id,
        scopeKey,
        name: file.name,
        type: file.type || "audio/mpeg",
        size: file.size || 0,
        lastModified: file.lastModified || Date.now(),
        createdAt: Date.now(),
        title: info.title || parsed.title,
        artist: info.artist || parsed.artist,
        artworkUrl: info.coverDataUrl || "",
        coverDataUrl: info.coverDataUrl || "",
        durationMs: info.durationMs || 0,
        blob: file
      });
      if (!record) continue;
      await indexedStoreOperation(INDEXED_DB_MUSIC_FILES, "readwrite", (store) => store.put(record));
      saved.push(record);
    }
    return saved.map(localMusicRecordToTrack).filter(Boolean);
  }

  async function refreshUploadedMusicPlatformTracks(options = {}) {
    const mp = getMusicPlatformState();
    mp.homeLoading = true;
    if (options.render !== false) renderMusicPlatformView();
    try {
      mp.uploadedTracks = await listUploadedMusicTracks();
      const favoriteIds = new Set(getMusicPlatformLibrary().favorites.map((track) => String(track.id)));
      mp.favoriteTracks = mp.uploadedTracks.filter((track) => favoriteIds.has(String(track.id)));
      mp.tracks = mp.uploadedTracks.slice();
      mp.queue = mp.tracks.slice();
      if (!mp.currentTrack && mp.tracks[0]) mp.currentTrack = mp.tracks[0];
      mp.homeLoaded = true;
      mp.error = "";
      return mp.tracks;
    } catch (error) {
      mp.error = "Не удалось открыть локальную музыку.";
      throw error;
    } finally {
      mp.homeLoading = false;
      if (options.render !== false) renderMusicPlatformView();
    }
  }

  function getFavoriteMusicTracks() {
    return getMusicPlatformLibrary().favorites;
  }

  function isMusicTrackFavorite(track) {
    const id = String(track?.id || "");
    if (!id) return false;
    return getFavoriteMusicTracks().some((item) => String(item.id) === id);
  }

  function toggleMusicTrackFavorite(track) {
    const normalized = compactMusicPlatformTrack(track);
    if (!normalized) return false;
    const library = getMusicPlatformLibrary();
    const exists = library.favorites.some((item) => String(item.id) === String(normalized.id));
    library.favorites = exists
      ? library.favorites.filter((item) => String(item.id) !== String(normalized.id))
      : [normalized, ...library.favorites];
    saveMusicPlatformLibrary(library);
    const mp = getMusicPlatformState();
    mp.favoriteTracks = getMusicPlatformLibrary().favorites;
    if (getMusicPlatformUseApi()) loadMyVibeRadio({ force: true, render: false }).catch(() => {});
    setStatus(el.appStatusBar, exists ? "Трек убран из Любимого." : "Трек добавлен в Любимое.", "success");
    renderMusicPlatformView();
    return !exists;
  }

  function getSubscribedMusicArtists() {
    const raw = readJsonStorage(MUSIC_PLATFORM_SUBSCRIPTIONS_STORAGE_KEY, []);
    return Array.from(new Set((Array.isArray(raw) ? raw : [])
      .map((artist) => String(artist || "").trim())
      .filter(Boolean)))
      .slice(0, 200);
  }

  function saveSubscribedMusicArtists(artists = []) {
    const normalized = Array.from(new Set((artists || [])
      .map((artist) => String(artist || "").trim())
      .filter(Boolean)))
      .slice(0, 200);
    writeJsonStorage(MUSIC_PLATFORM_SUBSCRIPTIONS_STORAGE_KEY, normalized);
    return normalized;
  }

  function isMusicArtistSubscribed(artist = "") {
    const normalized = String(artist || "").trim().toLowerCase();
    return Boolean(normalized && getSubscribedMusicArtists().some((item) => item.toLowerCase() === normalized));
  }

  async function toggleMusicArtistSubscription(artist = "") {
    const normalized = String(artist || "").trim();
    if (!normalized) return false;
    const current = getSubscribedMusicArtists();
    const exists = current.some((item) => item.toLowerCase() === normalized.toLowerCase());
    const next = exists
      ? current.filter((item) => item.toLowerCase() !== normalized.toLowerCase())
      : [normalized, ...current];
    saveSubscribedMusicArtists(next);
    const mp = getMusicPlatformState();
    mp.subscribedArtists = next;
    if (!exists) {
      await markCurrentArtistReleasesSeen(normalized).catch(() => {});
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    }
    setStatus(el.appStatusBar, exists ? "Подписка на автора отключена." : "Подписка на автора включена.", "success");
    renderMusicPlatformView();
    return !exists;
  }

  function getSeenMusicReleaseIds() {
    const raw = readJsonStorage(MUSIC_PLATFORM_SEEN_RELEASES_STORAGE_KEY, []);
    return new Set((Array.isArray(raw) ? raw : []).map((item) => String(item || "")).filter(Boolean));
  }

  function saveSeenMusicReleaseIds(ids) {
    writeJsonStorage(MUSIC_PLATFORM_SEEN_RELEASES_STORAGE_KEY, Array.from(ids || []).slice(-2000));
  }

  function getMusicPlatformState() {
    if (!state.musicPlatform) {
      const prefs = getMusicPlatformPrefs();
      state.musicPlatform = {
        query: prefs.query || "",
        tracks: [],
        myVibeTracks: [],
        myVibeArtists: [],
        myVibeCollaborators: [],
        myVibeLoading: false,
        myVibeLoadedKey: "",
        uploadedTracks: [],
        favoriteTracks: getFavoriteMusicTracks(),
        artistResults: [],
        artistProfile: null,
        artistProfileTracks: [],
        artistProfileRelated: [],
        artistProfileLoading: false,
        subscribedArtists: getSubscribedMusicArtists(),
        queue: [],
        currentTrack: null,
        currentIndex: -1,
        mode: prefs.mode || "shuffle",
        lyricsEnabled: prefs.lyricsEnabled !== false,
        lyrics: [],
        plainLyrics: "",
        lyricStatus: "",
        activeLyricIndex: -1,
        loading: false,
        homeLoading: false,
        homeLoaded: false,
        checkingSubscriptions: false,
        error: "",
        searchTimer: 0,
        audio: null,
        handlingEnded: false,
        localObjectUrls: new Map(),
        viewMode: "home",
        detailTrack: null
      };
    }
    return state.musicPlatform;
  }

  function normalizeMusicPlatformTrack(row = {}) {
    const artistObject = row.artist && typeof row.artist === "object" ? row.artist : null;
    const albumObject = row.album && typeof row.album === "object" ? row.album : null;
    const source = String(row.source || (row.trackViewUrl || row.collectionViewUrl ? "itunes" : row.audio ? "jamendo" : "deezer")).trim() || "deezer";
    const rawAudioUrl = String(row.audioUrl || row.preview || row.previewUrl || row.audio || row.audiodownload || "").trim();
    const audioUrl = rawAudioUrl.startsWith("/") && typeof buildApiUrl === "function" ? buildApiUrl(rawAudioUrl) : rawAudioUrl;
    const id = String(row.id || row.trackId || audioUrl || "").trim();
    if (!audioUrl || !id) return null;
    const artwork = String(
      row.artworkUrl ||
      albumObject?.cover_xl ||
      albumObject?.cover_big ||
      albumObject?.cover_medium ||
      albumObject?.cover ||
      row.image ||
      row.album_image ||
      row.artworkUrl100 ||
      row.artworkUrl60 ||
      ""
    ).replace(/100x100bb/i, "600x600bb");
    const artistName = artistObject?.name || row.artist || row.artistName || row.artist_name || "Unknown artist";
    const albumTitle = albumObject?.title || row.album || row.album_name || row.collectionName || "";
    return {
      id: id.includes(":") ? id : `${source}:${id}`,
      source,
      title: String(row.title || row.title_short || row.trackName || "Untitled").trim() || "Untitled",
      artist: String(artistName).trim() || "Unknown artist",
      artistId: String(row.artistId || row.artist_id || artistObject?.id || "").trim(),
      album: String(albumTitle).trim(),
      albumId: String(row.albumId || row.album_id || albumObject?.id || "").trim(),
      durationMs: Number(row.durationMs || row.trackTimeMillis || 0) || Math.max(0, Number(row.duration || 0)) * 1000,
      audioUrl,
      artworkUrl: artwork,
      sourceUrl: String(row.sourceUrl || row.shareurl || row.shorturl || row.link || row.trackViewUrl || "").trim(),
      rank: Number(row.rank || row.popularity || 0),
      sources: Array.isArray(row.sources) ? row.sources.map(String).filter(Boolean) : [source],
      isrc: String(row.isrc || row.external_ids?.isrc || row.musicinfo?.isrc || "").trim(),
      isrcs: Array.isArray(row.isrcs) ? row.isrcs.map(String).filter(Boolean) : (row.isrc || row.external_ids?.isrc || row.musicinfo?.isrc ? [String(row.isrc || row.external_ids?.isrc || row.musicinfo?.isrc).trim()] : [])
    };
  }

  function normalizeMusicPlatformComparable(value = "") {
    return String(value || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
      .replace(/[^a-zа-яё0-9]+/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitMusicPlatformArtistNames(value = "") {
    return Array.from(new Set(String(value || "")
      .replace(/\b(feat\.?|ft\.?|featuring|with|vs\.?|and|x)\b/gi, ",")
      .replace(/[;&+/|]+/g, ",")
      .split(",")
      .map((item) => item.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim())
      .filter((item) => item.length >= 2 && normalizeMusicPlatformComparable(item) !== "unknown artist")
    )).slice(0, 12);
  }

  function normalizeMusicPlatformArtist(row = {}) {
    const source = String(row.source || "music").trim() || "music";
    const name = String(row.name || row.artistName || row.artist || row.handle || "").trim();
    if (!name) return null;
    const rawId = String(row.id || row.artistId || row.mbid || row.uri || name).trim();
    const image = Array.isArray(row.images)
      ? [...row.images].sort((a, b) => Number(b.width || 0) - Number(a.width || 0))[0]?.url
      : "";
    const lastFmImages = Array.isArray(row.image) ? row.image : [];
    const lastFmImage = [...lastFmImages].reverse().find((item) => String(item?.["#text"] || "").trim());
    const directImage = typeof row.image === "string" ? row.image : "";
    return {
      id: rawId.includes(":") ? rawId : `${source}:${rawId || name}`,
      source,
      sources: Array.isArray(row.sources) ? row.sources.map(String).filter(Boolean) : [source],
      name,
      avatarUrl: String(row.avatarUrl || row.picture_xl || row.picture_big || row.picture_medium || row.profile_picture?.["1000x1000"] || row.profile_picture?.["480x480"] || row.profile_picture?.["150x150"] || directImage || image || lastFmImage?.["#text"] || "").trim(),
      sourceUrl: String(row.sourceUrl || row.link || row.url || row.external_urls?.spotify || row.artistLinkUrl || row.permalink || "").trim(),
      listeners: Math.max(0, Number(row.listeners || row.nb_fan || row.followers?.total || row.follower_count || 0)),
      rank: Number(row.rank || row.popularity || row.score || row.listeners || 0),
      genre: String(row.genre || row.primaryGenreName || row.type || row.disambiguation || "").trim()
    };
  }

  function getMusicPlatformArtistDedupKey(artist = {}) {
    const name = normalizeMusicPlatformComparable(artist.name || "");
    if (name) return `artist:${name}`;
    return `id:${artist.source || "src"}:${String(artist.id || "").trim()}`;
  }

  function scoreMusicPlatformArtist(artist = {}, query = "") {
    const normalizedQuery = normalizeMusicPlatformComparable(query);
    const name = normalizeMusicPlatformComparable(artist.name || "");
    const weights = { tidal: 100, spotify: 90, deezer: 86, itunes: 76, audius: 72, lastfm: 68, jamendo: 54, musicbrainz: 48 };
    let score = Number(weights[artist.source] || 0) + Math.min(80, Math.max(0, Number(artist.rank || 0) / 10000));
    if (normalizedQuery && name === normalizedQuery) score += 120;
    else if (normalizedQuery && name.includes(normalizedQuery)) score += 60;
    if (isMusicArtistSubscribed(artist.name)) score += 20;
    return score;
  }

  function dedupeMusicArtists(artists = [], query = "") {
    const byKey = new Map();
    artists.map(normalizeMusicPlatformArtist).filter(Boolean).forEach((artist) => {
      const key = getMusicPlatformArtistDedupKey(artist);
      const existing = byKey.get(key);
      const sources = Array.from(new Set([...(existing?.sources || []), existing?.source, ...(artist.sources || []), artist.source].filter(Boolean)));
      if (!existing || scoreMusicPlatformArtist(artist, query) > scoreMusicPlatformArtist(existing, query)) byKey.set(key, { ...artist, sources });
      else byKey.set(key, { ...existing, sources });
    });
    return Array.from(byKey.values()).sort((a, b) => scoreMusicPlatformArtist(b, query) - scoreMusicPlatformArtist(a, query));
  }

  function findMusicPlatformArtistById(id = "") {
    const wanted = String(id || "");
    const mp = getMusicPlatformState();
    return [
      ...(mp.artistResults || []),
      ...(mp.artistProfile ? [mp.artistProfile] : []),
      ...(mp.myVibeArtists || []).map((name) => ({ id: `seed:${name}`, source: "seed", name })),
      ...(mp.myVibeCollaborators || []).map((name) => ({ id: `collab:${name}`, source: "collab", name }))
    ].map(normalizeMusicPlatformArtist).filter(Boolean).find((artist) => String(artist.id) === wanted) || null;
  }

  async function searchMusicPlatformTracks(query) {
    const normalizedQuery = String(query || "").trim().toLowerCase();
    const tracks = await listUploadedMusicTracks();
    return !normalizedQuery ? tracks : tracks.filter((track) => {
      const haystack = `${track.title || ""} ${track.artist || ""} ${track.fileName || ""}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }

  async function searchMusicPlatformArtists(query) {
    return [];
  }

  function getMusicVibeSeeds() {
    const favorites = getFavoriteMusicTracks();
    const seeds = [];
    favorites.slice(0, 40).forEach((track) => {
      splitMusicPlatformArtistNames(track.artist).forEach((artist) => seeds.push(artist));
    });
    if (!seeds.length) getSubscribedMusicArtists().slice(0, 8).forEach((artist) => seeds.push(artist));
    return Array.from(new Set(seeds.map((seed) => String(seed || "").trim()).filter(Boolean))).slice(0, 8);
  }

  function getMusicPlatformDedupKey(track = {}) {
    const isrc = Array.isArray(track.isrcs) ? track.isrcs[0] : track.isrc;
    const normalizedIsrc = String(isrc || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (normalizedIsrc.length >= 8) return `isrc:${normalizedIsrc}`;
    const normalize = (value = "") => String(value || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
      .replace(/\b(remaster(?:ed)?|explicit|clean|radio edit|version|feat|ft)\b/gi, " ")
      .replace(/[^a-zа-яё0-9]+/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    const artist = normalize(track.artist || "");
    const title = normalize(track.title || "");
    const genericArtists = new Set(["unknown artist", "unknown", "local", "artist", "автор"]);
    const genericTitles = new Set(["untitled", "music", "audio", "track", "unknown", "название песни"]);
    if (artist.length >= 2 && title.length >= 2 && !genericArtists.has(artist) && !genericTitles.has(title)) {
      return `meta:${artist}:${title}`;
    }
    if (track.id) return `id:${track.source || "src"}:${track.id}`;
    if (track.audioUrl) return `url:${track.audioUrl}`;
    return `tmp:${track.source || "src"}:${Math.random().toString(36).slice(2)}`;
  }

  function scoreMusicPlatformSource(track = {}) {
    const weights = { deezer: 90, itunes: 80, audius: 70, jamendo: 66, spotify: 60, lastfm: 18, musicbrainz: 15 };
    return (track.audioUrl ? 1000 : 0)
      + Number(weights[track.source] || 0)
      + Math.min(80, Math.max(0, Number(track.rank || 0) / 10000))
      + Math.min(40, Math.max(0, Number(track.durationMs || 0) / 60000));
  }

  function dedupeMusicTracks(tracks = []) {
    const byId = new Map();
    tracks.map(normalizeMusicPlatformTrack).filter(Boolean).forEach((track) => {
      const key = getMusicPlatformDedupKey(track);
      const existing = byId.get(key);
      const sources = Array.from(new Set([...(existing?.sources || []), existing?.source, ...(track.sources || []), track.source].filter(Boolean)));
      if (!existing || scoreMusicPlatformSource(track) > scoreMusicPlatformSource(existing)) byId.set(key, { ...track, sources });
      else byId.set(key, { ...existing, sources });
    });
    return Array.from(byId.values());
  }

  function scoreMusicTrackForTaste(track = {}, query = "") {
    const normalizedQuery = String(query || "").trim().toLowerCase();
    const title = String(track.title || "").toLowerCase();
    const artist = String(track.artist || "").toLowerCase();
    const favorites = getFavoriteMusicTracks();
    let score = 0;
    score += Math.min(12, Math.max(0, Number(track.rank || 0) / 90000));
    if (normalizedQuery && title.includes(normalizedQuery)) score += 100;
    if (normalizedQuery && `${artist} ${title}`.includes(normalizedQuery)) score += 50;
    favorites.forEach((favorite) => {
      const favoriteArtist = String(favorite.artist || "").toLowerCase();
      const favoriteTitle = String(favorite.title || "").toLowerCase();
      if (favoriteArtist && favoriteArtist === artist) score += 35;
      favoriteTitle.split(/\s+/).filter((word) => word.length > 3).forEach((word) => {
        if (title.includes(word)) score += 4;
      });
    });
    if (isMusicTrackFavorite(track)) score += 20;
    return score;
  }

  function sortMusicTracksByTaste(tracks = [], query = "") {
    return dedupeMusicTracks(tracks)
      .sort((a, b) => scoreMusicTrackForTaste(b, query) - scoreMusicTrackForTaste(a, query));
  }

  async function loadMusicPlatformHome(options = {}) {
    const mp = getMusicPlatformState();
    if (mp.homeLoading || (mp.homeLoaded && !options.force)) return;
    mp.homeLoading = true;
    if (options.render !== false) renderMusicPlatformView();
    try {
      await refreshUploadedMusicPlatformTracks({ render: false });
      mp.homeLoaded = true;
    } finally {
      mp.homeLoading = false;
      if (options.render !== false) renderMusicPlatformView();
    }
  }

  async function loadMyVibeRadio(options = {}) {
    const mp = getMusicPlatformState();
    const seeds = getMusicVibeSeeds();
    const key = seeds.join("|");
    if (!getMusicPlatformUseApi() || !seeds.length) {
      mp.myVibeTracks = [];
      mp.myVibeArtists = seeds;
      mp.myVibeCollaborators = [];
      mp.myVibeLoadedKey = key;
      return [];
    }
    if (mp.myVibeLoading || (!options.force && mp.myVibeLoadedKey === key && mp.myVibeTracks.length)) return mp.myVibeTracks;
    mp.myVibeLoading = true;
    if (options.render !== false) renderMusicPlatformView();
    try {
      const params = new URLSearchParams({ artists: seeds.join(","), limit: "32" });
      const payload = await api(`/api/music/artist/radio?${params.toString()}`);
      mp.myVibeTracks = (payload.tracks || []).map(normalizeMusicPlatformTrack).filter(Boolean);
      mp.myVibeArtists = Array.isArray(payload.artists) ? payload.artists.map(String).filter(Boolean) : seeds;
      mp.myVibeCollaborators = Array.isArray(payload.collaborators) ? payload.collaborators.map(String).filter(Boolean) : [];
      mp.myVibeLoadedKey = key;
      return mp.myVibeTracks;
    } catch {
      mp.myVibeTracks = [];
      mp.myVibeArtists = seeds;
      mp.myVibeCollaborators = [];
      return [];
    } finally {
      mp.myVibeLoading = false;
      if (options.render !== false) renderMusicPlatformView();
    }
  }

  async function openMusicArtistProfile(artist) {
    const normalized = normalizeMusicPlatformArtist(artist);
    if (!normalized) return;
    const mp = getMusicPlatformState();
    mp.artistProfile = normalized;
    mp.artistProfileTracks = [];
    mp.artistProfileRelated = [];
    mp.artistProfileLoading = true;
    renderMusicPlatformView();
    try {
      const params = new URLSearchParams({ artist: normalized.name, limit: "24" });
      const payload = await api(`/api/music/artist/profile?${params.toString()}`);
      mp.artistProfile = normalizeMusicPlatformArtist(payload.artist || normalized) || normalized;
      mp.artistProfileTracks = (payload.tracks || []).map(normalizeMusicPlatformTrack).filter(Boolean);
      mp.artistProfileRelated = Array.isArray(payload.relatedArtists) ? payload.relatedArtists.map(String).filter(Boolean) : [];
      mp.queue = mp.artistProfileTracks.slice();
    } catch {
      mp.artistProfileTracks = await searchMusicPlatformTracks(normalized.name);
      mp.artistProfileRelated = [];
    } finally {
      mp.artistProfileLoading = false;
      renderMusicPlatformView();
    }
  }

  async function markCurrentArtistReleasesSeen(artist = "") {
    return null;
  }

  function notifyMusicAuthorRelease(artist, track) {
    const title = "Новая музыка";
    const body = `${artist}: ${track.title}`;
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, {
        body,
        tag: `scpgram-music-${track.id}`,
        icon: track.artworkUrl || "icons/app.svg"
      });
      return;
    }
    setStatus(el.appStatusBar, `${title}: ${body}`, "success");
  }

  async function checkSubscribedMusicReleases() {
    return null;
  }

  function parseSyncedLyrics(source = "") {
    const lines = [];
    String(source || "").split(/\r?\n/).forEach((line) => {
      const text = line.replace(/\[[^\]]+\]/g, "").trim();
      const stamps = [...line.matchAll(/\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]/g)];
      stamps.forEach((match) => {
        const seconds = Number(match[1] || 0) * 60 + Number(match[2] || 0);
        if (Number.isFinite(seconds)) lines.push({ time: seconds, text });
      });
    });
    return lines
      .filter((line) => line.text)
      .sort((a, b) => a.time - b.time);
  }

  async function loadMusicPlatformLyrics(track) {
    const mp = getMusicPlatformState();
    mp.lyrics = [];
    mp.plainLyrics = "";
    mp.activeLyricIndex = -1;
    mp.lyricStatus = "Ищу субтитры...";
    renderMusicPlatformView();
    if (!track) return;
    const duration = Math.round(Number(track.durationMs || 0) / 1000);
    const params = new URLSearchParams({
      artist: track.artist || "",
      track: track.title || "",
      album: track.album || "",
      duration: duration ? String(duration) : ""
    });
    try {
      let payload;
      try {
        payload = await api(`/api/music/lyrics?${params.toString()}`);
      } catch {
        const url = new URL("https://lrclib.net/api/get");
        url.searchParams.set("artist_name", track.artist || "");
        url.searchParams.set("track_name", track.title || "");
        if (track.album) url.searchParams.set("album_name", track.album);
        if (duration) url.searchParams.set("duration", String(duration));
        const response = await fetch(url.href);
        payload = response.ok ? await response.json() : {};
      }
      mp.lyrics = parseSyncedLyrics(payload.syncedLyrics || "");
      mp.plainLyrics = String(payload.plainLyrics || "").trim();
      mp.lyricStatus = mp.lyrics.length || mp.plainLyrics ? "" : "Субтитры для этого трека пока не найдены.";
    } catch {
      mp.lyricStatus = "Субтитры сейчас недоступны.";
    }
    syncMusicPlatformView();
  }

  function getMusicPlatformTrackIdentity(track) {
    return `platform:${String(track?.id || track?.audioUrl || "").trim()}`;
  }

  function bindMusicPlatformAudio(audio) {
    if (!audio || audio._scpMusicPlatformBound === "1") return;
    audio._scpMusicPlatformBound = "1";
    ["loadedmetadata", "durationchange", "timeupdate", "seeked", "volumechange"].forEach((eventName) => {
      audio.addEventListener(eventName, () => {
        syncMusicPlatformDynamicView();
      });
    });
    ["play", "playing", "pause", "ended"].forEach((eventName) => {
      audio.addEventListener(eventName, () => {
        if (eventName === "ended") handleMusicPlatformAudioEnded(audio);
        if (eventName === "play" || eventName === "pause" || eventName === "ended") renderMusicPlatformView();
        else syncMusicPlatformDynamicView();
      });
    });
  }

  function ensureMusicPlatformAudio(track) {
    const mp = getMusicPlatformState();
    const identity = getMusicPlatformTrackIdentity(track);
    let audio = getReusableMusicAudio(identity) || mp.audio || document.createElement("audio");
    audio.preload = "metadata";
    if (["tidal", "local", "profile"].includes(String(track?.source || ""))) audio.removeAttribute("crossorigin");
    else audio.crossOrigin = "anonymous";
    if (audio._scpMusicIdentity !== identity || normalizePlayerUrl(audio.src || "") !== normalizePlayerUrl(track.audioUrl || "")) {
      try { audio.pause(); } catch {}
      audio.src = track.audioUrl;
      try { audio.load(); } catch {}
    }
    audio._scpMusicIdentity = identity;
    audio._scpMusicTitle = track.title;
    audio._scpMusicArtist = track.artist;
    audio._scpMusicAlbum = track.album || "ScpGram Music";
    audio._scpMusicArtwork = track.artworkUrl || "";
    audio._scpPlatformTrackId = track.id;
    mp.audio = audio;
    bindMusicPlatformAudio(audio);
    ensureMusicNotificationListeners(audio);
    return audio;
  }

  function getMusicPlatformModeMeta(mode) {
    const list = {
      shuffle: { label: "перемешка", short: "shuffle" },
      loop_all: { label: "цикл плейлиста", short: "loop" },
      loop_one: { label: "цикл одной", short: "one" },
      stop: { label: "не включать", short: "stop" }
    };
    return list[mode] || list.shuffle;
  }

  function cycleMusicPlatformMode() {
    const mp = getMusicPlatformState();
    const modes = ["shuffle", "loop_all", "loop_one", "stop"];
    const index = modes.indexOf(mp.mode);
    mp.mode = modes[(index + 1) % modes.length] || "shuffle";
    saveMusicPlatformPrefs({ mode: mp.mode });
    renderMusicPlatformView();
  }

  function getMusicPlatformQueue() {
    const mp = getMusicPlatformState();
    return (mp.queue.length ? mp.queue : mp.tracks).filter((track) => track?.audioUrl);
  }

  function getNextMusicPlatformTrack(direction = 1) {
    const mp = getMusicPlatformState();
    const queue = getMusicPlatformQueue();
    if (!queue.length) return null;
    const currentId = String(mp.currentTrack?.id || "");
    const foundIndex = queue.findIndex((track) => String(track.id) === currentId);
    const currentIndex = foundIndex >= 0 ? foundIndex : 0;
    if (mp.mode === "shuffle" && direction > 0 && queue.length > 1) {
      let nextIndex = currentIndex;
      while (nextIndex === currentIndex) nextIndex = Math.floor(Math.random() * queue.length);
      return queue[nextIndex] || null;
    }
    let nextIndex = currentIndex + direction;
    if (nextIndex < 0) nextIndex = mp.mode === "loop_all" ? queue.length - 1 : 0;
    if (nextIndex >= queue.length) {
      if (mp.mode === "loop_all") nextIndex = 0;
      else return null;
    }
    return queue[nextIndex] || null;
  }

  function handleMusicPlatformAudioEnded(mediaNode) {
    const mp = getMusicPlatformState();
    if (!mp.currentTrack || mediaNode !== mp.audio || mp.handlingEnded) return false;
    mp.handlingEnded = true;
    window.setTimeout(() => { mp.handlingEnded = false; }, 450);
    if (mp.mode === "loop_one") {
      try { mediaNode.currentTime = 0; } catch {}
      mediaNode.play?.().catch(() => {});
      return true;
    }
    const nextTrack = mp.mode === "stop" ? null : getNextMusicPlatformTrack(1);
    if (!nextTrack) return false;
    playMusicPlatformTrack(nextTrack, { autoplay: true }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    return true;
  }

  async function playMusicPlatformTrack(track, options = {}) {
    const normalizedTrack = normalizeMusicPlatformTrack(track);
    if (!normalizedTrack) return;
    const mp = getMusicPlatformState();
    const queue = getMusicPlatformQueue();
    mp.currentTrack = normalizedTrack;
    mp.currentIndex = queue.findIndex((item) => String(item.id) === String(normalizedTrack.id));
    if (!mp.queue.length) mp.queue = mp.tracks.slice();
    mp.error = "";
    const audio = ensureMusicPlatformAudio(normalizedTrack);
    showMusicNotification(audio, null, normalizedTrack.title, normalizedTrack.artist);
    syncMusicPlatformView();
    loadMusicPlatformLyrics(normalizedTrack).catch(() => {});
    if (options.autoplay !== false) {
      document.querySelectorAll("audio, video").forEach((node) => {
        if (node !== audio && !node.paused) node.pause();
      });
      await audio.play();
    }
    syncMusicPlatformView();
  }

  async function searchAndRenderMusicPlatform(query) {
    const mp = getMusicPlatformState();
    const normalizedQuery = String(query || "").trim();
    const activeSearch = document.activeElement instanceof Element
      ? document.activeElement.closest("[data-music-platform-search]")
      : null;
    const selectionStart = activeSearch ? activeSearch.selectionStart : null;
    const selectionEnd = activeSearch ? activeSearch.selectionEnd : null;
    if (!normalizedQuery) {
      mp.query = "";
      mp.artistResults = [];
      mp.artistProfile = null;
      saveMusicPlatformPrefs({ query: "" });
      await loadMusicPlatformHome({ force: true, render: true });
      restoreMusicPlatformSearchFocus(selectionStart, selectionEnd);
      renderMusicPlatformView();
      return;
    }
    mp.query = normalizedQuery;
    mp.loading = true;
    mp.error = "";
    saveMusicPlatformPrefs({ query: normalizedQuery });
    if (!activeSearch) renderMusicPlatformView();
    try {
      const [tracks, artists] = await Promise.all([
        searchMusicPlatformTracks(normalizedQuery),
        searchMusicPlatformArtists(normalizedQuery)
      ]);
      mp.tracks = tracks;
      mp.artistResults = artists;
      mp.artistProfile = null;
      mp.queue = mp.tracks.slice();
      if (!mp.currentTrack && mp.tracks[0]) mp.currentTrack = mp.tracks[0];
      if (!mp.tracks.length && !mp.artistResults.length) mp.error = "Ничего не найдено. Попробуй другой запрос.";
    } catch {
      mp.error = "Не удалось открыть локальный плейлист.";
    } finally {
      mp.loading = false;
      renderMusicPlatformView();
      restoreMusicPlatformSearchFocus(selectionStart, selectionEnd);
    }
  }

  function restoreMusicPlatformSearchFocus(selectionStart = null, selectionEnd = null) {
    window.requestAnimationFrame(() => {
      const input = el.musicPlatformContent?.querySelector("[data-music-platform-search]");
      if (!input) return;
      input.focus({ preventScroll: true });
      if (selectionStart != null && selectionEnd != null && typeof input.setSelectionRange === "function") {
        const length = String(input.value || "").length;
        input.setSelectionRange(Math.min(selectionStart, length), Math.min(selectionEnd, length));
      }
    });
  }

  function getMusicPlatformProgress() {
    const mp = getMusicPlatformState();
    const audio = mp.audio || state.musicNotification?.mediaNode || null;
    const duration = getMediaDuration(audio) || Math.max(0, Number(mp.currentTrack?.durationMs || 0) / 1000);
    const current = Math.max(0, Number(audio?.currentTime || 0));
    const percent = duration ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
    return { audio, duration, current, percent };
  }

  function getCurrentMusicPlatformLyric() {
    const mp = getMusicPlatformState();
    if (!mp.lyricsEnabled) return "";
    const { current } = getMusicPlatformProgress();
    if (mp.lyrics.length) {
      let index = 0;
      for (let i = 0; i < mp.lyrics.length; i += 1) {
        if (mp.lyrics[i].time <= current + 0.12) index = i;
        else break;
      }
      mp.activeLyricIndex = index;
      return mp.lyrics[index]?.text || "";
    }
    if (mp.plainLyrics) return mp.plainLyrics.split(/\r?\n/).filter(Boolean).slice(0, 2).join(" / ");
    return mp.lyricStatus || "";
  }

  function getMusicPlatformLyricContext() {
    const mp = getMusicPlatformState();
    if (!mp.lyricsEnabled) {
      return { previous: "", current: "субтитры выключены", next: "", tone: "disabled" };
    }
    const progress = getMusicPlatformProgress();
    if (mp.lyrics.length) {
      let index = 0;
      for (let i = 0; i < mp.lyrics.length; i += 1) {
        if (mp.lyrics[i].time <= progress.current + 0.12) index = i;
        else break;
      }
      mp.activeLyricIndex = index;
      return {
        previous: mp.lyrics[index - 1]?.text || "",
        current: mp.lyrics[index]?.text || "Играет мелодия",
        next: mp.lyrics[index + 1]?.text || "",
        tone: mp.lyrics[index]?.text ? "lyrics" : "melody"
      };
    }
    const plainLines = mp.plainLyrics
      ? mp.plainLyrics.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
      : [];
    if (plainLines.length) {
      return {
        previous: "",
        current: plainLines[0],
        next: plainLines[1] || "",
        tone: "lyrics"
      };
    }
    const status = String(mp.lyricStatus || "").trim();
    return {
      previous: "",
      current: status || "Играет мелодия",
      next: "",
      tone: status.includes("Ищу") ? "loading" : "melody"
    };
  }

  function renderMusicPlatformSubtitle() {
    const mp = getMusicPlatformState();
    const lyric = getMusicPlatformLyricContext();
    return `
      <div class="music-platform-subtitle ${mp.lyricsEnabled ? "" : "disabled"}" data-music-platform-subtitle data-lyric-tone="${escapeHtml(lyric.tone || "")}">
        <span class="music-platform-lyric-line previous" data-lyric-line="previous">${escapeHtml(lyric.previous || "")}</span>
        <strong class="music-platform-lyric-line current" data-lyric-line="current">${escapeHtml(lyric.current || "Играет мелодия")}</strong>
        <span class="music-platform-lyric-line next" data-lyric-line="next">${escapeHtml(lyric.next || "")}</span>
      </div>`;
  }

  function updateMusicPlatformSubtitleNode(root = el.musicPlatformContent) {
    const node = root?.querySelector?.("[data-music-platform-subtitle]");
    if (!node) return;
    const mp = getMusicPlatformState();
    const lyric = getMusicPlatformLyricContext();
    node.classList.toggle("disabled", mp.lyricsEnabled === false);
    node.dataset.lyricTone = lyric.tone || "";
    const previous = node.querySelector('[data-lyric-line="previous"]');
    const current = node.querySelector('[data-lyric-line="current"]');
    const next = node.querySelector('[data-lyric-line="next"]');
    if (previous && previous.textContent !== (lyric.previous || "")) previous.textContent = lyric.previous || "";
    if (current && current.textContent !== (lyric.current || "Играет мелодия")) current.textContent = lyric.current || "Играет мелодия";
    if (next && next.textContent !== (lyric.next || "")) next.textContent = lyric.next || "";
  }

  function applyMusicPlatformDynamicView() {
    if (!el.musicPlatformView || el.musicPlatformView.classList.contains("hidden")) return;
    const root = el.musicPlatformContent;
    if (!root) return;
    const mp = getMusicPlatformState();
    const { audio, duration, current, percent } = getMusicPlatformProgress();
    updateMusicPlatformSubtitleNode(root);
    root.querySelectorAll(".music-platform-progress-row").forEach((row) => {
      const spans = row.querySelectorAll("span");
      if (spans[0]) spans[0].textContent = formatMediaDuration(current);
      if (spans[1]) spans[1].textContent = duration ? formatMediaDuration(duration) : "0:00";
      const input = row.querySelector("[data-music-platform-progress]");
      if (input && document.activeElement !== input) input.value = String(Math.round(percent));
    });
    root.querySelectorAll('[data-music-platform-action="toggle"]').forEach((button) => {
      const isPlaying = Boolean(audio && !audio.paused && mp.currentTrack);
      button.title = isPlaying ? "pause" : "play";
      button.innerHTML = musicPlatformIcon(isPlaying ? "pause" : "play");
    });
    root.querySelectorAll(".music-platform-now").forEach((node) => {
      node.classList.toggle("playing", Boolean(audio && !audio.paused && mp.currentTrack));
    });
  }

  function syncMusicPlatformDynamicView() {
    const mp = getMusicPlatformState();
    if (mp.dynamicSyncRaf) return;
    mp.dynamicSyncRaf = window.requestAnimationFrame(() => {
      mp.dynamicSyncRaf = 0;
      applyMusicPlatformDynamicView();
    });
  }

  function findMusicPlatformTrackById(id = "") {
    const normalizedId = String(id || "");
    if (!normalizedId) return null;
    const mp = getMusicPlatformState();
    return [
      ...(mp.tracks || []),
      ...(mp.myVibeTracks || []),
      ...(mp.uploadedTracks || []),
      ...(mp.favoriteTracks || []),
      ...(mp.artistProfileTracks || []),
      ...(mp.queue || [])
    ].find((track) => String(track?.id || "") === normalizedId) || null;
  }

  function setMusicPlatformQueueForTrack(track) {
    const id = String(track?.id || "");
    if (!id) return;
    const mp = getMusicPlatformState();
    const pools = [
      mp.artistProfileTracks || [],
      mp.myVibeTracks || [],
      mp.tracks || [],
      mp.uploadedTracks || [],
      mp.favoriteTracks || []
    ];
    const pool = pools.find((items) => items.some((item) => String(item?.id || "") === id));
    if (pool?.length) mp.queue = dedupeMusicTracks(pool);
  }

  function ensureMusicPlatformView() {
    if (el.musicPlatformView) return el.musicPlatformView;
    const view = document.createElement("section");
    view.id = "musicPlatformView";
    view.className = "music-platform-view hidden";
    view.innerHTML = `
      <div class="music-platform-shell">
        <header class="music-platform-header">
          <button class="music-platform-back" type="button" data-music-platform-action="close">
            <img src="icons/angle-left.svg" width="18" height="18" alt="">
            <span>назад</span>
          </button>
          <div class="music-platform-heading">
            <h2>Музыка</h2>
            <p>ScpGram Music</p>
          </div>
        </header>
        <div id="musicPlatformContent" class="music-platform-content"></div>
      </div>`;
    document.body.appendChild(view);
    el.musicPlatformView = view;
    el.musicPlatformContent = view.querySelector("#musicPlatformContent");
    view.addEventListener("submit", (event) => {
      const form = event.target instanceof Element ? event.target.closest("[data-music-platform-search-form]") : null;
      if (!form) return;
      event.preventDefault();
      const input = form.querySelector("[data-music-platform-search]");
      searchAndRenderMusicPlatform(input?.value || MUSIC_PLATFORM_FALLBACK_QUERY);
    });
    view.addEventListener("input", (event) => {
      const fileInput = event.target instanceof Element ? event.target.closest("[data-music-platform-file-input]") : null;
      if (fileInput) {
        const files = Array.from(fileInput.files || []);
        if (!files.length) return;
        const mp = getMusicPlatformState();
        mp.loading = true;
        mp.error = "";
        renderMusicPlatformView();
        saveUploadedMusicFiles(files)
          .then(async (tracks) => {
            await refreshUploadedMusicPlatformTracks({ render: false });
            if (tracks[0] && !mp.currentTrack) mp.currentTrack = findMusicPlatformTrackById(tracks[0].id) || tracks[0];
            setStatus(el.appStatusBar, `Загружено треков: ${tracks.length}.`, "success");
          })
          .catch((error) => setStatus(el.appStatusBar, describeError(error), "error"))
          .finally(() => {
            mp.loading = false;
            fileInput.value = "";
            renderMusicPlatformView();
          });
        return;
      }
      const progress = event.target instanceof Element ? event.target.closest("[data-music-platform-progress]") : null;
      if (progress) {
        const mp = getMusicPlatformState();
        const audio = mp.audio || null;
        const duration = getMediaDuration(audio);
        if (audio && duration) audio.currentTime = (Number(progress.value || 0) / 100) * duration;
        syncMusicPlatformView();
        return;
      }
      const input = event.target instanceof Element ? event.target.closest("[data-music-platform-search]") : null;
      if (!input) return;
      const mp = getMusicPlatformState();
      mp.query = input.value;
      window.clearTimeout(mp.searchTimer);
      mp.searchTimer = window.setTimeout(() => searchAndRenderMusicPlatform(input.value), 450);
    });
    view.addEventListener("click", (event) => {
      const actionNode = event.target instanceof Element ? event.target.closest("[data-music-platform-action]") : null;
      const artistNode = event.target instanceof Element ? event.target.closest("[data-platform-artist-id]") : null;
      const trackNode = event.target instanceof Element ? event.target.closest("[data-platform-track-id]") : null;
      const action = actionNode?.dataset?.musicPlatformAction || "";
      if (!action && !trackNode && !artistNode) return;
      event.preventDefault();
      event.stopPropagation();
      const mp = getMusicPlatformState();
      const track = trackNode ? findMusicPlatformTrackById(trackNode.dataset.platformTrackId) : mp.currentTrack;
      const artist = artistNode ? findMusicPlatformArtistById(artistNode.dataset.platformArtistId) : null;
      if (action === "close") closeMusicPlatformTab(true);
      if (action === "details" && track) {
        mp.detailTrack = track;
        renderMusicPlatformView();
        return;
      }
      if (action === "details-back") {
        mp.detailTrack = null;
        renderMusicPlatformView();
        return;
      }
      if (action === "artist-back") {
        mp.artistProfile = null;
        mp.artistProfileTracks = [];
        mp.artistProfileRelated = [];
        renderMusicPlatformView();
        return;
      }
      if (action === "upload") {
        el.musicPlatformFileInput?.click();
        return;
      }
      if (action === "my-vibe-refresh") {
        loadMyVibeRadio({ force: true, render: true }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        return;
      }
      if (action === "artist-open" && artist) {
        openMusicArtistProfile(artist).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        return;
      }
      if (action === "artist-subscribe" && artist) {
        toggleMusicArtistSubscription(artist.name).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        return;
      }
      if (action === "api-toggle") {
        const next = !getMusicPlatformUseApi();
        saveMusicPlatformPrefs({ useApi: next });
        setStatus(el.appStatusBar, next ? "API-поиск музыки включён." : "API-поиск музыки выключен.", "success");
        loadMusicPlatformHome({ force: true, render: false }).catch(() => {});
        renderMusicPlatformView();
        return;
      }
      if (action === "mode") cycleMusicPlatformMode();
      if (action === "lyrics") {
        mp.lyricsEnabled = !mp.lyricsEnabled;
        saveMusicPlatformPrefs({ lyricsEnabled: mp.lyricsEnabled });
        renderMusicPlatformView();
      }
      if (action === "prev") {
        const previous = getNextMusicPlatformTrack(-1);
        if (previous) playMusicPlatformTrack(previous, { autoplay: true }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }
      if (action === "next") {
        const next = getNextMusicPlatformTrack(1);
        if (next) playMusicPlatformTrack(next, { autoplay: true }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }
      if (action === "toggle") {
        const audio = mp.currentTrack ? ensureMusicPlatformAudio(mp.currentTrack) : null;
        if (!audio && mp.tracks[0]) playMusicPlatformTrack(mp.tracks[0], { autoplay: true }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        else if (audio?.paused) audio.play().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        else audio?.pause();
      }
      if (action === "favorite" && track) toggleMusicTrackFavorite(track);
      if (action === "profile" && track) setMusicPlatformTrackToProfile(track).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      if (!action && track) {
        setMusicPlatformQueueForTrack(track);
        playMusicPlatformTrack(track, { autoplay: true }).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
      }
    });
    return view;
  }

  function musicPlatformIcon(name) {
    const icons = {
      heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z"/>',
      play: '<path d="M8 5v14l11-7Z"/>',
      pause: '<path d="M7 5h4v14H7z"/><path d="M13 5h4v14h-4z"/>',
      prev: '<path d="M19 20 9 12l10-8v16Z"/><path d="M5 19V5h2v14H5Z"/>',
      next: '<path d="m5 4 10 8L5 20V4Z"/><path d="M17 5h2v14h-2V5Z"/>',
      shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="m4 4 5 5"/>',
      repeat: '<path d="m17 1 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 23-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
      "repeat-one": '<path d="m17 1 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 23-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><path d="M12 9v6"/><path d="m10 11 2-2 2 2"/>',
      stop: '<path d="M7 7h10v10H7z"/>',
      captions: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 11h3"/><path d="M13 11h3"/><path d="M8 15h8"/>',
      upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M20 16v4H4v-4"/>',
      user: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'
    };
    return `<svg class="music-platform-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.play}</svg>`;
  }

  function getMusicPlatformModeIcon(mode) {
    if (mode === "loop") return "repeat";
    if (mode === "one") return "repeat-one";
    if (mode === "stop") return "stop";
    return "shuffle";
  }

  function getMusicPlatformRepeatIcon(mode) {
    return mode === "one" ? "repeat-one" : "repeat";
  }

  function renderMusicPlatformTrackList(tracks = [], emptyText = "Пока пусто.") {
    const normalized = dedupeMusicTracks(tracks);
    if (!normalized.length) return `<div class="music-platform-empty">${escapeHtml(emptyText)}</div>`;
    const currentId = String(getMusicPlatformState().currentTrack?.id || "");
    return normalized.map((item) => {
      const active = currentId && currentId === String(item.id);
      return `
        <button class="music-platform-track ${active ? "active" : ""}" type="button" data-platform-track-id="${escapeHtml(item.id)}">
          <span class="music-platform-track-cover">${item.artworkUrl ? `<img src="${escapeHtml(item.artworkUrl)}" alt="" loading="lazy" decoding="async">` : `<img src="icons/music-placeholder.svg" alt="" loading="lazy" decoding="async">`}</span>
          <span class="music-platform-track-main">
            <strong>${escapeHtml(item.title)}</strong>
            <small>${escapeHtml(item.artist)}${item.album ? ` • ${escapeHtml(item.album)}` : ""}</small>
          </span>
          <span class="music-platform-track-actions">
            <span class="music-platform-track-time">${item.durationMs ? formatMediaDuration(item.durationMs / 1000) : "0:00"}</span>
          </span>
        </button>`;
    }).join("");
  }

  function renderMusicPlatformArtistList(artists = [], emptyText = "Артисты не найдены.") {
    const normalized = dedupeMusicArtists(artists, getMusicPlatformState().query);
    if (!normalized.length) return `<div class="music-platform-empty">${escapeHtml(emptyText)}</div>`;
    return normalized.map((artist) => {
      const subscribed = isMusicArtistSubscribed(artist.name);
      const avatar = safeImageUrl(artist.avatarUrl || "");
      return `
        <article class="music-platform-artist" data-platform-artist-id="${escapeHtml(artist.id)}">
          <button class="music-platform-artist-main" type="button" data-music-platform-action="artist-open">
            <span class="music-platform-artist-avatar">${avatar ? `<img src="${escapeHtml(avatar)}" alt="">` : `<span>${escapeHtml((artist.name || "A").slice(0, 1).toUpperCase())}</span>`}</span>
            <span>
              <strong>${escapeHtml(artist.name)}</strong>
              <small>${escapeHtml((artist.sources || [artist.source]).filter(Boolean).join(" + ") || "artist")}</small>
            </span>
          </button>
          <button class="music-platform-artist-subscribe ${subscribed ? "active" : ""}" type="button" data-music-platform-action="artist-subscribe">${subscribed ? "подписан" : "подписаться"}</button>
        </article>`;
    }).join("");
  }

  function renderMusicPlatformArtistSection(title, artists, emptyText) {
    return `
      <section class="music-platform-playlist">
        <h3>${escapeHtml(title)}</h3>
        <div class="music-platform-results">${renderMusicPlatformArtistList(artists, emptyText)}</div>
      </section>`;
  }

  function renderMusicArtistProfile() {
    const mp = getMusicPlatformState();
    const artist = normalizeMusicPlatformArtist(mp.artistProfile || {});
    if (!artist) return "";
    const avatar = safeImageUrl(artist.avatarUrl || "");
    const subscribed = isMusicArtistSubscribed(artist.name);
    const related = (mp.artistProfileRelated || []).slice(0, 8).map((name) => `<span>${escapeHtml(name)}</span>`).join("");
    return `
      <section class="music-platform-artist-profile" data-platform-artist-id="${escapeHtml(artist.id)}">
        <button class="music-platform-back music-platform-artist-back" type="button" data-music-platform-action="artist-back">
          <img src="icons/back.svg" alt=""> назад
        </button>
        <div class="music-platform-artist-profile-head">
          <span class="music-platform-artist-profile-avatar">${avatar ? `<img src="${escapeHtml(avatar)}" alt="">` : `<span>${escapeHtml((artist.name || "A").slice(0, 1).toUpperCase())}</span>`}</span>
          <div>
            <h3>${escapeHtml(artist.name)}</h3>
            <p>${escapeHtml((artist.sources || [artist.source]).filter(Boolean).join(" + ") || "artist")}</p>
          </div>
        </div>
        <button class="music-platform-profile-btn" type="button" data-music-platform-action="artist-subscribe">${subscribed ? "отписаться" : "подписаться на автора"}</button>
        ${related ? `<div class="music-platform-artist-pills">${related}</div>` : ""}
        ${mp.artistProfileLoading ? `<div class="music-platform-empty">Загружаю профиль артиста...</div>` : renderMusicPlatformSection("Треки артиста", mp.artistProfileTracks, "У этого артиста пока нет доступных превью.")}
      </section>`;
  }

  function renderMusicPlatformSection(title, tracks, emptyText) {
    return `
      <section class="music-platform-playlist">
        <h3>${escapeHtml(title)}</h3>
        <div class="music-platform-results">${renderMusicPlatformTrackList(tracks, emptyText)}</div>
      </section>`;
  }

  function renderMusicPlatformMiniQueue(currentTrack = null) {
    const queue = dedupeMusicTracks(getMusicPlatformQueue());
    const currentId = String(currentTrack?.id || getMusicPlatformState().currentTrack?.id || "");
    const currentIndex = queue.findIndex((track) => String(track?.id || "") === currentId);
    const ordered = currentIndex >= 0
      ? queue.slice(currentIndex + 1).concat(queue.slice(0, currentIndex))
      : queue.slice();
    const nextTracks = ordered
      .filter((track) => String(track?.id || "") !== currentId)
      .slice(0, 3);
    if (!nextTracks.length) {
      return `
        <section class="music-platform-mini-queue empty">
          <h3>Очередь</h3>
          <div class="music-platform-mini-queue-empty">Следующие треки появятся здесь</div>
        </section>`;
    }
    return `
      <section class="music-platform-mini-queue">
        <h3>Следующее</h3>
        <div class="music-platform-mini-queue-list">
          ${nextTracks.map((item) => {
            const artwork = safeImageUrl(item.artworkUrl || item.coverDataUrl || "");
            return `
              <button class="music-platform-mini-queue-item" type="button" data-platform-track-id="${escapeHtml(item.id)}">
                <span class="music-platform-mini-queue-cover">${artwork ? `<img src="${escapeHtml(artwork)}" alt="" loading="lazy" decoding="async">` : `<img src="icons/music-placeholder.svg" alt="" loading="lazy" decoding="async">`}</span>
                <span class="music-platform-mini-queue-main">
                  <strong>${escapeHtml(item.title || "Трек")}</strong>
                  <small>${escapeHtml(item.artist || "Автор")}</small>
                </span>
                <span class="music-platform-mini-queue-time">${item.durationMs ? formatMediaDuration(item.durationMs / 1000) : ""}</span>
              </button>`;
          }).join("")}
        </div>
      </section>`;
  }

  function renderMusicPlatformTrackDetail(track) {
    const normalized = normalizeMusicPlatformTrack(track);
    if (!normalized) return "";
    const mp = getMusicPlatformState();
    const { audio, duration, current, percent } = getMusicPlatformProgress();
    const mode = getMusicPlatformModeMeta(mp.mode);
    const isPlaying = Boolean(audio && !audio.paused && String(mp.currentTrack?.id || "") === String(normalized.id));
    const artwork = safeImageUrl(normalized.artworkUrl || "");
    return `
      <section class="music-platform-detail">
        <button class="music-platform-back music-platform-detail-back" type="button" data-music-platform-action="details-back">
          <img src="icons/back.svg" alt=""> назад
        </button>
        <div class="music-platform-cover ${artwork ? "has-cover" : ""}">
          ${artwork ? `<img src="${escapeHtml(artwork)}" alt="">` : `<span>нет обложки</span>`}
        </div>
        <button class="music-platform-title-card" type="button" data-platform-track-id="${escapeHtml(normalized.id)}">
          <h3>${escapeHtml(normalized.title)}</h3>
          <p>${escapeHtml(normalized.artist)}</p>
        </button>
        <div class="music-platform-controls">
          <button type="button" data-music-platform-action="mode" title="shuffle">${musicPlatformIcon("shuffle")}</button>
          <button type="button" data-music-platform-action="prev" title="previous">${musicPlatformIcon("prev")}</button>
          <button class="music-platform-main-play" type="button" data-music-platform-action="toggle" title="${isPlaying ? "pause" : "play"}">${musicPlatformIcon(isPlaying ? "pause" : "play")}</button>
          <button type="button" data-music-platform-action="next" title="next">${musicPlatformIcon("next")}</button>
          <button type="button" data-music-platform-action="mode" title="${escapeHtml(mode.label)}">${musicPlatformIcon(getMusicPlatformRepeatIcon(mode.short))}</button>
        </div>
        <div class="music-platform-progress-row">
          <span>${formatMediaDuration(current)}</span>
          <input data-music-platform-progress type="range" min="0" max="100" value="${percent}">
          <span>${duration ? formatMediaDuration(duration) : "0:00"}</span>
        </div>
        ${renderMusicPlatformMiniQueue(normalized)}
      </section>`;
  }

  function renderMusicPlatformView() {
    const mp = getMusicPlatformState();
    ensureMusicPlatformView();
    const track = mp.currentTrack || mp.tracks[0] || null;
    const { audio, duration, current, percent } = getMusicPlatformProgress();
    const mode = getMusicPlatformModeMeta(mp.mode);
    const lyric = getCurrentMusicPlatformLyric();
    const isPlaying = Boolean(audio && !audio.paused && track);
    const artwork = safeImageUrl(track?.artworkUrl || "");
    const isSearch = Boolean(String(mp.query || "").trim());
    const uploadedTracks = mp.uploadedTracks || [];
    const favoriteTracks = getMusicPlatformLibrary().favorites;
    const currentFavorite = track ? isMusicTrackFavorite(track) : false;
    const vibeLabel = mp.myVibeCollaborators?.length
      ? `my vibe: ${mp.myVibeCollaborators.slice(0, 4).join(", ")}`
      : "my vibe";
    if (mp.detailTrack) {
      el.musicPlatformContent.innerHTML = `
        <input class="music-platform-file-input" data-music-platform-file-input type="file" accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a,.aac,.opus,.weba" multiple>
        ${renderMusicPlatformTrackDetail(mp.detailTrack)}`;
      el.musicPlatformFileInput = el.musicPlatformContent.querySelector("[data-music-platform-file-input]");
      return;
    }
    const platformSections = mp.artistProfile
      ? renderMusicArtistProfile()
      : isSearch
        ? [
          renderMusicPlatformArtistSection("Артисты", mp.artistResults, "Артисты не найдены."),
          renderMusicPlatformSection("Треки", mp.tracks, "Ничего не найдено.")
        ].join("")
        : [
          renderMusicPlatformSection(vibeLabel, mp.myVibeTracks, getMusicPlatformUseApi() ? "Добавь треки в Любимое, и радио соберёт похожих артистов." : "Включи API, чтобы собрать my vibe."),
          renderMusicPlatformSection("Загружено", uploadedTracks, "Загрузи музыкальные файлы, и они появятся здесь."),
          renderMusicPlatformSection("Любимое", favoriteTracks, "Добавь треки в Любимое.")
        ].join("");
    el.musicPlatformContent.innerHTML = `
      <input class="music-platform-file-input" data-music-platform-file-input type="file" accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a,.aac,.opus,.weba" multiple>
      <section class="music-platform-now ${isPlaying ? "playing" : ""}">
        <div class="music-platform-cover ${artwork ? "has-cover" : ""}">
          ${artwork ? `<img src="${escapeHtml(artwork)}" alt="">` : `<span>нет обложки</span>`}
        </div>
        <button class="music-platform-title-card" type="button" data-music-platform-action="details" ${track ? "" : "disabled"}>
          <h3>${escapeHtml(track?.title || "название песни")}</h3>
          <p>${escapeHtml(track?.artist || "автор")}</p>
        </button>
        ${renderMusicPlatformSubtitle()}
        <div class="music-platform-controls">
          <button type="button" data-music-platform-action="mode" title="shuffle">${musicPlatformIcon("shuffle")}</button>
          <button type="button" data-music-platform-action="prev" title="previous">${musicPlatformIcon("prev")}</button>
          <button class="music-platform-main-play" type="button" data-music-platform-action="toggle" title="${isPlaying ? "pause" : "play"}">${musicPlatformIcon(isPlaying ? "pause" : "play")}</button>
          <button type="button" data-music-platform-action="next" title="next">${musicPlatformIcon("next")}</button>
          <button type="button" data-music-platform-action="mode" title="${escapeHtml(mode.label)}">${musicPlatformIcon(getMusicPlatformRepeatIcon(mode.short))}</button>
        </div>
        <div class="music-platform-progress-row">
          <span>${formatMediaDuration(current)}</span>
          <input data-music-platform-progress type="range" min="0" max="100" value="${percent}">
          <span>${duration ? formatMediaDuration(duration) : "0:00"}</span>
        </div>
        ${renderMusicPlatformMiniQueue(track)}
        <div class="music-platform-social-actions">
          <button type="button" data-music-platform-action="favorite" ${track ? "" : "disabled"}>${musicPlatformIcon("heart")}<span>${currentFavorite ? "в любимом" : "в любимое"}</span></button>
          <button type="button" data-music-platform-action="upload">${musicPlatformIcon("upload")}<span>загрузить файлы</span></button>
        </div>
        <button class="music-platform-profile-btn" type="button" data-music-platform-action="profile" ${track ? "" : "disabled"}>установить в профиль</button>
      </section>
      <form class="music-platform-search" data-music-platform-search-form>
        <input data-music-platform-search type="search" value="${escapeHtml(mp.query || "")}" placeholder="${getMusicPlatformUseApi() ? "поиск треков и артистов..." : "поиск по загруженным файлам..."}">
        <button type="submit">найти</button>
      </form>
      <div class="music-platform-source-row">
        <button type="button" data-music-platform-action="upload">загрузить музыку</button>
        <button type="button" data-music-platform-action="api-toggle">${getMusicPlatformUseApi() ? "API включён" : "API выключен"}</button>
        <button type="button" data-music-platform-action="my-vibe-refresh">обновить my vibe</button>
      </div>
      <div class="music-platform-status">${mp.loading || mp.homeLoading || mp.myVibeLoading ? "Загружаю музыку..." : escapeHtml(mp.error || mode.label)}</div>
      ${platformSections}`;
    el.musicPlatformFileInput = el.musicPlatformContent.querySelector("[data-music-platform-file-input]");
  }

  renderMusicPlatformView = function renderMusicPlatformViewLocalUploadsOnly() {
    const mp = getMusicPlatformState();
    ensureMusicPlatformView();
    const track = mp.currentTrack || mp.uploadedTracks?.[0] || mp.tracks?.[0] || null;
    const { audio, duration, current, percent } = getMusicPlatformProgress();
    const mode = getMusicPlatformModeMeta(mp.mode);
    const lyric = getCurrentMusicPlatformLyric();
    const isPlaying = Boolean(audio && !audio.paused && track);
    const artwork = safeImageUrl(track?.artworkUrl || track?.coverDataUrl || "");
    const isSearch = Boolean(String(mp.query || "").trim());
    const visibleTracks = isSearch ? (mp.tracks || []) : (mp.uploadedTracks || []);
    if (mp.detailTrack) {
      el.musicPlatformContent.innerHTML = `
        <input class="music-platform-file-input" data-music-platform-file-input type="file" accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a,.aac,.opus,.weba" multiple>
        ${renderMusicPlatformTrackDetail(mp.detailTrack)}`;
      el.musicPlatformFileInput = el.musicPlatformContent.querySelector("[data-music-platform-file-input]");
      return;
    }
    el.musicPlatformContent.innerHTML = `
      <input class="music-platform-file-input" data-music-platform-file-input type="file" accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a,.aac,.opus,.weba" multiple>
      <section class="music-platform-now ${isPlaying ? "playing" : ""}">
        <div class="music-platform-cover ${artwork ? "has-cover" : ""}">
          ${artwork ? `<img src="${escapeHtml(artwork)}" alt="">` : `<span>нет обложки</span>`}
        </div>
        <button class="music-platform-title-card" type="button" data-music-platform-action="details" ${track ? "" : "disabled"}>
          <h3>${escapeHtml(track?.title || "название песни")}</h3>
          <p>${escapeHtml(track?.artist || "автор")}</p>
        </button>
        ${renderMusicPlatformSubtitle()}
        <div class="music-platform-controls">
          <button type="button" data-music-platform-action="mode" title="shuffle">${musicPlatformIcon("shuffle")}</button>
          <button type="button" data-music-platform-action="prev" title="previous">${musicPlatformIcon("prev")}</button>
          <button class="music-platform-main-play" type="button" data-music-platform-action="toggle" title="${isPlaying ? "pause" : "play"}">${musicPlatformIcon(isPlaying ? "pause" : "play")}</button>
          <button type="button" data-music-platform-action="next" title="next">${musicPlatformIcon("next")}</button>
          <button type="button" data-music-platform-action="mode" title="${escapeHtml(mode.label)}">${musicPlatformIcon(getMusicPlatformRepeatIcon(mode.short))}</button>
        </div>
        <div class="music-platform-progress-row">
          <span>${formatMediaDuration(current)}</span>
          <input data-music-platform-progress type="range" min="0" max="100" value="${percent}">
          <span>${duration ? formatMediaDuration(duration) : "0:00"}</span>
        </div>
        ${renderMusicPlatformMiniQueue(track)}
        <div class="music-platform-social-actions">
          <button type="button" data-music-platform-action="upload">${musicPlatformIcon("upload")}<span>загрузить файлы</span></button>
        </div>
        <button class="music-platform-profile-btn" type="button" data-music-platform-action="profile" ${track ? "" : "disabled"}>установить в профиль</button>
      </section>
      <form class="music-platform-search" data-music-platform-search-form>
        <input data-music-platform-search type="search" value="${escapeHtml(mp.query || "")}" placeholder="поиск по загруженной музыке...">
        <button type="submit">найти</button>
      </form>
      <div class="music-platform-source-row">
        <button type="button" data-music-platform-action="upload">загрузить музыку</button>
      </div>
      <div class="music-platform-status">${mp.loading || mp.homeLoading ? "Загружаю музыку..." : escapeHtml(mp.error || mode.label)}</div>
      ${renderMusicPlatformSection(isSearch ? "Найдено в загруженном" : "Загружено", visibleTracks, isSearch ? "В загруженных файлах ничего не найдено." : "Загрузите аудиофайлы, и они появятся здесь.")}`;
    el.musicPlatformFileInput = el.musicPlatformContent.querySelector("[data-music-platform-file-input]");
  };

  function syncMusicPlatformView() {
    if (!el.musicPlatformView || el.musicPlatformView.classList.contains("hidden")) return;
    renderMusicPlatformView();
  }

  async function setMusicPlatformTrackToProfile(track) {
    if (!track || !state.me) return;
    let musicUrl = track.audioUrl;
    if (track.local && track.blob) {
      musicUrl = await blobToDataUrl(track.blob);
    }
    cacheMediaPayload({
      type: "music",
      mimeType: track.fileType || track.blob?.type || "audio/mpeg",
      dataUrl: musicUrl,
      name: track.fileName || track.title || "music",
      size: track.fileSize || track.blob?.size || 0
    }, { category: "music" });
    if (track.artworkUrl || track.coverDataUrl) {
      cacheMediaPayload({
        type: "image",
        dataUrl: track.artworkUrl || track.coverDataUrl,
        name: `${track.title || "music"} cover`
      }, { category: "photos" });
    }
    await saveProfileChanges({
      musicUrl,
      musicTitle: track.title,
      musicArtist: track.artist,
      musicCoverDataUrl: track.artworkUrl || track.coverDataUrl || "",
      musicSourceId: track.id || "",
      musicPlaylist: buildProfileMusicPlaylistPatch(track, musicUrl)
    });
    setStatus(el.appStatusBar, "Трек из музыкальной платформы установлен в профиль.", "success");
    renderMusicPlatformView();
  }

  function openMusicPlatformTab() {
    ensureMusicPlatformView();
    dismissSettingsSurface?.();
    clearBodyModes();
    document.body.classList.remove("mobile-chat-open", "news-home-mode", "calls-home-mode", "settings-home-mode", "profile-home-mode");
    document.body.classList.add("music-platform-mode");
    el.createChatBtn?.classList.add("hidden");
    if (el.createChatBtn) el.createChatBtn.style.setProperty("display", "none", "important");
    state.activeTab = "music";
    el.musicPlatformView.classList.remove("hidden");
    renderMusicPlatformView();
    updateMobileTabBarState?.();
    const mp = getMusicPlatformState();
    if (!mp.homeLoaded && !mp.homeLoading) loadMusicPlatformHome({ render: true }).catch(() => {});
    if (mp.query && !mp.tracks.length && !mp.loading) searchAndRenderMusicPlatform(mp.query).catch(() => {});
  }

  function closeMusicPlatformTab(returnToChats = false) {
    if (el.musicPlatformView) el.musicPlatformView.classList.add("hidden");
    document.body.classList.remove("music-platform-mode");
    el.createChatBtn?.classList.remove("hidden");
    if (el.createChatBtn) el.createChatBtn.style.removeProperty("display");
    if (returnToChats) {
      backToChats();
      renderChatList();
    }
  }

  function ensureMusicPlatformEntrypoints() {
    const tabs = document.querySelector("#chatList.scp-main-menu .list-tabs") || document.querySelector("#chatList .list-tabs");
    if (tabs && !document.getElementById("musicPlatformTopBtn")) {
      const button = document.createElement("button");
      button.id = "musicPlatformTopBtn";
      button.type = "button";
      button.className = "list-tab scp-main-menu-tab music-platform-top-btn";
      button.textContent = "музыка";
      button.addEventListener("click", openMusicPlatformTab);
      tabs.appendChild(button);
      if (typeof configureMainMenuButton === "function") configureMainMenuButton(button, "музыка", "scp-main-menu-tab");
    }
  }

  function ensureInstantLoadingToast() {
    if (el.instantLoadingToast) return el.instantLoadingToast;
    const node = document.createElement("div");
    node.id = "instantLoadingToast";
    node.className = "instant-loading-toast hidden";
    node.textContent = "Загружаю...";
    document.body.appendChild(node);
    el.instantLoadingToast = node;
    return node;
  }

  function runWhenStartupIdle(callback, timeout = 1500) {
    if (typeof callback !== "function") return;
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(callback, { timeout: Math.max(500, Number(timeout || 1500)) });
      return;
    }
    window.setTimeout(callback, Math.max(0, Number(timeout || 0)));
  }

  function showInstantLoadingToast(text = "Загружаю...") {
    const node = ensureInstantLoadingToast();
    const token = `${Date.now()}:${Math.random()}`;
    node.dataset.token = token;
    node.textContent = text;
    node.classList.remove("hidden");
    return token;
  }

  function ensureChatLoadingIndicator() {
    const chat = el.chat || document.getElementById("chat");
    if (!chat || chat.querySelector(".scp-chat-loading-indicator")) return;
    const loader = document.createElement("div");
    loader.className = "scp-chat-loading-indicator";
    loader.setAttribute("role", "status");
    loader.setAttribute("aria-label", "Загрузка чата");
    loader.innerHTML = '<img src="icons/circular-indeterminate-progress.svg" width="40" height="41" alt="">';
    chat.appendChild(loader);
  }
  ensureChatLoadingIndicator();

  function hideInstantLoadingToast(token = "") {
    const node = ensureInstantLoadingToast();
    if (token && node.dataset.token !== token) return;
    node.classList.add("hidden");
  }

  function installMusicPlatformFeature() {
    if (state.musicPlatformFeatureInstalled) return;
    state.musicPlatformFeatureInstalled = true;

    const baseMusicInitMainMenuChrome = initMainMenuChrome;
    initMainMenuChrome = function initMainMenuChromeWithMusicPlatform() {
      const result = baseMusicInitMainMenuChrome();
      ensureMusicPlatformEntrypoints();
      return result;
    };

    const baseMusicSetActiveTab = setActiveTab;
    setActiveTab = function setActiveTabWithMusicPlatform(tab) {
      if (tab === "music") {
        openMusicPlatformTab();
        return;
      }
      closeMusicPlatformTab(false);
      return baseMusicSetActiveTab(tab);
    };

    runWhenStartupIdle(() => {
      if (state.musicPlatformReleaseTimer) return;
      state.musicPlatformReleaseTimer = window.setInterval(() => {
        checkSubscribedMusicReleases().catch(() => {});
      }, 30 * 60 * 1000);
    }, 2500);

    const baseInstantOpenChat = openChat;
    openChat = async function openChatInstant(chatId) {
      const normalizedChatId = Number(chatId || 0);
      const chat = findChatById(normalizedChatId);
      if (!normalizedChatId || !chat) return baseInstantOpenChat(chatId);
      const previousChatId = Number(state.activeChatId || 0);
      if (previousChatId && previousChatId !== normalizedChatId) persistActiveDraft?.();
      state.activeChatId = normalizedChatId;
      setActiveTab("chats");
      if (window.innerWidth <= 768) document.body.classList.add("mobile-chat-open");
      updateHeader(chat);
      renderChatList();
      renderMessages(normalizedChatId);
      syncComposerDraft(normalizedChatId);
      renderReplyBar();
      renderEditBar();
      renderChatSearchBar();
      placeMusicNotification();
      forceScrollMessagesToLatest(normalizedChatId, 5);
      const cachedCount = (state.messagesByChatId.get(normalizedChatId) || []).length;
      const token = showInstantLoadingToast(cachedCount ? "Обновляю чат..." : "Загружаю чат...");
      try {
        return await baseInstantOpenChat(chatId);
      } finally {
        hideInstantLoadingToast(token);
      }
    };

    const baseInstantOpenUserProfile = openUserProfile;
    openUserProfile = async function openUserProfileInstant(userIdOrProfile) {
      const profile = typeof userIdOrProfile === "object" && userIdOrProfile
        ? userIdOrProfile
        : (typeof getUserLikeById === "function" ? getUserLikeById(Number(userIdOrProfile)) : null);
      const token = showInstantLoadingToast("Загружаю профиль...");
      if (profile?.id) {
        activateCentralProfilePage();
        renderProfileV3Page(el.profileHome, profile, { isOwnProfile: Number(profile.id) === Number(state.me?.id || 0) });
      }
      try {
        return await baseInstantOpenUserProfile(userIdOrProfile);
      } finally {
        hideInstantLoadingToast(token);
      }
    };

    const baseInstantOpenChatProfile = openChatProfile;
    openChatProfile = async function openChatProfileInstant(chatIdOrChat) {
      const baseChat = typeof chatIdOrChat === "object" && chatIdOrChat
        ? chatIdOrChat
        : findChatById(Number(chatIdOrChat));
      const token = showInstantLoadingToast("Загружаю профиль чата...");
      if (baseChat?.id) {
        activateCentralProfilePage();
        renderChatProfilePage({
          ...baseChat,
          id: baseChat.id,
          type: baseChat.type,
          membersCount: baseChat.membersCount,
          isMember: true
        }, baseChat);
      }
      try {
        return await baseInstantOpenChatProfile(chatIdOrChat);
      } finally {
        hideInstantLoadingToast(token);
      }
    };
  }

  function getMobileTabView() {
    if (document.body.classList.contains("music-platform-mode")) return "music";
    if (document.body.classList.contains("settings-home-mode")) return "settings";
    if (document.body.classList.contains("profile-home-mode")) return "profile";
    return "chats";
  }

  function updateMobileTabBarState() {
    const bar = document.getElementById("scpMobileTabBar");
    if (!bar) return;
    const active = getMobileTabView();
    const peerProfileOpen = active === "profile" && el.profileHome?.classList?.contains("scp-profile-peer");
    const chatOpen = document.body.classList.contains("mobile-chat-open")
      && active !== "settings"
      && active !== "profile";
    const layoutHidden = document.getElementById("layout")?.classList.contains("hidden");
    bar.dataset.active = active;
    bar.classList.toggle("hidden", Boolean(peerProfileOpen || chatOpen || layoutHidden));
    bar.querySelectorAll("[data-mobile-tab]").forEach((button) => {
      button.classList.toggle("active", button.dataset.mobileTab === active);
    });
  }

  function switchMobileTab(tab) {
    if (tab === "music") {
      openMusicPlatformTab();
      window.setTimeout(updateMobileTabBarState, 0);
      return;
    }
    closeMusicPlatformTab(false);
    if (tab === "settings") {
      showSettingsHome("");
      window.setTimeout(updateMobileTabBarState, 0);
      return;
    }
    if (tab === "profile") {
      dismissSettingsSurface();
      openProfileHome();
      window.setTimeout(updateMobileTabBarState, 0);
      return;
    }
    dismissSettingsSurface();
    backToChats();
    renderChatList();
    window.setTimeout(updateMobileTabBarState, 0);
  }

  
  
  function ensureMobileDrawerStructure() {
    if (window.innerWidth > 900) return;

    const sidebar = document.getElementById("sidebar");
    const nav = sidebar?.querySelector(".sidebar-nav");
    const account = sidebar?.querySelector(".sidebar-account");
    const accountMenu = document.getElementById("sidebarAccountMenu");
    const createBtn = document.getElementById("sidebarCreateChatBtn");

    if (!sidebar || !nav || !account || !accountMenu) return;

    // Mobile uses the SAME sidebar structure as desktop. The only mobile-only
    // element is the hamburger button that toggles the sidebar drawer.
    // Remove any legacy mobile-only drawer header that may have been injected.
    const legacyHead = sidebar.querySelector(".mobile-drawer-head");
    legacyHead?.remove();

    // Keep the account block intact and in its desktop order.
    if (account.parentElement !== sidebar) sidebar.insertBefore(account, sidebar.firstElementChild);
    account.classList.remove("mobile-drawer-profile");

    // Keep account dropdown inside the account block, exactly like desktop.
    if (accountMenu.parentElement !== account) account.appendChild(accountMenu);
    accountMenu.classList.remove("mobile-drawer-account-menu");

    // Keep the existing navigation order and real labels/icons.
    accountMenu.querySelector(".mobile-drawer-accounts-title")?.remove();
    createBtn?.classList.remove("mobile-drawer-create");

    // Do not add/replace any navigation items here. Desktop and mobile must
    // share the same sidebar markup and interactions.
  }

function setMobileBurgerMenu(open) {
    document.body.classList.toggle("mobile-menu-open", Boolean(open));

    const button = document.getElementById("mobileBurgerBtn");
    const overlay = document.getElementById("mobileMenuOverlay");

    button?.setAttribute("aria-expanded", open ? "true" : "false");
    overlay?.classList.toggle("visible", Boolean(open));

    if (open) {
      window.setTimeout(() => {
        const first = document.querySelector(
          "#sidebar .sidebar-nav-item, #sidebar #profileBtn"
        );
        first?.focus?.();
      }, 60);
    }
  }

  function toggleMobileBurgerMenu() {
    setMobileBurgerMenu(!document.body.classList.contains("mobile-menu-open"));
  }

  function ensureMobileBurgerMenu() {
    // Mobile drawer navigation was removed from the product.
    if (window.innerWidth <= 900) return;
    const chatHeader = document.querySelector("#chatList .chat-list-header");
    if (!chatHeader) return;

    let button = document.getElementById("mobileBurgerBtn");
    if (!button) {
      button = document.createElement("button");
      button.id = "mobileBurgerBtn";
      button.type = "button";
      button.className = "mobile-burger-btn";
      button.setAttribute("aria-label", "Открыть меню");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `
        <span class="mobile-burger-lines" aria-hidden="true">
          <i></i><i></i><i></i>
        </span>
      `;

      const actions = chatHeader.querySelector(".chat-list-actions");
      if (actions) {
        actions.appendChild(button);
      } else {
        chatHeader.appendChild(button);
      }

      button.dataset.mobileBurgerBound = "1";

      // Mobile: do NOT open the drawer on pointerdown.
      // Opening during pointerdown can cause the browser to retarget the
      // following synthetic click/tap to the element that moved underneath
      // the finger (profile/back/etc.). Handle the action on the actual click
      // instead and stop it before it can reach the page underneath.
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
      }, { passive: false, capture: true });

      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        toggleMobileBurgerMenu();
      }, { capture: true });
    }

    let overlay = document.getElementById("mobileMenuOverlay");
    if (!overlay) {
      overlay = document.createElement("button");
      overlay.id = "mobileMenuOverlay";
      overlay.type = "button";
      overlay.setAttribute("aria-label", "Закрыть меню");
      document.body.appendChild(overlay);
      overlay.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
      }, { passive: false, capture: true });
      overlay.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        setMobileBurgerMenu(false);
      }, { capture: true });
    }

    const sidebar = document.getElementById("sidebar");
    ensureMobileDrawerStructure();
    if (sidebar && !document.getElementById("mobileDrawerCloseBtn")) {
      const close = document.createElement("button");
      close.id = "mobileDrawerCloseBtn";
      close.type = "button";
      close.className = "mobile-drawer-close";
      close.setAttribute("aria-label", "Закрыть меню");
      close.innerHTML = '<img src="icons/line/close.svg" width="22" height="22" alt="">';
      close.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        setMobileBurgerMenu(false);
      });
      sidebar.appendChild(close);
    }
    if (sidebar && !sidebar.dataset.mobileBurgerBound) {
      sidebar.dataset.mobileBurgerBound = "1";

      sidebar.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const navItem = target.closest(
          ".sidebar-nav-item, #profileBtn, #sidebarCreateChatBtn"
        );

        if (navItem) {
          window.setTimeout(() => setMobileBurgerMenu(false), 0);
        }
      });
    }

    if (!document.body.dataset.mobileDrawerResize) {
      document.body.dataset.mobileDrawerResize = "1";
      window.addEventListener("resize", () => {
        if (window.innerWidth <= 900) ensureMobileDrawerStructure();
      });
    }

    if (!document.body.dataset.mobileBurgerEscape) {
      document.body.dataset.mobileBurgerEscape = "1";

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          setMobileBurgerMenu(false);
        }
      });
    }

    // Mobile drawer gestures:
    // - swipe from the left edge to the right -> open
    // - swipe inside/open overlay from the right to the left -> close
    // - a regular tap outside the drawer is handled by the overlay click above
    if (!document.body.dataset.mobileBurgerSwipe) {
      document.body.dataset.mobileBurgerSwipe = "1";

      let touchStartX = 0;
      let touchStartY = 0;
      let touchLastX = 0;
      let touchLastY = 0;
      let touchTracking = false;
      let touchHorizontal = false;

      const SWIPE_THRESHOLD = 54;
      const EDGE_START = 28;

      document.addEventListener("touchstart", (event) => {
        if (!window.matchMedia("(max-width: 900px)").matches) return;
        if (!event.touches?.length) return;

        const touch = event.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        touchLastX = touch.clientX;
        touchLastY = touch.clientY;
        touchTracking = true;
        touchHorizontal = false;
      }, { passive: true, capture: true });

      document.addEventListener("touchmove", (event) => {
        if (!touchTracking || !event.touches?.length) return;
        const touch = event.touches[0];
        touchLastX = touch.clientX;
        touchLastY = touch.clientY;

        const dx = touchLastX - touchStartX;
        const dy = touchLastY - touchStartY;
        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
          touchHorizontal = Math.abs(dx) > Math.abs(dy) * 1.15;
        }

        // Once this is clearly a horizontal drawer gesture, prevent the
        // page from treating it as a competing horizontal browser gesture.
        if (touchHorizontal && Math.abs(dx) > 18 && event.cancelable) {
          event.preventDefault();
        }
      }, { passive: false, capture: true });

      document.addEventListener("touchend", () => {
        if (!touchTracking) return;

        const dx = touchLastX - touchStartX;
        const dy = touchLastY - touchStartY;
        const isHorizontalSwipe = touchHorizontal && Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.15;
        const menuOpen = document.body.classList.contains("mobile-menu-open");

        if (isHorizontalSwipe) {
          if (!menuOpen && touchStartX <= EDGE_START && dx > 0) {
            setMobileBurgerMenu(true);
          } else if (menuOpen && dx < 0) {
            setMobileBurgerMenu(false);
          }
        }

        touchTracking = false;
        touchHorizontal = false;
      }, { passive: true, capture: true });

      document.addEventListener("touchcancel", () => {
        touchTracking = false;
        touchHorizontal = false;
      }, { passive: true, capture: true });
    }
  }

function ensureMobileTabBar() {
    let bar = document.getElementById("scpMobileTabBar");
    if (!bar) {
      bar = document.createElement("nav");
      bar.id = "scpMobileTabBar";
      bar.className = "scp-mobile-tab-bar";
      bar.setAttribute("aria-label", "main mobile navigation");
      bar.innerHTML = `
        <button class="scp-mobile-tab-button" data-mobile-tab="chats" type="button" aria-label="chats">
          <span class="scp-mobile-tab-icon scp-mobile-tab-icon-chats" aria-hidden="true"><img src="icons/line/chat.svg" alt=""></span>
        </button>
        <button class="scp-mobile-tab-button" data-mobile-tab="music" type="button" aria-label="music">
          <span class="scp-mobile-tab-icon scp-mobile-tab-icon-music" aria-hidden="true"><img src="icons/tab-music.svg" alt=""></span>
        </button>
        <button class="scp-mobile-tab-button" data-mobile-tab="settings" type="button" aria-label="settings">
          <span class="scp-mobile-tab-icon scp-mobile-tab-icon-settings" aria-hidden="true"><img src="icons/line/settings.svg" alt=""></span>
        </button>
        <button class="scp-mobile-tab-button" data-mobile-tab="profile" type="button" aria-label="profile">
          <span class="scp-mobile-tab-icon scp-mobile-tab-icon-profile" aria-hidden="true"><img src="icons/line/person.svg" alt=""></span>
        </button>`;
      document.body.appendChild(bar);
      bar.addEventListener("click", (event) => {
        const button = event.target instanceof Element
          ? event.target.closest("[data-mobile-tab]")
          : null;
        if (!button) return;
        event.preventDefault();
        switchMobileTab(button.dataset.mobileTab || "chats");
      });
    }
    if (!document.body.dataset.scpMobileTabObserver) {
      document.body.dataset.scpMobileTabObserver = "1";
      new MutationObserver(updateMobileTabBarState).observe(document.body, {
        attributes: true,
        attributeFilter: ["class"]
      });
      const layout = document.getElementById("layout");
      if (layout) {
        new MutationObserver(updateMobileTabBarState).observe(layout, {
          attributes: true,
          attributeFilter: ["class"]
        });
      }
    }
    updateMobileTabBarState();
  }

  function initMainMenuChrome() {
    ensureMobileBurgerMenu();
    const chatList = document.getElementById("chatList");
    const tabs = chatList?.querySelector(".list-tabs");
    const search = chatList?.querySelector(".list-search");
    const header = chatList?.querySelector(".chat-list-header");
    const headerActions = header?.querySelector(".chat-list-actions");
    if (!chatList || !tabs || !search) return;
    chatList.classList.add("scp-main-menu");
    let topIsland = chatList.querySelector(".scp-main-menu-top-island");
    if (!topIsland) {
      topIsland = document.createElement("div");
      topIsland.className = "scp-main-menu-top-island";
      chatList.insertBefore(topIsland, search);
    }
    if (search.parentElement !== topIsland) topIsland.appendChild(search);
    if (tabs.parentElement !== topIsland) topIsland.appendChild(tabs);
    const isNode = (value) => value instanceof Node;

    /* Новости удалены из desktop/mobile навигации. Не трогаем stub-объект
       el.tabNewsBtn, созданный app.js для отсутствующего элемента. */
    if (isNode(el.tabCallsBtn) && el.tabCallsBtn.parentElement !== tabs) {
      tabs.appendChild(el.tabCallsBtn);
    }

    if (isNode(el.tabChatsBtn)) {
      configureMainMenuButton(el.tabChatsBtn, "чаты", "scp-main-menu-tab");
    }
    if (isNode(el.tabCallsBtn)) {
      configureMainMenuButton(el.tabCallsBtn, "звонки", "scp-main-menu-tab");
    }
    configureMainMenuButton(el.profileBtnMobile, "профиль", "scp-main-menu-tab");
    configureMainMenuButton(el.settingsBtnMobile, "настройки", "scp-main-menu-tab");
    if (isNode(el.createChatBtn)) {
      configureMainMenuButton(el.createChatBtn, "+", "scp-main-menu-plus");
    }
    if (el.createChatBtn && !el.createChatBtn.querySelector(".scp-create-icon-plus")) {
      el.createChatBtn.innerHTML = `
        <img class="scp-create-icon-plus" src="icons/add-chat.svg" width="45" height="45" alt="">
        <img class="scp-create-icon-edit" src="icons/edit-chat.svg" width="45" height="45" alt="">`;
      el.createChatBtn.setAttribute("aria-label", "Новый чат");
      el.createChatBtn.title = "Новый чат";
    }
    [el.profileBtnMobile, el.settingsBtnMobile].forEach((button) => {
      if (isNode(button) && button.parentElement !== tabs) tabs.appendChild(button);
    });
    const placeCreateChatButton = () => {
      if (!el.createChatBtn) return;
      const isMobile = window.matchMedia?.("(max-width: 768px)")?.matches || window.innerWidth <= 768;
      const sidebarFooter = document.querySelector("#sidebar .sidebar-footer");
      if (!isMobile && sidebarFooter) {
        el.createChatBtn.classList.add("scp-sidebar-plus");
        if (el.createChatBtn.parentElement !== sidebarFooter) {
          sidebarFooter.insertBefore(el.createChatBtn, sidebarFooter.firstElementChild || null);
        }
        return;
      }
      el.createChatBtn.classList.remove("scp-sidebar-plus");

      if (isMobile) {
        // The mobile drawer already has #sidebarCreateChatBtn.
        // Never move the global header button into the drawer.
        if (el.createChatBtn) {
          el.createChatBtn.classList.remove("scp-sidebar-plus");
          el.createChatBtn.style.setProperty("display", "none", "important");
        }
        return;
      }

      if (headerActions && el.createChatBtn.parentElement !== headerActions) {
        headerActions.appendChild(el.createChatBtn);
      }
    };
    placeCreateChatButton();
    if (el.createChatBtn && !el.createChatBtn.dataset.sidebarPlacementBound) {
      el.createChatBtn.dataset.sidebarPlacementBound = "1";
      window.addEventListener("resize", placeCreateChatButton);
    }
    if (el.userSearchInput) el.userSearchInput.placeholder = "поиск по логину...";
    if (document.body.classList.contains("music-platform-mode") || state.activeTab === "music") {
      el.createChatBtn?.classList.add("hidden");
      el.createChatBtn?.style?.setProperty("display", "none", "important");
    }
    header?.classList.remove("scp-main-menu-header-hidden");
    renderMainMenuMusicPlayer();
    ensureMobileTabBar();
  }

  function installChatLoadExitGuards() {
    if (state.chatLoadExitGuardsInstalled) return;
    state.chatLoadExitGuardsInstalled = true;
    state.chatNavigationToken = Number(state.chatNavigationToken || 0);
    state.chatNavigationChatId = Number(state.chatNavigationChatId || 0);

    const beginChatNavigation = (chatId) => {
      const normalizedChatId = Number(chatId || 0);
      state.chatNavigationToken = Number(state.chatNavigationToken || 0) + 1;
      state.chatNavigationChatId = normalizedChatId;
      return state.chatNavigationToken;
    };

    const isCurrentChatNavigation = (chatId, token) => Number(state.chatNavigationToken || 0) === Number(token || 0)
      && Number(state.chatNavigationChatId || 0) === Number(chatId || 0)
      && Number(state.activeChatId || 0) === Number(chatId || 0)
      && state.activeTab === "chats"
      && !document.body.classList.contains("settings-home-mode")
      && !document.body.classList.contains("profile-home-mode")
      && !document.body.classList.contains("music-platform-mode");

    const isAbortLikeError = (error) => {
      const message = String(error?.message || error || "");
      return error?.name === "AbortError"
        || message === "MESSAGE_LOAD_ABORTED"
        || (typeof isMessageLoadAbortError === "function" && isMessageLoadAbortError(error));
    };

    const abortLeavingChatLoad = () => {
      beginChatNavigation(0);
      abortActiveChatLoad();
      const legacySession = state.activeMessageLoadSession;
      if (legacySession?.controller && !legacySession.signal?.aborted) {
        try { legacySession.controller.abort("chat-exit"); } catch {}
      }
      state.activeMessageLoadSession = null;
      clearSequentialMessageRender();
      el.chat?.classList.remove("chat-switching");
      if (window.innerWidth <= 768) document.body.classList.remove("mobile-chat-open");
      window.setTimeout(updateMobileTabBarState, 0);
    };

    const baseGuardedOpenChat = openChat;
    openChat = async function openChatWithExitGuard(chatId) {
      const normalizedChatId = Number(chatId || 0);
      const navigationToken = beginChatNavigation(normalizedChatId);
      const closeOnlyThisChat = () => {
        // A previous request can finish after the user has already opened a
        // different chat. It must never close the newer chat's mobile view.
        if (Number(state.activeChatId || 0) !== normalizedChatId) return;
        el.chat?.classList.remove("chat-switching");
        if (window.innerWidth <= 768) document.body.classList.remove("mobile-chat-open");
      };
      try {
        const result = await baseGuardedOpenChat(chatId);
        if (!isCurrentChatNavigation(normalizedChatId, navigationToken)) {
          closeOnlyThisChat();
        }
        return result;
      } catch (error) {
        if (isAbortLikeError(error)) {
          closeOnlyThisChat();
          return;
        }
        throw error;
      }
    };

    const baseGuardedBackToChats = backToChats;
    backToChats = function backToChatsWithLoadAbort() {
      abortLeavingChatLoad();
      return baseGuardedBackToChats.apply(this, arguments);
    };

    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const backTarget = target.closest("#backBtn");
      const mobileTabTarget = target.closest("[data-mobile-tab]");
      const leavesChat = Boolean(backTarget)
        || Boolean(mobileTabTarget && mobileTabTarget.dataset.mobileTab !== "chats");
      if (!leavesChat) return;
      abortLeavingChatLoad();
    }, true);
  }

  installMusicPlatformFeature();
  installChatLoadExitGuards();
  initMainMenuChrome();
  ensureMusicPlatformEntrypoints();
  setupSessionPasswordBridge();
  restoreStoredSession();

  /* ==========================================================
     Call recording — local WebM/VP8+Opus with speaker labels
     ========================================================== */

  const CALL_RECORDING_DB = "scpgram_call_recordings_v1";
  const CALL_RECORDING_STORE = "recordings";

  function openCallRecordingDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("INDEXEDDB_UNAVAILABLE"));
        return;
      }
      const request = indexedDB.open(CALL_RECORDING_DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(CALL_RECORDING_STORE)) {
          db.createObjectStore(CALL_RECORDING_STORE, { keyPath: "callId" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("INDEXEDDB_OPEN_FAILED"));
    });
  }

  async function putCallRecording(record) {
    const db = await openCallRecordingDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CALL_RECORDING_STORE, "readwrite");
      tx.objectStore(CALL_RECORDING_STORE).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error("RECORDING_SAVE_FAILED"));
      };
    });
  }

  async function getCallRecording(callId) {
    if (!callId) return null;
    const db = await openCallRecordingDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CALL_RECORDING_STORE, "readonly");
      const request = tx.objectStore(CALL_RECORDING_STORE).get(String(callId));
      request.onsuccess = () => {
        db.close();
        resolve(request.result || null);
      };
      request.onerror = () => {
        db.close();
        reject(request.error || new Error("RECORDING_READ_FAILED"));
      };
    });
  }

  async function deleteCallRecording(callId) {
    if (!callId) return;
    const db = await openCallRecordingDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CALL_RECORDING_STORE, "readwrite");
      tx.objectStore(CALL_RECORDING_STORE).delete(String(callId));
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error("RECORDING_DELETE_FAILED"));
      };
    });
  }

  function pickCallRecorderMime() {
    if (!window.MediaRecorder?.isTypeSupported) return "";
    const candidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm"
    ];
    return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
  }

  function getCallRecordingParticipants() {
    ensureCallStateShape();
    const list = [{
      userId: Number(state.me?.id || 0),
      name: displayName(state.me) || "Вы",
      stream: state.call.localStream || null,
      isLocal: true,
      isSpeaking: Boolean(state.call.recordingLocalSpeaking)
    }];

    if (state.call.isGroup) {
      getCallPeers().forEach((peer) => {
        list.push({
          userId: Number(peer.userId || 0),
          name: displayName(getUserLikeById(peer.userId)) || `Участник ${peer.userId}`,
          stream: peer.remoteStream || null,
          isLocal: false,
          isSpeaking: Boolean(peer.isSpeaking)
        });
      });
    } else {
      const peer = getCallPeers()[0];
      list.push({
        userId: Number(peer?.userId || state.call.peerUserId || 0),
        name: displayName(getUserLikeById(peer?.userId || state.call.peerUserId)) || "Собеседник",
        stream: peer?.remoteStream || state.call.remoteStream || null,
        isLocal: false,
        isSpeaking: Boolean(peer?.isSpeaking)
      });
    }
    return list.filter((item, index, arr) => item.userId || index === 0);
  }

  function createRecordingVideo(stream) {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.preload = "auto";
    video.srcObject = stream || null;
    video.style.position = "fixed";
    video.style.left = "-10000px";
    video.style.top = "-10000px";
    video.style.width = "1px";
    video.style.height = "1px";
    video.style.opacity = "0";
    document.body.appendChild(video);
    video.play().catch(() => {});
    return video;
  }

  function stopRecordingVideos(videos = []) {
    videos.forEach((video) => {
      try { video.pause(); } catch {}
      try { video.srcObject = null; } catch {}
      try { video.remove(); } catch {}
    });
  }

  function drawCallRecordingFrame(ctx, canvas, videoMap, participants, elapsedSec) {
    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = "#111214";
    ctx.fillRect(0, 0, width, height);

    const cols = participants.length <= 2 ? 1 : 2;
    const rows = Math.max(1, Math.ceil(participants.length / cols));
    const gap = 18;
    const tileWidth = Math.floor((width - gap * (cols + 1)) / cols);
    const tileHeight = Math.floor((height - gap * (rows + 1) - 52) / rows);

    const activeNames = participants.filter((p) => p.isSpeaking).map((p) => p.name);
    const currentSpeaker = activeNames[0] || "";

    participants.forEach((participant, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = gap + col * (tileWidth + gap);
      const y = 32 + row * (tileHeight + gap);
      const video = videoMap.get(participant.userId);
      const hasFrame = video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, tileWidth, tileHeight, 22);
      ctx.clip();

      ctx.fillStyle = participant.isLocal ? "#20281f" : "#1d2023";
      ctx.fillRect(x, y, tileWidth, tileHeight);

      if (hasFrame) {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const scale = Math.max(tileWidth / vw, tileHeight / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        ctx.drawImage(video, x + (tileWidth - dw) / 2, y + (tileHeight - dh) / 2, dw, dh);
      } else {
        const initial = shortName(participant.name || "?");
        ctx.fillStyle = participant.isLocal ? "#5cd372" : "#30343a";
        ctx.fillRect(x, y, tileWidth, tileHeight);
        ctx.fillStyle = "#fff";
        ctx.font = "800 96px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(initial, x + tileWidth / 2, y + tileHeight / 2);
      }

      ctx.restore();

      ctx.save();
      ctx.lineWidth = participant.isSpeaking ? 8 : 2;
      ctx.strokeStyle = participant.isSpeaking ? "#5cd372" : "rgba(255,255,255,.14)";
      ctx.beginPath();
      ctx.roundRect(x, y, tileWidth, tileHeight, 22);
      ctx.stroke();

      const labelH = 54;
      const gradient = ctx.createLinearGradient(0, y + tileHeight - labelH, 0, y + tileHeight);
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(1, "rgba(0,0,0,.80)");
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y + tileHeight - labelH, tileWidth, labelH);

      ctx.fillStyle = "#fff";
      ctx.font = "700 23px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(participant.name + (participant.isLocal ? " (Вы)" : ""), x + 18, y + tileHeight - 31);

      if (participant.isSpeaking) {
        ctx.fillStyle = "#5cd372";
        ctx.font = "700 18px Segoe UI, sans-serif";
        ctx.fillText("● говорит", x + 18, y + tileHeight - 10);
      }

      ctx.restore();
    });

    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillRect(0, 0, width, 32);
    ctx.fillStyle = "#fff";
    ctx.font = "700 18px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ScpGram • запись звонка", 18, 16);

    ctx.textAlign = "right";
    ctx.fillText(
      currentSpeaker ? `Говорит: ${currentSpeaker}` : "Говорит: —",
      width - 18,
      16
    );

    // Recording timestamp
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;
    ctx.fillStyle = "#fff";
    ctx.font = "600 16px Segoe UI, sans-serif";
    ctx.fillText(`${mins}:${String(secs).padStart(2, "0")}`, width - 18, height - 14);
  }

  async function startCallRecording() {
    ensureCallStateShape();
    if (!state.call.active || !state.call.callId) {
      setStatus(el.appStatusBar, "Запись доступна только во время активного звонка.", "error");
      return;
    }
    if (state.call.recording) {
      stopCallRecording();
      return;
    }
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
      setStatus(el.appStatusBar, "Этот браузер не поддерживает видеозапись звонков.", "error");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setStatus(el.appStatusBar, "Не удалось создать видеозапись.", "error");
      return;
    }

    const participants = getCallRecordingParticipants();
    const videoMap = new Map();
    const videos = [];

    participants.forEach((participant) => {
      const video = createRecordingVideo(participant.stream);
      videoMap.set(participant.userId, video);
      videos.push(video);
    });

    let audioContext = null;
    let audioDestination = null;
    const audioSources = [];
    try {
      audioContext = state.call.recordingAudioContext || new (window.AudioContext || window.webkitAudioContext)();
      state.call.recordingAudioContext = audioContext;
      if (audioContext.state === "suspended") await audioContext.resume().catch(() => {});
      audioDestination = audioContext.createMediaStreamDestination();

      const audioStreams = participants
        .map((participant) => participant.stream)
        .filter((stream) => stream?.getAudioTracks?.().length);

      audioStreams.forEach((stream) => {
        const source = audioContext.createMediaStreamSource(stream);
        const gain = audioContext.createGain();
        gain.gain.value = 1;
        source.connect(gain);
        gain.connect(audioDestination);
        audioSources.push({ source, gain });
      });
    } catch {
      audioContext = null;
      audioDestination = null;
    }

    // Local speaker meter.
    try {
      const localStream = state.call.localStream;
      if (localStream?.getAudioTracks?.().length && audioContext) {
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = .68;
        const source = audioContext.createMediaStreamSource(localStream);
        source.connect(analyser);
        const buffer = new Uint8Array(analyser.frequencyBinCount);
        state.call.recordingLocalMeter = { analyser, source, buffer };
      }
    } catch {}

    const videoStream = canvas.captureStream(30);
    const mixed = new MediaStream(videoStream.getVideoTracks());
    if (audioDestination?.stream?.getAudioTracks?.().length) {
      audioDestination.stream.getAudioTracks().forEach((track) => mixed.addTrack(track));
    }

    const mimeType = pickCallRecorderMime();
    let recorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(mixed, { mimeType, videoBitsPerSecond: 2_500_000 })
        : new MediaRecorder(mixed);
    } catch {
      stopRecordingVideos(videos);
      setStatus(el.appStatusBar, "Не удалось запустить запись.", "error");
      return;
    }

    const chunks = [];
    const callId = String(state.call.callId);
    const startedAt = Date.now();
    let raf = 0;
    let speakingTimer = 0;

    const draw = () => {
      if (!state.call.recording || !state.call.recorder || state.call.recorder !== recorder) return;

      if (state.call.recordingLocalMeter) {
        const meter = state.call.recordingLocalMeter;
        meter.analyser.getByteFrequencyData(meter.buffer);
        const average = meter.buffer.reduce((a, b) => a + b, 0) / Math.max(1, meter.buffer.length);
        state.call.recordingLocalSpeaking = average / 255 > 0.12;
      }

      const freshParticipants = getCallRecordingParticipants();
      freshParticipants.forEach((p) => {
        const target = participants.find((item) => Number(item.userId) === Number(p.userId));
        if (target) {
          target.isSpeaking = p.isSpeaking;
          target.name = p.name;
          target.stream = p.stream;
          const v = videoMap.get(target.userId);
          if (v && v.srcObject !== p.stream) v.srcObject = p.stream || null;
        }
      });

      drawCallRecordingFrame(ctx, canvas, videoMap, participants, Math.floor((Date.now() - startedAt) / 1000));
      raf = requestAnimationFrame(draw);
    };

    recorder.ondataavailable = (event) => {
      if (event.data?.size) chunks.push(event.data);
    };

    recorder.onstop = async () => {
      cancelAnimationFrame(raf);
      if (speakingTimer) clearInterval(speakingTimer);

      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "video/webm" });
      const record = {
        callId,
        blob,
        mimeType: blob.type,
        createdAt: startedAt,
        durationSec: Math.max(0, Math.floor((Date.now() - startedAt) / 1000)),
        title: getCallChatTitle(),
        participants: participants.map((p) => ({
          userId: Number(p.userId),
          name: p.name,
          isLocal: Boolean(p.isLocal)
        }))
      };

      try {
        await putCallRecording(record);
        renderMainMenuCallsList(String(el.userSearchInput?.value || "").trim().toLowerCase());
        setStatus(el.appStatusBar, "Запись разговора сохранена.", "success");
      } catch {
        setStatus(el.appStatusBar, "Запись создана, но браузер не смог сохранить её локально.", "error");
      }

      stopRecordingVideos(videos);
      audioSources.forEach(({ source, gain }) => {
        try { source.disconnect(); } catch {}
        try { gain.disconnect(); } catch {}
      });
      try { audioContext?.close?.(); } catch {}
      try { videoStream.getTracks().forEach((track) => track.stop()); } catch {}
      try { mixed.getTracks().forEach((track) => track.stop()); } catch {}

      state.call.recordingBlob = blob;
      state.call.recording = false;
      state.call.recorder = null;
      state.call.recordingMixedStream = null;
      state.call.recordingVideos = [];
      state.call.recordingLocalMeter = null;
      state.call.recordingLocalSpeaking = false;
      syncCallRecordingButton();
    };

    state.call.recording = true;
    state.call.recorder = recorder;
    state.call.recordingMixedStream = mixed;
    state.call.recordingVideos = videos;
    state.call.recordingLocalMeter = state.call.recordingLocalMeter || null;
    state.call.recordingLocalSpeaking = false;

    recorder.start(1000);
    draw();
    syncCallRecordingButton();

    setStatus(el.appStatusBar, "Запись разговора началась.", "success");
  }

  function stopCallRecording() {
    const recorder = state.call.recorder;
    if (!recorder) {
      state.call.recording = false;
      syncCallRecordingButton();
      return;
    }
    try {
      if (recorder.state !== "inactive") recorder.stop();
    } catch {}
  }

  function syncCallRecordingButton() {
    const button = el.callRecordBtn;
    if (!button) return;
    const available = Boolean(state.call?.active);
    button.classList.toggle("hidden", !available);
    button.classList.toggle("recording", Boolean(state.call?.recording));
    button.title = state.call?.recording ? "Остановить запись" : "Записать разговор";
    const text = button.querySelector(".call-record-text");
    if (text) text.textContent = state.call?.recording ? "STOP" : "REC";
  }

  async function decorateCallHistoryRecording(item, row) {
    const slot = item?.querySelector("[data-call-record-slot]");
    if (!slot || !row?.callId) return;

    const record = await getCallRecording(String(row.callId)).catch(() => null);
    slot.innerHTML = "";

    if (!record?.blob?.size) return;

    const actions = document.createElement("div");
    actions.className = "scp-call-record-actions";

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.dataset.callRecordAction = "play";
    playBtn.className = "scp-call-record-action";
    playBtn.textContent = "▶ Запись";

    const downloadBtn = document.createElement("button");
    downloadBtn.type = "button";
    downloadBtn.dataset.callRecordAction = "download";
    downloadBtn.className = "scp-call-record-action";
    downloadBtn.textContent = "Скачать";

    playBtn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();

      const existing = slot.querySelector("video");
      if (existing) {
        existing.pause();
        existing.remove();
        playBtn.textContent = "▶ Запись";
        return;
      }

      const video = document.createElement("video");
      video.className = "scp-call-record-video";
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.src = URL.createObjectURL(record.blob);
      slot.appendChild(video);
      video.play().catch(() => {});
      playBtn.textContent = "■ Скрыть";
    });

    downloadBtn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const url = URL.createObjectURL(record.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `scpgram-call-${String(row.callId).replace(/[^a-z0-9_-]/gi, "") || "recording"}.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    });

    actions.append(playBtn, downloadBtn);
    slot.appendChild(actions);
  }

  const baseSetCallUiForRecording = setCallUi;
  setCallUi = function setCallUiWithRecording(...args) {
    const result = baseSetCallUiForRecording.apply(this, args);
    syncCallRecordingButton();
    return result;
  };

  const baseResetCallStateForRecording = resetCallState;
  resetCallState = function resetCallStateWithRecording(...args) {
    if (state.call?.recording || state.call?.recorder) {
      try { stopCallRecording(); } catch {}
    }
    const result = baseResetCallStateForRecording.apply(this, args);
    syncCallRecordingButton();
    return result;
  };

  el.callRecordBtn?.addEventListener("click", () => {
    startCallRecording().catch((error) => {
      setStatus(el.appStatusBar, describeError(error), "error");
    });
  });

  syncCallRecordingButton();


  /* Mobile settings: keep the desktop-style navigation model.
     The section list lives behind a compact burger, while the selected
     settings panel stays visible below the header. */
  function setupMobileSettingsLayout() {
    const modal = el.settingsModal;
    if (!modal || modal.dataset.mobileSettingsLayoutBound) return;
    modal.dataset.mobileSettingsLayoutBound = "1";

    const header = modal.querySelector(".modal-header");
    const title = modal.querySelector(".modal-header h2");
    const closeButton = modal.querySelector("#settingsCloseBtn");
    const body = modal.querySelector(".modal-body");
    if (!header || !title || !closeButton || !body) return;

    let burger = header.querySelector(".scp-mobile-settings-burger");
    if (!burger) {
      burger = document.createElement("button");
      burger.type = "button";
      burger.className = "scp-mobile-settings-burger";
      burger.setAttribute("aria-label", "Разделы настроек");
      burger.setAttribute("aria-expanded", "false");
      burger.innerHTML = `<span></span><span></span><span></span>`;
      header.appendChild(burger);
    }

    const nav = modal.querySelector(".tg-settings-nav");
    if (nav && !nav.dataset.mobileBurgerBound) {
      nav.dataset.mobileBurgerBound = "1";
      nav.addEventListener("click", (event) => {
        if (window.innerWidth > 768) return;
        const button = event.target instanceof Element
          ? event.target.closest("button[data-settings-panel]")
          : null;
        if (!button) return;
        burger.setAttribute("aria-expanded", "false");
        nav.classList.remove("mobile-open");
      });
    }

    if (!burger.dataset.bound) {
      burger.dataset.bound = "1";
      burger.addEventListener("click", (event) => {
        if (window.innerWidth > 768) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        const open = burger.getAttribute("aria-expanded") === "true";
        burger.setAttribute("aria-expanded", String(!open));
        nav?.classList.toggle("mobile-open", !open);
      });
    }

    if (!closeButton.dataset.mobileBackBound) {
      closeButton.dataset.mobileBackBound = "1";
      closeButton.addEventListener("click", (event) => {
        if (window.innerWidth > 768) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        nav?.classList.remove("mobile-open");
        burger.setAttribute("aria-expanded", "false");
        closeSettingsHome();
      }, true);
    }

    function sync() {
      if (window.innerWidth <= 768) {
        closeButton.textContent = "‹";
        closeButton.title = "Назад";
        closeButton.setAttribute("aria-label", "Назад");
        burger.style.display = "grid";
      } else {
        burger.style.display = "none";
      }
    }
    sync();
    window.addEventListener("resize", sync, { passive: true });
  }

  /* Mobile settings use the global application burger/sidebar.
     Do not inject a second settings-only burger or add mobile-chat-open,
     because settings is a top-level app section just like Feed/Profile. */


  // v20: restore desktop create-chat action to the navigation after the old
  // brand header was replaced by the current profile card.
  function syncDesktopSidebarActions() {
    const desktop = window.matchMedia?.("(min-width: 769px)");
    if (!desktop || !desktop.matches) return;
    const nav = document.querySelector("#sidebar .sidebar-nav");
    const createBtn = document.getElementById("sidebarCreateChatBtn");
    const callsBtn = document.getElementById("sidebarCallsBtn");
    if (!nav || !createBtn) return;

    createBtn.classList.add("sidebar-create-chat-item");
    if (!createBtn.querySelector(".sidebar-create-chat-label")) {
      createBtn.innerHTML = `
        <img src="icons/add-chat.svg" width="22" height="22" alt="">
        <span class="sidebar-create-chat-label">Создать чат</span>
      `;
    }
    if (createBtn.parentElement !== nav) {
      if (callsBtn && callsBtn.parentElement === nav) nav.insertBefore(createBtn, callsBtn.nextSibling);
      else nav.appendChild(createBtn);
    }

    const more = document.getElementById("sidebarAccountMore");
    if (more) more.style.display = "grid";
  }

  syncDesktopSidebarActions();
  window.addEventListener("resize", syncDesktopSidebarActions);

  // v24: redesigned "Add chat" modal. Private chats open directly by clicking a user;
  // groups/channels use explicit creation actions.
  function setupCreateChatPickerV24() {
    const modal = document.getElementById("createChatModal");
    const groupBtn = document.getElementById("createGroupQuickBtn");
    const channelBtn = document.getElementById("createChannelQuickBtn");
    const footer = document.getElementById("createChatFooter");
    const cancelBtn = document.getElementById("createChatCancelModeBtn");
    const titleField = document.getElementById("chatTitleField");
    const titleLabel = document.getElementById("chatTitleLabel");
    const titleInput = document.getElementById("chatTitleInput");
    const typeSelect = document.getElementById("chatTypeSelect");
    if (!modal || modal.dataset.v24Ready === "1") return;
    modal.dataset.v24Ready = "1";

    const setMode = (type) => {
      typeSelect.value = type;
      const isPrivate = type === "private";
      titleField?.classList.toggle("hidden", isPrivate);
      footer?.classList.toggle("hidden", isPrivate);
      if (!isPrivate) {
        if (titleLabel) titleLabel.textContent = type === "channel" ? "Название канала" : "Название группы";
        if (titleInput) titleInput.placeholder = type === "channel" ? "Например: Новости ScpGram" : "Например: Друзья";
      }
      renderCreateChatMembers();
    };

    const baseOpen = window.openCreateChatModal;
    if (typeof baseOpen === "function") {
      window.openCreateChatModal = function () {
        setMode("private");
        return baseOpen.apply(this, arguments);
      };
    }

    groupBtn?.addEventListener("click", (event) => {
      event.preventDefault();
      setMode("group");
      titleInput?.focus();
    });
    channelBtn?.addEventListener("click", (event) => {
      event.preventDefault();
      setMode("channel");
      titleInput?.focus();
    });
    cancelBtn?.addEventListener("click", (event) => {
      event.preventDefault();
      setMode("private");
    });

    const observer = new MutationObserver(() => {
      if (!modal.classList.contains("hidden") && typeSelect.value === "private") {
        titleField?.classList.add("hidden");
        footer?.classList.add("hidden");
      }
    });
    observer.observe(modal, { attributes: true, attributeFilter: ["class"] });
  }

  const baseRenderCreateChatMembersV24 = renderCreateChatMembers;
  renderCreateChatMembers = function renderCreateChatMembersV24() {
    const type = el.chatTypeSelect?.value || "private";
    const multi = type !== "private";
    const candidates = multi ? state.users.filter((user) => isFriendUser(user)) : state.users;
    el.createChatMembers.innerHTML = "";

    candidates.forEach((user) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "member-option create-chat-user";
      const online = state.onlineUserIds.has(Number(user.id));
      const avatar = String(user.avatarDataUrl || user.avatar_data_url || user.avatarUrl || user.avatar_url || "").trim();
      const fallback = escapeHtml(shortName(displayName(user)));
      row.innerHTML = `
        ${multi ? `<span class="create-chat-select"><input type="checkbox" name="create-chat-member" value="${Number(user.id)}" tabindex="-1"></span>` : ""}
        <span class="create-chat-user-avatar-wrap">
          <img class="create-chat-user-avatar${avatar ? " visible" : ""}" ${avatar ? `src="${escapeHtml(avatar)}"` : ""} alt="">
          <span class="create-chat-user-fallback">${fallback}</span>
          <span class="create-chat-status ${online ? "online" : ""}"></span>
        </span>
        <span class="member-option-text">
          <span class="member-option-title">${escapeHtml(displayName(user))}</span>
          <span class="member-option-meta">@${escapeHtml(user.login || "")} · ${online ? "в сети" : "не в сети"}</span>
        </span>
      `;

      if (!multi) {
        row.addEventListener("click", async (event) => {
          event.preventDefault();
          closeModal(el.createChatModal);
          await createOrOpenPrivateChat(Number(user.id));
        });
      } else {
        row.addEventListener("click", (event) => {
          if (event.target.closest("input")) return;
          const input = row.querySelector("input");
          if (input) input.checked = !input.checked;
          row.classList.toggle("selected", Boolean(input?.checked));
        });
        const input = row.querySelector("input");
        input?.addEventListener("change", () => row.classList.toggle("selected", input.checked));
      }
      el.createChatMembers.appendChild(row);
    });

    if (!candidates.length) {
      const box = document.createElement("div");
      box.className = "empty-chat friend-picker-empty";
      box.textContent = multi
        ? "Сначала добавьте друзей, затем их можно будет выбрать для группы или канала."
        : "Пользователи не найдены.";
      el.createChatMembers.appendChild(box);
    }
  };

  setupCreateChatPickerV24();



  // Global feed of profile posts (photos and uploaded videos).
  function setupProfilePostsFeed() {
    const chatPane = document.getElementById("chat");
    const nav = document.querySelector(".sidebar-nav");
    if (!chatPane || !nav || document.getElementById("sidebarFeedBtn")) return;

    // Используем существующую вкладку «Лента» в бургер-меню.
    // Не создаём вторую динамическую кнопку — так не появляется дубликат.
    const feedBtn = document.getElementById("sidebarNewsBtn");
    if (!feedBtn) return;
    document.querySelectorAll("#sidebarFeedBtn").forEach((node) => node.remove());
    feedBtn.dataset.sidebarTab = "feed";
    feedBtn.setAttribute("aria-label", "Лента");
    const feedIcon = feedBtn.querySelector("img");
    if (feedIcon) {
      feedIcon.src = "icons/tab-home.svg";
      feedIcon.alt = "Лента";
    }

    const feed = document.createElement("section");
    feed.id = "profilePostsFeed";
    feed.className = "scp-global-feed hidden";
    feed.innerHTML = '<div class="scp-global-feed-shell"><div class="scp-global-feed-head"><div class="scp-global-feed-head-left"><h2>Лента</h2></div><div class="scp-global-feed-head-actions"><button type="button" class="scp-global-feed-refresh" data-feed-refresh>Обновить</button></div></div><div class="scp-global-feed-list" data-feed-list></div></div>';
    // The feed is a normal application view, rendered inside the main pane just like
    // profile/settings/calls, not as a separate page outside the application layout.
    chatPane.appendChild(feed);
    const chatsBtn = document.getElementById("sidebarChatsBtn");

    const restoreMobileBurger = () => {
      const burger = document.getElementById("mobileBurgerBtn");
      const headerActions = document.querySelector("#chatList .chat-list-actions");
      if (burger && headerActions && burger.parentElement !== headerActions) {
        headerActions.appendChild(burger);
      }
      feed.classList.remove("scp-feed-burger-host");
    };

    const moveMobileBurgerToFeed = () => {
      if (!window.matchMedia("(max-width: 900px)").matches) return;
      const burger = document.getElementById("mobileBurgerBtn");
      const feedHeadLeft = feed.querySelector(".scp-global-feed-head-left");
      if (!burger || !feedHeadLeft) return;
      if (burger.parentElement !== feedHeadLeft) {
        feedHeadLeft.insertBefore(burger, feedHeadLeft.firstChild);
      }
      burger.classList.add("scp-feed-burger-button");
      feed.classList.add("scp-feed-burger-host");
    };

    const closeFeed = () => {
      restoreMobileBurger();
      feed.classList.add("hidden");
      feedBtn.classList.remove("active");
      document.body.classList.remove("feed-home-mode");
    };
    const setFeedActive = () => {
      nav.querySelectorAll(".sidebar-nav-item").forEach((button) => button.classList.remove("active"));
      feedBtn.classList.add("active");
    };
    const openFeed = async () => {
      if (!state.token) return;
      // Лента занимает всю основную область приложения, как профиль/настройки:
      // список чатов при этом полностью скрывается.
      document.body.classList.remove("profile-home-mode", "news-home-mode", "calls-home-mode", "settings-home-mode");
      document.body.classList.add("feed-home-mode");
      feed.classList.remove("hidden");
      setFeedActive();
      moveMobileBurgerToFeed();
      // When opening from another view on mobile, make sure the burger drawer is closed.
      if (window.matchMedia("(max-width: 900px)").matches) {
        document.body.classList.remove("mobile-menu-open");
        document.getElementById("mobileMenuOverlay")?.classList.remove("visible");
      }
      document.querySelector("[data-feed-list]").innerHTML = '<div class="scp-global-feed-empty">Загрузка публикаций…</div>';
      try {
        const payload = await api("/api/feed/profile-posts?limit=80");
        const posts = Array.isArray(payload?.posts) ? payload.posts : [];
        renderProfilePostsFeed(posts);
      } catch (error) {
        document.querySelector("[data-feed-list]").innerHTML = `<div class="scp-global-feed-empty">${escapeHtml(describeError(error))}</div>`;
      }
    };
    const renderProfilePostsFeed = (posts) => {
      const list = feed.querySelector("[data-feed-list]");
      if (!list) return;
      list.replaceChildren();
      if (!posts.length) {
        list.innerHTML = '<div class="scp-global-feed-empty">В ленте пока нет публикаций</div>';
        return;
      }
      posts.forEach((post) => {
        const card = document.createElement("article");
        card.className = "scp-global-feed-card";
        const author = post.author || {};
        const authorName = String(author.nickname || author.username || "Пользователь");
        const avatarUrl = String(author.avatarDataUrl || "");
        const media = String(post.mediaDataUrl || post.imageDataUrl || "");
        const type = String(post.mediaType || (media.startsWith("data:video/") ? "video" : "image"));
        const mediaHtml = type === "video"
          ? `<video controls playsinline preload="metadata" src="${escapeHtml(media)}"></video>`
          : `<img loading="lazy" decoding="async" src="${escapeHtml(media)}" alt="${escapeHtml(post.title || "Публикация")}">`;
        const date = post.createdAt ? new Date(Number(post.createdAt)).toLocaleString("ru-RU", { dateStyle:"short", timeStyle:"short" }) : "";
        card.innerHTML = `
          <div class="scp-global-feed-author">
            ${avatarUrl ? `<img class="scp-global-feed-avatar" src="${escapeHtml(avatarUrl)}" alt="">` : `<div class="scp-global-feed-avatar-fallback">${escapeHtml(authorName.slice(0,1).toUpperCase())}</div>`}
            <div><strong>${escapeHtml(authorName)}</strong><span>${escapeHtml(author.username ? "@"+String(author.username).replace(/^@/,"") : date)}</span></div>
          </div>
          <div class="scp-global-feed-media">${mediaHtml}</div>
          ${(post.title || post.description) ? `<div class="scp-global-feed-text">${post.title ? `<strong>${escapeHtml(post.title)}</strong>` : ""}${post.description ? `<p>${escapeHtml(post.description)}</p>` : ""}</div>` : ""}
        `;
        const authorNode = card.querySelector(".scp-global-feed-author");
        authorNode?.addEventListener("click", () => {
          const id = Number(author.id || 0);
          if (id) {
            closeFeed();
            openUserProfile(id).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
          }
        });
        authorNode?.style && (authorNode.style.cursor = Number(author.id || 0) ? "pointer" : "default");
        list.appendChild(card);
      });
    };
    feedBtn.addEventListener("click", openFeed);
    feed.querySelector("[data-feed-refresh]")?.addEventListener("click", openFeed);
    chatsBtn?.addEventListener("click", closeFeed);
    document.getElementById("sidebarCallsBtn")?.addEventListener("click", closeFeed);
    document.getElementById("sidebarSettingsBtn")?.addEventListener("click", closeFeed);
    document.getElementById("profileBtn")?.addEventListener("click", closeFeed);
  }
  window.setTimeout(setupProfilePostsFeed, 50);

  function ensureMobileChatOverflow() {
    const trigger = document.getElementById("chatManageBtn");
    if (!trigger || trigger.dataset.mobileOverflowBound) return;
    trigger.dataset.mobileOverflowBound = "1";

    const menu = document.createElement("div");
    menu.className = "scp-chat-overflow hidden";
    menu.setAttribute("aria-label", "Действия с чатом");
    menu.innerHTML = `
      <button type="button" data-chat-overflow="audio"><img src="icons/phone-call.svg" alt="">Звонок</button>
      <button type="button" data-chat-overflow="video"><img src="icons/video.svg" alt="">Видеозвонок</button>
      <button type="button" data-chat-overflow="delete"><img src="icons/trash.svg" alt="">Удалить чат</button>
      <button type="button" data-chat-overflow="search"><img src="icons/search.svg" alt="">Поиск</button>`;
    document.body.appendChild(menu);

    const close = () => menu.classList.add("hidden");
    trigger.addEventListener("click", (event) => {
      if (window.innerWidth > 768) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      menu.classList.toggle("hidden");
    }, true);
    menu.addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest("[data-chat-overflow]") : null;
      if (!button) return;
      const action = button.dataset.chatOverflow;
      close();
      if (action === "audio") el.callAudioBtn?.click();
      if (action === "video") el.callVideoBtn?.click();
      if (action === "search") el.chatSearchBtn?.click();
      if (action === "delete") deleteCurrentChatFromList().catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
    });
    document.addEventListener("click", (event) => {
      if (menu.classList.contains("hidden")) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target && !target.closest(".scp-chat-overflow, #chatManageBtn")) close();
    });
  }
  window.setTimeout(ensureMobileChatOverflow, 0);

  function restoreMobileCreateChatFab() {
    const button = document.getElementById("createChatBtn");
    if (!button) return;
    button.classList.add("scp-mobile-create-fab");
    const icon = button.querySelector(".scp-mobile-create-icon");
    if (!icon || !String(icon.getAttribute("src") || "").includes("icons/fill/add.svg")) {
      button.innerHTML = '<img class="scp-mobile-create-icon" src="icons/fill/add.svg" width="28" height="28" alt="">';
    }
    if (window.innerWidth <= 768 && button.parentElement !== document.body) {
      document.body.appendChild(button);
    }
    if (window.innerWidth <= 768) button.classList.remove("scp-sidebar-plus");
    const authVisible = !(el.authScreen || document.getElementById("authScreen"))?.classList.contains("hidden");
    if (!authVisible
      && !document.body.classList.contains("mobile-chat-open")
      && !document.body.classList.contains("profile-home-mode")
      && !document.body.classList.contains("settings-home-mode")) {
      button.style.setProperty("display", "grid", "important");
    } else if (authVisible) {
      button.style.setProperty("display", "none", "important");
    }
  }
  window.setTimeout(restoreMobileCreateChatFab, 0);
  window.addEventListener("resize", () => window.setTimeout(restoreMobileCreateChatFab, 0), { passive: true });
  new MutationObserver(() => window.setTimeout(restoreMobileCreateChatFab, 0)).observe(document.getElementById("createChatBtn") || document.body, { childList: true, subtree: false });

  function bindMobileSettingsTabDirectly() {
    const bar = document.getElementById("scpMobileTabBar");
    if (!bar || bar.dataset.directSettingsBound) return;
    bar.dataset.directSettingsBound = "1";
    bar.addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest('[data-mobile-tab="settings"]') : null;
      if (!button) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      window.__SCPGRAM_OPEN_SETTINGS_MODAL__?.("");
      window.setTimeout(updateMobileTabBarState, 0);
    }, true);
  }
  window.setTimeout(bindMobileSettingsTabDirectly, 0);

  function connectMaterialIcons() {
    const iconMap = {
      "video.svg": "line/videocam.svg",
      "user.svg": "line/person.svg",
      "trash.svg": "line/delete.svg",
      "tab-settings.svg": "line/settings.svg",
      "tab-profile.svg": "line/person.svg",
      "tab-music.svg": "line/music_note.svg",
      "tab-home.svg": "line/chat.svg",
      "tab-chats.svg": "line/chat.svg",
      "sticker.svg": "line/sentiment_satisfied.svg",
      "settings.svg": "line/settings.svg",
      "send.svg": "line/send.svg",
      "search.svg": "line/search.svg",
      "search-login.svg": "line/search.svg",
      "screen.svg": "line/screen_share.svg",
      "photo.svg": "line/photo.svg",
      "phone-call.svg": "line/call.svg",
      "paperclip.svg": "line/attach_file.svg",
      "micro.svg": "line/mic.svg",
      "menu-burger.svg": "line/menu.svg",
      "leave.svg": "line/logout.svg",
      "join.svg": "line/login.svg",
      "fullscreen.svg": "line/fullscreen.svg",
      "edit-chat.svg": "line/edit.svg",
      "cross.svg": "line/close.svg",
      "comment.svg": "line/chat.svg",
      "check.svg": "line/check.svg",
      "camera.svg": "line/photo_camera.svg",
      "call.svg": "line/call.svg",
      "back.svg": "line/arrow_back.svg",
      "archive.svg": "line/archive.svg",
      "angle-right.svg": "line/chevron_right.svg",
      "angle-left.svg": "line/chevron_left.svg",
      "add-chat.svg": "fill/add.svg"
    };
    const apply = (image) => {
      if (!(image instanceof HTMLImageElement) || image.dataset.materialIcon || image.dataset.materialFallback) return;
      const source = image.getAttribute("src") || "";
      const file = source.split("/").pop()?.split("?")[0] || "";
      const replacement = iconMap[file];
      if (!replacement) return;
      image.dataset.materialIcon = "1";
      image.dataset.legacyIcon = source;
      image.addEventListener("error", () => {
        const legacy = image.dataset.legacyIcon;
        if (!legacy) return;
        delete image.dataset.materialIcon;
        image.dataset.materialFallback = "1";
        image.src = legacy;
      }, { once: true });
      image.src = `icons/${replacement}`;
    };
    const scan = (root = document) => root.querySelectorAll?.("img[src]").forEach(apply);
    scan();
    new MutationObserver((records) => records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.matches?.("img[src]")) apply(node);
        scan(node);
      });
      if (record.type === "attributes") apply(record.target);
    })).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
  }
  connectMaterialIcons();

  function configureTextComposerActions() {
    const input = el.textInput || document.getElementById("textInput");
    const composer = el.messageInput || document.getElementById("messageInput");
    const voice = el.voiceRecordBtn || document.getElementById("voiceRecordBtn");
    if (!input || !composer || !voice || composer.dataset.textActionsBound) return;
    composer.dataset.textActionsBound = "1";
    const sync = () => {
      const hasText = Boolean(String(input.value || "").trim());
      composer.classList.toggle("composer-has-text", hasText);
      voice.title = hasText ? "Отправить" : "Голосовое сообщение";
      const icon = voice.querySelector("img");
      if (icon) icon.src = hasText ? "icons/line/send.svg" : "icons/line/mic.svg";
    };
    input.addEventListener("input", sync);
    input.addEventListener("change", sync);
    voice.addEventListener("click", (event) => {
      if (!String(input.value || "").trim()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      submitMessage?.();
    }, true);
    sync();
  }
  window.setTimeout(configureTextComposerActions, 0);

  function hideProfileOutsideProfilePage() {
    const profile = el.profileHome || document.getElementById("profileHome");
    if (!profile || document.body.classList.contains("profile-home-mode")) return;
    profile.classList.add("hidden");
  }

  const baseFinalOpenChat = openChat;
  openChat = async function openChatWithoutProfileOverlay(chatId) {
    const profile = el.profileHome || document.getElementById("profileHome");
    ensureChatLoadingIndicator();
    const chatSurface = el.chat || document.getElementById("chat");
    const loadingToken = `${Date.now()}:${Math.random()}`;
    const startedAt = performance.now();
    if (chatSurface) {
      chatSurface.dataset.scpChatLoadingToken = loadingToken;
      chatSurface.classList.add("scp-chat-loading");
    }
    // A chat can be opened immediately after a profile-to-chats swipe. Set
    // the logical tab before asynchronous loaders start; otherwise the exit
    // guard considers the new chat navigation stale and closes it.
    document.body.classList.remove("profile-home-mode");
    setActiveTab("chats");
    profile?.classList.add("hidden");
    try {
      const result = await baseFinalOpenChat.apply(this, arguments);
      document.body.classList.remove("profile-home-mode");
      profile?.classList.add("hidden");
      if (window.innerWidth <= 768 && Number(state.activeChatId || 0) === Number(chatId || 0)) {
        document.body.classList.add("mobile-chat-open");
      }
      return result;
    } finally {
      const remaining = Math.max(0, 360 - (performance.now() - startedAt));
      window.setTimeout(() => {
        if (chatSurface?.dataset.scpChatLoadingToken === loadingToken) {
          chatSurface.classList.remove("scp-chat-loading");
        }
      }, remaining);
    }
  };
  new MutationObserver(hideProfileOutsideProfilePage).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  hideProfileOutsideProfilePage();

  function ensureMainMenuSearch() {
    const header = document.querySelector("#chatList .chat-list-header");
    if (!header) return;

    let trigger = document.getElementById("mainMenuSearchBtn");
    if (!trigger) {
      trigger = document.createElement("button");
      trigger.id = "mainMenuSearchBtn";
      trigger.type = "button";
      trigger.className = "main-menu-search-btn";
      trigger.title = "Поиск";
      trigger.setAttribute("aria-label", "Поиск по чатам");
      trigger.innerHTML = '<img src="icons/line/search.svg" width="22" height="22" alt="">';
      header.appendChild(trigger);
    }

    let surface = document.getElementById("scpMainSearch");
    if (!surface) {
      surface = document.createElement("div");
      surface.id = "scpMainSearch";
      surface.className = "scp-main-search hidden";
      surface.setAttribute("role", "dialog");
      surface.setAttribute("aria-modal", "true");
      surface.setAttribute("aria-label", "Поиск по чатам");
      surface.innerHTML = `
        <section class="scp-main-search-card">
          <div class="scp-main-search-bar">
            <button type="button" data-main-search-close aria-label="Назад"><img src="icons/line/arrow_back.svg" alt=""></button>
            <input type="search" autocomplete="off" placeholder="Поиск" aria-label="Поиск по чатам">
            <button type="button" data-main-search-close aria-label="Закрыть поиск"><img src="icons/line/close.svg" alt=""></button>
          </div>
          <div class="scp-main-search-results" role="list"></div>
        </section>`;
      document.body.appendChild(surface);
    }

    const input = surface.querySelector("input");
    const results = surface.querySelector(".scp-main-search-results");
    const close = () => {
      surface.classList.add("hidden");
      document.body.classList.remove("main-search-open");
      trigger.focus();
    };
    const renderResults = () => {
      if (!results) return;
      const query = String(input?.value || "").trim().toLocaleLowerCase("ru-RU");
      const matches = (state.chats || []).filter((chat) => {
        const title = String(getChatTitle(chat) || "");
        const subtitle = String(getChatSidebarSubtitle(chat) || "");
        return !query || `${title} ${subtitle}`.toLocaleLowerCase("ru-RU").includes(query);
      }).slice(0, 30);
      results.replaceChildren();
      if (!matches.length) {
        const empty = document.createElement("p");
        empty.className = "scp-main-search-empty";
        empty.textContent = query ? "Чаты не найдены" : "Начните вводить название чата";
        results.appendChild(empty);
        return;
      }
      matches.forEach((chat) => {
        const title = String(getChatTitle(chat) || "Чат");
        const subtitle = String(getChatSidebarSubtitle(chat) || "");
        const result = document.createElement("button");
        result.type = "button";
        result.className = "scp-main-search-result";
        result.setAttribute("role", "listitem");
        result.innerHTML = `<span class="scp-main-search-result-avatar"></span><span class="scp-main-search-result-copy"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(subtitle)}</small></span>`;
        setAvatarElement(result.querySelector(".scp-main-search-result-avatar"), getChatAvatarDataUrl(chat), title);
        result.addEventListener("click", () => {
          close();
          openChat(chat.id);
        });
        results.appendChild(result);
      });
    };
    const open = () => {
      input.value = "";
      renderResults();
      surface.classList.remove("hidden");
      document.body.classList.add("main-search-open");
      window.setTimeout(() => input.focus(), 40);
    };

    if (!trigger.dataset.mainSearchBound) {
      trigger.dataset.mainSearchBound = "1";
      trigger.addEventListener("click", open);
      input?.addEventListener("input", renderResults);
      surface.addEventListener("click", (event) => {
        if (event.target === surface || (event.target instanceof Element && event.target.closest("[data-main-search-close]"))) close();
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !surface.classList.contains("hidden")) close();
      });
    }
  }
  window.setTimeout(ensureMainMenuSearch, 0);

  function bindMainTabSwipeNavigation() {
    if (document.body.dataset.mainTabSwipeBound) return;
    document.body.dataset.mainTabSwipeBound = "1";
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let tracking = false;
    let horizontal = false;

    document.addEventListener("touchstart", (event) => {
      if (window.innerWidth > 768 || document.body.classList.contains("mobile-chat-open")) return;
      const active = getMobileTabView();
      if (active !== "chats" && active !== "profile") return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("button, input, textarea, select, a")) return;
      const touch = event.touches?.[0];
      if (!touch) return;
      startX = lastX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
      horizontal = false;
    }, { passive: true, capture: true });

    document.addEventListener("touchmove", (event) => {
      if (!tracking) return;
      const touch = event.touches?.[0];
      if (!touch) return;
      lastX = touch.clientX;
      const dx = lastX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) horizontal = Math.abs(dx) > Math.abs(dy) * 1.2;
      if (horizontal) {
        document.body.classList.add("main-tab-swiping");
        document.body.style.setProperty("--main-tab-swipe-x", `${Math.max(-96, Math.min(96, dx))}px`);
        if (event.cancelable) event.preventDefault();
      }
    }, { passive: false, capture: true });

    document.addEventListener("touchend", () => {
      if (!tracking) return;
      const dx = lastX - startX;
      const active = getMobileTabView();
      // Chain: Главная -> Настройки -> Профиль (swipe left = forward).
      const chain = ["chats", "settings", "profile"];
      const activeIndex = chain.indexOf(active);
      const canForward = activeIndex >= 0 && activeIndex < chain.length - 1;
      const canBack = activeIndex > 0;
      const shouldSwitch = horizontal
        && Math.abs(dx) >= 55
        && ((dx < 0 && canForward) || (dx > 0 && canBack));
      document.body.classList.remove("main-tab-swiping");
      document.body.classList.add("main-tab-swipe-settling");
      document.body.style.setProperty("--main-tab-swipe-x", shouldSwitch ? `${dx < 0 ? -110 : 110}px` : "0px");
      if (shouldSwitch) {
        switchMobileTab(dx < 0 ? chain[activeIndex + 1] : chain[activeIndex - 1]);
      }
      window.setTimeout(() => {
        document.body.classList.remove("main-tab-swipe-settling");
        document.body.style.setProperty("--main-tab-swipe-x", "0px");
      }, 210);
      tracking = false;
      horizontal = false;
    }, { passive: true, capture: true });
    document.addEventListener("touchcancel", () => {
      tracking = false;
      horizontal = false;
      document.body.classList.remove("main-tab-swiping");
      document.body.style.setProperty("--main-tab-swipe-x", "0px");
    }, { passive: true, capture: true });
  }
  bindMainTabSwipeNavigation();

  function ensureMobileProfileAccountMenu() {
    const profileTab = document.querySelector('#scpMobileTabBar [data-mobile-tab="profile"]');
    if (!profileTab || profileTab.dataset.accountMenuBound) return;
    profileTab.dataset.accountMenuBound = "1";

    const menu = document.createElement("div");
    menu.id = "scpMobileAccountMenu";
    menu.className = "scp-mobile-account-menu hidden";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", "Аккаунты");
    document.body.appendChild(menu);

    const close = () => menu.classList.add("hidden");
    const render = () => {
      const accounts = getSavedSidebarAccounts();
      const atLimit = accounts.length >= SIDEBAR_ACCOUNTS_MAX;
      menu.replaceChildren();
      const action = (label, icon, handler, disabled = false) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "scp-mobile-account-action";
        button.disabled = disabled;
        button.innerHTML = `<img src="icons/line/${icon}.svg" width="22" height="22" alt=""><span>${escapeHtml(label)}</span>`;
        button.addEventListener("click", () => {
          if (disabled) return;
          close();
          handler();
        });
        menu.appendChild(button);
      };
      action(atLimit ? `Максимум ${SIDEBAR_ACCOUNTS_MAX} аккаунта` : "Добавить аккаунт", "add", () => openAddAccount(), atLimit);
      action("Выйти", "logout", () => logout());

      accounts.forEach((account) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "scp-mobile-account-item";
        item.setAttribute("role", "menuitem");
        item.innerHTML = '<span class="scp-mobile-account-avatar"></span><span class="scp-mobile-account-copy"><strong></strong><small></small></span>';
        item.querySelector("strong").textContent = account.nickname || account.login;
        item.querySelector("small").textContent = account.tag
          ? `@${String(account.tag).replace(/^@/, "")}`
          : `@${String(account.login || "").replace(/^@/, "")}`;
        setAvatarElement(item.querySelector(".scp-mobile-account-avatar"), account.avatarDataUrl || "", account.nickname || account.login);
        item.addEventListener("click", () => {
          close();
          switchToSavedSidebarAccount(account).catch((error) => setStatus(el.appStatusBar, describeError(error), "error"));
        });
        menu.appendChild(item);
      });
    };
    const open = () => {
      if (window.innerWidth > 768) return;
      render();
      menu.classList.remove("hidden");
    };

    let holdTimer = 0;
    let held = false;
    const clearHold = () => {
      if (holdTimer) window.clearTimeout(holdTimer);
      holdTimer = 0;
    };
    profileTab.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      held = false;
      clearHold();
      holdTimer = window.setTimeout(() => {
        held = true;
        open();
      }, 520);
    }, { passive: true, capture: true });
    ["pointerup", "pointercancel", "pointerleave"].forEach((name) => {
      profileTab.addEventListener(name, clearHold, { passive: true, capture: true });
    });
    profileTab.addEventListener("click", (event) => {
      if (!held) {
        close();
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      held = false;
    }, true);
    document.addEventListener("pointerdown", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target && !target.closest("#scpMobileAccountMenu, [data-mobile-tab='profile']")) close();
    }, true);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
  }
  window.setTimeout(ensureMobileProfileAccountMenu, 0);

})();
