# 01: Establish the desktop Comparison

**What to build:** A developer can launch the desktop app, enter two Inputs, and see their textual Diff update automatically.

**Blocked by:** None (can start immediately)

Status: resolved

- [x] The app is built with Tauri 2, Rust, and React and can be launched on macOS, Linux, and Windows.
- [x] The main view places two editable, pasteable Input panes side by side and the Diff beneath them.
- [x] The Diff compares the Inputs as text and updates automatically when either Input changes.
- [x] The Diff area prompts the user until both Inputs contain text.
- [x] Identical Inputs produce a clear “No differences” state.
- [x] Inputs exist only in the current app session and are not sent over the network.
- [x] User-facing behavior is covered through the rendered Comparison flow, and desktop build-and-launch checks cover all three target platforms.
