// CR-586 — server-saved toggles shown inside General Settings, with their own Save
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { COLORS } from "../../../constants";
import { getGeneralApiToggles, updateGeneralApiToggles } from "../../../api/services/restaurantSettingsService";
import { SectionTitle, ToggleSwitch } from "./shared";

const ROWS = [
  ["editOrderConfirmWeb", "Confirm before saving an order edit (web)", "toggle-edit-order-confirm-web"],
  ["showOutOfStockItems", "Show out-of-stock items (web)", "toggle-show-out-of-stock-items"],
  ["autoHkOnRmCheckout", "Auto housekeeping on room checkout", "toggle-auto-hk-on-rm-checkout"],
  ["eInvoice", "E invoice", "toggle-e-invoice"],
];

export default function GeneralApiToggles() {
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const values = await getGeneralApiToggles();
      setSaved(values);
      setForm(values);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const changed = Object.fromEntries(
    ROWS.filter(([k]) => form && form[k] !== saved[k]).map(([k]) => [k, form[k]])
  );
  const dirty = Object.keys(changed).length > 0;

  const save = async () => {
    setSaving(true);
    try {
      await updateGeneralApiToggles(changed);
      setSaved(form);
      toast.success("Settings saved");
      if ("eInvoice" in changed) toast.info("E invoice applies after your next login");
      await load();
    } catch (e) {
      toast.error(e?.response?.data?.message ?? "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  const renderBody = () => {
    if (error) {
      return (
        <div className="text-sm" style={{ color: COLORS.grayText }} data-testid="general-api-toggles-error">
          Couldn't load these settings.{" "}
          <button className="underline" onClick={load} data-testid="general-api-toggles-retry">Retry</button>
        </div>
      );
    }
    if (!form) return <Loader2 className="w-5 h-5 animate-spin" data-testid="general-api-toggles-loading" />;
    return (
      <>
        {ROWS.map(([key, label, testId]) => (
          <div key={key}>
            <ToggleSwitch
              label={label}
              testId={testId}
              checked={Boolean(form[key])}
              disabled={saving || form[key] === null}
              onChange={(v) => setForm((p) => ({ ...p, [key]: v }))}
            />
            {form[key] === null && (
              <p className="text-xs mt-1" style={{ color: COLORS.grayText }}>Not available on this server</p>
            )}
          </div>
        ))}
        <div className="flex justify-end gap-2 pt-3">
          <button
            className="px-4 py-2 text-sm rounded-lg border disabled:opacity-50"
            style={{ borderColor: COLORS.borderGray, color: COLORS.darkText }}
            disabled={!dirty || saving}
            onClick={() => setForm(saved)}
            data-testid="general-api-toggles-reset"
          >
            Reset
          </button>
          <button
            className="px-4 py-2 text-sm rounded-lg text-white disabled:opacity-50"
            style={{ backgroundColor: COLORS.primaryGreen }}
            disabled={!dirty || saving}
            onClick={save}
            data-testid="general-api-toggles-save"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </>
    );
  };

  return (
    <div data-testid="general-api-toggles">
      <SectionTitle title="Order, Room & Invoice Settings" />
      <p className="text-xs mb-2" style={{ color: COLORS.grayText }}>
        These settings are saved to the server when you press Save.
      </p>
      {renderBody()}
    </div>
  );
}
