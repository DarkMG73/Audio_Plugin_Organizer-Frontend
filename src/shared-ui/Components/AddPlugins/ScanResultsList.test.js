import { fireEvent, render, screen } from '@testing-library/react';
import ScanResultsList from './ScanResultsList';

jest.mock('../ToolsRows/ToolRow/ToolRow', () => {
  return function ToolRowMock(props) {
    return (
      <div data-testid="catalog-tool-row">
        {props.cardTopRow}
        {props.showCompanyAbovePhoto && props.tool && props.tool.company ? (
          <span>{props.tool.company}</span>
        ) : null}
        <span>{props.tool && props.tool.name}</span>
      </div>
    );
  };
});

const rows = [
  {
    id: 'new-1',
    status: 'new',
    hit: { name: 'Mystery EQ', company: 'Acme', formats: ['vst3'] },
    formatLabel: 'VST3',
  },
  {
    id: 'lib-1',
    status: 'inLibrary',
    hit: { name: 'Pro-Q 3', company: 'FabFilter', formats: ['vst3'] },
    formatLabel: 'VST3',
  },
  {
    id: 'cat-1',
    status: 'inCatalog',
    hit: { name: 'ValhallaRoom', company: 'Valhalla', formats: ['vst3'] },
    formatLabel: 'VST3',
  },
];

describe('ScanResultsList', () => {
  beforeAll(() => {
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get() {
        return 600;
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() {
        return 800;
      },
    });
  });

  test('omits In catalog and offers a clear add-to-library button', () => {
    const onAdd = jest.fn();
    render(
      <ScanResultsList
        rows={rows}
        summary={{ newCount: 2, inLibraryCount: 1 }}
        query=""
        onQueryChange={() => {}}
        hideInstalled={false}
        onHideInstalledChange={() => {}}
        hideIgnored
        onHideIgnoredChange={() => {}}
        selectedIds={['new-1']}
        onToggleSelected={() => {}}
        onSelectVisibleNew={() => {}}
        onClearSelected={() => {}}
        onAddSelected={onAdd}
      />,
    );
    expect(screen.queryByText('In catalog')).not.toBeInTheDocument();
    expect(screen.getByText('Check to add to My library')).toBeInTheDocument();
    expect(screen.getByText('ValhallaRoom')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Add 1 plugin to My library' }),
    );
    expect(onAdd).toHaveBeenCalled();
  });

  test('hides in-library rows when hideInstalled is on', () => {
    const visible = rows.filter((row) => row.status !== 'inLibrary');
    render(
      <ScanResultsList
        rows={visible}
        summary={{ newCount: 2, inLibraryCount: 1 }}
        query=""
        onQueryChange={() => {}}
        hideInstalled
        onHideInstalledChange={() => {}}
        hideIgnored
        onHideIgnoredChange={() => {}}
        selectedIds={['new-1', 'cat-1']}
        onToggleSelected={() => {}}
        onSelectVisibleNew={() => {}}
        onClearSelected={() => {}}
      />,
    );
    expect(screen.getByText('Mystery EQ')).toBeInTheDocument();
    expect(screen.getByText('ValhallaRoom')).toBeInTheDocument();
    expect(screen.getByText('Acme · VST3')).toBeInTheDocument();
    expect(screen.getByText('Valhalla · VST3')).toBeInTheDocument();
    expect(screen.queryByText('Pro-Q 3')).not.toBeInTheDocument();
    expect(screen.getByTestId('scan-summary')).toHaveTextContent('2 new');
  });

  test('shows in-library rows when the hide toggle is off', () => {
    render(
      <ScanResultsList
        rows={rows}
        summary={{ newCount: 2, inLibraryCount: 1 }}
        query=""
        onQueryChange={() => {}}
        hideInstalled={false}
        onHideInstalledChange={() => {}}
        hideIgnored
        onHideIgnoredChange={() => {}}
        selectedIds={[]}
        onToggleSelected={() => {}}
        onSelectVisibleNew={() => {}}
        onClearSelected={() => {}}
      />,
    );
    expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    expect(screen.getByText('In library')).toBeInTheDocument();
  });

  test('hide-installed checkbox reports changes', () => {
    const onHide = jest.fn();
    render(
      <ScanResultsList
        rows={rows}
        summary={{ newCount: 2, inLibraryCount: 1 }}
        query=""
        onQueryChange={() => {}}
        hideInstalled
        onHideInstalledChange={onHide}
        hideIgnored
        onHideIgnoredChange={() => {}}
        selectedIds={[]}
        onToggleSelected={() => {}}
        onSelectVisibleNew={() => {}}
        onClearSelected={() => {}}
      />,
    );
    fireEvent.click(screen.getByLabelText('Hide plugins I already have'));
    expect(onHide).toHaveBeenCalledWith(false);
  });

  test('Ignore and Unignore call through for a new plugin', () => {
    const onIgnore = jest.fn();
    const onUnignore = jest.fn();
    const { rerender } = render(
      <ScanResultsList
        rows={[rows[0]]}
        summary={{ newCount: 1, inLibraryCount: 0, ignoredCount: 0 }}
        query=""
        onQueryChange={() => {}}
        hideInstalled
        onHideInstalledChange={() => {}}
        hideIgnored={false}
        onHideIgnoredChange={() => {}}
        onIgnore={onIgnore}
        onUnignore={onUnignore}
        selectedIds={[]}
        onToggleSelected={() => {}}
        onSelectVisibleNew={() => {}}
        onClearSelected={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ignore' }));
    expect(onIgnore).toHaveBeenCalled();
    rerender(
      <ScanResultsList
        rows={[{ ...rows[0], ignored: true }]}
        summary={{ newCount: 0, inLibraryCount: 0, ignoredCount: 1 }}
        query=""
        onQueryChange={() => {}}
        hideInstalled
        onHideInstalledChange={() => {}}
        hideIgnored={false}
        onHideIgnoredChange={() => {}}
        onIgnore={onIgnore}
        onUnignore={onUnignore}
        selectedIds={[]}
        onToggleSelected={() => {}}
        onSelectVisibleNew={() => {}}
        onClearSelected={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Unignore' }));
    expect(onUnignore).toHaveBeenCalled();
  });

  test('defaults to the dense list and can switch to cards', () => {
    const onLayoutChange = jest.fn();
    render(
      <ScanResultsList
        rows={rows}
        summary={{ newCount: 2, inLibraryCount: 1 }}
        query=""
        onQueryChange={() => {}}
        hideInstalled={false}
        onHideInstalledChange={() => {}}
        hideIgnored
        onHideIgnoredChange={() => {}}
        selectedIds={[]}
        onToggleSelected={() => {}}
        onSelectVisibleNew={() => {}}
        onClearSelected={() => {}}
        onLayoutChange={onLayoutChange}
      />,
    );
    expect(screen.getByTestId('picker-list')).toBeInTheDocument();
    expect(screen.queryByTestId('picker-cards')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Cards/i }));
    expect(onLayoutChange).toHaveBeenCalledWith('cards');
  });

  test('sorts This Mac results and offers New first', () => {
    render(
      <ScanResultsList
        rows={rows}
        summary={{ newCount: 2, inLibraryCount: 1 }}
        query=""
        onQueryChange={() => {}}
        hideInstalled={false}
        onHideInstalledChange={() => {}}
        hideIgnored
        onHideIgnoredChange={() => {}}
        selectedIds={[]}
        onToggleSelected={() => {}}
        onSelectVisibleNew={() => {}}
        onClearSelected={() => {}}
      />,
    );
    const names = () =>
      screen
        .getAllByRole('checkbox')
        .map((el) => el.getAttribute('aria-label'))
        .filter(
          (label) =>
            label &&
            label.startsWith('Add ') &&
            label.endsWith(' to My library'),
        );
    expect(screen.getByLabelText('Sort plugins')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'New first' })).toBeInTheDocument();
    expect(names()).toEqual([
      'Add Mystery EQ to My library',
      'Add Pro-Q 3 to My library',
      'Add ValhallaRoom to My library',
    ]);
    fireEvent.change(screen.getByLabelText('Sort plugins'), {
      target: { value: 'new-first' },
    });
    expect(names()).toEqual([
      'Add Mystery EQ to My library',
      'Add ValhallaRoom to My library',
      'Add Pro-Q 3 to My library',
    ]);
  });

  test('cards layout renders plugin-list cards', () => {
    render(
      <ScanResultsList
        rows={rows}
        summary={{ newCount: 2, inLibraryCount: 1 }}
        query=""
        onQueryChange={() => {}}
        hideInstalled={false}
        onHideInstalledChange={() => {}}
        hideIgnored
        onHideIgnoredChange={() => {}}
        selectedIds={[]}
        onToggleSelected={() => {}}
        onSelectVisibleNew={() => {}}
        onClearSelected={() => {}}
        onIgnore={() => {}}
        layout="cards"
      />,
    );
    expect(screen.getByTestId('picker-cards')).toBeInTheDocument();
    expect(screen.getByText('Check plugins to add to My library')).toBeInTheDocument();
    expect(screen.getAllByTestId('catalog-tool-row').length).toBeGreaterThan(0);
    expect(screen.getByText('Mystery EQ')).toBeInTheDocument();
    expect(screen.getByText('Acme')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Ignore' }).length).toBeGreaterThan(
      0,
    );
  });
});
