Status: ready-for-agent

# Text Diff Tool

## Problem Statement

Developers often need to compare two pieces of text while working across code, configuration, markup, and query languages. They need a quick desktop tool where they can paste both Inputs, understand exactly what changed, and copy the result without creating or saving files.

## Solution

Build a cross-platform desktop Comparison tool using Tauri 2, Rust, and React. The user provides two Inputs in separate panes and chooses a Format for each. The app compares the exact text regardless of Format; Format controls syntax coloring only. The Diff appears side by side beneath the Inputs, with line-level and character-level changes highlighted.

The initial version supports pasted or typed text only. It keeps Inputs in the current app session, performs comparisons entirely on-device, and provides actions to swap or clear Inputs and copy the Diff as unified diff text.

## User Stories

1. As a developer, I want to paste text into a left Input, so that I can compare it with another version.
2. As a developer, I want to paste text into a right Input, so that I can compare it with the original.
3. As a developer, I want to type or edit either Input, so that I can make small changes without leaving the tool.
4. As a developer, I want to choose a Format for the left Input, so that its syntax is easier to read.
5. As a developer, I want to choose a Format for the right Input independently, so that Inputs written in different languages can be compared.
6. As a developer, I want each Format selector to start at Plain text, so that the app does not guess how my text should be colored.
7. As a developer, I want to select Plain text, JSON, YAML, Markdown, JavaScript/TypeScript, Rust, Python, Go, Java, C, C++, SQL, HTML, or CSS, so that common text and source formats are available.
8. As a developer, I want the Format choice to affect syntax coloring only, so that the Comparison remains a textual comparison.
9. As a developer, I want invalid text for a selected Format to remain comparable, so that syntax errors do not block my work.
10. As a developer, I want invalid text to fall back to plain text coloring, so that the Input remains readable when syntax coloring cannot be applied.
11. As a developer, I want the Diff to update automatically after I edit either Input, so that I can see the result without pressing a compare button.
12. As a developer, I want a short delay after typing stops before the Comparison refreshes, so that the app avoids unnecessary recalculation while I type.
13. As a developer, I want pasted text to appear in the Diff immediately, so that large paste actions do not wait for the typing delay.
14. As a developer, I want the two Inputs displayed side by side, so that I can inspect both versions at once.
15. As a developer, I want the Diff displayed below the Inputs across the window, so that the result has room to show both sides.
16. As a developer, I want the Diff shown side by side, so that corresponding parts of both Inputs are easy to compare.
17. As a developer, I want changed lines highlighted, so that I can locate differences quickly.
18. As a developer, I want added and removed lines distinguished with conventional green and red colors, so that change types are recognizable.
19. As a developer, I want plus and minus markers alongside color highlighting, so that additions and removals remain distinguishable without relying on color alone.
20. As a developer, I want specific changed characters highlighted within changed lines, so that I can see the precise edits.
21. As a developer, I want unchanged lines visible between changes, so that I have context for each difference.
22. As a developer, I want all lines visible in the initial version, so that I can review the complete Comparison without expanding collapsed sections.
23. As a developer, I want line numbers in both Inputs, so that I can locate relevant lines in longer text.
24. As a developer, I want corresponding Diff panes to scroll together, so that matching locations stay aligned.
25. As a developer, I want long lines to remain unwrapped with horizontal scrolling, so that code layout and line alignment are preserved.
26. As a developer, I want whitespace changes to count as differences, so that the Diff reflects the exact text I supplied.
27. As a developer, I want line-ending differences to count as differences, so that the Comparison preserves exact-text semantics.
28. As a developer, I want moved lines or blocks shown as removals and additions, so that changes remain visible without special move detection.
29. As a developer, I want a prompt shown until both Inputs contain text, so that I know what is needed to start a Comparison.
30. As a developer, I want an explicit “No differences” message when Inputs match, so that an empty Diff is not ambiguous.
31. As a developer, I want to swap the Inputs, so that I can reverse the direction of a Comparison quickly.
32. As a developer, I want to clear both Inputs, so that I can start a fresh Comparison quickly.
33. As a developer, I want to copy the Diff as unified diff text, so that I can use it in another developer tool or share it.
34. As a developer, I want keyboard shortcuts for swapping Inputs, clearing both Inputs, and copying the Diff, so that I can use common actions efficiently.
35. As a developer, I want the app to follow the operating system light or dark theme, so that it fits my desktop environment.
36. As a developer, I want Inputs kept only for the current app session, so that text is not saved automatically.
37. As a developer, I want the Comparison performed entirely on-device, so that pasted text is not sent over the network.
38. As a macOS developer, I want to use the tool as a desktop app, so that I can compare text without depending on a browser workflow.
39. As a Linux developer, I want to use the tool as a desktop app, so that I can compare text in my development environment.
40. As a Windows developer, I want to use the tool as a desktop app, so that I can compare text in my development environment.

## Implementation Decisions

- Build the desktop app with Tauri 2, Rust, and React.
- Target macOS, Linux, and Windows.
- Treat each body of pasted or typed text as an Input in a Comparison. Do not load or save files in this first version.
- Give each Input an independent Format selector. The initial choices are Plain text, JSON, YAML, Markdown, JavaScript/TypeScript, Rust, Python, Go, Java, C, C++, SQL, HTML, and CSS. Both selectors default to Plain text.
- Use Format only for syntax coloring. Compare Inputs as exact text, including whitespace and line endings; do not parse or normalize their language-specific meaning.
- Keep the Diff available when selected-format syntax is invalid, falling back to plain text coloring for that Input.
- Show the two Input panes side by side and the side-by-side Diff beneath them.
- Highlight changed, added, and removed lines, plus character-level changes within changed lines. Use red and green alongside minus and plus markers.
- Show unchanged lines and line numbers. Do not collapse unchanged regions in the first version.
- Display moved lines or blocks as removals and additions; do not add special move detection.
- Keep long lines unwrapped and provide horizontal scrolling. Synchronize scrolling between corresponding Diff panes.
- Recalculate automatically after a short pause in typing and immediately after paste.
- Keep Inputs in session memory only and perform the Comparison locally without network transmission.
- Provide Swap inputs, Clear both, and Copy diff actions, with keyboard shortcuts. Copy diff produces unified diff text.
- Follow the operating system theme.

## Testing Decisions

- Tests should verify externally visible behavior through the rendered Comparison flow, not internal implementation details.
- Use one end-to-end UI seam to cover format selection, editing and paste, line and character highlights, empty and identical Inputs, swapping and clearing, copying unified diff text, and keyboard shortcuts.
- Add build-and-launch checks for macOS, Linux, and Windows to verify the desktop app starts on each supported platform.
- There is no existing application code or prior test suite in the repository to reuse. The UI seam and cross-platform checks are proposals for implementation; no tests have been run.

## Out of Scope

- Loading, saving, or exporting Input files.
- Comparing directories or files from disk.
- Editor integrations.
- Format-aware parsing, validation, or semantic Comparison.
- Ignoring whitespace.
- Special detection or display of moved lines and blocks.
- Persisting Inputs between app sessions.
- Sending Inputs to a network service.

## Further Notes

- The domain terms Input, Format, Comparison, and Diff are defined in the project glossary.
- The decision to compare exact text while using Format only for syntax coloring is recorded in the domain ADR.
