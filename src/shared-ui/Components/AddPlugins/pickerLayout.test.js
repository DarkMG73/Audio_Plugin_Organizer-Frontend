import { fireEvent, render, screen } from '@testing-library/react';
import {
  CATALOG_LAYOUT_STORAGE_KEY,
  DEFAULT_CATALOG_LAYOUT,
  DEFAULT_THIS_MAC_LAYOUT,
  THIS_MAC_LAYOUT_STORAGE_KEY,
  normalizePickerLayout,
  readPickerLayout,
  scanRowAsTool,
  usePickerLayout,
  writePickerLayout,
} from './pickerLayout';

function LayoutProbe({ storageKey, defaultLayout }) {
  const [layout, setLayout] = usePickerLayout(storageKey, defaultLayout);
  return (
    <button type="button" onClick={() => setLayout('cards')}>
      {layout}
    </button>
  );
}

describe('pickerLayout', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('normalizePickerLayout only allows cards and list', () => {
    expect(normalizePickerLayout('list')).toBe('list');
    expect(normalizePickerLayout('cards')).toBe('cards');
    expect(normalizePickerLayout('grid')).toBe('list');
    expect(normalizePickerLayout(undefined)).toBe('list');
    expect(normalizePickerLayout(undefined, 'cards')).toBe('cards');
  });

  test('This Mac defaults to list and Catalog defaults to cards', () => {
    expect(
      readPickerLayout(THIS_MAC_LAYOUT_STORAGE_KEY, DEFAULT_THIS_MAC_LAYOUT),
    ).toBe('list');
    expect(
      readPickerLayout(CATALOG_LAYOUT_STORAGE_KEY, DEFAULT_CATALOG_LAYOUT),
    ).toBe('cards');
  });

  test('read and write persist each tab layout separately', () => {
    writePickerLayout(THIS_MAC_LAYOUT_STORAGE_KEY, 'cards');
    writePickerLayout(CATALOG_LAYOUT_STORAGE_KEY, 'list');
    expect(
      window.localStorage.getItem(THIS_MAC_LAYOUT_STORAGE_KEY),
    ).toBe('cards');
    expect(
      window.localStorage.getItem(CATALOG_LAYOUT_STORAGE_KEY),
    ).toBe('list');
    expect(
      readPickerLayout(THIS_MAC_LAYOUT_STORAGE_KEY, DEFAULT_THIS_MAC_LAYOUT),
    ).toBe('cards');
    expect(
      readPickerLayout(CATALOG_LAYOUT_STORAGE_KEY, DEFAULT_CATALOG_LAYOUT),
    ).toBe('list');
  });

  test('usePickerLayout writes through to storage', () => {
    render(
      <LayoutProbe
        storageKey={THIS_MAC_LAYOUT_STORAGE_KEY}
        defaultLayout={DEFAULT_THIS_MAC_LAYOUT}
      />,
    );
    expect(screen.getByRole('button')).toHaveTextContent('list');
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('cards');
    expect(
      readPickerLayout(THIS_MAC_LAYOUT_STORAGE_KEY, DEFAULT_THIS_MAC_LAYOUT),
    ).toBe('cards');
  });

  test('scanRowAsTool prefers catalog metadata and disk name without library status', () => {
    const tool = scanRowAsTool({
      hit: { name: 'Disk EQ', company: '', iconDataUrl: 'data:image/png;base64,xx' },
      catalogMatch: {
        name: 'Catalog EQ',
        company: 'Acme',
        functions: ['EQ'],
        photoURL: 'https://img.example/eq.png',
        status: 'Demo',
      },
    });
    expect(tool.name).toBe('Disk EQ');
    expect(tool.company).toBe('Acme');
    expect(tool.functions).toEqual(['EQ']);
    expect(tool.photoURL).toBe('data:image/png;base64,xx');
    expect(tool.status).toBe('');
  });
});
