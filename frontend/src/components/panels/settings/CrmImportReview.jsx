// CR-585 — import review: choose SQL or CRM per differing field, then Apply
import { useEffect, useMemo, useState } from "react";
import { COLORS } from "../../../constants";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "../../ui/alert-dialog";
import {
  buildReviewRows, canChooseCrm, countByState, defaultChoices, pickCrmForBlanks, summarizeApply,
} from "../../../api/transforms/crmProfileTransform";

const PHONE_TAKEN = "This phone number is already used by another restaurant.";
const show = (v) => (v == null || String(v).trim() === "" ? "—" : String(v));

const ChoiceCell = ({ row, choice, onPick, busy }) => {
  const crmAllowed = canChooseCrm(row);
  return (
    <div className="flex gap-3 text-sm">
      {["sql", "crm"].map((c) => (
        <label key={c} className="flex items-center gap-1" style={{ opacity: c === "crm" && !crmAllowed ? 0.4 : 1 }}>
          <input
            type="radio"
            name={`choice-${row.key}`}
            checked={choice === c}
            disabled={busy || (c === "crm" && !crmAllowed)}
            onChange={() => onPick(row.key, c)}
            data-testid={`choice-${row.key}-${c}`}
          />
          {c === "sql" ? "POS" : "CRM"}
        </label>
      ))}
    </div>
  );
};

const ReviewRow = ({ row, choice, onPick, busy, fieldError }) => (
  <tr className="border-b align-top" style={{ borderColor: COLORS.borderGray }} data-testid={`review-row-${row.key}`}>
    <td className="py-2 pr-3 text-sm font-medium" style={{ color: COLORS.darkText }}>
      {row.label}
      {row.state === "invalid" && <p className="text-xs text-red-600">{row.reason || "CRM value is not valid."}</p>}
      {row.state === "sql_only" && <p className="text-xs" style={{ color: COLORS.grayText }}>CRM is empty. POS value stays.</p>}
      {fieldError && <p className="text-xs text-red-600" data-testid={`review-error-${row.key}`}>{fieldError}</p>}
    </td>
    <td className="py-2 pr-3 text-sm break-all" style={{ color: COLORS.darkText }}>{show(row.sql)}</td>
    <td className="py-2 pr-3 text-sm break-all" style={{ color: COLORS.darkText }}>{show(row.crm)}</td>
    <td className="py-2"><ChoiceCell row={row} choice={choice} onPick={onPick} busy={busy} /></td>
  </tr>
);

const Btn = ({ children, primary, ...props }) => (
  <button
    className="px-4 py-2 text-sm rounded-lg border disabled:opacity-50"
    style={primary
      ? { backgroundColor: COLORS.primaryGreen, color: "#fff", borderColor: COLORS.primaryGreen }
      : { borderColor: COLORS.borderGray, color: COLORS.darkText }}
    {...props}
  >
    {children}
  </button>
);

const ConfirmDialog = ({ confirm, summary, onCancel, onConfirm }) => (
  <AlertDialog open={Boolean(confirm)} onOpenChange={(o) => !o && onCancel()}>
    <AlertDialogContent data-testid="crm-confirm-dialog">
      <AlertDialogHeader>
        <AlertDialogTitle>{confirm === "discard" ? "Discard this import?" : "Apply your choices?"}</AlertDialogTitle>
        <AlertDialogDescription data-testid="crm-confirm-text">
          {confirm === "discard"
            ? "The CRM values in this review will be thrown away. Nothing in this restaurant's profile changes."
            : <>
                <b>{summary.crmCount}</b> field(s) will be copied from CRM into this restaurant&apos;s profile.{" "}
                <b>{summary.overwriteCount}</b> field(s) where you kept the POS value will <b>overwrite</b> the
                different value in CRM. Fields empty here stay empty, and CRM is never cleared. After this, the POS
                is the master and this review can&apos;t be reopened from here.
              </>}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel data-testid="crm-confirm-cancel">Cancel</AlertDialogCancel>
        <AlertDialogAction onClick={onConfirm} data-testid={confirm === "discard" ? "crm-discard-confirm" : "crm-apply-confirm"}>
          {confirm === "discard" ? "Discard" : "Apply"}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export default function CrmImportReview({ draft, onApply, onDiscard, onRefresh, busy, applyError }) {
  const rows = useMemo(() => buildReviewRows(draft?.fields), [draft]);
  const [choices, setChoices] = useState(() => defaultChoices(rows));
  const [confirm, setConfirm] = useState(null);
  useEffect(() => { setChoices(defaultChoices(rows)); }, [rows]);

  const counts = countByState(rows);
  const blanks = rows.filter((r) => r.state === "crm_only" && canChooseCrm(r)).length;
  const summary = summarizeApply(rows, choices);
  const fieldErrors = applyError?.fieldErrors || {};
  const pick = (key, c) => setChoices((p) => ({ ...p, [key]: c }));

  const runConfirm = () => {
    const kind = confirm;
    setConfirm(null);
    if (kind === "discard") onDiscard();
    else onApply(choices);
  };

  return (
    <div data-testid="crm-review">
      <h3 className="text-sm font-semibold mb-1" style={{ color: COLORS.darkText }}>Review import from CRM</h3>
      <p className="text-xs mb-3" style={{ color: COLORS.grayText }} data-testid="crm-review-summary">
        {rows.length} differences: {counts.crm_only} only in CRM, {counts.conflict} conflicts, {counts.invalid} invalid,{" "}
        {counts.sql_only} only in POS. Every field keeps the POS value unless you pick CRM.
      </p>
      {applyError && (
        <p className="text-sm text-red-600 mb-3" data-testid="crm-review-apply-error">
          {fieldErrors.phone ? PHONE_TAKEN : applyError.message}
        </p>
      )}
      {rows.length === 0 ? (
        <p className="text-sm py-4" style={{ color: COLORS.grayText }} data-testid="crm-review-empty">Nothing to choose. Apply keeps the POS values.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left" data-testid="crm-review-table">
            <thead>
              <tr className="text-xs" style={{ color: COLORS.grayText }}>
                <th className="py-2 pr-3">Field</th><th className="py-2 pr-3">POS (SQL)</th><th className="py-2 pr-3">CRM</th><th className="py-2">Use</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <ReviewRow key={row.key} row={row} choice={choices[row.key]} onPick={pick} busy={busy} fieldError={fieldErrors[row.key]} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 pt-4">
        <Btn disabled={busy || blanks === 0} onClick={() => setChoices((p) => pickCrmForBlanks(p, rows))} data-testid="crm-use-crm-for-blanks">
          Use CRM for all blank fields ({blanks})
        </Btn>
        <button className="text-sm underline" style={{ color: COLORS.grayText }} disabled={busy} onClick={() => setChoices(defaultChoices(rows))} data-testid="crm-review-reset">
          Reset to SQL
        </button>
        <div className="flex-1" />
        <Btn disabled={busy} onClick={onRefresh} data-testid="crm-review-refresh">Refresh from CRM</Btn>
        <Btn disabled={busy} onClick={() => setConfirm("discard")} data-testid="crm-review-discard">Discard</Btn>
        <Btn primary disabled={busy} onClick={() => setConfirm("apply")} data-testid="crm-review-apply">Apply</Btn>
      </div>
      <ConfirmDialog confirm={confirm} summary={summary} onCancel={() => setConfirm(null)} onConfirm={runConfirm} />
    </div>
  );
}
