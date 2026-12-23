# 03: Inspect exact textual differences

**What to build:** A developer can inspect the precise differences between Inputs while keeping surrounding context visible.

**Blocked by:** 01: Establish the desktop Comparison

Status: resolved

- [x] The Diff shows both sides next to each other and keeps unchanged lines visible.
- [x] Added, removed, and changed lines are highlighted; specific changed characters are highlighted within changed lines.
- [x] Added and removed lines use conventional green and red colors and `+` and `−` markers, so the meaning is not conveyed by color alone.
- [x] Input panes show line numbers.
- [x] Corresponding Diff panes scroll together.
- [x] Long lines stay unwrapped and can be viewed with horizontal scrolling.
- [x] Whitespace and line-ending changes count as differences.
- [x] Moved lines and blocks appear as removals and additions, without special move detection.
- [x] The behavior is verified through the rendered Comparison flow with representative additions, removals, character edits, whitespace changes, and moved lines.
