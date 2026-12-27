// CR-586: General Settings toggles service (read normalisation + partial write)
import api from '../../../api/axios';
import { API_ENDPOINTS } from '../../../api/constants';
import { getGeneralApiToggles, updateGeneralApiToggles } from '../../../api/services/restaurantSettingsService';

jest.mock('../../../api/axios', () => ({ get: jest.fn(), post: jest.fn() }));

const listWith = (basic) => api.get.mockResolvedValue({ data: { data: { basic } } });
const sentData = () => JSON.parse(api.post.mock.calls[0][1].get('data'));

describe('CR-586 restaurantSettingsService toggles', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.post.mockResolvedValue({ data: { status: true } });
  });

  test('T1 maps Yes/No/boolean/1/0 to booleans', async () => {
    listWith({ edit_order_confirm_web: 'Yes', show_out_of_stock_items: 'No', auto_hk_on_rm_checkout: false, e_invoice: 1 });
    expect(await getGeneralApiToggles()).toEqual({
      editOrderConfirmWeb: true, showOutOfStockItems: false, autoHkOnRmCheckout: false, eInvoice: true,
    });
    listWith({ edit_order_confirm_web: true, show_out_of_stock_items: 0, auto_hk_on_rm_checkout: true, e_invoice: 'No' });
    expect(await getGeneralApiToggles()).toEqual({
      editOrderConfirmWeb: true, showOutOfStockItems: false, autoHkOnRmCheckout: true, eInvoice: false,
    });
  });

  test('T2 absent keys are null', async () => {
    listWith({});
    expect(await getGeneralApiToggles()).toEqual({
      editOrderConfirmWeb: null, showOutOfStockItems: null, autoHkOnRmCheckout: null, eInvoice: null,
    });
  });

  test('T3 sends only the changed key', async () => {
    await updateGeneralApiToggles({ eInvoice: true });
    expect(sentData()).toEqual({ basic: { e_invoice: 'Yes' } });
  });

  test('T4 housekeeping is boolean, the others Yes/No', async () => {
    await updateGeneralApiToggles({ autoHkOnRmCheckout: false, editOrderConfirmWeb: true, showOutOfStockItems: false });
    expect(sentData()).toEqual({
      basic: { auto_hk_on_rm_checkout: false, edit_order_confirm_web: 'Yes', show_out_of_stock_items: 'No' },
    });
  });

  test('T5 posts multipart to update-settings', async () => {
    await updateGeneralApiToggles({ eInvoice: false });
    expect(api.post).toHaveBeenCalledWith(
      API_ENDPOINTS.RESTAURANT_SETTINGS_UPDATE,
      expect.any(FormData),
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
  });

  test('T6 empty change set makes no request', async () => {
    expect(await updateGeneralApiToggles({})).toBeNull();
    expect(api.post).not.toHaveBeenCalled();
  });
});
