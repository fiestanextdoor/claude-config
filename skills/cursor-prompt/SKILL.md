---
name: cursor-prompt
description: Use when generating a structured Cursor IDE prompt from the current conversation context, plan, or a specific topic. Triggered by /cursor-prompt or /cursor-prompt {context}.
---

# cursor-prompt

## Overview

Converts the current session context (plan, open files, discussion) into a structured, self-contained, copy-pasteable Cursor IDE prompt.

## When to Use

- After planning a fix and wanting to implement it in Cursor instead of here
- Handing off a task to Cursor with full context baked in
- /cursor-prompt — derive from current session (plan, open files, recent discussion)
- /cursor-prompt {topic} — focus on a specific topic or task from the session

## How to Generate

1. If a plan file exists for this session, read it first
2. Pull open IDE files from the session context
3. Pull project constraints from CLAUDE.md (BEM, no em dashes, compile SCSS, FTP deploy)
4. If a context arg was provided, focus only on that topic
5. Output a single fenced code block — nothing outside it

## Output Template

```
## Task
[one-line summary of what needs to be done]

## Files to edit
- /absolute/path/to/file.js
- /absolute/path/to/file.scss

## Problem
[root cause, 2-4 sentences — no em dashes]

## Changes

### filename.js
1. [exact change, what and where]
2. [exact change]

### filename.scss
1. [exact change]

## Constraints
- BEM class naming
- No em dashes in any comments or strings
- Compile SCSS to assets/css/main.css before deploying
- [any other rules relevant to the project from CLAUDE.md or memory]

## Verification
1. [step to confirm the fix works]
2. [edge case to test]
```

## Rules

- Always use absolute file paths — never relative
- Constraints section must always include the CLAUDE.md rules relevant to the files being edited
- The output block must be fully self-contained — Cursor has no session context
- Never include internal session notes, plan metadata, or Claude thinking in the output
- If multiple approaches were discussed, pick the recommended one and include only that

## Delivery

After generating the output block:
1. Use the Write tool to save the prompt content (the text inside the fenced block, without the backticks) to `/Users/joep/.claude/cursor-prompt-last.md`
2. Run via Bash: `pbcopy < /Users/joep/.claude/cursor-prompt-last.md`
3. Add a single line after the block: `> Copied to clipboard — paste into Cursor with Cmd+V. Saved to ~/.claude/cursor-prompt-last.md`
