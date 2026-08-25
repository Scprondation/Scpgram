self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function buildNotificationUrl(data = {}, markRead = false) {
  const source = markRead ? data.markReadUrl || data.url : data.url || data.markReadUrl;
  const url = new URL(source || "/", self.location.origin);
  if (data.chatId) url.searchParams.set("chatId", String(Number(data.chatId)));
  if (markRead) url.searchParams.set("markRead", "1");
  return url.href;
}

async function postPushAction(data = {}, action = "", replyText = "") {
  const token = String(data.actionToken || "");
  const actionUrl = String(data.actionUrl || "/api/push/action");
  if (!token || !actionUrl || !action) return null;
  try {
    const response = await fetch(new URL(actionUrl, self.location.origin).href, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, action, replyText })
    });
    if (!response.ok) return null;
    return await response.json().catch(() => null);
  } catch {
    return null;
  }
}

async function closeNotificationsByTag(tag = "") {
  const normalized = String(tag || "").trim();
  if (!normalized || !self.registration.getNotifications) return;
  const notifications = await self.registration.getNotifications({ tag: normalized }).catch(() => []);
  notifications.forEach((notification) => notification.close());
}

async function postNotificationMessageToClient(client, data = {}, markRead = false, extra = {}) {
  if (!client?.postMessage) return;
  client.postMessage({
    type: extra.type || (markRead ? "scpgram_mark_read" : "scpgram_notification_open"),
    chatId: Number(data.chatId || 0),
    messageId: Number(data.messageId || 0),
    markRead,
    replyText: String(extra.replyText || "")
  });
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type !== "scpgram_close_notifications") return;
  const tag = String(data.tag || (data.chatId ? `scpgram-chat-${Number(data.chatId)}` : ""));
  event.waitUntil(closeNotificationsByTag(tag));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification?.data || {};
  const markRead = event.action === "mark-read";
  const reply = event.action === "reply" ? String(event.reply || "") : "";
  const target = new URL(buildNotificationUrl(data, markRead));
  if (reply.trim()) target.searchParams.set("pushReplyText", reply.trim());
  const targetUrl = target.href;
  event.waitUntil((async () => {
    if (markRead) {
      await postPushAction(data, "mark-read");
      await closeNotificationsByTag(data.tag || `scpgram-chat-${Number(data.chatId || 0)}`);
    }
    if (event.action === "reply" && reply.trim()) {
      await postPushAction(data, "reply", reply.trim());
    }
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = clients.find((client) => "focus" in client);
    if (existing) {
      await existing.focus();
      await postNotificationMessageToClient(existing, data, markRead, event.action === "reply" ? {
        type: "scpgram_notification_reply",
        replyText: reply
      } : {});
      return;
    }
    await self.clients.openWindow(targetUrl);
  })());
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "ScpGram", body: event.data?.text?.() || "Новое сообщение" };
  }
  const data = payload.data || { url: "/" };
  data.tag = payload.tag || data.tag || "scpgram-message";
  if (data.type === "push_notification_close") {
    event.waitUntil(closeNotificationsByTag(data.tag || `scpgram-chat-${Number(data.chatId || 0)}`));
    return;
  }
  event.waitUntil(self.registration.showNotification(payload.title || "ScpGram", {
    body: payload.body || "Новое сообщение",
    tag: data.tag,
    data,
    actions: [
      { action: "open", title: "Открыть" },
      { action: "mark-read", title: "Прочитано" },
      { action: "reply", title: "Ответить", type: "text", placeholder: "Сообщение" }
    ]
  }));
});
