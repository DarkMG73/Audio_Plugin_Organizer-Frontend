import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ToolDetailDialog from './ToolDetailDialog';

jest.mock('react-redux', () => ({
  useSelector: (selector) => selector({ toolsData: { defaultImages: {} } }),
}));

jest.mock('../../../Hooks/useDefaultImageIsAvailable', () => () => () => null);
jest.mock('../../../Hooks/useFindSelectedImage', () => () => () => null);

const tool = {
  name: 'Apache',
  company: 'Sample Science',
  functions: ['Audio Effects', 'Filter'],
  color: ["70's", 'Modern'],
  precision: ['Vibey Analog'],
  notes: 'A colorful synth.',
  status: 'Active',
  rating: 3,
  favorite: true,
  oversampling: 'true',
  productURL: 'https://example.com/apache',
  photoURL: 'https://cdn.example.com/apache.jpg',
};

describe('ToolDetailDialog', () => {
  afterEach(() => {
    cleanup();
  });

  test('shows the full plugin dossier and can start editing', () => {
    const onClose = jest.fn();
    const onEdit = jest.fn();
    render(
      <ToolDetailDialog
        tool={tool}
        toolId="apache-id"
        onClose={onClose}
        onEdit={onEdit}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Apache' })).toBeInTheDocument();
    expect(screen.getByText('Audio Effects')).toBeInTheDocument();
    expect(screen.getByText('Filter')).toBeInTheDocument();
    expect(screen.getByText('Vibey Analog')).toBeInTheDocument();
    expect(screen.getByText("70's")).toBeInTheDocument();
    expect(screen.getByText('A colorful synth.')).toBeInTheDocument();
    expect(screen.getByText('♥ Favorite')).toBeInTheDocument();
    expect(screen.getByLabelText('Rated 3 of 5')).toBeInTheDocument();
    expect(screen.getAllByText('Yes').length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByRole('link', { name: 'Open product page →' }),
    ).toHaveAttribute('href', 'https://example.com/apache');
    expect(screen.getByText('example.com')).toBeInTheDocument();
    expect(screen.getByText('cdn.example.com')).toBeInTheDocument();
    expect(screen.getByText('Company')).toBeInTheDocument();
    expect(screen.getByText('Oversampling')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit plugin' }));
    expect(onClose).toHaveBeenCalled();
    expect(onEdit).toHaveBeenCalledWith(tool, 'apache-id');
  });

  test('still shows every section when optional fields are empty', () => {
    render(
      <ToolDetailDialog
        tool={{ name: 'Bare Plugin' }}
        toolId="bare"
        onClose={() => {}}
        onEdit={() => {}}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Bare Plugin' })).toBeInTheDocument();
    expect(screen.getByText('Functions')).toBeInTheDocument();
    expect(screen.getByText('Color')).toBeInTheDocument();
    expect(screen.getByText('Precision')).toBeInTheDocument();
    expect(screen.getByText('Notes')).toBeInTheDocument();
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.getByText('♡ Not a favorite')).toBeInTheDocument();
    expect(screen.getByLabelText('No rating')).toBeInTheDocument();
    expect(screen.getAllByText('None set').length).toBeGreaterThan(3);
    expect(screen.getByText('Default image')).toBeInTheDocument();
    expect(screen.getByText('No')).toBeInTheDocument();
  });
});
