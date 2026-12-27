// BUG-768: Daily Payment Breakdown per-method row values
import { buildDailyRows } from '../../../pages/reports-module/paymentsDaily';

const day = (date, payments, revenue = 0, orders = 0) => ({ date, revenue, orders, payments });

describe('BUG-768 buildDailyRows', () => {
  test('T1 puts per-method amounts on each row', () => {
    const rows = buildDailyRows([day('2026-12-24', [{ method: 'Cash', revenue: 420 }, { method: 'UPI', revenue: 100 }], 520, 3)]);
    expect(rows).toEqual([{ date: '2026-12-24', total: 520, orders: 3, Cash: 420, UPI: 100 }]);
  });

  test('T2 empty payments gives only date/total/orders', () => {
    expect(buildDailyRows([day('2026-12-23', [])])).toEqual([{ date: '2026-12-23', total: 0, orders: 0 }]);
  });

  test('T3 duplicate method in one day is summed', () => {
    const [row] = buildDailyRows([day('d', [{ method: 'Cash', revenue: 10 }, { method: 'Cash', revenue: 15 }])]);
    expect(row.Cash).toBe(25);
  });

  test('T4 per-method sums over days equal range totals', () => {
    const rows = buildDailyRows([
      day('1', [{ method: 'Cash', revenue: 200 }, { method: 'UPI', revenue: 100 }]),
      day('2', []),
      day('3', [{ method: 'Cash', revenue: 220 }]),
    ]);
    const sum = (m) => rows.reduce((s, r) => s + (r[m] || 0), 0);
    expect([sum('Cash'), sum('UPI')]).toEqual([420, 100]);
  });

  test('T5 method strings pass through unchanged', () => {
    const [row] = buildDailyRows([day('d', [{ method: 'Credit', revenue: 5 }, { method: 'card', revenue: 7 }])]);
    expect(row).toMatchObject({ Credit: 5, card: 7 });
  });

  test('T6 missing or bad input does not crash', () => {
    expect(buildDailyRows(null)).toEqual([]);
    expect(buildDailyRows(undefined)).toEqual([]);
    expect(buildDailyRows([{}])).toEqual([{ date: '', total: 0, orders: 0 }]);
    expect(buildDailyRows([day('d', [{ method: 'Cash', revenue: 'x' }, null])])[0].Cash).toBe(0);
  });

  test('T7 reserved method names do not overwrite row keys', () => {
    const [row] = buildDailyRows([day('d', [{ method: 'total', revenue: 9 }, { method: 'orders', revenue: 9 }, { method: 'date', revenue: 9 }], 50, 2)]);
    expect(row).toEqual({ date: 'd', total: 50, orders: 2 });
  });

  test('T8 zero-sale days are kept', () => {
    expect(buildDailyRows([day('1', []), day('2', [])])).toHaveLength(2);
  });
});
