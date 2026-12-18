// CR-568: X-Origin-Device header is added on POS API calls
import { getOriginDevice, ORIGIN_DEVICE_HEADER, _resetOriginDeviceForTests } from '../../utils/originDevice';

beforeEach(() => {
  sessionStorage.clear();
  _resetOriginDeviceForTests();
});

test('id is generated once and persisted in sessionStorage for the tab', () => {
  const id = getOriginDevice();
  expect(sessionStorage.getItem('mygenie_origin_device')).toBe(id);
  _resetOriginDeviceForTests();
  expect(getOriginDevice()).toBe(id);
});

test('header name', () => {
  expect(ORIGIN_DEVICE_HEADER).toBe('X-Origin-Device');
});

test('axios request interceptor sets the header on relative API calls', async () => {
  process.env.REACT_APP_API_BASE_URL = 'https://api.example.test';
  jest.resetModules();
  const api = require('../../api/axios').default;
  const { getOriginDevice: freshGet } = require('../../utils/originDevice');
  const handlers = api.interceptors.request.handlers.filter(Boolean);
  const cfg = { url: '/api/v2/x', baseURL: 'https://api.example.test', headers: {}, data: {} };
  let out = cfg;
  handlers.forEach((h) => { out = h.fulfilled(out); });
  expect(out.headers['X-Origin-Device']).toBe(freshGet());
});
