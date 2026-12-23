import { fireEvent, render, screen } from '@testing-library/react';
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

    expect(leftFormat).toHaveValue('json');
    expect(rightFormat).toHaveValue('yaml');
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('Ada');
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('Grace');
    expect(screen.getByLabelText('Left input syntax')).toContainHTML('class="hljs');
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

    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('{"name":}');
    expect(screen.getByRole('region', { name: 'Comparison diff' })).toHaveTextContent('Ada');
    expect(screen.getByText('Invalid JSON; showing plain text.')).toBeVisible();
    expect(screen.getByLabelText('Left input syntax')).not.toContainHTML('class="hljs');
  });
});
