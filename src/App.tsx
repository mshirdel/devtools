import { createTwoFilesPatch, diffChars, diffLines } from 'diff';
import { type ClipboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import hljs from 'highlight.js/lib/core';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import css from 'highlight.js/lib/languages/css';
import go from 'highlight.js/lib/languages/go';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import rust from 'highlight.js/lib/languages/rust';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

const formats = [
  { value: 'plaintext', label: 'Plain text' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'javascript', label: 'JavaScript/TypeScript' },
  { value: 'rust', label: 'Rust' },
  { value: 'python', label: 'Python' },
  { value: 'go', label: 'Go' },
  { value: 'java', label: 'Java' },
  { value: 'c', label: 'C' },
  { value: 'cpp', label: 'C++' },
  { value: 'sql', label: 'SQL' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
] as const;

type Format = (typeof formats)[number]['value'];

for (const [name, grammar] of Object.entries({
  c,
  cpp,
  css,
  go,
  java,
  javascript,
  json,
  markdown,
  python,
  rust,
  sql,
  typescript,
  xml,
  html: xml,
  yaml,
})) {
  hljs.registerLanguage(name, grammar);
}

function InputPane({
  side,
  value,
  onChange,
  onPaste,
  format,
  onFormatChange,
}: {
  side: 'Left' | 'Right';
  value: string;
  onChange: (value: string) => void;
  onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => void;
  format: Format;
  onFormatChange: (format: Format) => void;
}) {
  const previewRef = useRef<HTMLPreElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const result = useMemo(() => {
    if (format === 'plaintext' || value.length === 0) {
      return { html: undefined, invalid: false };
    }

    try {
      if (format === 'json') {
        JSON.parse(value);
      }
      const highlighted = hljs.highlight(value, { language: format, ignoreIllegals: false });
      return { html: highlighted.illegal ? undefined : highlighted.value, invalid: highlighted.illegal };
    } catch {
      return { html: undefined, invalid: true };
    }
  }, [format, value]);

  return (
    <div className="input-panel">
      <div className="input-panel-heading">
        <label className="panel-heading" htmlFor={`${side.toLowerCase()}-input`}>
          {side} input
        </label>
        <div className="format-control">
          <label htmlFor={`${side.toLowerCase()}-format`}>Format</label>
          <select
            aria-label={`${side} format`}
            id={`${side.toLowerCase()}-format`}
            onChange={(event) => onFormatChange(event.target.value as Format)}
            value={format}
          >
            {formats.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="input-editor">
        <div aria-label={`${side} input line numbers`} className="input-line-numbers" ref={lineNumbersRef}>
          {value.split('\n').map((_, index) => <span key={index}>{index + 1}</span>)}
        </div>
        <pre ref={previewRef} aria-label={`${side} input syntax`} className="syntax-preview">
          {result.html === undefined ? (
            value
          ) : (
            <code className="hljs" dangerouslySetInnerHTML={{ __html: result.html }} />
          )}
        </pre>
        <textarea
          id={`${side.toLowerCase()}-input`}
          aria-label={`${side} input`}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          onChange={(event) => onChange(event.target.value)}
          onPaste={onPaste}
          onScroll={(event) => {
            if (previewRef.current) {
              previewRef.current.scrollTop = event.currentTarget.scrollTop;
              previewRef.current.scrollLeft = event.currentTarget.scrollLeft;
            }
            if (lineNumbersRef.current) {
              lineNumbersRef.current.scrollTop = event.currentTarget.scrollTop;
            }
          }}
          placeholder="Paste or type text here…"
          spellCheck={false}
          value={value}
          wrap="off"
        />
      </div>
      {result.invalid && (
        <p className="format-fallback" role="status">
          Invalid {formats.find((item) => item.value === format)?.label}; showing plain text.
        </p>
      )}
    </div>
  );
}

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
    const sharedCharacters = diffChars(left, right)
      .filter((part) => !part.added && !part.removed)
      .reduce((length, part) => length + part.value.trim().length, 0);
    const hasSharedText = sharedCharacters >= Math.max(left.trim().length, right.trim().length) * 0.6;
    if (hasSharedText && sharedCharacters > 0) rows.push({ left, right, change: 'changed' });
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
  const parts = diffChars(left, right);
  return <>{parts.map((part, index) => {
    const changed = side === 'left' ? part.removed : part.added;
    if (part.added || part.removed) return changed ? <mark className="diff-character-change" key={index}>{part.value}</mark> : null;
    return <span key={index}>{part.value}</span>;
  })}</>;
}

function App() {
  const [leftInput, setLeftInput] = useState('');
  const [rightInput, setRightInput] = useState('');
  const [comparison, setComparison] = useState({ left: '', right: '' });
  const comparisonTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [copyStatus, setCopyStatus] = useState('');
  const [leftFormat, setLeftFormat] = useState<Format>('plaintext');
  const [rightFormat, setRightFormat] = useState<Format>('plaintext');
  const rows = useMemo(() => rowsForDiff(comparison.left, comparison.right), [comparison]);
  const lineEndingsDiffer = lineEndingSignature(comparison.left) !== lineEndingSignature(comparison.right);
  const leftDiffRef = useRef<HTMLDivElement>(null);
  const rightDiffRef = useRef<HTMLDivElement>(null);
  const syncingScroll = useRef(false);
  useEffect(() => () => {
    if (comparisonTimer.current !== null) clearTimeout(comparisonTimer.current);
  }, []);

  function updateInput(side: 'left' | 'right', value: string, immediate = false) {
    const next = {
      left: side === 'left' ? value : leftInput,
      right: side === 'right' ? value : rightInput,
    };
    (side === 'left' ? setLeftInput : setRightInput)(value);
    if (comparisonTimer.current !== null) clearTimeout(comparisonTimer.current);
    if (immediate) {
      comparisonTimer.current = null;
      setComparison(next);
      return;
    }
    comparisonTimer.current = setTimeout(() => setComparison(next), 300);
  }

  function pasteIntoInput(side: 'left' | 'right', event: ClipboardEvent<HTMLTextAreaElement>) {
    const pastedText = event.clipboardData.getData('text');
    if (pastedText.length === 0) return;
    event.preventDefault();
    const input = side === 'left' ? leftInput : rightInput;
    const { selectionStart, selectionEnd } = event.currentTarget;
    updateInput(side, input.slice(0, selectionStart) + pastedText + input.slice(selectionEnd), true);
  }
  const syncScroll = (side: 'left' | 'right') => (event: React.UIEvent<HTMLDivElement>) => {
    if (syncingScroll.current) return;
    syncingScroll.current = true;
    const other = side === 'left' ? rightDiffRef.current : leftDiffRef.current;
    if (other) { other.scrollTop = event.currentTarget.scrollTop; other.scrollLeft = event.currentTarget.scrollLeft; }
    requestAnimationFrame(() => { syncingScroll.current = false; });
  };
  const swapInputs = () => {
    if (comparisonTimer.current !== null) clearTimeout(comparisonTimer.current);
    comparisonTimer.current = null;
    setLeftInput(rightInput);
    setRightInput(leftInput);
    setComparison({ left: rightInput, right: leftInput });
    setLeftFormat(rightFormat);
    setRightFormat(leftFormat);
  };
  const clearInputs = () => {
    if (comparisonTimer.current !== null) clearTimeout(comparisonTimer.current);
    comparisonTimer.current = null;
    setLeftInput('');
    setRightInput('');
    setComparison({ left: '', right: '' });
    setCopyStatus('');
  };
  const copyDiff = async () => {
    if (comparisonTimer.current !== null) clearTimeout(comparisonTimer.current);
    comparisonTimer.current = null;
    setComparison({ left: leftInput, right: rightInput });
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
        <InputPane
          side="Left"
          value={leftInput}
          onChange={(value) => updateInput('left', value)}
          onPaste={(event) => pasteIntoInput('left', event)}
          format={leftFormat}
          onFormatChange={setLeftFormat}
        />
        <InputPane
          side="Right"
          value={rightInput}
          onChange={(value) => updateInput('right', value)}
          onPaste={(event) => pasteIntoInput('right', event)}
          format={rightFormat}
          onFormatChange={setRightFormat}
        />
      </section>

      <section className="diff-panel" aria-label="Comparison diff">
        <div className="diff-heading">
          <div><p className="eyebrow">RESULT</p><h2>Diff</h2></div>
          {comparison.left.length > 0 && comparison.right.length > 0 && comparison.left !== comparison.right && <span className="change-count">{rows.length} lines shown</span>}
        </div>
        {comparison.left.length === 0 || comparison.right.length === 0 ? <p className="empty-state">Paste or type text in both panes to compare.</p> : comparison.left === comparison.right ? <p className="empty-state success-state">No differences</p> : <>
          {lineEndingsDiffer && <p className="line-ending-note">Line endings differ: Left has {describeLineEndings(comparison.left)}; Right has {describeLineEndings(comparison.right)}.</p>}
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
