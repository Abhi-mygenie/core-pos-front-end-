// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// Order Alerts — shared custom ringtone + ring-until-accepted (Settings tile)
import { useCallback, useEffect, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { COLORS } from "../../../constants";
import { useToast } from "../../../hooks/use-toast";
import {
  getSettings,
  updateSettings,
  uploadOrderAlertTone,
  clearOrderAlertTone,
} from "../../../api/services/restaurantSettingsService";
import {
  Field, BoolBadge, SectionTitle, EditBar, NumberInput, ToggleSwitch,
} from "./shared";
import {
  isKeepScreenAwakeEnabled,
  setKeepScreenAwakeEnabled,
  isWakeLockSupported,
} from "../../../utils/screenWakeLock";

const OrderAlertToneView = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toneBusy, setToneBusy] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formState, setFormState] = useState(null);
  const [keepScreenAwake, setKeepScreenAwake] = useState(() => isKeepScreenAwakeEnabled());
  const [draft, setDraft] = useState({
    orderAlertCustomUrl: null,
    orderAlertRingUntilAccept: false,
    orderAlertRingMaxSeconds: 300,
  });

  const handleKeepScreenAwake = async (enabled) => {
    setKeepScreenAwake(enabled);
    await setKeepScreenAwakeEnabled(enabled);
    toast({
      title: enabled ? "Screen stays on for order alerts" : "Keep screen on disabled",
      description: enabled
        ? "Android will not turn the screen off while this POS tab is open."
        : "If the screen turns off, order sound may stop until you open the app again.",
    });
  };

  const applyStep5 = useCallback((data) => {
    const s5 = data?.step5 || {};
    setFormState(data);
    setDraft({
      orderAlertCustomUrl: s5.orderAlertCustomUrl || null,
      orderAlertRingUntilAccept: !!s5.orderAlertRingUntilAccept,
      orderAlertRingMaxSeconds: parseInt(s5.orderAlertRingMaxSeconds, 10) || 300,
    });
  }, []);

  const reload = useCallback(() => {
    setLoading(true);
    getSettings()
      .then(applyStep5)
      .catch((err) => {
        toast({
          title: "Failed to load order alert settings",
          description: err?.message || "Try again",
          variant: "destructive",
        });
      })
      .finally(() => setLoading(false));
  }, [applyStep5, toast]);

  useEffect(() => { reload(); }, [reload]);

  const handleUpload = async (file) => {
    if (!file) return;
    setToneBusy(true);
    try {
      const res = await uploadOrderAlertTone(file);
      const url = res?.data?.order_alert_custom_url || res?.data?.orderAlertCustomUrl || null;
      setDraft((p) => ({ ...p, orderAlertCustomUrl: url }));
      setFormState((prev) => prev ? {
        ...prev,
        step5: { ...prev.step5, orderAlertCustomUrl: url },
      } : prev);
      toast({ title: "Custom ringtone uploaded" });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err?.message || "Could not upload tone",
        variant: "destructive",
      });
    } finally {
      setToneBusy(false);
    }
  };

  const handleClear = async () => {
    setToneBusy(true);
    try {
      await clearOrderAlertTone();
      setDraft((p) => ({ ...p, orderAlertCustomUrl: null }));
      setFormState((prev) => prev ? {
        ...prev,
        step5: { ...prev.step5, orderAlertCustomUrl: null },
      } : prev);
      toast({ title: "Custom ringtone cleared" });
    } catch (err) {
      toast({
        title: "Clear failed",
        description: err?.message || "Could not clear tone",
        variant: "destructive",
      });
    } finally {
      setToneBusy(false);
    }
  };

  const handleSave = async () => {
    if (!formState) return;
    setSaving(true);
    try {
      const maxSec = Math.min(1800, Math.max(30, parseInt(draft.orderAlertRingMaxSeconds, 10) || 300));
      const next = {
        ...formState,
        step5: {
          ...formState.step5,
          orderAlertRingUntilAccept: !!draft.orderAlertRingUntilAccept,
          orderAlertRingMaxSeconds: maxSec,
          orderAlertCustomUrl: draft.orderAlertCustomUrl,
        },
      };
      await updateSettings(next);
      setFormState(next);
      setDraft((p) => ({ ...p, orderAlertRingMaxSeconds: maxSec }));
      setIsEditing(false);
    } catch (err) {
      toast({
        title: "Save failed",
        description: err?.message || "Could not save settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    const s5 = formState?.step5 || {};
    setDraft({
      orderAlertCustomUrl: s5.orderAlertCustomUrl || null,
      orderAlertRingUntilAccept: !!s5.orderAlertRingUntilAccept,
      orderAlertRingMaxSeconds: parseInt(s5.orderAlertRingMaxSeconds, 10) || 300,
    });
    setIsEditing(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16" data-testid="order-alert-loading">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: COLORS.primaryOrange }} />
      </div>
    );
  }

  return (
    <div data-testid="order-alert-tone-view">
      <EditBar
        isEditing={isEditing}
        onEdit={() => setIsEditing(true)}
        onSave={saving ? undefined : handleSave}
        onCancel={handleCancel}
      />
      {saving && (
        <p className="text-xs mb-2" style={{ color: COLORS.grayText }}>Saving…</p>
      )}

      <SectionTitle title="Device screen" />
      <ToggleSwitch
        label="Keep screen on for order alerts"
        checked={keepScreenAwake}
        onChange={handleKeepScreenAwake}
        testId="toggle-keep-screen-on-order-alerts"
      />
      <p className="text-xs mb-4 -mt-1" style={{ color: COLORS.grayText }}>
        {isWakeLockSupported()
          ? "Android turns off the screen → order sound stops unless this stays on. Device-local setting (default on)."
          : "This browser does not support Screen Wake Lock. Keep the POS tab open and screen on so orders keep ringing."}
      </p>

      <SectionTitle title="Custom ringtone" />
      <p className="text-xs mb-3" style={{ color: COLORS.grayText }}>
        Shared for all order alerts (YTC + aggregator). Existing tone presets stay as fallback when no custom file is set.
      </p>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <label
          className="inline-flex items-center gap-2 px-3.5 py-2 border rounded-lg text-sm font-medium cursor-pointer"
          style={{ borderColor: COLORS.borderGray, color: COLORS.darkText, opacity: toneBusy ? 0.6 : 1 }}
        >
          <Upload size={14} />
          {toneBusy ? "Working…" : "Upload ringtone"}
          <input
            type="file"
            accept="audio/mpeg,audio/wav,audio/ogg,.mp3,.wav,.ogg"
            className="hidden"
            disabled={toneBusy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              handleUpload(f);
            }}
            data-testid="settings-input-order-alert-tone"
          />
        </label>
        {draft.orderAlertCustomUrl ? (
          <>
            <a
              href={draft.orderAlertCustomUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm underline"
              style={{ color: COLORS.primaryGreen || "#329937" }}
              data-testid="settings-link-order-alert-tone"
            >
              Preview current
            </a>
            <button
              type="button"
              disabled={toneBusy}
              onClick={handleClear}
              className="text-sm font-medium px-3 py-2 border rounded-lg"
              style={{ borderColor: COLORS.borderGray, color: "#b91c1c" }}
              data-testid="settings-btn-clear-order-alert-tone"
            >
              Clear custom
            </button>
          </>
        ) : (
          <Field label="Custom file"><span className="text-sm" style={{ color: COLORS.grayText }}>None — using preset tones</span></Field>
        )}
      </div>

      <SectionTitle title="Ring until accepted" />
      {isEditing ? (
        <>
          <ToggleSwitch
            label="Ring until accepted"
            checked={!!draft.orderAlertRingUntilAccept}
            onChange={(v) => setDraft((p) => ({ ...p, orderAlertRingUntilAccept: v }))}
          />
          <p className="text-xs mb-2 -mt-1" style={{ color: COLORS.grayText }}>
            Loop the alert until accept/silent. Off = one-shot like today.
          </p>
          {draft.orderAlertRingUntilAccept && (
            <NumberInput
              label="Max ring seconds (safety stop)"
              value={draft.orderAlertRingMaxSeconds}
              onChange={(v) => setDraft((p) => ({ ...p, orderAlertRingMaxSeconds: v }))}
              min={30}
              max={1800}
              suffix="sec"
            />
          )}
        </>
      ) : (
        <>
          <Field label="Ring until accepted"><BoolBadge value={!!draft.orderAlertRingUntilAccept} /></Field>
          {draft.orderAlertRingUntilAccept && (
            <Field label="Max ring seconds" value={`${draft.orderAlertRingMaxSeconds} sec`} />
          )}
        </>
      )}
    </div>
  );
};

export default OrderAlertToneView;
