---
name: align-agents
description: Audit repository drift across agent guidance, documentation, code, tooling, tests, and CI. Use for repository alignment reviews that need evidence, developer decisions, and approval before reconciliation.
---

# Align agents

Compare what the repository teaches, what it does, and what the developer intends. Discovery and decision rounds are read-only. Edits require approval of the individual resolutions and a separate confirmation of the combined scope.

## Establish the evidence

1. Start fresh from the current checkout. Record the branch, commit, worktree status, and requested scope. Use `git ls-files` to inventory tracked guidance and repository surfaces. Account for relevant worktree changes and follow applicable scoped instructions.
2. Inventory root and nested agent instruction files, `.agents/` and other agent guides, READMEs, architecture decisions, and technical and package docs. Follow actionable claims to their owners in source, manifests, configuration, scripts, tests, and CI. Check relevant recent commits or diffs when they explain a change. Scan for repeated patterns and inspect representative implementations. Exclude dependencies, generated outputs, and vendored code unless directly relevant.
3. Cite exact `path:line` locations for the instruction or expectation and the corresponding behavior. Identify what is documented, what is enforced, what is observed, and what remains unverified. Use the smallest safe, read-only check when source alone leaves an important fact uncertain.
4. Establish intent from applicable policies, explicit developer decisions, architecture records, executable constraints, and relevant history. Documentation and common implementation patterns are evidence. Resolve contradictions through the decision rounds when the evidence leaves intent open.

Keep one coordinator. Parallelize independent read-only inspection when worthwhile and authorized. Retain concise evidence in the conversation and create a persistent report only on request.

## Classify and prioritize

- **Documentation drift** — a documented command, behavior, architecture, or API differs from what runs.
- **Implementation drift** — code or tooling breaks an established convention.
- **Agent-guideline drift** — agent instructions are stale, contradictory, or materially redundant.
- **Convention drift** — a repeated change in practice conflicts with the convention still taught.
- **Missing guidance** — an established, meaningful practice lacks discoverable guidance.
- **Unclear intent** — the discrepancy is evidenced and the intended behavior remains open. Mark it as uncertain and keep it out of confirmed totals.

Combine observations that share a root cause. Skip isolated styling preferences. Rank confirmed findings by impact, likelihood, scope, and recurrence.

- **P0** — a security vulnerability, data-loss risk, severe architectural violation, or broken critical workflow.
- **P1** — a significant discrepancy likely to misdirect agents or cause repeated errors or widespread inconsistency.
- **P2** — a local discrepancy likely to cause confusion or a future defect.
- **P3** — a minor, low-impact inaccuracy.

Sort by priority, then by evidence path and line. Keep finding IDs stable throughout the run. For findings that could change agent guidance, use the [guidance editing criteria](references/agent-guidance.md). Leave guides alone when no finding calls for a change.

## Ask in decision rounds

Identify prerequisites for each decision. Ask every independent question whose prerequisites are settled in the current round, highest priority first. Hold dependent questions for later. For example, settle whether a convention still applies before asking whether its documented exceptions should change.

Use this format, scaling the detail to the finding.

```markdown
❓ **Q1 - [P1] [Implementation drift] Enforce the established package boundary?**

Describe the discrepancy in one or two sentences.

**Evidence:**
- `path:line` — established convention.
- `path:line` — observed implementation or enforcement.

**Impact:** State the concrete consequence.

**Proposed solution:** Name the correction and the affected files or areas.

**Considerations:** Include material trade-offs, prerequisites, compatibility, or migration effects.

➡️ **Recommended answer:** Yes — apply the proposed correction.

---
```

Make every question answerable with **Yes** to accept its recommendation. Options include changing guidance, changing implementation, changing both, establishing a convention, recording an exception, and explicitly leaving a discrepancy alone. Ask only for decisions the repository cannot settle. Gather and check facts yourself, including when the developer challenges a finding.

Wait for the developer after each round. Record approvals, rejections, deferrals, alternatives, and requests for more evidence. Silence leaves a decision pending. Recompute which questions are ready after every response. When there is no meaningful drift to report, summarize the inspected scope and any evidence gaps.

## Confirm, reconcile, and verify

When the decision rounds are complete, summarize approved, rejected, deferred, and unresolved findings. State the files or areas proposed for reconciliation and get explicit confirmation of that combined scope before editing. Keep unresolved findings outside the scope. If an edit reveals a new architectural decision, return to the rounds and reconfirm the revised scope.

Apply only the confirmed resolutions. Preserve unrelated work, intentional exceptions, and existing operational approval requirements. Use targeted link, consistency, and formatting checks for documentation. For code or tooling changes, follow the repository's risk-based verification policy. Review the resulting diff for approved scope, agreement between guidance and implementation, scoped instructions that still compose correctly, and valid references.

Close with confirmed counts by priority, resolved and outstanding decisions, files changed, checks and results, and remaining risks or verification gaps.

Inspired by [Lauren Tan's pstack maintenance workflow](https://github.com/lgs/lauren-plugins/blob/main/pstack/skills/maintain-verification-skill/SKILL.md) and [Matt Pocock's grilling skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md).
