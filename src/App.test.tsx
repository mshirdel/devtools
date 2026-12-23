import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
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

  it('marks added and removed lines and precise character edits', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'keep{enter}color=blue{enter}remove');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'keep{enter}color=green{enter}add');

    expect(screen.getAllByText('−').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+').length).toBeGreaterThan(0);
    expect(screen.getByText('blue')).toHaveClass('diff-character-change');
    expect(screen.getByText('green')).toHaveClass('diff-character-change');
    expect(screen.getByText('remove').closest('.diff-line')).toHaveClass('diff-line-removed');
    expect(screen.getByText('add').closest('.diff-line')).toHaveClass('diff-line-added');
    expect(screen.getAllByText('keep')).toHaveLength(2);
  });

  it('shows input line numbers and synchronizes the two Diff panes', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'first{enter}second');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'first{enter}changed');

    expect(screen.getByLabelText('Left input line numbers').children).toHaveLength(2);
    const [leftDiff, rightDiff] = screen.getAllByRole('region', { name: /Diff (left|right) pane/ });
    leftDiff.scrollTop = 42;
    leftDiff.dispatchEvent(new Event('scroll'));
    expect(rightDiff.scrollTop).toBe(42);
  });

  it('keeps whitespace changes visible in the Diff', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'a b');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'a  b');

    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('a b');
    expect(screen.getByRole('region', { name: 'Comparison diff' }).textContent).toContain('a  b');
  });

  it('shows moved lines as removals and additions', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'alpha{enter}move me{enter}omega');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'alpha{enter}omega{enter}move me');

    expect(screen.getAllByText('move me').map((line) => line.closest('.diff-line')?.className)).toContain('diff-line diff-line-removed');
    expect(screen.getAllByText('move me').map((line) => line.closest('.diff-line')?.className)).toContain('diff-line diff-line-added');
  });

  it('copies the Comparison as unified diff text', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'before');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'after');
    await user.click(screen.getByRole('button', { name: 'Copy diff' }));

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('--- left'));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('-before'));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('+after'));
  });

  it('swaps and clears both Inputs with their toolbar actions', async () => {
    const user = userEvent.setup();
    render(<App />);

    const left = screen.getByRole('textbox', { name: 'Left input' });
    const right = screen.getByRole('textbox', { name: 'Right input' });
    await user.type(left, 'left value');
    await user.type(right, 'right value');
    await user.click(screen.getByRole('button', { name: 'Swap inputs' }));

    expect(left).toHaveValue('right value');
    expect(right).toHaveValue('left value');
    await user.click(screen.getByRole('button', { name: 'Clear both' }));
    expect(left).toHaveValue('');
    expect(right).toHaveValue('');
    expect(screen.getByText('Paste or type text in both panes to compare.')).toBeVisible();
  });

  it('supports keyboard shortcuts for swap, clear, and copy', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<App />);

    const left = screen.getByRole('textbox', { name: 'Left input' });
    const right = screen.getByRole('textbox', { name: 'Right input' });
    await user.type(left, 'left value');
    await user.type(right, 'right value');
    await user.keyboard('{Control>}{Shift>}x{/Shift}{/Control}');
    expect(left).toHaveValue('right value');
    expect(right).toHaveValue('left value');

    await user.keyboard('{Control>}{Shift>}c{/Shift}{/Control}');
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('--- left'));
    await user.keyboard('{Control>}{Shift>}{Backspace}{/Shift}{/Control}');
    expect(left).toHaveValue('');
    expect(right).toHaveValue('');
  });
});
