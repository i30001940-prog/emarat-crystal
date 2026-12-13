const express = require("express");
const session = require("express-session");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const app = express();

app.set("trust proxy", 1);

const PORT = process.env.PORT || 3200;

// اطلاعات مدیرها از تنظیمات خصوصی Render خوانده می‌شود.
const ADMIN_PHONES = [
  process.env.ADMIN_PHONE_1,
  process.env.ADMIN_PHONE_2
].filter(Boolean);

const ADMIN_CREDENTIALS = {};

if (process.env.ADMIN_PHONE_1) {
  ADMIN_CREDENTIALS[process.env.ADMIN_PHONE_1] = {
    username: process.env.ADMIN1_USERNAME || "",
    password: process.env.ADMIN1_PASSWORD || ""
  };
}

if (process.env.ADMIN_PHONE_2) {
  ADMIN_CREDENTIALS[process.env.ADMIN_PHONE_2] = {
    username: process.env.ADMIN2_USERNAME || "",
    password: process.env.ADMIN2_PASSWORD || ""
  };
}

const DB_FILE = path.join(__dirname, "data.json");

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      products: [
        {
          id: 1,
          name: "گلدان کریستالی",
          category: "گلدان",
          price: 1250000,
          stock: 8,
          description: "گلدان شفاف و زیبا",
          image: ""
        },
        {
          id: 2,
          name: "ست لیوان کریستال",
          category: "ظروف پذیرایی",
          price: 890000,
          stock: 12,
          description: "مناسب پذیرایی",
          image: ""
        }
      ],
      categories: ["گلدان", "ظروف پذیرایی", "لوستر", "تزئینات"],
      brands: ["عمارت کریستال"],
      users: [],
      orders: [],
      payments: [],
      checks: [],
      wallet: [],
      gallery: [],
      purchasePlans: [
        {
          id: 1,
          name: "خرید نقدی",
          description: "پرداخت کامل مبلغ سفارش",
          kind: "cash",
          active: true
        }
      ],
      settings: {
        storeName: "عمارت کریستال",
        shippingFee: 50000
      }
    };

    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
  }

  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

let db = loadDB();

if (!Array.isArray(db.supportChats)) {
  db.supportChats = [];
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function save() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

app.use(express.json({ limit: "2mb" }));

app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production"
  }
}));

app.use(express.static(path.join(__dirname, "public")));

if (!db.purchasePlans) {
  db.purchasePlans = [
    {
      id: 1,
      name: "خرید نقدی",
      description: "پرداخت کامل مبلغ سفارش",
      kind: "cash",
      active: true
    }
  ];
  save();
}

const codes = new Map();

app.post("/api/send-code", (req, res) => {
  const phone = String(req.body.phone || "").replace(/\s/g, "");

  if (!/^09\d{9}$/.test(phone)) {
    return res.status(400).json({
      error: "شماره موبایل معتبر نیست."
    });
  }

  if (ADMIN_PHONES.includes(phone)) {
    return res.json({
      ok: true,
      adminLogin: true,
      message: "ورود مدیر؛ نام کاربری و رمز عبور را وارد کنید."
    });
  }

  const code = String(
    Math.floor(100000 + Math.random() * 900000)
  );

  codes.set(phone, {
    code,
    expires: Date.now() + 5 * 60 * 1000
  });

  res.json({
    ok: true,
    demoCode: code,
    message: "کد ورود شما در همین صفحه نمایش داده شد."
  });
});

app.post("/api/admin-login", (req, res) => {
  const phone = String(req.body.phone || "").replace(/\s/g, "");
  const username = String(req.body.username || "");
  const password = String(req.body.password || "");

  const account = ADMIN_CREDENTIALS[phone];

  if (
    !account ||
    !account.username ||
    !account.password ||
    username !== account.username ||
    password !== account.password
  ) {
    return res.status(401).json({
      error: "نام کاربری یا رمز عبور اشتباه است."
    });
  }

  let user = db.users.find(u => u.phone === phone);

  if (!user) {
    user = {
      id: Date.now(),
      phone,
      name: "مدیر فروشگاه",
      role: "admin",
      createdAt: new Date().toISOString()
    };

    db.users.push(user);
  } else {
    user.role = "admin";
  }

  save();

  req.session.user = {
    id: user.id,
    phone,
    role: "admin",
    name: user.name
  };

  res.json({
    ok: true,
    user: req.session.user
  });
});

app.post("/api/verify-code", (req, res) => {
  const phone = String(req.body.phone || "").replace(/\s/g, "");
  const code = String(req.body.code || "");

  if (ADMIN_PHONES.includes(phone)) {
    return res.status(403).json({
      error: "برای این شماره ورود مدیر با نام کاربری و رمز عبور انجام می‌شود."
    });
  }

  const saved = codes.get(phone);

  if (
    !saved ||
    saved.expires < Date.now() ||
    saved.code !== code
  ) {
    return res.status(400).json({
      error: "کد ورود نادرست است یا اعتبار آن تمام شده."
    });
  }

  codes.delete(phone);

  let user = db.users.find(u => u.phone === phone);

  if (!user) {
    user = {
      id: Date.now(),
      phone,
      name: "کاربر جدید",
      role: "customer",
      createdAt: new Date().toISOString()
    };

    db.users.push(user);
    save();
  }

  req.session.user = {
    id: user.id,
    phone: user.phone,
    role: "customer",
    name: user.name
  };

  res.json({
    ok: true,
    user: req.session.user
  });
});

app.get("/api/me", (req, res) => {
  res.json({
    user: req.session.user || null
  });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

function admin(req, res, next) {
  if (
    !req.session.user ||
    req.session.user.role !== "admin"
  ) {
    return res.status(403).json({
      error: "دسترسی مدیر لازم است."
    });
  }

  next();
}app.get("/api/dashboard", admin, (req, res) => {
  res.json(db);
});

app.post("/api/products", admin, (req, res) => {
  const p = req.body || {};

  if (!p.name || Number(p.price) < 0) {
    return res.status(400).json({
      error: "نام و قیمت معتبر وارد کنید."
    });
  }

  const item = {
    id: Date.now(),
    name: String(p.name),
    category: String(p.category || "عمومی"),
    price: Number(p.price) || 0,
    stock: Number(p.stock) || 0,
    description: String(p.description || ""),
    image: String(p.image || "")
  };

  db.products.unshift(item);
  save();
  res.json(item);
});

app.put("/api/products/:id", admin, (req, res) => {
  const p = db.products.find(
    x => x.id === Number(req.params.id)
  );

  if (!p) {
    return res.status(404).json({
      error: "کالا پیدا نشد."
    });
  }

  Object.assign(p, {
    name: String(req.body.name || p.name),
    category: String(req.body.category || p.category),
    price: Number(req.body.price ?? p.price),
    stock: Number(req.body.stock ?? p.stock),
    description: String(req.body.description ?? p.description),
    image: String(req.body.image ?? p.image)
  });

  save();
  res.json(p);
});

app.delete("/api/products/:id", admin, (req, res) => {
  db.products = db.products.filter(
    x => x.id !== Number(req.params.id)
  );

  save();
  res.json({ ok: true });
});

app.post("/api/categories", admin, (req, res) => {
  const name = String(req.body.name || "").trim();

  if (!name) {
    return res.status(400).json({
      error: "نام دسته‌بندی را وارد کنید."
    });
  }

  if (!db.categories.includes(name)) {
    db.categories.push(name);
  }

  save();
  res.json({ categories: db.categories });
});

app.post("/api/section/:section", admin, (req, res) => {
  const allowed = [
    "brands",
    "orders",
    "payments",
    "checks",
    "wallet",
    "gallery",
    "users"
  ];

  if (!allowed.includes(req.params.section)) {
    return res.status(400).json({
      error: "بخش نامعتبر است."
    });
  }

  const arr = db[req.params.section];

  const entry = {
    id: Date.now(),
    ...req.body,
    createdAt: new Date().toISOString()
  };

  arr.unshift(entry);
  save();
  res.json(entry);
});

app.get("/api/store", (req, res) => {
  res.json({
    products: db.products.filter(p => p.active !== false),
    categories: db.categories,
    settings: db.settings || { shippingFee: 50000 }
  });
});

function signed(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({
      error: "ابتدا وارد حساب کاربری شوید."
    });
  }

  next();
}

app.get("/api/my-orders", signed, (req, res) => {
  res.json(
    db.orders.filter(
      o => o.userId === req.session.user.id
    )
  );
});

app.post("/api/checkout", signed, (req, res) => {
  const items = Array.isArray(req.body.items)
    ? req.body.items
    : [];

  const name = String(req.body.name || "").trim();
  const phone = String(
    req.body.phone || req.session.user.phone
  );
  const address = String(req.body.address || "").trim();

  if (
    !items.length ||
    !name ||
    !/^09\d{9}$/.test(phone) ||
    address.length < 8
  ) {
    return res.status(400).json({
      error: "نام، شماره موبایل، آدرس کامل و کالاهای سبد را وارد کنید."
    });
  }

  let lines = [];
  let subtotal = 0;

  for (const row of items) {
    const product = db.products.find(
      x => x.id === Number(row.id) && x.active !== false
    );

    const qty = Math.max(
      1,
      Math.min(50, Number(row.qty) || 1)
    );

    if (!product || product.stock < qty) {
      return res.status(400).json({
        error: `موجودی ${product ? product.name : "یکی از کالاها"} کافی نیست.`
      });
    }

    lines.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      qty
    });

    subtotal += product.price * qty;
  }

  const planId = Number(req.body.purchasePlanId || 0);

  const selectedPlan = (db.purchasePlans || []).find(
    p => p.id === planId && p.active !== false
  );

  if (!selectedPlan) {
    return res.status(400).json({
      error: "طرح خرید را انتخاب کنید."
    });
  }

  const shipping = Number(db.settings?.shippingFee) || 50000;

  const order = {
    id: Date.now(),
    code: "EC" + String(Date.now()).slice(-8),
    userId: req.session.user.id,
    userPhone: req.session.user.phone,
    name,
    phone,
    address,
    notes: String(req.body.notes || ""),
    items: lines,
    purchasePlan: {
      id: selectedPlan.id,
      name: selectedPlan.name,
      description: selectedPlan.description
    },
    subtotal,
    shipping,
    total: subtotal + shipping,
    status: "در انتظار بررسی",
    paymentStatus: "پرداخت در محل / نیازمند تأیید",
    createdAt: new Date().toISOString()
  };

  lines.forEach(l => {
    db.products.find(
      x => x.id === l.productId
    ).stock -= l.qty;
  });

  db.orders.unshift(order);
  save();

  res.json({ ok: true, order });
});

app.put("/api/orders/:id/status", admin, (req, res) => {
  const o = db.orders.find(
    x => x.id === Number(req.params.id)
  );

  if (!o) {
    return res.status(404).json({
      error: "سفارش پیدا نشد."
    });
  }

  const allowed = [
    "در انتظار بررسی",
    "تأیید شده",
    "در حال آماده‌سازی",
    "ارسال شده",
    "تحویل شده",
    "لغو شده"
  ];

  if (!allowed.includes(req.body.status)) {
    return res.status(400).json({
      error: "وضعیت نامعتبر است."
    });
  }

  if (
    req.body.status === "لغو شده" &&
    o.status !== "لغو شده"
  ) {
    o.items.forEach(l => {
      const x = db.products.find(
        p => p.id === l.productId
      );

      if (x) x.stock += l.qty;
    });
  }

  o.status = req.body.status;
  save();
  res.json(o);
});

app.get("/api/plans", (req, res) => {
  res.json(
    (db.purchasePlans || []).filter(
      p => p.active !== false
    )
  );
});

app.post("/api/plans", admin, (req, res) => {
  const name = String(req.body.name || "").trim();

  if (!name) {
    return res.status(400).json({
      error: "نام طرح را وارد کنید."
    });
  }

  const plan = {
    id: Date.now(),
    name,
    description: String(req.body.description || ""),
    kind: String(req.body.kind || "custom"),
    active: true
  };

  db.purchasePlans.unshift(plan);
  save();
  res.json(plan);
});

app.delete("/api/plans/:id", admin, (req, res) => {
  db.purchasePlans = db.purchasePlans.filter(
    p => p.id !== Number(req.params.id)
  );

  save();
  res.json({ ok: true });
});

app.delete("/api/orders/:id", admin, (req, res) => {
  const i = db.orders.findIndex(
    o => o.id === Number(req.params.id)
  );

  if (i < 0) {
    return res.status(404).json({
      error: "فاکتور پیدا نشد."
    });
  }

  const o = db.orders[i];

  if (o.status !== "لغو شده") {
    o.items.forEach(l => {
      const p = db.products.find(
        x => x.id === l.productId
      );

      if (p) p.stock += l.qty;
    });
  }

  db.orders.splice(i, 1);
  save();
  res.json({ ok: true });
});// بررسی ساختار کد ملی
function normalizeDigits(value) {
  return String(value || "")
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

function isValidIranNationalCode(value) {
  const c = normalizeDigits(value).replace(/\D/g, "");

  if (
    !/^\d{10}$/.test(c) ||
    /^([0-9])\1{9}$/.test(c)
  ) {
    return false;
  }

  const check = Number(c[9]);
  let sum = 0;

  for (let i = 0; i < 9; i++) {
    sum += Number(c[i]) * (10 - i);
  }

  const r = sum % 11;

  return (
    (r < 2 && check === r) ||
    (r >= 2 && check === 11 - r)
  );
}

app.get("/api/identity/status", signed, (req, res) => {
  const user = db.users.find(
    u => u.id === req.session.user.id
  );

  res.json({
    status: user?.identityStatus || "not_started",
    submittedAt: user?.identitySubmittedAt || null,
    phone: req.session.user.phone
  });
});

app.post("/api/identity/verify", signed, (req, res) => {
  const nationalCode = normalizeDigits(
    req.body.nationalCode
  ).replace(/\D/g, "");

  if (!isValidIranNationalCode(nationalCode)) {
    return res.status(400).json({
      error: "کد ملی معتبر نیست؛ لطفاً ۱۰ رقم را بررسی کنید."
    });
  }

  const user = db.users.find(
    u => u.id === req.session.user.id
  );

  if (user) {
    user.identityStatus = "code_submitted";
    user.identitySubmittedAt = new Date().toISOString();
    save();
  }

  res.json({
    ok: true,
    status: "code_submitted",
    message: "کد ملی ثبت شد و ساختار آن بررسی شد. این مرحله تأیید رسمی هویت نیست."
  });
});

const XLSX = require("xlsx");

// خروجی اکسل مشتریان
app.get("/api/admin/customers-excel", admin, (req, res) => {
  try {
    const customers = db.users.filter(
      user => user.role !== "admin"
    );

    const rows = customers.map(user => {
      const orders = db.orders.filter(
        order => order.userId === user.id
      );

      const lastOrder = orders[0];

      return {
        "نام مشتری": user.name || "ثبت نشده",
        "شماره موبایل": user.phone || "",
        "تعداد سفارش": orders.length,
        "آخرین آدرس": lastOrder?.address || "ثبت نشده",
        "وضعیت کد ملی":
          user.identityStatus === "code_submitted"
            ? "ثبت شده"
            : "ثبت نشده",
        "تاریخ ثبت کد ملی":
          user.identitySubmittedAt || "—",
        "تاریخ عضویت": user.createdAt || "—"
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "مشتریان"
    );

    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx"
    });

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="customers.xlsx"'
    );

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.send(buffer);

  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "خطا در ساخت فایل اکسل"
    });
  }
});

// خروجی کامل اکسل
app.get("/api/admin/export-excel", admin, (req, res) => {
  try {
    const workbook = XLSX.utils.book_new();

    const customers = db.users
      .filter(u => u.role !== "admin")
      .map(u => ({
        "نام مشتری": u.name || "ثبت نشده",
        "شماره موبایل": u.phone || "",
        "وضعیت ثبت کد ملی":
          u.identityStatus === "code_submitted"
            ? "ثبت شده"
            : "ثبت نشده",
        "تاریخ عضویت": u.createdAt || ""
      }));

    const products = (db.products || []).map(p => ({
      "نام محصول": p.name || "",
      "دسته‌بندی": p.category || "",
      "قیمت": Number(p.price || 0),
      "موجودی": Number(p.stock || 0),
      "توضیحات": p.description || ""
    }));

    const orders = (db.orders || []).map(o => ({
      "کد سفارش": o.code || "",
      "نام مشتری": o.name || "",
      "شماره موبایل": o.phone || "",
      "محصولات": (o.items || [])
        .map(i => `${i.name} × ${i.qty}`)
        .join("، "),
      "مبلغ کالاها": Number(o.subtotal || 0),
      "هزینه ارسال": Number(o.shipping || 0),
      "مبلغ نهایی": Number(o.total || 0),
      "وضعیت سفارش": o.status || "",
      "وضعیت پرداخت": o.paymentStatus || "",
      "تاریخ سفارش": o.createdAt || ""
    }));

    const payments = (db.payments || []).map(p => ({
      "شناسه": p.id || "",
      "عنوان": p.title || "",
      "مبلغ": Number(p.amount || 0),
      "وضعیت": p.status || "",
      "تاریخ": p.createdAt || ""
    }));

    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(customers),
      "مشتریان"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(products),
      "محصولات"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(orders),
      "سفارش‌ها"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(payments),
      "پرداخت‌ها"
    );

    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx"
    });

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="emarat-crystal.xlsx"'
    );

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.send(buffer);

  } catch (error) {
    console.error("Excel export error:", error);
    res.status(500).json({
      error: "ساخت فایل اکسل ناموفق بود."
    });
  }
});

// پشتیبانی آنلاین عمارت کریستال

function supportMessageView(message) {
  return {
    id: message.id,
    senderRole: message.senderRole,
    senderName: message.senderName,
    text: message.text,
    createdAt: message.createdAt
  };
}

function getCustomerSupportChat(user) {
  return db.supportChats
    .filter(chat => chat.userId === user.id)
    .sort(
      (a, b) =>
        new Date(b.updatedAt) - new Date(a.updatedAt)
    )[0] || null;
}

// دریافت گفتگوی مشتری
app.get("/api/support/my", signed, (req, res) => {
  const chat = getCustomerSupportChat(req.session.user);

  if (!chat) {
    return res.json({
      conversation: null,
      messages: []
    });
  }

  chat.lastReadByCustomerAt = new Date().toISOString();
  save();

  res.json({
    conversation: {
      id: chat.id,
      status: chat.status,
      assignedTo: chat.assignedTo || null,
      updatedAt: chat.updatedAt
    },
    messages: (chat.messages || []).map(supportMessageView)
  });
});

// ارسال پیام مشتری
app.post("/api/support/my/messages", signed, (req, res) => {
  const text = String(req.body.text || "").trim();

  if (!text || text.length > 2000) {
    return res.status(400).json({
      error: "پیام باید بین ۱ تا ۲۰۰۰ نویسه باشد."
    });
  }

  let chat = getCustomerSupportChat(req.session.user);

  if (!chat || chat.status === "closed") {
    chat = {
      id: Date.now(),
      userId: req.session.user.id,
      userPhone: req.session.user.phone,
      userName: req.session.user.name || "مشتری",
      status: "open",
      assignedTo: null,
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastReadByCustomerAt: new Date().toISOString(),
      lastReadByAdminAt: null
    };

    db.supportChats.unshift(chat);
  }

  const message = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    senderRole: "customer",
    senderName: req.session.user.name || "مشتری",
    text,
    createdAt: new Date().toISOString()
  };

  chat.messages.push(message);
  chat.updatedAt = message.createdAt;
  chat.status = "open";

  save();

  res.json({
    ok: true,
    conversation: {
      id: chat.id,
      status: chat.status
    },
    message: supportMessageView(message)
  });
});

// فهرست گفتگوها برای مدیر
app.get("/api/admin/support/chats", admin, (req, res) => {
  const chats = [...db.supportChats]
    .sort(
      (a, b) =>
        new Date(b.updatedAt) - new Date(a.updatedAt)
    )
    .map(chat => {
      const last = (chat.messages || []).at(-1);

      const unread = (chat.messages || []).filter(m =>
        m.senderRole === "customer" &&
        (
          !chat.lastReadByAdminAt ||
          new Date(m.createdAt) >
            new Date(chat.lastReadByAdminAt)
        )
      ).length;

      return {
        id: chat.id,
        userId: chat.userId,
        userPhone: chat.userPhone,
        userName: chat.userName,
        status: chat.status,
        assignedTo: chat.assignedTo || null,
        updatedAt: chat.updatedAt,
        lastMessage: last ? last.text.slice(0, 100) : "",
        unread
      };
    });

  res.json(chats);
});

// مشاهده گفتگوی انتخاب‌شده توسط مدیر
app.get("/api/admin/support/chats/:id", admin, (req, res) => {
  const chat = db.supportChats.find(
    item => item.id === Number(req.params.id)
  );

  if (!chat) {
    return res.status(404).json({
      error: "گفتگو پیدا نشد."
    });
  }

  chat.lastReadByAdminAt = new Date().toISOString();
  save();

  res.json({
    conversation: {
      id: chat.id,
      userId: chat.userId,
      userPhone: chat.userPhone,
      userName: chat.userName,
      status: chat.status,
      assignedTo: chat.assignedTo || null,
      updatedAt: chat.updatedAt
    },
    messages: (chat.messages || []).map(supportMessageView)
  });
});

// پاسخ مدیر
app.post(
  "/api/admin/support/chats/:id/messages",
  admin,
  (req, res) => {
    const chat = db.supportChats.find(
      item => item.id === Number(req.params.id)
    );

    if (!chat) {
      return res.status(404).json({
        error: "گفتگو پیدا نشد."
      });
    }

    const text = String(req.body.text || "").trim();

    if (!text || text.length > 2000) {
      return res.status(400).json({
        error: "پیام باید بین ۱ تا ۲۰۰۰ نویسه باشد."
      });
    }

    const message = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      senderRole: "admin",
      senderName:
        req.session.user.name || "پشتیبانی عمارت کریستال",
      text,
      createdAt: new Date().toISOString()
    };

    chat.messages.push(message);
    chat.updatedAt = message.createdAt;
    chat.lastReadByAdminAt = message.createdAt;

    save();

    res.json({
      ok: true,
      message: supportMessageView(message)
    });
  }
);

// بستن یا باز کردن گفتگو
app.patch("/api/admin/support/chats/:id", admin, (req, res) => {
  const chat = db.supportChats.find(
    item => item.id === Number(req.params.id)
  );

  if (!chat) {
    return res.status(404).json({
      error: "گفتگو پیدا نشد."
    });
  }

  const status = String(req.body.status || "");

  if (!["open", "closed"].includes(status)) {
    return res.status(400).json({
      error: "وضعیت گفتگو نامعتبر است."
    });
  }

  chat.status = status;
  chat.updatedAt = new Date().toISOString();

  save();

  res.json({
    ok: true,
    status: chat.status
  });
});

app.get("/", (req, res) => {
  res.sendFile(
    path.join(__dirname, "public", "index.html")
  );
});

app.get("/style.css", (req, res) => {
  res.sendFile(
    path.join(__dirname, "public", "style.css")
  );
});

app.get("/app.js", (req, res) => {
  res.sendFile(
    path.join(__dirname, "public", "app.js")
  );
});

app.get("/sitemap.xml", (req, res) => {
  res.sendFile(
    path.join(__dirname, "public", "sitemap.xml")
  );
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `Emarat Crystal is running on port ${PORT}`
  );
});
