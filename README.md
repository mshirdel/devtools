# Devtools

Devtools is a desktop toolbox for everyday developer tasks. The first tool is a local text comparison app built with Tauri 2, Rust, React, and TypeScript.

## Requirements

- Node.js 22 or later
- Rust stable
- Tauri's desktop prerequisites for your operating system

For Linux, Tauri requires WebKitGTK 4.1 and the GTK development libraries. See the [Tauri prerequisites guide](https://v2.tauri.app/start/prerequisites/) for the full list for macOS, Linux, and Windows.

## Run in development

Install the JavaScript dependencies once, then start the desktop app:

```bash
npm install
npm run tauri -- dev
```

## Verify the app

Run the rendered UI tests and production frontend build:

```bash
npm test
npm run build
```

Build the native desktop executable without creating an installer bundle:

```bash
npm run tauri -- build --no-bundle
```

The built executable is written under `src-tauri/target/release/`.

## Current comparison behavior

- Enter text in both panes to see a live side-by-side comparison.
- Inputs stay in memory for the current app session and are not sent over the network.
- When line endings differ, the Diff reports the line-ending type and position on each side.
- Format selection, detailed line and character highlighting, and copy or swap actions are planned in later tickets. Loading files is out of scope for the initial tool.
