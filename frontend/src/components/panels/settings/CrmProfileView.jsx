// CR-585 — CRM Profile tile: decides editor vs import review from pos_managed
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { COLORS } from "../../../constants";
import {
  applyImportDraft, discardImportDraft, fetchImportDraft, getCrmProfile, getImportDraft, syncCrmProfile,
} from "../../../api/services/crmProfileService";
import { buildDecisions, classifyError } from "../../../api/transforms/crmProfileTransform";
import CrmImportReview from "./CrmImportReview";
import CrmProfileEditor from "./CrmProfileEditor";

const LOAD_ERROR = "Couldn't load CRM Profile. Try again.";
const UNAVAILABLE = "CRM is unavailable. Try again.";

const ErrorPanel = ({ message, onRetry }) => (
  <div className="py-8 text-center" data-testid="crm-profile-error">
    <p className="text-sm mb-3" style={{ color: COLORS.darkText }}>{message}</p>
    <button className="px-4 py-2 text-sm rounded-lg text-white" style={{ backgroundColor: COLORS.primaryOrange }} onClick={onRetry} data-testid="crm-profile-retry">
      Retry
    </button>
  </div>
);

const IdlePanel = ({ onFetch, busy }) => (
  <div className="py-8 text-center" data-testid="crm-idle">
    <p className="text-sm mb-3" style={{ color: COLORS.darkText }}>No import waiting for review.</p>
    <button className="px-4 py-2 text-sm rounded-lg text-white disabled:opacity-50" style={{ backgroundColor: COLORS.primaryGreen }} disabled={busy} onClick={onFetch} data-testid="crm-fetch-from-crm">
      Fetch from CRM
    </button>
  </div>
);

const editorState = (res) => ({ phase: "editor", profile: res?.profile || {}, sync: res?.sync, posManaged: true });

export default function CrmProfileView() {
  const [view, setView] = useState({ phase: "loading" });
  const [busy, setBusy] = useState(false);
  const fetchedOnce = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const set = (v) => alive.current && setView(v);

  const load = useCallback(async () => {
    set({ phase: "loading" });
    let res;
    try {
      res = await getCrmProfile();
    } catch {
      set({ phase: "error", message: LOAD_ERROR });
      return;
    }
    if (res?.pos_managed === true) { set(editorState(res)); return; }
    try {
      const draftRes = await getImportDraft();
      if (draftRes === null) {
        if (fetchedOnce.current || !alive.current) { set({ phase: "idle" }); return; }
        fetchedOnce.current = true;
        await handleFetchResult(await fetchImportDraft(false));
        return;
      }
      set(draftRes?.draft?.status === "pending_review" ? { phase: "review", draft: draftRes.draft } : { phase: "idle" });
    } catch (err) {
      set({ phase: "error", message: classifyError(err).kind === "unavailable" ? UNAVAILABLE : LOAD_ERROR });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFetchResult = async (fr) => {
    if (fr?.draft?.status === "pending_review") { set({ phase: "review", draft: fr.draft }); return; }
    await load();
  };

  useEffect(() => { load(); }, [load]);

  const run = async (fn, onError) => {
    setBusy(true);
    try { await fn(); } catch (err) { onError(classifyError(err)); } finally { if (alive.current) setBusy(false); }
  };

  const onApply = (choices) => run(async () => {
    const res = await applyImportDraft(buildDecisions(choices));
    toast.success("Profile imported. SQL is now the master.");
    set(editorState(res));
  }, (e) => {
    if (e.kind === "validation") { set({ ...view, applyError: e }); return; }
    toast.error(e.kind === "conflict" ? "This import was already applied" : e.message);
    if (e.kind === "conflict") load();
  });

  const onDiscard = () => run(async () => {
    await discardImportDraft();
    toast.success("Import discarded");
    set({ phase: "idle" });
  }, (e) => { toast.error(e.message); if (e.kind === "conflict") load(); });

  const onFetch = (refresh) => run(async () => {
    await handleFetchResult(await fetchImportDraft(refresh));
  }, (e) => toast.error(e.kind === "unavailable" ? UNAVAILABLE : e.message));

  const onRetrySync = () => run(async () => {
    const res = await syncCrmProfile();
    set({ ...view, sync: res?.sync ?? res });
  }, (e) => toast.error(e.status === 503 ? "Sync not ready" : e.message));

  const onSaved = (res) => set({ ...view, profile: res?.profile ?? view.profile, sync: res?.sync ?? view.sync });

  const retry = () => { fetchedOnce.current = false; load(); };

  const body = () => {
    switch (view.phase) {
      case "error": return <ErrorPanel message={view.message} onRetry={retry} />;
      case "idle": return <IdlePanel onFetch={() => onFetch(false)} busy={busy} />;
      case "review":
        return <CrmImportReview draft={view.draft} busy={busy} applyError={view.applyError} onApply={onApply} onDiscard={onDiscard} onRefresh={() => onFetch(true)} />;
      case "editor":
        return <CrmProfileEditor profile={view.profile} sync={view.sync} posManaged={view.posManaged} onSaved={onSaved} onRetrySync={onRetrySync} syncBusy={busy} />;
      default: return <Loader2 className="w-5 h-5 animate-spin" data-testid="crm-profile-loading" />;
    }
  };

  return (
    <div data-testid="crm-profile-view">
      <p className="text-xs mb-4 px-3 py-2 rounded-lg" style={{ backgroundColor: "rgba(242,107,51,0.06)", color: COLORS.grayText }} data-testid="crm-separate-screens-note">
        Restaurant Info and Tax & GST screens are separate. Changes here do not change them.
      </p>
      {body()}
    </div>
  );
}
