// CR-584: Item Sales Menu column, By Menu tab, saved-column migration and export
import React from 'react';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import ItemSalesLedgerMockup, { addMenuColOnce, groupRowsByMenu } from '../../pages/reports-module/ItemSalesLedgerMockup';
import { parseTopFoodSalesRow } from '../../api/services/topFoodSalesService';
import { exportReportAsExcel, openReportWindow, exportReportAsPDF } from '../../utils/reportExporter';

let mockData;
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true });
jest.mock('../../contexts', () => ({ useRestaurant: () => ({ restaurant: { id: 69 } }) }));
jest.mock('../../contexts/InsightsCacheContext', () => ({
  useInsightsCache: () => ({ sharedFrom: '2026-12-24', sharedTo: '2026-12-24', setSharedFrom: jest.fn(), setSharedTo: jest.fn() }),
}));
jest.mock('../../components/reports/useReportFetch', () => () => ({ data: mockData, isLoading: false, hasLoadedOnce: true, error: null, refetch: jest.fn() }));
jest.mock('../../components/reports/ReportLoadingShield', () => ({ children }) => <>{children}</>);
jest.mock('../../components/layout/Sidebar', () => () => null);
jest.mock('../../api/axios', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('../../utils/reportExporter', () => ({ exportReportAsExcel: jest.fn(), exportReportAsPDF: jest.fn(), openReportWindow: jest.fn() }));

const raw = (food_item, food_for, net, qty) => ({ food_item, food_for, net_sales: String(net), total_sales: String(net), total_quantity: String(qty), category_name: 'Food', station_name: 'KDS' });
const rows = [raw('premium food', 'Premium', 300, 3), raw('korean gimchi', 'kop', 100, 1), raw('a1', 'kop', 100, 0.125), raw('a1', 'Premium', 20, 1)].map(parseTopFoodSalesRow);

describe('CR-584 helpers', () => {
  test('T4/T5 groups by menu, sorted by net, custom spelling kept', () => {
    const groups = groupRowsByMenu(rows);
    expect(groups.map((g) => [g.name, g.items.length, g.totalNet])).toEqual([['Premium', 2, 320], ['kop', 2, 200]]);
  });

  test('T6 blank menus form one Normal group and totals add up', () => {
    const groups = groupRowsByMenu([raw('x', '', 5, 1), raw('y', 'normal', 7, 1)].map(parseTopFoodSalesRow));
    expect(groups.map((g) => [g.name, g.totalNet])).toEqual([['Normal', 12]]);
  });

  test('T7/T8 Menu column is added once and nothing else changes', () => {
    expect(addMenuColOnce(['rank', 'gst'], false)).toEqual(['rank', 'gst', 'foodFor']);
    expect(addMenuColOnce(['rank', 'gst'], true)).toEqual(['rank', 'gst']);
    expect(addMenuColOnce(['foodFor'], false)).toEqual(['foodFor']);
  });
});

describe('CR-584 page', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    mockData = { rows, grandTotal: 520 };
  });
  afterEach(cleanup);

  const download = () => {
    fireEvent.click(screen.getByTestId('item-sales-download-trigger'));
    fireEvent.click(screen.getByTestId('item-sales-download-excel'));
    return exportReportAsExcel.mock.calls[0][0];
  };

  test('Menu column shows a badge per row and search finds a menu', () => {
    render(<ItemSalesLedgerMockup />);
    expect(screen.getByTestId('item-sales-col-foodFor').textContent).toBe('Menu');
    expect(within(screen.getByTestId('item-sales-table')).getAllByText('kop')).toHaveLength(2);
    fireEvent.change(screen.getByTestId('item-sales-search'), { target: { value: 'premium' } });
    expect(screen.getByTestId('item-sales-meta').textContent).toMatch(/^2 items/);
  });

  test('By Menu tab groups and opens', () => {
    render(<ItemSalesLedgerMockup />);
    expect(screen.getByTestId('item-sales-tab-byMenu').textContent).toBe('By Menu2');
    fireEvent.click(screen.getByTestId('item-sales-tab-byMenu'));
    fireEvent.click(screen.getByTestId('menu-row-kop'));
    const box = screen.getByTestId('item-sales-menu-accordion');
    expect(within(box).getByText('korean gimchi')).toBeTruthy();
    expect(within(box).queryByText('premium food')).toBeNull();
  });

  test.each([['byCategory', 'category-row-Food', 'item-sales-category-accordion'], ['byStation', 'station-row-KDS', 'item-sales-station-accordion']])(
    '%s rows carry the menu badge', (tab, groupRow, container) => {
      render(<ItemSalesLedgerMockup />);
      fireEvent.click(screen.getByTestId(`item-sales-tab-${tab}`));
      fireEvent.click(screen.getByTestId(groupRow));
      expect(within(screen.getByTestId(container)).getAllByText('Premium')).toHaveLength(2);
    });

  test('saved column choice gets Menu once; hiding it survives a reload', () => {
    localStorage.setItem('cr136.columnVisibility.v1', JSON.stringify(['rank', 'foodItem', 'gst']));
    const first = render(<ItemSalesLedgerMockup />);
    expect(screen.getByTestId('item-sales-col-foodFor')).toBeTruthy();
    expect(screen.getByTestId('item-sales-col-gst')).toBeTruthy();
    expect(screen.queryByTestId('item-sales-col-stationName')).toBeNull();
    fireEvent.click(screen.getByText('Columns', { selector: 'button, button *' }));
    fireEvent.click(screen.getByTestId('col-toggle-foodFor'));
    first.unmount();
    render(<ItemSalesLedgerMockup />);
    expect(screen.queryByTestId('item-sales-col-foodFor')).toBeNull();
  });

  test('T9 export has 4 sheets, 3-decimal Qty and the Menu column', () => {
    render(<ItemSalesLedgerMockup />);
    const payload = download();
    expect(payload.sheets.map((s) => s.name)).toEqual(['All Items', 'By Category', 'By Station', 'By Menu']);
    const cols = payload.sheets[3].columns;
    expect(cols.find((c) => c.key === 'totalQuantity').format).toBe('qty3');
    expect(cols.some((c) => c.key === 'foodFor')).toBe(true);
  });

  test('T9 hidden Menu column is left out of the export', () => {
    localStorage.setItem('cr136.columnVisibility.v1', JSON.stringify(['foodItem']));
    localStorage.setItem('cr584.menuColAdded.v1', '1');
    render(<ItemSalesLedgerMockup />);
    expect(download().sheets[0].columns.map((c) => c.key)).toEqual(['foodItem']);
  });
});

describe('CR-584 qty3 export format', () => {
  const real = jest.requireActual('../../utils/reportExporter');
  const params = {
    title: 't', dateRange: {}, kpis: [],
    sheets: [{ name: 's', columns: [{ key: 'q', label: 'Q', format: 'qty3' }, { key: 'i', label: 'I', format: 'integer' }, { key: 'd', label: 'D', format: 'decimal' }], rows: [{ q: 0.125, i: 2.6, d: 0.125 }, { q: 1000, i: 1, d: 1 }] }],
  };

  const read = (blob) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsText(blob); });
  let blob;
  beforeEach(() => {
    window.URL.createObjectURL = jest.fn((b) => { blob = b; return 'blob:x'; });
    window.URL.revokeObjectURL = jest.fn();
  });

  test('T10 PDF keeps up to 3 decimals', async () => {
    real.exportReportAsPDF({ location: {}, addEventListener() {}, focus() {}, print() {} }, params);
    const html = await read(blob);
    expect(html).toContain('>0.125<');
    expect(html).toContain('>1,000<');
  });

  test('T11 Excel is numeric; other formats unchanged', async () => {
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    real.exportReportAsExcel(params, 'f');
    const xml = await read(blob);
    expect(xml).toMatch(/ss:StyleID="sQty3"><Data ss:Type="Number">0\.125</);
    expect(xml).toMatch(/ss:StyleID="sInt"><Data ss:Type="Number">3</);
    expect(xml).toMatch(/ss:StyleID="sDec"><Data ss:Type="Number">0\.13</);
    click.mockRestore();
  });
});
