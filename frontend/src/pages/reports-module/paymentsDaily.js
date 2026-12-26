// BUG-768 — per-day payment-method amounts for the Daily Payment Breakdown table/export.
// Pure helper: kept out of PaymentsMockup.jsx only so it can be unit-tested.

// Row keys already used by the table/export; a method with one of these names must not overwrite them.
const RESERVED_ROW_KEYS = ['date', 'total', 'orders', 'label'];

// payments: [{ method, revenue, orders }] for ONE day. Duplicate methods are summed (IA R2).
export const sumDayPayments = (payments) => {
  const out = {};
  (Array.isArray(payments) ? payments : []).forEach((p) => {
    const m = p?.method;
    if (!m || RESERVED_ROW_KEYS.includes(m)) return;
    out[m] = (out[m] || 0) + (Number(p?.revenue) || 0);
  });
  return out;
};

// One row per day: { date, total, orders, [method]: revenue }
export const buildDailyRows = (daily) =>
  (Array.isArray(daily) ? daily : []).map((d) => ({
    date: d?.date || '',
    total: d?.revenue || 0,
    orders: d?.orders || 0,
    ...sumDayPayments(d?.payments),
  }));
