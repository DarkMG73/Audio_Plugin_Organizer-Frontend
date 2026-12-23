import { fireEvent, render, screen } from '@testing-library/react';
import {
  DEFAULT_PICKER_LAYOUT,
  PICKER_LAYOUT_STORAGE_KEY,
  normalizePickerLayout,
  readPickerLayout,
  scanRowAsTool,
  usePickerLayout,
  writePickerLayout,
} from './pickerLayout';

function LayoutProbe() {
  const [layout, setLayout] = usePickerLayout();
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
  });

  test('read and write persist the layout', () => {
    expect(readPickerLayout()).toBe(DEFAULT_PICKER_LAYOUT);
    writePickerLayout('list');
    expect(window.localStorage.getItem(PICKER_LAYOUT_STORAGE_KEY)).toBe('list');
    expect(readPickerLayout()).toBe('list');
  });

  test('usePickerLayout writes through to storage', () => {
    render(<LayoutProbe />);
    expect(screen.getByRole('button')).toHaveTextContent('list');
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('cards');
    expect(readPickerLayout()).toBe('cards');
  });

  test('scanRowAsTool prefers catalog metadata and disk name', () => {
    const tool = scanRowAsTool({
      hit: { name: 'Disk EQ', company: '', iconDataUrl: 'data:image/png;base64,xx' },
      catalogMatch: {
        name: 'Catalog EQ',
        company: 'Acme',
        functions: ['EQ'],
        photoURL: 'https://img.example/eq.png',
      },
    });
    expect(tool.name).toBe('Disk EQ');
    expect(tool.company).toBe('Acme');
    expect(tool.functions).toEqual(['EQ']);
    expect(tool.photoURL).toBe('data:image/png;base64,xx');
  });
});
