const path = require("path");
const Module = require("module");

const sharedNodeModules = path.resolve(__dirname, "../../v1/server/node_modules");
process.env.NODE_PATH = [sharedNodeModules, process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
Module._initPaths();

const fs = require("fs");
const http = require("http");
const https = require("https");
const crypto = require("crypto");
const zlib = require("zlib");
const express = require("express");
const jwt = require("jsonwebtoken");
const WebSocket = require("ws");
const webpush = require("web-push");
const firebaseAdmin = require("firebase-admin");

const PORT = Number(process.env.PORT || 3200);
const JWT_SECRET = String(process.env.SCPGRAM_V2_SECRET || "scpgram-v2-secret");
const DATA_PATH = path.resolve(process.env.SCPGRAM_V2_DATA_PATH || path.join(__dirname, "scpgram-v2.data.json"));
const CLIENT_DIR = path.join(__dirname, "../client");
const SERVER_CORE_ONLY = String(process.env.SCPGRAM_SERVER_CORE_ONLY || "").trim() === "1";
const PUBLIC_BASE_URL = String(process.env.SCPGRAM_PUBLIC_BASE_URL || "https://scpgram.scprondation.ru").replace(/\/+$/, "");
const APP_SCHEME = String(process.env.SCPGRAM_APP_SCHEME || "scpgram").replace(/:.*$/, "") || "scpgram";
const UPDATE_DIR = path.resolve(process.env.SCPGRAM_UPDATE_DIR || path.join(__dirname, "../releases"));
const CLIENT_UPDATE_DIR = path.resolve(process.env.SCPGRAM_CLIENT_UPDATE_DIR || path.join(UPDATE_DIR, "client"));
const SERVER_VERSION = "2.0.0";
const APP_UPDATE_DEFAULTS = {
  desktop: {
    enabled: String(process.env.SCPGRAM_DESKTOP_UPDATE_ENABLED || "").trim() === "1",
    version: String(process.env.SCPGRAM_DESKTOP_VERSION || "0.0.0"),
    minVersion: String(process.env.SCPGRAM_DESKTOP_MIN_VERSION || ""),
    fileName: String(process.env.SCPGRAM_DESKTOP_FILE || "scpgram-desktop-win-x64.zip"),
    downloadUrl: String(process.env.SCPGRAM_DESKTOP_DOWNLOAD_URL || ""),
    required: String(process.env.SCPGRAM_DESKTOP_UPDATE_REQUIRED || "") === "1",
    notes: String(process.env.SCPGRAM_DESKTOP_UPDATE_NOTES || "New ScpGram desktop build is available.")
  },
  android: {
    version: String(process.env.SCPGRAM_ANDROID_VERSION || "0.4.13"),
    minVersion: String(process.env.SCPGRAM_ANDROID_MIN_VERSION || ""),
    fileName: String(process.env.SCPGRAM_ANDROID_FILE || "scpgram-android.apk"),
    downloadUrl: String(process.env.SCPGRAM_ANDROID_DOWNLOAD_URL || ""),
    required: String(process.env.SCPGRAM_ANDROID_UPDATE_REQUIRED || "") === "1",
    notes: String(process.env.SCPGRAM_ANDROID_UPDATE_NOTES || "New ScpGram Android build is available.")
  }
};
const CLIENT_FILES_VERSION = String(process.env.SCPGRAM_CLIENT_FILES_VERSION || process.env.SCPGRAM_ANDROID_VERSION || "0.4.13");
const DEFAULT_LARGE_PAYLOAD_BYTES = 2 * 1024 * 1024 * 1024;
const REQUEST_BODY_LIMIT = String(process.env.SCPGRAM_REQUEST_BODY_LIMIT || "2gb");
const MAX_WEBSOCKET_PAYLOAD_BYTES = Number(process.env.SCPGRAM_WS_MAX_PAYLOAD_BYTES || DEFAULT_LARGE_PAYLOAD_BYTES);
const ENABLE_WEBSOCKET_COMPRESSION = String(process.env.SCPGRAM_WS_COMPRESSION || "").trim() === "1";
const STORE_SAVE_DEBOUNCE_MS = Math.max(25, Number(process.env.SCPGRAM_STORE_SAVE_DEBOUNCE_MS || 250));
const STORE_PRETTY_JSON = String(process.env.SCPGRAM_STORE_PRETTY_JSON || "").trim() === "1";
const STORE_DRIVER = String(process.env.SCPGRAM_STORE_DRIVER || "sqlite").trim().toLowerCase();
const SQLITE_PATH = path.resolve(process.env.SCPGRAM_SQLITE_PATH || path.join(path.dirname(DATA_PATH), "scpgram-v2.sqlite"));
const MEDIA_DIR = path.resolve(process.env.SCPGRAM_MEDIA_DIR || path.join(path.dirname(DATA_PATH), "media"));
const MEDIA_INDEX_PATH = path.resolve(process.env.SCPGRAM_MEDIA_INDEX_PATH || path.join(MEDIA_DIR, "media-index.json"));
const RATE_LIMIT_WINDOW_MS = Math.max(1000, Number(process.env.SCPGRAM_RATE_LIMIT_WINDOW_MS || 60000));
const AUTH_RATE_LIMIT_MAX = Math.max(1, Number(process.env.SCPGRAM_AUTH_RATE_LIMIT_MAX || 12));
const REGISTER_RATE_LIMIT_MAX = Math.max(1, Number(process.env.SCPGRAM_REGISTER_RATE_LIMIT_MAX || 6));
const MEDIA_RATE_LIMIT_MAX = Math.max(1, Number(process.env.SCPGRAM_MEDIA_RATE_LIMIT_MAX || 20));
const MESSAGE_RATE_LIMIT_WINDOW_MS = Math.max(1000, Number(process.env.SCPGRAM_MESSAGE_RATE_LIMIT_WINDOW_MS || 10000));
const MESSAGE_RATE_LIMIT_MAX = Math.max(1, Number(process.env.SCPGRAM_MESSAGE_RATE_LIMIT_MAX || 30));
const MAX_MEDIA_UPLOAD_BYTES = Math.max(1024, Number(process.env.SCPGRAM_MAX_MEDIA_UPLOAD_BYTES || 50 * 1024 * 1024));
const MESSAGE_MEMORY_LIMIT = Math.max(0, Number(process.env.SCPGRAM_MESSAGE_MEMORY_LIMIT || 5000));
const MAX_ENCRYPTED_MESSAGE_LENGTH = Number.MAX_SAFE_INTEGER;
const MAX_AVATAR_DATA_URL_LENGTH = Number.MAX_SAFE_INTEGER;
const MAX_PROFILE_WALLPAPER_DATA_URL_LENGTH = Number.MAX_SAFE_INTEGER;
const MAX_PROFILE_MUSIC_DATA_URL_LENGTH = Number.MAX_SAFE_INTEGER;
const MAX_PROFILE_MUSIC_COVER_DATA_URL_LENGTH = Number.MAX_SAFE_INTEGER;
const MAX_PROFILE_POST_IMAGE_DATA_URL_LENGTH = Math.max(1024, Number(process.env.SCPGRAM_MAX_PROFILE_POST_IMAGE_DATA_URL_LENGTH || 2 * 1024 * 1024));
const MAX_PROFILE_POST_MEDIA_DATA_URL_LENGTH = Math.max(MAX_PROFILE_POST_IMAGE_DATA_URL_LENGTH, Number(process.env.SCPGRAM_MAX_PROFILE_POST_MEDIA_DATA_URL_LENGTH || 16 * 1024 * 1024));
const JSON_COMPRESSION_MIN_BYTES = Number(process.env.SCPGRAM_JSON_COMPRESSION_MIN_BYTES || 8192);
const GOOGLE_APPLICATION_CREDENTIALS = String(process.env.GOOGLE_APPLICATION_CREDENTIALS || "").trim();
const USE_FIREBASE_ADC = String(process.env.SCPGRAM_FIREBASE_USE_ADC || "").trim() === "1";
let spotifyAccessTokenCache = { token: "", expiresAt: 0 };
const DEFAULT_TIDAL_API_INSTANCES = [
  "https://eu-central.monochrome.tf",
  "https://api.monochrome.tf",
  "https://monochrome-api.samidy.com",
  "https://us-west.monochrome.tf",
  "https://tidal.kinoplus.online",
  "https://vogel.qqdl.site",
  "https://wolf.qqdl.site",
  "https://katze.qqdl.site",
  "https://maus.qqdl.site",
  "https://hund.qqdl.site",
  "https://hifi.geeked.wtf"
];
const DEFAULT_TIDAL_STREAMING_INSTANCES = [
  "https://eu-hund.qqdl.site",
  "https://eu-katze.qqdl.site",
  "https://eu-maus.qqdl.site",
  "https://eu-vogel.qqdl.site",
  "https://eu-wolf.qqdl.site",
  "https://vogel.qqdl.site",
  "https://wolf.qqdl.site",
  "https://katze.qqdl.site",
  "https://maus.qqdl.site",
  "https://hund.qqdl.site"
];
const TIDAL_API_INSTANCES = String(process.env.SCPGRAM_TIDAL_API_INSTANCES || DEFAULT_TIDAL_API_INSTANCES.join(","))
  .split(",")
  .map((item) => item.trim().replace(/\/+$/, ""))
  .filter(Boolean);
const TIDAL_STREAMING_INSTANCES = String(process.env.SCPGRAM_TIDAL_STREAMING_INSTANCES || DEFAULT_TIDAL_STREAMING_INSTANCES.join(","))
  .split(",")
  .map((item) => item.trim().replace(/\/+$/, ""))
  .filter(Boolean);
const TIDAL_AUDIO_QUALITY = String(process.env.SCPGRAM_TIDAL_QUALITY || "LOSSLESS").trim().toUpperCase() || "LOSSLESS";

function readGoogleApplicationCredentials() {
  if (!GOOGLE_APPLICATION_CREDENTIALS) return null;
  try {
    const credentialPath = path.resolve(GOOGLE_APPLICATION_CREDENTIALS);
    return JSON.parse(fs.readFileSync(credentialPath, "utf8"));
  } catch {
    return null;
  }
}

const GOOGLE_SERVICE_ACCOUNT = readGoogleApplicationCredentials();
const FIREBASE_PROJECT_ID = String(
  GOOGLE_SERVICE_ACCOUNT?.project_id ||
  process.env.SCPGRAM_FIREBASE_PROJECT_ID ||
  process.env.GCLOUD_PROJECT ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  ""
).trim();

const DEFAULT_PRIVACY_SETTINGS = {
  profileVisibility: "everyone",
  phone: "contacts",
  email: "contacts",
  birthDate: "everyone",
  music: "everyone",
  personalChannel: "everyone",
  wallpaper: "everyone",
  profileLink: "everyone"
};

function normalizePrivacyValue(value, fallback = "everyone") {
  const raw = String(value || "").trim();
  return ["everyone", "contacts", "nobody"].includes(raw) ? raw : fallback;
}

function normalizePrivacySettings(value = {}) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return Object.fromEntries(
    Object.entries(DEFAULT_PRIVACY_SETTINGS).map(([key, fallback]) => [
      key,
      normalizePrivacyValue(source[key], fallback)
    ])
  );
}

function safeJsonParse(value, fallback = null) {
  try {
    return JSON.parse(String(value || ""));
  } catch {
    return fallback;
  }
}

function createStoreDatabase() {
  if (STORE_DRIVER === "json" || STORE_DRIVER === "memory") return null;
  try {
    const { DatabaseSync } = require("node:sqlite");
    fs.mkdirSync(path.dirname(SQLITE_PATH), { recursive: true });
    const db = new DatabaseSync(SQLITE_PATH);
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA temp_store = MEMORY;
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY,
        chat_id INTEGER NOT NULL,
        sender_id INTEGER NOT NULL DEFAULT 0,
        kind TEXT NOT NULL DEFAULT 'text',
        created_at INTEGER NOT NULL DEFAULT 0,
        client_temp_id TEXT,
        data TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_messages_chat_id_id ON messages(chat_id, id);
      CREATE INDEX IF NOT EXISTS idx_messages_chat_created_id ON messages(chat_id, created_at, id);
      CREATE INDEX IF NOT EXISTS idx_messages_chat_sender_id ON messages(chat_id, sender_id, id);
      CREATE INDEX IF NOT EXISTS idx_messages_client_temp ON messages(chat_id, sender_id, client_temp_id);
      CREATE TABLE IF NOT EXISTS sticker_packs (
        id TEXT NOT NULL,
        owner_id INTEGER NOT NULL DEFAULT 0,
        name TEXT NOT NULL DEFAULT '',
        sticker_count INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL DEFAULT 0,
        data TEXT NOT NULL,
        PRIMARY KEY (id, owner_id)
      );
      CREATE INDEX IF NOT EXISTS idx_sticker_packs_owner_updated ON sticker_packs(owner_id, updated_at);
      CREATE TABLE IF NOT EXISTS media_objects (
        id TEXT PRIMARY KEY,
        sha256 TEXT NOT NULL UNIQUE,
        kind TEXT NOT NULL DEFAULT 'file',
        mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
        ext TEXT NOT NULL DEFAULT 'bin',
        size INTEGER NOT NULL DEFAULT 0,
        file_path TEXT NOT NULL,
        thumb_path TEXT,
        owner_id INTEGER NOT NULL DEFAULT 0,
        chat_id INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL DEFAULT 0,
        data TEXT NOT NULL DEFAULT '{}'
      );
      CREATE INDEX IF NOT EXISTS idx_media_objects_chat ON media_objects(chat_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_media_objects_owner ON media_objects(owner_id, created_at);
    `);

    const upsertMessageStmt = db.prepare(`
      INSERT OR REPLACE INTO messages (id, chat_id, sender_id, kind, created_at, client_temp_id, data)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const deleteMessageStmt = db.prepare("DELETE FROM messages WHERE id = ?");
    const deleteMessagesForChatStmt = db.prepare("DELETE FROM messages WHERE chat_id = ?");
    const upsertStickerPackStmt = db.prepare(`
      INSERT OR REPLACE INTO sticker_packs (id, owner_id, name, sticker_count, created_at, updated_at, data)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const deleteStickerPackStmt = db.prepare("DELETE FROM sticker_packs WHERE id = ? AND owner_id = ?");
    const upsertMediaRecordStmt = db.prepare(`
      INSERT OR REPLACE INTO media_objects
      (id, sha256, kind, mime_type, ext, size, file_path, thumb_path, owner_id, chat_id, created_at, data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    return {
      enabled: true,
      path: SQLITE_PATH,
      countMessages() {
        return Number(db.prepare("SELECT COUNT(*) AS count FROM messages").get()?.count || 0);
      },
      countStickerPacks() {
        return Number(db.prepare("SELECT COUNT(*) AS count FROM sticker_packs").get()?.count || 0);
      },
      loadMessages() {
        return db.prepare("SELECT data FROM messages ORDER BY id ASC").all()
          .map((row) => safeJsonParse(row.data, null))
          .filter(Boolean);
      },
      getMessage(messageId) {
        const row = db.prepare("SELECT data FROM messages WHERE id = ?").get(Number(messageId || 0));
        return row ? safeJsonParse(row.data, null) : null;
      },
      getMessageByClientTempId(chatId, senderId, clientTempId) {
        const row = db.prepare(`
          SELECT data
          FROM messages
          WHERE chat_id = ?
            AND sender_id = ?
            AND client_temp_id = ?
          ORDER BY id DESC
          LIMIT 1
        `).get(Number(chatId || 0), Number(senderId || 0), String(clientTempId || ""));
        return row ? safeJsonParse(row.data, null) : null;
      },
      getLastMessageForChat(chatId) {
        const row = db.prepare("SELECT data FROM messages WHERE chat_id = ? ORDER BY id DESC LIMIT 1").get(Number(chatId || 0));
        return row ? safeJsonParse(row.data, null) : null;
      },
      getMessagesForChat(chatId, { limit = 0, beforeId = 0, afterId = 0, direction = "asc" } = {}) {
        const normalizedChatId = Number(chatId || 0);
        const normalizedLimit = Math.max(0, Number(limit || 0));
        const normalizedBeforeId = Number(beforeId || 0);
        const normalizedAfterId = Number(afterId || 0);
        let sql = "SELECT data FROM messages WHERE chat_id = ?";
        const params = [normalizedChatId];
        if (normalizedBeforeId > 0) {
          sql += " AND id < ?";
          params.push(normalizedBeforeId);
        }
        if (normalizedAfterId > 0) {
          sql += " AND id > ?";
          params.push(normalizedAfterId);
        }
        sql += ` ORDER BY id ${direction === "desc" ? "DESC" : "ASC"}`;
        if (normalizedLimit > 0) {
          sql += " LIMIT ?";
          params.push(normalizedLimit);
        }
        return db.prepare(sql).all(...params)
          .map((row) => safeJsonParse(row.data, null))
          .filter(Boolean);
      },
      countUnreadMessages(chatId, userId, afterMessageId = 0) {
        const row = db.prepare(`
          SELECT COUNT(*) AS count
          FROM messages
          WHERE chat_id = ?
            AND id > ?
            AND sender_id != ?
            AND NOT (kind = 'system')
        `).get(Number(chatId || 0), Number(afterMessageId || 0), Number(userId || 0));
        return Number(row?.count || 0);
      },
      loadStickerPacks() {
        return db.prepare("SELECT data FROM sticker_packs ORDER BY updated_at DESC").all()
          .map((row) => safeJsonParse(row.data, null))
          .filter(Boolean);
      },
      upsertMessage(message) {
        if (!message?.id) return;
        upsertMessageStmt.run(
          Number(message.id),
          Number(message.chatId || 0),
          Number(message.senderId || 0),
          String(message.kind || "text"),
          Number(message.createdAt || Date.now()),
          message.clientTempId ? String(message.clientTempId) : null,
          JSON.stringify(message)
        );
      },
      deleteMessage(messageId) {
        deleteMessageStmt.run(Number(messageId || 0));
      },
      deleteMessagesForChat(chatId) {
        deleteMessagesForChatStmt.run(Number(chatId || 0));
      },
      upsertStickerPack(pack) {
        if (!pack?.id) return;
        const stickers = Array.isArray(pack.stickers) ? pack.stickers : [];
        upsertStickerPackStmt.run(
          String(pack.id),
          Number(pack.ownerId || 0),
          String(pack.name || ""),
          Math.max(Number(pack.stickerCount || 0), stickers.length),
          Number(pack.createdAt || Date.now()),
          Number(pack.updatedAt || Date.now()),
          JSON.stringify(pack)
        );
      },
      deleteStickerPack(packId, ownerId) {
        deleteStickerPackStmt.run(String(packId || ""), Number(ownerId || 0));
      },
      upsertMediaRecord(record) {
        if (!record?.id || !record?.sha256 || !record?.filePath) return;
        upsertMediaRecordStmt.run(
          String(record.id),
          String(record.sha256),
          String(record.kind || "file"),
          String(record.mimeType || "application/octet-stream"),
          String(record.ext || "bin"),
          Number(record.size || 0),
          String(record.filePath),
          record.thumbPath ? String(record.thumbPath) : null,
          Number(record.ownerId || 0),
          Number(record.chatId || 0),
          Number(record.createdAt || Date.now()),
          JSON.stringify(record.data || {})
        );
      },
      getMediaRecord(mediaId) {
        const row = db.prepare("SELECT * FROM media_objects WHERE id = ?").get(String(mediaId || ""));
        return row ? deserializeMediaRecord(row) : null;
      },
      getMediaRecordByHash(sha256) {
        const row = db.prepare("SELECT * FROM media_objects WHERE sha256 = ?").get(String(sha256 || ""));
        return row ? deserializeMediaRecord(row) : null;
      }
    };
  } catch (error) {
    console.warn(`[store] SQLite disabled: ${error?.message || error}`);
    return null;
  }
}

function deserializeMediaRecord(row = {}) {
  return {
    id: String(row.id || ""),
    sha256: String(row.sha256 || ""),
    kind: String(row.kind || "file"),
    mimeType: String(row.mime_type || "application/octet-stream"),
    ext: String(row.ext || "bin"),
    size: Number(row.size || 0),
    filePath: String(row.file_path || ""),
    thumbPath: row.thumb_path ? String(row.thumb_path) : "",
    ownerId: Number(row.owner_id || 0),
    chatId: Number(row.chat_id || 0),
    createdAt: Number(row.created_at || 0),
    data: safeJsonParse(row.data, {})
  };
}

const storeDb = createStoreDatabase();
let STORE_MESSAGES_DB_BACKED = false;
const fallbackMediaRecordsById = new Map();
const fallbackMediaRecordsByHash = new Map();

function loadFallbackMediaIndex() {
  try {
    const parsed = JSON.parse(fs.readFileSync(MEDIA_INDEX_PATH, "utf8"));
    for (const record of Array.isArray(parsed?.records) ? parsed.records : []) {
      if (!record?.id || !record?.sha256) continue;
      fallbackMediaRecordsById.set(String(record.id), record);
      fallbackMediaRecordsByHash.set(String(record.sha256), record);
    }
  } catch {}
}

function saveFallbackMediaIndex() {
  if (storeDb?.enabled) return;
  try {
    fs.mkdirSync(path.dirname(MEDIA_INDEX_PATH), { recursive: true });
    fs.writeFileSync(
      MEDIA_INDEX_PATH,
      JSON.stringify({ records: Array.from(fallbackMediaRecordsById.values()) }),
      "utf8"
    );
  } catch {}
}

loadFallbackMediaIndex();

function normalizeMediaExtension(mimeType = "", fallback = "bin") {
  const mime = String(mimeType || "").toLowerCase();
  if (mime.includes("webp")) return "webp";
  if (mime.includes("webm")) return "webm";
  if (mime.includes("png")) return "png";
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("svg")) return "svg";
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("wav")) return "wav";
  return String(fallback || "bin").replace(/[^a-z0-9]+/gi, "").slice(0, 12) || "bin";
}

function parseDataUrlToBuffer(dataUrl = "") {
  const match = String(dataUrl || "").match(/^data:([^;,]+)?((?:;[^,]+)*),(.*)$/i);
  if (!match) return null;
  const mimeType = match[1] || "application/octet-stream";
  const meta = String(match[2] || "").toLowerCase();
  const body = String(match[3] || "");
  try {
    const buffer = meta.includes(";base64")
      ? Buffer.from(body.replace(/\s+/g, ""), "base64")
      : Buffer.from(decodeURIComponent(body));
    return buffer.length ? { buffer, mimeType } : null;
  } catch {
    return null;
  }
}

function getMediaFilePath(sha256, ext = "bin") {
  const safeSha = String(sha256 || "").replace(/[^a-f0-9]/gi, "").toLowerCase();
  const safeExt = normalizeMediaExtension("", ext);
  return path.join(MEDIA_DIR, safeSha.slice(0, 2) || "00", `${safeSha}.${safeExt}`);
}

function saveMediaBuffer(buffer, options = {}) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) return null;
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const existing = storeDb?.getMediaRecordByHash(sha256) || fallbackMediaRecordsByHash.get(sha256);
  if (existing?.filePath && fs.existsSync(existing.filePath)) return existing;

  const mimeType = String(options.mimeType || "application/octet-stream");
  const ext = normalizeMediaExtension(mimeType, options.ext || "bin");
  const filePath = getMediaFilePath(sha256, ext);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, buffer);

  const record = {
    id: `m_${sha256.slice(0, 32)}`,
    sha256,
    kind: String(options.kind || "file").slice(0, 48),
    mimeType,
    ext,
    size: buffer.length,
    filePath,
    thumbPath: "",
    ownerId: Number(options.ownerId || 0),
    chatId: Number(options.chatId || 0),
    createdAt: Date.now(),
    data: options.data && typeof options.data === "object" ? options.data : {}
  };
  if (storeDb?.enabled) storeDb.upsertMediaRecord(record);
  else {
    fallbackMediaRecordsById.set(record.id, record);
    fallbackMediaRecordsByHash.set(record.sha256, record);
    saveFallbackMediaIndex();
  }
  return record;
}

function saveDataUrlMedia(dataUrl = "", options = {}) {
  const parsed = parseDataUrlToBuffer(dataUrl);
  if (!parsed) return null;
  return saveMediaBuffer(parsed.buffer, {
    ...options,
    mimeType: options.mimeType || parsed.mimeType
  });
}

function mediaRecordToDataUrl(record = {}) {
  if (!record?.filePath || !fs.existsSync(record.filePath)) return "";
  try {
    const buffer = fs.readFileSync(record.filePath);
    return `data:${record.mimeType || "application/octet-stream"};base64,${buffer.toString("base64")}`;
  } catch {
    return "";
  }
}

function normalizeStickerPackId(value = "") {
  return String(value || "")
    .trim()
    .replace(/[^a-zA-Z0-9_.:-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 96);
}

function normalizeServerStickerItem(sticker = {}) {
  const dataUrl = String(sticker?.dataUrl || "").trim();
  const emoji = String(sticker?.emoji || "").trim().slice(0, 16);
  const existingMediaId = String(sticker?.mediaId || sticker?.media_id || "").trim();
  if (!dataUrl && !emoji && !existingMediaId) return null;
  const mimeMatch = dataUrl.match(/^data:([^;,]+)/i);
  const storedMedia = dataUrl
    ? saveDataUrlMedia(dataUrl, {
      kind: "sticker",
      mimeType: String(sticker.mimeType || mimeMatch?.[1] || "application/octet-stream"),
      ownerId: Number(sticker.ownerId || 0),
      data: {
        label: String(sticker.label || sticker.name || "Sticker").trim().slice(0, 80) || "Sticker",
        emoji
      }
    })
    : null;
  return {
    id: normalizeStickerPackId(sticker.id) || `sticker_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
    label: String(sticker.label || sticker.name || "Sticker").trim().slice(0, 80) || "Sticker",
    emoji,
    dataUrl: storeDb && storedMedia ? "" : dataUrl,
    mediaId: String(storedMedia?.id || existingMediaId || ""),
    mimeType: String(sticker.mimeType || mimeMatch?.[1] || storedMedia?.mimeType || "").trim().slice(0, 120),
    size: Number(sticker.size || storedMedia?.size || 0),
    createdAt: Number(sticker.createdAt || Date.now())
  };
}

function normalizeServerStickerPack(pack = {}, ownerId = 0) {
  const normalizedOwnerId = Number(ownerId || pack.ownerId || 0);
  const stickers = (Array.isArray(pack?.stickers) ? pack.stickers : [])
    .map((sticker) => normalizeServerStickerItem({ ...sticker, ownerId: normalizedOwnerId }))
    .filter(Boolean)
    .slice(0, 500);
  const stickerCount = Math.max(stickers.length, Number(pack?.stickerCount || pack?.count || 0));
  if (!stickers.length && !stickerCount) return null;
  return {
    id: normalizeStickerPackId(pack.id) || `pack_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
    ownerId: normalizedOwnerId,
    name: String(pack.name || "Sticker pack").trim().slice(0, 80) || "Sticker pack",
    stickers,
    stickerCount,
    createdAt: Number(pack.createdAt || Date.now()),
    updatedAt: Number(pack.updatedAt || Date.now())
  };
}

function serializeStickerPackMeta(pack = {}) {
  const stickers = Array.isArray(pack.stickers) ? pack.stickers : [];
  return {
    id: String(pack.id || ""),
    ownerId: Number(pack.ownerId || 0),
    name: String(pack.name || "Sticker pack"),
    stickerCount: Math.max(Number(pack.stickerCount || 0), stickers.length),
    stickersLoaded: false,
    createdAt: Number(pack.createdAt || 0),
    updatedAt: Number(pack.updatedAt || 0)
  };
}

function serializeStickerPackFull(pack = {}) {
  return {
    ...serializeStickerPackMeta(pack),
    stickersLoaded: true,
    stickers: (Array.isArray(pack.stickers) ? pack.stickers : []).map((sticker) => ({
      id: String(sticker.id || ""),
      label: String(sticker.label || "Sticker"),
      emoji: String(sticker.emoji || ""),
      dataUrl: String(sticker.dataUrl || "") || mediaRecordToDataUrl(storeDb?.getMediaRecord(sticker.mediaId)),
      mediaId: String(sticker.mediaId || ""),
      mimeType: String(sticker.mimeType || ""),
      size: Number(sticker.size || 0),
      createdAt: Number(sticker.createdAt || 0)
    }))
  };
}

function normalizeProfileFollowRecord(record = {}) {
  const followerId = Number(record.followerId || record.follower_id || 0);
  const followingId = Number(record.followingId || record.following_id || 0);
  if (!followerId || !followingId || followerId === followingId) return null;
  return {
    followerId,
    followingId,
    createdAt: Number(record.createdAt || Date.now())
  };
}

function normalizeProfilePostRecord(record = {}) {
  const id = Number(record.id || 0);
  const authorId = Number(record.authorId || record.author_id || 0);
  const imageDataUrl = sanitizeProfilePostImageDataUrl(record.imageDataUrl || record.image_data_url || "");
  if (!id || !authorId || !imageDataUrl) return null;
  return {
    id,
    authorId,
    imageDataUrl,
    title: String(record.title || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 80),
    description: String(record.description || "").trim().slice(0, 600),
    createdAt: Number(record.createdAt || Date.now()),
    updatedAt: Number(record.updatedAt || record.createdAt || Date.now())
  };
}

function createEmptyStore() {
  return {
    counters: {
      user: 1,
      chat: 1,
      message: 1,
      news: 1,
      callLog: 1,
      friendRequest: 1,
      ad: 1,
      stickerPack: 1,
      profilePost: 1
    },
    users: [],
    chats: [],
    messages: [],
    newsPosts: [],
    callLogs: [],
    friendRequests: [],
    friendships: [],
    profileFollows: [],
    profilePosts: [],
    pushSubscriptions: [],
    fcmTokens: [],
    stickerPacks: [],
    sessions: [],
    settings: {}
  };
}

function loadStore() {
  try {
    const raw = fs.readFileSync(DATA_PATH, "utf8");
    const parsed = JSON.parse(raw);
    const jsonMessages = Array.isArray(parsed?.messages) ? parsed.messages.map((message) => ({
      kind: "text",
      plainPreview: null,
      ...message
    })) : [];
    const jsonStickerPacks = Array.isArray(parsed?.stickerPacks)
      ? parsed.stickerPacks.map((pack) => normalizeServerStickerPack(pack, pack?.ownerId)).filter(Boolean)
      : [];
    let messages = jsonMessages;
    let stickerPacks = jsonStickerPacks;
    if (storeDb?.enabled) {
      if (jsonMessages.length && storeDb.countMessages() === 0) {
        for (const message of jsonMessages) storeDb.upsertMessage(message);
      }
      if (jsonStickerPacks.length && storeDb.countStickerPacks() === 0) {
        for (const pack of jsonStickerPacks) storeDb.upsertStickerPack(pack);
      }
      const dbMessageCount = storeDb.countMessages();
      STORE_MESSAGES_DB_BACKED = dbMessageCount > MESSAGE_MEMORY_LIMIT;
      const dbMessages = dbMessageCount > MESSAGE_MEMORY_LIMIT ? [] : storeDb.loadMessages();
      const dbStickerPacks = storeDb.loadStickerPacks();
      if (dbMessageCount || jsonMessages.length) messages = dbMessages;
      if (dbStickerPacks.length || jsonStickerPacks.length) stickerPacks = dbStickerPacks;
      if (jsonMessages.length || jsonStickerPacks.length) {
        console.log(`[store] migrated JSON payloads into SQLite: messages=${dbMessageCount}, stickerPacks=${stickerPacks.length}`);
      }
    }
    return {
      counters: {
        user: Number(parsed?.counters?.user || 1),
        chat: Number(parsed?.counters?.chat || 1),
        message: Number(parsed?.counters?.message || 1),
        news: Number(parsed?.counters?.news || 1),
        callLog: Number(parsed?.counters?.callLog || 1),
        friendRequest: Number(parsed?.counters?.friendRequest || ((parsed?.friendRequests || []).reduce((max, request) => Math.max(max, Number(request?.id || 0)), 0) + 1) || 1),
        ad: Number(parsed?.counters?.ad || ((parsed?.ads || []).reduce((max, ad) => Math.max(max, Number(ad?.id || 0)), 0) + 1) || 1),
        stickerPack: Number(parsed?.counters?.stickerPack || ((parsed?.stickerPacks || []).reduce((max, pack) => Math.max(max, Number(String(pack?.id || "").replace(/\D+/g, "") || 0)), 0) + 1) || 1),
        profilePost: Number(parsed?.counters?.profilePost || ((parsed?.profilePosts || []).reduce((max, post) => Math.max(max, Number(post?.id || 0)), 0) + 1) || 1)
      },
      users: Array.isArray(parsed?.users) ? parsed.users.map((user) => ({
        nickname: null,
        tag: null,
        wallpaperUrl: null,
        themeJson: null,
        avatarDataUrl: null,
        bio: null,
        musicUrl: null,
        musicTitle: null,
        musicArtist: null,
        musicCoverDataUrl: null,
        musicSourceId: null,
        musicPlaylist: [],
        personalChannel: null,
        birthDate: null,
        phone: null,
        email: null,
        phoneVerified: false,
        emailVerified: false,
        verificationCodes: {},
        seenAdIds: [],
        privacySettings: normalizePrivacySettings(),
        ...user,
        musicPlaylist: Array.isArray(user?.musicPlaylist) ? user.musicPlaylist : [],
        seenAdIds: Array.isArray(user?.seenAdIds)
          ? user.seenAdIds.map((id) => Number(id)).filter(Boolean)
          : []
      })) : [],
      chats: Array.isArray(parsed?.chats) ? parsed.chats.map((chat) => ({
        title: null,
        ownerId: null,
        avatarDataUrl: null,
        ...chat
      })) : [],
      messages,
      newsPosts: Array.isArray(parsed?.newsPosts) ? parsed.newsPosts : [],
      callLogs: Array.isArray(parsed?.callLogs) ? parsed.callLogs : [],
      ads: Array.isArray(parsed?.ads) ? parsed.ads.map((ad) => ({
        id: Number(ad.id),
        pages: Array.isArray(ad.pages) ? ad.pages.map((page) => ({
          imageDataUrl: String(page?.imageDataUrl || ""),
          text: String(page?.text || "")
        })).filter((page) => page.imageDataUrl) : [],
        linkUrl: String(ad.linkUrl || ""),
        authorId: Number(ad.authorId || 0),
        active: ad.active !== false,
        createdAt: Number(ad.createdAt || Date.now())
      })).filter((ad) => ad.id && ad.pages.length) : [],
      friendRequests: Array.isArray(parsed?.friendRequests) ? parsed.friendRequests.map((request) => ({
        id: Number(request.id),
        fromUserId: Number(request.fromUserId),
        toUserId: Number(request.toUserId),
        status: ["accepted", "declined"].includes(String(request.status || "")) ? String(request.status) : "pending",
        createdAt: Number(request.createdAt || Date.now()),
        respondedAt: Number(request.respondedAt || 0) || null
      })).filter((request) => request.id && request.fromUserId && request.toUserId) : [],
      friendships: Array.isArray(parsed?.friendships) ? parsed.friendships.map((friendship) => ({
        userIds: Array.isArray(friendship.userIds) ? friendship.userIds.map((id) => Number(id)).filter(Boolean).sort((a, b) => a - b) : [],
        source: String(friendship.source || "accepted"),
        createdAt: Number(friendship.createdAt || Date.now())
      })).filter((friendship) => friendship.userIds.length === 2 && friendship.userIds[0] !== friendship.userIds[1]) : [],
      profileFollows: Array.isArray(parsed?.profileFollows)
        ? parsed.profileFollows.map(normalizeProfileFollowRecord).filter(Boolean)
        : [],
      profilePosts: Array.isArray(parsed?.profilePosts)
        ? parsed.profilePosts.map(normalizeProfilePostRecord).filter(Boolean)
        : [],
      pushSubscriptions: Array.isArray(parsed?.pushSubscriptions) ? parsed.pushSubscriptions : [],
      fcmTokens: Array.isArray(parsed?.fcmTokens) ? parsed.fcmTokens : [],
      stickerPacks,
      sessions: Array.isArray(parsed?.sessions) ? parsed.sessions.map((session) => ({
        id: String(session?.id || ""),
        userId: Number(session?.userId || 0),
        deviceId: String(session?.deviceId || ""),
        deviceName: String(session?.deviceName || "Устройство").slice(0, 120),
        platform: String(session?.platform || "web").slice(0, 40),
        userAgent: String(session?.userAgent || "").slice(0, 240),
        createdAt: Number(session?.createdAt || Date.now()),
        lastSeenAt: Number(session?.lastSeenAt || session?.createdAt || Date.now()),
        revokedAt: Number(session?.revokedAt || 0) || null
      })).filter((session) => session.id && session.userId) : [],
      settings: parsed?.settings && typeof parsed.settings === "object" ? parsed.settings : {}
    };
  } catch {
    return createEmptyStore();
  }
}

const store = loadStore();

const indexes = {
  usersRef: null,
  usersLength: -1,
  userById: new Map(),
  userByLogin: new Map(),
  chatsRef: null,
  chatsLength: -1,
  chatById: new Map(),
  privateChatByPair: new Map(),
  officialChatByOwnerId: new Map(),
  savedChatByOwnerId: new Map(),
  chatIdsByUserId: new Map(),
  messagesRef: null,
  messagesLength: -1,
  messageById: new Map(),
  messagesByChatId: new Map(),
  systemMessageByRef: new Map(),
  friendRequestMessageByRequestId: new Map(),
  friendshipsRef: null,
  friendshipsLength: -1,
  friendshipByPair: new Map(),
  friendRequestsRef: null,
  friendRequestsLength: -1,
  friendRequestById: new Map(),
  pendingFriendRequestByPair: new Map()
};

let storeSaveTimer = null;
let storeSaveDirty = false;
let storeSaveInProgress = false;

function pairKey(userIdA, userIdB) {
  const a = Number(userIdA || 0);
  const b = Number(userIdB || 0);
  if (!a || !b) return "";
  return `${Math.min(a, b)}:${Math.max(a, b)}`;
}

function directionalPairKey(fromUserId, toUserId) {
  const from = Number(fromUserId || 0);
  const to = Number(toUserId || 0);
  return from && to ? `${from}:${to}` : "";
}

function ensureUserIndexes() {
  if (indexes.usersRef === store.users && indexes.usersLength === store.users.length) return;
  indexes.usersRef = store.users;
  indexes.usersLength = store.users.length;
  indexes.userById = new Map();
  indexes.userByLogin = new Map();
  for (const user of store.users || []) {
    const id = Number(user?.id || 0);
    if (id) indexes.userById.set(id, user);
    if (user?.login) indexes.userByLogin.set(String(user.login), user);
  }
}

function ensureChatIndexes() {
  if (indexes.chatsRef === store.chats && indexes.chatsLength === store.chats.length) return;
  indexes.chatsRef = store.chats;
  indexes.chatsLength = store.chats.length;
  indexes.chatById = new Map();
  indexes.privateChatByPair = new Map();
  indexes.officialChatByOwnerId = new Map();
  indexes.savedChatByOwnerId = new Map();
  indexes.chatIdsByUserId = new Map();
  for (const chat of store.chats || []) {
    const id = Number(chat?.id || 0);
    if (!id) continue;
    indexes.chatById.set(id, chat);
    if (chat.type === "official" && chat.ownerId) indexes.officialChatByOwnerId.set(Number(chat.ownerId), chat);
    if (chat.type === "saved" && chat.ownerId) indexes.savedChatByOwnerId.set(Number(chat.ownerId), chat);
    if (chat.type === "private" && Array.isArray(chat.members) && chat.members.length === 2) {
      indexes.privateChatByPair.set(pairKey(chat.members[0], chat.members[1]), chat);
    }
    for (const memberId of chat.members || []) {
      const normalizedMemberId = Number(memberId || 0);
      if (!normalizedMemberId) continue;
      if (!indexes.chatIdsByUserId.has(normalizedMemberId)) indexes.chatIdsByUserId.set(normalizedMemberId, new Set());
      indexes.chatIdsByUserId.get(normalizedMemberId).add(id);
    }
  }
}

function markChatIndexesDirty() {
  indexes.chatsLength = -1;
}

function ensureMessageIndexes() {
  if (indexes.messagesRef === store.messages && indexes.messagesLength === store.messages.length) return;
  indexes.messagesRef = store.messages;
  indexes.messagesLength = store.messages.length;
  indexes.messageById = new Map();
  indexes.messagesByChatId = new Map();
  indexes.systemMessageByRef = new Map();
  indexes.friendRequestMessageByRequestId = new Map();
  for (const message of store.messages || []) {
    const id = Number(message?.id || 0);
    const chatId = Number(message?.chatId || 0);
    if (id) indexes.messageById.set(id, message);
    if (chatId) {
      if (!indexes.messagesByChatId.has(chatId)) indexes.messagesByChatId.set(chatId, []);
      indexes.messagesByChatId.get(chatId).push(message);
    }
    if (message?.kind === "system") {
      const ref = String(message.systemRef || "");
      if (ref) indexes.systemMessageByRef.set(ref, message);
      const requestId = Number(message.systemAction?.requestId || 0);
      if (requestId && String(message.systemAction?.type || "") === "friend_request") {
        indexes.friendRequestMessageByRequestId.set(requestId, message);
      }
    }
  }
  for (const rows of indexes.messagesByChatId.values()) {
    rows.sort((a, b) => Number(a.id || 0) - Number(b.id || 0));
  }
}

function ensureFriendshipIndexes() {
  if (indexes.friendshipsRef === store.friendships && indexes.friendshipsLength === store.friendships.length) return;
  indexes.friendshipsRef = store.friendships;
  indexes.friendshipsLength = store.friendships.length;
  indexes.friendshipByPair = new Map();
  for (const friendship of store.friendships || []) {
    const ids = Array.isArray(friendship.userIds) ? friendship.userIds.map((id) => Number(id || 0)).filter(Boolean) : [];
    if (ids.length === 2) indexes.friendshipByPair.set(pairKey(ids[0], ids[1]), friendship);
  }
}

function ensureFriendRequestIndexes() {
  if (indexes.friendRequestsRef === store.friendRequests && indexes.friendRequestsLength === store.friendRequests.length) return;
  indexes.friendRequestsRef = store.friendRequests;
  indexes.friendRequestsLength = store.friendRequests.length;
  indexes.friendRequestById = new Map();
  indexes.pendingFriendRequestByPair = new Map();
  for (const request of store.friendRequests || []) {
    const id = Number(request?.id || 0);
    if (id) indexes.friendRequestById.set(id, request);
    if (String(request?.status || "pending") === "pending") {
      const key = directionalPairKey(request.fromUserId, request.toUserId);
      if (key) indexes.pendingFriendRequestByPair.set(key, request);
    }
  }
}

function ensureVapidKeys() {
  if (!store.settings || typeof store.settings !== "object") store.settings = {};
  if (!store.settings.vapidKeys?.publicKey || !store.settings.vapidKeys?.privateKey) {
    store.settings.vapidKeys = webpush.generateVAPIDKeys();
    saveStore();
  }
  webpush.setVapidDetails(
    String(process.env.SCPGRAM_VAPID_SUBJECT || "mailto:scpgram@localhost"),
    store.settings.vapidKeys.publicKey,
    store.settings.vapidKeys.privateKey
  );
}

function serializeStore() {
  if (!storeDb?.enabled) return JSON.stringify(store, null, STORE_PRETTY_JSON ? 2 : 0);
  const compactStore = {
    ...store,
    messages: [],
    stickerPacks: [],
    storage: {
      driver: "sqlite",
      sqlitePath: SQLITE_PATH,
      mediaDir: MEDIA_DIR,
      updatedAt: Date.now()
    }
  };
  return JSON.stringify(compactStore, null, STORE_PRETTY_JSON ? 2 : 0);
}

function flushStoreSync() {
  if (storeSaveTimer) clearTimeout(storeSaveTimer);
  storeSaveTimer = null;
  storeSaveDirty = false;
  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, serializeStore(), "utf8");
}

function scheduleStoreSave() {
  if (storeSaveTimer) return;
  storeSaveTimer = setTimeout(() => {
    storeSaveTimer = null;
    flushStoreAsync().catch((error) => console.error("Failed to save ScpGram store:", error));
  }, STORE_SAVE_DEBOUNCE_MS);
  storeSaveTimer.unref?.();
}

async function flushStoreAsync() {
  if (storeSaveInProgress) {
    scheduleStoreSave();
    return;
  }
  if (!storeSaveDirty) return;
  storeSaveDirty = false;
  storeSaveInProgress = true;
  const tmpPath = `${DATA_PATH}.${process.pid}.tmp`;
  try {
    await fs.promises.mkdir(path.dirname(DATA_PATH), { recursive: true });
    await fs.promises.writeFile(tmpPath, serializeStore(), "utf8");
    await fs.promises.rename(tmpPath, DATA_PATH);
  } catch (error) {
    storeSaveDirty = true;
    fs.promises.unlink(tmpPath).catch(() => {});
    throw error;
  } finally {
    storeSaveInProgress = false;
    if (storeSaveDirty) scheduleStoreSave();
  }
}

function saveStore(options = {}) {
  storeSaveDirty = true;
  if (options?.immediate) {
    flushStoreSync();
    return;
  }
  scheduleStoreSave();
}

const rateLimitBuckets = new Map();
let lastRateLimitSweepAt = 0;

function getRequestIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)[0];
  return forwarded || String(req.socket?.remoteAddress || req.ip || "unknown");
}

function consumeRateLimit(scope, key, { max, windowMs }) {
  const now = Date.now();
  if (now - lastRateLimitSweepAt > 60000) {
    lastRateLimitSweepAt = now;
    for (const [bucketKey, bucket] of rateLimitBuckets.entries()) {
      if (!bucket || Number(bucket.resetAt || 0) <= now) rateLimitBuckets.delete(bucketKey);
    }
  }

  const bucketKey = `${scope}:${String(key || "unknown")}`;
  let bucket = rateLimitBuckets.get(bucketKey);
  if (!bucket || Number(bucket.resetAt || 0) <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    rateLimitBuckets.set(bucketKey, bucket);
  }
  bucket.count += 1;
  const remaining = Math.max(0, max - bucket.count);
  return {
    allowed: bucket.count <= max,
    remaining,
    retryAfterMs: Math.max(0, Number(bucket.resetAt || now) - now)
  };
}

function rateLimitMiddleware(scope, config, keyFactory = getRequestIp) {
  return (req, res, next) => {
    const result = consumeRateLimit(scope, keyFactory(req), config);
    res.setHeader("X-RateLimit-Limit", String(config.max));
    res.setHeader("X-RateLimit-Remaining", String(result.remaining));
    if (result.allowed) return next();
    res.setHeader("Retry-After", String(Math.max(1, Math.ceil(result.retryAfterMs / 1000))));
    return res.status(429).json({ error: "RATE_LIMITED", retryAfterMs: result.retryAfterMs });
  };
}

function canAcceptSocketRate(ws, scope, config) {
  const userKey = ws.userId ? `u:${Number(ws.userId)}` : `ip:${String(ws.remoteAddress || "unknown")}`;
  return consumeRateLimit(scope, userKey, config);
}

function checkWritableDirectory(dirPath) {
  const absolutePath = path.resolve(dirPath);
  const probePath = path.join(absolutePath, `.health-${process.pid}-${Date.now()}.tmp`);
  try {
    fs.mkdirSync(absolutePath, { recursive: true });
    fs.writeFileSync(probePath, "ok");
    fs.unlinkSync(probePath);
    return { ok: true, path: absolutePath };
  } catch (error) {
    try { if (fs.existsSync(probePath)) fs.unlinkSync(probePath); } catch {}
    return { ok: false, path: absolutePath, error: String(error?.message || error) };
  }
}

function checkSqliteHealth() {
  if (STORE_DRIVER !== "sqlite") return { ok: true, driver: STORE_DRIVER, enabled: false };
  if (!storeDb?.enabled) return { ok: false, driver: STORE_DRIVER, enabled: false };
  try {
    storeDb.countMessages?.();
    return { ok: true, driver: STORE_DRIVER, enabled: true, path: SQLITE_PATH };
  } catch (error) {
    return { ok: false, driver: STORE_DRIVER, enabled: true, path: SQLITE_PATH, error: String(error?.message || error) };
  }
}

ensureVapidKeys();

function flushStoreAndExit(signal) {
  try {
    if (storeSaveDirty || storeSaveTimer) flushStoreSync();
  } finally {
    process.exit(signal === "SIGTERM" ? 0 : 130);
  }
}

process.once("SIGINT", () => flushStoreAndExit("SIGINT"));
process.once("SIGTERM", () => flushStoreAndExit("SIGTERM"));

function getFirebaseClientConfig() {
  const config = {
    apiKey: String(process.env.SCPGRAM_FIREBASE_API_KEY || "").trim(),
    authDomain: String(process.env.SCPGRAM_FIREBASE_AUTH_DOMAIN || "").trim(),
    projectId: FIREBASE_PROJECT_ID,
    appId: String(process.env.SCPGRAM_FIREBASE_APP_ID || "").trim(),
    messagingSenderId: String(process.env.SCPGRAM_FIREBASE_MESSAGING_SENDER_ID || "").trim(),
    storageBucket: String(process.env.SCPGRAM_FIREBASE_STORAGE_BUCKET || "").trim()
  };
  Object.keys(config).forEach((key) => {
    if (!config[key]) delete config[key];
  });
  return config;
}

function isFirebaseClientConfigured() {
  const config = getFirebaseClientConfig();
  return Boolean(config.apiKey && config.projectId && config.appId);
}

function getFirebaseAdminApp() {
  if (!GOOGLE_SERVICE_ACCOUNT && !USE_FIREBASE_ADC) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }
  if (!firebaseAdmin.apps.length) {
    const options = {};
    if (FIREBASE_PROJECT_ID) options.projectId = FIREBASE_PROJECT_ID;
    if (GOOGLE_SERVICE_ACCOUNT) {
      options.credential = firebaseAdmin.credential.cert(GOOGLE_SERVICE_ACCOUNT);
      if (!options.projectId && GOOGLE_SERVICE_ACCOUNT.project_id) options.projectId = GOOGLE_SERVICE_ACCOUNT.project_id;
    } else if (GOOGLE_APPLICATION_CREDENTIALS) {
      throw new Error("FIREBASE_CREDENTIALS_INVALID");
    }
    firebaseAdmin.initializeApp(options);
  }
  return firebaseAdmin.app();
}

function isFirebaseAdminConfigured() {
  return Boolean(GOOGLE_SERVICE_ACCOUNT || USE_FIREBASE_ADC);
}

function getFirebaseAdminAuth() {
  return getFirebaseAdminApp().auth();
}

function getFirebaseAdminMessaging() {
  return getFirebaseAdminApp().messaging();
}

async function verifyFirebaseIdToken(idToken) {
  const token = String(idToken || "").trim();
  if (!token) {
    const error = new Error("FIREBASE_TOKEN_REQUIRED");
    error.statusCode = 400;
    throw error;
  }
  try {
    return await getFirebaseAdminAuth().verifyIdToken(token);
  } catch (error) {
    if (error.message === "FIREBASE_NOT_CONFIGURED" || error.message === "FIREBASE_CREDENTIALS_INVALID") {
      error.statusCode = 503;
      throw error;
    }
    const wrapped = new Error("FIREBASE_TOKEN_INVALID");
    wrapped.statusCode = 401;
    throw wrapped;
  }
}

function nextId(key) {
  const id = Number(store.counters[key] || 1);
  store.counters[key] = id + 1;
  return id;
}

function normalizeLogin(value) {
  return String(value || "").trim().toLowerCase();
}

function validateLogin(login) {
  return /^[a-z0-9_]{3,24}$/.test(login);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, encoded) {
  const [scheme, salt, expected] = String(encoded || "").split(":");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expected, "hex"));
}

function sanitizeAvatarDataUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (raw.length > MAX_AVATAR_DATA_URL_LENGTH) return null;
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,[a-z0-9+/=]+$/i.test(raw)) return null;
  return raw;
}

function sanitizeProfilePostMediaDataUrl(value) {
  const raw = String(value || "").trim();
  if (!raw || raw.length > MAX_PROFILE_POST_MEDIA_DATA_URL_LENGTH) return null;
  if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(raw)
    && !/^data:video\/(mp4|webm|ogg|quicktime|x-m4v);base64,[a-z0-9+/=]+$/i.test(raw)) return null;
  return raw;
}

// Старое имя оставлено для совместимости с уже существующими клиентами.
function sanitizeProfilePostImageDataUrl(value) {
  return sanitizeProfilePostMediaDataUrl(value);
}

function sanitizeProfileWallpaperUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(raw)) {
    if (raw.length > MAX_PROFILE_WALLPAPER_DATA_URL_LENGTH) return null;
    return raw;
  }
  if (/^data:video\/(mp4|webm|ogg|quicktime|x-m4v);base64,[a-z0-9+/=]+$/i.test(raw)) {
    if (raw.length > MAX_PROFILE_WALLPAPER_DATA_URL_LENGTH) return null;
    return raw;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href.slice(0, 1000);
  } catch {
    return null;
  }
  return null;
}

function sanitizeProfileMusicUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (isEncryptedProfileMusicValue(raw)) return null;
  if (raw.length > MAX_PROFILE_MUSIC_DATA_URL_LENGTH) return null;
  if (/^data:audio\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i.test(raw)) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return raw.slice(0, 1000);
  } catch {
    return null;
  }
  return null;
}

function sanitizeProfileMusicCoverDataUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (raw.length > MAX_PROFILE_MUSIC_COVER_DATA_URL_LENGTH) return null;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[a-z0-9+/=]+$/i.test(raw)) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href.slice(0, 1000);
  } catch {
    return null;
  }
  return null;
}

function sanitizeEmojiStatusCustom(value) {
  if (!value || typeof value !== "object") return null;
  const dataUrl = String(value.dataUrl || value.data_url || "").trim();
  if (!dataUrl) return null;
  if (dataUrl.length > MAX_AVATAR_DATA_URL_LENGTH) return null;
  if (!/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(dataUrl)) return null;
  return {
    id: String(value.id || `emoji_${Date.now()}`).replace(/[\r\n\t]+/g, " ").trim().slice(0, 80) || `emoji_${Date.now()}`,
    label: String(value.label || "Эмодзи").replace(/[\r\n\t]+/g, " ").trim().slice(0, 40) || "Эмодзи",
    dataUrl
  };
}

function sanitizeProfileMusicPlaylist(value) {
  const rows = Array.isArray(value) ? value : [];
  const result = [];
  for (const row of rows.slice(0, 40)) {
    if (!row || typeof row !== "object") continue;
    const musicUrl = sanitizeProfileMusicUrl(row.musicUrl || row.music_url || row.audioUrl || row.audio_url);
    if (!musicUrl) continue;
    const id = String(row.id || row.musicSourceId || row.music_source_id || musicUrl)
      .replace(/[\r\n\t]+/g, " ")
      .trim()
      .slice(0, 180) || `profile-track-${result.length + 1}`;
    result.push({
      id,
      musicUrl,
      title: String(row.title || row.musicTitle || row.music_title || "").trim().slice(0, 80) || null,
      artist: String(row.artist || row.musicArtist || row.music_artist || "").trim().slice(0, 80) || null,
      artworkUrl: sanitizeProfileMusicCoverDataUrl(row.artworkUrl || row.artwork_url || row.musicCoverDataUrl || row.music_cover_data_url)
    });
  }
  return result;
}

function isEncryptedProfileMusicValue(value) {
  const raw = String(value || "").trim();
  if (!raw) return false;
  const markers = ["encryptedData", "ciphertext", "wrappedKeysByUserId", "senderWrappedKey", "recipientWrappedKey"];
  if (markers.some((marker) => raw.includes(marker))) return true;
  if (/^data:application\/(json|octet-stream);base64,/i.test(raw)) return true;
  const match = raw.match(/^data:[^;,]+;base64,([a-z0-9+/=]+)/i);
  if (!match) return false;
  try {
    const decoded = Buffer.from(match[1].slice(0, 8192), "base64").toString("utf8");
    return markers.some((marker) => decoded.includes(marker));
  } catch {
    return false;
  }
}

function clearEncryptedProfileMusic(user) {
  if (!user || !isEncryptedProfileMusicValue(user.musicUrl)) return false;
  user.musicUrl = null;
  user.musicTitle = null;
  user.musicArtist = null;
  user.musicCoverDataUrl = null;
  user.musicSourceId = null;
  return true;
}

function sanitizeImageDataUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(raw)) return null;
  return raw;
}

function sanitizeExternalUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.href.slice(0, 1000);
  } catch {
    return "";
  }
}

function sanitizeDeviceMetaValue(value = "", fallback = "") {
  return String(value || fallback || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 160);
}

function getRequestDeviceMeta(req) {
  const platform = sanitizeDeviceMetaValue(req.headers["x-scpgram-platform"], "web").slice(0, 40) || "web";
  const deviceId = sanitizeDeviceMetaValue(req.headers["x-scpgram-device-id"], "").slice(0, 120) || crypto.randomUUID();
  const rawName = sanitizeDeviceMetaValue(req.headers["x-scpgram-device-name"], "");
  const userAgent = sanitizeDeviceMetaValue(req.headers["user-agent"], "").slice(0, 240);
  const deviceName = rawName || (platform === "android" ? "Android" : platform === "desktop" ? "Desktop" : "Web");
  return { platform, deviceId, deviceName, userAgent };
}

function fetchJsonUrl(targetUrl, timeoutMs = 8000, options = {}) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(String(targetUrl || ""));
    } catch (error) {
      reject(error);
      return;
    }
    const transport = parsed.protocol === "https:" ? https : http;
    const body = options.body == null ? null : options.body;
    const headers = {
      "Accept": "application/json",
      "User-Agent": "ScpGram/0.4.13",
      ...(options.headers || {})
    };
    if (body != null && !headers["Content-Length"] && !headers["content-length"]) {
      headers["Content-Length"] = Buffer.byteLength(body);
    }
    const request = transport.request(parsed, {
      method: String(options.method || "GET").toUpperCase(),
      headers,
      timeout: timeoutMs
    }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => {
        const body = Buffer.concat(chunks).toString("utf8");
        if (response.statusCode < 200 || response.statusCode >= 300) {
          const error = new Error(`HTTP_${response.statusCode}`);
          error.statusCode = response.statusCode;
          error.body = body;
          reject(error);
          return;
        }
        try {
          resolve(JSON.parse(body || "{}"));
        } catch (error) {
          reject(error);
        }
      });
    });
    request.on("timeout", () => request.destroy(new Error("REQUEST_TIMEOUT")));
    request.on("error", reject);
    if (body != null) request.write(body);
    request.end();
  });
}

function repairMusicText(value = "") {
  const text = String(value || "").trim();
  if (!text) return "";
  if (!/[ÐÑ][\u0080-\u00bf]/.test(text)) return text;
  try {
    return Buffer.from(text, "latin1").toString("utf8").trim() || text;
  } catch {
    return text;
  }
}

function buildTidalInstanceUrl(base, pathname) {
  const pathPart = String(pathname || "/").startsWith("/") ? String(pathname || "/") : `/${pathname}`;
  return new URL(pathPart, `${String(base || "").replace(/\/+$/, "")}/`).href;
}

async function fetchTidalJson(pathname, options = {}) {
  const instances = Array.isArray(options.instances) && options.instances.length ? options.instances : TIDAL_API_INSTANCES;
  let lastError = null;
  for (const base of instances) {
    try {
      return await fetchJsonUrl(buildTidalInstanceUrl(base, pathname), Number(options.timeoutMs || 9000));
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("TIDAL_API_UNAVAILABLE");
}

function tidalImageUrl(value = "", size = 640) {
  const id = String(value || "").trim();
  if (!id) return "";
  if (/^https?:\/\//i.test(id)) return id.slice(0, 1000);
  const numericSize = Math.max(80, Math.min(1280, Number(size || 640)));
  return `https://resources.tidal.com/images/${id.replace(/-/g, "/")}/${numericSize}x${numericSize}.jpg`;
}

function unwrapTidalItem(row = {}) {
  if (!row || typeof row !== "object") return row;
  if (row.item && typeof row.item === "object") return row.item;
  if (row.data && typeof row.data === "object" && !Array.isArray(row.data)) return row.data;
  return row;
}

function collectTidalItems(value, predicate, limit = 80, seen = new Set()) {
  if (!value || limit <= 0) return [];
  if (typeof value !== "object") return [];
  if (seen.has(value)) return [];
  seen.add(value);
  const items = [];
  const push = (item) => {
    if (items.length >= limit) return;
    const unwrapped = unwrapTidalItem(item);
    if (unwrapped && typeof unwrapped === "object" && predicate(unwrapped)) items.push(unwrapped);
  };
  if (Array.isArray(value)) {
    for (const item of value) {
      push(item);
      if (items.length >= limit) break;
      if (item && typeof item === "object") items.push(...collectTidalItems(item, predicate, limit - items.length, seen));
      if (items.length >= limit) break;
    }
    return items.slice(0, limit);
  }
  push(value);
  for (const item of Object.values(value)) {
    if (items.length >= limit) break;
    items.push(...collectTidalItems(item, predicate, limit - items.length, seen));
  }
  return items.slice(0, limit);
}

function isTidalTrackLike(row = {}) {
  return Boolean(row && typeof row === "object" && row.id && (row.title || row.name) && (row.duration || row.durationMs || row.album || row.artist || row.artists));
}

function isTidalArtistLike(row = {}) {
  return Boolean(row && typeof row === "object" && row.id && (row.name || row.artistName) && !row.duration && !row.album);
}

function normalizeMusicTrackFromTidal(row = {}) {
  const trackId = String(row.id || row.trackId || "").trim();
  if (!trackId) return null;
  const artistObject = row.artist && typeof row.artist === "object" ? row.artist : {};
  const artists = Array.isArray(row.artists) ? row.artists.map((artist) => repairMusicText(artist?.name)).filter(Boolean) : [];
  const artistName = repairMusicText(artists.join(", ") || artistObject.name || row.artistName || row.artist || "Unknown artist");
  const album = row.album && typeof row.album === "object" ? row.album : {};
  const cover = row.cover || row.albumCover || album.cover || album.image || "";
  const sourceUrl = row.url || row.shareUrl || row.trackUrl || `https://tidal.com/browse/track/${encodeURIComponent(trackId)}`;
  const durationSeconds = Number(row.duration || 0);
  const isrc = String(row.isrc || row.externalIds?.isrc || "").trim();
  return {
    id: `tidal:${trackId}`,
    source: "tidal",
    sources: ["tidal"],
    title: repairMusicText(row.title || row.name || "Untitled").slice(0, 120),
    artist: artistName.slice(0, 160),
    artistId: String(artistObject.id || row.artistId || row.artist?.id || "").slice(0, 80),
    album: repairMusicText(album.title || album.name || row.albumTitle || "").slice(0, 160),
    albumId: String(album.id || row.albumId || "").slice(0, 80),
    durationMs: Number(row.durationMs || 0) || Math.max(0, durationSeconds) * 1000,
    audioUrl: `/api/music/tidal/stream/${encodeURIComponent(trackId)}`,
    artworkUrl: tidalImageUrl(cover, 640),
    sourceUrl: String(sourceUrl || "").trim().slice(0, 1000),
    rank: Number(row.popularity || row.rank || row.streamReady || 0) * 10000,
    isrc,
    isrcs: isrc ? [isrc] : []
  };
}

function normalizeMusicArtistFromTidal(row = {}) {
  const artistId = String(row.id || row.artistId || row.uuid || row.name || "").trim();
  const picture = row.picture || row.image || row.avatarUrl || "";
  return normalizeMusicArtistRecord({
    source: "tidal",
    id: artistId,
    name: repairMusicText(row.name || row.artistName || row.title || ""),
    avatarUrl: tidalImageUrl(picture, 750),
    sourceUrl: row.url || row.shareUrl || (artistId ? `https://tidal.com/browse/artist/${encodeURIComponent(artistId)}` : ""),
    rank: Number(row.popularity || row.rank || 0) * 10000,
    listeners: Number(row.listeners || row.fans || 0)
  }, "tidal");
}

async function searchTidalMusic(query, limit = 24) {
  const payload = await fetchTidalJson(`/search/?s=${encodeURIComponent(query)}`);
  return dedupeMusicProviderTracks(collectTidalItems(payload, isTidalTrackLike, Math.max(limit * 2, 60))
    .map(normalizeMusicTrackFromTidal)
    .filter(Boolean))
    .slice(0, limit);
}

async function searchTidalArtists(query, limit = 16) {
  const payload = await fetchTidalJson(`/search/?a=${encodeURIComponent(query)}`);
  return dedupeMusicProviderArtists(collectTidalItems(payload, isTidalArtistLike, Math.max(limit * 2, 50))
    .map(normalizeMusicArtistFromTidal)
    .filter(Boolean))
    .slice(0, limit);
}

function findFirstUrlInTidalPayload(value, seen = new Set()) {
  if (!value) return "";
  if (typeof value === "string") {
    if (/^https?:\/\//i.test(value)) return value;
    if (/^[A-Za-z0-9+/=]{80,}$/.test(value)) {
      try {
        const decoded = Buffer.from(value, "base64").toString("utf8");
        const parsed = JSON.parse(decoded);
        return findFirstUrlInTidalPayload(parsed, seen);
      } catch {
        const decoded = Buffer.from(value, "base64").toString("utf8");
        const match = decoded.match(/https?:\/\/[^\s"'<>\\]+/i);
        return match ? match[0] : "";
      }
    }
    const match = value.match(/https?:\/\/[^\s"'<>\\]+/i);
    return match ? match[0] : "";
  }
  if (typeof value !== "object" || seen.has(value)) return "";
  seen.add(value);
  const preferredKeys = [
    "OriginalTrackUrl",
    "originalTrackUrl",
    "trackUrl",
    "url",
    "urls",
    "manifest",
    "manifestUrl",
    "audioUrl"
  ];
  for (const key of preferredKeys) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      const found = findFirstUrlInTidalPayload(value[key], seen);
      if (found) return found;
    }
  }
  for (const item of Object.values(value)) {
    const found = findFirstUrlInTidalPayload(item, seen);
    if (found) return found;
  }
  return "";
}

async function resolveTidalStreamUrl(trackId, quality = TIDAL_AUDIO_QUALITY) {
  const id = String(trackId || "").replace(/^tidal:/, "").trim();
  if (!/^[A-Za-z0-9_-]{2,80}$/.test(id)) throw new Error("TIDAL_TRACK_ID_INVALID");
  let lastError = null;
  const qualities = Array.from(new Set([
    String(quality || "").trim().toUpperCase(),
    "LOSSLESS",
    "HIGH",
    "LOW"
  ].filter(Boolean)));
  for (const currentQuality of qualities) {
    for (const base of TIDAL_STREAMING_INSTANCES) {
      try {
        const payload = await fetchJsonUrl(buildTidalInstanceUrl(base, `/track/?id=${encodeURIComponent(id)}&quality=${encodeURIComponent(currentQuality)}`), 12000);
        const streamUrl = findFirstUrlInTidalPayload(payload);
        if (streamUrl) return streamUrl;
        lastError = new Error(`NO_STREAM_URL:${base}:${currentQuality}`);
      } catch (error) {
        if (!lastError || !String(error?.message || "").includes("ENOTFOUND")) lastError = error;
      }
    }
  }
  throw lastError || new Error("TIDAL_STREAM_UNAVAILABLE");
}

function normalizeMusicTrackFromDeezer(row = {}) {
  const previewUrl = String(row.preview || row.previewUrl || row.audioUrl || "").trim();
  const trackId = String(row.id || row.trackId || previewUrl || "").trim();
  if (!trackId || !previewUrl) return null;
  const album = row.album && typeof row.album === "object" ? row.album : {};
  const artist = row.artist && typeof row.artist === "object" ? row.artist : {};
  const artwork = String(
    row.artworkUrl ||
    album.cover_xl ||
    album.cover_big ||
    album.cover_medium ||
    album.cover ||
    ""
  ).trim();
  return {
    id: `deezer:${trackId}`,
    source: "deezer",
    sources: ["deezer"],
    title: String(row.title || row.title_short || row.trackName || "Untitled").trim().slice(0, 120),
    artist: String(artist.name || row.artistName || row.artist || "Unknown artist").trim().slice(0, 120),
    artistId: artist.id ? String(artist.id).slice(0, 80) : "",
    album: String(album.title || row.collectionName || "").trim().slice(0, 160),
    albumId: album.id ? String(album.id).slice(0, 80) : "",
    durationMs: Number(row.durationMs || 0) || Math.max(0, Number(row.duration || 0)) * 1000,
    audioUrl: previewUrl.slice(0, 1000),
    artworkUrl: artwork.slice(0, 1000),
    sourceUrl: String(row.link || row.trackViewUrl || "").trim().slice(0, 1000),
    rank: Number(row.rank || 0),
    isrc: String(row.isrc || "").trim().slice(0, 40),
    isrcs: String(row.isrc || "").trim() ? [String(row.isrc).trim()] : []
  };
}

function normalizeMusicComparableText(value = "") {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .replace(/\b(remaster(?:ed)?|explicit|clean|radio edit|version|feat|ft)\b/gi, " ")
    .replace(/[^a-zа-яё0-9]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getMusicTrackDedupKey(track = {}) {
  const isrc = Array.isArray(track.isrcs) ? track.isrcs[0] : track.isrc;
  const normalizedIsrc = String(isrc || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (normalizedIsrc.length >= 8) return `isrc:${normalizedIsrc}`;
  const artist = normalizeMusicComparableText(track.artist || "");
  const title = normalizeMusicComparableText(track.title || "");
  const genericArtists = new Set(["unknown artist", "unknown", "local", "artist", "автор"]);
  const genericTitles = new Set(["untitled", "music", "audio", "track", "unknown", "название песни"]);
  if (artist.length >= 2 && title.length >= 2 && !genericArtists.has(artist) && !genericTitles.has(title)) {
    return `meta:${artist}:${title}`;
  }
  const strictId = String(track.id || "").trim();
  if (strictId) return `id:${track.source || "src"}:${strictId}`;
  const strictUrl = String(track.audioUrl || "").trim();
  if (strictUrl) return `url:${strictUrl}`;
  return `tmp:${track.source || "src"}:${Math.random().toString(36).slice(2)}`;
}

function scoreMusicProviderTrack(track = {}) {
  const providerWeight = {
    tidal: 100,
    deezer: 90,
    itunes: 80,
    audius: 70,
    jamendo: 66,
    spotify: 60,
    lastfm: 18,
    musicbrainz: 15
  };
  return (track.audioUrl ? 1000 : 0)
    + Number(providerWeight[track.source] || 0)
    + Math.min(80, Math.max(0, Number(track.rank || track.popularity || track.playCount || 0) / 10000))
    + Math.min(40, Math.max(0, Number(track.durationMs || 0) / 60000));
}

function dedupeMusicProviderTracks(tracks = []) {
  const byKey = new Map();
  tracks.filter(Boolean).forEach((track) => {
    const key = getMusicTrackDedupKey(track);
    if (!key) return;
    const existing = byKey.get(key);
    const sources = Array.from(new Set([...(existing?.sources || []), existing?.source, ...(track.sources || []), track.source].filter(Boolean)));
    if (!existing || scoreMusicProviderTrack(track) > scoreMusicProviderTrack(existing)) {
      byKey.set(key, { ...track, sources });
    } else {
      byKey.set(key, { ...existing, sources });
    }
  });
  return Array.from(byKey.values());
}

function normalizeMusicArtistRecord(row = {}, fallbackSource = "music") {
  const source = String(row.source || fallbackSource || "music").trim() || "music";
  const image = Array.isArray(row.images)
    ? [...row.images].sort((a, b) => Number(b.width || 0) - Number(a.width || 0))[0]?.url
    : "";
  const lastFmImages = Array.isArray(row.image) ? row.image : [];
  const lastFmImage = [...lastFmImages].reverse().find((item) => String(item?.["#text"] || "").trim());
  const directImage = typeof row.image === "string" ? row.image : "";
  const name = String(row.name || row.artistName || row.handle || row.title || "").trim().slice(0, 140);
  if (!name) return null;
  const rawId = String(row.id || row.artistId || row.mbid || row.uri || name).trim();
  const followers = Number(row.nb_fan || row.listeners || row.followers?.total || row.follower_count || row.fans || 0);
  return {
    id: rawId.includes(":") ? rawId.slice(0, 140) : `${source}:${rawId}`.slice(0, 160),
    source,
    sources: Array.isArray(row.sources) ? row.sources.map(String).filter(Boolean) : [source],
    name,
    avatarUrl: String(
      row.avatarUrl ||
      row.picture_xl ||
      row.picture_big ||
      row.picture_medium ||
      row.profile_picture?.["1000x1000"] ||
      row.profile_picture?.["480x480"] ||
      row.profile_picture?.["150x150"] ||
      directImage ||
      image ||
      lastFmImage?.["#text"] ||
      ""
    ).trim().slice(0, 1000),
    sourceUrl: String(row.sourceUrl || row.link || row.url || row.external_urls?.spotify || row.artistLinkUrl || row.permalink || "").trim().slice(0, 1000),
    listeners: Math.max(0, followers),
    rank: Number(row.rank || row.popularity || row.score || followers || 0),
    genre: String(row.primaryGenreName || row.type || row.disambiguation || "").trim().slice(0, 120)
  };
}

function getMusicArtistDedupKey(artist = {}) {
  const name = normalizeMusicComparableText(artist.name || "");
  if (name) return `artist:${name}`;
  return `id:${artist.source || "src"}:${String(artist.id || "").trim()}`;
}

function scoreMusicArtistRecord(artist = {}) {
  const providerWeight = {
    tidal: 100,
    spotify: 90,
    deezer: 86,
    itunes: 76,
    audius: 72,
    lastfm: 68,
    jamendo: 54,
    musicbrainz: 48
  };
  return Number(providerWeight[artist.source] || 0)
    + Math.min(80, Math.max(0, Number(artist.rank || 0) / 10000))
    + Math.min(40, Math.max(0, Number(artist.listeners || 0) / 100000));
}

function dedupeMusicProviderArtists(artists = []) {
  const byKey = new Map();
  artists.map((artist) => normalizeMusicArtistRecord(artist, artist?.source)).filter(Boolean).forEach((artist) => {
    const key = getMusicArtistDedupKey(artist);
    const existing = byKey.get(key);
    const sources = Array.from(new Set([...(existing?.sources || []), existing?.source, ...(artist.sources || []), artist.source].filter(Boolean)));
    if (!existing || scoreMusicArtistRecord(artist) > scoreMusicArtistRecord(existing)) {
      byKey.set(key, { ...artist, sources });
    } else {
      byKey.set(key, { ...existing, sources });
    }
  });
  return Array.from(byKey.values());
}

function normalizeMusicTrackFromItunes(row = {}) {
  const previewUrl = String(row.previewUrl || row.audioUrl || "").trim();
  const trackId = String(row.trackId || row.trackViewUrl || previewUrl || "").trim();
  if (!trackId || !previewUrl) return null;
  const artwork = String(row.artworkUrl100 || row.artworkUrl60 || row.artworkUrl || "").replace(/100x100bb/i, "600x600bb");
  return {
    id: `itunes:${trackId}`,
    source: "itunes",
    sources: ["itunes"],
    title: String(row.trackName || row.title || "Untitled").trim().slice(0, 120),
    artist: String(row.artistName || row.artist || "Unknown artist").trim().slice(0, 120),
    artistId: row.artistId ? String(row.artistId).slice(0, 80) : "",
    album: String(row.collectionName || row.album || "").trim().slice(0, 160),
    albumId: row.collectionId ? String(row.collectionId).slice(0, 80) : "",
    durationMs: Number(row.trackTimeMillis || row.durationMs || 0),
    audioUrl: previewUrl.slice(0, 1000),
    artworkUrl: artwork.slice(0, 1000),
    sourceUrl: String(row.trackViewUrl || row.collectionViewUrl || "").trim().slice(0, 1000),
    rank: Number(row.trackCount || 0),
    isrc: String(row.isrc || "").trim().slice(0, 40),
    isrcs: String(row.isrc || "").trim() ? [String(row.isrc).trim()] : []
  };
}

function normalizeMusicTrackFromSpotify(row = {}) {
  const previewUrl = String(row.preview_url || row.previewUrl || row.audioUrl || "").trim();
  const trackId = String(row.id || row.uri || previewUrl || "").trim();
  if (!trackId || !previewUrl) return null;
  const artists = Array.isArray(row.artists) ? row.artists : [];
  const album = row.album && typeof row.album === "object" ? row.album : {};
  const image = Array.isArray(album.images)
    ? [...album.images].sort((a, b) => Number(b.width || 0) - Number(a.width || 0))[0]
    : null;
  return {
    id: `spotify:${trackId}`,
    source: "spotify",
    sources: ["spotify"],
    title: String(row.name || row.title || "Untitled").trim().slice(0, 120),
    artist: String(artists.map((artist) => artist?.name).filter(Boolean).join(", ") || row.artist || "Unknown artist").trim().slice(0, 120),
    artistId: String(artists[0]?.id || "").slice(0, 80),
    album: String(album.name || row.album || "").trim().slice(0, 160),
    albumId: String(album.id || "").slice(0, 80),
    durationMs: Number(row.duration_ms || row.durationMs || 0),
    audioUrl: previewUrl.slice(0, 1000),
    artworkUrl: String(image?.url || "").trim().slice(0, 1000),
    sourceUrl: String(row.external_urls?.spotify || row.sourceUrl || "").trim().slice(0, 1000),
    rank: Number(row.popularity || 0) * 10000,
    isrc: String(row.external_ids?.isrc || row.isrc || "").trim().slice(0, 40),
    isrcs: String(row.external_ids?.isrc || row.isrc || "").trim() ? [String(row.external_ids?.isrc || row.isrc).trim()] : []
  };
}

function normalizeMusicTrackFromAudius(row = {}) {
  const trackId = String(row.id || "").trim();
  if (!trackId || row.is_streamable === false) return null;
  const artwork = row.artwork && typeof row.artwork === "object" ? row.artwork : {};
  const user = row.user && typeof row.user === "object" ? row.user : {};
  return {
    id: `audius:${trackId}`,
    source: "audius",
    sources: ["audius"],
    title: String(row.title || "Untitled").trim().slice(0, 120),
    artist: String(user.name || user.handle || row.artist || "Unknown artist").trim().slice(0, 120),
    artistId: String(user.id || "").slice(0, 80),
    album: String(row.album_backlink?.playlist_name || row.album || "").trim().slice(0, 160),
    albumId: String(row.album_backlink?.playlist_id || "").slice(0, 80),
    durationMs: Math.max(0, Number(row.duration || 0)) * 1000,
    audioUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(trackId)}/stream`,
    artworkUrl: String(artwork["1000x1000"] || artwork["480x480"] || artwork["150x150"] || "").trim().slice(0, 1000),
    sourceUrl: String(row.permalink || "").trim().slice(0, 1000),
    rank: Number(row.play_count || 0),
    isrc: "",
    isrcs: []
  };
}

function normalizeMusicTrackFromJamendo(row = {}) {
  const audioUrl = String(row.audio || row.audiodownload || row.prourl || row.audioUrl || "").trim();
  const trackId = String(row.id || audioUrl || "").trim();
  if (!trackId || !audioUrl) return null;
  return {
    id: `jamendo:${trackId}`,
    source: "jamendo",
    sources: ["jamendo"],
    title: String(row.name || row.title || "Untitled").trim().slice(0, 120),
    artist: String(row.artist_name || row.artist || "Unknown artist").trim().slice(0, 120),
    artistId: String(row.artist_id || "").slice(0, 80),
    album: String(row.album_name || row.album || "").trim().slice(0, 160),
    albumId: String(row.album_id || "").slice(0, 80),
    durationMs: Math.max(0, Number(row.duration || 0)) * 1000,
    audioUrl: audioUrl.slice(0, 1000),
    artworkUrl: String(row.image || row.album_image || "").trim().slice(0, 1000),
    sourceUrl: String(row.shareurl || row.shorturl || "").trim().slice(0, 1000),
    rank: Number(row.popularity_total || row.stats?.rate_downloads_total || row.stats?.rate_listened_total || 0),
    isrc: String(row.musicinfo?.isrc || row.isrc || "").trim().slice(0, 40),
    isrcs: String(row.musicinfo?.isrc || row.isrc || "").trim() ? [String(row.musicinfo?.isrc || row.isrc).trim()] : []
  };
}

function normalizeMusicTrackFromLastFm(row = {}) {
  const images = Array.isArray(row.image) ? row.image : [];
  const image = [...images].reverse().find((item) => String(item?.["#text"] || "").trim());
  return {
    id: `lastfm:${normalizeMusicComparableText(`${row.artist || ""}:${row.name || row.title || ""}`)}`,
    source: "lastfm",
    sources: ["lastfm"],
    title: String(row.name || row.title || "Untitled").trim().slice(0, 120),
    artist: String(row.artist || row.artistName || "Unknown artist").trim().slice(0, 120),
    artistId: "",
    album: "",
    albumId: "",
    durationMs: 0,
    audioUrl: "",
    artworkUrl: String(image?.["#text"] || "").trim().slice(0, 1000),
    sourceUrl: String(row.url || "").trim().slice(0, 1000),
    rank: Number(row.listeners || row.playcount || 0),
    isrc: "",
    isrcs: []
  };
}

function normalizeMusicTrackFromMusicBrainz(row = {}) {
  const artistCredit = Array.isArray(row["artist-credit"]) ? row["artist-credit"] : [];
  const artist = artistCredit.map((credit) => credit?.artist?.name || credit?.name).filter(Boolean).join(", ");
  const release = Array.isArray(row.releases) ? row.releases[0] : null;
  const isrcs = Array.isArray(row.isrcs) ? row.isrcs.map(String).filter(Boolean) : [];
  return {
    id: `musicbrainz:${row.id || normalizeMusicComparableText(`${artist}:${row.title || ""}`)}`,
    source: "musicbrainz",
    sources: ["musicbrainz"],
    title: String(row.title || "Untitled").trim().slice(0, 120),
    artist: String(artist || "Unknown artist").trim().slice(0, 120),
    artistId: String(artistCredit[0]?.artist?.id || "").slice(0, 80),
    album: String(release?.title || "").trim().slice(0, 160),
    albumId: String(release?.id || "").slice(0, 80),
    durationMs: Number(row.length || 0),
    audioUrl: "",
    artworkUrl: "",
    sourceUrl: row.id ? `https://musicbrainz.org/recording/${encodeURIComponent(row.id)}` : "",
    rank: Number(row.score || 0) * 1000,
    isrc: isrcs[0] || "",
    isrcs
  };
}

async function searchDeezerMusic(query, limit) {
  const url = new URL("https://api.deezer.com/search/track");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", String(limit));
  const payload = await fetchJsonUrl(url.href, 9000);
  return (payload.data || payload.results || []).map(normalizeMusicTrackFromDeezer).filter(Boolean);
}

async function searchItunesMusic(query, limit, country = "US") {
  const url = new URL("https://itunes.apple.com/search");
  url.searchParams.set("term", query);
  url.searchParams.set("media", "music");
  url.searchParams.set("entity", "song");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("country", country);
  const payload = await fetchJsonUrl(url.href, 9000);
  return (payload.results || []).map(normalizeMusicTrackFromItunes).filter(Boolean);
}

async function getSpotifyAccessToken() {
  const staticToken = String(process.env.SCPGRAM_SPOTIFY_ACCESS_TOKEN || process.env.SPOTIFY_ACCESS_TOKEN || "").trim();
  if (staticToken) return staticToken;
  const clientId = String(process.env.SCPGRAM_SPOTIFY_CLIENT_ID || process.env.SPOTIFY_CLIENT_ID || "").trim();
  const clientSecret = String(process.env.SCPGRAM_SPOTIFY_CLIENT_SECRET || process.env.SPOTIFY_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) return "";
  const now = Date.now();
  if (spotifyAccessTokenCache.token && spotifyAccessTokenCache.expiresAt > now + 60000) return spotifyAccessTokenCache.token;
  const payload = await fetchJsonUrl("https://accounts.spotify.com/api/token", 9000, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials"
  });
  const token = String(payload.access_token || "").trim();
  const expiresIn = Math.max(60, Number(payload.expires_in || 3600));
  if (!token) return "";
  spotifyAccessTokenCache = { token, expiresAt: now + expiresIn * 1000 };
  return token;
}

async function searchSpotifyMusic(query, limit, market = "US") {
  const token = await getSpotifyAccessToken();
  if (!token) return [];
  const url = new URL("https://api.spotify.com/v1/search");
  url.searchParams.set("q", query);
  url.searchParams.set("type", "track");
  url.searchParams.set("limit", String(Math.min(50, Math.max(1, limit))));
  url.searchParams.set("market", market);
  const payload = await fetchJsonUrl(url.href, 9000, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  return (payload.tracks?.items || []).map(normalizeMusicTrackFromSpotify).filter(Boolean);
}

async function searchAudiusMusic(query, limit) {
  const token = String(process.env.SCPGRAM_AUDIUS_API_TOKEN || process.env.AUDIUS_API_TOKEN || "").trim();
  const url = new URL("https://api.audius.co/v1/tracks/search");
  url.searchParams.set("query", query);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("sort_method", "relevant");
  const payload = await fetchJsonUrl(url.href, 9000, token ? {
    headers: { "Authorization": `Bearer ${token}` }
  } : {});
  return (payload.data || []).map(normalizeMusicTrackFromAudius).filter(Boolean);
}

async function searchJamendoMusic(query, limit) {
  const clientId = String(process.env.SCPGRAM_JAMENDO_CLIENT_ID || process.env.JAMENDO_CLIENT_ID || "").trim();
  if (!clientId) return [];
  const url = new URL("https://api.jamendo.com/v3.0/tracks/");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(Math.min(50, Math.max(1, limit))));
  url.searchParams.set("search", query);
  url.searchParams.set("include", "musicinfo");
  url.searchParams.set("audioformat", "mp31");
  url.searchParams.set("order", "relevance");
  const payload = await fetchJsonUrl(url.href, 9000);
  return (payload.results || []).map(normalizeMusicTrackFromJamendo).filter(Boolean);
}

async function searchLastFmMusic(query, limit) {
  const apiKey = String(process.env.SCPGRAM_LASTFM_API_KEY || process.env.LASTFM_API_KEY || "").trim();
  if (!apiKey) return [];
  const url = new URL("https://ws.audioscrobbler.com/2.0/");
  url.searchParams.set("method", "track.search");
  url.searchParams.set("track", query);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(Math.min(30, Math.max(1, limit))));
  const payload = await fetchJsonUrl(url.href, 9000);
  const matches = payload.results?.trackmatches?.track;
  return (Array.isArray(matches) ? matches : matches ? [matches] : []).map(normalizeMusicTrackFromLastFm).filter(Boolean);
}

async function searchMusicBrainzRecordings(query, limit) {
  const url = new URL("https://musicbrainz.org/ws/2/recording/");
  url.searchParams.set("query", query);
  url.searchParams.set("fmt", "json");
  url.searchParams.set("limit", String(Math.min(25, Math.max(1, limit))));
  const payload = await fetchJsonUrl(url.href, 9000, {
    headers: {
      "User-Agent": String(process.env.SCPGRAM_MUSICBRAINZ_USER_AGENT || "ScpGram/0.4.13 (https://scpgram.local)")
    }
  });
  return (payload.recordings || []).map(normalizeMusicTrackFromMusicBrainz).filter(Boolean);
}

async function searchMusicTracksAcrossProviders(query, limit = 24, country = "US") {
  const providers = [
    { id: "tidal", run: () => searchTidalMusic(query, limit, country) }
  ];
  const settled = await Promise.allSettled(providers.map((provider) => provider.run()));
  const providerStatus = providers.map((provider, index) => ({
    id: provider.id,
    ok: settled[index].status === "fulfilled",
    count: settled[index].status === "fulfilled" ? settled[index].value.length : 0
  }));
  const rawTracks = settled.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  const tracks = dedupeMusicProviderTracks(rawTracks)
    .filter((track) => track.audioUrl)
    .sort((a, b) => scoreMusicProviderTrack(b) - scoreMusicProviderTrack(a))
    .slice(0, limit);
  return { tracks, providers: providerStatus, settled };
}

async function searchDeezerArtists(query, limit) {
  const url = new URL("https://api.deezer.com/search/artist");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", String(Math.min(40, Math.max(1, limit))));
  const payload = await fetchJsonUrl(url.href, 9000);
  return (payload.data || []).map((row) => normalizeMusicArtistRecord({ ...row, source: "deezer" }, "deezer")).filter(Boolean);
}

async function searchItunesArtists(query, limit, country = "US") {
  const url = new URL("https://itunes.apple.com/search");
  url.searchParams.set("term", query);
  url.searchParams.set("media", "music");
  url.searchParams.set("entity", "musicArtist");
  url.searchParams.set("limit", String(Math.min(40, Math.max(1, limit))));
  url.searchParams.set("country", country);
  const payload = await fetchJsonUrl(url.href, 9000);
  return (payload.results || []).map((row) => normalizeMusicArtistRecord({
    ...row,
    source: "itunes",
    id: row.artistId,
    name: row.artistName,
    sourceUrl: row.artistLinkUrl
  }, "itunes")).filter(Boolean);
}

async function searchSpotifyArtists(query, limit, market = "US") {
  const token = await getSpotifyAccessToken();
  if (!token) return [];
  const url = new URL("https://api.spotify.com/v1/search");
  url.searchParams.set("q", query);
  url.searchParams.set("type", "artist");
  url.searchParams.set("limit", String(Math.min(40, Math.max(1, limit))));
  url.searchParams.set("market", market);
  const payload = await fetchJsonUrl(url.href, 9000, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  return (payload.artists?.items || []).map((row) => normalizeMusicArtistRecord({ ...row, source: "spotify" }, "spotify")).filter(Boolean);
}

async function searchAudiusArtists(query, limit) {
  const token = String(process.env.SCPGRAM_AUDIUS_API_TOKEN || process.env.AUDIUS_API_TOKEN || "").trim();
  const url = new URL("https://api.audius.co/v1/users/search");
  url.searchParams.set("query", query);
  url.searchParams.set("limit", String(Math.min(40, Math.max(1, limit))));
  const payload = await fetchJsonUrl(url.href, 9000, token ? {
    headers: { "Authorization": `Bearer ${token}` }
  } : {});
  return (payload.data || []).map((row) => normalizeMusicArtistRecord({ ...row, source: "audius" }, "audius")).filter(Boolean);
}

async function searchJamendoArtists(query, limit) {
  const clientId = String(process.env.SCPGRAM_JAMENDO_CLIENT_ID || process.env.JAMENDO_CLIENT_ID || "").trim();
  if (!clientId) return [];
  const url = new URL("https://api.jamendo.com/v3.0/artists/");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(Math.min(40, Math.max(1, limit))));
  url.searchParams.set("namesearch", query);
  const payload = await fetchJsonUrl(url.href, 9000);
  return (payload.results || []).map((row) => normalizeMusicArtistRecord({ ...row, source: "jamendo" }, "jamendo")).filter(Boolean);
}

async function searchLastFmArtists(query, limit) {
  const apiKey = String(process.env.SCPGRAM_LASTFM_API_KEY || process.env.LASTFM_API_KEY || "").trim();
  if (!apiKey) return [];
  const url = new URL("https://ws.audioscrobbler.com/2.0/");
  url.searchParams.set("method", "artist.search");
  url.searchParams.set("artist", query);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(Math.min(40, Math.max(1, limit))));
  const payload = await fetchJsonUrl(url.href, 9000);
  const matches = payload.results?.artistmatches?.artist;
  return (Array.isArray(matches) ? matches : matches ? [matches] : [])
    .map((row) => normalizeMusicArtistRecord({ ...row, source: "lastfm" }, "lastfm"))
    .filter(Boolean);
}

async function searchMusicBrainzArtists(query, limit) {
  const url = new URL("https://musicbrainz.org/ws/2/artist/");
  url.searchParams.set("query", query);
  url.searchParams.set("fmt", "json");
  url.searchParams.set("limit", String(Math.min(30, Math.max(1, limit))));
  const payload = await fetchJsonUrl(url.href, 9000, {
    headers: {
      "User-Agent": String(process.env.SCPGRAM_MUSICBRAINZ_USER_AGENT || "ScpGram/0.4.13 (https://scpgram.local)")
    }
  });
  return (payload.artists || []).map((row) => normalizeMusicArtistRecord({ ...row, source: "musicbrainz" }, "musicbrainz")).filter(Boolean);
}

async function searchMusicArtistsAcrossProviders(query, limit = 16, country = "US") {
  const providers = [
    { id: "tidal", run: () => searchTidalArtists(query, limit, country) }
  ];
  const settled = await Promise.allSettled(providers.map((provider) => provider.run()));
  const providerStatus = providers.map((provider, index) => ({
    id: provider.id,
    ok: settled[index].status === "fulfilled",
    count: settled[index].status === "fulfilled" ? settled[index].value.length : 0
  }));
  const rawArtists = settled.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  const artists = dedupeMusicProviderArtists(rawArtists)
    .sort((a, b) => scoreMusicArtistRecord(b) - scoreMusicArtistRecord(a))
    .slice(0, limit);
  return { artists, providers: providerStatus, settled };
}

function splitMusicArtistNames(value = "") {
  return Array.from(new Set(String(value || "")
    .replace(/\b(feat\.?|ft\.?|featuring|with|vs\.?|and|x)\b/gi, ",")
    .replace(/[;&+/|]+/g, ",")
    .split(",")
    .map((item) => item.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim())
    .filter((item) => item.length >= 2 && normalizeMusicComparableText(item) !== "unknown artist")
  )).slice(0, 12);
}

async function buildMusicArtistRadio(seedArtists = [], limit = 32, country = "US") {
  const seeds = Array.from(new Set((seedArtists || [])
    .map((artist) => String(artist || "").trim())
    .filter(Boolean)
  )).slice(0, 8);
  if (!seeds.length) return { tracks: [], artists: [], collaborators: [], providers: [] };
  const seedQueries = seeds.slice(0, 4);
  const seedSettled = await Promise.allSettled(seedQueries.map((artist) => searchMusicTracksAcrossProviders(artist, Math.max(8, Math.ceil(limit / 2)), country)));
  const seedTracks = seedSettled.flatMap((result) => result.status === "fulfilled" ? result.value.tracks : []);
  const normalizedSeedNames = new Set(seeds.map(normalizeMusicComparableText));
  const collaboratorNames = Array.from(new Set(seedTracks
    .flatMap((track) => splitMusicArtistNames(track.artist))
    .filter((artist) => !normalizedSeedNames.has(normalizeMusicComparableText(artist)))
  )).slice(0, 8);
  const collaboratorSettled = await Promise.allSettled(collaboratorNames.slice(0, 6).map((artist) => searchMusicTracksAcrossProviders(artist, Math.max(6, Math.ceil(limit / 3)), country)));
  const collaboratorTracks = collaboratorSettled.flatMap((result) => result.status === "fulfilled" ? result.value.tracks : []);
  const tracks = dedupeMusicProviderTracks([...seedTracks, ...collaboratorTracks])
    .filter((track) => track.audioUrl)
    .sort((a, b) => scoreMusicProviderTrack(b) - scoreMusicProviderTrack(a))
    .slice(0, limit);
  return {
    tracks,
    artists: seeds,
    collaborators: collaboratorNames,
    providers: [...seedSettled, ...collaboratorSettled].flatMap((result) => result.status === "fulfilled" ? result.value.providers : [])
  };
}

function createSessionForUser(userId, req) {
  if (!Array.isArray(store.sessions)) store.sessions = [];
  const meta = getRequestDeviceMeta(req);
  const now = Date.now();
  const session = {
    id: crypto.randomUUID(),
    userId: Number(userId),
    deviceId: meta.deviceId,
    deviceName: meta.deviceName,
    platform: meta.platform,
    userAgent: meta.userAgent,
    createdAt: now,
    lastSeenAt: now,
    revokedAt: null
  };
  store.sessions.push(session);
  saveStore();
  return session;
}

function findSessionById(sessionId) {
  if (!sessionId || !Array.isArray(store.sessions)) return null;
  return store.sessions.find((session) => String(session.id || "") === String(sessionId)) || null;
}

function serializeSession(session, currentSessionId = "") {
  return {
    id: String(session.id || ""),
    deviceId: String(session.deviceId || ""),
    deviceName: String(session.deviceName || "Устройство"),
    platform: String(session.platform || "web"),
    userAgent: String(session.userAgent || ""),
    createdAt: Number(session.createdAt || Date.now()),
    lastSeenAt: Number(session.lastSeenAt || session.createdAt || Date.now()),
    current: String(session.id || "") === String(currentSessionId || "")
  };
}

function touchSession(session) {
  if (!session || session.revokedAt) return;
  const now = Date.now();
  if (now - Number(session.lastSeenAt || 0) < 60000) return;
  session.lastSeenAt = now;
  saveStore();
}

function getUserLastSeenAt(userId) {
  const normalizedUserId = Number(userId || 0);
  if (!normalizedUserId || !Array.isArray(store.sessions)) return 0;
  let latest = 0;
  for (const session of store.sessions) {
    if (Number(session?.userId || 0) !== normalizedUserId || session?.revokedAt) continue;
    latest = Math.max(latest, Number(session.lastSeenAt || session.createdAt || 0));
  }
  const user = getUserById(normalizedUserId);
  return latest || Number(user?.createdAt || 0) || 0;
}

function touchSocketSession(ws) {
  const sessionId = String(ws?.sessionId || "");
  const session = sessionId ? findSessionById(sessionId) : null;
  if (!session || session.revokedAt) return;
  session.lastSeenAt = Date.now();
  saveStore();
}

function signToken(userId, sessionId = "") {
  const payload = { id: Number(userId) };
  if (sessionId) payload.sid = String(sessionId);
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "30d" });
}

function auth(req, res, next) {
  const header = String(req.headers.authorization || "");
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "NO_TOKEN" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const sessionId = String(decoded.sid || "");
    if (sessionId) {
      const session = findSessionById(sessionId);
      if (!session || Number(session.userId || 0) !== Number(decoded.id || 0) || session.revokedAt) {
        return res.status(401).json({ error: "SESSION_REVOKED" });
      }
      req.session = session;
      touchSession(session);
    }
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "BAD_TOKEN" });
  }
}

function getUserById(userId) {
  ensureUserIndexes();
  return indexes.userById.get(Number(userId)) || null;
}

function getUserByLogin(login) {
  ensureUserIndexes();
  return indexes.userByLogin.get(String(login || "")) || null;
}

function getStickerPacksForUser(userId) {
  const normalizedUserId = Number(userId || 0);
  return (store.stickerPacks || [])
    .filter((pack) => Number(pack.ownerId || 0) === normalizedUserId)
    .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
}

function getStickerPackLoadedCount(pack = {}) {
  return Array.isArray(pack.stickers) ? pack.stickers.length : 0;
}

function getStickerPackExpectedCount(pack = {}) {
  return Math.max(Number(pack.stickerCount || pack.count || 0), getStickerPackLoadedCount(pack));
}

function isServerStickerPackComplete(pack = {}) {
  const loaded = getStickerPackLoadedCount(pack);
  const expected = getStickerPackExpectedCount(pack);
  return loaded > 0 && (!expected || loaded >= expected);
}

function getStickerPackById(packId, viewerId = 0) {
  const id = normalizeStickerPackId(packId);
  if (!id) return null;
  const packs = Array.isArray(store.stickerPacks) ? store.stickerPacks : [];
  const candidates = packs.filter((pack) => String(pack.id) === id);
  if (!candidates.length) return null;
  const owned = candidates.find((pack) => Number(pack.ownerId || 0) === Number(viewerId || 0)) || null;
  if (owned && isServerStickerPackComplete(owned)) return owned;
  const fullest = candidates
    .slice()
    .sort((a, b) => getStickerPackLoadedCount(b) - getStickerPackLoadedCount(a))[0] || null;
  if (owned && getStickerPackLoadedCount(owned) >= getStickerPackLoadedCount(fullest)) return owned;
  return fullest || owned || null;
}

function upsertStickerPackForUser(userId, payload = {}) {
  const ownerId = Number(userId || 0);
  if (!ownerId) return null;
  if (!Array.isArray(store.stickerPacks)) store.stickerPacks = [];
  const requestedId = normalizeStickerPackId(payload.id);
  const packId = requestedId || `pack_${nextId("stickerPack")}_${crypto.randomBytes(3).toString("hex")}`;
  const normalized = normalizeServerStickerPack({ ...payload, id: packId }, ownerId);
  if (!normalized) return null;
  const existingIndex = store.stickerPacks.findIndex((pack) => String(pack.id) === packId && Number(pack.ownerId || 0) === ownerId);
  const previous = existingIndex >= 0 ? store.stickerPacks[existingIndex] : null;
  const sameIdFullest = store.stickerPacks
    .filter((pack) => String(pack.id) === packId)
    .sort((a, b) => getStickerPackLoadedCount(b) - getStickerPackLoadedCount(a))[0] || null;
  const incomingExpected = getStickerPackExpectedCount(normalized);
  const incomingLoaded = getStickerPackLoadedCount(normalized);
  const incomingIncomplete = Boolean(incomingExpected && incomingLoaded < incomingExpected);
  const betterSource = [previous, sameIdFullest]
    .filter(Boolean)
    .sort((a, b) => getStickerPackLoadedCount(b) - getStickerPackLoadedCount(a))[0] || null;
  const betterLoaded = getStickerPackLoadedCount(betterSource);
  const betterExpected = getStickerPackExpectedCount(betterSource);
  const shouldKeepBetterStickers = betterSource
    && betterLoaded > incomingLoaded
    && (incomingIncomplete || betterExpected >= incomingExpected);
  if (shouldKeepBetterStickers) {
    normalized.stickers = Array.isArray(betterSource.stickers) ? betterSource.stickers : [];
  }
  normalized.createdAt = Number(previous?.createdAt || normalized.createdAt || Date.now());
  normalized.updatedAt = Date.now();
  normalized.stickerCount = Math.max(normalized.stickers.length, Number(payload.stickerCount || payload.count || 0));
  if (existingIndex >= 0) store.stickerPacks[existingIndex] = normalized;
  else store.stickerPacks.push(normalized);
  storeDb?.upsertStickerPack(normalized);
  return normalized;
}

function deleteStickerPackForUser(userId, packId) {
  const ownerId = Number(userId || 0);
  const id = normalizeStickerPackId(packId);
  if (!ownerId || !id || !Array.isArray(store.stickerPacks)) return false;
  const before = store.stickerPacks.length;
  store.stickerPacks = store.stickerPacks.filter((pack) => !(String(pack.id) === id && Number(pack.ownerId || 0) === ownerId));
  storeDb?.deleteStickerPack?.(id, ownerId);
  return store.stickerPacks.length !== before;
}

function getChatById(chatId) {
  ensureChatIndexes();
  return indexes.chatById.get(Number(chatId)) || null;
}

function getPrivateChatByUsers(userId, otherUserId) {
  ensureChatIndexes();
  return indexes.privateChatByPair.get(pairKey(userId, otherUserId)) || null;
}

function normalizeUserPair(userIdA, userIdB) {
  const a = Number(userIdA || 0);
  const b = Number(userIdB || 0);
  if (!a || !b || a === b) return null;
  return [Math.min(a, b), Math.max(a, b)];
}

function getFriendship(userIdA, userIdB) {
  const pair = normalizeUserPair(userIdA, userIdB);
  if (!pair) return null;
  ensureFriendshipIndexes();
  return indexes.friendshipByPair.get(pairKey(pair[0], pair[1])) || null;
}

function areUsersFriends(userIdA, userIdB) {
  return Boolean(getFriendship(userIdA, userIdB));
}

function ensureFriendship(userIdA, userIdB, source = "accepted") {
  const pair = normalizeUserPair(userIdA, userIdB);
  if (!pair || !getUserById(pair[0]) || !getUserById(pair[1])) return null;
  const existing = getFriendship(pair[0], pair[1]);
  if (existing) return existing;
  const friendship = {
    userIds: pair,
    source: String(source || "accepted").slice(0, 32),
    createdAt: Date.now()
  };
  store.friendships.push(friendship);
  return friendship;
}

function ensureFriendshipsForPrivateChats() {
  let changed = false;
  for (const chat of store.chats || []) {
    if (chat?.type !== "private") continue;
    const members = Array.isArray(chat.members) ? chat.members.map((id) => Number(id)).filter(Boolean) : [];
    if (members.length !== 2 || areUsersFriends(members[0], members[1])) continue;
    ensureFriendship(members[0], members[1], "existing_chat");
    changed = true;
  }
  if (changed) saveStore();
}

function getFriendIdsForUser(userId) {
  const normalizedUserId = Number(userId || 0);
  return (store.friendships || [])
    .map((friendship) => Array.isArray(friendship.userIds) ? friendship.userIds.map((id) => Number(id)) : [])
    .filter((ids) => ids.length === 2 && ids.includes(normalizedUserId))
    .map((ids) => ids.find((id) => id !== normalizedUserId))
    .filter(Boolean);
}

function getPendingFriendRequest(fromUserId, toUserId) {
  ensureFriendRequestIndexes();
  const request = indexes.pendingFriendRequestByPair.get(directionalPairKey(fromUserId, toUserId)) || null;
  return String(request?.status || "pending") === "pending" ? request : null;
}

function getFriendshipStatus(viewerId, ownerId) {
  const viewer = Number(viewerId || 0);
  const owner = Number(ownerId || 0);
  if (!viewer || !owner) return { status: "none", requestId: null };
  if (viewer === owner) return { status: "self", requestId: null };
  if (areUsersFriends(viewer, owner)) return { status: "friend", requestId: null };
  const incoming = getPendingFriendRequest(owner, viewer);
  if (incoming) return { status: "incoming", requestId: Number(incoming.id) };
  const outgoing = getPendingFriendRequest(viewer, owner);
  if (outgoing) return { status: "outgoing", requestId: Number(outgoing.id) };
  return { status: "none", requestId: null };
}

function getProfileFollows() {
  if (!Array.isArray(store.profileFollows)) store.profileFollows = [];
  return store.profileFollows;
}

function getProfilePosts() {
  if (!Array.isArray(store.profilePosts)) store.profilePosts = [];
  return store.profilePosts;
}

function isFollowingUser(followerId, followingId) {
  const follower = Number(followerId || 0);
  const following = Number(followingId || 0);
  if (!follower || !following || follower === following) return false;
  return getProfileFollows().some((record) =>
    Number(record.followerId || 0) === follower && Number(record.followingId || 0) === following
  );
}

function getFollowerCount(userId) {
  const ownerId = Number(userId || 0);
  if (!ownerId) return 0;
  return getProfileFollows().filter((record) => Number(record.followingId || 0) === ownerId).length;
}

function getFollowingCount(userId) {
  const ownerId = Number(userId || 0);
  if (!ownerId) return 0;
  return getProfileFollows().filter((record) => Number(record.followerId || 0) === ownerId).length;
}

function getProfilePostCount(userId) {
  const ownerId = Number(userId || 0);
  if (!ownerId) return 0;
  return getProfilePosts().filter((post) => Number(post.authorId || 0) === ownerId).length;
}

function serializeProfilePost(post, viewerId = 0) {
  if (!post) return null;
  const mediaDataUrl = String(post.mediaDataUrl || post.videoDataUrl || post.imageDataUrl || "");
  const mimeType = String(post.mimeType || (mediaDataUrl.match(/^data:([^;,]+)/i)?.[1] || ""));
  const mediaType = String(post.mediaType || (mimeType.startsWith("video/") ? "video" : "image"));
  return {
    id: Number(post.id),
    authorId: Number(post.authorId),
    imageDataUrl: post.imageDataUrl || mediaDataUrl || "",
    mediaDataUrl,
    mediaType: mediaType === "video" ? "video" : "image",
    mimeType,
    title: String(post.title || ""),
    description: String(post.description || ""),
    createdAt: Number(post.createdAt || 0),
    updatedAt: Number(post.updatedAt || post.createdAt || 0),
    canDelete: Number(post.authorId || 0) === Number(viewerId || 0)
  };
}

function getProfilePostsForUser(userId, viewerId = 0, limit = 60) {
  const ownerId = Number(userId || 0);
  if (!ownerId) return [];
  const max = Math.max(1, Math.min(200, Number(limit || 60)));
  return getProfilePosts()
    .filter((post) => Number(post.authorId || 0) === ownerId)
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
    .slice(0, max)
    .map((post) => serializeProfilePost(post, viewerId))
    .filter(Boolean);
}

function emitProfileSocialUpdate(userId, extraViewerIds = []) {
  const user = getUserById(userId);
  if (!user) return;
  const ownerId = Number(user.id);
  const viewerIds = new Set([ownerId, ...extraViewerIds.map((id) => Number(id || 0)).filter(Boolean)]);
  for (const follow of getProfileFollows()) {
    if (Number(follow.followingId || 0) === ownerId) viewerIds.add(Number(follow.followerId || 0));
  }
  for (const viewerId of viewerIds) {
    sendToUser(viewerId, {
      type: "profile_updated",
      profile: serializeUserPublicProfile(user, viewerId)
    });
  }
}

function ensureOfficialChat(userId) {
  const ownerId = Number(userId || 0);
  if (!ownerId || !getUserById(ownerId)) return null;
  ensureChatIndexes();
  let chat = indexes.officialChatByOwnerId.get(ownerId) || null;
  if (!chat) {
    chat = {
      id: nextId("chat"),
      type: "official",
      title: "ScpGram",
      ownerId,
      adminIds: [],
      permissions: {
        sendMessages: false,
        sendMedia: false,
        inviteUsers: false,
        pinMessages: false,
        changeInfo: false
      },
      description: "Официальные уведомления, коды и заявки в друзья.",
      inviteSlug: null,
      linkedChannelId: null,
      discussionGroupId: null,
      createdAt: Date.now(),
      members: [ownerId]
    };
    store.chats.push(chat);
    markChatIndexesDirty();
  }
  if (!Array.isArray(chat.members) || chat.members.length !== 1 || Number(chat.members[0]) !== ownerId) {
    chat.members = [ownerId];
    markChatIndexesDirty();
  }
  chat.title = "ScpGram";
  return chat;
}

function ensureSavedMessagesChat(userId) {
  const ownerId = Number(userId || 0);
  if (!ownerId || !getUserById(ownerId)) return null;
  ensureChatIndexes();
  let chat = indexes.savedChatByOwnerId.get(ownerId) || null;
  if (!chat) {
    chat = {
      id: nextId("chat"),
      type: "saved",
      title: "Избранное",
      ownerId,
      adminIds: [ownerId],
      permissions: {
        sendMessages: true,
        sendMedia: true,
        inviteUsers: false,
        pinMessages: true,
        changeInfo: false
      },
      description: "Чат самому себе: избранные сообщения, файлы и заметки.",
      inviteSlug: null,
      linkedChannelId: null,
      discussionGroupId: null,
      createdAt: Date.now(),
      members: [ownerId]
    };
    store.chats.push(chat);
    markChatIndexesDirty();
  }
  if (!Array.isArray(chat.members) || chat.members.length !== 1 || Number(chat.members[0]) !== ownerId) {
    chat.members = [ownerId];
    markChatIndexesDirty();
  }
  chat.type = "saved";
  chat.title = "Избранное";
  chat.ownerId = ownerId;
  chat.adminIds = [ownerId];
  chat.permissions = {
    sendMessages: true,
    sendMedia: true,
    inviteUsers: false,
    pinMessages: true,
    changeInfo: false
  };
  chat.inviteSlug = null;
  chat.linkedChannelId = null;
  chat.discussionGroupId = null;
  return chat;
}

function isGroupLikeChat(chat) {
  return Boolean(chat && (chat.type === "group" || chat.type === "channel"));
}

function ensureChatMeta(chat) {
  if (!chat) return null;
  if (chat.type === "official") {
    chat.title = "ScpGram";
    const nextMembers = Array.isArray(chat.members) && chat.members.length ? chat.members.map((id) => Number(id)).filter(Boolean) : [Number(chat.ownerId || 0)].filter(Boolean);
    if (JSON.stringify(chat.members || []) !== JSON.stringify(nextMembers)) {
      chat.members = nextMembers;
      markChatIndexesDirty();
    }
    chat.adminIds = [];
    chat.permissions = {
      sendMessages: false,
      sendMedia: false,
      inviteUsers: false,
      pinMessages: false,
      changeInfo: false
    };
    chat.description = chat.description || "Официальные уведомления, коды и заявки в друзья.";
    chat.linkedChannelId = null;
    chat.discussionGroupId = null;
    return chat;
  }
  if (chat.type === "saved") {
    const ownerId = Number(chat.ownerId || (Array.isArray(chat.members) ? chat.members[0] : 0) || 0);
    chat.title = "Избранное";
    chat.ownerId = ownerId;
    chat.adminIds = ownerId ? [ownerId] : [];
    chat.permissions = {
      sendMessages: true,
      sendMedia: true,
      inviteUsers: false,
      pinMessages: true,
      changeInfo: false
    };
    chat.description = "Чат самому себе: избранные сообщения, файлы и заметки.";
    chat.inviteSlug = null;
    chat.linkedChannelId = null;
    chat.discussionGroupId = null;
    const nextMembers = ownerId ? [ownerId] : [];
    if (JSON.stringify(chat.members || []) !== JSON.stringify(nextMembers)) {
      chat.members = nextMembers;
      markChatIndexesDirty();
    }
    return chat;
  }
  if (!Array.isArray(chat.adminIds)) chat.adminIds = [Number(chat.ownerId || 0)].filter(Boolean);
  if (chat.ownerId && !chat.adminIds.map(Number).includes(Number(chat.ownerId))) chat.adminIds.unshift(Number(chat.ownerId));
  if (!chat.permissions || typeof chat.permissions !== "object") {
    chat.permissions = {
      sendMessages: true,
      sendMedia: true,
      inviteUsers: true,
      pinMessages: true,
      changeInfo: false
    };
  }
  if (!chat.inviteSlug) chat.inviteSlug = crypto.randomBytes(8).toString("hex");
  chat.description = String(chat.description || "").slice(0, 240);
  chat.linkedChannelId = Number(chat.linkedChannelId || 0) || null;
  chat.discussionGroupId = Number(chat.discussionGroupId || 0) || null;
  return chat;
}

function isChatAdmin(chat, userId) {
  ensureChatMeta(chat);
  return Boolean(chat && (Number(chat.ownerId || 0) === Number(userId) || (chat.adminIds || []).map(Number).includes(Number(userId))));
}

function canManageGroupSettings(chat, userId) {
  return Boolean(chat && isGroupLikeChat(chat) && isChatAdmin(chat, userId));
}

function canUserSendInChat(chat, userId, payload = {}) {
  ensureChatMeta(chat);
  if (!chat || !isChatMember(chat.id, userId)) return false;
  if (chat.type === "official") return false;
  if (chat.type === "saved") return Number(chat.ownerId || 0) === Number(userId);
  // Personal chats are created directly; friendship is no longer a
  // prerequisite for messaging.
  if (chat.type === "private") return true;
  if (chat.type === "channel") return isChatAdmin(chat, userId);
  if (isChatAdmin(chat, userId)) return true;
  if (payload.mediaType && payload.mediaType !== "text" && chat.permissions?.sendMedia === false) return false;
  return chat.permissions?.sendMessages !== false;
}

function getChatDisplayTitle(chat, viewerId) {
  if (!chat) return "Unknown";
  if (chat.type === "official") return "ScpGram";
  if (chat.type === "saved") return "Избранное";
  if (chat.type === "private") {
    const peerId = getPeerId(chat, viewerId);
    const peer = getUserById(peerId);
    return peer?.nickname || peer?.login || "Unknown";
  }
  return String(chat.title || `${chat.type === "channel" ? "Канал" : "Группа"} #${chat.id}`);
}

function normalizeSystemAction(action = null) {
  if (!action || typeof action !== "object" || Array.isArray(action)) return null;
  const type = String(action.type || "").trim().slice(0, 48);
  if (!type) return null;
  return {
    type,
    requestId: Number(action.requestId || 0) || null,
    fromUserId: Number(action.fromUserId || 0) || null,
    toUserId: Number(action.toUserId || 0) || null,
    status: String(action.status || "").trim().slice(0, 24) || null
  };
}

function normalizePlainPreview(value) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, 1000) || null;
}

function createSystemMessage(chatId, { actorId = 0, text, ref = "", systemAction = null } = {}) {
  ensureMessageIndexes();
  const existing = ref ? indexes.systemMessageByRef.get(String(ref)) || null : null;
  if (existing) return existing;

  const message = {
    id: nextId("message"),
    kind: "system",
    chatId: Number(chatId),
    senderId: Number(actorId || 0),
    text: String(text || "").trim().slice(0, 500),
    systemRef: ref || null,
    systemAction: normalizeSystemAction(systemAction),
    createdAt: Date.now()
  };
  addMessageToStore(message);
  saveStore();
  return message;
}

function createOfficialMessage(userId, { text, ref = "", systemAction = null } = {}) {
  const chat = ensureOfficialChat(userId);
  if (!chat) return null;
  const message = createSystemMessage(chat.id, {
    actorId: 0,
    text,
    ref,
    systemAction
  });
  emitChatPreviewToMembers(chat.id);
  emitMessageToChatMembers(message);
  return message;
}

function shouldExposeMessageInChat(chat, message) {
  if (!chat || !message) return false;
  if (chat.type !== "channel" || message.kind !== "system") return true;
  const actionType = String(message.systemAction?.type || "");
  const systemRef = String(message.systemRef || "");
  return actionType === "chat_title_updated" || actionType === "chat_avatar_updated" || systemRef.startsWith("title:");
}

function getVisibleMessagesForChat(chatId) {
  const chat = getChatById(chatId);
  const rows = getMessagesForChat(chatId);
  if (!chat || chat.type !== "channel") return rows;
  return rows.filter((message) => shouldExposeMessageInChat(chat, message));
}

function getLastVisibleMessageForChat(chatId) {
  if (isMessageStoreDbBacked()) {
    const chat = getChatById(chatId);
    if (!chat || chat.type !== "channel") return storeDb.getLastMessageForChat(chatId);
    const recent = storeDb.getMessagesForChat(chatId, { limit: 80, direction: "desc" });
    return recent.find((message) => shouldExposeMessageInChat(chat, message)) || null;
  }
  const messages = getVisibleMessagesForChat(chatId);
  return messages[messages.length - 1] || null;
}

function emitMessageToChatMembers(message) {
  const chat = getChatById(message.chatId);
  if (!chat) return;
  for (const memberId of chat.members || []) {
    sendToUser(memberId, {
      type: "message",
      message: serializeMessageForUser(message, memberId)
    });
    sendMessagePushToUser(memberId, message);
  }
}

function emitChatPreviewToMembers(chatId) {
  const chat = getChatById(chatId);
  if (!chat) return;
  for (const memberId of chat.members || []) {
    sendToUser(memberId, {
      type: "chat_created",
      chat: getChatPreviewForUser(chat.id, memberId)
    });
  }
}

function emitMessageUpdatedToChatMembers(message) {
  const chat = getChatById(message.chatId);
  if (!chat) return;
  for (const memberId of chat.members || []) {
    sendToUser(memberId, {
      type: "message_updated",
      chatId: Number(message.chatId),
      message: serializeMessageForUser(message, memberId)
    });
  }
}

function emitMessageDeletedToChatMembers(chatId, messageId) {
  const chat = getChatById(chatId);
  if (!chat) return;
  for (const memberId of chat.members || []) {
    sendToUser(memberId, {
      type: "message_deleted",
      chatId: Number(chatId),
      messageId: Number(messageId)
    });
  }
}

function serializeFriendRequest(request, viewerId) {
  if (!request) return null;
  return {
    id: Number(request.id),
    fromUserId: Number(request.fromUserId),
    toUserId: Number(request.toUserId),
    status: String(request.status || "pending"),
    direction: Number(request.fromUserId) === Number(viewerId) ? "outgoing" : "incoming",
    createdAt: Number(request.createdAt || 0),
    respondedAt: Number(request.respondedAt || 0) || null
  };
}

function getFriendRequestActorName(userId) {
  const user = getUserById(userId);
  return user?.nickname || user?.login || "Пользователь";
}

function findFriendRequestMessage(requestId) {
  const normalizedRequestId = Number(requestId || 0);
  if (!normalizedRequestId) return null;
  ensureMessageIndexes();
  return indexes.friendRequestMessageByRequestId.get(normalizedRequestId) || null;
}

function syncFriendRequestMessage(request) {
  const message = findFriendRequestMessage(request?.id);
  if (!message) return null;
  message.systemAction = normalizeSystemAction({
    type: "friend_request",
    requestId: request.id,
    fromUserId: request.fromUserId,
    toUserId: request.toUserId,
    status: request.status
  });
  if (request.status === "accepted") {
    message.text = `${getFriendRequestActorName(request.fromUserId)} теперь у вас в друзьях. Личный чат создан.`;
  } else if (request.status === "declined") {
    message.text = `Заявка от ${getFriendRequestActorName(request.fromUserId)} отклонена.`;
  }
  persistMessageToStore(message);
  emitMessageUpdatedToChatMembers(message);
  return message;
}

function emitFriendProfileUpdates(userIdA, userIdB) {
  const userA = getUserById(userIdA);
  const userB = getUserById(userIdB);
  if (userA && userB) {
    sendToUser(userA.id, { type: "profile_updated", profile: serializeUserPublicProfile(userB, userA.id) });
    sendToUser(userB.id, { type: "profile_updated", profile: serializeUserPublicProfile(userA, userB.id) });
  }
}

function ensurePrivateChatForFriends(userIdA, userIdB) {
  const userA = getUserById(userIdA);
  const userB = getUserById(userIdB);
  if (!userA || !userB || Number(userA.id) === Number(userB.id)) return { chat: null, created: false };
  ensureFriendship(userA.id, userB.id, "friend_request");
  let chat = getPrivateChatByUsers(userA.id, userB.id);
  let created = false;
  if (!chat) {
    chat = {
      id: nextId("chat"),
      type: "private",
      createdAt: Date.now(),
      members: [Number(userA.id), Number(userB.id)].sort((a, b) => a - b)
    };
    store.chats.push(chat);
    markChatIndexesDirty();
    created = true;
  }
  return { chat, created };
}

function createOrGetFriendRequest(fromUserId, toUserId) {
  const from = getUserById(fromUserId);
  const to = getUserById(toUserId);
  if (!from || !to || Number(from.id) === Number(to.id)) return { error: "BAD_USER_ID" };
  if (areUsersFriends(from.id, to.id)) return { status: "friend", request: null };

  const incoming = getPendingFriendRequest(to.id, from.id);
  if (incoming) return { status: "incoming", request: incoming };

  const existing = getPendingFriendRequest(from.id, to.id);
  if (existing) return { status: "outgoing", request: existing };

  const request = {
    id: nextId("friendRequest"),
    fromUserId: Number(from.id),
    toUserId: Number(to.id),
    status: "pending",
    createdAt: Date.now(),
    respondedAt: null
  };
  store.friendRequests.push(request);
  createOfficialMessage(to.id, {
    text: `${from.nickname || from.login} хочет добавить вас в друзья.`,
    ref: `friend-request:${request.id}:incoming`,
    systemAction: {
      type: "friend_request",
      requestId: request.id,
      fromUserId: from.id,
      toUserId: to.id,
      status: "pending"
    }
  });
  createOfficialMessage(from.id, {
    text: `Заявка в друзья для ${to.nickname || to.login} отправлена.`,
    ref: `friend-request:${request.id}:outgoing`
  });
  emitFriendProfileUpdates(from.id, to.id);
  saveStore();
  return { status: "outgoing", request };
}

function getMessagesForChat(chatId) {
  if (isMessageStoreDbBacked()) {
    return storeDb.getMessagesForChat(chatId);
  }
  ensureMessageIndexes();
  return indexes.messagesByChatId.get(Number(chatId)) || [];
}

function getMessageById(messageId) {
  if (isMessageStoreDbBacked()) {
    return storeDb.getMessage(messageId);
  }
  ensureMessageIndexes();
  return indexes.messageById.get(Number(messageId)) || null;
}

function isMessageStoreDbBacked() {
  return Boolean(storeDb?.enabled && STORE_MESSAGES_DB_BACKED);
}

function getMessageByClientTempId(chatId, senderId, clientTempId) {
  const tempId = String(clientTempId || "").trim();
  if (!tempId) return null;
  if (storeDb?.enabled) {
    const dbMessage = storeDb.getMessageByClientTempId(chatId, senderId, tempId);
    if (dbMessage) return dbMessage;
  }
  return store.messages.find((message) =>
    Number(message.chatId) === Number(chatId) &&
    Number(message.senderId) === Number(senderId) &&
    String(message.clientTempId || "") === tempId
  ) || null;
}

function markMessageIndexesDirty() {
  indexes.messagesLength = -1;
}

function addMessageToStore(message) {
  if (!isMessageStoreDbBacked()) store.messages.push(message);
  storeDb?.upsertMessage(message);
  if (storeDb?.enabled && store.messages.length > MESSAGE_MEMORY_LIMIT) {
    STORE_MESSAGES_DB_BACKED = true;
    store.messages = [];
  }
  markMessageIndexesDirty();
}

function persistMessageToStore(message) {
  if (!message?.id) return;
  storeDb?.upsertMessage(message);
}

function deleteMessageFromStore(messageId) {
  const normalizedMessageId = Number(messageId || 0);
  store.messages = store.messages.filter((item) => Number(item.id) !== normalizedMessageId);
  storeDb?.deleteMessage(normalizedMessageId);
  markMessageIndexesDirty();
}

function deleteMessagesForChatFromStore(chatId) {
  const normalizedChatId = Number(chatId || 0);
  store.messages = store.messages.filter((message) => Number(message.chatId) !== normalizedChatId);
  storeDb?.deleteMessagesForChat(normalizedChatId);
  markMessageIndexesDirty();
}

function getPushSubscriptionsForUser(userId) {
  return (store.pushSubscriptions || []).filter((item) => Number(item.userId) === Number(userId) && item.subscription?.endpoint);
}

function getFcmTokensForUser(userId) {
  return (store.fcmTokens || []).filter((item) => Number(item.userId) === Number(userId) && item.token);
}

function getPushStatusForUser(userId) {
  return {
    supported: true,
    subscriptionCount: getPushSubscriptionsForUser(userId).length,
    fcmTokenCount: getFcmTokensForUser(userId).length,
    firebaseConfigured: isFirebaseAdminConfigured(),
    online: Boolean(socketsByUserId.get(Number(userId))?.size)
  };
}

function savePushSubscription(userId, subscription) {
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) return null;
  if (!Array.isArray(store.pushSubscriptions)) store.pushSubscriptions = [];
  const endpoint = String(subscription.endpoint);
  store.pushSubscriptions = store.pushSubscriptions.filter((item) => String(item.subscription?.endpoint || "") !== endpoint);
  const record = {
    userId: Number(userId),
    subscription,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  store.pushSubscriptions.push(record);
  saveStore();
  return record;
}

function removePushSubscription(endpoint) {
  const before = Array.isArray(store.pushSubscriptions) ? store.pushSubscriptions.length : 0;
  store.pushSubscriptions = (store.pushSubscriptions || []).filter((item) => String(item.subscription?.endpoint || "") !== String(endpoint || ""));
  if (store.pushSubscriptions.length !== before) saveStore();
}

function sanitizeFcmToken(value) {
  const token = String(value || "").trim();
  if (token.length < 20 || token.length > 4096) return "";
  if (!/^[a-zA-Z0-9_:\-.]+$/.test(token)) return "";
  return token;
}

function saveFcmToken(userId, token, meta = {}) {
  const normalizedToken = sanitizeFcmToken(token);
  if (!normalizedToken) return null;
  if (!Array.isArray(store.fcmTokens)) store.fcmTokens = [];
  store.fcmTokens = store.fcmTokens.filter((item) => String(item.token || "") !== normalizedToken);
  const record = {
    userId: Number(userId),
    token: normalizedToken,
    platform: String(meta.platform || "android").slice(0, 32),
    deviceId: String(meta.deviceId || "").slice(0, 120) || null,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  store.fcmTokens.push(record);
  saveStore();
  return record;
}

function removeFcmToken(token) {
  const normalizedToken = sanitizeFcmToken(token);
  if (!normalizedToken || !Array.isArray(store.fcmTokens)) return;
  const before = store.fcmTokens.length;
  store.fcmTokens = store.fcmTokens.filter((item) => String(item.token || "") !== normalizedToken);
  if (store.fcmTokens.length !== before) saveStore();
}

function isPermanentFcmError(error) {
  const code = String(error?.code || error?.errorInfo?.code || "");
  return [
    "messaging/invalid-registration-token",
    "messaging/registration-token-not-registered",
    "messaging/invalid-argument",
    "messaging/mismatched-credential",
    "messaging/sender-id-mismatch"
  ].includes(code);
}

function stringifyFcmData(data = {}) {
  const result = {};
  for (const [key, value] of Object.entries(data || {})) {
    if (value == null) continue;
    result[String(key)] = String(value);
  }
  return result;
}

function getPushBodyForMessage(message, viewerId) {
  const preview = normalizePlainPreview(message.plainPreview);
  if (preview) return preview.slice(0, 160);
  if (message.kind === "system" || message.kind === "plain") return String(message.text || "Новое сообщение").slice(0, 160);
  const chat = getChatById(message.chatId);
  if (chat?.type === "private") return "Новое защищённое сообщение";
  const sender = getUserById(message.senderId);
  const senderName = sender?.nickname || sender?.login || "Пользователь";
  return `${senderName}: защищённое сообщение`;
}

function createPushActionToken(userId, chatId, messageId = 0) {
  return jwt.sign({
    scope: "push-action",
    userId: Number(userId || 0),
    chatId: Number(chatId || 0),
    messageId: Number(messageId || 0)
  }, JWT_SECRET, { expiresIn: "7d" });
}

function getPushNotificationTag(chatId) {
  return `scpgram-chat-${Number(chatId || 0)}`;
}

function closeChatNotificationsForUser(userId, chatId, messageId = 0) {
  const normalizedChatId = Number(chatId || 0);
  if (!normalizedChatId) return;
  const payload = {
    type: "push_notification_close",
    chatId: normalizedChatId,
    messageId: Number(messageId || 0),
    tag: getPushNotificationTag(normalizedChatId)
  };
  sendToUser(userId, payload);
  const pushPayload = {
    title: "ScpGram",
    body: "",
    tag: payload.tag,
    data: payload
  };
  getPushSubscriptionsForUser(userId).forEach((record) => {
    webpush.sendNotification(record.subscription, JSON.stringify(pushPayload))
      .catch((error) => {
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          removePushSubscription(record.subscription?.endpoint);
        }
      });
  });
  sendFcmPushToUser(userId, pushPayload).catch(() => {});
}

function applyPushMarkRead(userId, chatId, messageId = 0) {
  const normalizedUserId = Number(userId || 0);
  const normalizedChatId = Number(chatId || 0);
  const chat = getChatById(normalizedChatId);
  if (!chat || !isChatMember(normalizedChatId, normalizedUserId)) return null;
  const lastMessage = Number(messageId || 0) ? getMessageById(messageId) : getLastVisibleMessageForChat(normalizedChatId);
  const lastReadMessageId = Number(lastMessage?.id || messageId || 0);
  if (lastReadMessageId) setLastReadMessageId(chat, normalizedUserId, lastReadMessageId);
  saveStore();
  closeChatNotificationsForUser(normalizedUserId, normalizedChatId, lastReadMessageId);
  for (const memberId of chat.members || []) {
    if (Number(memberId) === normalizedUserId) continue;
    sendToUser(memberId, {
      type: "chat_read",
      chatId: normalizedChatId,
      userId: normalizedUserId,
      lastReadMessageId
    });
  }
  return { chat, lastReadMessageId };
}

function sendPushToUser(userId, payload, options = {}) {
  const activeSockets = socketsByUserId.get(Number(userId));
  const skipBrowserPush = activeSockets?.size && !options.force;
  const records = skipBrowserPush ? [] : getPushSubscriptionsForUser(userId);
  records.forEach((record) => {
    webpush.sendNotification(record.subscription, JSON.stringify(payload))
      .catch((error) => {
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          removePushSubscription(record.subscription?.endpoint);
        }
      });
  });
  return sendFcmPushToUser(userId, payload).then((fcm) => ({
    browser: {
      skippedOnline: Boolean(skipBrowserPush),
      attempted: records.length
    },
    fcm
  })).catch((error) => ({
    browser: {
      skippedOnline: Boolean(skipBrowserPush),
      attempted: records.length
    },
    fcm: {
      attempted: 0,
      sent: 0,
      failed: 0,
      configured: isFirebaseAdminConfigured(),
      error: error?.message || "PUSH_SEND_FAILED"
    }
  }));
}

async function sendFcmPushToUser(userId, payload) {
  const records = getFcmTokensForUser(userId);
  if (!records.length) return { attempted: 0, sent: 0, failed: 0, configured: isFirebaseAdminConfigured() };

  let messaging = null;
  try {
    messaging = getFirebaseAdminMessaging();
  } catch (error) {
    console.warn("[push] Firebase Admin is not ready:", error?.message || error);
    return { attempted: records.length, sent: 0, failed: records.length, configured: false, error: error?.message || "FIREBASE_NOT_CONFIGURED" };
  }

  const title = String(payload.title || "ScpGram").slice(0, 120);
  const body = String(payload.body || "New message").slice(0, 240);
  let sent = 0;
  let failed = 0;
  await Promise.allSettled(records.map(async (record) => {
    try {
      await messaging.send({
        token: record.token,
        data: stringifyFcmData({
          title,
          body,
          ...(payload.data || {}),
          tag: payload.tag || "scpgram-message"
        }),
        android: {
          priority: "high"
        }
      });
      sent += 1;
    } catch (error) {
      failed += 1;
      if (isPermanentFcmError(error)) {
        console.warn("[push] Removed invalid FCM token:", error?.code || error?.message || error, "project:", FIREBASE_PROJECT_ID || "-", "credentialProject:", GOOGLE_SERVICE_ACCOUNT?.project_id || "-");
        removeFcmToken(record.token);
      } else {
        console.warn("[push] FCM send failed:", error?.code || error?.message || error, "project:", FIREBASE_PROJECT_ID || "-", "credentialProject:", GOOGLE_SERVICE_ACCOUNT?.project_id || "-");
      }
    }
  }));
  return { attempted: records.length, sent, failed, configured: true };
}

function sendMessagePushToUser(userId, message) {
  if (Number(userId) === Number(message.senderId || 0)) return;
  const chat = getChatById(message.chatId);
  if (!chat) return;
  const actionToken = createPushActionToken(userId, chat.id, message.id);
  sendPushToUser(userId, {
    title: getChatDisplayTitle(chat, userId),
    body: getPushBodyForMessage(message, userId),
    tag: getPushNotificationTag(chat.id),
    data: {
      url: "/",
      serverUrl: PUBLIC_BASE_URL,
      chatId: Number(chat.id),
      messageId: Number(message.id),
      markReadUrl: `/?chatId=${Number(chat.id)}&markRead=1`,
      actionUrl: "/api/push/action",
      actionToken
    }
  });
}

function serializeReactionsForUser(message, viewerId) {
  const source = message?.reactionsByUserId && typeof message.reactionsByUserId === "object"
    ? message.reactionsByUserId
    : {};
  const countsByEmoji = new Map();
  for (const [rawUserId, rawEmoji] of Object.entries(source)) {
    const userId = Number(rawUserId || 0);
    const emoji = String(rawEmoji || "").trim().slice(0, 16);
    if (!userId || !emoji) continue;
    const current = countsByEmoji.get(emoji) || { emoji, count: 0, isMine: false };
    current.count += 1;
    if (userId === Number(viewerId)) current.isMine = true;
    countsByEmoji.set(emoji, current);
  }
  return Array.from(countsByEmoji.values()).sort((a, b) => b.count - a.count || a.emoji.localeCompare(b.emoji));
}

function isChatMember(chatId, userId) {
  const chat = getChatById(chatId);
  return Boolean(chat && Array.isArray(chat.members) && chat.members.includes(Number(userId)));
}

function getPeerId(chat, userId) {
  return (chat.members || []).find((memberId) => Number(memberId) !== Number(userId)) || null;
}

function canPinInChat(chat, userId) {
  if (!chat || !isChatMember(chat.id, userId)) return false;
  ensureChatMeta(chat);
  if (chat.type === "channel") return isChatAdmin(chat, userId);
  if (chat.type === "group" && !isChatAdmin(chat, userId)) return chat.permissions?.pinMessages !== false;
  return true;
}

function getLastReadMessageId(chat, userId) {
  const marks = chat?.lastReadMessageIdByUserId && typeof chat.lastReadMessageIdByUserId === "object"
    ? chat.lastReadMessageIdByUserId
    : {};
  return Number(marks[String(Number(userId))] || 0);
}

function setLastReadMessageId(chat, userId, messageId) {
  if (!chat || !userId) return;
  if (!chat.lastReadMessageIdByUserId || typeof chat.lastReadMessageIdByUserId !== "object") {
    chat.lastReadMessageIdByUserId = {};
  }
  const key = String(Number(userId));
  const current = Number(chat.lastReadMessageIdByUserId[key] || 0);
  const next = Number(messageId || 0);
  if (next > current) chat.lastReadMessageIdByUserId[key] = next;
}

function getChatPreviewForUser(chatId, userId) {
  const chat = getChatById(chatId);
  if (!chat || !isChatMember(chatId, userId)) return null;
  ensureChatMeta(chat);
  const messages = isMessageStoreDbBacked()
    ? []
    : getVisibleMessagesForChat(chatId);
  const lastMessage = getLastVisibleMessageForChat(chatId);
  const lastReadMessageId = getLastReadMessageId(chat, userId);
  let unreadCount = isMessageStoreDbBacked() && !messages.length
    ? storeDb.countUnreadMessages(chatId, userId, lastReadMessageId)
    : 0;
  if (messages.length) {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (Number(message.id || 0) <= lastReadMessageId) break;
      if (Number(message.senderId || 0) === Number(userId)) continue;
      if (message.kind === "system" && chat.type !== "official") continue;
      unreadCount += 1;
    }
  }
  let previewText = null;
  if (lastMessage) {
    if (lastMessage.kind === "system" || lastMessage.kind === "plain") {
      previewText = lastMessage?.text ? String(lastMessage.text || "") : null;
    } else if (lastMessage.kind === "text") {
      previewText = chat.type === "private"
        ? "Сквозное шифрование активно"
        : "Защищённое сообщение";
    }
  }

  if (lastMessage?.kind === "text") previewText = "Сообщение";

  if (lastMessage?.kind === "text") {
    const plainPreview = normalizePlainPreview(lastMessage.plainPreview);
    if (plainPreview) previewText = plainPreview;
  }

  if (chat.type !== "private") {
    return {
      id: Number(chat.id),
      type: chat.type,
      title: getChatDisplayTitle(chat, userId),
      createdAt: Number(chat.createdAt),
      ownerId: Number(chat.ownerId || 0),
      adminIds: (chat.adminIds || []).map((id) => Number(id)),
      permissions: chat.permissions || {},
      description: chat.description || null,
      inviteSlug: chat.inviteSlug || null,
      inviteLink: chat.inviteSlug ? `/join/${chat.inviteSlug}` : null,
      linkedChannelId: Number(chat.linkedChannelId || 0) || null,
      discussionGroupId: Number(chat.discussionGroupId || 0) || null,
      membersCount: Array.isArray(chat.members) ? chat.members.length : 0,
      avatarDataUrl: chat.avatarDataUrl || null,
      systemBadges: chat.type === "official" ? ["verified"] : [],
      lastMessageAt: Number(lastMessage?.createdAt || chat.createdAt),
      lastPreviewText: previewText || (chat.type === "official" ? "Коды подтверждения и заявки в друзья" : null),
      ...(chat.type === "saved" ? { lastPreviewText: previewText || "Избранные сообщения" } : {}),
      pinnedMessageId: Number(chat.pinnedMessageId || 0) || null,
      unreadCount
    };
  }

  const peerId = getPeerId(chat, userId);
  const peer = getUserById(peerId);
  if (!peer) return null;

  return {
    id: Number(chat.id),
    type: chat.type,
    title: getChatDisplayTitle(chat, userId),
    createdAt: Number(chat.createdAt),
    lastMessageAt: Number(lastMessage?.createdAt || chat.createdAt),
    lastPreviewText: previewText,
    pinnedMessageId: Number(chat.pinnedMessageId || 0) || null,
    unreadCount,
    peer: {
      id: Number(peer.id),
      login: peer.login,
      nickname: peer.nickname || null,
      tag: peer.tag || null,
      wallpaperUrl: peer.wallpaperUrl || null,
      themeJson: peer.themeJson || null,
      avatarDataUrl: peer.avatarDataUrl || null,
      bio: peer.bio || null,
      musicUrl: peer.musicUrl || null,
      personalChannel: peer.personalChannel || null,
      birthDate: peer.birthDate || null,
      emojiStatus: peer.emojiStatus || null,
      systemBadges: Array.isArray(peer.systemBadges) ? peer.systemBadges : [],
      phoneVerified: Boolean(peer.phoneVerified),
      emailVerified: Boolean(peer.emailVerified),
      publicKeyJwk: peer.publicKeyJwk,
      ...serializeUserPublicProfile(peer, userId)
    }
  };
}

function serializeUserPublicProfile(user, viewerId = 0) {
  if (!user) return null;
  if (clearEncryptedProfileMusic(user)) saveStore();
  const ownerId = Number(user.id);
  const isOwner = ownerId === Number(viewerId || 0);
  const profileVisible = isOwner || canViewerSeePrivacyValue(user, viewerId, "profileVisibility");
  const canSeeWallpaper = profileVisible && canViewerSeePrivacyValue(user, viewerId, "wallpaper");
  const canSeeMusic = profileVisible && canViewerSeePrivacyValue(user, viewerId, "music");
  const canSeeChannel = profileVisible && canViewerSeePrivacyValue(user, viewerId, "personalChannel");
  const canSeeBirthDate = profileVisible && canViewerSeePrivacyValue(user, viewerId, "birthDate");
  const canSeePhone = profileVisible && canViewerSeePrivacyValue(user, viewerId, "phone");
  const canSeeEmail = profileVisible && canViewerSeePrivacyValue(user, viewerId, "email");
  const canSeeProfileLink = profileVisible && canViewerSeePrivacyValue(user, viewerId, "profileLink");
  const profilePosts = profileVisible ? getProfilePostsForUser(ownerId, viewerId) : [];
  return {
    id: ownerId,
    login: user.login,
    nickname: user.nickname || null,
    tag: user.tag || null,
    wallpaperUrl: canSeeWallpaper ? (user.wallpaperUrl || null) : null,
    themeJson: user.themeJson || null,
    avatarDataUrl: user.avatarDataUrl || null,
    bio: profileVisible ? (user.bio || null) : null,
    musicUrl: canSeeMusic ? (user.musicUrl || null) : null,
    musicTitle: canSeeMusic ? (user.musicTitle || null) : null,
    musicArtist: canSeeMusic ? (user.musicArtist || null) : null,
    musicCoverDataUrl: canSeeMusic ? (user.musicCoverDataUrl || null) : null,
    musicSourceId: canSeeMusic ? (user.musicSourceId || null) : null,
    musicPlaylist: canSeeMusic ? sanitizeProfileMusicPlaylist(user.musicPlaylist || []) : [],
    personalChannel: canSeeChannel ? (user.personalChannel || null) : null,
    birthDate: canSeeBirthDate ? (user.birthDate || null) : null,
    phone: canSeePhone && user.phoneVerified ? (user.phone || null) : null,
    email: canSeeEmail && user.emailVerified ? (user.email || null) : null,
    emojiStatus: user.emojiStatus || null,
    emojiStatusCustom: sanitizeEmojiStatusCustom(user.emojiStatusCustom || null),
    systemBadges: Array.isArray(user.systemBadges) ? user.systemBadges : [],
    lastSeenAt: getUserLastSeenAt(ownerId),
    phoneVerified: Boolean(user.phoneVerified),
    emailVerified: Boolean(user.emailVerified),
    publicKeyJwk: user.publicKeyJwk,
    createdAt: Number(user.createdAt),
    followersCount: getFollowerCount(ownerId),
    followingCount: getFollowingCount(ownerId),
    profilePostsCount: getProfilePostCount(ownerId),
    profilePosts,
    isFollowing: !isOwner && isFollowingUser(viewerId, ownerId),
    profileHidden: !profileVisible,
    phoneHidden: !canSeePhone,
    emailHidden: !canSeeEmail,
    birthDateHidden: !canSeeBirthDate,
    musicHidden: !canSeeMusic,
    personalChannelHidden: !canSeeChannel,
    wallpaperHidden: !canSeeWallpaper,
    profileLinkHidden: !canSeeProfileLink,
    privacySettings: isOwner ? getUserPrivacySettings(user) : undefined,
    friendshipStatus: getFriendshipStatus(viewerId, ownerId).status,
    friendRequestId: getFriendshipStatus(viewerId, ownerId).requestId
  };
}

function serializeUserPrivateProfile(user) {
  if (!user) return null;
  return {
    ...serializeUserPublicProfile(user, user.id),
    phone: user.phone || null,
    email: user.email || null,
    privacySettings: getUserPrivacySettings(user),
    friendIds: getFriendIdsForUser(user.id),
    encryptedPrivateKey: user.encryptedPrivateKey
  };
}

function serializeMessageForUser(message, viewerId) {
  if (message.kind === "system") {
    return {
      id: Number(message.id),
      kind: "system",
      chatId: Number(message.chatId),
      senderId: Number(message.senderId || 0),
      clientTempId: message.clientTempId || null,
      text: String(message.text || ""),
      replyToMessageId: null,
      forwardedFromChatId: null,
      forwardedFromMessageId: null,
      forwardedFromUserId: null,
      systemAction: normalizeSystemAction(message.systemAction),
      reactions: serializeReactionsForUser(message, viewerId),
      editedAt: Number(message.editedAt || 0) || null,
      createdAt: Number(message.createdAt)
    };
  }

  if (message.kind === "plain") {
    return {
      id: Number(message.id),
      kind: "plain",
      chatId: Number(message.chatId),
      senderId: Number(message.senderId),
      clientTempId: message.clientTempId || null,
      text: String(message.text || ""),
      ...(Array.isArray(message.customEmojiEntities) ? { customEmojiEntities: message.customEmojiEntities } : {}),
      ...(message.media && typeof message.media === "object"
        ? { media: message.media, mediaType: String(message.mediaType || message.media.type || "") }
        : {}),
      replyToMessageId: Number(message.replyToMessageId || 0) || null,
      forwardedFromChatId: Number(message.forwardedFromChatId || 0) || null,
      forwardedFromMessageId: Number(message.forwardedFromMessageId || 0) || null,
      forwardedFromUserId: Number(message.forwardedFromUserId || 0) || null,
      systemAction: normalizeSystemAction(message.systemAction),
      reactions: serializeReactionsForUser(message, viewerId),
      editedAt: Number(message.editedAt || 0) || null,
      createdAt: Number(message.createdAt)
    };
  }

  const chat = getChatById(message.chatId);
  const wrappedKeysByUserId = message.wrappedKeysByUserId && typeof message.wrappedKeysByUserId === "object"
    ? message.wrappedKeysByUserId
    : null;
  const wrappedKey = wrappedKeysByUserId
    ? wrappedKeysByUserId[String(viewerId)] || wrappedKeysByUserId[Number(viewerId)] || null
    : null;

  if (chat && chat.type !== "private") {
    return {
      id: Number(message.id),
      kind: "text",
      chatId: Number(message.chatId),
      senderId: Number(message.senderId),
      clientTempId: message.clientTempId || null,
      ciphertext: message.ciphertext,
      iv: message.iv,
      wrappedKey,
      plainPreview: normalizePlainPreview(message.plainPreview),
      replyToMessageId: Number(message.replyToMessageId || 0) || null,
      forwardedFromChatId: Number(message.forwardedFromChatId || 0) || null,
      forwardedFromMessageId: Number(message.forwardedFromMessageId || 0) || null,
      forwardedFromUserId: Number(message.forwardedFromUserId || 0) || null,
      reactions: serializeReactionsForUser(message, viewerId),
      editedAt: Number(message.editedAt || 0) || null,
      createdAt: Number(message.createdAt)
    };
  }

  const peerId = chat ? getPeerId(chat, viewerId) : null;
  const peerLastReadId = peerId ? getLastReadMessageId(chat, peerId) : 0;
  const isSender = Number(message.senderId) === Number(viewerId);
  return {
    id: Number(message.id),
    kind: "text",
    chatId: Number(message.chatId),
    senderId: Number(message.senderId),
    clientTempId: message.clientTempId || null,
    recipientId: Number(peerId || 0),
    ciphertext: message.ciphertext,
    iv: message.iv,
    wrappedKey: isSender ? message.senderWrappedKey : message.recipientWrappedKey,
    plainPreview: normalizePlainPreview(message.plainPreview),
    isSeen: isSender ? Number(message.id) <= Number(peerLastReadId || 0) : null,
    replyToMessageId: Number(message.replyToMessageId || 0) || null,
    forwardedFromChatId: Number(message.forwardedFromChatId || 0) || null,
    forwardedFromMessageId: Number(message.forwardedFromMessageId || 0) || null,
    forwardedFromUserId: Number(message.forwardedFromUserId || 0) || null,
    reactions: serializeReactionsForUser(message, viewerId),
    editedAt: Number(message.editedAt || 0) || null,
    createdAt: Number(message.createdAt)
  };
}

function compactSerializedMessage(message) {
  return [
    Number(message.id),
    message.kind || "text",
    Number(message.chatId),
    Number(message.senderId || 0),
    Number(message.createdAt || 0),
    message.text ?? null,
    message.ciphertext ?? null,
    message.iv ?? null,
    message.wrappedKey ?? null,
    message.recipientId ?? null,
    message.isSeen ?? null,
    message.replyToMessageId ?? null,
    message.forwardedFromChatId ?? null,
    message.forwardedFromMessageId ?? null,
    message.forwardedFromUserId ?? null,
    message.reactions ?? [],
    message.editedAt ?? null,
    message.systemAction ?? null,
    message.plainPreview ?? null,
    message.clientTempId ?? null
  ];
}

function formatMessagesPageResult({ messages = [], hasMore = false, compact = false } = {}) {
  const firstId = Number(messages[0]?.id || 0);
  const lastId = Number(messages[messages.length - 1]?.id || 0);
  if (compact) {
    return {
      c: 1,
      h: hasMore ? 1 : 0,
      o: firstId,
      n: lastId,
      m: messages.map(compactSerializedMessage)
    };
  }
  return {
    hasMore,
    oldestId: firstId,
    newestId: lastId,
    messages
  };
}

function createMessagesAfterPage(chatId, viewerId, { limit = 20, afterId = 0, compact = false } = {}) {
  const normalizedLimit = Math.min(500, Math.max(1, Number(limit || 20)));
  const normalizedAfterId = Number(afterId || 0);
  if (!normalizedAfterId) return formatMessagesPageResult({ messages: [], hasMore: false, compact });

  if (isMessageStoreDbBacked()) {
    const chat = getChatById(chatId);
    let page = [];
    let rawRows = [];
    let cursor = normalizedAfterId;
    let safety = 0;
    while (page.length < normalizedLimit + 1 && safety < 5) {
      rawRows = storeDb.getMessagesForChat(chatId, {
        limit: Math.min(1000, Math.max(normalizedLimit + 1, normalizedLimit * 3)),
        afterId: cursor,
        direction: "asc"
      });
      if (!rawRows.length) break;
      const visible = chat?.type === "channel"
        ? rawRows.filter((message) => shouldExposeMessageInChat(chat, message))
        : rawRows;
      page.push(...visible);
      cursor = Number(rawRows[rawRows.length - 1]?.id || cursor);
      safety += 1;
      if (!cursor || rawRows.length < Math.min(1000, Math.max(normalizedLimit + 1, normalizedLimit * 3))) break;
    }
    const trimmed = page.slice(0, normalizedLimit);
    return formatMessagesPageResult({
      messages: trimmed.map((message) => serializeMessageForUser(message, viewerId)),
      hasMore: page.length > normalizedLimit,
      compact
    });
  }

  const rows = getVisibleMessagesForChat(chatId);
  let startIndex = rows.findIndex((message) => Number(message?.id || 0) > normalizedAfterId);
  if (startIndex < 0) startIndex = rows.length;
  const page = rows.slice(startIndex, startIndex + normalizedLimit);
  return formatMessagesPageResult({
    messages: page.map((message) => serializeMessageForUser(message, viewerId)),
    hasMore: startIndex + normalizedLimit < rows.length,
    compact
  });
}

function createMessagesPage(chatId, viewerId, { limit = 20, beforeId = 0, afterId = 0, compact = false } = {}) {
  const normalizedLimit = Math.min(500, Math.max(1, Number(limit || 20)));
  const normalizedBeforeId = Number(beforeId || 0);
  const normalizedAfterId = Number(afterId || 0);
  if (normalizedAfterId > 0) {
    return createMessagesAfterPage(chatId, viewerId, { limit: normalizedLimit, afterId: normalizedAfterId, compact });
  }
  if (isMessageStoreDbBacked()) {
    const chat = getChatById(chatId);
    let page = [];
    let rawRows = [];
    let cursor = normalizedBeforeId;
    let safety = 0;
    while (page.length < normalizedLimit && safety < 5) {
      rawRows = storeDb.getMessagesForChat(chatId, {
        limit: Math.min(1000, Math.max(normalizedLimit + 1, normalizedLimit * 3)),
        beforeId: cursor,
        direction: "desc"
      });
      if (!rawRows.length) break;
      const visible = chat?.type === "channel"
        ? rawRows.filter((message) => shouldExposeMessageInChat(chat, message))
        : rawRows;
      page.push(...visible);
      cursor = Number(rawRows[rawRows.length - 1]?.id || 0);
      safety += 1;
      if (!cursor || rawRows.length < Math.min(1000, Math.max(normalizedLimit + 1, normalizedLimit * 3))) break;
    }
    const trimmedDesc = page.slice(0, normalizedLimit);
    const serializedPage = trimmedDesc.reverse();
    const hasMore = Boolean(cursor && rawRows.length > trimmedDesc.length);
    const serialized = serializedPage.map((message) => serializeMessageForUser(message, viewerId));
    return formatMessagesPageResult({ messages: serialized, hasMore, compact });
  }
  const rows = getVisibleMessagesForChat(chatId);
  let endIndex = rows.length;
  if (normalizedBeforeId > 0) {
    let low = 0;
    let high = rows.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (Number(rows[middle]?.id || 0) < normalizedBeforeId) low = middle + 1;
      else high = middle;
    }
    endIndex = low;
  }

  const startIndex = Math.max(0, endIndex - normalizedLimit);
  const page = rows.slice(startIndex, endIndex);
  const hasMore = startIndex > 0;
  const serialized = page.map((message) => serializeMessageForUser(message, viewerId));
  return formatMessagesPageResult({ messages: serialized, hasMore, compact });
}

function serializeCallLogForUser(log, viewerId) {
  const chat = getChatById(log.chatId);
  const peer = getUserById(log.peerUserId);
  return {
    id: Number(log.id),
    userId: Number(viewerId),
    callId: String(log.callId),
    chatId: Number(log.chatId),
    peerUserId: Number(log.peerUserId),
    chatType: chat?.type || "private",
    chatTitle: chat ? getChatDisplayTitle(chat, viewerId) : null,
    callType: log.callType === "video" ? "video" : "audio",
    direction: log.direction === "incoming" ? "incoming" : "outgoing",
    status: String(log.status || "completed"),
    startedAt: Number(log.startedAt || Date.now()),
    connectedAt: Number(log.connectedAt || 0),
    endedAt: Number(log.endedAt || log.startedAt || Date.now()),
    durationSec: Number(log.durationSec || 0),
    membersCount: Array.isArray(chat?.members) ? chat.members.length : 0,
    peer: peer ? {
      id: Number(peer.id),
      login: peer.login,
      nickname: peer.nickname || null
    } : null
  };
}

function serializeChatMember(chat, memberId) {
  const user = getUserById(memberId);
  ensureChatMeta(chat);
  if (!user) return null;
  return {
    id: Number(user.id),
    login: user.login,
    nickname: user.nickname || null,
    emojiStatus: user.emojiStatus || null,
    systemBadges: Array.isArray(user.systemBadges) ? user.systemBadges : [],
    phoneVerified: Boolean(user.phoneVerified),
    emailVerified: Boolean(user.emailVerified),
    publicKeyJwk: user.publicKeyJwk,
    isOwner: Number(chat.ownerId || 0) === Number(user.id),
    isAdmin: isChatAdmin(chat, user.id)
  };
}

function isAdminUser(userId) {
  const user = getUserById(Number(userId));
  return Boolean(user && (Number(user.id) === 1 || user.role === "admin"));
}

function normalizePhone(value) {
  const raw = String(value || "").trim();
  const cleaned = raw.replace(/[^\d+]/g, "");
  if (!/^\+?\d{10,15}$/.test(cleaned)) return "";
  return cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
}

function normalizeEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return "";
  return email;
}

function createVerificationCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function normalizeSystemBadges(value, user = null) {
  const allowed = new Set(["beta", "verified", "confirmed", "supporter"]);
  const list = Array.isArray(value) ? value : [];
  const normalized = Array.from(new Set(list.map((item) => String(item || "").trim()).filter((item) => allowed.has(item))));
  if (normalized.includes("confirmed") && !(user?.phoneVerified && user?.emailVerified)) {
    return normalized.filter((item) => item !== "confirmed");
  }
  return normalized;
}

function normalizeAdPages(value) {
  const pages = Array.isArray(value) ? value : [];
  return pages
    .map((page) => ({
      imageDataUrl: sanitizeImageDataUrl(page?.imageDataUrl || page?.image_data_url),
      text: String(page?.text || "").trim().slice(0, 1200)
    }))
    .filter((page) => page.imageDataUrl)
    .slice(0, 24);
}

function serializeAd(ad, { admin = false } = {}) {
  if (!ad) return null;
  const row = {
    id: Number(ad.id),
    pages: (Array.isArray(ad.pages) ? ad.pages : []).map((page) => ({
      imageDataUrl: String(page.imageDataUrl || ""),
      text: String(page.text || "")
    })).filter((page) => page.imageDataUrl),
    linkUrl: sanitizeExternalUrl(ad.linkUrl),
    createdAt: Number(ad.createdAt || Date.now())
  };
  if (admin) {
    row.authorId = Number(ad.authorId || 0);
    row.authorLogin = getUserById(ad.authorId)?.login || null;
    row.active = ad.active !== false;
  }
  return row;
}

function getSeenAdIds(user) {
  if (!user) return new Set();
  if (!Array.isArray(user.seenAdIds)) user.seenAdIds = [];
  user.seenAdIds = user.seenAdIds.map((id) => Number(id)).filter(Boolean);
  return new Set(user.seenAdIds);
}

function getUserPrivacySettings(user) {
  if (!user) return normalizePrivacySettings();
  user.privacySettings = normalizePrivacySettings(user.privacySettings);
  return user.privacySettings;
}

function usersShareChat(userIdA, userIdB) {
  const a = Number(userIdA || 0);
  const b = Number(userIdB || 0);
  if (!a || !b || a === b) return a === b;
  if (areUsersFriends(a, b)) return true;
  ensureChatIndexes();
  const left = indexes.chatIdsByUserId.get(a);
  const right = indexes.chatIdsByUserId.get(b);
  if (!left || !right) return false;
  const [smaller, larger] = left.size < right.size ? [left, right] : [right, left];
  for (const chatId of smaller) {
    if (larger.has(chatId)) return true;
  }
  return false;
}

function canViewerSeePrivacyValue(user, viewerId, key) {
  const ownerId = Number(user?.id || 0);
  const normalizedViewerId = Number(viewerId || 0);
  if (ownerId && ownerId === normalizedViewerId) return true;
  const value = getUserPrivacySettings(user)[key] || DEFAULT_PRIVACY_SETTINGS[key] || "everyone";
  if (value === "everyone") return true;
  if (value === "contacts") return usersShareChat(ownerId, normalizedViewerId);
  return false;
}

const app = express();
app.set("trust proxy", true);
app.use(express.json({ limit: REQUEST_BODY_LIMIT }));

app.use((req, res, next) => {
  const origin = String(req.headers.origin || "").trim();
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Headers", [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "X-Scpgram-Device-Id",
    "X-Scpgram-Device-Name",
    "X-Scpgram-Platform"
  ].join(", "));
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Max-Age", "86400");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get("/api/health", (_req, res) => {
  const checks = {
    sqlite: checkSqliteHealth(),
    dataDir: checkWritableDirectory(path.dirname(DATA_PATH)),
    mediaDir: checkWritableDirectory(MEDIA_DIR),
    updateDir: { ok: fs.existsSync(UPDATE_DIR), path: UPDATE_DIR },
    clientUpdateDir: { ok: fs.existsSync(CLIENT_UPDATE_DIR), path: CLIENT_UPDATE_DIR }
  };
  const ok = Boolean(checks.sqlite.ok && checks.dataDir.ok && checks.mediaDir.ok);
  res.status(ok ? 200 : 503).json({
    ok,
    name: "ScpGram Core",
    version: SERVER_VERSION,
    coreOnly: SERVER_CORE_ONLY,
    checks
  });
});

function compareVersions(current = "0.0.0", latest = "0.0.0") {
  const normalize = (value) => String(value || "0")
    .split(/[.+-]/)
    .map((part) => Number.parseInt(part, 10))
    .map((part) => (Number.isFinite(part) ? part : 0));
  const a = normalize(current);
  const b = normalize(latest);
  const length = Math.max(a.length, b.length, 3);
  for (let index = 0; index < length; index += 1) {
    const left = a[index] || 0;
    const right = b[index] || 0;
    if (left > right) return 1;
    if (left < right) return -1;
  }
  return 0;
}

const updateFileInfoCache = new Map();
let desktopClientFilesManifestCache = null;

function getUpdateFileInfo(fileName = "") {
  const cleanName = path.basename(String(fileName || ""));
  if (!cleanName) return { fileName: "", available: false, size: 0, sha256: "" };
  const filePath = path.join(UPDATE_DIR, cleanName);
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return { fileName: cleanName, available: false, size: 0, sha256: "" };
    const cacheKey = filePath;
    const cacheTag = `${stat.size}:${Number(stat.mtimeMs || 0)}`;
    const cached = updateFileInfoCache.get(cacheKey);
    if (cached?.cacheTag === cacheTag) return cached.info;
    const info = { fileName: cleanName, available: true, size: stat.size, sha256: sha256File(filePath), filePath };
    updateFileInfoCache.set(cacheKey, { cacheTag, info });
    return info;
  } catch {
    return { fileName: cleanName, available: false, size: 0, sha256: "" };
  }
}

function getUpdateManifest(platform, currentVersion = "0.0.0") {
  const config = APP_UPDATE_DEFAULTS[platform];
  if (!config) return null;
  if (config.enabled === false) {
    return {
      platform,
      currentVersion: String(currentVersion || "0.0.0"),
      version: String(config.version || currentVersion || "0.0.0"),
      updateAvailable: false,
      required: false,
      minVersion: String(config.minVersion || ""),
      notes: "",
      fileName: "",
      available: false,
      size: 0,
      sha256: "",
      downloadUrl: ""
    };
  }
  const file = getUpdateFileInfo(config.fileName);
  const downloadUrl = config.downloadUrl || `${PUBLIC_BASE_URL}/downloads/${encodeURIComponent(file.fileName)}`;
  const minVersion = String(config.minVersion || "");
  const belowMinVersion = Boolean(minVersion && compareVersions(currentVersion, minVersion) < 0);
  return {
    platform,
    currentVersion: String(currentVersion || "0.0.0"),
    version: config.version,
    updateAvailable: compareVersions(currentVersion, config.version) < 0,
    required: Boolean(config.required || belowMinVersion),
    minVersion,
    notes: config.notes,
    fileName: file.fileName,
    available: file.available,
    size: file.size,
    sha256: file.sha256 || "",
    downloadUrl
  };
}

function safeUpdateRelativePath(value = "") {
  const raw = String(value || "").replace(/\\/g, "/").replace(/^\/+/, "");
  if (!raw || raw.includes("\0")) return "";
  const normalized = path.posix.normalize(raw);
  if (!normalized || normalized === "." || normalized.startsWith("../") || normalized === "..") return "";
  return normalized;
}

function safeUpdateFilePath(baseDir, relativePath) {
  const safeRelative = safeUpdateRelativePath(relativePath);
  if (!safeRelative) return null;
  const target = path.resolve(baseDir, ...safeRelative.split("/"));
  const relative = path.relative(baseDir, target);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return { safeRelative, target };
}

function walkFiles(rootDir, prefix = "") {
  let entries = [];
  try {
    for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const absolute = path.join(rootDir, entry.name);
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        entries = entries.concat(walkFiles(absolute, relative));
      } else if (entry.isFile() && !entry.name.endsWith(".map")) {
        entries.push({ absolute, relative: relative.replace(/\\/g, "/") });
      }
    }
  } catch {
    return [];
  }
  return entries;
}

function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function getDesktopClientFilesManifest() {
  const sourceFiles = walkFiles(CLIENT_UPDATE_DIR);
  const cacheTag = sourceFiles.map((file) => {
    try {
      const stat = fs.statSync(file.absolute);
      return `${file.relative}:${stat.size}:${Number(stat.mtimeMs || 0)}`;
    } catch {
      return `${file.relative}:missing`;
    }
  }).join("|");
  if (desktopClientFilesManifestCache?.version === CLIENT_FILES_VERSION && desktopClientFilesManifestCache.cacheTag === cacheTag) {
    return desktopClientFilesManifestCache.manifest;
  }

  const files = sourceFiles
    .map((file) => {
      const stat = fs.statSync(file.absolute);
      const encodedPath = file.relative.split("/").map((part) => encodeURIComponent(part)).join("/");
      return {
        path: file.relative,
        size: stat.size,
        sha256: sha256File(file.absolute),
        url: `${PUBLIC_BASE_URL}/downloads/client/${encodedPath}`
      };
    })
    .sort((a, b) => a.path.localeCompare(b.path));

  const manifest = {
    version: CLIENT_FILES_VERSION,
    available: files.length > 0,
    files
  };
  desktopClientFilesManifestCache = { version: CLIENT_FILES_VERSION, cacheTag, manifest };
  return manifest;
}

app.get("/api/app/update", (req, res) => {
  const platform = String(req.query?.platform || "").trim().toLowerCase();
  const version = String(req.query?.version || "0.0.0").trim();
  if (platform) {
    const manifest = getUpdateManifest(platform, version);
    if (!manifest) return res.status(404).json({ error: "UNKNOWN_PLATFORM" });
    return res.json({ ok: true, serverVersion: SERVER_VERSION, latest: manifest });
  }
  return res.json({
    ok: true,
    serverVersion: SERVER_VERSION,
    platforms: Object.fromEntries(
      Object.keys(APP_UPDATE_DEFAULTS).map((key) => [key, getUpdateManifest(key, version)])
    )
  });
});

app.get("/api/app/desktop/files", (_req, res) => {
  res.json({
    ok: true,
    platform: "desktop",
    client: getDesktopClientFilesManifest()
  });
});

app.get("/downloads/:fileName", (req, res) => {
  const requestedName = path.basename(String(req.params.fileName || ""));
  const allowedNames = new Set(Object.values(APP_UPDATE_DEFAULTS)
    .filter((item) => item.enabled !== false)
    .map((item) => path.basename(item.fileName)));
  if (!requestedName || !allowedNames.has(requestedName)) return res.sendStatus(404);
  const file = getUpdateFileInfo(requestedName);
  if (!file.available || !file.filePath) return res.sendStatus(404);
  res.download(file.filePath, requestedName);
});

app.get("/downloads/client/*", (req, res) => {
  const requested = safeUpdateFilePath(CLIENT_UPDATE_DIR, req.params[0] || "");
  if (!requested) return res.sendStatus(404);
  try {
    const stat = fs.statSync(requested.target);
    if (!stat.isFile()) return res.sendStatus(404);
  } catch {
    return res.sendStatus(404);
  }
  res.sendFile(requested.target);
});

function htmlEscape(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildAppOpenUrl(pathname = "/", search = "") {
  const pathPart = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const query = new URLSearchParams({
    server: PUBLIC_BASE_URL,
    path: pathPart
  });
  const cleanSearch = String(search || "").replace(/^\?/, "");
  if (cleanSearch) query.set("query", cleanSearch);
  return `${APP_SCHEME}://open?${query.toString()}`;
}

function sendAppRedirectPage(req, res, title = "ScpGram") {
  const appUrl = buildAppOpenUrl(req.path || "/", req.url.includes("?") ? req.url.split("?").slice(1).join("?") : "");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.send(`<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${htmlEscape(title)}</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #17130d; color: #f4ead8; font-family: system-ui, sans-serif; }
    main { width: min(420px, calc(100vw - 32px)); padding: 28px; border: 1px solid #6d5530; border-radius: 28px; background: #2b2116; box-shadow: 0 24px 80px rgba(0,0,0,.45); }
    h1 { margin: 0 0 12px; font-size: 28px; }
    p { color: #b9aa96; line-height: 1.45; }
    a { display: inline-flex; justify-content: center; width: 100%; margin-top: 16px; padding: 14px 18px; border-radius: 16px; background: #f0b45a; color: #19130b; font-weight: 800; text-decoration: none; }
    code { word-break: break-all; color: #f0b45a; }
  </style>
</head>
<body>
  <main>
    <h1>Открываем ScpGram</h1>
    <p>Если приложение не открылось автоматически, нажмите кнопку ниже.</p>
    <a href="${htmlEscape(appUrl)}">Открыть в приложении</a>
    <p><small>Сервер: <code>${htmlEscape(PUBLIC_BASE_URL)}</code></small></p>
  </main>
  <script>
    setTimeout(() => { location.href = ${JSON.stringify(appUrl)}; }, 250);
  </script>
</body>
</html>`);
}

app.get("/join/:slug", (req, res) => sendAppRedirectPage(req, res, "ScpGram invite"));
app.get("/profile/:id", (req, res) => sendAppRedirectPage(req, res, "ScpGram profile"));

app.use((req, res, next) => {
  const json = res.json.bind(res);
  res.json = (payload) => {
    const acceptEncoding = String(req.headers["accept-encoding"] || "");
    const canBrotli = /\bbr\b/.test(acceptEncoding);
    const canGzip = /\bgzip\b/.test(acceptEncoding);
    if ((!canBrotli && !canGzip) || req.method === "HEAD") return json(payload);

    const jsonText = JSON.stringify(payload);
    if (typeof jsonText !== "string") return json(payload);
    const body = Buffer.from(jsonText);
    if (body.length < JSON_COMPRESSION_MIN_BYTES) return json(payload);

    const encoding = canBrotli ? "br" : "gzip";
    const compressed = canBrotli
      ? zlib.brotliCompressSync(body, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 1 }
      })
      : zlib.gzipSync(body, { level: 1 });

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Encoding", encoding);
    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader("Content-Length", String(compressed.length));
    return res.send(compressed);
  };
  next();
});

app.post("/api/register", rateLimitMiddleware("register", {
  max: REGISTER_RATE_LIMIT_MAX,
  windowMs: RATE_LIMIT_WINDOW_MS
}, (req) => `${getRequestIp(req)}:${normalizeLogin(req.body?.login) || "unknown"}`), (req, res) => {
  const login = normalizeLogin(req.body?.login);
  const password = String(req.body?.password || "");
  const publicKeyJwk = req.body?.publicKeyJwk;
  const encryptedPrivateKey = req.body?.encryptedPrivateKey;

  if (!validateLogin(login)) return res.status(400).json({ error: "LOGIN_INVALID" });
  if (password.length < 6) return res.status(400).json({ error: "PASSWORD_SHORT" });
  if (!publicKeyJwk || !encryptedPrivateKey) {
    return res.status(400).json({ error: "KEYS_REQUIRED" });
  }
  if (getUserByLogin(login)) {
    return res.status(409).json({ error: "LOGIN_TAKEN" });
  }

  const user = {
    id: nextId("user"),
    login,
    passwordHash: hashPassword(password),
    publicKeyJwk,
    encryptedPrivateKey,
    nickname: null,
    tag: null,
    wallpaperUrl: null,
    themeJson: null,
    avatarDataUrl: null,
    bio: null,
    musicUrl: null,
    musicTitle: null,
    musicArtist: null,
    musicCoverDataUrl: null,
    musicSourceId: null,
    musicPlaylist: [],
    personalChannel: null,
    birthDate: null,
    emojiStatus: null,
    emojiStatusCustom: null,
    systemBadges: [],
    seenAdIds: [],
    phoneVerified: false,
    emailVerified: false,
    privacySettings: normalizePrivacySettings(),
    createdAt: Date.now()
  };

  store.users.push(user);
  ensureOfficialChat(user.id);
  ensureSavedMessagesChat(user.id);
  const session = createSessionForUser(user.id, req);
  saveStore();

  res.json({
    token: signToken(user.id, session.id),
    session: serializeSession(session, session.id),
    user: serializeUserPrivateProfile(user)
  });
});

app.post("/api/login", rateLimitMiddleware("login", {
  max: AUTH_RATE_LIMIT_MAX,
  windowMs: RATE_LIMIT_WINDOW_MS
}, (req) => `${getRequestIp(req)}:${normalizeLogin(req.body?.login) || "unknown"}`), (req, res) => {
  const login = normalizeLogin(req.body?.login);
  const password = String(req.body?.password || "");
  const user = getUserByLogin(login);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: "BAD_CREDENTIALS" });
  }
  const session = createSessionForUser(user.id, req);

  res.json({
    token: signToken(user.id, session.id),
    session: serializeSession(session, session.id),
    user: serializeUserPrivateProfile(user)
  });
});

app.get("/api/bootstrap", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  const chatCountBefore = store.chats.length;
  ensureFriendshipsForPrivateChats();
  ensureOfficialChat(req.user.id);
  ensureSavedMessagesChat(req.user.id);
  if (store.chats.length !== chatCountBefore) saveStore();

  const users = store.users
    .filter((user) => Number(user.id) !== Number(req.user.id))
    .sort((a, b) => a.login.localeCompare(b.login))
    .map((user) => serializeUserPublicProfile(user, req.user.id));

  const chats = store.chats
    .filter((chat) => isChatMember(chat.id, req.user.id))
    .map((chat) => getChatPreviewForUser(chat.id, req.user.id))
    .filter(Boolean)
    .sort((a, b) => Number(b.lastMessageAt) - Number(a.lastMessageAt));

  res.json({
    me: serializeUserPrivateProfile(me),
    users,
    chats,
    activeCalls: getActiveCallSessionsForUser(req.user.id)
  });
});

app.get("/api/sticker-packs", auth, (req, res) => {
  res.json({
    ok: true,
    packs: getStickerPacksForUser(req.user.id).map(serializeStickerPackMeta)
  });
});

app.get("/api/sticker-packs/:packId", auth, (req, res) => {
  const pack = getStickerPackById(req.params.packId, req.user.id);
  if (!pack) return res.status(404).json({ error: "STICKER_PACK_NOT_FOUND" });
  res.json({
    ok: true,
    pack: serializeStickerPackFull(pack)
  });
});

app.post("/api/sticker-packs", auth, (req, res) => {
  const pack = upsertStickerPackForUser(req.user.id, req.body?.pack || req.body || {});
  if (!pack) return res.status(400).json({ error: "BAD_STICKER_PACK" });
  saveStore();
  res.json({
    ok: true,
    pack: serializeStickerPackMeta(pack)
  });
});

app.post("/api/sticker-packs/import", auth, (req, res) => {
  const pack = upsertStickerPackForUser(req.user.id, req.body?.pack || req.body || {});
  if (!pack) return res.status(400).json({ error: "BAD_STICKER_PACK" });
  saveStore();
  res.json({
    ok: true,
    pack: serializeStickerPackMeta(pack)
  });
});

app.delete("/api/sticker-packs/:packId", auth, (req, res) => {
  const deleted = deleteStickerPackForUser(req.user.id, req.params.packId);
  if (deleted) saveStore();
  res.json({
    ok: true,
    deleted
  });
});

app.get("/api/push/vapid-public-key", auth, (_req, res) => {
  ensureVapidKeys();
  res.json({ publicKey: store.settings.vapidKeys.publicKey });
});

app.post("/api/push/action", (req, res) => {
  const token = String(req.body?.token || req.body?.actionToken || "").trim();
  const action = String(req.body?.action || "").trim();
  const replyText = String(req.body?.replyText || req.body?.reply || "").trim().slice(0, 1000);
  let decoded = null;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "BAD_PUSH_ACTION_TOKEN" });
  }
  if (!decoded || decoded.scope !== "push-action") {
    return res.status(401).json({ error: "BAD_PUSH_ACTION_SCOPE" });
  }
  const userId = Number(decoded.userId || 0);
  const chatId = Number(decoded.chatId || 0);
  const messageId = Number(decoded.messageId || 0);
  if (!userId || !chatId) return res.status(400).json({ error: "BAD_PUSH_ACTION" });

  if (action === "mark-read") {
    const result = applyPushMarkRead(userId, chatId, messageId);
    if (!result) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
    return res.json({
      ok: true,
      chatId,
      messageId,
      lastReadMessageId: result.lastReadMessageId
    });
  }

  if (action === "reply") {
    return res.json({
      ok: true,
      needsClient: true,
      chatId,
      messageId,
      replyText
    });
  }

  return res.status(400).json({ error: "UNKNOWN_PUSH_ACTION" });
});

app.get("/api/firebase/config", auth, (_req, res) => {
  res.json({
    enabled: isFirebaseClientConfigured(),
    config: getFirebaseClientConfig()
  });
});

app.get("/api/music/tidal/stream/:id", async (req, res) => {
  try {
    const streamUrl = await resolveTidalStreamUrl(req.params.id, String(req.query?.quality || TIDAL_AUDIO_QUALITY));
    res.redirect(302, streamUrl);
  } catch (error) {
    res.status(502).json({ error: "TIDAL_STREAM_FAILED", detail: String(error?.message || error) });
  }
});

app.get("/api/music/search", auth, async (req, res) => {
  const query = String(req.query?.q || req.query?.query || "").trim().slice(0, 80);
  const limit = Math.max(1, Math.min(40, Number(req.query?.limit || 24)));
  const country = String(req.query?.country || "US").trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2) || "US";
  if (!query) return res.json({ ok: true, tracks: [] });
  const result = await searchMusicTracksAcrossProviders(query, limit, country);
  if (result.tracks.length || result.providers.some((provider) => provider.ok)) {
    res.json({ ok: true, provider: "tidal", providers: result.providers, tracks: result.tracks });
  } else {
    const error = result.settled.find((item) => item.status === "rejected")?.reason;
    res.json({
      ok: true,
      provider: "tidal",
      providers: result.providers,
      tracks: [],
      warning: "MUSIC_SEARCH_TEMPORARILY_UNAVAILABLE",
      detail: String(error?.message || error || "")
    });
  }
});

app.get("/api/music/artists/search", auth, async (req, res) => {
  const query = String(req.query?.q || req.query?.query || "").trim().slice(0, 80);
  const limit = Math.max(1, Math.min(30, Number(req.query?.limit || 16)));
  const country = String(req.query?.country || "US").trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2) || "US";
  if (!query) return res.json({ ok: true, artists: [] });
  const result = await searchMusicArtistsAcrossProviders(query, limit, country);
  if (result.artists.length || result.providers.some((provider) => provider.ok)) {
    res.json({ ok: true, provider: "tidal", providers: result.providers, artists: result.artists });
  } else {
    const error = result.settled.find((item) => item.status === "rejected")?.reason;
    res.json({
      ok: true,
      provider: "tidal",
      providers: result.providers,
      artists: [],
      warning: "MUSIC_ARTIST_SEARCH_TEMPORARILY_UNAVAILABLE",
      detail: String(error?.message || error || "")
    });
  }
});

app.get("/api/music/artist/profile", auth, async (req, res) => {
  const artist = String(req.query?.artist || req.query?.name || "").trim().slice(0, 120);
  const limit = Math.max(1, Math.min(36, Number(req.query?.limit || 24)));
  const country = String(req.query?.country || "US").trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2) || "US";
  if (!artist) return res.status(400).json({ error: "ARTIST_REQUIRED" });
  const [artistResult, trackResult] = await Promise.allSettled([
    searchMusicArtistsAcrossProviders(artist, 8, country),
    searchMusicTracksAcrossProviders(artist, limit, country)
  ]);
  const artists = artistResult.status === "fulfilled" ? artistResult.value.artists : [];
  const tracks = trackResult.status === "fulfilled" ? trackResult.value.tracks : [];
  const relatedArtists = Array.from(new Set(tracks
    .flatMap((track) => splitMusicArtistNames(track.artist))
    .filter((name) => normalizeMusicComparableText(name) !== normalizeMusicComparableText(artist))
  )).slice(0, 16);
  res.json({
    ok: true,
    artist: artists[0] || normalizeMusicArtistRecord({ source: "search", id: artist, name: artist }, "search"),
    artists,
    relatedArtists,
    tracks
  });
});

app.get("/api/music/artist/radio", auth, async (req, res) => {
  const rawArtists = String(req.query?.artists || req.query?.artist || "").slice(0, 800);
  const artists = rawArtists.split(",").map((item) => item.trim()).filter(Boolean);
  const limit = Math.max(1, Math.min(50, Number(req.query?.limit || 32)));
  const country = String(req.query?.country || "US").trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2) || "US";
  const result = await buildMusicArtistRadio(artists, limit, country);
  res.json({ ok: true, ...result });
});

app.get("/api/music/lyrics", auth, async (req, res) => {
  const artist = String(req.query?.artist || "").trim().slice(0, 120);
  const track = String(req.query?.track || req.query?.title || "").trim().slice(0, 120);
  const album = String(req.query?.album || "").trim().slice(0, 160);
  const duration = Math.max(0, Math.round(Number(req.query?.duration || 0)));
  if (!artist || !track) return res.json({ ok: true, syncedLyrics: "", plainLyrics: "" });
  try {
    const url = new URL("https://lrclib.net/api/get");
    url.searchParams.set("artist_name", artist);
    url.searchParams.set("track_name", track);
    if (album) url.searchParams.set("album_name", album);
    if (duration) url.searchParams.set("duration", String(duration));
    const payload = await fetchJsonUrl(url.href, 9000);
    res.json({
      ok: true,
      provider: "lrclib",
      syncedLyrics: String(payload.syncedLyrics || ""),
      plainLyrics: String(payload.plainLyrics || ""),
      instrumental: Boolean(payload.instrumental)
    });
  } catch {
    res.json({ ok: true, provider: "lrclib", syncedLyrics: "", plainLyrics: "" });
  }
});

app.post("/api/push/subscribe", auth, (req, res) => {
  const record = savePushSubscription(req.user.id, req.body?.subscription);
  if (!record) return res.status(400).json({ error: "SUBSCRIPTION_INVALID" });
  res.json({ ok: true, status: getPushStatusForUser(req.user.id) });
});

app.delete("/api/push/subscribe", auth, (req, res) => {
  removePushSubscription(req.body?.endpoint);
  res.json({ ok: true, status: getPushStatusForUser(req.user.id) });
});

app.get("/api/push/status", auth, (req, res) => {
  res.json(getPushStatusForUser(req.user.id));
});

app.post("/api/push/fcm/register", auth, (req, res) => {
  const record = saveFcmToken(req.user.id, req.body?.token, {
    platform: req.body?.platform || "android",
    deviceId: req.body?.deviceId || ""
  });
  if (!record) return res.status(400).json({ error: "FCM_TOKEN_INVALID" });
  res.json({ ok: true, status: getPushStatusForUser(req.user.id) });
});

app.delete("/api/push/fcm/register", auth, (req, res) => {
  removeFcmToken(req.body?.token);
  res.json({ ok: true, status: getPushStatusForUser(req.user.id) });
});

app.post("/api/push/test", auth, async (req, res) => {
  const status = getPushStatusForUser(req.user.id);
  if (!status.subscriptionCount && !status.fcmTokenCount) return res.status(400).json({ error: "PUSH_NOT_SUBSCRIBED", status });
  if (!status.subscriptionCount && status.fcmTokenCount && !status.firebaseConfigured) {
    return res.status(400).json({ error: "FIREBASE_NOT_CONFIGURED", status });
  }
  const result = await sendPushToUser(req.user.id, {
    title: "ScpGram",
    body: "Тестовое push-уведомление работает.",
    tag: `scpgram-test-${Number(req.user.id)}`,
    data: { url: "/" }
  }, { force: true });
  if (!status.subscriptionCount && status.fcmTokenCount && result?.fcm?.sent < 1) {
    return res.status(502).json({ error: "FCM_SEND_FAILED", status, result });
  }
  res.json({ ok: true, status, result });
});

app.get("/api/users/me", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  res.json(serializeUserPrivateProfile(me));
});

app.get("/api/users/me/profile", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  res.json(serializeUserPrivateProfile(me));
});

app.put("/api/users/me/profile", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });

  me.nickname = String(req.body?.nickname || "").trim().slice(0, 40) || null;
  me.tag = String(req.body?.tag || "").trim().replace(/^@/, "").slice(0, 24) || null;
  me.wallpaperUrl = sanitizeProfileWallpaperUrl(req.body?.wallpaper_url);
  me.bio = String(req.body?.bio || "").trim().slice(0, 120) || null;
  me.musicUrl = isEncryptedProfileMusicValue(req.body?.music_url)
    ? null
    : sanitizeProfileMusicUrl(req.body?.music_url);
  me.musicTitle = String(req.body?.music_title || "").trim().slice(0, 80) || null;
  me.musicArtist = String(req.body?.music_artist || "").trim().slice(0, 80) || null;
  me.musicCoverDataUrl = sanitizeProfileMusicCoverDataUrl(req.body?.music_cover_data_url);
  me.musicSourceId = String(req.body?.music_source_id || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 180) || null;
  me.musicPlaylist = sanitizeProfileMusicPlaylist(req.body?.music_playlist);
  if (!me.musicUrl) {
    me.musicTitle = null;
    me.musicArtist = null;
    me.musicCoverDataUrl = null;
    me.musicSourceId = null;
  }
  me.personalChannel = String(req.body?.personal_channel || "").trim().replace(/^@/, "").slice(0, 64) || null;
  me.emojiStatus = String(req.body?.emoji_status || "").trim().slice(0, 64) || null;
  me.emojiStatusCustom = sanitizeEmojiStatusCustom(req.body?.emoji_status_custom) || null;
  const birthDate = String(req.body?.birth_date || "").trim();
  me.birthDate = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? birthDate : null;
  if ("avatar_data_url" in (req.body || {})) {
    me.avatarDataUrl = sanitizeAvatarDataUrl(req.body?.avatar_data_url);
  }
  me.themeJson = req.body?.theme_json && typeof req.body.theme_json === "object"
    ? req.body.theme_json
    : null;

  saveStore();
  res.json({ ok: true, profile: serializeUserPrivateProfile(me) });
});

app.get("/api/users/me/privacy", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  res.json({ privacySettings: getUserPrivacySettings(me), profile: serializeUserPrivateProfile(me) });
});

app.put("/api/users/me/privacy", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  me.privacySettings = normalizePrivacySettings(req.body?.privacySettings || req.body?.privacy_settings || {});
  saveStore();
  res.json({ ok: true, privacySettings: getUserPrivacySettings(me), profile: serializeUserPrivateProfile(me) });
});

app.get("/api/users/me/devices", auth, (req, res) => {
  const currentSessionId = String(req.user?.sid || "");
  const sessions = (store.sessions || [])
    .filter((session) => Number(session.userId || 0) === Number(req.user.id) && !session.revokedAt)
    .sort((a, b) => Number(b.lastSeenAt || b.createdAt || 0) - Number(a.lastSeenAt || a.createdAt || 0))
    .map((session) => serializeSession(session, currentSessionId));
  res.json({
    sessions,
    currentSessionId,
    legacyToken: !currentSessionId
  });
});

app.delete("/api/users/me/devices/:sessionId", auth, (req, res) => {
  const sessionId = String(req.params.sessionId || "");
  const session = findSessionById(sessionId);
  if (!session || Number(session.userId || 0) !== Number(req.user.id) || session.revokedAt) {
    return res.status(404).json({ error: "SESSION_NOT_FOUND" });
  }
  session.revokedAt = Date.now();
  store.fcmTokens = (store.fcmTokens || []).filter((token) =>
    Number(token.userId || 0) !== Number(req.user.id) || String(token.deviceId || "") !== String(session.deviceId || "")
  );
  saveStore();
  res.json({ ok: true, revokedSessionId: sessionId, currentRevoked: String(req.user?.sid || "") === sessionId });
});

// Revoke every active session of this account except the current one.
app.post("/api/users/me/devices/revoke-others", auth, (req, res) => {
  const currentSessionId = String(req.user?.sid || "");
  const revokedSessionIds = [];
  const revokedDeviceIds = new Set();

  for (const session of store.sessions || []) {
    if (Number(session.userId || 0) !== Number(req.user.id)) continue;
    if (session.revokedAt) continue;
    if (currentSessionId && String(session.id) === currentSessionId) continue;
    session.revokedAt = Date.now();
    revokedSessionIds.push(String(session.id));
    if (session.deviceId) revokedDeviceIds.add(String(session.deviceId));
  }

  if (revokedDeviceIds.size) {
    store.fcmTokens = (store.fcmTokens || []).filter((token) =>
      Number(token.userId || 0) !== Number(req.user.id) || !revokedDeviceIds.has(String(token.deviceId || ""))
    );
  }
  saveStore();

  // Drop live sockets that belonged to the revoked sessions so they
  // disconnect immediately instead of on their next request.
  let closedSockets = 0;
  try {
    for (const ws of wss.clients) {
      if (Number(ws.userId || 0) !== Number(req.user.id)) continue;
      if (currentSessionId && String(ws.sessionId || "") === currentSessionId) continue;
      try { sendSocket(ws, { type: "session_revoked" }); } catch {}
      try { ws.close(4401, "SESSION_REVOKED"); closedSockets += 1; } catch { try { ws.terminate(); } catch {} }
    }
  } catch {}

  res.json({ ok: true, revokedCount: revokedSessionIds.length, closedSockets });
});

app.post("/api/friends/request", auth, (req, res) => {
  const targetUserId = Number(req.body?.userId || 0);
  const result = createOrGetFriendRequest(req.user.id, targetUserId);
  if (result.error) return res.status(400).json({ error: result.error });
  const target = getUserById(targetUserId);
  res.json({
    ok: true,
    status: result.status,
    request: serializeFriendRequest(result.request, req.user.id),
    user: target ? serializeUserPublicProfile(target, req.user.id) : null
  });
});

app.post("/api/friends/requests/:requestId/accept", auth, (req, res) => {
  const requestId = Number(req.params.requestId || 0);
  ensureFriendRequestIndexes();
  const request = indexes.friendRequestById.get(requestId) || null;
  if (!request) return res.status(404).json({ error: "FRIEND_REQUEST_NOT_FOUND" });
  if (Number(request.toUserId) !== Number(req.user.id)) return res.status(403).json({ error: "NOT_FRIEND_REQUEST_RECIPIENT" });
  if (String(request.status || "pending") !== "pending") return res.status(400).json({ error: "FRIEND_REQUEST_CLOSED" });

  request.status = "accepted";
  request.respondedAt = Date.now();
  const { chat } = ensurePrivateChatForFriends(request.fromUserId, request.toUserId);
  syncFriendRequestMessage(request);
  createOfficialMessage(request.fromUserId, {
    text: `${getFriendRequestActorName(request.toUserId)} принял вашу заявку. Личный чат создан.`,
    ref: `friend-request:${request.id}:accepted`
  });
  saveStore();

  for (const memberId of chat?.members || []) {
    sendToUser(memberId, { type: "chat_created", chat: getChatPreviewForUser(chat.id, memberId) });
  }
  emitFriendProfileUpdates(request.fromUserId, request.toUserId);

  res.json({
    ok: true,
    request: serializeFriendRequest(request, req.user.id),
    chat: chat ? getChatPreviewForUser(chat.id, req.user.id) : null,
    user: serializeUserPublicProfile(getUserById(request.fromUserId), req.user.id)
  });
});

app.post("/api/friends/requests/:requestId/decline", auth, (req, res) => {
  const requestId = Number(req.params.requestId || 0);
  ensureFriendRequestIndexes();
  const request = indexes.friendRequestById.get(requestId) || null;
  if (!request) return res.status(404).json({ error: "FRIEND_REQUEST_NOT_FOUND" });
  if (Number(request.toUserId) !== Number(req.user.id)) return res.status(403).json({ error: "NOT_FRIEND_REQUEST_RECIPIENT" });
  if (String(request.status || "pending") !== "pending") return res.status(400).json({ error: "FRIEND_REQUEST_CLOSED" });

  request.status = "declined";
  request.respondedAt = Date.now();
  syncFriendRequestMessage(request);
  createOfficialMessage(request.fromUserId, {
    text: `${getFriendRequestActorName(request.toUserId)} отклонил вашу заявку в друзья.`,
    ref: `friend-request:${request.id}:declined`
  });
  saveStore();
  emitFriendProfileUpdates(request.fromUserId, request.toUserId);

  res.json({
    ok: true,
    request: serializeFriendRequest(request, req.user.id),
    user: serializeUserPublicProfile(getUserById(request.fromUserId), req.user.id)
  });
});

app.post("/api/users/me/verification/request", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  const type = String(req.body?.type || "").trim();
  const value = type === "phone"
    ? normalizePhone(req.body?.value)
    : type === "email"
      ? normalizeEmail(req.body?.value)
      : "";
  if (!value) return res.status(400).json({ error: type === "phone" ? "PHONE_INVALID" : "EMAIL_INVALID" });

  const code = createVerificationCode();
  if (!me.verificationCodes || typeof me.verificationCodes !== "object") me.verificationCodes = {};
  me.verificationCodes[type] = {
    code,
    value,
    expiresAt: Date.now() + 10 * 60 * 1000
  };
  if (type === "phone") {
    me.phone = value;
    me.phoneVerified = false;
    me.systemBadges = normalizeSystemBadges(me.systemBadges, me);
  }
  if (type === "email") {
    me.email = value;
    me.emailVerified = false;
    me.systemBadges = normalizeSystemBadges(me.systemBadges, me);
  }
  createOfficialMessage(me.id, {
    text: `Код подтверждения ${type === "phone" ? "телефона" : "почты"}: ${code}. Он действует 10 минут.`
  });
  saveStore();

  res.json({
    ok: true,
    type,
    target: value,
    expiresAt: me.verificationCodes[type].expiresAt,
    devCode: code,
    profile: serializeUserPrivateProfile(me)
  });
});

app.post("/api/users/me/verification/confirm", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  const type = String(req.body?.type || "").trim();
  const code = String(req.body?.code || "").trim();
  const record = me.verificationCodes?.[type] || null;
  if (!record || !record.code || Number(record.expiresAt || 0) < Date.now()) return res.status(400).json({ error: "CODE_EXPIRED" });
  if (String(record.code) !== code) return res.status(400).json({ error: "CODE_INVALID" });

  if (type === "phone") {
    me.phone = normalizePhone(record.value);
    me.phoneVerified = Boolean(me.phone);
  } else if (type === "email") {
    me.email = normalizeEmail(record.value);
    me.emailVerified = Boolean(me.email);
  } else {
    return res.status(400).json({ error: "TYPE_INVALID" });
  }
  delete me.verificationCodes[type];
  me.systemBadges = normalizeSystemBadges(me.systemBadges, me);
  saveStore();
  sendToUser(me.id, {
    type: "profile_updated",
    profile: serializeUserPublicProfile(me, me.id)
  });
  res.json({ ok: true, type, profile: serializeUserPrivateProfile(me) });
});

app.post("/api/users/me/firebase/verify", auth, async (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  const type = String(req.body?.type || "").trim();
  if (type !== "phone" && type !== "email" && type !== "all") return res.status(400).json({ error: "TYPE_INVALID" });

  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(req.body?.idToken);
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: error.message || "FIREBASE_TOKEN_INVALID" });
  }

  let changed = false;
  if (type === "phone" || type === "all") {
    const phone = normalizePhone(decoded.phone_number || decoded.phoneNumber || "");
    if (!phone) return res.status(400).json({ error: "FIREBASE_PHONE_MISSING" });
    me.phone = phone;
    me.phoneVerified = true;
    changed = true;
  }
  if (type === "email" || type === "all") {
    const email = normalizeEmail(decoded.email || "");
    if (!email) return res.status(400).json({ error: "FIREBASE_EMAIL_MISSING" });
    if (!decoded.email_verified) return res.status(400).json({ error: "FIREBASE_EMAIL_NOT_VERIFIED" });
    me.email = email;
    me.emailVerified = true;
    changed = true;
  }
  if (!changed) return res.status(400).json({ error: "TYPE_INVALID" });

  if (me.verificationCodes && typeof me.verificationCodes === "object") {
    if (type === "phone" || type === "all") delete me.verificationCodes.phone;
    if (type === "email" || type === "all") delete me.verificationCodes.email;
  }
  me.systemBadges = normalizeSystemBadges(me.systemBadges, me);
  saveStore();
  sendToUser(me.id, {
    type: "profile_updated",
    profile: serializeUserPublicProfile(me, me.id)
  });
  res.json({ ok: true, type, firebaseUid: decoded.uid || decoded.sub || null, profile: serializeUserPrivateProfile(me) });
});

app.put("/api/admin/users/:userId/system-statuses", auth, (req, res) => {
  const user = getUserById(Number(req.params.userId));
  if (!user) return res.status(404).json({ error: "USER_NOT_FOUND" });
  const chatId = Number(req.body?.chat_id || 0);
  if (!isAdminUser(req.user.id)) {
    const chat = chatId ? getChatById(chatId) : null;
    if (!chat || !canManageGroupSettings(chat, req.user.id)) return res.status(403).json({ error: "ADMIN_ONLY" });
    if (!isChatMember(chat.id, user.id)) return res.status(403).json({ error: "USER_NOT_IN_CHAT" });
  }
  user.phoneVerified = Boolean(req.body?.phone_verified ?? user.phoneVerified);
  user.emailVerified = Boolean(req.body?.email_verified ?? user.emailVerified);
  user.systemBadges = normalizeSystemBadges(req.body?.system_badges, user);
  saveStore();
  sendToUser(user.id, {
    type: "profile_updated",
    profile: serializeUserPublicProfile(user, user.id)
  });
  res.json({ ok: true, profile: serializeUserPublicProfile(user, req.user.id) });
});

app.get("/api/ads/pending", auth, (req, res) => {
  const seen = getSeenAdIds(req.user);
  const ad = [...(store.ads || [])]
    .filter((item) => item.active !== false && !seen.has(Number(item.id)))
    .sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0))[0] || null;
  res.json({ ad: ad ? serializeAd(ad) : null });
});

app.post("/api/ads/:adId/seen", auth, (req, res) => {
  const adId = Number(req.params.adId || 0);
  const ad = (store.ads || []).find((item) => Number(item.id) === adId);
  if (!ad) return res.status(404).json({ error: "AD_NOT_FOUND" });
  const seen = getSeenAdIds(req.user);
  if (!seen.has(adId)) {
    req.user.seenAdIds.push(adId);
    saveStore();
  }
  res.json({ ok: true });
});

app.get("/api/admin/ads", auth, (req, res) => {
  if (!isAdminUser(req.user.id)) return res.status(403).json({ error: "ADMIN_ONLY" });
  const ads = [...(store.ads || [])]
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
    .map((ad) => serializeAd(ad, { admin: true }));
  res.json({ ads });
});

app.post("/api/admin/ads", auth, (req, res) => {
  if (!isAdminUser(req.user.id)) return res.status(403).json({ error: "ADMIN_ONLY" });
  const pages = normalizeAdPages(req.body?.pages);
  if (!pages.length) return res.status(400).json({ error: "AD_PAGES_REQUIRED" });
  const ad = {
    id: nextId("ad"),
    pages,
    linkUrl: sanitizeExternalUrl(req.body?.link_url || req.body?.linkUrl),
    authorId: Number(req.user.id),
    active: true,
    createdAt: Date.now()
  };
  if (!Array.isArray(store.ads)) store.ads = [];
  store.ads.push(ad);
  saveStore();
  res.json({ ok: true, ad: serializeAd(ad, { admin: true }) });
});

app.delete("/api/admin/ads/:adId", auth, (req, res) => {
  if (!isAdminUser(req.user.id)) return res.status(403).json({ error: "ADMIN_ONLY" });
  const adId = Number(req.params.adId || 0);
  const ad = (store.ads || []).find((item) => Number(item.id) === adId);
  if (!ad) return res.status(404).json({ error: "AD_NOT_FOUND" });
  ad.active = false;
  saveStore();
  res.json({ ok: true, ad: serializeAd(ad, { admin: true }) });
});

app.get("/api/users/:userId/profile", auth, (req, res) => {
  const user = getUserById(Number(req.params.userId));
  if (!user) return res.status(404).json({ error: "USER_NOT_FOUND" });
  res.json(serializeUserPublicProfile(user, req.user.id));
});

app.get("/api/users/:userId/profile/posts", auth, (req, res) => {
  const user = getUserById(Number(req.params.userId));
  if (!user) return res.status(404).json({ error: "USER_NOT_FOUND" });
  const ownerId = Number(user.id);
  const visible = ownerId === Number(req.user.id) || canViewerSeePrivacyValue(user, req.user.id, "profileVisibility");
  res.json({
    ok: true,
    canPost: ownerId === Number(req.user.id),
    posts: visible ? getProfilePostsForUser(ownerId, req.user.id, 120) : []
  });
});

app.get("/api/feed/profile-posts", auth, (req, res) => {
  const limit = Math.max(1, Math.min(100, Number(req.query.limit || 60)));
  const viewerId = Number(req.user.id);
  const posts = getProfilePosts()
    .filter((post) => {
      const owner = getUserById(Number(post.authorId || 0));
      return owner && (Number(owner.id) === viewerId || canViewerSeePrivacyValue(owner, viewerId, "profileVisibility"));
    })
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
    .slice(0, limit)
    .map((post) => {
      const author = getUserById(Number(post.authorId || 0));
      return {
        ...serializeProfilePost(post, viewerId),
        author: author ? {
          id: Number(author.id),
          nickname: String(author.nickname || author.username || "Пользователь"),
          username: String(author.username || ""),
          avatarDataUrl: String(author.avatarDataUrl || "")
        } : null
      };
    });
  res.json({ ok: true, posts });
});

app.post("/api/users/:userId/follow", auth, (req, res) => {
  const target = getUserById(Number(req.params.userId));
  const follower = getUserById(req.user.id);
  if (!target || !follower) return res.status(404).json({ error: "USER_NOT_FOUND" });
  if (Number(target.id) === Number(follower.id)) return res.status(400).json({ error: "CANNOT_FOLLOW_SELF" });
  const follows = getProfileFollows();
  if (!isFollowingUser(follower.id, target.id)) {
    follows.push({
      followerId: Number(follower.id),
      followingId: Number(target.id),
      createdAt: Date.now()
    });
    saveStore();
  }
  emitProfileSocialUpdate(target.id, [follower.id]);
  emitProfileSocialUpdate(follower.id, [target.id]);
  res.json({ ok: true, profile: serializeUserPublicProfile(target, follower.id) });
});

app.delete("/api/users/:userId/follow", auth, (req, res) => {
  const target = getUserById(Number(req.params.userId));
  const follower = getUserById(req.user.id);
  if (!target || !follower) return res.status(404).json({ error: "USER_NOT_FOUND" });
  if (Number(target.id) === Number(follower.id)) return res.status(400).json({ error: "CANNOT_FOLLOW_SELF" });
  const before = getProfileFollows().length;
  store.profileFollows = getProfileFollows().filter((record) =>
    !(Number(record.followerId || 0) === Number(follower.id) && Number(record.followingId || 0) === Number(target.id))
  );
  if (store.profileFollows.length !== before) saveStore();
  emitProfileSocialUpdate(target.id, [follower.id]);
  emitProfileSocialUpdate(follower.id, [target.id]);
  res.json({ ok: true, profile: serializeUserPublicProfile(target, follower.id) });
});

app.post("/api/users/me/profile/posts", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  const mediaDataUrl = sanitizeProfilePostMediaDataUrl(
    req.body?.media_data_url || req.body?.mediaDataUrl || req.body?.image_data_url || req.body?.imageDataUrl || ""
  );
  if (!mediaDataUrl) return res.status(400).json({ error: "PROFILE_POST_MEDIA_INVALID" });
  const detectedMime = String(mediaDataUrl.match(/^data:([^;,]+)/i)?.[1] || "");
  const requestedType = String(req.body?.media_type || req.body?.mediaType || "").toLowerCase();
  const mediaType = requestedType === "video" || detectedMime.startsWith("video/") ? "video" : "image";
  if ((mediaType === "video" && !detectedMime.startsWith("video/")) || (mediaType === "image" && !detectedMime.startsWith("image/"))) {
    return res.status(400).json({ error: "PROFILE_POST_MEDIA_TYPE_INVALID" });
  }
  const title = String(req.body?.title || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 80);
  const description = String(req.body?.description || "").trim().slice(0, 600);
  const now = Date.now();
  const post = {
    id: nextId("profilePost"),
    authorId: Number(me.id),
    imageDataUrl: mediaType === "image" ? mediaDataUrl : "",
    mediaDataUrl,
    mediaType,
    mimeType: detectedMime,
    title,
    description,
    createdAt: now,
    updatedAt: now
  };
  getProfilePosts().push(post);
  saveStore();
  emitProfileSocialUpdate(me.id);
  res.json({
    ok: true,
    post: serializeProfilePost(post, me.id),
    profile: serializeUserPrivateProfile(me)
  });
});

app.delete("/api/users/me/profile/posts/:postId", auth, (req, res) => {
  const me = getUserById(req.user.id);
  if (!me) return res.status(404).json({ error: "USER_NOT_FOUND" });
  const postId = Number(req.params.postId || 0);
  const posts = getProfilePosts();
  const post = posts.find((item) => Number(item.id) === postId);
  if (!post || Number(post.authorId || 0) !== Number(me.id)) return res.status(404).json({ error: "PROFILE_POST_NOT_FOUND" });
  store.profilePosts = posts.filter((item) => Number(item.id) !== postId);
  saveStore();
  emitProfileSocialUpdate(me.id);
  res.json({ ok: true, deletedId: postId, profile: serializeUserPrivateProfile(me) });
});

app.get("/api/news", auth, (req, res) => {
  const textPosts = [...store.newsPosts]
    .sort((a, b) => Number(b.updatedAt || b.createdAt) - Number(a.updatedAt || a.createdAt))
    .map((post) => ({
      id: Number(post.id),
      type: "news",
      content: post.content,
      authorId: Number(post.authorId),
      authorLogin: getUserById(post.authorId)?.login || null,
      authorName: getUserById(post.authorId)?.nickname || getUserById(post.authorId)?.login || null,
      authorAvatarDataUrl: getUserById(post.authorId)?.avatarDataUrl || null,
      createdAt: Number(post.createdAt),
      updatedAt: Number(post.updatedAt || post.createdAt)
    }));

  const profilePosts = getProfilePosts()
    .map((post) => {
      const author = getUserById(post.authorId);
      if (!author) return null;
      const ownerId = Number(author.id || 0);
      const profileVisible = ownerId === Number(req.user.id) || canViewerSeePrivacyValue(author, req.user.id, "profileVisibility");
      if (!profileVisible) return null;
      const serialized = serializeProfilePost(post, req.user.id);
      if (!serialized?.imageDataUrl) return null;
      return {
        ...serialized,
        id: `profile-${serialized.id}`,
        numericId: Number(serialized.id),
        type: "profile_post",
        content: [serialized.title, serialized.description].filter(Boolean).join("\n\n"),
        authorId: ownerId,
        authorLogin: author.login || null,
        authorName: author.nickname || author.login || null,
        authorAvatarDataUrl: author.avatarDataUrl || null
      };
    })
    .filter(Boolean);

  const posts = [...textPosts, ...profilePosts]
    .sort((a, b) => Number(b.updatedAt || b.createdAt) - Number(a.updatedAt || a.createdAt));

  res.json({ posts, canEdit: true });
});

app.put("/api/news", auth, (req, res) => {
  const content = String(req.body?.content || "").trim().slice(0, 20000);
  const newsId = Number(req.body?.id || 0);
  if (!content) return res.status(400).json({ error: "NEWS_EMPTY" });

  if (newsId) {
    const existing = store.newsPosts.find((post) => Number(post.id) === newsId);
    if (!existing) return res.status(404).json({ error: "NEWS_NOT_FOUND" });
    existing.content = content;
    existing.updatedAt = Date.now();
    saveStore();
    return res.json({ ok: true, post: existing });
  }

  const now = Date.now();
  const post = {
    id: nextId("news"),
    content,
    authorId: Number(req.user.id),
    createdAt: now,
    updatedAt: now
  };
  store.newsPosts.push(post);
  saveStore();
  res.json({ ok: true, post });
});

app.delete("/api/news/:newsId", auth, (req, res) => {
  const newsId = Number(req.params.newsId);
  const index = store.newsPosts.findIndex((post) => Number(post.id) === newsId);
  if (index < 0) return res.status(404).json({ error: "NEWS_NOT_FOUND" });
  store.newsPosts.splice(index, 1);
  saveStore();
  res.json({ ok: true });
});

app.get("/api/calls", auth, (req, res) => {
  const rows = store.callLogs
    .filter((log) => Number(log.userId) === Number(req.user.id))
    .sort((a, b) => Number(b.startedAt || 0) - Number(a.startedAt || 0))
    .map((log) => serializeCallLogForUser(log, req.user.id));

  res.json({ rows });
});

app.get("/api/calls/active", auth, (req, res) => {
  res.json({ rows: getActiveCallSessionsForUser(req.user.id) });
});

app.post("/api/calls/finish", auth, (req, res) => {
  const chatId = Number(req.body?.chatId || 0);
  const callId = String(req.body?.callId || "").trim().slice(0, 120);
  const peerUserId = Number(req.body?.peerUserId || 0);
  const callType = req.body?.callType === "video" ? "video" : "audio";
  const direction = req.body?.direction === "incoming" ? "incoming" : "outgoing";
  const status = ["completed", "declined", "missed", "cancelled", "failed"].includes(String(req.body?.status || ""))
    ? String(req.body.status)
    : "completed";
  const startedAt = Number(req.body?.startedAt || Date.now());
  const connectedAt = Number(req.body?.connectedAt || 0);
  const endedAt = Number(req.body?.endedAt || Date.now());
  const durationSec = Math.max(0, Math.floor(Number(req.body?.durationSec || 0)));

  const chat = getChatById(chatId);
  if (!chatId || !callId || !chat) {
    return res.status(400).json({ error: "CALL_LOG_INVALID" });
  }
  if (!isChatMember(chatId, req.user.id)) {
    return res.status(403).json({ error: "NOT_IN_CHAT" });
  }
  if (chat.type === "private" && !peerUserId) {
    return res.status(400).json({ error: "CALL_LOG_INVALID" });
  }
  if (peerUserId && !isChatMember(chatId, peerUserId)) {
    return res.status(403).json({ error: "NOT_IN_CHAT" });
  }

  const existing = store.callLogs.find((log) => log.callId === callId && Number(log.userId) === Number(req.user.id));
  if (existing) {
    existing.chatId = chatId;
    existing.peerUserId = peerUserId;
    existing.callType = callType;
    existing.direction = direction;
    existing.status = status;
    existing.startedAt = startedAt;
    existing.connectedAt = connectedAt;
    existing.endedAt = endedAt;
    existing.durationSec = durationSec;
    saveStore();
    return res.json({ ok: true, row: serializeCallLogForUser(existing, req.user.id) });
  }

  const row = {
    id: nextId("callLog"),
    userId: Number(req.user.id),
    callId,
    chatId,
    peerUserId: Number(peerUserId || 0),
    callType,
    direction,
    status,
    startedAt,
    connectedAt,
    endedAt,
    durationSec,
    createdAt: Date.now()
  };
  store.callLogs.push(row);
  const actor = getUserById(req.user.id);
  const callLabel = callType === "video" ? "Видеозвонок" : "Звонок";
  const durationLabel = durationSec > 0 ? ` • ${Math.floor(durationSec / 60)}:${String(durationSec % 60).padStart(2, "0")}` : "";
  const statusText = {
    completed: `${callLabel} завершён${durationLabel}`,
    declined: `${callLabel} отклонён`,
    missed: `${callLabel} пропущен`,
    cancelled: `${callLabel} отменён`,
    failed: `${callLabel} не удался`
  }[status] || `${callLabel} завершён`;
  const systemMessage = createSystemMessage(chatId, {
    actorId: req.user.id,
    ref: `call:${callId}`,
    text: `${actor?.nickname || actor?.login || "Пользователь"}: ${statusText}`
  });
  emitMessageToChatMembers(systemMessage);
  saveStore();
  res.json({ ok: true, row: serializeCallLogForUser(row, req.user.id) });
});

app.post("/api/chats", auth, (req, res) => {
  const chatType = req.body?.chatType === "channel" ? "channel" : "group";
  const title = String(req.body?.title || "").trim().slice(0, 80);
  const memberIds = Array.isArray(req.body?.memberIds)
    ? req.body.memberIds.map((id) => Number(id)).filter(Boolean)
    : [];

  if (!title) return res.status(400).json({ error: "TITLE_REQUIRED" });

  const notFriendIds = memberIds.filter((id) => Number(id) !== Number(req.user.id) && !areUsersFriends(req.user.id, id));
  if (notFriendIds.length) return res.status(403).json({ error: "NOT_FRIEND" });

  const members = Array.from(new Set([Number(req.user.id), ...memberIds]))
    .filter((id) => Boolean(getUserById(id)));
  if (chatType === "group" && members.length < 2) return res.status(400).json({ error: "MEMBERS_REQUIRED" });

  const chat = {
    id: nextId("chat"),
    type: chatType,
    title,
    ownerId: Number(req.user.id),
    adminIds: [Number(req.user.id)],
    permissions: {
      sendMessages: true,
      sendMedia: true,
      inviteUsers: true,
      pinMessages: true,
      changeInfo: false
    },
    description: "",
    inviteSlug: crypto.randomBytes(8).toString("hex"),
    linkedChannelId: null,
    discussionGroupId: null,
    createdAt: Date.now(),
    members
  };
  store.chats.push(chat);
  markChatIndexesDirty();
  const actor = getUserById(req.user.id);
  const systemMessage = chatType === "channel" ? null : createSystemMessage(chat.id, {
    actorId: req.user.id,
    ref: `chat-create:${chat.id}`,
    text: `${actor?.nickname || actor?.login || "Пользователь"} создал ${chatType === "channel" ? "канал" : "группу"} «${title}»`
  });
  saveStore();

  for (const memberId of members) {
    const preview = getChatPreviewForUser(chat.id, memberId);
    sendToUser(memberId, { type: "chat_created", chat: preview });
  }
  if (systemMessage) emitMessageToChatMembers(systemMessage);

  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.get("/api/chats/:chatId/members", auth, (req, res) => {
  const chat = getChatById(Number(req.params.chatId));
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!isChatMember(chat.id, req.user.id)) return res.status(403).json({ error: "NOT_IN_CHAT" });
  if (!isGroupLikeChat(chat)) return res.status(400).json({ error: "CHAT_NOT_GROUP" });

  const members = (chat.members || [])
    .map((memberId) => serializeChatMember(chat, memberId))
    .filter(Boolean);
  res.json({ members });
});

app.get("/api/chats/:chatId/profile", auth, (req, res) => {
  const chat = getChatById(Number(req.params.chatId));
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  ensureChatMeta(chat);
  const isMember = isChatMember(chat.id, req.user.id);
  if (!isMember) {
    return res.json({
      id: Number(chat.id),
      type: chat.type,
      title: getChatDisplayTitle(chat, req.user.id),
      description: chat.description || null,
      avatarDataUrl: chat.avatarDataUrl || null,
      membersCount: Array.isArray(chat.members) ? chat.members.length : 0,
      inviteSlug: chat.inviteSlug || null,
      inviteLink: `/join/${chat.inviteSlug}`,
      isMember: false,
      canJoin: true
    });
  }
  res.json({
    ...getChatPreviewForUser(chat.id, req.user.id),
    isMember: true,
    canJoin: false,
    canManage: canManageGroupSettings(chat, req.user.id)
  });
});

app.post("/api/chats/:chatId/join", auth, (req, res) => {
  const chat = getChatById(Number(req.params.chatId));
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!isGroupLikeChat(chat)) return res.status(400).json({ error: "CHAT_NOT_GROUP" });
  ensureChatMeta(chat);
  if (!(chat.members || []).includes(Number(req.user.id))) {
    chat.members.push(Number(req.user.id));
    markChatIndexesDirty();
  }
  saveStore();
  for (const memberId of chat.members || []) {
    sendToUser(memberId, { type: "chat_created", chat: getChatPreviewForUser(chat.id, memberId) });
  }
  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.post("/api/chats/:chatId/leave", auth, (req, res) => {
  const chat = getChatById(Number(req.params.chatId));
  const userId = Number(req.user.id);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!isGroupLikeChat(chat)) return res.status(400).json({ error: "CHAT_NOT_GROUP" });
  ensureChatMeta(chat);
  if (!isChatMember(chat.id, userId)) return res.status(403).json({ error: "NOT_MEMBER" });

  chat.members = (chat.members || []).map((id) => Number(id)).filter((id) => id && id !== userId);
  chat.adminIds = (chat.adminIds || []).map((id) => Number(id)).filter((id) => chat.members.includes(id));

  if (chat.members.length === 0) {
    store.chats = store.chats.filter((item) => Number(item.id) !== Number(chat.id));
    deleteMessagesForChatFromStore(chat.id);
    markChatIndexesDirty();
    saveStore();
    sendToUser(userId, { type: "chat_left", chatId: Number(chat.id), deleted: true });
    return res.json({ ok: true, chatId: Number(chat.id), left: true, deleted: true });
  }

  if (Number(chat.ownerId || 0) === userId) {
    const nextOwnerId = chat.adminIds.find((id) => id !== userId) || chat.members[0];
    chat.ownerId = Number(nextOwnerId);
    if (!chat.adminIds.includes(Number(nextOwnerId))) chat.adminIds.unshift(Number(nextOwnerId));
  }

  markChatIndexesDirty();
  saveStore();
  sendToUser(userId, { type: "chat_left", chatId: Number(chat.id), deleted: false });
  for (const memberId of chat.members || []) {
    sendToUser(memberId, { type: "chat_created", chat: getChatPreviewForUser(chat.id, memberId) });
  }
  res.json({ ok: true, chatId: Number(chat.id), left: true, deleted: false });
});

app.get("/api/join/:slug", auth, (req, res) => {
  const slug = String(req.params.slug || "");
  const chat = store.chats.find((item) => String(ensureChatMeta(item)?.inviteSlug || "") === slug);
  if (!chat) return res.status(404).json({ error: "INVITE_NOT_FOUND" });
  const preview = isChatMember(chat.id, req.user.id) ? getChatPreviewForUser(chat.id, req.user.id) : {};
  res.json({
    ...preview,
    id: Number(chat.id),
    type: chat.type,
    title: getChatDisplayTitle(chat, req.user.id),
    description: chat.description || null,
    avatarDataUrl: chat.avatarDataUrl || null,
    membersCount: Array.isArray(chat.members) ? chat.members.length : 0,
    inviteSlug: chat.inviteSlug,
    inviteLink: `/join/${chat.inviteSlug}`,
    isMember: isChatMember(chat.id, req.user.id),
    canJoin: !isChatMember(chat.id, req.user.id)
  });
});

app.post("/api/join/:slug", auth, (req, res) => {
  const slug = String(req.params.slug || "");
  const chat = store.chats.find((item) => String(ensureChatMeta(item)?.inviteSlug || "") === slug);
  if (!chat) return res.status(404).json({ error: "INVITE_NOT_FOUND" });
  if (!(chat.members || []).includes(Number(req.user.id))) {
    chat.members.push(Number(req.user.id));
    markChatIndexesDirty();
  }
  saveStore();
  for (const memberId of chat.members || []) {
    sendToUser(memberId, { type: "chat_created", chat: getChatPreviewForUser(chat.id, memberId) });
  }
  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.put("/api/chats/:chatId/settings", auth, (req, res) => {
  const chat = getChatById(Number(req.params.chatId));
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  ensureChatMeta(chat);
  if (!canManageGroupSettings(chat, req.user.id) && chat.permissions?.inviteUsers === false) return res.status(403).json({ error: "NOT_ADMIN" });
  ensureChatMeta(chat);
  const prevTitle = getChatDisplayTitle(chat, req.user.id);
  const nextTitle = String(req.body?.title ?? chat.title ?? "").trim().slice(0, 80);
  const titleChanged = Boolean(nextTitle && nextTitle !== String(chat.title || ""));
  if (nextTitle) chat.title = nextTitle;
  chat.description = String(req.body?.description ?? chat.description ?? "").trim().slice(0, 240);
  if (req.body?.permissions && typeof req.body.permissions === "object") {
    chat.permissions = {
      ...chat.permissions,
      sendMessages: req.body.permissions.sendMessages !== false,
      sendMedia: req.body.permissions.sendMedia !== false,
      inviteUsers: req.body.permissions.inviteUsers !== false,
      pinMessages: req.body.permissions.pinMessages !== false,
      changeInfo: req.body.permissions.changeInfo === true
    };
  }
  if (Array.isArray(req.body?.adminIds)) {
    const memberIds = new Set((chat.members || []).map((id) => Number(id)));
    chat.adminIds = Array.from(new Set([Number(chat.ownerId || 0), ...req.body.adminIds.map((id) => Number(id)).filter((id) => memberIds.has(id))]));
  }
  const linkedChannelId = Number(req.body?.linkedChannelId || 0);
  if (chat.type === "group") {
    const channel = linkedChannelId ? getChatById(linkedChannelId) : null;
    if (channel && channel.type === "channel" && canManageGroupSettings(channel, req.user.id)) {
      chat.linkedChannelId = Number(channel.id);
      ensureChatMeta(channel);
      channel.discussionGroupId = Number(chat.id);
    } else if (!linkedChannelId) {
      const oldChannel = chat.linkedChannelId ? getChatById(chat.linkedChannelId) : null;
      if (oldChannel) oldChannel.discussionGroupId = null;
      chat.linkedChannelId = null;
    }
  }
  const titleSystemMessage = titleChanged ? createSystemMessage(chat.id, {
    actorId: req.user.id,
    ref: `title:${chat.id}:${nextTitle}`,
    text: `${getUserById(req.user.id)?.nickname || getUserById(req.user.id)?.login || "Пользователь"} изменил название: «${prevTitle}» -> «${nextTitle}»`,
    systemAction: { type: "chat_title_updated" }
  }) : null;
  saveStore();
  for (const memberId of chat.members || []) sendToUser(memberId, { type: "chat_created", chat: getChatPreviewForUser(chat.id, memberId) });
  if (chat.linkedChannelId) {
    const channel = getChatById(chat.linkedChannelId);
    for (const memberId of channel?.members || []) sendToUser(memberId, { type: "chat_created", chat: getChatPreviewForUser(channel.id, memberId) });
  }
  if (titleSystemMessage) emitMessageToChatMembers(titleSystemMessage);
  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.post("/api/chats/:chatId/members", auth, (req, res) => {
  const chat = getChatById(Number(req.params.chatId));
  const userId = Number(req.body?.userId || 0);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!isGroupLikeChat(chat)) return res.status(400).json({ error: "CHAT_NOT_GROUP" });
  if (!canManageGroupSettings(chat, req.user.id)) return res.status(403).json({ error: "NOT_ADMIN" });
  if (!getUserById(userId)) return res.status(404).json({ error: "USER_NOT_FOUND" });
  if (!areUsersFriends(req.user.id, userId)) return res.status(403).json({ error: "NOT_FRIEND" });
  if ((chat.members || []).includes(userId)) return res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });

  chat.members.push(userId);
  markChatIndexesDirty();
  const actor = getUserById(req.user.id);
  const target = getUserById(userId);
  const systemMessage = chat.type === "channel" ? null : createSystemMessage(chat.id, {
    actorId: req.user.id,
    ref: `member-add:${chat.id}:${userId}`,
    text: `${actor?.nickname || actor?.login || "Пользователь"} добавил ${target?.nickname || target?.login || "участника"}`
  });
  saveStore();

  for (const memberId of chat.members) {
    const preview = getChatPreviewForUser(chat.id, memberId);
    sendToUser(memberId, { type: "chat_created", chat: preview });
  }
  if (systemMessage) emitMessageToChatMembers(systemMessage);

  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.put("/api/chats/:chatId/title", auth, (req, res) => {
  const chat = getChatById(Number(req.params.chatId));
  const nextTitle = String(req.body?.title || "").trim().slice(0, 80);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!isGroupLikeChat(chat)) return res.status(400).json({ error: "CHAT_NOT_GROUP" });
  if (Number(chat.ownerId || 0) !== Number(req.user.id)) return res.status(403).json({ error: "NOT_OWNER" });
  if (!nextTitle) return res.status(400).json({ error: "TITLE_REQUIRED" });

  const prevTitle = getChatDisplayTitle(chat, req.user.id);
  chat.title = nextTitle;
  const actor = getUserById(req.user.id);
  const systemMessage = createSystemMessage(chat.id, {
    actorId: req.user.id,
    ref: `title:${chat.id}:${nextTitle}`,
    text: `${actor?.nickname || actor?.login || "Пользователь"} изменил название: «${prevTitle}» -> «${nextTitle}»`,
    systemAction: { type: "chat_title_updated" }
  });
  saveStore();

  for (const memberId of chat.members || []) {
    const preview = getChatPreviewForUser(chat.id, memberId);
    sendToUser(memberId, { type: "chat_created", chat: preview });
  }
  emitMessageToChatMembers(systemMessage);

  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.put("/api/chats/:chatId/avatar", auth, (req, res) => {
  const chat = getChatById(Number(req.params.chatId));
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!isGroupLikeChat(chat)) return res.status(400).json({ error: "CHAT_NOT_GROUP" });
  if (!canManageGroupSettings(chat, req.user.id)) return res.status(403).json({ error: "NOT_ADMIN" });

  chat.avatarDataUrl = sanitizeAvatarDataUrl(req.body?.avatar_data_url);
  const actor = getUserById(req.user.id);
  const systemMessage = chat.type === "channel" ? createSystemMessage(chat.id, {
    actorId: req.user.id,
    ref: `avatar:${chat.id}:${Date.now()}`,
    text: `${actor?.nickname || actor?.login || "Пользователь"} обновил аватарку канала`,
    systemAction: { type: "chat_avatar_updated" }
  }) : null;
  saveStore();

  for (const memberId of chat.members || []) {
    const preview = getChatPreviewForUser(chat.id, memberId);
    sendToUser(memberId, { type: "chat_created", chat: preview });
  }
  if (systemMessage) emitMessageToChatMembers(systemMessage);

  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.post("/api/chats/private", auth, (req, res) => {
  const otherUserId = Number(req.body?.userId);
  const me = getUserById(req.user.id);
  const otherUser = getUserById(otherUserId);

  if (!me || !otherUser || Number(me.id) === Number(otherUserId)) {
    return res.status(400).json({ error: "BAD_USER_ID" });
  }

  let chat = getPrivateChatByUsers(me.id, otherUserId);
  let created = false;

  if (!chat) {
    chat = {
      id: nextId("chat"),
      type: "private",
      createdAt: Date.now(),
      members: [Number(me.id), Number(otherUserId)].sort((a, b) => a - b)
    };
    store.chats.push(chat);
    markChatIndexesDirty();
    saveStore();
    created = true;
  }

  const preview = getChatPreviewForUser(chat.id, me.id);
  if (created) {
    const otherPreview = getChatPreviewForUser(chat.id, otherUserId);
    sendToUser(otherUserId, { type: "chat_created", chat: otherPreview });
  }

  res.json({ chat: preview, created });
});

app.get("/api/chats/:chatId/messages", auth, (req, res) => {
  const chatId = Number(req.params.chatId);
  const limit = Math.min(500, Math.max(1, Number(req.query?.limit || 20)));
  const beforeId = Number(req.query?.beforeId || 0);
  const afterId = Number(req.query?.afterId || 0);
  const compact = String(req.query?.compact || "") === "1";
  if (!chatId) return res.status(400).json({ error: "BAD_CHAT_ID" });
  if (!isChatMember(chatId, req.user.id)) {
    return res.status(403).json({ error: "NOT_IN_CHAT" });
  }

  res.json(createMessagesPage(chatId, req.user.id, { limit, beforeId, afterId, compact }));
});

app.post("/api/chats/:chatId/read", auth, (req, res) => {
  const chatId = Number(req.params.chatId);
  const chat = getChatById(chatId);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!isChatMember(chatId, req.user.id)) return res.status(403).json({ error: "NOT_IN_CHAT" });

  const lastMessage = getLastVisibleMessageForChat(chatId);
  setLastReadMessageId(chat, req.user.id, Number(lastMessage?.id || 0));
  saveStore();
  closeChatNotificationsForUser(req.user.id, chatId, Number(lastMessage?.id || 0));
  for (const memberId of chat.members || []) {
    if (Number(memberId) === Number(req.user.id)) continue;
    sendToUser(memberId, {
      type: "chat_read",
      chatId,
      userId: Number(req.user.id),
      lastReadMessageId: Number(lastMessage?.id || 0)
    });
  }
  res.json({ ok: true, chat: getChatPreviewForUser(chatId, req.user.id) });
});

app.post("/api/chats/:chatId/pin", auth, (req, res) => {
  const chatId = Number(req.params.chatId);
  const chat = getChatById(chatId);
  const messageId = Number(req.body?.messageId || 0);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!canPinInChat(chat, req.user.id)) return res.status(403).json({ error: "PIN_FORBIDDEN" });

  const message = getMessageById(messageId);
  if (!message || message.kind === "system") return res.status(404).json({ error: "MESSAGE_NOT_FOUND" });
  if (Number(message.chatId) !== chatId) return res.status(404).json({ error: "MESSAGE_NOT_FOUND" });

  chat.pinnedMessageId = Number(message.id);
  saveStore();

  emitChatPreviewToMembers(chat.id);
  if (chat.type !== "channel") {
    const actor = getUserById(req.user.id);
    const systemMessage = createSystemMessage(chat.id, {
      actorId: req.user.id,
      ref: `pin:${chat.id}:${message.id}`,
      text: `${actor?.nickname || actor?.login || "Пользователь"} закрепил сообщение`
    });
    emitMessageToChatMembers(systemMessage);
  }

  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.delete("/api/chats/:chatId/pin", auth, (req, res) => {
  const chatId = Number(req.params.chatId);
  const chat = getChatById(chatId);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!canPinInChat(chat, req.user.id)) return res.status(403).json({ error: "PIN_FORBIDDEN" });

  const previousPinnedId = Number(chat.pinnedMessageId || 0);
  chat.pinnedMessageId = null;
  saveStore();

  if (previousPinnedId) {
    if (chat.type !== "channel") {
      const actor = getUserById(req.user.id);
      const systemMessage = createSystemMessage(chat.id, {
        actorId: req.user.id,
        ref: `unpin:${chat.id}:${previousPinnedId}`,
        text: `${actor?.nickname || actor?.login || "Пользователь"} открепил сообщение`
      });
      emitMessageToChatMembers(systemMessage);
    }
  }
  emitChatPreviewToMembers(chat.id);

  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.put("/api/chats/:chatId/messages/:messageId", auth, (req, res) => {
  const chatId = Number(req.params.chatId);
  const messageId = Number(req.params.messageId);
  const chat = getChatById(chatId);
  const message = getMessageById(messageId);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!message || Number(message.chatId) !== chatId) return res.status(404).json({ error: "MESSAGE_NOT_FOUND" });
  if (!isChatMember(chatId, req.user.id)) return res.status(403).json({ error: "NOT_IN_CHAT" });
  if (message.kind === "system") return res.status(400).json({ error: "MESSAGE_IMMUTABLE" });
  if (Number(message.senderId || 0) !== Number(req.user.id)) return res.status(403).json({ error: "NOT_AUTHOR" });

  if (chat.type === "private") {
    const ciphertext = String(req.body?.ciphertext || "").trim();
    const iv = String(req.body?.iv || "").trim();
    const senderWrappedKey = String(req.body?.senderWrappedKey || "").trim();
    const recipientWrappedKey = String(req.body?.recipientWrappedKey || "").trim();
    const plainText = String(req.body?.plainText || "").trim().slice(0, 4000);
    const plainPreview = normalizePlainPreview(req.body?.plainPreview || req.body?.plain_preview || plainText);
    if (ciphertext && iv && senderWrappedKey && recipientWrappedKey) {
      // Legacy encrypted edit (messages sent before encryption removal).
      message.ciphertext = ciphertext;
      message.iv = iv;
      message.senderWrappedKey = senderWrappedKey;
      message.recipientWrappedKey = recipientWrappedKey;
      message.plainPreview = plainPreview;
      delete message.text;
    } else if (plainText) {
      message.kind = "plain";
      message.text = plainText;
      message.plainPreview = normalizePlainPreview(plainText);
      delete message.ciphertext;
      delete message.iv;
      delete message.senderWrappedKey;
      delete message.recipientWrappedKey;
      if (Array.isArray(req.body?.customEmojiEntities)) {
        message.customEmojiEntities = req.body.customEmojiEntities.slice(0, 200);
      }
    } else {
      return res.status(400).json({ error: "MESSAGE_INVALID" });
    }
  } else {
    const ciphertext = String(req.body?.ciphertext || "").trim();
    const iv = String(req.body?.iv || "").trim();
    const wrappedKeysByUserId = normalizeWrappedKeysByUserId(req.body?.wrappedKeysByUserId, chat.members || []);
    const plainText = String(req.body?.plainText || "").trim().slice(0, 4000);
    const plainPreview = normalizePlainPreview(req.body?.plainPreview || req.body?.plain_preview || plainText);
    if (ciphertext && iv && wrappedKeysByUserId) {
      message.ciphertext = ciphertext;
      message.iv = iv;
      message.wrappedKeysByUserId = wrappedKeysByUserId;
      message.plainPreview = plainPreview;
      delete message.text;
    } else if (plainText) {
      message.text = plainText;
      message.plainPreview = normalizePlainPreview(plainText);
      delete message.ciphertext;
      delete message.iv;
      delete message.wrappedKeysByUserId;
    } else {
      return res.status(400).json({ error: "MESSAGE_INVALID" });
    }
  }

  message.editedAt = Date.now();
  persistMessageToStore(message);
  saveStore();
  emitMessageUpdatedToChatMembers(message);
  emitChatPreviewToMembers(chat.id);
  res.json({ ok: true, message: serializeMessageForUser(message, req.user.id), chat: getChatPreviewForUser(chat.id, req.user.id) });
});

app.delete("/api/chats/:chatId/messages/:messageId", auth, (req, res) => {
  const chatId = Number(req.params.chatId);
  const messageId = Number(req.params.messageId);
  const chat = getChatById(chatId);
  const message = getMessageById(messageId);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!message || Number(message.chatId) !== chatId) return res.status(404).json({ error: "MESSAGE_NOT_FOUND" });
  if (!isChatMember(chatId, req.user.id)) return res.status(403).json({ error: "NOT_IN_CHAT" });
  if (message.kind === "system") return res.status(400).json({ error: "MESSAGE_IMMUTABLE" });
  if (Number(message.senderId || 0) !== Number(req.user.id)) return res.status(403).json({ error: "NOT_AUTHOR" });

  deleteMessageFromStore(messageId);
  if (Number(chat.pinnedMessageId || 0) === messageId) chat.pinnedMessageId = null;
  saveStore();
  emitMessageDeletedToChatMembers(chatId, messageId);
  emitChatPreviewToMembers(chat.id);
  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id), deletedMessageId: messageId });
});

// Clear the whole history without deleting the chat itself. In groups and
// channels this is restricted to an owner/admin because it affects everyone.
app.delete("/api/chats/:chatId/messages", auth, (req, res) => {
  const chatId = Number(req.params.chatId);
  const chat = getChatById(chatId);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!isChatMember(chatId, req.user.id)) return res.status(403).json({ error: "NOT_IN_CHAT" });
  if (isGroupLikeChat(chat) && !canManageGroupSettings(chat, req.user.id)) {
    return res.status(403).json({ error: "NOT_ADMIN" });
  }

  deleteMessagesForChatFromStore(chatId);
  chat.pinnedMessageId = null;
  saveStore();
  for (const memberId of chat.members || []) {
    sendToUser(memberId, { type: "message_history_cleared", chatId });
  }
  emitChatPreviewToMembers(chatId);
  res.json({ ok: true, chat: getChatPreviewForUser(chat.id, req.user.id), clearedChatId: chatId });
});

app.post("/api/chats/:chatId/messages/:messageId/reaction", auth, (req, res) => {
  const chatId = Number(req.params.chatId);
  const messageId = Number(req.params.messageId);
  const emoji = String(req.body?.emoji || "").trim().slice(0, 16);
  const chat = getChatById(chatId);
  const message = getMessageById(messageId);
  if (!chat) return res.status(404).json({ error: "CHAT_NOT_FOUND" });
  if (!message || Number(message.chatId) !== chatId) return res.status(404).json({ error: "MESSAGE_NOT_FOUND" });
  if (!isChatMember(chatId, req.user.id)) return res.status(403).json({ error: "NOT_IN_CHAT" });
  if (!emoji) return res.status(400).json({ error: "EMOJI_REQUIRED" });
  if (!message.reactionsByUserId || typeof message.reactionsByUserId !== "object") {
    message.reactionsByUserId = {};
  }

  const key = String(Number(req.user.id));
  if (String(message.reactionsByUserId[key] || "") === emoji) delete message.reactionsByUserId[key];
  else message.reactionsByUserId[key] = emoji;

  persistMessageToStore(message);
  saveStore();
  emitMessageUpdatedToChatMembers(message);
  res.json({ ok: true, message: serializeMessageForUser(message, req.user.id) });
});

function canUserAccessMediaRecord(record, userId) {
  if (!record) return false;
  if (Number(record.ownerId || 0) === Number(userId || 0)) return true;
  const chatId = Number(record.chatId || 0);
  if (chatId && isChatMember(chatId, userId)) return true;
  return String(record.kind || "") === "sticker";
}

app.post("/api/media", auth, rateLimitMiddleware("media", {
  max: MEDIA_RATE_LIMIT_MAX,
  windowMs: RATE_LIMIT_WINDOW_MS
}, (req) => `u:${Number(req.user?.id || 0) || getRequestIp(req)}`), (req, res) => {
  const encryptedData = req.body?.encryptedData && typeof req.body.encryptedData === "object"
    ? req.body.encryptedData
    : {};
  const ciphertextBase64 = String(encryptedData.ciphertext || "").replace(/\s+/g, "");
  if (!ciphertextBase64) return res.status(400).json({ error: "MEDIA_CIPHERTEXT_REQUIRED" });

  const media = req.body?.media && typeof req.body.media === "object" ? req.body.media : {};
  const chatId = Number(media.accessChatId || media.chatId || req.body?.chatId || 0);
  if (chatId && !isChatMember(chatId, req.user.id)) return res.status(403).json({ error: "NOT_IN_CHAT" });

  let buffer = null;
  try {
    buffer = Buffer.from(ciphertextBase64, "base64");
  } catch {
    buffer = null;
  }
  if (!buffer?.length) return res.status(400).json({ error: "BAD_MEDIA_CIPHERTEXT" });
  if (buffer.length > MAX_MEDIA_UPLOAD_BYTES) {
    return res.status(413).json({ error: "MEDIA_TOO_LARGE", maxBytes: MAX_MEDIA_UPLOAD_BYTES });
  }

  const record = saveMediaBuffer(buffer, {
    kind: String(media.type || "chat-media").slice(0, 48),
    mimeType: "application/octet-stream",
    ext: "bin",
    ownerId: req.user.id,
    chatId,
    data: {
      originalMimeType: String(media.mimeType || "").slice(0, 160),
      originalName: String(media.name || "").slice(0, 240),
      originalSize: Number(media.size || encryptedData.originalSize || 0),
      durationMs: Number(media.durationMs || 0),
      compression: String(encryptedData.compression || ""),
      alg: String(encryptedData.alg || "")
    }
  });
  if (!record) return res.status(500).json({ error: "MEDIA_SAVE_FAILED" });

  res.json({
    ok: true,
    media: {
      mediaId: record.id,
      sha256: record.sha256,
      size: record.size,
      url: `/api/media/${encodeURIComponent(record.id)}`,
      createdAt: record.createdAt
    }
  });
});

app.get("/api/media/:mediaId", auth, (req, res) => {
  const record = storeDb?.getMediaRecord(req.params.mediaId) || fallbackMediaRecordsById.get(String(req.params.mediaId || ""));
  if (!record || !record.filePath) return res.status(404).json({ error: "MEDIA_NOT_FOUND" });
  if (!canUserAccessMediaRecord(record, req.user.id)) return res.status(403).json({ error: "MEDIA_FORBIDDEN" });
  const absolutePath = path.resolve(record.filePath);
  const mediaRoot = path.resolve(MEDIA_DIR);
  if (!absolutePath.startsWith(mediaRoot + path.sep) && absolutePath !== mediaRoot) {
    return res.status(403).json({ error: "MEDIA_PATH_FORBIDDEN" });
  }
  if (!fs.existsSync(absolutePath)) return res.status(404).json({ error: "MEDIA_FILE_NOT_FOUND" });
  res.setHeader("Cache-Control", "private, max-age=31536000, immutable");
  res.setHeader("Content-Type", record.mimeType || "application/octet-stream");
  res.sendFile(absolutePath);
});

function setClientCacheHeaders(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if ([".html", ".js", ".css"].includes(ext) || path.basename(filePath) === "sw.js") {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }
}

if (!SERVER_CORE_ONLY) {
  app.use(express.static(CLIENT_DIR, { etag: false, lastModified: false, setHeaders: setClientCacheHeaders }));
  app.get("*", (_req, res) => {
    setClientCacheHeaders(res, "index.html");
    res.sendFile(path.join(CLIENT_DIR, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    if (req.query?.profileId || req.query?.profile || req.query?.chatId || req.query?.postId) {
      sendAppRedirectPage(req, res, "ScpGram link");
      return;
    }
    res.json({
      ok: true,
      name: "ScpGram Core",
      version: SERVER_VERSION,
      client: "disabled"
    });
  });
}

const server = http.createServer(app);
const wss = new WebSocket.Server({
  server,
  maxPayload: MAX_WEBSOCKET_PAYLOAD_BYTES,
  perMessageDeflate: ENABLE_WEBSOCKET_COMPRESSION ? {
    threshold: 512,
    zlibDeflateOptions: { level: 1 },
    zlibInflateOptions: { chunkSize: 16 * 1024 }
  } : false
});
const socketsByUserId = new Map();
const activeCallSessionsByChatId = new Map();

function sendSocket(ws, payload) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(payload), { compress: false });
}

function sendToUser(userId, payload) {
  const sockets = socketsByUserId.get(Number(userId));
  if (!sockets) return;
  for (const socket of sockets) sendSocket(socket, payload);
}

function sendMessageDelivered(userId, message) {
  if (!message) return;
  sendToUser(userId, {
    type: "message_delivered",
    chatId: Number(message.chatId),
    messageId: Number(message.id),
    clientTempId: String(message.clientTempId || ""),
    createdAt: Number(message.createdAt || Date.now())
  });
}

function closeSocketAuthFailed(ws, reason = "AUTH_FAILED") {
  try {
    sendSocket(ws, { type: "auth_failed", error: reason });
  } catch {
    // Ignore best-effort auth failure notification errors.
  }
  try {
    ws.close(4401, String(reason || "AUTH_FAILED").slice(0, 80));
  } catch {
    try { ws.close(); } catch {}
  }
}

function sendMessageFailed(ws, chatId, clientTempId, error = "MESSAGE_REJECTED") {
  sendSocket(ws, {
    type: "message_failed",
    chatId: Number(chatId || 0),
    clientTempId: String(clientTempId || ""),
    error: String(error || "MESSAGE_REJECTED").slice(0, 80)
  });
}

function broadcast(payload, exceptUserId = null) {
  for (const [userId, sockets] of socketsByUserId.entries()) {
    if (exceptUserId != null && Number(userId) === Number(exceptUserId)) continue;
    for (const socket of sockets) sendSocket(socket, payload);
  }
}

function serializeActiveCallSessionForUser(session, viewerId) {
  if (!session) return null;
  const chat = getChatById(session.chatId);
  if (!chat || !isChatMember(chat.id, viewerId)) return null;
  return {
    chatId: Number(session.chatId),
    callId: String(session.callId),
    callType: session.callType === "video" ? "video" : "audio",
    startedAt: Number(session.startedAt || Date.now()),
    participantIds: Array.from(session.participantIds || []).map((id) => Number(id)),
    participantCount: Array.from(session.participantIds || []).length,
    membersCount: Array.isArray(chat.members) ? chat.members.length : 0,
    chatType: chat.type,
    chatTitle: getChatDisplayTitle(chat, viewerId),
    isParticipant: Array.from(session.participantIds || []).includes(Number(viewerId))
  };
}

function getActiveCallSessionsForUser(userId) {
  return Array.from(activeCallSessionsByChatId.values())
    .map((session) => serializeActiveCallSessionForUser(session, userId))
    .filter(Boolean);
}

function ensureActiveGroupCallSession(chat, { callId, callType, participantUserIds = [] } = {}) {
  if (!chat || chat.type !== "group" || !callId) return null;
  let session = activeCallSessionsByChatId.get(Number(chat.id)) || null;
  if (!session || String(session.callId) !== String(callId)) {
    session = {
      chatId: Number(chat.id),
      callId: String(callId),
      callType: callType === "video" ? "video" : "audio",
      startedAt: Date.now(),
      participantIds: new Set()
    };
    activeCallSessionsByChatId.set(Number(chat.id), session);
  }

  session.callType = callType === "video" ? "video" : "audio";
  for (const participantUserId of participantUserIds) {
    const normalizedUserId = Number(participantUserId || 0);
    if (normalizedUserId && isChatMember(chat.id, normalizedUserId)) {
      session.participantIds.add(normalizedUserId);
    }
  }
  return session;
}

function removeParticipantFromActiveGroupCall(chatId, userId, callId = "") {
  const session = activeCallSessionsByChatId.get(Number(chatId)) || null;
  if (!session) return null;
  if (callId && String(session.callId) !== String(callId)) return session;
  session.participantIds.delete(Number(userId));
  if (session.participantIds.size === 0) {
    activeCallSessionsByChatId.delete(Number(chatId));
    return null;
  }
  return session;
}

function broadcastActiveCallPresence(chatId) {
  const chat = getChatById(Number(chatId));
  if (!chat || chat.type !== "group") return;
  const session = activeCallSessionsByChatId.get(Number(chatId)) || null;
  for (const memberId of chat.members || []) {
    sendToUser(memberId, {
      type: "call_presence",
      chatId: Number(chatId),
      session: serializeActiveCallSessionForUser(session, memberId)
    });
  }
}

function getOnlineIds() {
  return Array.from(socketsByUserId.keys()).map((id) => Number(id));
}

function isCallSignalEvent(event) {
  return ["offer", "answer", "candidate", "decline", "hangup", "join", "media_state"].includes(String(event || ""));
}

function isValidCallEnvelope(payload) {
  if (payload == null) return true;
  if (typeof payload !== "object") return false;
  const ciphertext = String(payload.ciphertext || "").trim();
  const iv = String(payload.iv || "").trim();
  const wrappedKey = String(payload.wrappedKey || "").trim();
  return Boolean(
    ciphertext &&
    iv &&
    wrappedKey &&
    ciphertext.length <= 120000 &&
    iv.length <= 1024 &&
    wrappedKey.length <= 4096
  );
}

function normalizeWrappedKeysByUserId(payload, allowedUserIds = []) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;

  const allowed = new Set((allowedUserIds || []).map((id) => String(Number(id))));
  const normalized = {};

  for (const [rawUserId, rawWrappedKey] of Object.entries(payload)) {
    const userId = String(Number(rawUserId || 0));
    const wrappedKey = String(rawWrappedKey || "").trim();
    if (!allowed.has(userId) || !wrappedKey || wrappedKey.length > 4096) {
      return null;
    }
    normalized[userId] = wrappedKey;
  }

  return Object.keys(normalized).length === allowed.size ? normalized : null;
}

function attachSocket(userId, ws) {
  const normalizedUserId = Number(userId);
  const sockets = socketsByUserId.get(normalizedUserId) || new Set();
  const wasOffline = sockets.size === 0;
  sockets.add(ws);
  socketsByUserId.set(normalizedUserId, sockets);
  sendSocket(ws, { type: "presence_state", userIds: getOnlineIds() });
  if (wasOffline) {
    broadcast({ type: "user_online", userId: normalizedUserId }, normalizedUserId);
  }
}

function detachSocket(userId, ws) {
  const normalizedUserId = Number(userId);
  touchSocketSession(ws);
  const sockets = socketsByUserId.get(normalizedUserId);
  if (!sockets) return;
  sockets.delete(ws);
  if (sockets.size > 0) return;
  socketsByUserId.delete(normalizedUserId);
  const affectedChatIds = new Set();
  for (const session of Array.from(activeCallSessionsByChatId.values())) {
    if (!session?.participantIds?.has(normalizedUserId)) continue;
    removeParticipantFromActiveGroupCall(session.chatId, normalizedUserId, session.callId);
    affectedChatIds.add(Number(session.chatId));
  }
  broadcast({ type: "user_offline", userId: normalizedUserId, lastSeenAt: getUserLastSeenAt(normalizedUserId) }, normalizedUserId);
  for (const chatId of affectedChatIds) {
    broadcastActiveCallPresence(chatId);
  }
}

wss.on("connection", (ws, req) => {
  ws.remoteAddress = String(req?.socket?.remoteAddress || "");
  ws.on("message", (raw) => {
    let data = null;
    try {
      data = JSON.parse(String(raw || ""));
    } catch {
      return;
    }

    if (data?.type === "auth") {
      try {
        const token = String(data.token || "");
        const decoded = jwt.verify(token, JWT_SECRET);
        const sessionId = String(decoded.sid || "");
        if (sessionId) {
          const session = findSessionById(sessionId);
          if (!session || Number(session.userId || 0) !== Number(decoded.id || 0) || session.revokedAt) {
            closeSocketAuthFailed(ws, "SESSION_REVOKED");
            return;
          }
          touchSession(session);
        }
        ws.userId = Number(decoded.id);
        ws.sessionId = sessionId;
        attachSocket(ws.userId, ws);
      } catch {
        closeSocketAuthFailed(ws, "AUTH_FAILED");
      }
      return;
    }

    if (!ws.userId) return;

    if (data?.type === "call_signal") {
      const chatId = Number(data.chatId);
      const toUserId = Number(data.toUserId);
      const callId = String(data.callId || "").trim().slice(0, 120);
      const callType = data.callType === "video" ? "video" : "audio";
      const event = String(data.event || "");
      const payloadEnvelope = data.payload ?? null;

      if (!chatId || !toUserId || !callId || !isCallSignalEvent(event)) return;
      if (!isChatMember(chatId, ws.userId)) return;

      const chat = getChatById(chatId);
      if (!chat || !isChatMember(chatId, toUserId) || Number(toUserId) === Number(ws.userId)) return;
      if (!isValidCallEnvelope(payloadEnvelope)) return;

      if (chat.type === "group") {
        if (event === "offer") {
          ensureActiveGroupCallSession(chat, {
            callId,
            callType,
            participantUserIds: [ws.userId]
          });
          broadcastActiveCallPresence(chat.id);
        } else if (event === "answer") {
          ensureActiveGroupCallSession(chat, {
            callId,
            callType,
            participantUserIds: [ws.userId, toUserId]
          });
          broadcastActiveCallPresence(chat.id);
        } else if (event === "join") {
          ensureActiveGroupCallSession(chat, {
            callId,
            callType,
            participantUserIds: [ws.userId]
          });
          broadcastActiveCallPresence(chat.id);
        } else if (event === "hangup" || event === "decline") {
          removeParticipantFromActiveGroupCall(chat.id, ws.userId, callId);
          broadcastActiveCallPresence(chat.id);
        }
      }

      sendToUser(toUserId, {
        type: "call_signal",
        event,
        chatId,
        callId,
        callType,
        fromUserId: Number(ws.userId),
        payload: payloadEnvelope
      });
      return;
    }

    if (data?.type === "typing") {
      const chatId = Number(data.chatId || 0);
      const isTyping = Boolean(data.isTyping);
      const chat = getChatById(chatId);
      if (!chat || !isChatMember(chatId, ws.userId)) return;
      if (chat.type === "channel") return;
      for (const memberId of chat.members || []) {
        if (Number(memberId) === Number(ws.userId)) continue;
        sendToUser(memberId, {
          type: "typing",
          chatId,
          fromUserId: Number(ws.userId),
          isTyping
        });
      }
      return;
    }

    if (data?.type !== "message") return;
    const socketRate = canAcceptSocketRate(ws, "message", {
      max: MESSAGE_RATE_LIMIT_MAX,
      windowMs: MESSAGE_RATE_LIMIT_WINDOW_MS
    });
    if (!socketRate.allowed) {
      const rateLimitedChatId = Number(data.chatId || 0);
      const rateLimitedClientTempId = String(data.clientTempId || data.client_temp_id || "")
        .trim()
        .replace(/[^\w:.-]/g, "")
        .slice(0, 96);
      return sendMessageFailed(ws, rateLimitedChatId, rateLimitedClientTempId, "RATE_LIMITED");
    }

    const chatId = Number(data.chatId);
    const clientTempId = String(data.clientTempId || data.client_temp_id || "")
      .trim()
      .replace(/[^\w:.-]/g, "")
      .slice(0, 96);
    const chat = getChatById(chatId);
    if (!chat) return sendMessageFailed(ws, chatId, clientTempId, "CHAT_NOT_FOUND");
    if (!isChatMember(chatId, ws.userId)) return sendMessageFailed(ws, chatId, clientTempId, "NOT_IN_CHAT");
    const forwardedFromChatId = Number(data.forwardedFromChatId || 0) || null;
    const forwardedFromMessageId = Number(data.forwardedFromMessageId || 0) || null;
    const forwardedFromUserId = Number(data.forwardedFromUserId || 0) || null;
    const plainPreview = normalizePlainPreview(data.plainPreview || data.plain_preview || data.previewText);
    if (clientTempId) {
      const existingClientMessage = getMessageByClientTempId(chatId, ws.userId, clientTempId);
      if (existingClientMessage) {
        sendMessageDelivered(ws.userId, existingClientMessage);
        sendToUser(ws.userId, {
          type: "message",
          message: serializeMessageForUser(existingClientMessage, ws.userId)
        });
        return;
      }
    }

    if (chat.type === "private") {
      if (!canUserSendInChat(chat, ws.userId)) return sendMessageFailed(ws, chatId, clientTempId, "SEND_FORBIDDEN");
      const ciphertext = String(data.ciphertext || "").trim();
      const iv = String(data.iv || "").trim();
      const senderWrappedKey = String(data.senderWrappedKey || "").trim();
      const recipientWrappedKey = String(data.recipientWrappedKey || "").trim();
      const replyToMessageId = Number(data.replyToMessageId || 0);
      const replyMessage = replyToMessageId ? getMessageById(replyToMessageId) : null;
      const replyTarget = replyMessage && Number(replyMessage.chatId) === Number(chatId) ? replyMessage : null;

      const hasCipherEnvelope = Boolean(ciphertext && iv && senderWrappedKey && recipientWrappedKey);

      if (!hasCipherEnvelope) {
        // Plaintext branch: messages are stored and relayed unencrypted.
        const plainText = String(data.plainText || "").trim().slice(0, 4000);
        if (!chatId || !plainText) return sendMessageFailed(ws, chatId, clientTempId, "MESSAGE_INVALID");
        const recipientId = getPeerId(chat, ws.userId);
        if (!recipientId) return sendMessageFailed(ws, chatId, clientTempId, "RECIPIENT_NOT_FOUND");

        const message = {
          id: nextId("message"),
          kind: "plain",
          chatId: Number(chatId),
          senderId: Number(ws.userId),
          ...(clientTempId ? { clientTempId } : {}),
          text: plainText,
          replyToMessageId: replyTarget ? Number(replyTarget.id) : null,
          forwardedFromChatId,
          forwardedFromMessageId,
          forwardedFromUserId,
          plainPreview: normalizePlainPreview(plainText),
          createdAt: Date.now()
        };
        if (Array.isArray(data.customEmojiEntities)) {
          message.customEmojiEntities = data.customEmojiEntities.slice(0, 200);
        }
        if (data.media && typeof data.media === "object") {
          message.media = data.media;
          message.mediaType = String(data.mediaType || data.media.type || "").slice(0, 48);
        }

        addMessageToStore(message);
        saveStore();
        sendMessageDelivered(ws.userId, message);
        sendToUser(ws.userId, {
          type: "message",
          message: serializeMessageForUser(message, ws.userId)
        });
        sendToUser(recipientId, {
          type: "message",
          message: serializeMessageForUser(message, recipientId)
        });
        sendMessagePushToUser(recipientId, message);
        return;
      }

      if (
        ciphertext.length > MAX_ENCRYPTED_MESSAGE_LENGTH ||
        iv.length > 1024 ||
        senderWrappedKey.length > 4096 ||
        recipientWrappedKey.length > 4096
      ) {
        return sendMessageFailed(ws, chatId, clientTempId, "MESSAGE_TOO_LARGE");
      }

      const recipientId = getPeerId(chat, ws.userId);
      if (!recipientId) return sendMessageFailed(ws, chatId, clientTempId, "RECIPIENT_NOT_FOUND");

      const message = {
        id: nextId("message"),
        kind: "text",
        chatId: Number(chatId),
        senderId: Number(ws.userId),
        ...(clientTempId ? { clientTempId } : {}),
        ciphertext,
        iv,
        senderWrappedKey,
        recipientWrappedKey,
        replyToMessageId: replyTarget ? Number(replyTarget.id) : null,
        forwardedFromChatId,
        forwardedFromMessageId,
        forwardedFromUserId,
        plainPreview,
        createdAt: Date.now()
      };

      addMessageToStore(message);
      saveStore();

      sendMessageDelivered(ws.userId, message);
      sendToUser(ws.userId, {
        type: "message",
        message: serializeMessageForUser(message, ws.userId)
      });
      sendToUser(recipientId, {
        type: "message",
        message: serializeMessageForUser(message, recipientId)
      });
      sendMessagePushToUser(recipientId, message);
      return;
    }

    if (!canUserSendInChat(chat, ws.userId)) return sendMessageFailed(ws, chatId, clientTempId, "SEND_FORBIDDEN");

    const ciphertext = String(data.ciphertext || "").trim();
    const iv = String(data.iv || "").trim();
    const wrappedKeysByUserId = normalizeWrappedKeysByUserId(data.wrappedKeysByUserId, chat.members || []);
    const replyToMessageId = Number(data.replyToMessageId || 0);
    const replyMessage = replyToMessageId ? getMessageById(replyToMessageId) : null;
    const replyTarget = replyMessage && Number(replyMessage.chatId) === Number(chatId) ? replyMessage : null;

    if (ciphertext && iv && wrappedKeysByUserId) {
      if (ciphertext.length > MAX_ENCRYPTED_MESSAGE_LENGTH || iv.length > 1024) {
        return sendMessageFailed(ws, chatId, clientTempId, "MESSAGE_TOO_LARGE");
      }

      const message = {
        id: nextId("message"),
        kind: "text",
        chatId: Number(chatId),
        senderId: Number(ws.userId),
        ...(clientTempId ? { clientTempId } : {}),
        ciphertext,
        iv,
        wrappedKeysByUserId,
        replyToMessageId: replyTarget ? Number(replyTarget.id) : null,
        forwardedFromChatId,
        forwardedFromMessageId,
        forwardedFromUserId,
        plainPreview,
        createdAt: Date.now()
      };

      addMessageToStore(message);
      saveStore();
      sendMessageDelivered(ws.userId, message);
      emitMessageToChatMembers(message);
      return;
    }

    if (ciphertext || iv || data.wrappedKeysByUserId) {
      return sendMessageFailed(ws, chatId, clientTempId, "MESSAGE_INVALID");
    }

    const plainText = String(data.plainText || "").trim().slice(0, 4000);
    if (!plainText) return sendMessageFailed(ws, chatId, clientTempId, "EMPTY_MESSAGE");

    const message = {
      id: nextId("message"),
      kind: "plain",
      chatId: Number(chatId),
      senderId: Number(ws.userId),
      ...(clientTempId ? { clientTempId } : {}),
      text: plainText,
      replyToMessageId: replyTarget ? Number(replyTarget.id) : null,
      forwardedFromChatId,
      forwardedFromMessageId,
      forwardedFromUserId,
      plainPreview: normalizePlainPreview(plainText),
      createdAt: Date.now()
    };
    if (Array.isArray(data.customEmojiEntities)) {
      message.customEmojiEntities = data.customEmojiEntities.slice(0, 200);
    }
    if (data.media && typeof data.media === "object") {
      message.media = data.media;
      message.mediaType = String(data.mediaType || data.media.type || "").slice(0, 48);
    }

    addMessageToStore(message);
    saveStore();
    sendMessageDelivered(ws.userId, message);
    emitMessageToChatMembers(message);
  });

  ws.on("close", () => {
    if (!ws.userId) return;
    detachSocket(ws.userId, ws);
  });
});

server.listen(PORT, () => {
  console.log(`ScpGram v2 listening on http://localhost:${PORT}`);
});
