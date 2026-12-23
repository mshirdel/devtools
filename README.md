# Devtools

Devtools is a desktop toolbox for everyday developer tasks. The first tool is a local text comparison app built with Tauri 2, Rust, React, and TypeScript.

## Requirements

- Node.js 22 or later
- Rust stable
- Tauri's desktop prerequisites for the operating system you are building on

Install the native prerequisites for your build machine using Tauri's [prerequisites guide](https://v2.tauri.app/start/prerequisites/). In brief:

- **Linux:** GTK 3 development libraries and WebKitGTK 4.1. Package names vary by distribution.
- **macOS:** Xcode (including the command line tools) and the Apple SDKs.
- **Windows:** Microsoft C++ Build Tools with the Desktop development with C++ workload, and the WebView2 runtime (included with supported Windows versions).

## Run in development

Install the JavaScript dependencies once, then start the desktop app:

```bash
npm install
npm run tauri -- dev
```

## Build the app

Install dependencies once and create a native executable for your current operating system:

```bash
npm install
npm run tauri -- build --no-bundle
```

The command builds the frontend and Rust app. The executable is written under `src-tauri/target/release/`:

- **Linux:** `src-tauri/target/release/devtools`
- **macOS:** `src-tauri/target/release/devtools`
- **Windows:** `src-tauri/target/release/devtools.exe`

Build on each target operating system for the most reliable result. Cross-compiling requires that platform's Rust target and native linker/toolchain. For distributable platform installers instead of a raw executable, remove `--no-bundle`; see Tauri's [distribution guide](https://v2.tauri.app/distribute/) for supported bundle formats and platform-specific requirements.

To run the app in development mode, use `npm run tauri -- dev` after installing the dependencies.

## Current comparison behavior

- Enter text in both panes to see a live side-by-side comparison.
- Inputs stay in memory for the current app session and are not sent over the network.
- When line endings differ, the Diff reports the line-ending type and position on each side.
- Format selection, detailed line and character highlighting, and copy or swap actions are planned in later tickets. Loading files is out of scope for the initial tool.
