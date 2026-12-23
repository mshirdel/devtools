import { diffLines } from 'diff';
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
import { useMemo, useRef, useState } from 'react';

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
  yaml,
})) {
  hljs.registerLanguage(name, grammar);
}

function InputPane({
  side,
  value,
  onChange,
  format,
  onFormatChange,
}: {
  side: 'Left' | 'Right';
  value: string;
  onChange: (value: string) => void;
  format: Format;
  onFormatChange: (format: Format) => void;
}) {
  const previewRef = useRef<HTMLPreElement>(null);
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
          onScroll={(event) => {
            if (previewRef.current) {
              previewRef.current.scrollTop = event.currentTarget.scrollTop;
              previewRef.current.scrollLeft = event.currentTarget.scrollLeft;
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
  const [leftFormat, setLeftFormat] = useState<Format>('plaintext');
  const [rightFormat, setRightFormat] = useState<Format>('plaintext');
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
        <InputPane
          side="Left"
          value={leftInput}
          onChange={setLeftInput}
          format={leftFormat}
          onFormatChange={setLeftFormat}
        />
        <InputPane
          side="Right"
          value={rightInput}
          onChange={setRightInput}
          format={rightFormat}
          onFormatChange={setRightFormat}
        />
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
