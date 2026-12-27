// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// Restaurant Settings Service — CR-019
// Self-onboarding wizard API calls

import api from '../axios';
import { API_ENDPOINTS } from '../constants';
import { fromAPI, toAPI } from '../transforms/restaurantSettingsTransform';

/**
 * Fetch current restaurant settings
 * @returns {Promise<Object>} - Transformed per-step form data { step1..step6 }
 */
export const getSettings = async () => {
  const response = await api.get(API_ENDPOINTS.RESTAURANT_SETTINGS_LIST);
  return fromAPI.settingsResponse(response.data.data);
};

/**
 * Update restaurant settings
 * @param {Object} formState - All steps { step1, step2, ..., step6 }
 * @param {File|null} logoFile - Logo image file
 * @param {File|null} pdfFile - PDF menu file
 * @returns {Promise<Object>} - API response
 */
export const updateSettings = async (formState, logoFile = null, pdfFile = null) => {
  const payload = toAPI.settingsPayload(formState);
  const formData = new FormData();
  formData.append('data', JSON.stringify(payload));
  if (logoFile) formData.append('logo', logoFile);
  if (pdfFile) formData.append('pdf', pdfFile);

  const response = await api.post(API_ENDPOINTS.RESTAURANT_SETTINGS_UPDATE, formData);
  return response.data;
};

/** Upload shared custom order-alert ringtone (wav/mp3/ogg). */
export const uploadOrderAlertTone = async (file) => {
  const formData = new FormData();
  formData.append('tone', file);
  const response = await api.post(API_ENDPOINTS.ORDER_ALERT_TONE, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

/** Clear shared custom order-alert ringtone. */
export const clearOrderAlertTone = async () => {
  const response = await api.delete(API_ENDPOINTS.ORDER_ALERT_TONE);
  return response.data;
};

// CR-385 M7 — raw read of the two Front Desk rules (basic.* with the pms.* aliases, BQ-385-11)
export const getFrontDeskRules = async () => {
  const response = await api.get(API_ENDPOINTS.RESTAURANT_SETTINGS_LIST);
  const basic = response.data?.data?.basic ?? {};
  return {
    allowEarlyCheckin: Boolean(basic.allow_early_checkin ?? basic['pms.allow_early_checkin'] ?? false),
    extendRateMode: (basic.extend_rate_mode ?? basic['pms.extend_rate_mode']) === 'held' ? 'held' : 'calendar',
    autoPrintCheckinReceipt: Boolean(basic.auto_print_checkin_receipt ?? basic['pms.auto_print_checkin_receipt'] ?? false), // CR-385 M3 D32 (read-only; M7 writes only the two rules)
  };
};

// CR-385 M7 — partial write of the two Front Desk rules (multipart data={"basic":{…}} — the only accepted shape, C10)
// Note: must explicitly set multipart/form-data because the shared axios instance defaults Content-Type to application/json.
export const updateFrontDeskRules = async ({ allowEarlyCheckin, extendRateMode }) => {
  const formData = new FormData();
  formData.append('data', JSON.stringify({ basic: { allow_early_checkin: Boolean(allowEarlyCheckin), extend_rate_mode: extendRateMode === 'held' ? 'held' : 'calendar' } }));
  const response = await api.post(API_ENDPOINTS.RESTAURANT_SETTINGS_UPDATE, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

// CR-586 — General Settings server toggles (partial write, same pattern as CR-385 M7 Front Desk rules)
const isOn = (v) => v === true || v === 1 || ['yes', 'true', '1'].includes(String(v).toLowerCase());

// Returns null for a key the server did not send (older backend) so the UI can disable it.
export const getGeneralApiToggles = async () => {
  const basic = (await api.get(API_ENDPOINTS.RESTAURANT_SETTINGS_LIST)).data?.data?.basic ?? {};
  const read = (k) => (basic[k] === undefined ? null : isOn(basic[k]));
  return {
    editOrderConfirmWeb: read('edit_order_confirm_web'),
    showOutOfStockItems: read('show_out_of_stock_items'),
    autoHkOnRmCheckout: read('auto_hk_on_rm_checkout'),
    eInvoice: read('e_invoice'),
  };
};

const TOGGLE_WRITE = {
  editOrderConfirmWeb: ['edit_order_confirm_web', (b) => (b ? 'Yes' : 'No')],
  showOutOfStockItems: ['show_out_of_stock_items', (b) => (b ? 'Yes' : 'No')],
  autoHkOnRmCheckout: ['auto_hk_on_rm_checkout', (b) => Boolean(b)],
  eInvoice: ['e_invoice', (b) => (b ? 'Yes' : 'No')],
};

// CR-586 — `changed` holds only the toggles the owner flipped, e.g. { eInvoice: true }
export const updateGeneralApiToggles = async (changed) => {
  const basic = {};
  Object.entries(changed).forEach(([k, v]) => {
    if (TOGGLE_WRITE[k]) basic[TOGGLE_WRITE[k][0]] = TOGGLE_WRITE[k][1](v);
  });
  if (!Object.keys(basic).length) return null;
  const formData = new FormData();
  formData.append('data', JSON.stringify({ basic }));
  const response = await api.post(API_ENDPOINTS.RESTAURANT_SETTINGS_UPDATE, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
