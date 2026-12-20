import axios from 'axios';
import {
  getAppVersionHistory,
  preflightAppVersions,
  sanitizeAppVersionPayload,
  unpublishAppVersions,
  updateAppVersions,
} from './versionDB';

jest.mock('../clientController', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('axios');

describe('sanitizeAppVersionPayload', () => {
  test('includes desktopManifestUrl and strips server-owned fields', () => {
    const output = sanitizeAppVersionPayload({
      desktopVersion: '0.9.10',
      desktopManifestUrl: 'https://www.glassinteractive.com/latest.json',
      localData: { versionNumber: '0.9.9' },
      previousDesktop: { version: '0.9.7' },
      lastPushedAt: '2026-12-19T21:40:00.000Z',
      updatedAt: '2026-12-19T21:40:00.000Z',
      _id: 'abc',
      overrideHost: true,
    });
    expect(output.desktopVersion).toBe('0.9.10');
    expect(output.desktopManifestUrl).toBe(
      'https://www.glassinteractive.com/latest.json',
    );
    expect(output.localData).toBeUndefined();
    expect(output.previousDesktop).toBeUndefined();
    expect(output.lastPushedAt).toBeUndefined();
    expect(output.updatedAt).toBeUndefined();
    expect(output._id).toBeUndefined();
    expect(output.overrideHost).toBeUndefined();
  });
});

describe('updateAppVersions', () => {
  beforeEach(() => {
    axios.post.mockReset();
    axios.post.mockResolvedValue({ status: 200, data: { doc: {} } });
  });

  test('posts mode and does not set an Authorization header', async () => {
    await updateAppVersions(
      {
        desktopVersion: '0.9.10',
        desktopManifestUrl: 'https://www.glassinteractive.com/latest.json',
        localData: { versionNumber: '0.9.9' },
        previousDesktop: { version: '0.9.7' },
      },
      { mode: 'push' },
    );
    expect(axios.post).toHaveBeenCalledTimes(1);
    const [url, body, config] = axios.post.mock.calls[0];
    expect(url).toBe('/api/app-versions/update/');
    expect(body.mode).toBe('push');
    expect(body.dataObj.desktopVersion).toBe('0.9.10');
    expect(body.dataObj.desktopManifestUrl).toBe(
      'https://www.glassinteractive.com/latest.json',
    );
    expect(body.dataObj.localData).toBeUndefined();
    expect(body.dataObj.previousDesktop).toBeUndefined();
    expect(config.headers.Authorization).toBeUndefined();
  });

  test('ignores a user token argument and still omits Authorization', async () => {
    await updateAppVersions(
      { desktopVersion: '0.9.9' },
      { token: 'legacy-jwt', mode: 'save' },
    );
    const [, body, config] = axios.post.mock.calls[0];
    expect(body.mode).toBe('save');
    expect(config.headers.Authorization).toBeUndefined();
  });
});

describe('preflightAppVersions', () => {
  beforeEach(() => {
    axios.post.mockReset();
    axios.post.mockResolvedValue({ status: 200, data: { ok: true } });
  });

  test('posts URLs and does not set an Authorization header', async () => {
    await preflightAppVersions({
      manifestUrl: 'https://www.glassinteractive.com/latest.json',
      landingUrl: 'https://www.glassinteractive.com/download',
    });
    const [url, body, config] = axios.post.mock.calls[0];
    expect(url).toBe('/api/app-versions/preflight');
    expect(body).toEqual({
      manifestUrl: 'https://www.glassinteractive.com/latest.json',
      landingUrl: 'https://www.glassinteractive.com/download',
    });
    expect(config.headers.Authorization).toBeUndefined();
  });
});

describe('unpublishAppVersions', () => {
  beforeEach(() => {
    axios.post.mockReset();
    axios.post.mockResolvedValue({ status: 200, data: { doc: {} } });
  });

  test('posts channels and does not set an Authorization header', async () => {
    await unpublishAppVersions({ channels: ['desktop'] });
    const [url, body, config] = axios.post.mock.calls[0];
    expect(url).toBe('/api/app-versions/unpublish');
    expect(body).toEqual({ channels: ['desktop'] });
    expect(config.headers.Authorization).toBeUndefined();
  });
});

describe('getAppVersionHistory', () => {
  beforeEach(() => {
    axios.get.mockReset();
    axios.get.mockResolvedValue({ status: 200, data: { items: [] } });
  });

  test('gets history with limit and does not set an Authorization header', async () => {
    await getAppVersionHistory({ limit: 10 });
    const [url, config] = axios.get.mock.calls[0];
    expect(url).toBe('/api/app-versions/history');
    expect(config.params).toEqual({ limit: 10 });
    expect(config.headers.Authorization).toBeUndefined();
  });
});
