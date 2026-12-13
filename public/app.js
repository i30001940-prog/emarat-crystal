// ==================== پشتیبانی آنلاین عمارت کریستال ====================
let supportCustomerTimer = null;
let supportAdminTimer = null;
let supportAdminSelected = null;

function supportEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function supportTime(value) {
  try {
    return new Date(value).toLocaleTimeString("fa-IR", {
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return "";
  }
}

function supportStyles() {
  if ($("#supportStyles")) return;

  const style = document.createElement("style");
  style.id = "supportStyles";

  style.textContent = `
    .support-fab{
      position:fixed;left:18px;bottom:92px;z-index:10020;
      border:1px solid #c9a85b;
      background:linear-gradient(135deg,#171717,#302514);
      color:#f3d58b;border-radius:999px;padding:13px 18px;
      box-shadow:0 10px 30px #0004;font:inherit;
      font-weight:800;cursor:pointer
    }
    .support-fab span{margin-left:7px}
    .support-window{
      position:fixed;left:18px;bottom:150px;
      width:min(365px,calc(100vw - 28px));
      height:min(520px,calc(100dvh - 190px));
      z-index:10030;background:#111;border:1px solid #b99549;
      border-radius:20px;box-shadow:0 18px 55px #0008;
      display:none;overflow:hidden;color:#f7f2e7;direction:rtl
    }
    .support-window.open{display:flex;flex-direction:column}
    .support-head{
      padding:15px;background:linear-gradient(120deg,#171717,#342817);
      border-bottom:1px solid #80652e;display:flex;
      align-items:center;justify-content:space-between
    }
    .support-head b{display:block;color:#f1d38b}
    .support-head small{color:#c8b98f}
    .support-close{
      background:transparent!important;color:#e8d39e!important;
      border:0!important;font-size:22px;cursor:pointer
    }
    .support-messages{
      padding:13px;overflow:auto;flex:1;display:flex;
      flex-direction:column;gap:10px;
      background:radial-gradient(circle at top,#252016,#101010 65%)
    }
    .support-msg{
      max-width:86%;padding:10px 12px;border-radius:14px;
      background:#282828;border:1px solid #414141;
      align-self:flex-start;white-space:pre-wrap;
      overflow-wrap:anywhere;font-size:13px
    }
    .support-msg.mine{
      align-self:flex-end;background:#3a2e19;border-color:#967638
    }
    .support-msg small{
      display:block;color:#c7b68d;font-size:10px;margin-top:5px
    }
    .support-compose{
      display:flex;gap:8px;padding:10px;
      border-top:1px solid #514326;background:#181818
    }
    .support-compose textarea{
      resize:none;min-height:42px;max-height:90px;flex:1;
      background:#242424;color:#fff;border:1px solid #554729;
      border-radius:12px;padding:10px;font:inherit;outline:none
    }
    .support-compose button,.support-action{
      background:#b99750!important;color:#17130b!important;
      border:0!important;border-radius:11px;padding:9px 13px;
      font:inherit;font-weight:800;cursor:pointer
    }
    .support-note{
      color:#b9ad91;text-align:center;font-size:11px;padding:7px
    }
    .support-admin-layout{
      display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);
      gap:12px
    }
    .support-admin-list,.support-admin-chat{
      border:1px solid #554729;border-radius:14px;
      padding:10px;min-width:0;background:#171717
    }
    .support-chat-item{
      width:100%;text-align:right;padding:10px;margin:4px 0;
      border-radius:10px;border:1px solid #444;
      background:#222;color:#f5ecd9;cursor:pointer;font:inherit
    }
    .support-chat-item.selected{
      border-color:#c5a45c;background:#332a1b
    }
    .support-chat-item small{
      display:block;color:#c8b98f;margin-top:4px
    }
    .support-admin-messages{
      height:320px;overflow:auto;display:flex;
      flex-direction:column;gap:8px;padding:8px;
      background:#101010;border-radius:10px;margin:10px 0
    }
    .support-admin-tools{
      display:flex;gap:8px;align-items:center;flex-wrap:wrap
    }
    .support-admin-tools select{
      background:#222;color:#fff;border:1px solid #80652e;
      border-radius:8px;padding:8px
    }
    @media(max-width:650px){
      .support-admin-layout{grid-template-columns:1fr}
      .support-admin-list{max-height:230px;overflow:auto}
      .support-admin-messages{height:260px}
    }
  `;

  document.head.appendChild(style);
}

function initSupportUI() {
  if (!currentUser || currentUser.role === "admin" || $("#supportFab")) return;

  supportStyles();

  const fab = document.createElement("button");
  fab.id = "supportFab";
  fab.className = "support-fab";
  fab.innerHTML = "<span>✧</span> پشتیبانی آنلاین";

  const panel = document.createElement("div");
  panel.id = "supportWindow";
  panel.className = "support-window";

  panel.innerHTML = `
    <div class="support-head">
      <div>
        <b>پشتیبانی عمارت کریستال</b>
        <small>پاسخ‌گویی آنلاین به شما</small>
      </div>
      <button class="support-close" id="supportClose" aria-label="بستن">×</button>
    </div>

    <div class="support-messages" id="supportMessages">
      <div class="support-note">برای شروع گفتگو، پیام خود را بنویسید.</div>
    </div>

    <div class="support-note" id="supportStatusNote">
      پیام‌های شما فقط برای مدیران پشتیبانی قابل مشاهده است.
    </div>

    <form class="support-compose" id="supportCustomerForm">
      <textarea id="supportCustomerText" maxlength="2000"
        placeholder="پیام خود را بنویسید..." required></textarea>
      <button type="submit">ارسال</button>
    </form>
  `;

  document.body.append(fab, panel);

  fab.onclick = () => {
    panel.classList.toggle("open");

    if (panel.classList.contains("open")) {
      loadCustomerSupport();
      startCustomerSupportPolling();
    } else {
      stopCustomerSupportPolling();
    }
  };

  $("#supportClose").onclick = () => {
    panel.classList.remove("open");
    stopCustomerSupportPolling();
  };

  $("#supportCustomerForm").onsubmit = async e => {
    e.preventDefault();

    const input = $("#supportCustomerText");
    const text = input.value.trim();

    if (!text) return;

    try {
      await api("/api/support/my/messages", {
        method: "POST",
        body: JSON.stringify({ text })
      });

      input.value = "";
      await loadCustomerSupport();

    } catch (err) {
      toast(err.message);
    }
  };
}async function loadCustomerSupport() {
  if (!currentUser || currentUser.role === "admin" || !$("#supportMessages")) return;

  try {
    const data = await api("/api/support/my");
    const host = $("#supportMessages");

    if (!data.messages.length) {
      host.innerHTML = `
        <div class="support-note">
          سلام! به پشتیبانی عمارت کریستال خوش آمدید.
          پیام خود را ارسال کنید تا مدیران پاسخ دهند.
        </div>`;
    } else {
      host.innerHTML = data.messages.map(m => `
        <div class="support-msg ${m.senderRole === "customer" ? "mine" : ""}">
          ${supportEscape(m.text)}
          <small>
            ${m.senderRole === "admin" ? "پشتیبانی عمارت کریستال" : "شما"}
            · ${supportTime(m.createdAt)}
          </small>
        </div>
      `).join("");

      host.scrollTop = host.scrollHeight;
    }

    const note = $("#supportStatusNote");

    if (note) {
      note.textContent = data.conversation?.status === "closed"
        ? "گفتگوی قبلی بسته شده است؛ با ارسال پیام جدید گفتگوی تازه‌ای آغاز می‌شود."
        : "پیام‌های شما فقط برای مدیران پشتیبانی قابل مشاهده است.";
    }

  } catch (err) {
    if (err.message.includes("وارد")) toast(err.message);
  }
}

function startCustomerSupportPolling() {
  stopCustomerSupportPolling();
  supportCustomerTimer = setInterval(loadCustomerSupport, 3000);
}

function stopCustomerSupportPolling() {
  if (supportCustomerTimer) clearInterval(supportCustomerTimer);
  supportCustomerTimer = null;
}

async function renderAdminSupport() {
  if (currentUser?.role !== "admin") {
    return toast("فقط مدیران به پشتیبانی دسترسی دارند.");
  }

  if (supportAdminTimer) clearInterval(supportAdminTimer);

  supportAdminSelected = null;

  section("پشتیبانی آنلاین مشتریان", `
    <p class="muted">
      گفتگوهای مشتریان را انتخاب کنید و از همین بخش پاسخ دهید.
    </p>

    <div class="support-admin-layout">
      <div class="support-admin-list">
        <h4>فهرست گفتگوها</h4>
        <div id="supportAdminList">در حال دریافت گفتگوها...</div>
      </div>

      <div class="support-admin-chat">
        <h4 id="supportAdminTitle">یک گفتگو را انتخاب کنید</h4>

        <div class="support-admin-messages" id="supportAdminMessages">
          <div class="support-note">هنوز گفتگویی انتخاب نشده است.</div>
        </div>

        <div class="support-admin-tools" id="supportAdminTools"></div>

        <form class="support-compose" id="supportAdminForm">
          <textarea id="supportAdminText" maxlength="2000"
            placeholder="پاسخ مدیر..." required></textarea>
          <button type="submit">ارسال پاسخ</button>
        </form>
      </div>
    </div>
  `);

  $("#supportAdminForm").onsubmit = async e => {
    e.preventDefault();

    if (!supportAdminSelected) {
      return toast("ابتدا یک گفتگو را انتخاب کنید.");
    }

    const input = $("#supportAdminText");
    const text = input.value.trim();

    if (!text) return;

    try {
      await api(
        `/api/admin/support/chats/${supportAdminSelected}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ text })
        }
      );

      input.value = "";

      await loadAdminSupportList();
      await loadAdminSupportConversation(supportAdminSelected);

    } catch (err) {
      toast(err.message);
    }
  };

  await loadAdminSupportList();

  supportAdminTimer = setInterval(async () => {
    await loadAdminSupportList();

    if (supportAdminSelected) {
      await loadAdminSupportConversation(supportAdminSelected, true);
    }
  }, 3000);
}

async function loadAdminSupportList() {
  const host = $("#supportAdminList");
  if (!host) return;

  try {
    const chats = await api("/api/admin/support/chats");

    if (!chats.length) {
      host.innerHTML = '<p class="empty">هنوز پیامی از مشتریان دریافت نشده است.</p>';
      return;
    }

    host.innerHTML = chats.map(c => `
      <button
        class="support-chat-item ${Number(supportAdminSelected) === c.id ? "selected" : ""}"
        data-support-chat="${c.id}">

        <b>${supportEscape(c.userName || "مشتری")}</b>

        <small>
          ${supportEscape(c.userPhone || "")}
          · ${c.status === "closed" ? "بسته" : "باز"}
          ${c.unread ? " · پیام خوانده‌نشده: " + c.unread : ""}
        </small>

        <small>${supportEscape(c.lastMessage || "")}</small>
      </button>
    `).join("");

    host.querySelectorAll("[data-support-chat]").forEach(b => {
      b.onclick = async () => {
        supportAdminSelected = Number(b.dataset.supportChat);
        await loadAdminSupportList();
        await loadAdminSupportConversation(supportAdminSelected);
      };
    });

  } catch (err) {
    host.textContent = err.message;
  }
}

async function loadAdminSupportConversation(id, quiet = false) {
  if (!$("#supportAdminMessages")) return;

  try {
    const data = await api(`/api/admin/support/chats/${id}`);

    const title = $("#supportAdminTitle");

    if (title) {
      title.textContent =
        `${data.conversation.userName || "مشتری"} · ${data.conversation.userPhone}`;
    }

    const host = $("#supportAdminMessages");
    if (!host) return;

    const previousNearBottom =
      host.scrollHeight - host.scrollTop - host.clientHeight < 70;

    host.innerHTML = data.messages.map(m => `
      <div class="support-msg ${m.senderRole === "admin" ? "mine" : ""}">
        ${supportEscape(m.text)}
        <small>
          ${m.senderRole === "admin" ? "مدیر" : "مشتری"}
          · ${supportTime(m.createdAt)}
        </small>
      </div>
    `).join("") || '<div class="support-note">این گفتگو هنوز پیامی ندارد.</div>';

    if (!quiet || previousNearBottom) {
      host.scrollTop = host.scrollHeight;
    }

    const tools = $("#supportAdminTools");

    if (tools) {
      tools.innerHTML = `
        <span class="support-note">
          وضعیت: ${data.conversation.status === "closed" ? "بسته" : "باز"}
        </span>

        <button type="button" class="support-action" id="supportToggleStatus">
          ${data.conversation.status === "closed" ? "بازگشایی گفتگو" : "بستن گفتگو"}
        </button>
      `;
    }

    $("#supportToggleStatus").onclick = async () => {
      const status =
        data.conversation.status === "closed" ? "open" : "closed";

      try {
        await api(`/api/admin/support/chats/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ status })
        });

        await loadAdminSupportList();
        await loadAdminSupportConversation(id);

      } catch (err) {
        toast(err.message);
      }
    };

  } catch (err) {
    toast(err.message);
  }
}

const supportOriginalOpenSection = openSection;

openSection = function(s) {
  if (supportAdminTimer) {
    clearInterval(supportAdminTimer);
    supportAdminTimer = null;
  }

  if (s === "support") {
    renderAdminSupport();
    return;
  }

  return supportOriginalOpenSection(s);
};

const supportOriginalShowApp = showApp;

showApp = function(user) {
  supportOriginalShowApp(user);
  initSupportUI();
};
