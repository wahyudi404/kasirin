import { Link, router, useForm } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight, ArrowUpRight, BarChart3, Bell, Boxes, ChevronRight, CircleHelp, Clock3,
  Home, LayoutGrid, LogOut, Moon, Package, ReceiptText, Search, Settings, ShieldCheck,
  ShoppingCart, Sun, TriangleAlert, UserRound, Wallet, X, Plus, Minus, Trash2, Printer,
  Download, Pencil, ScanBarcode, Banknote, QrCode, CreditCard, Landmark, Calculator,
} from 'lucide-react';
import { Logo, rp, useTheme } from './Login.jsx';

const methodLabel = { qris: 'QRIS', cash: 'Cash', debit: 'Debit', transfer: 'Transfer' };
const checkoutMethods = [
  { key: 'cash', icon: Banknote },
  { key: 'qris', icon: QrCode },
  { key: 'debit', icon: CreditCard },
  { key: 'transfer', icon: Landmark },
];
const methodStripe = { qris: 'stripe-lime', cash: 'stripe-yellow', debit: 'stripe-orange', transfer: 'stripe-grey' };
const methodChip = {
  qris: { background: 'var(--accent)', color: 'var(--on-accent)' },
  cash: { background: 'var(--yellow)', color: '#16220f' },
  debit: { background: 'var(--orange)', color: '#fff' },
  transfer: { background: 'var(--neutral-chip)', color: 'var(--text)' },
};
const fmtTime = (iso) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function Chart({ daily }) {
  const [sel, setSel] = useState(null);
  const max = Math.max(4, ...daily.map((d) => d.orders));
  const W = 560, H = 200, padL = 28, padB = 26, padT = 10;
  const x = (i) => padL + (i * (W - padL - 12)) / Math.max(1, daily.length - 1);
  const y = (v) => padT + (1 - v / max) * (H - padT - padB);
  const pts = daily.map((d, i) => [x(i), y(d.orders)]);
  let path = '';
  pts.forEach(([px, py], i) => {
    if (i === 0) path = `M${px},${py}`;
    else {
      const [qx, qy] = pts[i - 1]; const mx = (qx + px) / 2;
      path += ` C${mx},${qy} ${mx},${py} ${px},${py}`;
    }
  });
  const area = `${path} L${x(daily.length - 1)},${H - padB} L${x(0)},${H - padB} Z`;
  const gridVals = [0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  return (
    <div>
      <div style={{ height: 24, display: 'flex', alignItems: 'center' }}>
        {sel !== null
          ? <span className="live-chip">{daily[sel].label} · {daily[sel].orders} transactions · {rp(daily[sel].revenue)}</span>
          : <span style={{ fontSize: 12, color: 'var(--dim)' }}>Tap a point to see the day detail</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%' }} role="img" aria-label="Daily transactions chart">
        <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bff747" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#bff747" stopOpacity="0.08" />
        </linearGradient></defs>
        {gridVals.map((v, i) => (
          <g key={i}>
            <line x1={padL} x2={W - 8} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeDasharray="3 5" />
            <text x={padL - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--dim)">{v}</text>
          </g>
        ))}
        <path d={area} fill="url(#ag)" />
        <path d={path} fill="none" stroke="#7cb518" strokeWidth="2.5" strokeDasharray="6 4" strokeLinecap="round" />
        {pts.map(([px, py], i) => (
          <g key={i}>
            <circle cx={px} cy={py} r={sel === i ? 6 : 4} fill="#7cb518" stroke="#fff" strokeWidth="2" />
            <circle cx={px} cy={py} r="20" fill="transparent" style={{ cursor: 'pointer' }} onClick={() => setSel(i)} />
            <text x={px} y={H - 6} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--dim)">{daily[i].label}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function StatCard({ label, icon: Icon, value, pct, invert }) {
  const good = invert ? pct <= 0 : pct >= 0;
  return (
    <div className="card stat-card">
      <div className="stat-top"><span className="stat-label">{label}</span>
        <span className="stat-tile"><Icon size={17} /></span></div>
      <div className="stat-value">{value}</div>
      <div className={`stat-pct ${good ? 'good' : 'bad'}`}>
        {pct >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
        {Math.abs(pct).toLocaleString('en-US')}%
        <span style={{ color: 'var(--dim)', fontWeight: 500 }}>&nbsp;vs last week</span>
      </div>
      <div className="stat-caption">Last 7 days</div>
    </div>
  );
}

function Dashboard({ props, toast }) {
  const d = props.dashboard; const isAdmin = props.user.role === 'admin';
  const maxTop = Math.max(1, ...d.topProducts.map((t) => t.qty));
  const maxPay = Math.max(1, ...d.paymentMethods.map((m) => m.count));
  return (
    <>
      <div className="title-block">
        <h1 className="page-title">Welcome to {props.settings.storeName}</h1>
        <p className="subtitle">Today {d.today.transactions} transactions · revenue <strong className="tabular" style={{ color: 'var(--text)' }}>{rp(d.today.revenue)}</strong></p>
      </div>
      <div className="dash-grid">
        <div className="stack">
          <div className="stat-grid">
            <StatCard label="Total Revenue" icon={Wallet} value={rp(d.cards.revenue)} pct={d.cards.revenuePct} />
            <StatCard label="Cost / COGS" icon={ArrowUpRight} value={isAdmin ? rp(d.cards.cost) : 'Admin only'} pct={d.cards.costPct} invert />
            <StatCard label="Net Profit" icon={ShieldCheck} value={isAdmin ? rp(d.cards.profit) : 'Admin only'} pct={d.cards.profitPct} />
            <StatCard label="Total Transactions" icon={ShoppingCart} value={d.cards.transactions} pct={d.cards.transactionsPct} />
          </div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div><h2>Daily Transactions</h2><p className="card-sub">Number of transactions in the last 7 days</p></div>
              <span className="live-chip"><span className="live-dot" />Live</span>
            </div>
            <Chart daily={d.daily} />
          </div>
          <div className="two-col">
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>Best-selling Products</h2>
                <button className="link-btn" onClick={() => router.visit('/products')}>View products</button>
              </div>
              {d.topProducts.length === 0 && <p className="empty">No sales yet in the last 7 days.</p>}
              {d.topProducts.map((t, i) => (
                <div className="top-row" key={t.name}>
                  <span className="top-name">{t.name}</span>
                  <span className="bar-track"><span className={`bar-fill ${i === 0 ? 'stripe-lime' : 'stripe-grey'}`}
                    style={{ display: 'block', width: `${Math.max(14, (t.qty / maxTop) * 100)}%` }} /></span>
                  <span className="count-pill" style={i === 0 ? { background: 'var(--accent)', color: 'var(--on-accent)' }
                    : i === 1 ? { background: 'var(--yellow)', color: '#16220f' } : {}}>{t.qty}</span>
                </div>
              ))}
              <p style={{ fontSize: 12, color: 'var(--dim)', margin: '12px 0 0' }}>Based on quantity sold in the last 7 days.</p>
            </div>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>Recent Transactions</h2>
                <button className="link-btn" onClick={() => router.visit('/transactions')}>All transactions</button>
              </div>
              {d.recent.length === 0 && <p className="empty">No transactions yet.</p>}
              {d.recent.map((t) => (
                <button className="list-row" key={t.id} onClick={() => router.visit('/transactions')}>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.firstItem}</span>
                    <span className="tabular" style={{ fontSize: 12, color: 'var(--dim)' }}>{t.code} · {fmtTime(t.createdAt)}</span>
                  </span>
                  <span style={{ textAlign: 'right', flexShrink: 0 }}>
                    <span className="tabular" style={{ display: 'block', fontSize: 14, fontWeight: 800 }}>{rp(t.total)}</span>
                    <span style={{ fontSize: 12, fontWeight: 700 }} className={t.status === 'completed' ? 'good' : 'bad'}>
                      {t.status === 'completed' ? 'Completed' : 'Cancelled'}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <h2 style={{ marginBottom: 12 }}>Total Products</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 48, height: 48, borderRadius: 16, background: 'var(--accent)', color: 'var(--on-accent)', display: 'grid', placeItems: 'center' }}>
                <Boxes size={22} /></span>
              <span>
                <span className="tabular" style={{ display: 'block', fontSize: 18, fontWeight: 800 }}>{d.totalProducts} Items</span>
                <span style={{ fontSize: 12, color: 'var(--dim)' }}>from {d.totalCategories} categories</span>
              </span>
            </div>
            <button className="btn-ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => router.visit('/products')}>Manage Products</button>
          </div>
          <div className="card">
            <h2>Payment Methods</h2>
            <p className="card-sub">How customers pay, last 7 days</p>
            <div className="pay-bars">
              {d.paymentMethods.map((m) => (
                <button className="pay-col" key={m.method}
                  onClick={() => toast(`${methodLabel[m.method]}: ${m.count} transactions · ${rp(m.amount)}`)}>
                  <span className="pay-chip" style={methodChip[m.method]}>{m.count}</span>
                  <span className={`pay-bar ${methodStripe[m.method]}`}
                    style={{ height: Math.max(14, (m.count / maxPay) * 110) }} />
                  <span className="pay-label">{methodLabel[m.method]}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>Low Stock</h2><TriangleAlert size={17} style={{ color: 'var(--orange)' }} />
            </div>
            {props.lowStock.length === 0 && <p className="empty">Stock looks fine.</p>}
            {props.lowStock.slice(0, 6).map((p) => (
              <div className="list-row" key={p.id}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</span>
                <span className="tabular bad" style={{ fontSize: 14, fontWeight: 800 }}>{p.stock} left</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function Receipt({ receipt, storeName, onClose }) {
  if (!receipt) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Receipt">
        <div className="receipt">
          <div style={{ textAlign: 'center', marginBottom: 12 }}>
            <div className="wordmark" style={{ fontSize: 20 }}>Kasir<span className="in">in</span></div>
            <div style={{ color: 'var(--dim)', fontSize: 12 }}>{storeName}</div>
            <div className="tabular" style={{ fontSize: 12, color: 'var(--dim)' }}>{receipt.code} · {fmtDate(receipt.createdAt)} {fmtTime(receipt.createdAt)}</div>
            <div style={{ fontSize: 12, color: 'var(--dim)' }}>Cashier: {receipt.cashier}</div>
          </div>
          {receipt.items.map((i, k) => (
            <div className="receipt-row" key={k}><span>{i.name} × {i.qty}</span><span>{rp(i.lineTotal)}</span></div>
          ))}
          <hr style={{ border: 0, borderTop: '1px dashed var(--border)', margin: '10px 0' }} />
          <div className="receipt-row"><span>Subtotal</span><span>{rp(receipt.subtotal)}</span></div>
          {receipt.discount > 0 && <div className="receipt-row"><span>Discount</span><span>-{rp(receipt.discount)}</span></div>}
          <div className="receipt-row"><span>Tax</span><span>{rp(receipt.tax)}</span></div>
          <div className="receipt-row" style={{ fontWeight: 800, fontSize: 16 }}><span>Total</span><span>{rp(receipt.total)}</span></div>
          {receipt.payments.map((p, k) => (
            <div className="receipt-row" key={k}><span>{methodLabel[p.method]}</span><span>{rp(p.amount)}</span></div>
          ))}
          <div className="receipt-row"><span>Change</span><span>{rp(receipt.change)}</span></div>
          <p style={{ textAlign: 'center', color: 'var(--dim)', fontSize: 12, marginTop: 12 }}>Thank you for shopping.</p>
        </div>
        <div className="no-print" style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button className="btn-ghost" style={{ flex: 1 }} onClick={() => window.print()}><Printer size={16} /> Print</button>
          <button className="btn-primary" style={{ flex: 1 }} onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}

function Checkout({ props, toast }) {
  const [query, setQuery] = useState(props.query || '');
  const [cat, setCat] = useState('');
  const [barcode, setBarcode] = useState('');
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [discountMode, setDiscountMode] = useState('percent');
  const [methods, setMethods] = useState(['qris']);
  const [pays, setPays] = useState({ cash: '', qris: '', debit: '', transfer: '' });
  const [receipt, setReceipt] = useState(props.flash?.receipt || null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (props.flash?.receipt) setReceipt(props.flash.receipt); }, [props.flash?.receipt]);

  const visible = props.products.filter((p) =>
    (!cat || String(p.categoryId) === String(cat)) &&
    (!query || p.name.toLowerCase().includes(query.toLowerCase()) || (p.barcode || '').includes(query)));
  const add = (p) => {
    if (p.stock <= 0) { toast(`${p.name} is out of stock.`); return; }
    setCart((c) => {
      const ex = c.find((i) => i.id === p.id);
      if (ex) {
        if (ex.qty >= p.stock) { toast(`Only ${p.stock} left for ${p.name}.`); return c; }
        return c.map((i) => i.id === p.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...c, { ...p, qty: 1 }];
    });
  };
  const scan = (e) => {
    e.preventDefault();
    const p = props.products.find((x) => x.barcode === barcode.trim());
    if (!p) { toast('Barcode not found.'); return; }
    add(p); setBarcode('');
  };
  const subtotal = cart.reduce((s, i) => s + i.sellPrice * i.qty, 0);
  const disc = discountMode === 'percent'
    ? Math.round(subtotal * Math.min(100, Math.max(0, Number(discount) || 0)) / 100)
    : Math.min(Math.max(0, Number(discount) || 0), subtotal);
  const tax = Math.round((subtotal - disc) * props.settings.taxPercent / 100);
  const total = subtotal - disc + tax;
  // One non-cash method selected: it always covers the total, like Ruang.
  useEffect(() => {
    if (methods.length === 1 && methods[0] !== 'cash') {
      setPays((prev) => prev[methods[0]] === total ? prev : { cash: '', qris: '', debit: '', transfer: '', [methods[0]]: total });
    }
  }, [methods, total]);
  const toggleMethod = (m) => {
    if (methods.includes(m)) {
      if (methods.length === 1) return;
      setMethods(methods.filter((x) => x !== m));
      setPays({ ...pays, [m]: '' });
    } else {
      setMethods([...methods, m]);
    }
  };
  const paid = methods.reduce((s, m) => s + (Number(pays[m]) || 0), 0);
  const nonCashPaid = methods.filter((m) => m !== 'cash').reduce((s, m) => s + (Number(pays[m]) || 0), 0);
  const change = Math.max(0, (Number(pays.cash) || 0) - Math.max(0, total - nonCashPaid));
  const fillRemaining = (m) => {
    const others = methods.filter((x) => x !== m).reduce((s, x) => s + (Number(pays[x]) || 0), 0);
    setPays({ ...pays, [m]: Math.max(0, total - others) });
  };
  const submit = () => {
    if (!cart.length) { toast('Cart is empty.'); return; }
    if (nonCashPaid > total) { toast('Non-cash payment cannot exceed the total.'); return; }
    if (paid < total) { toast('Payment is less than the total.'); return; }
    setBusy(true);
    router.post('/transactions', {
      items: cart.map((i) => ({ product_id: i.id, qty: i.qty })),
      discount: disc,
      payments: methods.filter((m) => Number(pays[m]) > 0)
        .map((method) => ({ method, amount: Number(pays[method]) })),
    }, {
      preserveScroll: true,
      onSuccess: () => { setCart([]); setDiscount(0); setMethods(['qris']); setPays({ cash: '', qris: '', debit: '', transfer: '' }); },
      onError: (err) => toast(Object.values(err)[0] || 'Could not save the transaction.'),
      onFinish: () => setBusy(false),
    });
  };
  return (
    <>
      <div className="title-block">
        <h1 className="page-title">Checkout</h1>
        <p className="subtitle">Tap a product or scan a barcode to start a sale.</p>
      </div>
      <div className="checkout-grid">
        <div className="stack">
          <div className="card">
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--dim)' }} />
                  <input className="input" style={{ borderRadius: 999, background: 'var(--surface-soft)', paddingLeft: 36 }}
                    placeholder="Search products..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search products" />
                </div>
                <form onSubmit={scan}>
                  <div style={{ position: 'relative' }}>
                    <ScanBarcode size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--dim)' }} />
                    <input className="input" style={{ borderRadius: 999, background: 'var(--surface-soft)', paddingLeft: 36 }}
                      placeholder="Barcode, then Enter" value={barcode} onChange={(e) => setBarcode(e.target.value)} aria-label="Barcode" />
                  </div>
                </form>
              </div>
              <div className="chip-row">
                <button className={`chip ${cat === '' ? 'active' : ''}`} onClick={() => setCat('')}>All</button>
                {props.categories.map((c) => (
                  <button key={c.id} className={`chip ${String(cat) === String(c.id) ? 'active' : ''}`}
                    onClick={() => setCat(String(c.id))}>{c.name}</button>
                ))}
              </div>
            </div>
          </div>
          {visible.length === 0 && <div className="card empty">No products match.</div>}
          <div className="product-grid">
            {visible.map((p) => (
              <button key={p.id} className="product-card" onClick={() => add(p)}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: 'var(--dim)' }}>
                  <span style={{ display: 'inline-flex', padding: 5, borderRadius: 8, background: 'var(--accent-soft, var(--surface-soft))', color: 'var(--accent-deep)' }}><Package size={13} /></span>
                  {p.categoryName || 'No category'}
                </span>
                <span style={{ display: 'block', fontWeight: 800, margin: '4px 0', lineHeight: 1.3 }}>{p.name}</span>
                <span className="tabular" style={{ display: 'block', fontWeight: 800, color: 'var(--accent-deep)' }}>{rp(p.sellPrice)}</span>
                <span className="tabular" style={{ display: 'block', fontSize: 12, marginTop: 4, color: p.stock <= p.minStock ? 'var(--red)' : 'var(--dim)', fontWeight: p.stock <= p.minStock ? 800 : 500 }}>
                  Stock {p.stock}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="card" style={{ position: 'sticky', top: 16 }}>
          <h2>Cart</h2>
          {cart.length === 0 && <p className="empty">Cart is empty. Tap a product to add it.</p>}
          {cart.map((i) => (
            <div className="list-row" key={i.id}>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 700, fontSize: 14 }}>{i.name}</span>
                <span className="tabular" style={{ fontSize: 12, color: 'var(--dim)' }}>{rp(i.sellPrice)} · stock {i.stock}</span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <button className="icon-circle" style={{ width: 36, height: 36, border: 0, background: 'var(--surface-soft)' }} aria-label="Decrease quantity"
                  onClick={() => setCart(cart.map((x) => x.id === i.id ? { ...x, qty: x.qty - 1 } : x).filter((x) => x.qty > 0))}><Minus size={14} /></button>
                <strong className="tabular" style={{ minWidth: 20, textAlign: 'center' }}>{i.qty}</strong>
                <button className="icon-circle" style={{ width: 36, height: 36, border: 0, background: 'var(--accent)', color: 'var(--on-accent)' }} aria-label="Increase quantity" onClick={() => add(i)}><Plus size={16} /></button>
                <strong className="tabular" style={{ minWidth: 76, textAlign: 'right' }}>{rp(i.sellPrice * i.qty)}</strong>
                <button className="icon-circle" style={{ width: 32, height: 36, border: 0, background: 'transparent', color: 'var(--red)' }} aria-label="Remove item"
                  onClick={() => setCart(cart.filter((x) => x.id !== i.id))}><Trash2 size={14} /></button>
              </span>
            </div>
          ))}
          <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
            <div className="receipt">
              <div className="receipt-row" style={{ padding: '6px 0' }}>
                <span style={{ color: 'var(--dim)' }}>Subtotal</span>
                <strong>{rp(subtotal)}</strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0' }}>
                <label htmlFor="discount" style={{ color: 'var(--dim)', flexShrink: 0 }}>Discount</label>
                <span style={{ display: 'flex', background: 'var(--surface-soft)', borderRadius: 999, padding: 3, flexShrink: 0 }}>
                  {['percent', 'rp'].map((mode) => (
                    <button key={mode} aria-pressed={discountMode === mode}
                      style={{
                        border: 0, borderRadius: 999, padding: '5px 12px', fontSize: 13, fontWeight: 800, minHeight: 32,
                        background: discountMode === mode ? 'var(--accent)' : 'transparent',
                        color: discountMode === mode ? 'var(--on-accent)' : 'var(--dim)',
                      }}
                      onClick={() => { setDiscountMode(mode); setDiscount(0); }}>{mode === 'percent' ? '%' : 'Rp'}</button>
                  ))}
                </span>
                <input id="discount" className="input tabular" type="number" min="0" value={discount}
                  max={discountMode === 'percent' ? 100 : undefined}
                  style={{ textAlign: 'right', borderRadius: 14, padding: '10px 14px' }}
                  onChange={(e) => setDiscount(e.target.value)} />
              </div>
              <div className="receipt-row" style={{ padding: '6px 0' }}>
                <span style={{ color: 'var(--dim)' }}>Tax ({props.settings.taxPercent}%)</span>
                <strong>{rp(tax)}</strong>
              </div>
              <div className="receipt-row" style={{ borderTop: '1px solid var(--border)', marginTop: 6, paddingTop: 12, alignItems: 'baseline' }}>
                <span style={{ fontWeight: 800, fontSize: 18 }}>Total</span>
                <span style={{ fontWeight: 800, fontSize: 24, letterSpacing: '-.02em' }}>{rp(total)}</span>
              </div>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 600, color: 'var(--dim)', marginBottom: 10 }}>
                Payment method — pick more than one to combine
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
                {checkoutMethods.map(({ key: m, icon: Icon }) => {
                  const selected = methods.includes(m);
                  return (
                    <button key={m} aria-pressed={selected} onClick={() => toggleMethod(m)}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6,
                        border: 0, borderRadius: 18, padding: '14px 4px', minHeight: 76,
                        background: selected ? 'var(--accent)' : 'var(--surface-soft)',
                        color: selected ? 'var(--on-accent)' : 'var(--dim)',
                        fontSize: 13, fontWeight: 800,
                      }}>
                      <Icon size={24} strokeWidth={selected ? 2.2 : 1.8} />
                      {methodLabel[m]}
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                {methods.map((m) => (
                  <div key={m}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <label htmlFor={`pay-${m}`} style={{ width: 58, flexShrink: 0, fontWeight: 700, fontSize: 15 }}>{methodLabel[m]}</label>
                      <span style={{ position: 'relative', flex: 1, minWidth: 0 }}>
                        <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--dim)', fontSize: 14 }}>Rp</span>
                        <input id={`pay-${m}`} className="input tabular" type="number" min="0" placeholder="0"
                          style={{ borderRadius: 14, padding: '11px 14px 11px 42px', fontSize: 15 }}
                          value={pays[m]} onChange={(e) => setPays({ ...pays, [m]: e.target.value })} />
                      </span>
                      {methods.length > 1 && (
                        <button onClick={() => fillRemaining(m)}
                          style={{ border: 0, borderRadius: 999, background: 'var(--surface-soft)', padding: '10px 14px', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                          Fill remaining
                        </button>
                      )}
                    </div>
                    {m === 'cash' && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 10, marginLeft: 68, flexWrap: 'wrap' }}>
                        <button onClick={() => fillRemaining('cash')}
                          style={{ border: 0, borderRadius: 999, background: 'var(--surface-soft)', padding: '9px 16px', fontSize: 13, fontWeight: 700 }}>Exact</button>
                        {[10000, 20000, 50000, 100000].filter((d) => d > total - nonCashPaid).slice(0, 3).map((d) => (
                          <button key={d} onClick={() => setPays({ ...pays, cash: d })}
                            style={{ border: 0, borderRadius: 999, background: 'var(--surface-soft)', padding: '9px 16px', fontSize: 13, fontWeight: 700 }}>{rp(d)}</button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="receipt">
              <div className="receipt-row" style={{ padding: '4px 0' }}>
                <span style={{ color: 'var(--dim)' }}>Paid</span><strong>{rp(paid)}</strong>
              </div>
              <div className="receipt-row" style={{ padding: '4px 0', fontWeight: 800, color: paid < total ? 'var(--red)' : 'var(--accent-deep)' }}>
                <span>Change</span><span>{rp(change)}</span>
              </div>
            </div>
            <button className="btn-primary" style={{ width: '100%', padding: '16px', fontSize: 16, fontWeight: 800 }} disabled={busy || !cart.length} onClick={submit}>
              <Calculator size={20} />
              {busy ? 'Saving...' : 'Charge ' + rp(total)}
            </button>
          </div>
        </div>
      </div>
      <Receipt receipt={receipt} storeName={props.settings.storeName} onClose={() => setReceipt(null)} />
    </>
  );
}

function Pager({ pagination, buildUrl }) {
  if (pagination.lastPage <= 1) return null;
  return (
    <div className="pager">
      <span>Page {pagination.page} of {pagination.lastPage} · {pagination.total} rows</span>
      <button className="btn-ghost" disabled={pagination.page <= 1}
        onClick={() => router.visit(buildUrl(pagination.page - 1))}>Previous</button>
      <button className="btn-ghost" disabled={pagination.page >= pagination.lastPage}
        onClick={() => router.visit(buildUrl(pagination.page + 1))}>Next</button>
    </div>
  );
}
const qs = (obj) => {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v); });
  const s = p.toString(); return s ? `?${s}` : '';
};

function ProductForm({ props, product, onClose, toast }) {
  const form = useForm(product ? {
    name: product.name, barcode: product.barcode || '', category_id: product.categoryId || '',
    cost_price: product.costPrice, sell_price: product.sellPrice, stock: product.stock,
    min_stock: product.minStock, active: product.active,
  } : { name: '', barcode: '', category_id: '', cost_price: 0, sell_price: 0, stock: 0, min_stock: 0, active: true });
  const submit = (e) => {
    e.preventDefault();
    const opts = { preserveScroll: true, onSuccess: onClose,
      onError: (err) => toast(Object.values(err)[0] || 'Check the form again.') };
    if (product) form.put(`/products/${product.id}`, opts); else form.post('/products', opts);
  };
  const num = (k, label) => (
    <div><label className="field">{label}</label>
      <input className="input tabular" type="number" min="0" value={form.data[k]}
        onChange={(e) => form.setData(k, e.target.value)} /></div>
  );
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Product form">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{product ? 'Edit Product' : 'Add Product'}</h2>
          <button className="icon-circle" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <form onSubmit={submit} className="form-grid two">
          <div style={{ gridColumn: '1 / -1' }}><label className="field">Name</label>
            <input className="input" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required /></div>
          <div><label className="field">Barcode</label>
            <input className="input" value={form.data.barcode} onChange={(e) => form.setData('barcode', e.target.value)} /></div>
          <div><label className="field">Category</label>
            <select className="input" value={form.data.category_id} onChange={(e) => form.setData('category_id', e.target.value)}>
              <option value="">No category</option>
              {props.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          {num('cost_price', 'Cost price (Rp)')}{num('sell_price', 'Selling price (Rp)')}
          {num('stock', 'Stock')}{num('min_stock', 'Minimum stock')}
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
            <input type="checkbox" checked={form.data.active} style={{ width: 18, height: 18, minHeight: 0 }}
              onChange={(e) => form.setData('active', e.target.checked)} /> Active</label>
          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn-primary" disabled={form.processing}>{product ? 'Save changes' : 'Add product'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Products({ props, toast }) {
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [catName, setCatName] = useState('');
  const [f, setF] = useState(props.filters);
  const apply = (next) => router.visit('/products' + qs(next), { preserveScroll: true });
  const adjust = (p) => {
    const v = window.prompt(`Adjust stock for ${p.name}. Type +10 to add or -3 to reduce.`, '');
    if (v === null) return;
    const delta = parseInt(v, 10);
    if (Number.isNaN(delta) || delta === 0) { toast('Type a number like +10 or -3.'); return; }
    router.post(`/products/${p.id}/stock`, { delta }, { preserveScroll: true });
  };
  return (
    <>
      <div className="title-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div><h1 className="page-title">Products</h1>
          <p className="subtitle">{props.pagination.total} products · 20 per page</p></div>
        <button className="btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add Product</button>
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="form-grid two" style={{ gridTemplateColumns: undefined }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--dim)' }} />
            <input className="input" style={{ borderRadius: 999, background: 'var(--surface-soft)', paddingLeft: 36 }}
              placeholder="Search name or barcode..." value={f.search} aria-label="Search products"
              onChange={(e) => setF({ ...f, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && apply(f)} />
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select className="input" style={{ flex: 1, minWidth: 140 }} value={f.category} aria-label="Category filter"
              onChange={(e) => { const n = { ...f, category: e.target.value }; setF(n); apply(n); }}>
              <option value="">All categories</option>
              {props.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="input" value={f.status} aria-label="Status filter"
              onChange={(e) => { const n = { ...f, status: e.target.value }; setF(n); apply(n); }}>
              <option value="">All status</option><option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
            <button className="btn-ghost" onClick={() => apply(f)}>Search</button>
          </div>
        </div>
        <form style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}
          onSubmit={(e) => { e.preventDefault(); if (!catName.trim()) return;
            router.post('/categories', { name: catName.trim() }, { preserveScroll: true, onSuccess: () => setCatName('') }); }}>
          <input className="input" style={{ flex: 1, minWidth: 180 }} placeholder="New category name"
            value={catName} onChange={(e) => setCatName(e.target.value)} aria-label="New category name" />
          <button className="btn-ghost" type="submit"><Plus size={16} /> Add Category</button>
        </form>
        {props.categories.length > 0 && (
          <div className="chip-row" style={{ marginTop: 12 }}>
            {props.categories.map((c) => (
              <span key={c.id} className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {c.name}
                <button aria-label={`Rename ${c.name}`} style={{ background: 'none', border: 0, padding: 0, display: 'grid', placeItems: 'center', minHeight: 0 }}
                  onClick={() => { const n = window.prompt('Category name', c.name);
                    if (n && n.trim()) router.put(`/categories/${c.id}`, { name: n.trim() }, { preserveScroll: true }); }}>
                  <Pencil size={13} /></button>
                <button aria-label={`Delete ${c.name}`} style={{ background: 'none', border: 0, padding: 0, display: 'grid', placeItems: 'center', minHeight: 0, color: 'var(--red)' }}
                  onClick={() => window.confirm(`Delete category ${c.name}? Products become uncategorized.`) &&
                    router.delete(`/categories/${c.id}`, { preserveScroll: true })}>
                  <Trash2 size={13} /></button>
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="card">
        {props.products.length === 0 && <p className="empty">No products found.</p>}
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Product</th><th>Category</th><th>Cost</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {props.products.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong>
                    <div className="tabular" style={{ fontSize: 12, color: 'var(--dim)' }}>{p.barcode || '-'}</div></td>
                  <td>{p.categoryName || '-'}</td>
                  <td className="tabular">{rp(p.costPrice)}</td>
                  <td className="tabular"><strong>{rp(p.sellPrice)}</strong></td>
                  <td className="tabular" style={{ color: p.stock <= p.minStock ? 'var(--red)' : undefined, fontWeight: p.stock <= p.minStock ? 800 : 400 }}>
                    {p.stock} <span style={{ color: 'var(--dim)', fontWeight: 400 }}>/ min {p.minStock}</span></td>
                  <td data-label="Status"><span className={`status-pill ${p.active ? 'status-completed' : 'status-cancelled'}`}>{p.active ? 'Active' : 'Inactive'}</span></td>
                  <td className="tx-actions"><div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    <button className="btn-ghost" style={{ padding: '4px 12px', fontSize: 13 }} onClick={() => adjust(p)}>Stock</button>
                    <button className="icon-circle" style={{ width: 36, height: 36 }} aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil size={15} /></button>
                    <button className="icon-circle" style={{ width: 36, height: 36, color: 'var(--red)' }} aria-label={`Delete ${p.name}`}
                      onClick={() => window.confirm(`Delete ${p.name}? Transaction history stays.`) &&
                        router.delete(`/products/${p.id}`, { preserveScroll: true })}><Trash2 size={15} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager pagination={props.pagination} buildUrl={(page) => '/products' + qs({ ...props.filters, page })} />
      </div>
      {adding && <ProductForm props={props} onClose={() => setAdding(false)} toast={toast} />}
      {editing && <ProductForm props={props} product={editing} onClose={() => setEditing(null)} toast={toast} />}
    </>
  );
}

function Transactions({ props, toast }) {
  const [detail, setDetail] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [f, setF] = useState(props.filters);
  const isAdmin = props.user.role === 'admin';
  const apply = (next) => router.visit('/transactions' + qs(next), { preserveScroll: true });
  return (
    <>
      <div className="title-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div><h1 className="page-title">Transactions</h1>
          <p className="subtitle">{props.summary.count} transactions · revenue <strong className="tabular" style={{ color: 'var(--text)' }}>{rp(props.summary.revenue)}</strong>
            {props.summary.cancelled > 0 && <> · {props.summary.cancelled} cancelled</>}</p></div>
        <a className="btn-ghost" href={'/transactions/export' + qs(props.filters)}><Download size={16} /> Export CSV</a>
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="form-grid two">
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--dim)' }} />
            <input className="input" style={{ borderRadius: 999, background: 'var(--surface-soft)', paddingLeft: 36 }}
              placeholder="Search code or product..." value={f.search} aria-label="Search transactions"
              onChange={(e) => setF({ ...f, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && apply(f)} />
          </div>
          <div className="tx-filter-selects">
            {isAdmin && (
              <select className="input" value={f.cashier} aria-label="Cashier filter"
                onChange={(e) => { const n = { ...f, cashier: e.target.value }; setF(n); apply(n); }}>
                <option value="">All cashiers</option>
                {props.cashiers.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            <select className="input" value={f.method} aria-label="Payment method filter"
              onChange={(e) => { const n = { ...f, method: e.target.value }; setF(n); apply(n); }}>
              <option value="">All methods</option>
              {Object.entries(methodLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select className="input" value={f.status} aria-label="Status filter"
              onChange={(e) => { const n = { ...f, status: e.target.value }; setF(n); apply(n); }}>
              <option value="">All status</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="tx-filter-dates">
            <input className="input" type="date" value={f.from} aria-label="From date"
              onChange={(e) => setF({ ...f, from: e.target.value })} />
            <span style={{ color: 'var(--dim)' }}>to</span>
            <input className="input" type="date" value={f.to} aria-label="To date"
              onChange={(e) => setF({ ...f, to: e.target.value })} />
            <button className="btn-ghost" onClick={() => apply(f)}>Apply</button>
          </div>
        </div>
      </div>
      <div className="card">
        {props.transactions.length === 0 && <p className="empty">No transactions match.</p>}
        <div className="table-wrap">
          <table className="data tx-table">
            <thead><tr><th>Code</th><th>Date</th><th>Cashier</th><th>Items</th><th>Payment</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {props.transactions.map((t) => (
                <tr key={t.id}>
                  <td className="tabular" data-label="Code"><strong>{t.code}</strong></td>
                  <td className="tabular" data-label="Date">{fmtDate(t.createdAt)} {fmtTime(t.createdAt)}</td>
                  <td data-label="Cashier">{t.cashier}</td>
                  <td data-label="Items">{t.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</td>
                  <td data-label="Payment">{t.payments.map((p) => methodLabel[p.method]).join(' + ')}</td>
                  <td className="tabular" data-label="Total"><strong>{rp(t.total)}</strong></td>
                  <td data-label="Status"><span className={`status-pill ${t.status === 'completed' ? 'status-completed' : 'status-cancelled'}`}>
                    {t.status === 'completed' ? 'Completed' : 'Cancelled'}</span></td>
                  <td className="tx-actions"><div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    <button className="btn-ghost" style={{ padding: '4px 12px', fontSize: 13 }} onClick={() => setDetail(t)}>Detail</button>
                    {t.status === 'completed' && (
                      <button className="btn-danger" style={{ padding: '4px 12px', fontSize: 13 }}
                        onClick={() => window.confirm(`Cancel ${t.code}? Stock will be returned.`) &&
                          router.post(`/transactions/${t.id}/cancel`, {}, { preserveScroll: true })}>Cancel</button>
                    )}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager pagination={props.pagination} buildUrl={(page) => '/transactions' + qs({ ...props.filters, page })} />
      </div>
      {detail && (
        <div className="modal-backdrop" onClick={() => setDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Transaction detail">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }} className="tabular">{detail.code}</h2>
              <button className="icon-circle" onClick={() => setDetail(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <p className="subtitle">{fmtDate(detail.createdAt)} {fmtTime(detail.createdAt)} · Cashier {detail.cashier} · {detail.status}</p>
            <div className="receipt" style={{ marginTop: 12 }}>
              {detail.items.map((i, k) => (
                <div className="receipt-row" key={k}><span>{i.name} × {i.qty}</span><span>{rp(i.lineTotal)}</span></div>
              ))}
              <hr style={{ border: 0, borderTop: '1px dashed var(--border)', margin: '10px 0' }} />
              <div className="receipt-row"><span>Subtotal</span><span>{rp(detail.subtotal)}</span></div>
              <div className="receipt-row"><span>Discount</span><span>-{rp(detail.discount)}</span></div>
              <div className="receipt-row"><span>Tax</span><span>{rp(detail.tax)}</span></div>
              <div className="receipt-row" style={{ fontWeight: 800 }}><span>Total</span><span>{rp(detail.total)}</span></div>
              {detail.payments.map((p, k) => (
                <div className="receipt-row" key={k}><span>{methodLabel[p.method]}</span><span>{rp(p.amount)}</span></div>
              ))}
              <div className="receipt-row"><span>Change</span><span>{rp(detail.change)}</span></div>
            </div>
            <button className="btn-ghost" style={{ marginTop: 16 }} onClick={() => { setReceipt(detail); setDetail(null); }}>
              <Printer size={16} /> Receipt</button>
          </div>
        </div>
      )}
      <Receipt receipt={receipt} storeName={props.settings.storeName} onClose={() => setReceipt(null)} />
    </>
  );
}

function Reports({ props, toast }) {
  const r = props.report;
  const maxTop = Math.max(1, ...r.topProducts.map((t) => t.qty));
  const maxPay = Math.max(1, ...r.paymentMethods.map((m) => m.count));
  return (
    <>
      <div className="title-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div><h1 className="page-title">Reports</h1>
          <p className="subtitle">Sales summary for the selected period.</p></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <div className="chip-row">
            {[7, 30, 90].map((d) => (
              <button key={d} className={`chip ${props.days === d ? 'active' : ''}`}
                onClick={() => router.visit(`/reports?days=${d}`)}>{d} days</button>
            ))}
          </div>
          <a className="btn-ghost" href={`/reports/export?days=${props.days}`}><Download size={16} /> Export CSV</a>
          <button className="btn-ghost" onClick={() => window.print()}><Printer size={16} /> Print</button>
        </div>
      </div>
      <div className="stat-grid" style={{ marginBottom: 16 }}>
        <div className="card stat-card"><div className="stat-label">Revenue</div>
          <div className="stat-value">{rp(r.revenue)}</div><div className="stat-caption">Last {props.days} days</div></div>
        <div className="card stat-card"><div className="stat-label">Cost / COGS</div>
          <div className="stat-value">{rp(r.cost)}</div><div className="stat-caption">Last {props.days} days</div></div>
        <div className="card stat-card"><div className="stat-label">Net Profit</div>
          <div className="stat-value">{rp(r.profit)}</div><div className="stat-caption">Last {props.days} days</div></div>
        <div className="card stat-card"><div className="stat-label">Transactions</div>
          <div className="stat-value">{r.transactions}</div><div className="stat-caption">Last {props.days} days</div></div>
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Daily Transactions</h2>
        <p className="card-sub">Number of transactions in the last {props.days} days</p>
        <Chart daily={r.daily} />
      </div>
      <div className="two-col">
        <div className="card">
          <h2>Best-selling Products</h2>
          {r.topProducts.length === 0 && <p className="empty">No sales in this period.</p>}
          {r.topProducts.map((t, i) => (
            <div className="top-row" key={t.name}>
              <span className="top-name">{t.name}</span>
              <span className="bar-track"><span className={`bar-fill ${i === 0 ? 'stripe-lime' : 'stripe-grey'}`}
                style={{ display: 'block', width: `${Math.max(14, (t.qty / maxTop) * 100)}%` }} /></span>
              <span className="count-pill" style={i === 0 ? { background: 'var(--accent)', color: 'var(--on-accent)' } : {}}>{t.qty}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <h2>Payment Methods</h2>
          <p className="card-sub">How customers pay, last {props.days} days</p>
          <div className="pay-bars">
            {r.paymentMethods.map((m) => (
              <button className="pay-col" key={m.method}
                onClick={() => toast(`${methodLabel[m.method]}: ${m.count} transactions · ${rp(m.amount)}`)}>
                <span className="pay-chip" style={methodChip[m.method]}>{m.count}</span>
                <span className={`pay-bar ${methodStripe[m.method]}`}
                  style={{ height: Math.max(14, (m.count / maxPay) * 110) }} />
                <span className="pay-label">{methodLabel[m.method]}</span>
              </button>
            ))}
          </div>
          <div style={{ marginTop: 16 }}>
            {r.paymentMethods.map((m) => (
              <div className="list-row" key={m.method}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{methodLabel[m.method]}</span>
                <span className="tabular" style={{ fontWeight: 800, fontSize: 14 }}>{rp(m.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function SettingsPage({ props, toast }) {
  const isAdmin = props.user.role === 'admin';
  const store = useForm({ store_name: props.settings.storeName, tax_percent: props.settings.taxPercent });
  const account = useForm({ name: '', username: '', password: '' });
  const pw = useForm({ current_password: '', password: '', password_confirmation: '' });
  const err = (e) => toast(Object.values(e)[0] || 'Check the form again.');
  return (
    <>
      <div className="title-block">
        <h1 className="page-title">Settings</h1>
        <p className="subtitle">Signed in as {props.user.username} ({isAdmin ? 'Admin' : 'Cashier'}).</p>
      </div>
      <div className="stack" style={{ maxWidth: 760 }}>
        {isAdmin && (
          <div className="card">
            <h2>Store</h2>
            <form className="form-grid two" style={{ marginTop: 16 }}
              onSubmit={(e) => { e.preventDefault(); store.put('/settings', { preserveScroll: true, onError: err }); }}>
              <div><label className="field">Store name</label>
                <input className="input" value={store.data.store_name}
                  onChange={(e) => store.setData('store_name', e.target.value)} /></div>
              <div><label className="field">Tax percent (%)</label>
                <input className="input tabular" type="number" min="0" max="100" step="0.1" value={store.data.tax_percent}
                  onChange={(e) => store.setData('tax_percent', e.target.value)} /></div>
              <div style={{ gridColumn: '1 / -1' }}>
                <button className="btn-primary" disabled={store.processing}>Save store settings</button></div>
            </form>
          </div>
        )}
        {isAdmin && (
          <div className="card">
            <h2>Manage Accounts</h2>
            <p className="card-sub">Admin can create and delete cashier accounts. Each account changes its own password.</p>
            <div style={{ marginTop: 12 }}>
              {props.accounts.map((a) => (
                <div className="list-row" key={a.id}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className="user-avatar"><UserRound size={19} /></span>
                    <span><strong style={{ display: 'block', fontSize: 14 }}>{a.name}</strong>
                      <span style={{ fontSize: 12, color: 'var(--dim)' }}>{a.username} · {a.role === 'admin' ? 'Admin' : 'Cashier'}</span></span>
                  </span>
                  {a.role !== 'admin' && (
                    <button className="btn-danger" style={{ padding: '4px 12px', fontSize: 13 }}
                      onClick={() => window.confirm(`Delete cashier account ${a.username}?`) &&
                        router.delete(`/accounts/${a.id}`, { preserveScroll: true })}>Delete</button>
                  )}
                </div>
              ))}
            </div>
            <form className="form-grid two" style={{ marginTop: 16 }}
              onSubmit={(e) => { e.preventDefault();
                account.post('/accounts', { preserveScroll: true, onSuccess: () => account.reset(), onError: err }); }}>
              <div><label className="field">Cashier name</label>
                <input className="input" value={account.data.name} onChange={(e) => account.setData('name', e.target.value)} /></div>
              <div><label className="field">Username</label>
                <input className="input" value={account.data.username} onChange={(e) => account.setData('username', e.target.value)} /></div>
              <div><label className="field">Initial password</label>
                <input className="input" type="password" value={account.data.password}
                  onChange={(e) => account.setData('password', e.target.value)} /></div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button className="btn-primary" disabled={account.processing}><Plus size={16} /> Add Cashier</button></div>
            </form>
          </div>
        )}
        <div className="card">
          <h2>Change Password</h2>
          <p className="card-sub">Change the password for your own account ({props.user.username}).</p>
          <form className="form-grid two" style={{ marginTop: 16 }}
            onSubmit={(e) => { e.preventDefault();
              pw.put('/password', { preserveScroll: true, onSuccess: () => pw.reset(), onError: err }); }}>
            <div><label className="field">Current password</label>
              <input className="input" type="password" autoComplete="current-password" value={pw.data.current_password}
                onChange={(e) => pw.setData('current_password', e.target.value)} /></div>
            <div><label className="field">New password</label>
              <input className="input" type="password" autoComplete="new-password" value={pw.data.password}
                onChange={(e) => pw.setData('password', e.target.value)} /></div>
            <div><label className="field">Confirm new password</label>
              <input className="input" type="password" autoComplete="new-password" value={pw.data.password_confirmation}
                onChange={(e) => pw.setData('password_confirmation', e.target.value)} /></div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button className="btn-primary" disabled={pw.processing}>Change password</button></div>
          </form>
        </div>
      </div>
    </>
  );
}

export default function App(props) {
  const [dark, toggleTheme] = useTheme();
  const [toastMsg, setToastMsg] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [search, setSearch] = useState('');
  const isAdmin = props.user.role === 'admin';
  const toast = (msg) => { setToastMsg(msg); window.clearTimeout(toast._t); toast._t = window.setTimeout(() => setToastMsg(''), 4000); };
  useEffect(() => { if (props.flash?.success) toast(props.flash.success); }, [props.flash?.success]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { setNotifOpen(false); setMoreOpen(false); } };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);
  const nav = [
    { view: 'dashboard', label: 'Dashboard', icon: Home, href: '/' },
    { view: 'checkout', label: 'Checkout', icon: ShoppingCart, href: '/checkout' },
    { view: 'products', label: 'Products', icon: Package, href: '/products' },
    { view: 'transactions', label: 'Transactions', icon: ReceiptText, href: '/transactions' },
    ...(isAdmin ? [{ view: 'reports', label: 'Reports', icon: BarChart3, href: '/reports' }] : []),
  ];
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const lowCount = props.lowStock.length;
  return (
    <div className="page-wrap">
      <div className="shell">
        <header className="topbar">
          <button className="logo-btn" onClick={() => router.visit('/')} aria-label="Kasirin dashboard">
            <Logo storeName={props.settings.storeName} />
          </button>
          <form className="header-search" onSubmit={(e) => { e.preventDefault(); router.visit('/checkout?q=' + encodeURIComponent(search)); }}>
            <Search size={16} />
            <input placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
          </form>
          <div className="header-right">
            <div style={{ position: 'relative' }}>
              <button className="icon-circle" aria-label="Low stock notifications" onClick={() => setNotifOpen(!notifOpen)}>
                <Bell size={18} />
                {lowCount > 0 && <span className="badge">{lowCount}</span>}
              </button>
              {notifOpen && (
                <div className="notif-panel" role="dialog" aria-label="Low stock">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                      <TriangleAlert size={17} style={{ color: 'var(--orange)' }} /> Low Stock</strong>
                    <button className="icon-circle" style={{ width: 32, height: 32 }} aria-label="Close notifications"
                      onClick={() => setNotifOpen(false)}><X size={15} /></button>
                  </div>
                  {props.lowStock.length === 0 && <p className="empty">Stock looks fine.</p>}
                  {props.lowStock.map((p) => (
                    <div className="list-row" key={p.id}>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</span>
                      <span className="tabular bad" style={{ fontSize: 14, fontWeight: 800 }}>{p.stock} left</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <span className="date-pill"><Clock3 size={14} /> {today}</span>
            <button className="icon-circle" onClick={toggleTheme} aria-label="Toggle dark mode">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="icon-circle" aria-label="Log out"
              onClick={() => router.post('/logout')}><LogOut size={18} /></button>
          </div>
        </header>
        <div className="layout">
          <aside className="sidebar">
            <p className="side-label">Main Menu</p>
            <nav>
              {nav.map((n) => (
                <button key={n.view} className={`nav-item ${props.view === n.view ? 'active' : ''}`}
                  onClick={() => router.visit(n.href)}>
                  <n.icon size={19} /> {n.label}
                </button>
              ))}
            </nav>
            <div className="side-divider" />
            <p className="side-label">Support</p>
            <nav>
              <button className={`nav-item ${props.view === 'settings' ? 'active' : ''}`}
                onClick={() => router.visit('/settings')}><Settings size={19} /> Settings</button>
              <button className="nav-item"
                onClick={() => toast('Tip: scan a barcode on Checkout, or search products from the top bar.')}>
                <CircleHelp size={19} /> Help</button>
            </nav>
            <div className="side-bottom">
              <p className="tagline">Checkout, stock, and store reports in one place.</p>
              <div className="user-row">
                <span className="user-avatar"><UserRound size={19} /></span>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: 14, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {props.user.name}</strong>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {props.user.username} · {isAdmin ? 'Admin' : 'Cashier'}</span>
                </span>
              </div>
            </div>
          </aside>
          <main className="main">
            {props.view === 'dashboard' && <Dashboard props={props} toast={toast} />}
            {props.view === 'checkout' && <Checkout props={props} toast={toast} />}
            {props.view === 'products' && <Products props={props} toast={toast} />}
            {props.view === 'transactions' && <Transactions props={props} toast={toast} />}
            {props.view === 'reports' && <Reports props={props} toast={toast} />}
            {props.view === 'settings' && <SettingsPage props={props} toast={toast} />}
          </main>
        </div>
      </div>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        <div className="bottom-inner">
          <button className={`bottom-item ${props.view === 'dashboard' ? 'active' : ''}`} onClick={() => router.visit('/')}>
            <Home size={20} /> Dashboard</button>
          <button className={`bottom-item ${props.view === 'products' ? 'active' : ''}`} onClick={() => router.visit('/products')}>
            <Package size={20} /> Products</button>
          <button className={`center-wrap ${props.view === 'checkout' ? 'active' : ''}`} onClick={() => router.visit('/checkout')}>
            <span className="center-btn"><ShoppingCart size={21} /></span> Checkout</button>
          <button className={`bottom-item ${props.view === 'transactions' ? 'active' : ''}`} onClick={() => router.visit('/transactions')}>
            <ReceiptText size={20} /> Transactions</button>
          <button className={`bottom-item ${['reports', 'settings'].includes(props.view) ? 'active' : ''}`} onClick={() => setMoreOpen(true)}>
            <LayoutGrid size={20} /> More</button>
        </div>
      </nav>
      {moreOpen && (
        <div className="sheet-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="More menu">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>More Menu</h2>
              <button className="icon-circle" style={{ width: 36, height: 36 }} aria-label="Close menu" onClick={() => setMoreOpen(false)}><X size={16} /></button>
            </div>
            {isAdmin && (
              <button className="sheet-row" onClick={() => { setMoreOpen(false); router.visit('/reports'); }}>
                <BarChart3 size={19} /> Reports <ChevronRight size={18} style={{ marginLeft: 'auto', color: 'var(--dim)' }} /></button>
            )}
            <button className="sheet-row" onClick={() => { setMoreOpen(false); router.visit('/settings'); }}>
              <Settings size={19} /> Settings <ChevronRight size={18} style={{ marginLeft: 'auto', color: 'var(--dim)' }} /></button>
            <p className="side-label" style={{ marginTop: 20 }}>Appearance</p>
            <button className="sheet-row" onClick={toggleTheme}>
              {dark ? <Sun size={19} /> : <Moon size={19} />} Dark Mode
              <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--dim)', fontWeight: 500 }}>{dark ? 'On' : 'Dark background'}</span></button>
          </div>
        </div>
      )}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  );
}
