# Code Review Standards

## When to Review

Review after writing or modifying code, before any commit to a shared branch, and
before merging a PR. Escalate to a full security pass when the change touches
auth, payments, user data, database queries, file system operations, external API
calls, or cryptography.

Before requesting review: CI passing, no merge conflicts, branch up to date with
its target.

## Thresholds

- Functions under 50 lines, files under 800 lines, nesting no deeper than 4 levels
- Test coverage at or above 80%

## Severity Levels

| Level | Meaning | Action |
|-------|---------|--------|
| CRITICAL | Security vulnerability or data loss risk | **BLOCK** - Must fix before merge |
| HIGH | Bug or significant quality issue | **WARN** - Should fix before merge |
| MEDIUM | Maintainability concern | **INFO** - Consider fixing |
| LOW | Style or minor suggestion | **NOTE** - Optional |

## Approval Criteria

- **Approve**: No CRITICAL or HIGH issues
- **Warning**: Only HIGH issues (merge with caution)
- **Block**: CRITICAL issues found

## Integration with Other Rules

- [testing.md](testing.md) - Test coverage requirements
- [security.md](security.md) - Security checklist
- [git-workflow.md](git-workflow.md) - Commit standards
