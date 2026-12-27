// CR-585 — CRM profile editor (POS is master): partial save, per-field errors, sync badge
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { COLORS } from "../../../constants";
import { Textarea } from "../../ui/textarea";
import { SectionTitle, ToggleSwitch } from "./shared";
import { putCrmProfile } from "../../../api/services/crmProfileService";
import {
  DATE_FORMATS, FIELD_DEFS, buildPutBody, classifyError, flattenProfile, validateForm,
} from "../../../api/transforms/crmProfileTransform";

const SYNC_LABELS = {
  not_synced: "Not synced", pending: "Sync pending", sending: "Syncing", synced: "Synced", blocked: "Sync blocked", unknown: "Sync unknown",
};
const NEEDS_RETRY = ["pending", "blocked", "unknown"];
const inputCls = "w-full px-3 py-2 text-sm rounded-lg border outline-none focus:ring-2 bg-white";

export const SyncBadge = ({ sync, onRetry, busy }) => {
  const status = sync?.status || "unknown";
  const warn = NEEDS_RETRY.includes(status);
  return (
    <div className="flex items-center gap-2" data-testid="crm-sync-status">
      <span
        className="text-xs font-medium px-2 py-1 rounded-full"
        style={{ backgroundColor: warn ? "rgba(245,158,11,0.12)" : "rgba(50,153,55,0.1)", color: warn ? "#B45309" : COLORS.primaryGreen }}
        data-testid="crm-sync-badge"
      >
        {SYNC_LABELS[status] || status}
      </span>
      {warn && (
        <button className="text-xs flex items-center gap-1 underline" style={{ color: COLORS.primaryOrange }} disabled={busy} onClick={onRetry} data-testid="crm-sync-retry">
          <RefreshCw className="w-3 h-3" /> Retry sync
        </button>
      )}
      {sync?.last_error && <span className="text-xs text-red-600" data-testid="crm-sync-error">{sync.last_error}</span>}
    </div>
  );
};

const FieldInput = ({ def, value, onChange, error, disabled }) => {
  const id = `crm-field-${def.key}`;
  if (def.type === "bool") {
    return <ToggleSwitch label={def.label} checked={Boolean(value)} onChange={onChange} disabled={disabled} testId={id} />;
  }
  const common = { value: value ?? "", disabled, "data-testid": id, onChange: (e) => onChange(e.target.value) };
  let control;
  if (def.type === "select") {
    control = (
      <select className={inputCls} style={{ borderColor: COLORS.borderGray }} {...common}>
        <option value="">—</option>
        {DATE_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
      </select>
    );
  } else if (def.type === "textarea") {
    control = <Textarea rows={3} {...common} />;
  } else {
    control = <input type={def.type === "color" ? "text" : def.type} className={inputCls} style={{ borderColor: COLORS.borderGray }} placeholder={def.type === "color" ? "#RRGGBB" : ""} {...common} />;
  }
  return (
    <div className="py-2">
      <label className="block text-xs font-medium mb-1" style={{ color: COLORS.grayText }}>{def.label}</label>
      <div className="flex items-center gap-2">
        {def.type === "color" && <span className="w-6 h-6 rounded border flex-shrink-0" style={{ backgroundColor: value || "transparent", borderColor: COLORS.borderGray }} />}
        {control}
      </div>
      {error && <p className="text-xs text-red-600 mt-1" data-testid={`crm-field-error-${def.key}`}>{error}</p>}
    </div>
  );
};

export default function CrmProfileEditor({ profile, sync, posManaged, onSaved, onRetrySync, syncBusy }) {
  const [saved, setSaved] = useState(() => flattenProfile(profile));
  const [form, setForm] = useState(saved);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { const f = flattenProfile(profile); setSaved(f); setForm(f); }, [profile]);

  const save = async () => {
    const body = buildPutBody(saved, form);
    if (Object.keys(body).length === 0) { toast.info("No changes"); return; }
    const clientErrors = validateForm(body);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;
    setSaving(true);
    try {
      const res = await putCrmProfile(body);
      toast.success("Profile saved");
      onSaved?.(res);
    } catch (err) {
      const e = classifyError(err);
      if (e.kind === "validation") setErrors(e.fieldErrors);
      if (e.kind === "unauthorized") return;
      toast.error(e.status === 503 ? "CRM sync is disabled" : e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-testid="crm-editor">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs" style={{ color: COLORS.grayText }} data-testid="crm-editor-hint">
          Leave a field blank to keep the saved value. A saved value can&apos;t be cleared from here.
        </p>
        {posManaged && <SyncBadge sync={sync} onRetry={onRetrySync} busy={syncBusy} />}
      </div>
      <div className="grid grid-cols-2 gap-x-6 text-sm py-2" style={{ color: COLORS.grayText }}>
        <span data-testid="crm-readonly-pos-id">POS ID: <b style={{ color: COLORS.darkText }}>{saved.pos_id ?? "—"}</b></span>
        <span data-testid="crm-readonly-restaurant-id">Restaurant ID: <b style={{ color: COLORS.darkText }}>{saved.restaurant_id ?? "—"}</b></span>
      </div>
      {FIELD_DEFS.map(({ section, fields }) => (
        <div key={section} className="mb-2">
          <SectionTitle title={section} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6">
            {fields.map((def) => (
              <FieldInput
                key={def.key}
                def={def}
                value={form[def.key]}
                disabled={saving}
                error={errors[def.key]}
                onChange={(v) => setForm((p) => ({ ...p, [def.key]: v }))}
              />
            ))}
          </div>
        </div>
      ))}
      <div className="sticky bottom-0 flex justify-end gap-2 pt-3 pb-2" style={{ backgroundColor: COLORS.lightBg }}>
        <button className="px-4 py-2 text-sm rounded-lg border disabled:opacity-50" style={{ borderColor: COLORS.borderGray, color: COLORS.darkText }} disabled={saving} onClick={() => { setForm(saved); setErrors({}); }} data-testid="crm-editor-reset">
          Reset
        </button>
        <button className="px-4 py-2 text-sm rounded-lg text-white disabled:opacity-50" style={{ backgroundColor: COLORS.primaryGreen }} disabled={saving} onClick={save} data-testid="crm-editor-save">
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
}
