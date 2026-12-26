// CR-585: CRM Profile view / review / editor / tile (T11-T20)
import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import * as svc from '../../api/services/crmProfileService';
import CrmProfileView from '../../components/panels/settings/CrmProfileView';
import SettingsPanel from '../../components/panels/SettingsPanel';
import draft675 from '../../../../memory/evidence/CR-585/r675_import_draft.json';

jest.mock('../../api/services/crmProfileService', () => ({
  getCrmProfile: jest.fn(), putCrmProfile: jest.fn(), syncCrmProfile: jest.fn(), getImportDraft: jest.fn(),
  fetchImportDraft: jest.fn(), applyImportDraft: jest.fn(), discardImportDraft: jest.fn(),
}));
jest.mock('sonner', () => ({ toast: { success: jest.fn(), info: jest.fn(), error: jest.fn() } }));
jest.mock('../../components/panels/settings/ViewEditViews', () => {
  const Stub = () => <div>stub</div>;
  return { RestaurantInfoView: Stub, TaxGstView: Stub, ServiceChargeView: Stub, DeliverySettingsView: Stub, GeneralSettingsView: Stub };
});
jest.mock('../../components/panels/settings/ListFormViews', () => {
  const Stub = () => <div>stub</div>;
  return { OperatingHoursView: Stub, PaymentMethodsView: Stub, DiscountTypesView: Stub, PrintersView: Stub, CancellationReasonsView: Stub };
});
jest.mock('../../components/panels/settings/TableManagementView', () => ({ TableManagementView: () => <div>stub</div> }));
jest.mock('../../components/layout/NotificationTester', () => () => <div>stub</div>);
jest.mock('../../components/panels/settings/OrderAlertToneView', () => () => <div>stub</div>);

const err = (status, data = {}) => ({ response: { status, data } });
const managed = { profile: { pos_id: '0001', restaurant_id: '675', city: 'Goa', gstin: '29ABCDE1234F1Z5', bill_settings: { show_gstin: true } }, sync: { status: 'pending' }, pos_managed: true };
const unmanaged = { profile: { restaurant_name: 'Mantri' }, sync: { status: 'pending' }, pos_managed: false };
const pending = { draft: draft675.draft };

describe('CR-585 CrmProfileView', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  test('T11 load error (403 / 500) -> generic panel, no draft call; Retry reloads', async () => {
    svc.getCrmProfile.mockRejectedValueOnce(err(403)).mockRejectedValueOnce(err(500)).mockResolvedValueOnce(managed);
    render(<CrmProfileView />);
    expect(await screen.findByText("Couldn't load CRM Profile. Try again.")).toBeInTheDocument();
    expect(screen.queryByText(/owner/i)).toBeNull();
    expect(svc.getImportDraft).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('crm-profile-retry'));
    expect(await screen.findByText("Couldn't load CRM Profile. Try again.")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('crm-profile-retry'));
    expect(await screen.findByTestId('crm-editor')).toBeInTheDocument();
    expect(svc.getCrmProfile).toHaveBeenCalledTimes(3);
  });

  test('T12 pos_managed true -> editor, import-draft never called', async () => {
    svc.getCrmProfile.mockResolvedValue(managed);
    svc.getImportDraft.mockResolvedValue(pending);
    render(<CrmProfileView />);
    expect(await screen.findByTestId('crm-editor')).toBeInTheDocument();
    expect(svc.getImportDraft).not.toHaveBeenCalled();
    expect(screen.getByTestId('crm-separate-screens-note')).toHaveTextContent('Restaurant Info and Tax & GST screens are separate');
  });

  test('T12b StrictMode double mount still reaches editor (R-BUG-001)', async () => {
    svc.getCrmProfile.mockResolvedValue(managed);
    render(<React.StrictMode><CrmProfileView /></React.StrictMode>);
    expect(await screen.findByTestId('crm-editor')).toBeInTheDocument();
  });

  test('T14d fetch result without a pending draft reloads instead of an empty review (R-BUG-018)', async () => {
    svc.getCrmProfile.mockResolvedValue(unmanaged);
    svc.getImportDraft.mockResolvedValue(null);
    svc.fetchImportDraft.mockResolvedValue({ result: 'nothing_to_import' });
    render(<CrmProfileView />);
    expect(await screen.findByTestId('crm-idle')).toBeInTheDocument();
    expect(svc.fetchImportDraft).toHaveBeenCalledTimes(1);
  });

  test('T13 pos_managed false + pending draft -> review with 5 rows', async () => {
    svc.getCrmProfile.mockResolvedValue(unmanaged);
    svc.getImportDraft.mockResolvedValue(pending);
    render(<CrmProfileView />);
    expect(await screen.findByTestId('crm-review')).toBeInTheDocument();
    expect(screen.getAllByTestId(/^review-row-/)).toHaveLength(5);
    expect(screen.queryByTestId('review-row-phone')).toBeNull();
  });

  test('T14 404 -> fetch once -> auto_applied -> reload -> editor', async () => {
    svc.getCrmProfile.mockResolvedValueOnce(unmanaged).mockResolvedValueOnce(managed);
    svc.getImportDraft.mockResolvedValue(null);
    svc.fetchImportDraft.mockResolvedValue({ result: 'auto_applied' });
    render(<CrmProfileView />);
    expect(await screen.findByTestId('crm-editor')).toBeInTheDocument();
    expect(svc.fetchImportDraft).toHaveBeenCalledTimes(1);
    expect(svc.fetchImportDraft).toHaveBeenCalledWith(false);
  });

  test('T14b 404 -> draft_created -> review; auto_applied but still unmanaged -> idle, no loop', async () => {
    svc.getCrmProfile.mockResolvedValue(unmanaged);
    svc.getImportDraft.mockResolvedValue(null);
    svc.fetchImportDraft.mockResolvedValueOnce({ result: 'draft_created', draft: draft675.draft });
    const { unmount } = render(<CrmProfileView />);
    expect(await screen.findByTestId('crm-review')).toBeInTheDocument();
    unmount();
    svc.fetchImportDraft.mockResolvedValue({ result: 'auto_applied' });
    render(<CrmProfileView />);
    expect(await screen.findByTestId('crm-idle')).toBeInTheDocument();
    expect(svc.fetchImportDraft).toHaveBeenCalledTimes(2);
  });

  test('T14c 404 -> fetch 502 -> unavailable + Retry', async () => {
    svc.getCrmProfile.mockResolvedValue(unmanaged);
    svc.getImportDraft.mockResolvedValue(null);
    svc.fetchImportDraft.mockRejectedValueOnce(err(502)).mockResolvedValueOnce({ result: 'draft_created', draft: draft675.draft });
    render(<CrmProfileView />);
    expect(await screen.findByText('CRM is unavailable. Try again.')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('crm-profile-retry'));
    expect(await screen.findByTestId('crm-review')).toBeInTheDocument();
  });

  test('T15 defaults SQL; CRM disabled for invalid / sql_only; blanks button sets only crm_only', async () => {
    svc.getCrmProfile.mockResolvedValue(unmanaged);
    svc.getImportDraft.mockResolvedValue(pending);
    render(<CrmProfileView />);
    await screen.findByTestId('crm-review');
    ['restaurant_name', 'email', 'vat_number', 'gstin', 'bill_settings.footer_message'].forEach((k) => {
      expect(screen.getByTestId(`choice-${k}-sql`)).toBeChecked();
    });
    expect(screen.getByTestId('choice-gstin-crm')).toBeDisabled();
    expect(screen.getByTestId('choice-bill_settings.footer_message-crm')).toBeDisabled();
    expect(screen.getByTestId('choice-restaurant_name-crm')).not.toBeDisabled();
    expect(screen.getByTestId('crm-use-crm-for-blanks')).toHaveTextContent('(2)');
    fireEvent.click(screen.getByTestId('crm-use-crm-for-blanks'));
    expect(screen.getByTestId('choice-email-crm')).toBeChecked();
    expect(screen.getByTestId('choice-vat_number-crm')).toBeChecked();
    expect(screen.getByTestId('choice-restaurant_name-sql')).toBeChecked();
    fireEvent.click(screen.getByTestId('crm-review-reset'));
    expect(screen.getByTestId('choice-email-sql')).toBeChecked();
  });

  test('T16 Apply -> confirm with counts; Cancel no call; confirm sends only crm picks', async () => {
    svc.getCrmProfile.mockResolvedValue(unmanaged);
    svc.getImportDraft.mockResolvedValue(pending);
    svc.applyImportDraft.mockResolvedValue(managed);
    render(<CrmProfileView />);
    await screen.findByTestId('crm-review');
    fireEvent.click(screen.getByTestId('choice-email-crm'));
    fireEvent.click(screen.getByTestId('crm-review-apply'));
    const text = await screen.findByTestId('crm-confirm-text');
    expect(text.textContent).toMatch(/1 field\(s\) will be copied from CRM/);
    expect(text.textContent).toMatch(/1 field\(s\) where you kept the POS value will overwrite/);
    fireEvent.click(screen.getByTestId('crm-confirm-cancel'));
    await waitFor(() => expect(screen.queryByTestId('crm-confirm-text')).toBeNull());
    expect(svc.applyImportDraft).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('crm-review-apply'));
    fireEvent.click(await screen.findByTestId('crm-apply-confirm'));
    await waitFor(() => expect(svc.applyImportDraft).toHaveBeenCalledWith({ email: 'crm' }));
  });

  test('T17 apply success -> editor; 422 phone shown; 409 -> reload', async () => {
    svc.getCrmProfile.mockResolvedValue(unmanaged);
    svc.getImportDraft.mockResolvedValue(pending);
    svc.applyImportDraft.mockRejectedValueOnce(err(422, { message: 'x', errors: { phone: ['taken'] } }))
      .mockRejectedValueOnce(err(409))
      .mockResolvedValueOnce(managed);
    render(<CrmProfileView />);
    await screen.findByTestId('crm-review');
    const apply = async () => {
      fireEvent.click(screen.getByTestId('crm-review-apply'));
      fireEvent.click(await screen.findByTestId('crm-apply-confirm'));
    };
    await apply();
    expect(await screen.findByTestId('crm-review-apply-error')).toHaveTextContent('This phone number is already used by another restaurant.');
    await apply();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('This import was already applied'));
    await waitFor(() => expect(svc.getCrmProfile).toHaveBeenCalledTimes(2));
    await screen.findByTestId('crm-review');
    await apply();
    expect(await screen.findByTestId('crm-editor')).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith('Profile imported. SQL is now the master.');
  });

  test('T18 discard -> idle with Fetch from CRM (no auto fetch); fetch -> review', async () => {
    svc.getCrmProfile.mockResolvedValue(unmanaged);
    svc.getImportDraft.mockResolvedValue(pending);
    svc.discardImportDraft.mockResolvedValue({});
    svc.fetchImportDraft.mockResolvedValue({ result: 'draft_refreshed', draft: draft675.draft });
    render(<CrmProfileView />);
    await screen.findByTestId('crm-review');
    fireEvent.click(screen.getByTestId('crm-review-discard'));
    fireEvent.click(await screen.findByTestId('crm-discard-confirm'));
    expect(await screen.findByTestId('crm-idle')).toBeInTheDocument();
    expect(svc.fetchImportDraft).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('crm-fetch-from-crm'));
    expect(await screen.findByTestId('crm-review')).toBeInTheDocument();
    expect(svc.fetchImportDraft).toHaveBeenCalledWith(false);
  });

  test('T18b non-pending draft status -> idle', async () => {
    svc.getCrmProfile.mockResolvedValue(unmanaged);
    svc.getImportDraft.mockResolvedValue({ draft: { ...draft675.draft, status: 'discarded' } });
    render(<CrmProfileView />);
    expect(await screen.findByTestId('crm-idle')).toBeInTheDocument();
    expect(svc.fetchImportDraft).not.toHaveBeenCalled();
  });

  test('T19 editor: only changed key sent, blank not sent, client + server 422, sync retry', async () => {
    svc.getCrmProfile.mockResolvedValue(managed);
    svc.putCrmProfile.mockRejectedValueOnce(err(422, { errors: { city: ['City too short'] } }))
      .mockResolvedValueOnce({ ...managed, profile: { ...managed.profile, city: 'Pune' } });
    svc.syncCrmProfile.mockResolvedValue({ sync: { status: 'synced' } });
    render(<CrmProfileView />);
    await screen.findByTestId('crm-editor');
    fireEvent.click(screen.getByTestId('crm-editor-save'));
    expect(toast.info).toHaveBeenCalledWith('No changes');
    fireEvent.change(screen.getByTestId('crm-field-gstin'), { target: { value: 'abdc' } });
    fireEvent.click(screen.getByTestId('crm-editor-save'));
    expect(screen.getByTestId('crm-field-error-gstin')).toBeInTheDocument();
    expect(svc.putCrmProfile).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId('crm-field-gstin'), { target: { value: '' } });
    fireEvent.change(screen.getByTestId('crm-field-city'), { target: { value: 'Pune' } });
    fireEvent.click(screen.getByTestId('crm-editor-save'));
    await waitFor(() => expect(svc.putCrmProfile).toHaveBeenCalledWith({ city: 'Pune' }));
    expect(await screen.findByTestId('crm-field-error-city')).toHaveTextContent('City too short');
    fireEvent.click(screen.getByTestId('crm-field-bill_settings.show_gstin'));
    fireEvent.click(screen.getByTestId('crm-editor-save'));
    await waitFor(() => expect(svc.putCrmProfile).toHaveBeenLastCalledWith({ city: 'Pune', bill_settings: { show_gstin: false } }));
    expect(screen.getByTestId('crm-sync-badge')).toHaveTextContent('Sync pending');
    fireEvent.click(screen.getByTestId('crm-sync-retry'));
    await waitFor(() => expect(screen.getByTestId('crm-sync-badge')).toHaveTextContent('Synced'));
    expect(screen.queryByTestId('crm-sync-retry')).toBeNull();
  });

  test('T20 Settings grid shows 14 tiles incl. CRM Profile; opening it renders the view', async () => {
    svc.getCrmProfile.mockResolvedValue(managed);
    render(<SettingsPanel isOpen onClose={() => {}} />);
    const tiles = within(screen.getByTestId('settings-tiles')).getAllByRole('button');
    expect(tiles).toHaveLength(14);
    fireEvent.click(screen.getByTestId('settings-tile-crm-profile'));
    expect(await screen.findByTestId('crm-profile-view')).toBeInTheDocument();
  });
});
