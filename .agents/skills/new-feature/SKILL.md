---
name: new-feature
description: Plan a tsu-stack feature with the developer, then implement it after confirmation. Use when the developer explicitly invokes $new-feature.
---

# Develop a feature

## 1. Inspect the repository

Read [AGENTS.md](../../../AGENTS.md) and the relevant guides under `.agents/`. Inspect the affected pages, features, and packages. Find existing components, APIs, utilities, tests, and narrow validation commands you can reuse. Limit discovery to the requested feature. Resolve repository facts before asking the developer about decisions that depend on them.

## 2. Settle feature decisions

Load and follow the installed [grilling skill](../grilling/SKILL.md) for the design tree and rounds of numbered questions. Ask for decisions that affect the feature, such as scope, user behavior, loading and error states, data ownership, API contracts, permissions, or integration with existing features. Use repository evidence to recommend an answer. Handle routine implementation choices yourself and avoid redundant investigation.

## 3. Confirm the plan

Summarize the agreed behavior, implementation boundaries, constraints, and open risks. Wait for the developer to confirm the summary before writing code. For a discovery-only request, stop after the summary.

## 4. Implement and verify

Use the [project organization guide](../../organization.md) for Feature-Sliced Design and package ownership. Follow the [code comment policy](../../comments.md) when editing source. Reuse existing code where it fits. Build in small vertical slices that connect the affected layers. Keep dependencies, abstractions, and written artifacts proportional to the feature. Follow the [testing guide](../../testing.md) and run the smallest checks that cover the changed behavior and its risks.

## 5. Edit the new prose

Apply [unslop](../unslop/SKILL.md) to new product and UI copy. Preserve the product voice and the action the user needs to take. Use [technical-writing](../technical-writing/SKILL.md) for changed documentation and apply its required unslop pass. Keep edits within the feature's scope.

## 6. Report the result

Summarize what changed, any architectural decisions that affect future work, the checks and their results, and any remaining limitations.
