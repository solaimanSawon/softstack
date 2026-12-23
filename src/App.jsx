import React, { useEffect, useState } from 'react';

const taka = (n) => '৳' + Number(n || 0).toLocaleString('en-IN');
const stars = (r) => '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r));

async function api(path, opts = {}, token) {
  const res = await fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(opts.headers || {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function LogoTile({ p, size = 52 }) {
  return <div className="logo-tile" style={{ width: size, height: size, color: p.color, borderColor: p.color + '55', background: p.color + '14' }}>{p.monogram}</div>;
}

function ProductCard({ p, open }) {
  return (
    <article className="card product-card" onClick={() => open(p)}>
      <div className="pc-top"><LogoTile p={p} /><div><h3>{p.name}</h3><span className="muted small">by {p.vendor}</span></div></div>
      <p className="tagline">{p.tagline}</p>
      <div className="pc-meta">
        <span className="stars">{stars(p.rating)}</span><span>{p.rating ? p.rating.toFixed(1) : 'New'} ({p.reviewsCount})</span>
      </div>
      <div className="pc-meta"><span className="chip">{p.category}</span><span className="chip">{p.delivery}</span>{p.trialDays > 0 && <span className="chip accent-chip">{p.trialDays}-day trial</span>}</div>
      <div className="pc-foot"><span className="muted small">{p.subscribers.toLocaleString()} subscribers</span><span className="price">from {taka(p.fromPrice)}<small>/mo</small></span></div>
    </article>
  );
}

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('softstack_user') || 'null'));
  const [token, setToken] = useState(() => localStorage.getItem('softstack_token') || '');
  const [view, setView] = useState({ name: 'home' });
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [authOpen, setAuthOpen] = useState(false);
  const [notice, setNotice] = useState('');

  const flash = (m) => { setNotice(m); setTimeout(() => setNotice(''), 3500); };
  const loadCatalog = async () => {
    const [p, c] = await Promise.all([api('/api/products?sort=popular'), api('/api/categories')]);
    setProducts(p.products); setCategories(c.categories);
  };
  useEffect(() => { loadCatalog().catch((e) => flash(e.message)); }, []);

  const login = (data) => {
    setToken(data.token); setUser(data.user);
    localStorage.setItem('softstack_token', data.token);
    localStorage.setItem('softstack_user', JSON.stringify(data.user));
    setAuthOpen(false); flash('Welcome, ' + data.user.name);
  };
  const logout = () => {
    setToken(''); setUser(null);
    localStorage.removeItem('softstack_token'); localStorage.removeItem('softstack_user');
    setView({ name: 'home' });
  };
  const go = (name, extra = {}) => { setView({ name, ...extra }); window.scrollTo(0, 0); };
  const openProduct = (p) => go('product', { productId: p.id });
  const requireAuth = () => { if (!user) { setAuthOpen(true); return false; } return true; };

  return (
    <div className="shell">
      <header className="topbar">
        <button className="brand" onClick={() => go('home')}><span className="brand-mark">S</span>Soft<span className="accent">Stack</span></button>
        <nav className="topnav">
          <button onClick={() => go('catalog')}>Catalog</button>
          <button onClick={() => go('catalog', { category: 'ERP' })}>ERP</button>
          <button onClick={() => go('catalog', { category: 'E-Commerce' })}>E-Commerce</button>
          <button onClick={() => go('catalog', { category: 'Healthcare' })}>Healthcare</button>
        </nav>
        <div className="top-actions">
          {user ? (<>
            <button className="ghost" onClick={() => go('subscriptions')}>My Subscriptions</button>
            {(user.role === 'seller' || user.role === 'admin') && <button className="ghost" onClick={() => go('seller')}>Seller Center</button>}
            {user.role === 'admin' && <button className="ghost" onClick={() => go('admin')}>Admin</button>}
            <span className="avatar" title={user.email}>{user.name.slice(0, 1)}</span>
            <button className="ghost" onClick={logout}>Log out</button>
          </>) : <button className="primary" onClick={() => setAuthOpen(true)}>Sign in</button>}
        </div>
      </header>

      {notice && <div className="notice">{notice}</div>}

      {view.name === 'home' && <Home products={products} categories={categories} go={go} open={openProduct} />}
      {view.name === 'catalog' && <Catalog key={view.category || 'all'} initialCategory={view.category || ''} initialSearch={view.search || ''} open={openProduct} />}
      {view.name === 'product' && <ProductPage id={view.productId} user={user} token={token} requireAuth={requireAuth} go={go} flash={flash} open={openProduct} />}
      {view.name === 'checkout' && <Checkout product={view.product} plan={view.plan} billing={view.billing} token={token} go={go} flash={flash} />}
      {view.name === 'subscriptions' && <Subscriptions token={token} flash={flash} go={go} />}
      {view.name === 'seller' && <SellerCenter token={token} user={user} flash={flash} />}
      {view.name === 'admin' && <Admin token={token} flash={flash} />}

      <footer className="footer">
        <span>SoftStack — software marketplace for Bangladeshi businesses.</span>
        <span className="mono">ERP · E-COMMERCE · HEALTHCARE · FINANCE · PRODUCTIVITY</span>
      </footer>
      {authOpen && <AuthModal close={() => setAuthOpen(false)} onLogin={login} />}
    </div>
  );
}

function Home({ products, categories, go, open }) {
  const [q, setQ] = useState('');
  const featured = products.filter((p) => p.featured);
  const trending = [...products].sort((a, b) => b.subscribers - a.subscribers).slice(0, 4);
  const fresh = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  const section = (title, list) => (
    <section className="section"><div className="section-head"><h2>{title}</h2><button className="ghost" onClick={() => go('catalog')}>View all →</button></div>
      <div className="grid">{list.map((p) => <ProductCard key={p.id} p={p} open={open} />)}</div></section>
  );
  return (
    <main>
      <section className="hero">
        <p className="mono accent">SOFTWARE MARKETPLACE · BANGLADESH</p>
        <h1>Business software,<br />ready to subscribe.</h1>
        <p className="hero-sub">Discover ERP, e-commerce, healthcare and productivity tools built for Bangladeshi businesses. Compare plans, start a free trial, manage everything in one account.</p>
        <form className="hero-search" onSubmit={(e) => { e.preventDefault(); go('catalog', { search: q }); }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ERP, pharmacy, delivery, finance…" />
          <button className="primary" type="submit">Search</button>
        </form>
        <div className="hero-stats">
          <span><strong>{products.length}</strong> products</span>
          <span><strong>{products.reduce((s, p) => s + p.subscribers, 0).toLocaleString()}</strong> subscribers</span>
          <span><strong>15%</strong> seller commission</span>
          <span><strong>৳</strong> local pricing</span>
        </div>
      </section>
      <section className="section">
        <div className="section-head"><h2>Browse by category</h2></div>
        <div className="cat-grid">
          {categories.map((c) => (
            <button key={c.name} className="card cat-tile" onClick={() => go('catalog', { category: c.name })}>
              <strong>{c.name}</strong><span className="muted small">{c.count} product{c.count === 1 ? '' : 's'}</span>
            </button>
          ))}
        </div>
      </section>
      {section('Featured products', featured)}
      {section('Trending now', trending)}
      {section('New arrivals', fresh)}
    </main>
  );
}

function Catalog({ initialCategory, initialSearch, open }) {
  const [list, setList] = useState([]);
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [sort, setSort] = useState('popular');
  useEffect(() => {
    const params = new URLSearchParams({ search, category, maxPrice, minRating, sort });
    api('/api/products?' + params).then((d) => setList(d.products)).catch(() => setList([]));
  }, [search, category, maxPrice, minRating, sort]);
  const cats = ['', 'ERP', 'E-Commerce', 'Education', 'Healthcare', 'Finance', 'Productivity', 'Realtime', 'Media'];
  return (
    <main className="page">
      <p className="mono accent">CATALOG</p><h1>All software</h1>
      <div className="filters card">
        <input placeholder="Search products or vendors…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>{cats.map((c) => <option key={c} value={c}>{c || 'All categories'}</option>)}</select>
        <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}>
          <option value="">Any price</option><option value="500">Under ৳500/mo</option><option value="1000">Under ৳1,000/mo</option><option value="2000">Under ৳2,000/mo</option>
        </select>
        <select value={minRating} onChange={(e) => setMinRating(e.target.value)}>
          <option value="">Any rating</option><option value="4.5">4.5 & up</option><option value="4.7">4.7 & up</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="popular">Most subscribers</option><option value="rating">Highest rated</option>
          <option value="priceAsc">Price: low to high</option><option value="priceDesc">Price: high to low</option><option value="newest">Newest</option>
        </select>
      </div>
      <p className="muted">{list.length} product{list.length === 1 ? '' : 's'} found</p>
      <div className="grid">{list.map((p) => <ProductCard key={p.id} p={p} open={open} />)}</div>
      {list.length === 0 && <div className="card empty">No products match those filters yet.</div>}
    </main>
  );
}

function ProductPage({ id, user, token, requireAuth, go, flash, open }) {
  const [data, setData] = useState(null);
  const [billing, setBilling] = useState('monthly');
  const [plan, setPlan] = useState('Professional');
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [error, setError] = useState('');
  const load = () => api('/api/products/' + id).then((d) => { setData(d); setError(''); }).catch((e) => { setError(e.message); flash(e.message); });
  useEffect(() => { setData(null); setError(''); load(); }, [id]);
  if (!data && error) return (
    <main className="page">
      <button className="ghost" onClick={() => go('catalog')}>← Back to catalog</button>
      <div className="card empty"><p>{error}</p><button className="primary" onClick={load}>Try again</button></div>
    </main>
  );
  if (!data) return <main className="page"><p className="muted">Loading product…</p></main>;
  const p = data.product;
  const subscribe = () => { if (requireAuth()) go('checkout', { product: p, plan, billing }); };
  const submitReview = async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    try {
      await api(`/api/products/${p.id}/reviews`, { method: 'POST', body: { rating: reviewRating, text: reviewText } }, token);
      setReviewText(''); flash('Review published'); load();
    } catch (err) { flash(err.message); }
  };
  return (
    <main className="page">
      <button className="ghost" onClick={() => go('catalog')}>← Back to catalog</button>
      <div className="detail-head card">
        <LogoTile p={p} size={76} />
        <div className="grow">
          <p className="mono accent">{p.category.toUpperCase()} · {p.delivery.toUpperCase()}</p>
          <h1>{p.name}</h1><p className="tagline big">{p.tagline}</p>
          <p className="muted">by <strong className="white">{p.vendor}</strong> · <span className="stars">{stars(p.rating)}</span> {p.rating.toFixed(1)} ({p.reviewsCount} reviews) · {p.subscribers.toLocaleString()} subscribers</p>
        </div>
        <div className="detail-actions">
          {p.demoUrl && <a className="ghost btn-link" href={p.demoUrl} target="_blank" rel="noreferrer">Live demo ↗</a>}
          <button className="primary" onClick={subscribe}>{p.trialDays > 0 ? `Start ${p.trialDays}-day free trial` : 'Subscribe'}</button>
        </div>
      </div>
      <div className="detail-grid">
        <div>
          <section className="card block"><h2>Overview</h2><p>{p.description}</p>
            <h3>Key features</h3><ul className="features">{p.features.map((f) => <li key={f}>{f}</li>)}</ul></section>
          <section className="card block"><h2>Reviews</h2>
            {data.reviews.length === 0 && <p className="muted">No reviews yet. Subscribers can write the first one.</p>}
            {data.reviews.map((r) => <div key={r.id} className="review"><div><strong>{r.name}</strong> <span className="stars">{stars(r.rating)}</span> <span className="muted small">{r.createdAt}</span></div><p>{r.text}</p></div>)}
            <form onSubmit={submitReview} className="review-form">
              <select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select>
              <input placeholder="Write a review (subscribers only)…" value={reviewText} onChange={(e) => setReviewText(e.target.value)} required />
              <button className="primary" type="submit">Post</button>
            </form>
          </section>
          {data.related.length > 0 && <section className="block"><h2>Related {p.category} software</h2><div className="grid two">{data.related.map((r) => <ProductCard key={r.id} p={r} open={open} />)}</div></section>}
        </div>
        <aside className="card block pricing">
          <div className="toggle">
            <button className={billing === 'monthly' ? 'active' : ''} onClick={() => setBilling('monthly')}>Monthly</button>
            <button className={billing === 'yearly' ? 'active' : ''} onClick={() => setBilling('yearly')}>Yearly <span className="accent">2 months free</span></button>
          </div>
          {p.plans.map((pl) => (
            <label key={pl.name} className={'plan' + (plan === pl.name ? ' selected' : '')}>
              <input type="radio" name="plan" checked={plan === pl.name} onChange={() => setPlan(pl.name)} />
              <span className="grow"><strong>{pl.name}</strong><small className="muted block">{pl.name === 'Starter' ? 'For small teams getting started' : pl.name === 'Professional' ? 'For growing businesses' : 'Unlimited scale & priority support'}</small></span>
              <span className="price">{taka(billing === 'yearly' ? pl.yearly : pl.monthly)}<small>/{billing === 'yearly' ? 'yr' : 'mo'}</small></span>
            </label>
          ))}
          <button className="primary wide" onClick={subscribe}>{p.trialDays > 0 ? `Start free trial — ${plan}` : `Subscribe — ${plan}`}</button>
          <p className="muted small center">{p.trialDays > 0 ? `Free for ${p.trialDays} days, then billed ${billing}. Cancel anytime.` : 'Cancel anytime from My Subscriptions.'}</p>
          <div className="vendor-box"><span className="mono muted">VENDOR</span><strong>{p.vendor}</strong><span className="muted small">Verified SoftStack seller · {p.delivery} delivery · Support in Bangla & English</span></div>
        </aside>
      </div>
    </main>
  );
}

function Checkout({ product, plan, billing, token, go, flash }) {
  const [busy, setBusy] = useState(false);
  const chosen = product.plans.find((pl) => pl.name === plan) || product.plans[0];
  const amount = billing === 'yearly' ? chosen.yearly : chosen.monthly;
  const confirm = async () => {
    setBusy(true);
    try {
      const d = await api('/api/subscriptions', { method: 'POST', body: { productId: product.id, plan, billing } }, token);
      flash(`Subscribed to ${product.name} — invoice ${d.invoice.number} generated`);
      go('subscriptions');
    } catch (e) { flash(e.message); setBusy(false); }
  };
  return (
    <main className="page narrow">
      <p className="mono accent">CHECKOUT</p><h1>Confirm subscription</h1>
      <div className="card block">
        <div className="pc-top"><LogoTile p={product} /><div><h3>{product.name}</h3><span className="muted small">by {product.vendor} · {product.delivery}</span></div></div>
        <div className="summary">
          <div><span>Plan</span><strong>{plan}</strong></div>
          <div><span>Billing</span><strong>{billing === 'yearly' ? 'Yearly (2 months free)' : 'Monthly'}</strong></div>
          <div><span>Free trial</span><strong>{product.trialDays > 0 ? product.trialDays + ' days' : 'None'}</strong></div>
          <div className="total"><span>{product.trialDays > 0 ? 'Due after trial' : 'Due today'}</span><strong>{taka(amount)}</strong></div>
        </div>
        <p className="muted small">Demo checkout — no real payment is taken. An invoice is generated instantly and the subscription appears under My Subscriptions.</p>
        <button className="primary wide" disabled={busy} onClick={confirm}>{busy ? 'Processing…' : 'Confirm subscription'}</button>
        <button className="ghost wide" onClick={() => go('product', { productId: product.id })}>Back to product</button>
      </div>
    </main>
  );
}

function Subscriptions({ token, flash, go }) {
  const [subs, setSubs] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const load = async () => {
    const [s, i] = await Promise.all([api('/api/my/subscriptions', {}, token), api('/api/my/invoices', {}, token)]);
    setSubs(s.subscriptions); setInvoices(i.invoices);
  };
  useEffect(() => { load().catch((e) => flash(e.message)); }, []);
  const cancel = async (s) => {
    if (!confirm(`Cancel ${s.productName}?`)) return;
    await api(`/api/subscriptions/${s.id}/cancel`, { method: 'POST', body: {} }, token);
    flash('Subscription cancelled'); load();
  };
  return (
    <main className="page">
      <p className="mono accent">ACCOUNT</p><h1>My Subscriptions</h1>
      {subs.length === 0 && <div className="card empty">No subscriptions yet. <button className="ghost" onClick={() => go('catalog')}>Browse the catalog →</button></div>}
      <div className="grid two">
        {subs.map((s) => (
          <article key={s.id} className="card block">
            <div className="pc-top"><LogoTile p={s} /><div><h3>{s.productName}</h3><span className="muted small">{s.plan} · {s.billing} · {taka(s.amount)}</span></div>
              <span className={'status ' + s.status}>{s.status}</span></div>
            <p className="muted small">Started {s.startedAt} · Renews {s.renewDate}</p>
            <div className="row">
              {s.demoUrl && <a className="ghost btn-link" href={s.demoUrl} target="_blank" rel="noreferrer">Open app ↗</a>}
              {s.status !== 'cancelled' && <button className="danger" onClick={() => cancel(s)}>Cancel</button>}
            </div>
          </article>
        ))}
      </div>
      <h2 className="mt">Invoices</h2>
      <div className="card block table-wrap">
        <table><thead><tr><th>Invoice</th><th>Product</th><th>Plan</th><th>Date</th><th>Amount</th><th>Status</th><th></th></tr></thead>
          <tbody>{invoices.map((i) => (
            <tr key={i.id}><td className="mono">{i.number}</td><td>{i.productName}</td><td>{i.plan} ({i.billing})</td><td>{i.date}</td><td>{taka(i.amount)}</td>
              <td><span className={'status ' + i.status}>{i.status}</span></td>
              <td><button className="ghost" onClick={() => printInvoice(i)}>Print</button></td></tr>
          ))}</tbody></table>
        {invoices.length === 0 && <p className="muted">No invoices yet.</p>}
      </div>
    </main>
  );
}
function printInvoice(i) {
  const w = window.open('', '_blank');
  w.document.write(`<html><head><title>${i.number}</title><style>body{font-family:Arial;padding:40px}h1{margin:0}.muted{color:#666}table{width:100%;border-collapse:collapse;margin-top:24px}td,th{border-bottom:1px solid #ddd;padding:10px;text-align:left}</style></head><body>
  <h1>SoftStack</h1><p class="muted">Software Marketplace · Dhaka, Bangladesh</p><h2>Invoice ${i.number}</h2>
  <table><tr><th>Product</th><th>Plan</th><th>Date</th><th>Amount</th><th>Status</th></tr>
  <tr><td>${i.productName}</td><td>${i.plan} (${i.billing})</td><td>${i.date}</td><td>৳${i.amount.toLocaleString()}</td><td>${i.status}</td></tr></table>
  <p class="muted">Thank you for subscribing through SoftStack.</p><script>window.print()</script></body></html>`);
  w.document.close();
}

function SellerCenter({ token, user, flash }) {
  const [mine, setMine] = useState([]);
  const [stats, setStats] = useState(null);
  const [form, setForm] = useState({ name: '', category: 'Productivity', tagline: '', description: '', features: '', starter: 490, professional: 990, enterprise: 2490, trialDays: 14, demoUrl: '' });
  const [editing, setEditing] = useState(null);
  const load = async () => {
    const [p, s] = await Promise.all([api('/api/seller/products', {}, token), api('/api/seller/stats', {}, token)]);
    setMine(p.products); setStats(s);
  };
  useEffect(() => { load().catch((e) => flash(e.message)); }, []);
  const submit = async (e) => {
    e.preventDefault();
    const body = { ...form, features: form.features.split('\n').map((x) => x.trim()).filter(Boolean) };
    try {
      if (editing) await api('/api/seller/products/' + editing, { method: 'PUT', body }, token);
      else await api('/api/seller/products', { method: 'POST', body }, token);
      flash('Submitted for admin approval'); setEditing(null);
      setForm({ name: '', category: 'Productivity', tagline: '', description: '', features: '', starter: 490, professional: 990, enterprise: 2490, trialDays: 14, demoUrl: '' });
      load();
    } catch (err) { flash(err.message); }
  };
  const edit = (p) => {
    setEditing(p.id);
    setForm({ name: p.name, category: p.category, tagline: p.tagline, description: p.description, features: p.features.join('\n'),
      starter: p.plans[0].monthly, professional: p.plans[1].monthly, enterprise: p.plans[2].monthly, trialDays: p.trialDays, demoUrl: p.demoUrl });
    window.scrollTo(0, document.body.scrollHeight);
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <main className="page">
      <p className="mono accent">SELLER CENTER</p><h1>{user.vendorName || 'Your store'}</h1>
      {stats && <div className="stat-grid">
        <div className="card stat"><span>Products</span><strong>{stats.products}</strong><small>{stats.approved} live · {stats.pending} pending</small></div>
        <div className="card stat"><span>Subscribers</span><strong>{stats.subscribers.toLocaleString()}</strong><small>{stats.activeSubscriptions} active subscriptions</small></div>
        <div className="card stat"><span>Gross revenue</span><strong>{taka(stats.grossRevenue)}</strong><small>from active subscriptions</small></div>
        <div className="card stat"><span>Net earnings</span><strong>{taka(stats.netEarnings)}</strong><small>after 15% commission ({taka(stats.commission)})</small></div>
      </div>}
      <h2 className="mt">My products</h2>
      <div className="grid two">{mine.map((p) => (
        <article key={p.id} className="card block">
          <div className="pc-top"><LogoTile p={p} /><div><h3>{p.name}</h3><span className="muted small">{p.category} · from {taka(p.fromPrice)}/mo · {p.subscribers.toLocaleString()} subscribers</span></div>
            <span className={'status ' + p.status}>{p.status}</span></div>
          <p className="muted">{p.tagline}</p>
          <button className="ghost" onClick={() => edit(p)}>Edit product</button>
        </article>))}
      </div>
      <h2 className="mt">{editing ? 'Edit product (goes back to approval)' : 'List a new product'}</h2>
      <form className="card block form-grid" onSubmit={submit}>
        <label>Product name<input required value={form.name} onChange={set('name')} placeholder="e.g. HisabBook" /></label>
        <label>Category<select value={form.category} onChange={set('category')}>{['ERP', 'E-Commerce', 'Education', 'Healthcare', 'Finance', 'Productivity', 'Realtime', 'Media'].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="span2">Tagline<input required value={form.tagline} onChange={set('tagline')} placeholder="One line that sells it" /></label>
        <label className="span2">Description<textarea rows="3" value={form.description} onChange={set('description')} /></label>
        <label className="span2">Features (one per line)<textarea rows="4" value={form.features} onChange={set('features')} /></label>
        <label>Starter ৳/mo<input type="number" min="0" value={form.starter} onChange={set('starter')} /></label>
        <label>Professional ৳/mo<input type="number" min="0" value={form.professional} onChange={set('professional')} /></label>
        <label>Enterprise ৳/mo<input type="number" min="0" value={form.enterprise} onChange={set('enterprise')} /></label>
        <label>Free trial days<input type="number" min="0" value={form.trialDays} onChange={set('trialDays')} /></label>
        <label className="span2">Live demo URL<input value={form.demoUrl} onChange={set('demoUrl')} placeholder="https://…" /></label>
        <div className="span2 row"><button className="primary" type="submit">{editing ? 'Save & resubmit' : 'Submit for approval'}</button>
          {editing && <button className="ghost" type="button" onClick={() => setEditing(null)}>Cancel edit</button>}</div>
      </form>
    </main>
  );
}

function Admin({ token, flash }) {
  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const load = async () => {
    const [o, p, u] = await Promise.all([api('/api/admin/overview', {}, token), api('/api/admin/products', {}, token), api('/api/admin/users', {}, token)]);
    setOverview(o); setProducts(p.products); setUsers(u.users);
  };
  useEffect(() => { load().catch((e) => flash(e.message)); }, []);
  const act = async (p, action) => { await api(`/api/admin/products/${p.id}/${action}`, { method: 'POST', body: {} }, token); flash(`${p.name} ${action}d`); load(); };
  return (
    <main className="page">
      <p className="mono accent">ADMIN</p><h1>Platform control</h1>
      {overview && <div className="stat-grid">
        <div className="card stat"><span>Products</span><strong>{overview.products}</strong><small>{overview.approved} live · {overview.pending} pending</small></div>
        <div className="card stat"><span>Users</span><strong>{overview.users}</strong><small>{overview.sellers} sellers</small></div>
        <div className="card stat"><span>Active subscriptions</span><strong>{overview.activeSubscriptions}</strong><small>across all vendors</small></div>
        <div className="card stat"><span>Commission earned</span><strong>{taka(overview.commission)}</strong><small>15% of {taka(overview.grossRevenue)} gross</small></div>
      </div>}
      <h2 className="mt">Product approvals</h2>
      <div className="card block table-wrap"><table>
        <thead><tr><th>Product</th><th>Vendor</th><th>Category</th><th>From</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{products.map((p) => (
          <tr key={p.id}><td><strong>{p.name}</strong></td><td>{p.vendor}</td><td>{p.category}</td><td>{taka(p.fromPrice)}/mo</td>
            <td><span className={'status ' + p.status}>{p.status}</span></td>
            <td className="row">{p.status !== 'approved' && <button className="primary small-btn" onClick={() => act(p, 'approve')}>Approve</button>}
              {p.status !== 'rejected' && <button className="danger small-btn" onClick={() => act(p, 'reject')}>Reject</button>}</td></tr>
        ))}</tbody></table></div>
      <h2 className="mt">Users</h2>
      <div className="card block table-wrap"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Vendor</th></tr></thead>
        <tbody>{users.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td><span className="chip">{u.role}</span></td><td>{u.vendorName || '—'}</td></tr>)}</tbody>
      </table></div>
    </main>
  );
}

function AuthModal({ close, onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'buyer', vendorName: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setError('');
    try {
      const data = await api(mode === 'login' ? '/api/auth/login' : '/api/auth/register', { method: 'POST', body: form });
      onLogin(data);
    } catch (err) { setError(err.message); }
  };
  const demo = async (email, password) => {
    try { onLogin(await api('/api/auth/login', { method: 'POST', body: { email, password } })); }
    catch (err) { setError(err.message); }
  };
  return (
    <div className="modal-bg" onClick={close}>
      <div className="modal card" onClick={(e) => e.stopPropagation()}>
        <div className="toggle">
          <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Sign in</button>
          <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Create account</button>
        </div>
        <form onSubmit={submit} className="auth-form">
          {mode === 'register' && <label>Full name<input required value={form.name} onChange={set('name')} /></label>}
          <label>Email<input required type="email" value={form.email} onChange={set('email')} /></label>
          <label>Password<input required type="password" value={form.password} onChange={set('password')} /></label>
          {mode === 'register' && <>
            <label>I am joining as
              <select value={form.role} onChange={set('role')}><option value="buyer">Buyer — subscribe to software</option><option value="seller">Seller — list my software</option></select></label>
            {form.role === 'seller' && <label>Vendor / company name<input value={form.vendorName} onChange={set('vendorName')} placeholder="e.g. Dhaka Cloud Works" /></label>}
          </>}
          {error && <p className="error">{error}</p>}
          <button className="primary wide" type="submit">{mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        <div className="demo-box">
          <span className="mono muted">ONE-CLICK DEMO</span>
          <div className="row wrap">
            <button className="ghost" onClick={() => demo('buyer@softstack.app', 'Demo@123')}>Buyer</button>
            <button className="ghost" onClick={() => demo('seller@softstack.app', 'Demo@123')}>Seller</button>
            <button className="ghost" onClick={() => demo('admin@softstack.app', 'Admin@123')}>Admin</button>
          </div>
        </div>
      </div>
    </div>
  );
}
