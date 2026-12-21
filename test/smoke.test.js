'use strict';
process.env.DATA_FILE = require('path').join(__dirname, 'test-data.json');
const fs = require('fs');
try { fs.unlinkSync(process.env.DATA_FILE); } catch {}
const app = require('../server/index.js');

let passed = 0, failed = 0;
const check = (name, cond) => { if (cond) { passed++; console.log('  ok -', name); } else { failed++; console.log('  FAIL -', name); } };

async function main() {
  const server = app.listen(0);
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (method, path, body, token) => {
    const res = await fetch(base + path, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  try {
    let r = await call('GET', '/health');
    check('health ok with 12 products', r.data.ok && r.data.products === 12);

    r = await call('GET', '/api/products?category=ERP');
    check('catalog category filter (2 ERP)', r.data.products.length === 2);
    r = await call('GET', '/api/products?search=khoroch');
    check('catalog search', r.data.products.length === 1 && r.data.products[0].name === 'Khoroch');
    r = await call('GET', '/api/products?maxPrice=500');
    check('catalog price filter', r.data.products.every((p) => p.fromPrice <= 500) && r.data.products.length >= 2);
    r = await call('GET', '/api/products?sort=priceAsc');
    check('catalog sort by price', r.data.products[0].fromPrice <= r.data.products[1].fromPrice);

    r = await call('POST', '/api/auth/login', { email: 'buyer@softstack.app', password: 'wrong' });
    check('wrong password rejected', r.status === 401);
    r = await call('POST', '/api/auth/login', { email: 'buyer@softstack.app', password: 'Demo@123' });
    check('buyer login', !!r.data.token && r.data.user.role === 'buyer');
    const buyer = r.data.token;

    r = await call('GET', '/api/my/subscriptions', null, buyer);
    check('buyer has 2 seeded subscriptions', r.data.subscriptions.length === 2);
    r = await call('GET', '/api/my/invoices', null, buyer);
    check('buyer has 2 seeded invoices', r.data.invoices.length === 2);

    const catalog = (await call('GET', '/api/products')).data.products;
    const devboard = catalog.find((p) => p.name === 'DevBoard');
    r = await call('POST', `/api/products/${devboard.id}/reviews`, { rating: 5, text: 'Great' }, buyer);
    check('review blocked before subscribing', r.status === 403);

    r = await call('POST', '/api/subscriptions', { productId: devboard.id, plan: 'Professional', billing: 'yearly' }, buyer);
    check('subscribe creates trial subscription', r.status === 201 && r.data.subscription.status === 'trial');
    check('yearly price is 10x monthly', r.data.subscription.amount === 8900);
    check('invoice generated', !!r.data.invoice.number && r.data.invoice.amount === 8900);
    const subId = r.data.subscription.id;

    r = await call('POST', '/api/subscriptions', { productId: devboard.id, plan: 'Starter', billing: 'monthly' }, buyer);
    check('duplicate subscription blocked', r.status === 400);

    r = await call('POST', `/api/products/${devboard.id}/reviews`, { rating: 5, text: 'Our team loves the boards.' }, buyer);
    check('subscriber can review', r.status === 201);

    r = await call('POST', `/api/subscriptions/${subId}/cancel`, {}, buyer);
    check('cancel subscription', r.data.subscription.status === 'cancelled');

    r = await call('POST', '/api/auth/login', { email: 'seller@softstack.app', password: 'Demo@123' });
    const seller = r.data.token;
    check('seller login', r.data.user.role === 'seller');
    r = await call('GET', '/api/seller/products', null, seller);
    check('seller owns 3 products', r.data.products.length === 3);
    r = await call('GET', '/api/seller/stats', null, seller);
    check('seller stats with commission', typeof r.data.netEarnings === 'number' && r.data.commission >= 0);

    r = await call('POST', '/api/seller/products', {
      name: 'HisabBook', category: 'Finance', tagline: 'Shop accounting made simple',
      description: 'Daily hisab for small shops.', features: ['Daily ledger', 'Due reminders'],
      starter: 290, professional: 590, enterprise: 1290, trialDays: 14, demoUrl: 'https://example.com',
    }, seller);
    check('seller submits product as pending', r.status === 201 && r.data.product.status === 'pending');
    const pendingId = r.data.product.id;
    r = await call('GET', '/api/products?search=hisabbook');
    check('pending product hidden from catalog', r.data.products.length === 0);

    r = await call('POST', '/api/auth/login', { email: 'admin@softstack.app', password: 'Admin@123' });
    const admin = r.data.token;
    check('admin login', r.data.user.role === 'admin');
    r = await call('GET', '/api/admin/overview', null, admin);
    check('admin overview counts pending', r.data.pending === 1 && r.data.products === 13);
    r = await call('POST', `/api/admin/products/${pendingId}/approve`, {}, admin);
    check('admin approves product', r.data.product.status === 'approved');
    r = await call('GET', '/api/products?search=hisabbook');
    check('approved product now in catalog', r.data.products.length === 1);

    r = await call('POST', '/api/auth/register', { name: 'New Seller', email: 'newseller@test.app', password: 'Secret@123', role: 'seller', vendorName: 'Test Labs' });
    check('register as seller', r.status === 201 && r.data.user.role === 'seller' && r.data.user.vendorName === 'Test Labs');
  } finally {
    server.close();
    try { fs.unlinkSync(process.env.DATA_FILE); } catch {}
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
