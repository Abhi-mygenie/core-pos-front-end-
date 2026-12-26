// BUG-767: 125 gm must stay 125 gm; Kg/L quick-select list same as gm/ml
import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

jest.mock('../../constants', () => ({ COLORS: {} }));
jest.mock('../../hooks/useKeyboardShortcuts', () => ({ useKeyboardShortcuts: () => {} }));

const WeightEntryModal = require('../../components/order-entry/WeightEntryModal').default;

const open = (itemUnit = 'Kg', props = {}) => {
  const onConfirm = jest.fn();
  render(
    <WeightEntryModal item={{ name: 'Item', itemUnit, itemUnitPrice: 666.67 }} onConfirm={onConfirm} onClose={() => {}} {...props} />
  );
  return onConfirm;
};
const input = () => screen.getByTestId('weight-input');
const type = (v) => fireEvent.change(input(), { target: { value: v } });
const add = () => fireEvent.click(screen.getByTestId('weight-confirm'));
const enter = () => fireEvent.keyDown(input(), { key: 'Enter' });
const pillLabels = () => screen.getAllByTestId(/^weight-pill-/).map((b) => b.textContent);
const CASES = [['125', 0.125], ['255', 0.255], ['1255', 1.255], ['175', 0.175]];

describe('BUG-767 WeightEntryModal', () => {
  afterEach(cleanup);

  test.each(CASES)('T1/T2/T6 Add button: %s gm -> %s Kg', (typed, expected) => {
    const onConfirm = open();
    type(typed);
    add();
    expect(onConfirm).toHaveBeenCalledWith(expected);
  });

  test('T2 1 gm -> 0.001 Kg', () => {
    const onConfirm = open();
    type('1');
    add();
    expect(onConfirm).toHaveBeenCalledWith(0.001);
  });

  test.each(CASES)('T3 Enter key: %s gm -> %s Kg', (typed, expected) => {
    const onConfirm = open('Kg', { kbdEnabled: true });
    type(typed);
    enter();
    expect(onConfirm).toHaveBeenCalledWith(expected);
  });

  test('T4 Enter clamps to 50 gm; invalid input does not confirm', () => {
    const onConfirm = open('Kg', { kbdEnabled: true });
    type('10');
    enter();
    expect(onConfirm).toHaveBeenCalledWith(0.05);
    onConfirm.mockClear();
    type('');
    enter();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a valid weight')).toBeTruthy();
  });

  test('T5 gm item stays in gm', () => {
    const onConfirm = open('gm');
    type('125');
    add();
    expect(onConfirm).toHaveBeenCalledWith(125);
  });

  test.each([['Kg', '50'], ['L', '50'], ['gm', '100'], ['ml', '100']])('T7/T8 %s item opens at %s', (unit, value) => {
    open(unit);
    expect(input().value).toBe(value);
    if (value === '50') expect(screen.getByTestId('weight-minus').disabled).toBe(true);
  });

  test.each([['Kg', 'gm', 'Kg'], ['L', 'ml', 'L']])('T9 %s item shows 8 pills', (unit, sm, big) => {
    open(unit);
    expect(pillLabels()).toEqual([...[50, 100, 250, 500, 750].map((v) => `${v} ${sm}`), `1 ${big}`, `2 ${big}`, `5 ${big}`]);
  });

  test.each([['gm'], ['ml']])('T9 %s pill list unchanged', (unit) => {
    open(unit);
    expect(pillLabels()).toEqual([50, 100, 250, 500, 750, 1000].map((v) => `${v} ${unit}`));
  });

  test('T10 clicking a pill sets the input', () => {
    const onConfirm = open();
    fireEvent.click(screen.getByTestId('weight-pill-750'));
    expect(input().value).toBe('750');
    add();
    expect(onConfirm).toHaveBeenCalledWith(0.75);
  });
});
