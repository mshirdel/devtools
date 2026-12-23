import { diffLines } from 'diff';
import { type ClipboardEvent, useEffect, useMemo, useRef, useState } from 'react';

type DiffRow = {
  left: string;
  right: string;
};

function rowsForDiff(leftInput: string, rightInput: string): DiffRow[] {
  const rows: DiffRow[] = [];

  for (const part of diffLines(leftInput, rightInput)) {
    const lines = part.value.replace(/\n$/, '').split('\n');

    for (const line of lines) {
      if (part.added) {
        rows.push({ left: '', right: line });
      } else if (part.removed) {
        rows.push({ left: line, right: '' });
      } else {
        rows.push({ left: line, right: line });
      }
    }
  }

  return rows;
}

function lineEndingTokens(input: string): string[] {
  return Array.from(input.matchAll(/\r\n|\r|\n/g), ([lineEnding]) => lineEnding);
}

function lineEndingSignature(input: string): string {
  return lineEndingTokens(input).join('|');
}

function describeLineEndings(input: string): string {
  const lineEndings = lineEndingTokens(input);
  if (lineEndings.length === 0) {
    return 'none';
  }

  return lineEndings
    .map((lineEnding, index) => {
      const name = lineEnding === '\r\n' ? 'CRLF' : lineEnding === '\r' ? 'CR' : 'LF';
      return `line ${index + 1} ${name}`;
    })
    .join(', ');
}

function App() {
  const [leftInput, setLeftInput] = useState('');
  const [rightInput, setRightInput] = useState('');
  const [comparison, setComparison] = useState({ left: '', right: '' });
  const comparisonTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rows = useMemo(() => rowsForDiff(comparison.left, comparison.right), [comparison]);
  const lineEndingsDiffer =
    lineEndingSignature(comparison.left) !== lineEndingSignature(comparison.right);

  useEffect(
    () => () => {
      if (comparisonTimer.current !== null) clearTimeout(comparisonTimer.current);
    },
    [],
  );

  function updateInput(side: 'left' | 'right', value: string, immediate = false) {
    const next = {
      left: side === 'left' ? value : leftInput,
      right: side === 'right' ? value : rightInput,
    };
    (side === 'left' ? setLeftInput : setRightInput)(value);

    if (comparisonTimer.current !== null) {
      clearTimeout(comparisonTimer.current);
      comparisonTimer.current = null;
    }

    if (immediate) {
      setComparison(next);
      return;
    }

    comparisonTimer.current = setTimeout(() => setComparison(next), 300);
  }

  function pasteIntoInput(event: ClipboardEvent<HTMLTextAreaElement>, side: 'left' | 'right') {
    const pastedText = event.clipboardData.getData('text');
    if (pastedText.length === 0) return;

    event.preventDefault();
    const input = side === 'left' ? leftInput : rightInput;
    const { selectionStart, selectionEnd } = event.currentTarget;
    const nextInput = input.slice(0, selectionStart) + pastedText + input.slice(selectionEnd);
    updateInput(side, nextInput, true);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">DEVTOOLS / TEXT</p>
          <h1>Compare text</h1>
        </div>
        <p className="header-note">A private, on-device comparison</p>
      </header>

      <section className="input-grid" aria-label="Comparison inputs">
        <label className="input-panel">
          <span className="panel-heading">Left input</span>
          <textarea
            aria-label="Left input"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            onChange={(event) => updateInput('left', event.target.value)}
            onPaste={(event) => pasteIntoInput(event, 'left')}
            placeholder="Paste or type text here…"
            spellCheck={false}
            value={leftInput}
          />
        </label>
        <label className="input-panel">
          <span className="panel-heading">Right input</span>
          <textarea
            aria-label="Right input"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            onChange={(event) => updateInput('right', event.target.value)}
            onPaste={(event) => pasteIntoInput(event, 'right')}
            placeholder="Paste or type text here…"
            spellCheck={false}
            value={rightInput}
          />
        </label>
      </section>

      <section className="diff-panel" aria-label="Comparison diff">
        <div className="diff-heading">
          <div>
            <p className="eyebrow">RESULT</p>
            <h2>Diff</h2>
          </div>
          {comparison.left.length > 0 && comparison.right.length > 0 && comparison.left !== comparison.right && (
            <span className="change-count">{rows.length} lines shown</span>
          )}
        </div>

        {comparison.left.length === 0 || comparison.right.length === 0 ? (
          <p className="empty-state">Paste or type text in both panes to compare.</p>
        ) : comparison.left === comparison.right ? (
          <p className="empty-state success-state">No differences</p>
        ) : (
          <>
            {lineEndingsDiffer && (
              <p className="line-ending-note">
                Line endings differ: Left has {describeLineEndings(comparison.left)}; Right has{' '}
                {describeLineEndings(comparison.right)}.
              </p>
            )}
            <div className="diff-columns">
              <div className="diff-column">
                <h3>Left</h3>
                <pre>{rows.map((row) => row.left).join('\n')}</pre>
              </div>
              <div className="diff-column">
                <h3>Right</h3>
                <pre>{rows.map((row) => row.right).join('\n')}</pre>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default App;
