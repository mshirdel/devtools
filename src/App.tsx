import { createTwoFilesPatch, diffLines, diffWordsWithSpace } from 'diff';
import { useMemo, useRef, useState } from 'react';

type LineChange = 'same' | 'added' | 'removed' | 'changed';
type DiffRow = { left: string; right: string; change: LineChange };

function linesIn(value: string): string[] {
  return value.match(/[^\n]*\n|[^\n]+$/g) ?? [];
}

function pairChangedLines(removed: string[], added: string[]): DiffRow[] {
  const rows: DiffRow[] = [];
  const count = Math.min(removed.length, added.length);
  for (let index = 0; index < count; index += 1) {
    const left = removed[index];
    const right = added[index];
    const hasSharedText = diffWordsWithSpace(left, right).some((part) => !part.added && !part.removed && part.value.trim().length > 0);
    if (hasSharedText) rows.push({ left, right, change: 'changed' });
    else {
      rows.push({ left, right: '', change: 'removed' });
      rows.push({ left: '', right, change: 'added' });
    }
  }
  rows.push(...removed.slice(count).map((left) => ({ left, right: '', change: 'removed' as const })));
  rows.push(...added.slice(count).map((right) => ({ left: '', right, change: 'added' as const })));
  return rows;
}

function rowsForDiff(leftInput: string, rightInput: string): DiffRow[] {
  const rows: DiffRow[] = [];
  let removed: string[] = [];
  let added: string[] = [];
  const flushChanges = () => {
    rows.push(...pairChangedLines(removed, added));
    removed = [];
    added = [];
  };

  for (const part of diffLines(leftInput, rightInput)) {
    const lines = linesIn(part.value);
    if (part.removed) removed.push(...lines);
    else if (part.added) added.push(...lines);
    else {
      flushChanges();
      rows.push(...lines.map((line) => ({ left: line, right: line, change: 'same' as const })));
    }
  }
  flushChanges();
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
  if (lineEndings.length === 0) return 'none';
  return lineEndings.map((lineEnding, index) => {
    const name = lineEnding === '\r\n' ? 'CRLF' : lineEnding === '\r' ? 'CR' : 'LF';
    return `line ${index + 1} ${name}`;
  }).join(', ');
}

function ChangedText({ left, right, side }: { left: string; right: string; side: 'left' | 'right' }) {
  const parts = diffWordsWithSpace(left, right);
  return <>{parts.map((part, index) => {
    const changed = side === 'left' ? part.removed : part.added;
    if (part.added || part.removed) return changed ? <mark className="diff-character-change" key={index}>{part.value}</mark> : null;
    return <span key={index}>{part.value}</span>;
  })}</>;
}

function App() {
  const [leftInput, setLeftInput] = useState('');
  const [rightInput, setRightInput] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const rows = useMemo(() => rowsForDiff(leftInput, rightInput), [leftInput, rightInput]);
  const lineEndingsDiffer = lineEndingSignature(leftInput) !== lineEndingSignature(rightInput);
  const leftDiffRef = useRef<HTMLDivElement>(null);
  const rightDiffRef = useRef<HTMLDivElement>(null);
  const syncingScroll = useRef(false);
  const syncScroll = (side: 'left' | 'right') => (event: React.UIEvent<HTMLDivElement>) => {
    if (syncingScroll.current) return;
    syncingScroll.current = true;
    const other = side === 'left' ? rightDiffRef.current : leftDiffRef.current;
    if (other) { other.scrollTop = event.currentTarget.scrollTop; other.scrollLeft = event.currentTarget.scrollLeft; }
    requestAnimationFrame(() => { syncingScroll.current = false; });
  };
  const swapInputs = () => {
    setLeftInput(rightInput);
    setRightInput(leftInput);
  };
  const clearInputs = () => {
    setLeftInput('');
    setRightInput('');
    setCopyStatus('');
  };
  const copyDiff = async () => {
    const unifiedDiff = createTwoFilesPatch('left', 'right', leftInput, rightInput);
    try {
      await navigator.clipboard.writeText(unifiedDiff);
      setCopyStatus('Diff copied');
    } catch {
      setCopyStatus('Could not copy diff');
    }
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!(event.metaKey || event.ctrlKey) || !event.shiftKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'x') swapInputs();
    else if (key === 'backspace') clearInputs();
    else if (key === 'c') void copyDiff();
    else return;
    event.preventDefault();
  };

  return (
    <main className="app-shell" onKeyDown={handleKeyDown}>
      <header className="app-header">
        <div><p className="eyebrow">DEVTOOLS / TEXT</p><h1>Compare text</h1></div>
        <div className="header-actions">
          <button onClick={swapInputs} title="Swap inputs (Ctrl/⌘+Shift+X)" type="button">Swap inputs</button>
          <button onClick={clearInputs} title="Clear both (Ctrl/⌘+Shift+Backspace)" type="button">Clear both</button>
          <button onClick={() => void copyDiff()} title="Copy diff (Ctrl/⌘+Shift+C)" type="button">Copy diff</button>
          <p className="header-note">A private, on-device comparison</p>
        </div>
      </header>

      <section className="input-grid" aria-label="Comparison inputs">
        <label className="input-panel">
          <span className="panel-heading">Left input</span>
          <div className="input-editor">
            <div aria-label="Left input line numbers" className="input-line-numbers">{leftInput.split('\n').map((_, index) => <span key={index}>{index + 1}</span>)}</div>
            <textarea aria-label="Left input" autoCapitalize="off" autoComplete="off" autoCorrect="off" onChange={(event) => setLeftInput(event.target.value)} placeholder="Paste or type text here…" spellCheck={false} value={leftInput} />
          </div>
        </label>
        <label className="input-panel">
          <span className="panel-heading">Right input</span>
          <div className="input-editor">
            <div aria-label="Right input line numbers" className="input-line-numbers">{rightInput.split('\n').map((_, index) => <span key={index}>{index + 1}</span>)}</div>
            <textarea aria-label="Right input" autoCapitalize="off" autoComplete="off" autoCorrect="off" onChange={(event) => setRightInput(event.target.value)} placeholder="Paste or type text here…" spellCheck={false} value={rightInput} />
          </div>
        </label>
      </section>

      <section className="diff-panel" aria-label="Comparison diff">
        <div className="diff-heading">
          <div><p className="eyebrow">RESULT</p><h2>Diff</h2></div>
          {leftInput.length > 0 && rightInput.length > 0 && leftInput !== rightInput && <span className="change-count">{rows.length} lines shown</span>}
        </div>
        {leftInput.length === 0 || rightInput.length === 0 ? <p className="empty-state">Paste or type text in both panes to compare.</p> : leftInput === rightInput ? <p className="empty-state success-state">No differences</p> : <>
          {lineEndingsDiffer && <p className="line-ending-note">Line endings differ: Left has {describeLineEndings(leftInput)}; Right has {describeLineEndings(rightInput)}.</p>}
          <div className="diff-columns">
            {(['left', 'right'] as const).map((side) => <div className="diff-column" key={side}>
              <h3>{side}</h3>
              <div aria-label={`Diff ${side} pane`} className="diff-scroll" onScroll={syncScroll(side)} ref={side === 'left' ? leftDiffRef : rightDiffRef} role="region" tabIndex={0}>
                <pre>{rows.map((row, index) => {
                  const value = row[side];
                  const status = side === 'left' ? row.change === 'added' ? 'empty' : row.change === 'changed' ? 'removed' : row.change : row.change === 'removed' ? 'empty' : row.change === 'changed' ? 'added' : row.change;
                  const marker = status === 'added' ? '+' : status === 'removed' ? '−' : ' ';
                  return <span className={`diff-line diff-line-${status}`} key={index}><span className="diff-marker" aria-hidden="true">{marker}</span>{row.change === 'changed' ? <ChangedText left={row.left} right={row.right} side={side} /> : value}</span>;
                })}</pre>
              </div>
            </div>)}
          </div>
        </>}
      </section>
      {copyStatus && <p aria-live="polite" className="action-status" role="status">{copyStatus}</p>}
    </main>
  );
}

export default App;
