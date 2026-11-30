# Agent guidance editing criteria

Use these criteria when the developer requests guidance optimization or an evidenced finding calls for a change to agent instructions. Keep the existing guide and its placement when readability is the only difference. Apply edits through the skill's decision and confirmation process.

## Decide from the evidence

Choose the smallest action that resolves each finding. For each proposed change, name the affected instruction, its intended behavior, and where an agent will learn or enforce it afterward.

| Action              | Use when                                                                                                                                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keep                | The instruction is accurate, actionable, discoverable at the right scope, and serves a distinct purpose. This is the default.                                                                                                           |
| Correct             | A verified command, capability, or convention is misstated and the intended behavior is established.                                                                                                                                    |
| Move or consolidate | A valid rule is loaded outside its useful scope or maintained in more than one place. Prefer the existing guide whose responsibility matches the rule. Replace repeated instructions with a link when callers still need a route to it. |
| Trim                | A passage is obsolete, duplicated by an authoritative instruction that agents can find, or too generic to change behavior. Identify what covers any remaining obligation before removing it.                                            |
| Expand              | A verified convention, exception, or operational constraint is missing or too ambiguous to apply reliably. Add the smallest actionable instruction and any example needed to make it usable.                                            |

For competing instructions, cite both and ask which policy should govern. For uncertain placement between equally suitable guides, keep the current owner. With the same scope, repository evidence, and developer decisions, keep the same recommendation. Leave formatting, headings, and wording alone unless changing them resolves the finding.

## Keep guidance discoverable

- Review root and scoped `AGENTS.md` files together with `.agents/*.md` and their inbound links. Identify each guide's purpose, audience, core rules, and exceptions before proposing a rewrite.
- Keep root `AGENTS.md` focused on the project in one sentence, its package manager or toolchain, nonstandard build and typecheck commands, universal guardrails, and short routes to topic guides. Prefer stable capabilities and domain terms over inventories of moving source paths.
- Keep nested `AGENTS.md` files focused on rules that apply throughout their subtree. Put task-specific details in the owning topic guide or skill and link to them where the task first becomes relevant. Reuse the existing navigation structure when it still works.
- Preserve each affected guide's purpose, effective rules, verified commands, important examples, and guardrails. Shorten repeated wording before changing semantics. Compare representative task paths before and after so agents still reach the right instruction at the point of use.
- Check changed links and anchors, inherited scope, commands, and rule ownership against the repository. Judge the change by retained guidance and reduced irrelevant context.

Adapted from [Matt Pocock's guide to AGENTS.md](https://www.aihero.dev/a-complete-guide-to-agents-md).
