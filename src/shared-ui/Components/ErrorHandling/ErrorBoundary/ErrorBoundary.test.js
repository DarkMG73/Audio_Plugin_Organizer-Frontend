import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from './ErrorBoundary';

function Boom() {
  throw new Error('L.includes is not a function');
}

describe('ErrorBoundary', () => {
  let consoleError;

  beforeEach(() => {
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  test('offers try again, reload, download, and email after a child crash', () => {
    const onReload = jest.fn();
    const onDownload = jest.fn();
    render(
      <ErrorBoundary onReload={onReload} onDownload={onDownload}>
        <Boom />
      </ErrorBoundary>,
    );

    expect(
      screen.getByText(/this component is not working/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/L\.includes is not a function/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reload app/i }));
    expect(onReload).toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('link', { name: /download latest version/i }),
    );
    expect(onDownload).toHaveBeenCalled();

    const mail = screen.getByRole('link', { name: /email support/i });
    expect(mail.getAttribute('href')).toMatch(/^mailto:general@glassinteractive.com/);
  });

  test('Try again remounts children after a crash', () => {
    let shouldThrow = true;
    function Flaky() {
      if (shouldThrow) throw new Error('boom');
      return <p>recovered</p>;
    }

    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(screen.getByText('recovered')).toBeInTheDocument();
  });
});
