// CR-585: pure transform rules (T1-T9)
import {
  flattenProfile, nestBody, buildPutBody, buildReviewRows, canChooseCrm, defaultChoices,
  pickCrmForBlanks, buildDecisions, summarizeApply, validators, classifyError, validateForm,
} from '../../../api/transforms/crmProfileTransform';
import draft675 from '../../../../../memory/evidence/CR-585/r675_import_draft.json';
import draft69 from '../../../../../memory/evidence/CR-585/r69_import_draft.json';

const err = (status, data = {}) => ({ response: { status, data } });

describe('CR-585 crmProfileTransform', () => {
  test('T1 flatten / nest round trip incl. bill_settings', () => {
    const profile = { restaurant_name: 'Mantri', gstin: 'X', bill_settings: { footer_message: 'Hi', show_gstin: true } };
    const flat = flattenProfile(profile);
    expect(flat).toEqual({ restaurant_name: 'Mantri', gstin: 'X', 'bill_settings.footer_message': 'Hi', 'bill_settings.show_gstin': true });
    expect(nestBody(flat)).toEqual(profile);
    expect(flattenProfile(undefined)).toEqual({});
  });

  test('T2 buildPutBody: only changed non-empty, blanks skipped, booleans sent, {} when nothing', () => {
    const saved = { restaurant_name: 'A', city: 'Goa', 'bill_settings.show_gstin': true };
    expect(buildPutBody(saved, { ...saved })).toEqual({});
    expect(buildPutBody(saved, { ...saved, city: '  ' })).toEqual({});
    expect(buildPutBody(saved, { ...saved, city: ' Pune ' })).toEqual({ city: 'Pune' });
    expect(buildPutBody(saved, { ...saved, restaurant_name: 'A ' })).toEqual({});
    expect(buildPutBody(saved, { ...saved, 'bill_settings.show_gstin': false, 'bill_settings.show_fssai': true }))
      .toEqual({ bill_settings: { show_gstin: false, show_fssai: true } });
  });

  test('T3 buildReviewRows: same hidden, ordered, label fallback', () => {
    const rows = buildReviewRows(draft675.draft.fields);
    expect(rows.map((r) => [r.key, r.state])).toEqual([
      ['restaurant_name', 'conflict'], ['email', 'crm_only'], ['vat_number', 'crm_only'],
      ['gstin', 'invalid'], ['bill_settings.footer_message', 'sql_only'],
    ]);
    expect(rows[0].label).toBe('Restaurant name');
    expect(buildReviewRows(draft69.draft.fields)).toHaveLength(21); // evidence: 22 fields, 1 same
    expect(buildReviewRows({ weird_key: { sql: 1, crm: 2, state: 'conflict' } })[0].label).toBe('weird_key');
  });

  test('T4 canChooseCrm', () => {
    expect(canChooseCrm({ state: 'crm_only', crm: 'x' })).toBe(true);
    expect(canChooseCrm({ state: 'conflict', crm: 'x' })).toBe(true);
    expect(canChooseCrm({ state: 'crm_only', crm: true })).toBe(true);
    expect(canChooseCrm({ state: 'invalid', crm: 'x' })).toBe(false);
    expect(canChooseCrm({ state: 'sql_only', crm: null })).toBe(false);
    expect(canChooseCrm({ state: 'conflict', crm: '  ' })).toBe(false);
  });

  test('T5 pickCrmForBlanks sets crm only on crm_only', () => {
    const rows = buildReviewRows(draft675.draft.fields);
    const next = pickCrmForBlanks(defaultChoices(rows), rows);
    expect(next).toEqual({
      restaurant_name: 'sql', email: 'crm', vat_number: 'crm', gstin: 'sql', 'bill_settings.footer_message': 'sql',
    });
  });

  test('T6 buildDecisions only crm picks; default {}', () => {
    const rows = buildReviewRows(draft675.draft.fields);
    expect(buildDecisions(defaultChoices(rows))).toEqual({});
    expect(buildDecisions({ a: 'crm', b: 'sql' })).toEqual({ a: 'crm' });
  });

  test('T7 summarizeApply', () => {
    const rows = buildReviewRows(draft675.draft.fields);
    expect(summarizeApply(rows, defaultChoices(rows))).toEqual({ crmCount: 0, overwriteCount: 1 });
    expect(summarizeApply(rows, { email: 'crm', restaurant_name: 'crm' })).toEqual({ crmCount: 2, overwriteCount: 0 });
  });

  test('T8 validators', () => {
    expect(validators.gstin('29ABCDE1234F1Z5')).toBe(true);
    expect(validators.gstin('abdc')).toBe(false);
    expect(validators.gstin('ABDC')).toBe(false);
    expect(validators.pan('ABCDE1234F')).toBe(true);
    expect(validators.pan('ABCDE1234')).toBe(false);
    expect(validators.fssai('12345678901234')).toBe(true);
    expect(validators.fssai('1234')).toBe(false);
    expect(validators.pincode('560001')).toBe(true);
    expect(validators.pincode('060001')).toBe(false);
    expect(validators.color('#F26B33')).toBe(true);
    expect(validators.color('F26B33')).toBe(false);
    expect(validateForm({ gstin: 'abdc', city: 'x', bill_settings: { accent_color: 'red' } }))
      .toEqual({ gstin: expect.any(String), 'bill_settings.accent_color': expect.any(String) });
  });

  test('T9 classifyError', () => {
    expect(classifyError(err(401)).kind).toBe('unauthorized');
    expect(classifyError(err(409)).kind).toBe('conflict');
    expect(classifyError(err(415)).kind).toBe('unsupported');
    expect(classifyError(err(502)).kind).toBe('unavailable');
    expect(classifyError(err(503)).kind).toBe('unavailable');
    expect(classifyError(err(403)).kind).toBe('unknown');
    expect(classifyError(new Error('net')).kind).toBe('unknown');
    const v = classifyError(err(422, { message: 'bad', errors: { gstin: ['Invalid GSTIN'], bill_settings: { header_color: ['Bad colour'] }, 'bill_settings.pan': 'x' } }));
    expect(v.kind).toBe('validation');
    expect(v.message).toBe('bad');
    expect(v.fieldErrors).toEqual({ gstin: 'Invalid GSTIN', 'bill_settings.header_color': 'Bad colour', 'bill_settings.pan': 'x' });
  });
});
