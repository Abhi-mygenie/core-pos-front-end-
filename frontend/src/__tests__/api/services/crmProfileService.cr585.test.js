// CR-585: CRM profile service URLs/methods (T10)
import api from '../../../api/axios';
import * as svc from '../../../api/services/crmProfileService';

jest.mock('../../../api/axios', () => ({ get: jest.fn(), put: jest.fn(), post: jest.fn(), delete: jest.fn() }));

const BASE = '/api/v2/vendoremployee/crm-profile';

describe('CR-585 crmProfileService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    ['get', 'put', 'post', 'delete'].forEach((m) => api[m].mockResolvedValue({ data: { ok: m } }));
  });

  test('T10 each fn hits the right URL + method and returns data', async () => {
    expect(await svc.getCrmProfile()).toEqual({ ok: 'get' });
    expect(api.get).toHaveBeenLastCalledWith(BASE);
    await svc.putCrmProfile({ city: 'Goa' });
    expect(api.put).toHaveBeenLastCalledWith(BASE, { city: 'Goa' });
    await svc.syncCrmProfile();
    expect(api.post).toHaveBeenLastCalledWith(`${BASE}/sync`);
    await svc.getImportDraft();
    expect(api.get).toHaveBeenLastCalledWith(`${BASE}/import-draft`);
    await svc.fetchImportDraft();
    expect(api.post).toHaveBeenLastCalledWith(`${BASE}/import-draft/fetch`, {});
    await svc.fetchImportDraft(true);
    expect(api.post).toHaveBeenLastCalledWith(`${BASE}/import-draft/fetch`, { refresh: true });
    await svc.applyImportDraft({ email: 'crm' });
    expect(api.post).toHaveBeenLastCalledWith(`${BASE}/import-draft/apply`, { decisions: { email: 'crm' } });
    await svc.discardImportDraft();
    expect(api.delete).toHaveBeenLastCalledWith(`${BASE}/import-draft`);
  });

  test('T10b getImportDraft: null on 404, rethrows 500', async () => {
    api.get.mockRejectedValueOnce({ response: { status: 404 } });
    expect(await svc.getImportDraft()).toBeNull();
    const e500 = { response: { status: 500 } };
    api.get.mockRejectedValueOnce(e500);
    await expect(svc.getImportDraft()).rejects.toBe(e500);
  });
});
