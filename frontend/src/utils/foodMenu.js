// CR-576: Order Report Beta food-menu helpers (pure, no React)
const KNOWN = ['normal', 'party', 'premium', 'aggregator'];

export const menuKey = (v) => String(v ?? '').trim().toLowerCase();

const capFirst = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// key -> display label. Prefer a non-all-lowercase spelling seen in data; only the 4 standard names get a capital first letter when lowercase (custom names stay exactly as created).
export const buildMenuLabels = (rows) => {
  const labels = new Map();
  (rows || []).forEach((r) => {
    const raw = String(r?.food_for ?? '').trim();
    const key = menuKey(raw);
    if (!key) return;
    const cur = labels.get(key);
    if (!cur || (cur === cur.toLowerCase() && raw !== raw.toLowerCase())) labels.set(key, raw);
  });
  labels.forEach((v, k) => { if (KNOWN.includes(k) && v === v.toLowerCase()) labels.set(k, capFirst(v)); });
  return labels;
};

// display order only: Normal, Party, Premium, Aggregator first (if present), then other names A-Z
const orderKeys = (keys) => [
  ...KNOWN.filter((k) => keys.includes(k)),
  ...keys.filter((k) => !KNOWN.includes(k)).sort(),
];

export const listMenus = (rows) => {
  const labels = buildMenuLabels(rows);
  return orderKeys([...labels.keys()]).map((k) => labels.get(k));
};

// blank value stays visible under any selected menu (owner decision)
export const matchesMenuFilter = (row, selected) => {
  const sel = menuKey(selected);
  if (!sel) return true;
  const key = menuKey(row?.food_for);
  return key === '' || key === sel;
};

export const buildMenuTotals = (rows, getAmount) => {
  const labels = buildMenuLabels(rows);
  const acc = new Map();
  const blank = { orders: 0, amount: 0 };
  (rows || []).forEach((r) => {
    const key = menuKey(r?.food_for);
    const amt = getAmount(r) || 0;
    if (!key) { blank.orders += 1; blank.amount += amt; return; }
    const line = acc.get(key) || { key, label: labels.get(key), orders: 0, amount: 0 };
    line.orders += 1; line.amount += amt;
    acc.set(key, line);
  });
  return { lines: orderKeys([...acc.keys()]).map((k) => acc.get(k)), blank };
};

const BADGE = {
  normal: 'bg-zinc-100 text-zinc-800 border border-zinc-200',
  party: 'bg-purple-100 text-purple-800 border border-purple-200',
  premium: 'bg-amber-100 text-amber-900 border border-amber-300',
  aggregator: 'bg-orange-100 text-orange-800 border border-orange-200',
};
export const menuBadgeCls = (v) => BADGE[menuKey(v)] || 'bg-sky-100 text-sky-800 border border-sky-200';
