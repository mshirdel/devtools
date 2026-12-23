# 02: Select Formats and color Inputs

**What to build:** A developer can choose how each Input is syntax colored without changing the textual Comparison.

**Blocked by:** 01: Establish the desktop Comparison

**Status:** ready-for-agent

- [ ] Each Input has an independent Format selector.
- [ ] Both selectors default to Plain text.
- [ ] The available Formats are Plain text, JSON, YAML, Markdown, JavaScript/TypeScript, Rust, Python, Go, Java, C, C++, SQL, HTML, and CSS.
- [ ] Changing a Format affects syntax coloring only; it does not parse, normalize, or otherwise change the Comparison.
- [ ] Text that is invalid for its selected Format remains comparable and falls back to plain text coloring.
- [ ] The behavior is verified through the rendered Comparison flow, including different Formats selected for each Input and invalid-format text.
