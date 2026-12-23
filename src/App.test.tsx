import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('Comparison', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('prompts for both Inputs before showing a Diff', () => {
    render(<App />);

    expect(screen.getByText('Paste or type text in both panes to compare.')).toBeVisible();
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toBeVisible();
  });

  it('updates the Diff as the user enters two Inputs', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'before');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'after');

    const diff = screen.getByRole('region', { name: 'Comparison diff' });
    await waitFor(() => {
      expect(diff).toHaveTextContent('before');
      expect(diff).toHaveTextContent('after');
    });
  });

  it('clearly reports when the Inputs are identical', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'same text');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'same text');

    expect(await screen.findByText('No differences')).toBeVisible();
  });

  it('shows when only the final line ending differs', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'a');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'a{enter}');

    expect(await screen.findByText('Line endings differ: Left has none; Right has line 1 LF.'))
      .toBeVisible();
  });

  it('waits briefly after typing stops before refreshing the Diff', () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Left input' }), {
      target: { value: 'before' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Right input' }), {
      target: { value: 'after' },
    });

    expect(screen.getByText('Paste or type text in both panes to compare.')).toBeVisible();

    act(() => vi.advanceTimersByTime(299));
    expect(screen.getByText('Paste or type text in both panes to compare.')).toBeVisible();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('before');
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('after');
  });

  it('refreshes the Diff immediately when text is pasted', () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.paste(screen.getByRole('textbox', { name: 'Left input' }), {
      clipboardData: { getData: () => 'pasted left' },
    });
    fireEvent.paste(screen.getByRole('textbox', { name: 'Right input' }), {
      clipboardData: { getData: () => 'pasted right' },
    });

    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('pasted left');
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('pasted right');
  });
});
