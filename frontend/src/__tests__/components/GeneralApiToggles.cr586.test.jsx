// CR-586: General Settings toggles section
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import GeneralApiToggles from '../../components/panels/settings/GeneralApiToggles';
import * as service from '../../api/services/restaurantSettingsService';

jest.mock('../../api/services/restaurantSettingsService', () => ({
  getGeneralApiToggles: jest.fn(),
  updateGeneralApiToggles: jest.fn(),
}));
jest.mock('sonner', () => ({ toast: { success: jest.fn(), info: jest.fn(), error: jest.fn() } }));
jest.mock('../../components/panels/settings/shared', () => ({
  SectionTitle: ({ title }) => <h3>{title}</h3>,
  ToggleSwitch: ({ label, checked, onChange, disabled, testId }) => (
    <label>
      {label}
      <button data-testid={testId} aria-pressed={checked} disabled={disabled} onClick={() => onChange(!checked)} />
    </label>
  ),
}));

const server = { editOrderConfirmWeb: true, showOutOfStockItems: false, autoHkOnRmCheckout: false, eInvoice: false };
const pressed = (id) => screen.getByTestId(id).getAttribute('aria-pressed');
const saveBtn = () => screen.getByTestId('general-api-toggles-save');
const renderLoaded = async () => {
  render(<GeneralApiToggles />);
  await screen.findByTestId('toggle-e-invoice');
};

describe('CR-586 GeneralApiToggles', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    service.getGeneralApiToggles.mockResolvedValue(server);
    service.updateGeneralApiToggles.mockResolvedValue({});
  });

  test('T7 exact labels with server values', async () => {
    await renderLoaded();
    ['Confirm before saving an order edit (web)', 'Show out-of-stock items (web)', 'Auto housekeeping on room checkout', 'E invoice']
      .forEach((label) => expect(screen.getByText(label)).toBeTruthy());
    expect(pressed('toggle-edit-order-confirm-web')).toBe('true');
    expect(pressed('toggle-e-invoice')).toBe('false');
  });

  test('T8 Save disabled until change; Reset restores', async () => {
    await renderLoaded();
    expect(saveBtn().disabled).toBe(true);
    fireEvent.click(screen.getByTestId('toggle-e-invoice'));
    expect(saveBtn().disabled).toBe(false);
    fireEvent.click(screen.getByTestId('general-api-toggles-reset'));
    expect(pressed('toggle-e-invoice')).toBe('false');
    expect(saveBtn().disabled).toBe(true);
  });

  test('T9 saves only the changed key, re-reads, toasts', async () => {
    await renderLoaded();
    fireEvent.click(screen.getByTestId('toggle-show-out-of-stock-items'));
    fireEvent.click(saveBtn());
    await waitFor(() => expect(service.getGeneralApiToggles).toHaveBeenCalledTimes(2));
    expect(service.updateGeneralApiToggles).toHaveBeenCalledWith({ showOutOfStockItems: true });
    expect(toast.success).toHaveBeenCalledWith('Settings saved');
    expect(toast.info).not.toHaveBeenCalled();
  });

  test('T10 E invoice shows the next-login toast', async () => {
    await renderLoaded();
    fireEvent.click(screen.getByTestId('toggle-e-invoice'));
    fireEvent.click(saveBtn());
    await waitFor(() => expect(toast.info).toHaveBeenCalledWith('E invoice applies after your next login'));
  });

  test('T11 save error keeps edits', async () => {
    service.updateGeneralApiToggles.mockRejectedValue({ response: { data: { message: 'Nope' } } });
    await renderLoaded();
    fireEvent.click(screen.getByTestId('toggle-e-invoice'));
    fireEvent.click(saveBtn());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Nope'));
    expect(pressed('toggle-e-invoice')).toBe('true');
    await waitFor(() => expect(saveBtn().disabled).toBe(false));
  });

  test('T12 load error shows Retry', async () => {
    service.getGeneralApiToggles.mockRejectedValueOnce(new Error('x'));
    render(<GeneralApiToggles />);
    fireEvent.click(await screen.findByTestId('general-api-toggles-retry'));
    expect(await screen.findByTestId('toggle-e-invoice')).toBeTruthy();
  });

  test('T13 missing key is disabled', async () => {
    service.getGeneralApiToggles.mockResolvedValue({ ...server, eInvoice: null });
    await renderLoaded();
    expect(screen.getByTestId('toggle-e-invoice').disabled).toBe(true);
    expect(screen.getByText('Not available on this server')).toBeTruthy();
  });
});
