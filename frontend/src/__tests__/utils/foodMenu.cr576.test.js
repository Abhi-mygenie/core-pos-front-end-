// CR-576: unit tests for Order Report Beta food-menu helpers
import { menuKey, buildMenuLabels, listMenus, matchesMenuFilter, buildMenuTotals, menuBadgeCls } from '../../utils/foodMenu';

const rows = [
  { food_for: 'normal', a: 1 },
  { food_for: 'Normal', a: 2 },
  { food_for: 'Premium', a: 5 },
  { food_for: 'Kids Menu', a: 3 },
  { food_for: 'Aggregator', a: 7 },
  { food_for: '', a: 4 },
  { a: 6 },
  { food_for: 'normal', a: 1 },
];
const amt = (r) => r.a;

describe('CR-576 foodMenu', () => {
  test('V1 menuKey trims, lowercases, handles null', () => {
    expect(menuKey('  Premium ')).toBe('premium');
    expect(menuKey(null)).toBe('');
    expect(menuKey(undefined)).toBe('');
  });

  test('V2 labels: mixed case groups under one label; lowercase-only gets capital; custom kept', () => {
    const labels = buildMenuLabels(rows);
    expect(labels.get('normal')).toBe('Normal');
    expect(labels.get('kids menu')).toBe('Kids Menu');
    expect(buildMenuLabels([{ food_for: 'normal' }]).get('normal')).toBe('Normal');
  });

  test('F1 custom lowercase name stays exactly as created; standard names get capitalised', () => {
    expect(buildMenuLabels([{ food_for: 'kop' }]).get('kop')).toBe('kop');
    expect(listMenus([{ food_for: 'kop' }, { food_for: 'premium' }])).toEqual(['Premium', 'kop']);
    expect(buildMenuTotals([{ food_for: 'kop', a: 1 }], amt).lines[0].label).toBe('kop');
  });

  test('V3 listMenus order: known first, then custom A-Z, nothing hardcoded', () => {
    expect(listMenus(rows)).toEqual(['Normal', 'Premium', 'Aggregator', 'Kids Menu']);
    expect(listMenus([{ food_for: 'Zed' }, { food_for: 'Alpha' }])).toEqual(['Alpha', 'Zed']);
    expect(listMenus([])).toEqual([]);
  });

  test('V4 matchesMenuFilter: case-insensitive, blank stays visible, empty selection keeps all', () => {
    expect(matchesMenuFilter({ food_for: 'normal' }, 'Normal')).toBe(true);
    expect(matchesMenuFilter({ food_for: 'Party' }, 'Normal')).toBe(false);
    expect(matchesMenuFilter({ food_for: '' }, 'Normal')).toBe(true);
    expect(matchesMenuFilter({}, 'Normal')).toBe(true);
    expect(matchesMenuFilter({ food_for: 'Party' }, '')).toBe(true);
  });

  test('V5 buildMenuTotals: lines + blank bucket add up to the full amount', () => {
    const t = buildMenuTotals(rows, amt);
    expect(t.lines.map((l) => [l.label, l.orders, l.amount])).toEqual([
      ['Normal', 3, 4], ['Premium', 1, 5], ['Aggregator', 1, 7], ['Kids Menu', 1, 3],
    ]);
    expect(t.blank).toEqual({ orders: 2, amount: 10 });
    const sum = t.lines.reduce((s, l) => s + l.amount, 0) + t.blank.amount;
    expect(sum).toBe(rows.reduce((s, r) => s + r.a, 0));
    const orders = t.lines.reduce((s, l) => s + l.orders, 0) + t.blank.orders;
    expect(orders).toBe(rows.length);
  });

  test('V6 amount function is injected (e.g. partial-payment leg amount)', () => {
    const t = buildMenuTotals([{ food_for: 'Normal', a: 100, leg: 40 }], (r) => r.leg);
    expect(t.lines[0].amount).toBe(40);
    expect(buildMenuTotals([{ food_for: 'Normal' }], () => undefined).lines[0].amount).toBe(0);
  });

  test('V7 badge colours', () => {
    expect(menuBadgeCls('Normal')).toContain('zinc');
    expect(menuBadgeCls('Party')).toContain('purple');
    expect(menuBadgeCls('PREMIUM')).toContain('amber');
    expect(menuBadgeCls('Aggregator')).toContain('orange');
    expect(menuBadgeCls('Bar & Drinks')).toContain('sky');
  });

  test('V14 blank-only rows give a blank bucket and no lines', () => {
    const t = buildMenuTotals([{ food_for: null, a: 9 }], amt);
    expect(t.lines).toEqual([]);
    expect(t.blank).toEqual({ orders: 1, amount: 9 });
  });
});
