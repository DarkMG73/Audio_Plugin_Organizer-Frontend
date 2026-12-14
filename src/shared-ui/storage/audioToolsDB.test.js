import axios from 'axios';
import ipcExchange from '../clientController';
import { getData, getLocalPluginData, listPluginsFromResponse } from './audioToolsDB';

jest.mock('../clientController', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('axios');

function names(count) {
  return Array.from({ length: count }, (_, i) => {
    const n = String(i + 1).padStart(3, '0');
    return 'Plugin ' + n;
  });
}

function pageFrom(allNames, page, limit, total) {
  const start = (page - 1) * limit;
  const items = allNames.slice(start, start + limit).map((name, index) => ({
    _id: 'id-' + (start + index + 1),
    name,
  }));
  return {
    data: {
      items,
      page,
      limit,
      total,
      imagesOEMData: [
        { public_id: 'oem.1', filename: 'oem', url: 'https://cdn/oem' },
      ],
    },
  };
}

describe('audioToolsDB list paging', () => {
  const allNames = names(120);

  beforeEach(() => {
    axios.get.mockReset();
    axios.get.mockImplementation((url, config) => {
      expect(url).toBe('/api/plugins');
      const page = (config && config.params && config.params.page) || 1;
      const limit = (config && config.params && config.params.limit) || 50;
      return Promise.resolve(pageFrom(allNames, page, limit, 120));
    });
  });

  test('listPluginsFromResponse prefers items', () => {
    expect(
      listPluginsFromResponse({
        items: [{ name: 'A' }],
        audioPlugins: [{ name: 'B' }],
      }).map((row) => row.name),
    ).toEqual(['A']);
    expect(listPluginsFromResponse({ audioPlugins: [{ name: 'B' }] })).toEqual([
      { name: 'B' },
    ]);
    expect(listPluginsFromResponse(null)).toEqual([]);
  });

  test('concatenates 120 plugin names across pages', async () => {
    const data = await getData({ id: 'u1' });
    expect(data.audioPlugins).toHaveLength(120);
    expect(data.audioPlugins.map((plugin) => plugin.name)).toEqual(allNames);
    expect(data.imagesOEMData).toHaveLength(1);
    expect(axios.get).toHaveBeenCalledTimes(3);
    expect(axios.get.mock.calls[0][1].params).toEqual({
      page: 1,
      limit: 50,
    });
    expect(axios.get.mock.calls[2][1].params).toEqual({
      page: 3,
      limit: 50,
    });
  });

  test('logged-out master catalog still loops every page', async () => {
    const data = await getData(null);
    expect(data.audioPlugins).toHaveLength(120);
    expect(data.audioPlugins[119].name).toBe('Plugin 120');
    expect(axios.get.mock.calls[0][1].params.library).toBe('master');
    expect(axios.get.mock.calls[1][1].params.library).toBe('master');
  });

  test('desktop uses local sqlite rows when the API is down', async () => {
    window.electron = {
      ipcRenderer: { invoke: jest.fn() },
    };
    axios.get.mockReset();
    axios.get.mockRejectedValue(new Error('network down'));
    ipcExchange.mockResolvedValue({
      items: [{ _id: 'local-1', name: 'ValhallaRoom' }],
      toPush: [],
      syncError: 'network down',
    });

    const data = await getData({ id: 'u1', token: 't' });
    expect(data.audioPlugins.map((plugin) => plugin.name)).toEqual([
      'ValhallaRoom',
    ]);
    expect(data.syncError).toBe('network down');
    expect(ipcExchange).toHaveBeenCalledWith(
      'plugins:local-sync',
      expect.objectContaining({
        userId: 'u1',
        remoteItems: [],
      }),
    );
    delete window.electron;
  });

  test('forwards q on every page request', async () => {
    axios.get.mockReset();
    axios.get.mockImplementation((url, config) => {
      expect(url).toBe('/api/plugins');
      expect(config.params.q).toBe('Plugin 101');
      const page = (config && config.params && config.params.page) || 1;
      if (page === 1) {
        return Promise.resolve({
          data: {
            items: [{ _id: 'id-101', name: 'Plugin 101' }],
            page: 1,
            limit: 50,
            total: 1,
            imagesOEMData: [],
          },
        });
      }
      return Promise.resolve({
        data: {
          items: [],
          page,
          limit: 50,
          total: 1,
          imagesOEMData: [],
        },
      });
    });

    const data = await getData({ id: 'u1' }, { q: 'Plugin 101' });
    expect(data.audioPlugins.map((plugin) => plugin.name)).toEqual([
      'Plugin 101',
    ]);
    expect(axios.get.mock.calls[0][1].params).toEqual({
      page: 1,
      limit: 50,
      q: 'Plugin 101',
    });
  });
});

describe('getLocalPluginData', () => {
  beforeEach(() => {
    ipcExchange.mockReset();
  });

  test('returns plugins[] from a full scan payload', async () => {
    ipcExchange.mockResolvedValue({
      plugins: [
        {
          name: 'ValhallaRoom',
          format: 'vst3',
          bundleId: 'com.valhalladsp.valhallaroom',
          company: 'Valhalla DSP',
        },
      ],
      names: ['ValhallaRoom.vst3'],
      data: ['ValhallaRoom.vst3'],
      errors: [],
      scannedFolders: ['/tmp/plugins'],
    });

    const result = await getLocalPluginData({ token: 't' }, { folders: ['/tmp/plugins'] });
    expect(result.plugins).toHaveLength(1);
    expect(result.plugins[0].bundleId).toBe('com.valhalladsp.valhallaroom');
    expect(result.names).toEqual(['ValhallaRoom.vst3']);
    expect(result.data).toBeUndefined();
    expect(ipcExchange).toHaveBeenCalledWith(
      'plugins:find-local',
      { params: { folders: ['/tmp/plugins'] }, useDefaults: false },
      expect.any(Object),
    );
  });

  test('passes useDefaults at the top of the IPC payload', async () => {
    ipcExchange.mockResolvedValue({ plugins: [], names: [] });
    await getLocalPluginData(
      { token: 't' },
      { folders: ['/tmp/plugins'] },
      { useDefaults: true },
    );
    expect(ipcExchange).toHaveBeenCalledWith(
      'plugins:find-local',
      { params: { folders: ['/tmp/plugins'] }, useDefaults: true },
      expect.any(Object),
    );
  });

  test('rebuilds hits from a names-only payload', async () => {
    ipcExchange.mockResolvedValue({
      data: ['Nice.vst3', 'Deep.component'],
      names: ['Nice.vst3', 'Deep.component'],
    });

    const result = await getLocalPluginData(null, {});
    expect(result.plugins.map((plugin) => plugin.name)).toEqual(['Nice', 'Deep']);
    expect(result.plugins.map((plugin) => plugin.format)).toEqual([
      'vst3',
      'component',
    ]);
  });
});
