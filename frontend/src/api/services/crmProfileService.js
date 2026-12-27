// CR-585 — owner CRM profile (SQL master): profile, sync, import draft
import api from '../axios';
import { API_ENDPOINTS } from '../constants';

const BASE = API_ENDPOINTS.CRM_PROFILE;
const DRAFT = `${BASE}/import-draft`;

export const getCrmProfile = async () => (await api.get(BASE)).data;

export const putCrmProfile = async (body) => (await api.put(BASE, body)).data;

export const syncCrmProfile = async () => (await api.post(`${BASE}/sync`)).data;

export const getImportDraft = async () => {
  try {
    return (await api.get(DRAFT)).data;
  } catch (err) {
    if (err?.response?.status === 404) return null;
    throw err;
  }
};

export const fetchImportDraft = async (refresh = false) =>
  (await api.post(`${DRAFT}/fetch`, refresh ? { refresh: true } : {})).data;

export const applyImportDraft = async (decisions) =>
  (await api.post(`${DRAFT}/apply`, { decisions })).data;

export const discardImportDraft = async () => (await api.delete(DRAFT)).data;
