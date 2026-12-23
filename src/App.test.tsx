import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('Comparison', () => {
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
    expect(diff).toHaveTextContent('before');
    expect(diff).toHaveTextContent('after');
  });

  it('clearly reports when the Inputs are identical', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'same text');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'same text');

    expect(screen.getByText('No differences')).toBeVisible();
  });

  it('shows when only the final line ending differs', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'a');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'a{enter}');

    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent(
      'Line endings differ: Left has none; Right has line 1 LF.',
    );
  });
});
