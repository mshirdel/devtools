import { diffLines } from 'diff';
import { useMemo, useState } from 'react';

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
  const rows = useMemo(() => rowsForDiff(leftInput, rightInput), [leftInput, rightInput]);
  const lineEndingsDiffer = lineEndingSignature(leftInput) !== lineEndingSignature(rightInput);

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
            onChange={(event) => setLeftInput(event.target.value)}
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
            onChange={(event) => setRightInput(event.target.value)}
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
          {leftInput.length > 0 && rightInput.length > 0 && leftInput !== rightInput && (
            <span className="change-count">{rows.length} lines shown</span>
          )}
        </div>

        {leftInput.length === 0 || rightInput.length === 0 ? (
          <p className="empty-state">Paste or type text in both panes to compare.</p>
        ) : leftInput === rightInput ? (
          <p className="empty-state success-state">No differences</p>
        ) : (
          <>
            {lineEndingsDiffer && (
              <p className="line-ending-note">
                Line endings differ: Left has {describeLineEndings(leftInput)}; Right has{' '}
                {describeLineEndings(rightInput)}.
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
