(() => {
  const cfgEl = document.getElementById("qp-tk-cfg");
  if (!cfgEl) return;
  let cfg;
  try {
    cfg = JSON.parse(cfgEl.textContent || "{}");
  } catch {
    return;
  }

  const LEGACY_STORE = "qp_tickets_v1";
  const LEGACY_ADMIN_STORE = "qp_admin_key_v1";
  const cfgApiBase = cfg.apiBase || "";
  const defaultLoc = cfg.defaultLoc || "zh-tw";
  const i18nMap = cfg.i18n || {};
  let loc = defaultLoc;

  if (cfg.langAware) {
    try {
      const q = (new URLSearchParams(location.search).get("lang") || "").toLowerCase();
      if (q === "zh-tw" || q === "zh-cn" || q === "en") loc = q;
    } catch {}
  }

  const copy = i18nMap[loc] || i18nMap[defaultLoc] || {};
  const COOKIE_WARN =
    loc === "en"
      ? "Browser blocked cross-site cookies — this ticket stays open only in this tab. Copy your key or bind Email/Telegram to keep access."
      : loc === "zh-cn"
        ? "当前浏览器拦截了跨站 Cookie，离开页面后需用查询码找回。请先复制查询码或绑定 Email／Telegram。"
        : "目前瀏覽器封鎖跨站 Cookie，關閉或切換頁面後需以查詢碼找回。建議先複製查詢碼或綁定 Email／Telegram。";
  const COPY_FALLBACK_PROMPT =
    loc === "en"
      ? "Copy and save your ticket recovery credential:"
      : loc === "zh-cn"
        ? "请复制并妥善保存您的工单查询凭证："
        : "請複製並妥善保存您的工單查詢憑證：";

  const getApiBase = () => (window.__QP_TICKETS_API__ || cfgApiBase || "").replace(/\/+$/, "");

  // In-memory state only — no raw tokens written to localStorage, sessionStorage, or DOM.
  let savedTickets = [];
  const memTokens = new Map();
  let cookieVerified = null; // null = unknown, true = HttpOnly cookie sticks, false = blocked
  let syncPromise = null;

  const emitUpdated = () => {
    window.dispatchEvent(new CustomEvent("qp:tickets-updated", { detail: readSavedTickets() }));
  };

  const readSavedTickets = () => savedTickets.map((t) => ({ ...t }));

  const setTicketList = (list) => {
    const clean = [];
    const seen = new Set();
    for (const item of Array.isArray(list) ? list : []) {
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      clean.push({
        id: String(item.id).toUpperCase(),
        subject: item.subject || item.id,
        status: item.status || "open",
        unread: Number(item.unread ?? item.unread_by_customer ?? 0),
        updatedAt: Number(item.updatedAt ?? item.updated_at ?? Date.now()),
      });
      if (clean.length >= 30) break;
    }
    savedTickets = clean;
    emitUpdated();
    return readSavedTickets();
  };

  const upsertTicketSummary = (ticket) => {
    if (!ticket || !ticket.id) return readSavedTickets();
    const id = String(ticket.id).toUpperCase();
    const next = savedTickets.filter((x) => x.id !== id);
    next.unshift({
      id,
      subject: ticket.subject || id,
      status: ticket.status || "open",
      unread: Number(ticket.unread ?? ticket.unread_by_customer ?? 0),
      updatedAt: Number(ticket.updatedAt ?? ticket.updated_at ?? Date.now()),
    });
    savedTickets = next.slice(0, 30);
    emitUpdated();
    return readSavedTickets();
  };

  const readUtmAttr = () => {
    try {
      const e = JSON.parse(localStorage.getItem("qp_attr") || "null");
      if (e && Date.now() - e.t < 30 * 864e5) {
        const joined = [e.utm_source, e.utm_medium, e.utm_campaign, e.utm_content, e.utm_term, e.ref]
          .filter(Boolean)
          .join(" · ");
        if (joined) return joined;
      }
    } catch {}
    if (!document.referrer) return "direct";
    try {
      return new URL(document.referrer).hostname;
    } catch {
      return "direct";
    }
  };

  const parseRecoveryInput = (rawId, rawTok) => {
    let id = String(rawId || "").trim().toUpperCase();
    let token = String(rawTok || "").trim();
    if (token.indexOf(":") > 0 && token.toUpperCase().indexOf("TK-") === 0) {
      const parts = token.split(":");
      id = parts[0].trim().toUpperCase();
      token = parts.slice(1).join(":").trim();
    } else if (id.indexOf(":") > 0) {
      const parts = id.split(":");
      id = parts[0].trim().toUpperCase();
      token = parts.slice(1).join(":").trim();
    }
    return { id, token: token.toLowerCase() };
  };

  const buildTicketHeaders = (id, explicitToken, withJson = false) => {
    const h = {};
    if (withJson) h["Content-Type"] = "application/json";
    const tok = String(explicitToken || memTokens.get(String(id || "").toUpperCase()) || "").trim();
    if (tok) h["X-Ticket-Token"] = tok;
    return h;
  };

  const verifyCookiePersistence = async (idToDropFromMem) => {
    if (cookieVerified === true) {
      if (idToDropFromMem) memTokens.delete(idToDropFromMem);
      return true;
    }
    try {
      const res = await fetch(getApiBase() + "/api/tickets/session", { credentials: "include" });
      const data = await res.json().catch(() => ({ ok: false }));
      if (res.ok && data.ok) {
        if (data.hasSession) {
          cookieVerified = true;
          memTokens.clear();
          return true;
        }
        cookieVerified = false;
        return false;
      }
    } catch {}
    return cookieVerified === true;
  };

  const readLegacyLocalStorage = () => {
    try {
      localStorage.removeItem(LEGACY_ADMIN_STORE);
    } catch {}
    try {
      const raw = localStorage.getItem(LEGACY_STORE);
      if (!raw) return null;
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) {
        localStorage.removeItem(LEGACY_STORE);
        return null;
      }
      const valid = arr.filter((x) => x && x.id && x.token).slice(0, 30);
      if (!valid.length) {
        localStorage.removeItem(LEGACY_STORE);
        return null;
      }
      return valid;
    } catch {
      try {
        localStorage.removeItem(LEGACY_STORE);
      } catch {}
      return null;
    }
  };

  async function syncSession(force = false) {
    if (syncPromise && !force) return syncPromise;
    syncPromise = (async () => {
      const legacy = readLegacyLocalStorage();
      if (legacy && legacy.length) {
        try {
          const impRes = await fetch(getApiBase() + "/api/tickets/session/import", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              items: legacy.map((x) => ({ id: x.id, token: x.token })),
            }),
          });
          const impData = await impRes.json().catch(() => ({ ok: false }));
          // Clear legacy plaintext tokens once the server responds
          try {
            localStorage.removeItem(LEGACY_STORE);
          } catch {}
          if (impRes.ok && impData.ok) {
            const validIds = new Set((impData.tickets || []).map((t) => t.id));
            for (const x of legacy) {
              const up = String(x.id).toUpperCase();
              if (validIds.has(up)) memTokens.set(up, String(x.token).trim());
            }
            setTicketList(impData.tickets || []);
            if (validIds.size > 0) {
              await verifyCookiePersistence();
            }
            return readSavedTickets();
          }
        } catch {
          // Network offline: keep legacy entries untouched for next retry
          return readSavedTickets();
        }
      }

      try {
        const res = await fetch(getApiBase() + "/api/tickets/session", { credentials: "include" });
        const data = await res.json().catch(() => ({ ok: false }));
        if (res.ok && data.ok) {
          if (data.hasSession) {
            cookieVerified = true;
            memTokens.clear();
            return setTicketList(data.tickets || []);
          }
          if (memTokens.size === 0) {
            return setTicketList([]);
          }
        }
      } catch {}
      return readSavedTickets();
    })();
    try {
      return await syncPromise;
    } finally {
      syncPromise = null;
    }
  }

  async function createTicket(payload) {
    const res = await fetch(getApiBase() + "/api/tickets", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        Object.assign({ locale: loc, utmSource: readUtmAttr(), pageUrl: location.pathname + location.search }, payload)
      ),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Network error" }));
    if (!res.ok || !data.ok) throw new Error(data.error || "建立工單失敗");
    const tid = String(data.ticket.id).toUpperCase();
    if (data.clientToken) memTokens.set(tid, String(data.clientToken).trim());
    upsertTicketSummary(data.ticket);
    await verifyCookiePersistence(tid);
    emitUpdated();
    return data;
  }

  async function recoverTicket(rawId, rawTok) {
    const parsed = parseRecoveryInput(rawId, rawTok);
    if (!parsed.id || !parsed.token) throw new Error("請輸入完整的工單編號與查詢碼");
    const res = await fetch(getApiBase() + "/api/tickets/session/recover", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: parsed.id, token: parsed.token }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Network error" }));
    if (!res.ok || !data.ok) throw new Error(data.error || "找回失敗");
    const tid = String(data.ticket.id).toUpperCase();
    memTokens.set(tid, parsed.token);
    if (Array.isArray(data.tickets)) {
      setTicketList(data.tickets);
    } else {
      upsertTicketSummary(data.ticket);
    }
    await verifyCookiePersistence(tid);
    emitUpdated();
    return data;
  }

  async function fetchTicket(id, explicitToken, summaryOnly) {
    const qs = summaryOnly ? "?summaryOnly=1" : "";
    const res = await fetch(getApiBase() + "/api/tickets/" + encodeURIComponent(id) + qs, {
      credentials: "include",
      headers: buildTicketHeaders(id, explicitToken, false),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Network error" }));
    if (!res.ok || !data.ok) throw new Error(data.error || "讀取工單失敗");
    upsertTicketSummary(data.ticket);
    return data;
  }

  async function sendMessage(id, explicitToken, message, senderLabel) {
    const res = await fetch(getApiBase() + "/api/tickets/" + encodeURIComponent(id) + "/messages", {
      method: "POST",
      credentials: "include",
      headers: buildTicketHeaders(id, explicitToken, true),
      body: JSON.stringify({ message, senderLabel: senderLabel || "" }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Network error" }));
    if (!res.ok || !data.ok) throw new Error(data.error || "傳送失敗");
    upsertTicketSummary(data.ticket);
    return data;
  }

  async function bindEmail(id, explicitToken, email) {
    const res = await fetch(getApiBase() + "/api/tickets/" + encodeURIComponent(id) + "/email", {
      method: "POST",
      credentials: "include",
      headers: buildTicketHeaders(id, explicitToken, true),
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Network error" }));
    if (!res.ok || !data.ok) throw new Error(data.error || "綁定失敗");
    upsertTicketSummary(data.ticket);
    return data;
  }

  async function getRecoveryCode(id) {
    const up = String(id || "").toUpperCase();
    const mem = memTokens.get(up);
    if (mem) return `${up}:${mem}`;
    const res = await fetch(getApiBase() + "/api/tickets/" + encodeURIComponent(up) + "/recovery-code", {
      method: "POST",
      credentials: "include",
      headers: buildTicketHeaders(up, "", false),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Network error" }));
    if (!res.ok || !data.ok || !data.credential) {
      throw new Error(data.error || "無法取得工單查詢碼");
    }
    return data.credential;
  }

  async function copyRecoveryCode(id) {
    const up = String(id || "").toUpperCase();
    const mem = memTokens.get(up);
    if (mem) {
      const cred = `${up}:${mem}`;
      try {
        await navigator.clipboard.writeText(cred);
        return true;
      } catch {
        window.prompt(COPY_FALLBACK_PROMPT, cred);
        return true;
      }
    }
    const cred = await getRecoveryCode(up);
    try {
      await navigator.clipboard.writeText(cred);
      return true;
    } catch {
      window.prompt(COPY_FALLBACK_PROMPT, cred);
      return true;
    }
  }

  async function clearSession() {
    try {
      await fetch(getApiBase() + "/api/tickets/session/clear", {
        method: "POST",
        credentials: "include",
      });
    } catch {}
    try {
      localStorage.removeItem(LEGACY_STORE);
    } catch {}
    memTokens.clear();
    savedTickets = [];
    cookieVerified = null;
    emitUpdated();
  }

  const isCookieBlocked = () => cookieVerified === false;

  // Floating widget DOM bindings
  const fab = document.getElementById("qp-tk-fab");
  const fabTxt = document.querySelector("[data-qp-tk-fab-txt]");
  if (fabTxt && loc !== defaultLoc && copy.fabLabel) fabTxt.textContent = copy.fabLabel;

  const badge = document.getElementById("qp-tk-badge");
  const drawer = document.getElementById("qp-tk-drawer");
  const closeBtn = document.getElementById("qp-tk-close");
  const tabChat = document.getElementById("qp-wtab-chat");
  const tabNew = document.getElementById("qp-wtab-new");
  const tabRecover = document.getElementById("qp-wtab-recover");
  const paneChat = document.getElementById("qp-wpane-chat");
  const paneNew = document.getElementById("qp-wpane-new");
  const paneRecover = document.getElementById("qp-wpane-recover");
  const selTicket = document.getElementById("qp-w-select");
  const statusEl = document.getElementById("qp-w-status");
  const copyCredBtn = document.getElementById("qp-w-copy-cred");
  const msgsEl = document.getElementById("qp-w-msgs");
  const replyForm = document.getElementById("qp-w-reply-form");
  const replyInput = document.getElementById("qp-w-reply-input");
  const errNew = document.getElementById("qp-w-err");
  const errRec = document.getElementById("qp-w-rec-err");

  let currentId = null;
  let pollTimer = null;
  let boundEvents = false;
  let initialSynced = false;

  const fmtTime = (ts) => {
    const d = new Date(Number(ts || Date.now()));
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const statusText = (st) =>
    st === "replied" ? copy.statusReplied : st === "closed" ? copy.statusClosed : copy.statusOpen;

  const updateCookieBanner = () => {
    if (!paneChat) return;
    let banner = document.getElementById("qp-w-cookie-note");
    if (!isCookieBlocked()) {
      if (banner) banner.hidden = true;
      return;
    }
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "qp-w-cookie-note";
      banner.style.cssText =
        "margin:6px 0 0;padding:7px 10px;border-radius:8px;font-size:0.74rem;line-height:1.45;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.35);color:#fde68a";
      paneChat.insertBefore(banner, msgsEl || paneChat.firstChild);
    }
    banner.textContent = "⚠️ " + COOKIE_WARN;
    banner.hidden = false;
  };

  const refreshBadges = () => {
    const list = savedTickets;
    const totalUnread = list.reduce((sum, item) => sum + (Number(item.unread) || 0), 0);
    if (badge) {
      badge.hidden = totalUnread <= 0;
      badge.textContent = String(totalUnread);
    }
    if (tabChat) tabChat.hidden = list.length === 0;
    updateCookieBanner();
  };

  const switchTab = (name) => {
    [
      ["chat", tabChat, paneChat],
      ["new", tabNew, paneNew],
      ["recover", tabRecover, paneRecover],
    ].forEach(([key, tab, pane]) => {
      const active = key === name;
      if (tab) tab.classList.toggle("active", active);
      if (pane) pane.hidden = !active;
    });
  };

  const renderThread = (ticket, messages) => {
    if (selTicket) {
      selTicket.textContent = "";
      savedTickets.forEach((item) => {
        const opt = document.createElement("option");
        opt.value = item.id;
        opt.textContent = `${item.id} · ${(item.subject || "").slice(0, 18)}`;
        if (item.id === ticket.id) opt.selected = true;
        selTicket.appendChild(opt);
      });
    }
    if (statusEl) {
      statusEl.setAttribute("data-st", ticket.status || "open");
      statusEl.textContent = statusText(ticket.status);
    }
    const tgBind = document.getElementById("qp-w-tg-bind");
    const tgBound = document.getElementById("qp-w-tg-bound");
    if (tgBind && tgBound) {
      if (ticket.tg_bound) {
        tgBound.hidden = false;
        tgBound.textContent = copy.tgSyncedBadge;
        tgBind.hidden = true;
      } else if (ticket.tg_bot_link) {
        tgBind.href = ticket.tg_bot_link;
        tgBind.textContent = copy.tgSyncBtn;
        tgBind.hidden = false;
        tgBound.hidden = true;
      } else {
        tgBind.hidden = true;
        tgBound.hidden = true;
      }
    }
    const emBtn = document.getElementById("qp-w-email-bind");
    if (emBtn) {
      if (ticket.email_bound && ticket.masked_email) {
        emBtn.textContent = `${copy.emailBoundPrefix}${ticket.masked_email} ✓`;
        emBtn.style.borderColor = "rgba(52,211,153,.45)";
        emBtn.style.color = "#6ee7b7";
      } else {
        emBtn.textContent = copy.emailBindBtn;
        emBtn.style.borderColor = "rgba(196,181,253,.45)";
        emBtn.style.color = "#ddd6fe";
      }
    }
    const expandLink = document.getElementById("qp-tk-expand");
    if (expandLink) {
      const base = loc === "zh-tw" ? "/support/" : `/${loc}/support/`;
      expandLink.setAttribute("href", base + "?ticket=" + encodeURIComponent(ticket.id));
    }
    if (msgsEl) {
      const nearBottom = msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 60;
      msgsEl.textContent = "";
      (messages || []).forEach((m) => {
        const wrap = document.createElement("div");
        wrap.className = "qp-msg qp-msg-" + (m.sender || "system");
        const meta = document.createElement("div");
        meta.className = "qp-msg-meta";
        const sender =
          m.sender === "admin" ? copy.senderAdmin : m.sender === "customer" ? copy.senderCustomer : copy.senderSystem;
        meta.textContent = `${sender} · ${fmtTime(m.created_at)}`;
        const body = document.createElement("div");
        body.textContent = m.body;
        wrap.appendChild(meta);
        wrap.appendChild(body);
        msgsEl.appendChild(wrap);
      });
      if (nearBottom || (messages || []).length <= 3) {
        msgsEl.scrollTop = msgsEl.scrollHeight;
      }
    }
    refreshBadges();
  };

  async function pollCurrent() {
    if (!currentId) return;
    try {
      const res = await fetchTicket(currentId, "", false);
      renderThread(res.ticket, res.messages);
    } catch {}
  }

  const stopPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const startPolling = () => {
    stopPolling();
    pollTimer = window.setInterval(() => {
      if (document.visibilityState === "visible" && drawer && !drawer.hidden && paneChat && !paneChat.hidden) {
        pollCurrent();
      }
    }, 6e3);
  };

  const bindOnce = () => {
    if (boundEvents) return;
    boundEvents = true;
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer && !drawer.hidden) closeDrawer();
    });
    [tabChat, tabNew, tabRecover].forEach((tab) => {
      if (tab) {
        tab.addEventListener("click", () => {
          const name = tab.getAttribute("data-wtab") || "new";
          switchTab(name);
          if (name === "chat") pollCurrent();
        });
      }
    });
    if (selTicket) {
      selTicket.addEventListener("change", () => {
        currentId = selTicket.value;
        pollCurrent();
      });
    }
    if (copyCredBtn) {
      copyCredBtn.addEventListener("click", async () => {
        if (!currentId) return;
        try {
          await copyRecoveryCode(currentId);
          copyCredBtn.textContent = copy.copiedCred;
          window.setTimeout(() => {
            copyCredBtn.textContent = copy.copyCredBtn;
          }, 2e3);
        } catch (err) {
          alert((err && err.message) || "無法取得工單查詢碼");
        }
      });
    }
    const emBtn = document.getElementById("qp-w-email-bind");
    if (emBtn) {
      emBtn.addEventListener("click", async () => {
        if (!currentId) return;
        const val = window.prompt(copy.emailPrompt, "");
        if (!val || !val.trim()) return;
        try {
          const bindRes = await bindEmail(currentId, "", val.trim());
          await pollCurrent();
          if (bindRes && bindRes.confirmation_dispatched && bindRes.ticket && bindRes.ticket.masked_email) {
            emBtn.title =
              loc === "en"
                ? `Confirmation email sent to ${bindRes.ticket.masked_email}`
                : loc === "zh-cn"
                  ? `已寄送确认信至 ${bindRes.ticket.masked_email}`
                  : `已寄送確認信至 ${bindRes.ticket.masked_email}`;
          }
        } catch (err) {
          alert((err && err.message) || "Email 格式不正確");
        }
      });
    }
    if (paneNew && errNew) {
      paneNew.addEventListener("submit", async (e) => {
        e.preventDefault();
        errNew.hidden = true;
        const submitBtn = document.getElementById("qp-w-submit");
        const msgEl = document.getElementById("qp-w-msg");
        const catEl = document.getElementById("qp-w-cat");
        const contactEl = document.getElementById("qp-w-contact");
        const msg = (msgEl?.value || "").trim();
        if (!msg) return;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = copy.submittingBtn;
        }
        try {
          const rawContact = (contactEl?.value || "").trim();
          const explicitEmail = (document.getElementById("qp-w-email")?.value || "").trim();
          const res = await createTicket({
            category: catEl?.value || "general",
            customerContact: rawContact,
            customerEmail: explicitEmail || rawContact,
            message: msg,
          });
          if (msgEl) msgEl.value = "";
          currentId = res.ticket.id;
          refreshBadges();
          switchTab("chat");
          renderThread(res.ticket, res.messages);
          startPolling();
        } catch (err) {
          errNew.textContent = (err && err.message) || "送出失敗";
          errNew.hidden = false;
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = copy.submitBtn;
          }
        }
      });
    }
    if (replyForm && replyInput) {
      replyInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          replyForm.requestSubmit();
        }
      });
      replyForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const txt = replyInput.value.trim();
        if (!txt || !currentId) return;
        const btn = document.getElementById("qp-w-reply-btn");
        if (btn) btn.disabled = true;
        try {
          const res = await sendMessage(currentId, "", txt);
          replyInput.value = "";
          renderThread(res.ticket, res.messages);
        } catch (err) {
          alert((err && err.message) || "傳送失敗");
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }
    if (paneRecover && errRec) {
      paneRecover.addEventListener("submit", async (e) => {
        e.preventDefault();
        errRec.hidden = true;
        const idEl = document.getElementById("qp-w-rec-id");
        const tokEl = document.getElementById("qp-w-rec-tok");
        const parsed = parseRecoveryInput(idEl?.value || "", tokEl?.value || "");
        if (!parsed.id || !parsed.token) return;
        try {
          const res = await recoverTicket(parsed.id, parsed.token);
          if (idEl) idEl.value = "";
          if (tokEl) tokEl.value = "";
          currentId = res.ticket.id;
          refreshBadges();
          switchTab("chat");
          renderThread(res.ticket, res.messages);
          startPolling();
        } catch (err) {
          errRec.textContent = (err && err.message) || "找回失敗";
          errRec.hidden = false;
        }
      });
    }
  };

  const openDrawer = async (tab, ticketId) => {
    if (!drawer || !fab) return;
    bindOnce();
    drawer.hidden = false;
    fab.setAttribute("aria-expanded", "true");
    if (!initialSynced) {
      initialSynced = true;
      await syncSession();
    }
    if (ticketId) {
      currentId = String(ticketId).toUpperCase();
    } else if (!currentId && savedTickets.length > 0) {
      currentId = savedTickets[0].id;
    }
    refreshBadges();
    if (tab === "chat" || (!tab && currentId)) {
      switchTab("chat");
      pollCurrent();
    } else {
      switchTab(tab === "recover" ? "recover" : "new");
    }
    startPolling();
  };

  const closeDrawer = () => {
    if (!drawer || !fab) return;
    drawer.hidden = true;
    fab.setAttribute("aria-expanded", "false");
    stopPolling();
  };

  if (fab) {
    fab.addEventListener("click", () => {
      if (drawer && drawer.hidden) openDrawer();
      else closeDrawer();
    });
  }

  const idleInit = () => {
    initialSynced = true;
    syncSession().then(refreshBadges).catch(() => {});
  };
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(idleInit, { timeout: 2500 });
  } else {
    window.setTimeout(idleInit, 600);
  }

  window.addEventListener("qp:tickets-updated", refreshBadges);

  window.__QP_SUPPORT__ = {
    getApiBase,
    readSavedTickets,
    syncSession,
    createTicket,
    recoverTicket,
    fetchTicket,
    sendMessage,
    bindEmail,
    getRecoveryCode,
    copyRecoveryCode,
    clearSession,
    isCookieBlocked,
    parseRecoveryInput,
    openDrawer,
    closeDrawer,
    openThread: (id) => openDrawer("chat", id),
  };
})();
