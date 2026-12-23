'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'softstack-dev-secret';
const DATA_FILE = process.env.DATA_FILE || (process.env.VERCEL ? '/tmp/data.json' : path.join(__dirname, 'data.json'));
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const daysFromNow = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
const CATEGORIES = ['ERP', 'E-Commerce', 'Education', 'Healthcare', 'Finance', 'Productivity', 'Realtime', 'Media'];

/* Seed IDs must be deterministic: on Vercel each serverless instance seeds
   its own /tmp copy, so random UUIDs would differ between the instance that
   served the catalog list and the one serving the product detail (404). */
const slugId = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const SEED_USER_IDS = { 'buyer@softstack.app': 'user-demo-buyer', 'seller@softstack.app': 'user-demo-seller', 'admin@softstack.app': 'user-platform-admin' };
const SEED_PRODUCT_NAMES = ['BazarERP', 'SutaERP', 'ShebaERP', 'BazaarBD', 'CodePath', 'StreamBD', 'FoodFleet', 'ClinicCare', 'DevBoard', 'Khoroch', 'CollabBoard', 'Bondhu Porikkha'];

function seed() {
  const buyerId = SEED_USER_IDS['buyer@softstack.app'], sellerId = SEED_USER_IDS['seller@softstack.app'], adminId = SEED_USER_IDS['admin@softstack.app'];
  const users = [
    { id: buyerId, name: 'Demo Buyer', email: 'buyer@softstack.app', role: 'buyer', vendorName: '', passwordHash: bcrypt.hashSync('Demo@123', 10), createdAt: now() },
    { id: sellerId, name: 'Demo Seller', email: 'seller@softstack.app', role: 'seller', vendorName: 'SoftStack Studio', passwordHash: bcrypt.hashSync('Demo@123', 10), createdAt: now() },
    { id: adminId, name: 'Platform Admin', email: 'admin@softstack.app', role: 'admin', vendorName: 'SoftStack', passwordHash: bcrypt.hashSync('Admin@123', 10), createdAt: now() },
  ];
  const plans = (s, p, e) => [
    { name: 'Starter', monthly: s, yearly: s * 10 },
    { name: 'Professional', monthly: p, yearly: p * 10 },
    { name: 'Enterprise', monthly: e, yearly: e * 10 },
  ];
  const P = (name, vendor, ownerId, category, tagline, description, features, s, p, e, rating, reviewsCount, subscribers, trialDays, monogram, color, demoUrl, featured, ageDays) => ({
    id: slugId(name), name, vendor, ownerId, category, tagline, description, features,
    plans: plans(s, p, e), rating, reviewsCount, subscribers, delivery: 'SaaS',
    trialDays, monogram, color, demoUrl, status: 'approved', featured: !!featured,
    createdAt: daysFromNow(-ageDays),
  });
  const products = [
    P('BazarERP', 'Pirthe Labs', null, 'ERP', 'SME trading & distribution ERP', 'Complete trading ERP for Bangladeshi SMEs: purchase, sales, invoicing, multi-branch stock, dues ledger and profit & loss, with role-based approvals and audit log.', ['Purchase & sales invoicing', 'Multi-branch inventory', 'Customer dues ledger', 'P&L and printable reports', 'Approval workflow & audit log'], 1490, 3490, 7990, 4.8, 126, 1840, 14, 'Bz', '#8fae94', 'https://bazarerp.vercel.app', true, 120),
    P('SutaERP', 'Pirthe Labs', null, 'ERP', 'Garment factory ERP', 'Garments ERP covering HR, attendance, overtime payroll, merchandising orders, sewing-line efficiency, shipment tracking and compliance.', ['HR & overtime payroll', 'Order & line efficiency', 'Shipment countdown', 'Compliance tracking', 'Approvals inbox'], 2490, 5490, 11990, 4.9, 98, 1320, 14, 'Su', '#9aa3c7', 'https://sutaerp.vercel.app', true, 110),
    P('ShebaERP', 'Pirthe Labs', null, 'Healthcare', 'Hospital & pharmacy ERP', 'Hospital management with patients, appointments, bed management, billing, pharmacy stock with expiry alerts and lab reports.', ['Patient & appointment desk', 'Bed management', 'Billing & pharmacy', 'Medicine expiry alerts', 'Lab reports'], 1990, 4490, 9990, 4.7, 87, 960, 14, 'Sh', '#8fc7a8', 'https://shebaerp.vercel.app', true, 100),
    P('BazaarBD', 'Dhaka Cloud Works', null, 'E-Commerce', 'Multi-vendor marketplace platform', 'Launch your own marketplace: buyer, seller and admin panels, transactional checkout with stock control, coupons, commission and seller payouts, Google login.', ['Multi-vendor storefronts', 'Transactional checkout', 'Coupons & flash sales', '8% commission engine', 'Verified-buyer reviews'], 990, 2490, 5990, 4.8, 214, 3210, 7, 'Bb', '#d9a07a', 'https://bazaarbd-o49i.onrender.com', true, 90),
    P('CodePath', 'NexaSoft BD', null, 'Education', 'Online course platform', 'Sell and deliver online courses with lesson player, progress tracking, quizzes and printable certificates.', ['Course catalog & modules', 'Lesson player & progress', 'Quizzes with server grading', 'Certificates', 'Demo checkout'], 790, 1790, 3990, 4.6, 143, 2210, 7, 'Cp', '#9db4a8', 'https://codepath-zeta-five.vercel.app', false, 80),
    P('StreamBD', 'NexaSoft BD', null, 'Media', 'Video streaming platform', 'YouTube-style streaming for your brand: channels, subscriptions, comments, trending and upload studio.', ['Channels & subscriptions', 'Trending & search', 'Comments & likes', 'Upload studio', 'Watch history'], 1290, 2990, 6990, 4.5, 176, 4100, 7, 'St', '#8fb0d9', 'https://streambd-mu.vercel.app', true, 20),
    P('FoodFleet', 'Dhaka Cloud Works', null, 'E-Commerce', 'Food delivery with live tracking', 'Food delivery platform with restaurant menus, cart, promo codes and animated live rider tracking on a map.', ['Restaurant & menu manager', 'Cart & promo codes', 'Live rider tracking map', 'Order timeline & ETA', 'Admin console'], 1190, 2790, 6490, 4.7, 158, 2870, 7, 'Ff', '#d9a07a', 'https://foodfleet-two.vercel.app', false, 18),
    P('ClinicCare', 'SoftStack Studio', sellerId, 'Healthcare', 'Doctor appointment system', 'Clinic appointment booking with specialty search, 14-day slots, double-booking prevention and admin desk.', ['Doctor directory', 'Slot booking, no double-book', 'Serial numbers', 'Patient history', 'Admin dashboard'], 690, 1490, 3490, 4.6, 92, 1180, 14, 'Cc', '#8fc7a8', 'https://cliniccare-two.vercel.app', false, 60),
    P('DevBoard', 'SoftStack Studio', sellerId, 'Productivity', 'Kanban task manager', 'Team boards with drag-and-drop cards, checklists, labels, due dates and progress stats.', ['Drag-and-drop boards', 'Checklists & labels', 'Due dates & overdue alerts', 'Search & filters', 'Team stats'], 390, 890, 1990, 4.7, 231, 3650, 14, 'Db', '#7fb8ad', 'https://devboard-indol-rho.vercel.app', false, 55),
    P('Khoroch', 'SoftStack Studio', sellerId, 'Finance', 'Expense tracker in taka', 'Personal and small-team finance: income/expense, budgets, category charts, monthly reports and CSV export.', ['Income & expense ledger', 'Budgets with alerts', 'Charts & monthly report', 'bKash/Nagad/Card tracking', 'CSV export'], 190, 490, 990, 4.8, 305, 5240, 14, 'Kh', '#d4b978', 'https://khoroch-sooty.vercel.app', true, 50),
    P('CollabBoard', 'NexaSoft BD', null, 'Realtime', 'Real-time collaborative whiteboard', 'Draw together live: rooms, live cursors, sticky notes, shapes, chat and PNG export over Socket.IO.', ['Live cursors & presence', 'Sticky notes & shapes', 'Room chat', 'PNG export', 'Share-link rooms'], 590, 1290, 2990, 4.6, 74, 1490, 7, 'Cb', '#b3a6d9', 'https://collabboard-1o0e.onrender.com', false, 15),
    P('Bondhu Porikkha', 'Dhaka Cloud Works', null, 'Media', 'Viral friend-quiz links', 'Engagement quiz app: create a quiz, share one link, friends answer and get scores. Data lives inside the URL, no database needed.', ['30-question bank', 'Shareable quiz links', 'Score cards', 'Custom questions', 'Best-friend rankings'], 290, 690, 1490, 4.4, 412, 8930, 7, 'Bp', '#c79aa8', 'https://bondhu-porikkha.onrender.com', false, 70),
  ];
  const byName = (n) => products.find((p) => p.name === n);
  const subs = [
    { id: 'sub-seed-bazarerp', userId: buyerId, productId: byName('BazarERP').id, plan: 'Professional', billing: 'monthly', amount: 3490, status: 'active', startedAt: daysFromNow(-12), renewDate: daysFromNow(18) },
    { id: 'sub-seed-khoroch', userId: buyerId, productId: byName('Khoroch').id, plan: 'Starter', billing: 'monthly', amount: 190, status: 'trial', startedAt: daysFromNow(-3), renewDate: daysFromNow(11) },
  ];
  const invoices = subs.map((s, i) => ({
    id: 'invoice-seed-' + (1001 + i), number: 'INV-2026-' + (1001 + i), userId: buyerId, subscriptionId: s.id,
    productName: byName(i === 0 ? 'BazarERP' : 'Khoroch').name, plan: s.plan, billing: s.billing,
    amount: s.amount, status: s.status === 'trial' ? 'trial' : 'paid', date: s.startedAt,
  }));
  const reviewSeed = [
    ['BazarERP', 'Rahim Uddin', 5, 'Dues ledger and branch stock finally in one place. Our audit time halved.'],
    ['BazarERP', 'Sharmin Akter', 5, 'Approval flow matches how our trading office actually works.'],
    ['Khoroch', 'Tanvir Hasan', 5, 'Simple, fast, and the budget alerts actually keep me honest.'],
    ['StreamBD', 'Nusrat Jahan', 4, 'Clean player and trending page. Would love scheduled premieres.'],
    ['SutaERP', 'Ariful Islam', 5, 'Line efficiency and shipment countdown on one dashboard — exactly what merchandisers need.'],
    ['DevBoard', 'Mim Chowdhury', 5, 'Our whole team moved from spreadsheets in a day.'],
  ];
  const reviews = reviewSeed.map(([pn, name, rating, text], i) => ({
    id: 'review-seed-' + (i + 1), productId: byName(pn).id, userId: null, name, rating, text, createdAt: daysFromNow(-(30 - i * 4)),
  }));
  return { users, products, subscriptions: subs, invoices, reviews, invoiceSeq: 1003 };
}

/* Older data files carry random seed IDs; remap them to the deterministic
   ones (and every reference) so a warm instance cannot serve stale IDs. */
function migrateSeedIds(data) {
  const remap = new Map();
  for (const u of data.users || []) {
    const fixed = SEED_USER_IDS[u.email];
    if (fixed && u.id !== fixed) { remap.set(u.id, fixed); u.id = fixed; }
  }
  for (const p of data.products || []) {
    if (SEED_PRODUCT_NAMES.includes(p.name)) {
      const fixed = slugId(p.name);
      if (p.id !== fixed) { remap.set(p.id, fixed); p.id = fixed; }
    }
  }
  if (!remap.size) return false;
  const fix = (v) => remap.get(v) || v;
  for (const p of data.products || []) p.ownerId = p.ownerId ? fix(p.ownerId) : p.ownerId;
  for (const s of data.subscriptions || []) { s.userId = fix(s.userId); s.productId = fix(s.productId); }
  for (const i of data.invoices || []) i.userId = fix(i.userId);
  for (const r of data.reviews || []) { r.productId = fix(r.productId); if (r.userId) r.userId = fix(r.userId); }
  return true;
}

let db;
if (fs.existsSync(DATA_FILE)) {
  db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (migrateSeedIds(db)) save();
} else {
  db = seed();
  save();
}
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2)); }

app.use(express.json());
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, vendorName: u.vendorName });
const sign = (u) => jwt.sign({ id: u.id, email: u.email, role: u.role }, JWT_SECRET, { expiresIn: '7d' });
const productById = (pid) => db.products.find((p) => p.id === pid);
const fromPrice = (p) => Math.min(...p.plans.map((pl) => pl.monthly));

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.users.find((u) => u.id === payload.id);
    if (!user) return bad(res, 'User not found', 401);
    req.user = user;
    next();
  } catch { return bad(res, 'Login required', 401); }
}
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : bad(res, 'Not allowed for your role', 403);

app.get('/health', (req, res) => res.json({ ok: true, service: 'softstack', products: db.products.filter((p) => p.status === 'approved').length }));

/* ---------- Auth ---------- */
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role, vendorName } = req.body || {};
  if (!name || !email || !password) return bad(res, 'Name, email and password are required');
  if (db.users.some((u) => u.email.toLowerCase() === String(email).toLowerCase())) return bad(res, 'Email already registered');
  const user = {
    id: id(), name, email: String(email).toLowerCase(),
    role: role === 'seller' ? 'seller' : 'buyer',
    vendorName: role === 'seller' ? (vendorName || name) : '',
    passwordHash: bcrypt.hashSync(password, 10), createdAt: now(),
  };
  db.users.push(user); save();
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.users.find((u) => u.email === String(email || '').toLowerCase());
  if (!user || !bcrypt.compareSync(password || '', user.passwordHash)) return bad(res, 'Invalid email or password', 401);
  res.json({ token: sign(user), user: publicUser(user) });
});
app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

/* ---------- Catalog ---------- */
app.get('/api/categories', (req, res) => {
  const approved = db.products.filter((p) => p.status === 'approved');
  res.json({ categories: CATEGORIES.map((c) => ({ name: c, count: approved.filter((p) => p.category === c).length })) });
});
app.get('/api/products', (req, res) => {
  const { search = '', category = '', maxPrice = '', minRating = '', sort = 'popular' } = req.query;
  let list = db.products.filter((p) => p.status === 'approved');
  const q = String(search).toLowerCase();
  if (q) list = list.filter((p) => (p.name + ' ' + p.tagline + ' ' + p.vendor + ' ' + p.category).toLowerCase().includes(q));
  if (category) list = list.filter((p) => p.category === category);
  if (maxPrice) list = list.filter((p) => fromPrice(p) <= Number(maxPrice));
  if (minRating) list = list.filter((p) => p.rating >= Number(minRating));
  const sorters = {
    popular: (a, b) => b.subscribers - a.subscribers,
    rating: (a, b) => b.rating - a.rating,
    priceAsc: (a, b) => fromPrice(a) - fromPrice(b),
    priceDesc: (a, b) => fromPrice(b) - fromPrice(a),
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  };
  list = [...list].sort(sorters[sort] || sorters.popular);
  res.json({ products: list.map((p) => ({ ...p, fromPrice: fromPrice(p) })) });
});
app.get('/api/products/:pid', (req, res) => {
  const p = productById(req.params.pid);
  if (!p || p.status !== 'approved') return bad(res, 'Product not found', 404);
  const reviews = db.reviews.filter((r) => r.productId === p.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const related = db.products.filter((x) => x.id !== p.id && x.status === 'approved' && x.category === p.category)
    .map((x) => ({ ...x, fromPrice: fromPrice(x) }));
  res.json({ product: { ...p, fromPrice: fromPrice(p) }, reviews, related });
});
app.post('/api/products/:pid/reviews', auth, (req, res) => {
  const p = productById(req.params.pid);
  if (!p) return bad(res, 'Product not found', 404);
  const subscribed = db.subscriptions.some((s) => s.userId === req.user.id && s.productId === p.id && s.status !== 'cancelled');
  if (!subscribed) return bad(res, 'Only subscribers can review this product', 403);
  const rating = Math.max(1, Math.min(5, Number(req.body.rating) || 0));
  if (!rating || !req.body.text) return bad(res, 'Rating and review text are required');
  const review = { id: id(), productId: p.id, userId: req.user.id, name: req.user.name, rating, text: String(req.body.text), createdAt: daysFromNow(0) };
  db.reviews.push(review);
  p.reviewsCount += 1;
  p.rating = Math.round(((p.rating * (p.reviewsCount - 1) + rating) / p.reviewsCount) * 10) / 10;
  save();
  res.status(201).json({ review, product: { ...p, fromPrice: fromPrice(p) } });
});

/* ---------- Subscriptions & invoices ---------- */
app.post('/api/subscriptions', auth, (req, res) => {
  const { productId, plan, billing } = req.body || {};
  const p = productById(productId);
  if (!p || p.status !== 'approved') return bad(res, 'Product not found', 404);
  const chosen = p.plans.find((pl) => pl.name === plan) || p.plans[0];
  const cycle = billing === 'yearly' ? 'yearly' : 'monthly';
  const duplicate = db.subscriptions.some((s) => s.userId === req.user.id && s.productId === p.id && s.status !== 'cancelled');
  if (duplicate) return bad(res, 'You already have an active subscription to this product');
  const amount = cycle === 'yearly' ? chosen.yearly : chosen.monthly;
  const sub = {
    id: id(), userId: req.user.id, productId: p.id, plan: chosen.name, billing: cycle, amount,
    status: p.trialDays > 0 ? 'trial' : 'active', startedAt: daysFromNow(0),
    renewDate: daysFromNow((p.trialDays || 0) + (cycle === 'yearly' ? 365 : 30)),
  };
  db.subscriptions.push(sub);
  p.subscribers += 1;
  const invoice = {
    id: id(), number: 'INV-2026-' + (db.invoiceSeq++), userId: req.user.id, subscriptionId: sub.id,
    productName: p.name, plan: chosen.name, billing: cycle, amount,
    status: sub.status === 'trial' ? 'trial' : 'paid', date: daysFromNow(0),
  };
  db.invoices.push(invoice); save();
  res.status(201).json({ subscription: { ...sub, productName: p.name, monogram: p.monogram, color: p.color }, invoice });
});
app.get('/api/my/subscriptions', auth, (req, res) => {
  const list = db.subscriptions.filter((s) => s.userId === req.user.id).map((s) => {
    const p = productById(s.productId) || {};
    return { ...s, productName: p.name, monogram: p.monogram, color: p.color, demoUrl: p.demoUrl, vendor: p.vendor };
  });
  res.json({ subscriptions: list });
});
app.post('/api/subscriptions/:sid/cancel', auth, (req, res) => {
  const s = db.subscriptions.find((x) => x.id === req.params.sid && x.userId === req.user.id);
  if (!s) return bad(res, 'Subscription not found', 404);
  s.status = 'cancelled'; save();
  res.json({ subscription: s });
});
app.get('/api/my/invoices', auth, (req, res) => {
  res.json({ invoices: db.invoices.filter((i) => i.userId === req.user.id).sort((a, b) => b.date.localeCompare(a.date)) });
});

/* ---------- Seller Center ---------- */
app.get('/api/seller/products', auth, requireRole('seller', 'admin'), (req, res) => {
  res.json({ products: db.products.filter((p) => p.ownerId === req.user.id).map((p) => ({ ...p, fromPrice: fromPrice(p) })) });
});
app.get('/api/seller/stats', auth, requireRole('seller', 'admin'), (req, res) => {
  const mine = db.products.filter((p) => p.ownerId === req.user.id);
  const myIds = new Set(mine.map((p) => p.id));
  const subs = db.subscriptions.filter((s) => myIds.has(s.productId) && s.status !== 'cancelled');
  const gross = subs.reduce((sum, s) => sum + s.amount, 0);
  res.json({
    products: mine.length, approved: mine.filter((p) => p.status === 'approved').length,
    pending: mine.filter((p) => p.status === 'pending').length,
    subscribers: mine.reduce((sum, p) => sum + p.subscribers, 0),
    activeSubscriptions: subs.length, grossRevenue: gross,
    commission: Math.round(gross * 0.15), netEarnings: gross - Math.round(gross * 0.15),
  });
});
function productFromBody(body, base) {
  const s = Math.max(0, Number(body.starter) || 0), p = Math.max(0, Number(body.professional) || 0), e = Math.max(0, Number(body.enterprise) || 0);
  return {
    ...base,
    name: String(body.name || base.name || '').trim(),
    category: CATEGORIES.includes(body.category) ? body.category : (base.category || 'Productivity'),
    tagline: String(body.tagline || base.tagline || ''),
    description: String(body.description || base.description || ''),
    features: Array.isArray(body.features) ? body.features.filter(Boolean) : (base.features || []),
    plans: [
      { name: 'Starter', monthly: s, yearly: s * 10 },
      { name: 'Professional', monthly: p, yearly: p * 10 },
      { name: 'Enterprise', monthly: e, yearly: e * 10 },
    ],
    trialDays: Math.max(0, Number(body.trialDays) || 0),
    demoUrl: String(body.demoUrl || base.demoUrl || ''),
    monogram: String(body.name || base.name || 'SS').replace(/[^A-Za-z]/g, '').slice(0, 2) || 'SS',
  };
}
app.post('/api/seller/products', auth, requireRole('seller', 'admin'), (req, res) => {
  if (!req.body.name) return bad(res, 'Product name is required');
  const product = productFromBody(req.body, {
    id: id(), vendor: req.user.vendorName || req.user.name, ownerId: req.user.id,
    rating: 0, reviewsCount: 0, subscribers: 0, delivery: 'SaaS', color: '#b8a07f',
    status: 'pending', featured: false, createdAt: daysFromNow(0),
  });
  db.products.push(product); save();
  res.status(201).json({ product });
});
app.put('/api/seller/products/:pid', auth, requireRole('seller', 'admin'), (req, res) => {
  const idx = db.products.findIndex((p) => p.id === req.params.pid && p.ownerId === req.user.id);
  if (idx < 0) return bad(res, 'Product not found', 404);
  db.products[idx] = { ...productFromBody(req.body, db.products[idx]), status: 'pending' };
  save();
  res.json({ product: db.products[idx] });
});

/* ---------- Admin ---------- */
app.get('/api/admin/overview', auth, requireRole('admin'), (req, res) => {
  const active = db.subscriptions.filter((s) => s.status !== 'cancelled');
  const gross = db.invoices.filter((i) => i.status === 'paid').reduce((sum, i) => sum + i.amount, 0);
  res.json({
    products: db.products.length,
    approved: db.products.filter((p) => p.status === 'approved').length,
    pending: db.products.filter((p) => p.status === 'pending').length,
    users: db.users.length, sellers: db.users.filter((u) => u.role === 'seller').length,
    activeSubscriptions: active.length, grossRevenue: gross,
    commission: Math.round(gross * 0.15),
  });
});
app.get('/api/admin/products', auth, requireRole('admin'), (req, res) => {
  res.json({ products: db.products.map((p) => ({ ...p, fromPrice: fromPrice(p) })) });
});
app.get('/api/admin/users', auth, requireRole('admin'), (req, res) => {
  res.json({ users: db.users.map(publicUser) });
});
app.post('/api/admin/products/:pid/:action', auth, requireRole('admin'), (req, res) => {
  const p = productById(req.params.pid);
  if (!p) return bad(res, 'Product not found', 404);
  if (req.params.action === 'approve') p.status = 'approved';
  else if (req.params.action === 'reject') p.status = 'rejected';
  else return bad(res, 'Unknown action');
  save();
  res.json({ product: p });
});

/* ---------- Static ---------- */
const distDir = path.join(__dirname, '..', 'dist');
app.use(express.static(distDir));
app.get(/^(?!\/api\/).*/, (req, res) => {
  const indexFile = path.join(distDir, 'index.html');
  if (fs.existsSync(indexFile)) return res.sendFile(indexFile);
  res.json({ ok: true, service: 'softstack', note: 'Frontend not built yet. Run npm run build.' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log('SoftStack running on http://localhost:' + PORT));
}
module.exports = app;
