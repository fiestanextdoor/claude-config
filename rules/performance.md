# Performance Optimization

## Context Window Management

Avoid the last 20% of the context window for:
- Large-scale refactoring
- Feature implementation spanning multiple files
- Debugging complex interactions

These stay fine late in a session:
- Single-file edits
- Independent utility creation
- Documentation updates
- Simple bug fixes

## Deep Reasoning Tasks

For architectural decisions and hard analysis: plan first, use multiple critique
rounds, and split roles across sub-agents for diverse perspectives.
