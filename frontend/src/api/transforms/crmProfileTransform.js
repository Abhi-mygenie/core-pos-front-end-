// CR-585 — pure rules for the CRM profile page (fields, PUT body, import review, errors)

const B = 'bill_settings.';
const t = (key, label, type = 'text', validate) => ({ key, label, type, validate });

export const DATE_FORMATS = ['DD MMM YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];

export const validators = {
  gstin: (v) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v),
  pan: (v) => /^[A-Z]{5}\d{4}[A-Z]$/.test(v),
  fssai: (v) => /^\d{14}$/.test(v),
  pincode: (v) => /^[1-9]\d{5}$/.test(v),
  color: (v) => /^#[0-9A-Fa-f]{6}$/.test(v),
};

export const VALIDATION_MESSAGES = {
  gstin: 'Enter a valid 15-character GSTIN (capital letters).',
  pan: 'Enter a valid PAN (e.g. ABCDE1234F).',
  fssai: 'FSSAI licence must be 14 digits.',
  pincode: 'Enter a valid 6-digit pincode.',
  color: 'Use a colour like #F26B33.',
};

export const FIELD_DEFS = [
  { section: 'Identity', fields: [
    t('restaurant_name', 'Restaurant name'), t('email', 'Email', 'email'),
    t('phone', 'Phone', 'tel'), t('pos_name', 'POS name'),
  ] },
  { section: 'Legal & tax', fields: [
    t('legal_name', 'Legal name'), t('gstin', 'GSTIN', 'text', 'gstin'), t('pan', 'PAN', 'text', 'pan'),
    t('vat_number', 'VAT number'), t('fssai_license', 'FSSAI licence', 'text', 'fssai'),
  ] },
  { section: 'Address', fields: [
    t('address_line1', 'Address line 1'), t('address_line2', 'Address line 2'), t('city', 'City'),
    t('state', 'State'), t('pincode', 'Pincode', 'text', 'pincode'),
  ] },
  { section: 'Links', fields: [
    t('einvoice_link', 'E-invoice link', 'url'), t('instagram_link', 'Instagram link', 'url'),
    t('google_review_link', 'Google review link', 'url'), t('feedback_link', 'Feedback link', 'url'),
  ] },
  { section: 'Bill text', fields: [
    t(`${B}invoice_prefix`, 'Invoice prefix'), t(`${B}currency_symbol`, 'Currency symbol'),
    t(`${B}date_format`, 'Date format', 'select'), t(`${B}tagline`, 'Tagline'),
    t(`${B}footer_message`, 'Footer message'), t(`${B}footer_contact`, 'Footer contact'),
    t(`${B}terms_and_conditions`, 'Terms and conditions', 'textarea'), t(`${B}sac_code`, 'SAC code'),
    t(`${B}social_instagram`, 'Bill Instagram handle'), t(`${B}social_google_review`, 'Bill Google review'),
  ] },
  { section: 'Bill colours', fields: [
    t(`${B}header_color`, 'Header colour', 'color', 'color'), t(`${B}accent_color`, 'Accent colour', 'color', 'color'),
  ] },
  { section: 'Bill switches', fields: [
    t(`${B}show_gstin`, 'Show GSTIN', 'bool'), t(`${B}show_fssai`, 'Show FSSAI', 'bool'),
    t(`${B}show_sac_code`, 'Show SAC code', 'bool'), t(`${B}show_loyalty_section`, 'Show loyalty section', 'bool'),
    t(`${B}show_veg_dots`, 'Show veg dots', 'bool'), t(`${B}show_amount_in_words`, 'Show amount in words', 'bool'),
    t(`${B}show_customer_gstin`, 'Show customer GSTIN', 'bool'),
  ] },
];

export const ALL_FIELDS = FIELD_DEFS.flatMap((s) => s.fields);
const FIELD_BY_KEY = Object.fromEntries(ALL_FIELDS.map((f) => [f.key, f]));
export const labelFor = (key) => FIELD_BY_KEY[key]?.label ?? key;

export const flattenProfile = (profile = {}) => {
  const { bill_settings: bill, ...rest } = profile || {};
  const flat = { ...rest };
  Object.entries(bill || {}).forEach(([k, v]) => { flat[`${B}${k}`] = v; });
  return flat;
};

export const nestBody = (flat) => {
  const body = {};
  Object.entries(flat).forEach(([k, v]) => {
    if (k.startsWith(B)) {
      body.bill_settings = { ...body.bill_settings, [k.slice(B.length)]: v };
    } else {
      body[k] = v;
    }
  });
  return body;
};

const isBlank = (v) => v == null || String(v).trim() === '';

export const buildPutBody = (saved, form) => {
  const changed = {};
  ALL_FIELDS.forEach(({ key, type }) => {
    const before = saved?.[key];
    const after = form?.[key];
    if (type === 'bool') {
      if (after != null && Boolean(after) !== Boolean(before)) changed[key] = Boolean(after);
      return;
    }
    if (isBlank(after)) return;
    const next = String(after).trim();
    if (next !== String(before ?? '').trim()) changed[key] = next;
  });
  return nestBody(changed);
};

export const validateForm = (body) => {
  const flat = flattenProfile(body);
  const errors = {};
  Object.entries(flat).forEach(([key, value]) => {
    const rule = FIELD_BY_KEY[key]?.validate;
    if (rule && !validators[rule](String(value))) errors[key] = VALIDATION_MESSAGES[rule];
  });
  return errors;
};

const STATE_ORDER = ['conflict', 'crm_only', 'invalid', 'sql_only'];

export const buildReviewRows = (fields = {}) =>
  Object.entries(fields || {})
    .filter(([, f]) => STATE_ORDER.includes(f?.state))
    .map(([key, f]) => ({ key, label: labelFor(key), sql: f.sql, crm: f.crm, state: f.state, reason: f.reason }))
    .sort((a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state));

export const canChooseCrm = (row) =>
  (row.state === 'crm_only' || row.state === 'conflict') && row.crm != null && String(row.crm).trim() !== '';

export const defaultChoices = (rows) => Object.fromEntries(rows.map((r) => [r.key, 'sql']));

export const pickCrmForBlanks = (choices, rows) => {
  const next = { ...choices };
  rows.forEach((r) => { if (r.state === 'crm_only' && canChooseCrm(r)) next[r.key] = 'crm'; });
  return next;
};

export const buildDecisions = (choices) =>
  Object.fromEntries(Object.entries(choices || {}).filter(([, c]) => c === 'crm').map(([k]) => [k, 'crm']));

export const summarizeApply = (rows, choices) => ({
  crmCount: rows.filter((r) => choices[r.key] === 'crm').length,
  overwriteCount: rows.filter((r) => r.state === 'conflict' && choices[r.key] !== 'crm').length,
});

export const countByState = (rows) =>
  STATE_ORDER.reduce((acc, s) => ({ ...acc, [s]: rows.filter((r) => r.state === s).length }), {});

const firstMessage = (v) => (Array.isArray(v) ? v[0] : typeof v === 'string' ? v : null);

const normalizeFieldErrors = (errors, prefix = '') => {
  const out = {};
  Object.entries(errors || {}).forEach(([k, v]) => {
    const key = `${prefix}${k}`;
    const msg = firstMessage(v);
    if (msg) out[key] = msg;
    else if (v && typeof v === 'object') Object.assign(out, normalizeFieldErrors(v, `${key}.`));
  });
  return out;
};

const KIND_BY_STATUS = { 401: 'unauthorized', 409: 'conflict', 415: 'unsupported', 422: 'validation', 502: 'unavailable', 503: 'unavailable' };
const DEFAULT_MESSAGES = {
  validation: 'Some values are not valid.',
  conflict: 'This import was already applied.',
  unsupported: 'This request is not supported.',
  unavailable: 'CRM is unavailable. Try again.',
  unauthorized: 'Your session has expired. Please log in again.',
  unknown: 'Something went wrong. Try again.',
};

export const classifyError = (err) => {
  const status = err?.response?.status;
  const data = err?.response?.data || {};
  const kind = KIND_BY_STATUS[status] || 'unknown';
  const fieldErrors = kind === 'validation' ? normalizeFieldErrors(data.errors) : {};
  return { kind, status, message: data.message || DEFAULT_MESSAGES[kind], fieldErrors };
};
