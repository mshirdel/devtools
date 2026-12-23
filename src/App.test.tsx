import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('Comparison', () => {
  afterEach(() => vi.useRealTimers());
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

  it('marks added and removed lines and precise character edits', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'keep{enter}color=blue{enter}remove');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'keep{enter}color=green{enter}add');

    await waitFor(() => expect(screen.getAllByText('−').length).toBeGreaterThan(0));
    expect(screen.getAllByText('+').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('mark').length).toBeGreaterThan(0);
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
    await waitFor(() => expect(screen.getAllByRole('region', { name: /Diff (left|right) pane/ })).toHaveLength(2));
    const [leftDiff, rightDiff] = screen.getAllByRole('region', { name: /Diff (left|right) pane/ });
    leftDiff.scrollTop = 42;
    leftDiff.dispatchEvent(new Event('scroll'));
    expect(rightDiff.scrollTop).toBe(42);
  });

  it('keeps input line numbers aligned when an Input scrolls vertically', () => {
    render(<App />);

    const input = screen.getByRole('textbox', { name: 'Left input' });
    const lineNumbers = screen.getByLabelText('Left input line numbers');
    input.scrollTop = 42;
    fireEvent.scroll(input);

    expect(lineNumbers.scrollTop).toBe(42);
  });

  it('keeps whitespace changes visible in the Diff', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'a b');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'a  b');

    await waitFor(() => expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('a b'));
    expect(screen.getByRole('region', { name: 'Comparison diff' }).textContent).toContain('a  b');
  });

  it('shows moved lines as removals and additions', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'alpha{enter}move me{enter}omega');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'alpha{enter}omega{enter}move me');

    await waitFor(() => expect(screen.getAllByText('move me').map((line) => line.closest('.diff-line')?.className)).toContain('diff-line diff-line-removed'));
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

  it('lets each Input use its own Format for syntax coloring without changing the Diff', async () => {
    const user = userEvent.setup();
    render(<App />);

    const leftFormat = screen.getByRole('combobox', { name: 'Left format' });
    const rightFormat = screen.getByRole('combobox', { name: 'Right format' });
    expect(leftFormat).toHaveValue('plaintext');
    expect(rightFormat).toHaveValue('plaintext');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Plain text',
      'JSON',
      'YAML',
      'Markdown',
      'JavaScript/TypeScript',
      'Rust',
      'Python',
      'Go',
      'Java',
      'C',
      'C++',
      'SQL',
      'HTML',
      'CSS',
      'Plain text',
      'JSON',
      'YAML',
      'Markdown',
      'JavaScript/TypeScript',
      'Rust',
      'Python',
      'Go',
      'Java',
      'C',
      'C++',
      'SQL',
      'HTML',
      'CSS',
    ]);

    fireEvent.change(screen.getByRole('textbox', { name: 'Left input' }), {
      target: { value: '{"name":"Ada"}' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Right input' }), {
      target: { value: '{"name":"Grace"}' },
    });
    await user.selectOptions(leftFormat, 'json');
    await user.selectOptions(rightFormat, 'yaml');

    await waitFor(() => expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('Ada'));

    expect(leftFormat).toHaveValue('json');
    expect(rightFormat).toHaveValue('yaml');
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('Ada');
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('Grace');
    expect(screen.getByLabelText('Left input syntax')).toContainHTML('class="hljs');

    await user.click(screen.getByRole('button', { name: 'Swap inputs' }));
    expect(leftFormat).toHaveValue('yaml');
    expect(rightFormat).toHaveValue('json');
    expect(screen.getByRole('textbox', { name: 'Left input' })).toHaveValue('{"name":"Grace"}');
    expect(screen.getByRole('textbox', { name: 'Right input' })).toHaveValue('{"name":"Ada"}');
  });

  it('syntax-colors HTML with its selected Format', async () => {
    const user = userEvent.setup();
    render(<App />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Left input' }), {
      target: { value: '<h1>Title</h1>' },
    });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Left format' }), 'html');

    const syntax = screen.getByLabelText('Left input syntax');
    expect(syntax.querySelector('.hljs-tag')).not.toBeNull();
    expect(screen.queryByText('Invalid HTML; showing plain text.')).not.toBeInTheDocument();
  });

  it('marks only changed characters within a changed line', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('textbox', { name: 'Left input' }), 'cat');
    await user.type(screen.getByRole('textbox', { name: 'Right input' }), 'car');

    await waitFor(() => expect(screen.getByText('t')).toHaveClass('diff-character-change'));
    expect(screen.getByText('r')).toHaveClass('diff-character-change');
    expect(screen.getAllByText('ca')).toHaveLength(2);
    expect(screen.getAllByText('ca').every((part) => !part.classList.contains('diff-character-change'))).toBe(true);
  });

  it('keeps invalid JSON comparable and uses plain text coloring', async () => {
    const user = userEvent.setup();
    render(<App />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Left input' }), {
      target: { value: '{"name":}' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Right input' }), {
      target: { value: '{"name":"Ada"}' },
    });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Left format' }), 'json');

    await waitFor(() => expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('Ada'));

    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('{"name":}');
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('Ada');
    expect(screen.getByText('Invalid JSON; showing plain text.')).toBeVisible();
    expect(screen.getByLabelText('Left input syntax')).not.toContainHTML('class="hljs');
  });

  it('waits briefly after typing stops before refreshing the Diff', () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Left input' }), { target: { value: 'before' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Right input' }), { target: { value: 'after' } });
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
