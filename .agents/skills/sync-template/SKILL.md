---
name: sync-template
description: Preview and selectively integrate upstream changes in projects derived from tsu-moe/tsu-stack. Also use for maintainer updates to the upstream variant branches.
---

# Sync a project with its upstream template

Use the canonical `https://github.com/tsu-moe/tsu-stack.git`. A comparison request authorizes inspection. A downstream sync requires selection approval before edits. Publishing, pushing, opening a PR, deploying, and production migrations require separate authorization.

## Verify the base and target

- Read local `AGENTS.md`, relevant guides, scripts, env schema, and `docs/upstream-sync.md` if present. Record the working branch, HEAD, and staged, unstaged, and untracked changes. Check for an in-progress Git operation. Protect local changes and secrets. Capture relevant baseline checks.
- Read the source repository, branch, commit, and variant in `.tsu-stack.jsonc`. If the file was removed, look for it in Git history. Treat it as immutable creation provenance. Prefer a newer verified, fully synchronized baseline from the sync record. Read partial records for applied and excluded groups before building the incoming list.
- Without metadata, use a verified sync record or genuine merge base. Check for shallow history. For old or GitHub-template projects, identify the first project commit, infer the variant, and bound the candidate upstream search by that date. Compare file content and tree differences. Ask the user if multiple bases remain plausible.
- CLI variants map `separate` to `main`, `merged` to `variant/merged`, `cloudflare` to `variant/merged-cloudflare`, and `cloudflare-d1` to `variant/merged-cloudflare-d1`. Fetch the verified source ref and pin its SHA without changing `origin`. Verify ancestry where expected. Label unverified remote state as cached. Ask before targeting an older revision unless the user requested a rollback.

## Preview downstream changes

Review the commit range and the net diff, including renames. Group related commits or separable parts of a commit into logical changes. Give the groups sequential IDs starting at 1. Keep each ID attached to the same change throughout the session.

Report the downstream repository, upstream branch, base and target SHAs, and counts of incoming commits and selectable groups. Show each group's name, proposed integration, dependencies, and material conflicts. Map incoming commits to the relevant IDs. Include previously excluded changes that remain relevant. Use Git and the sync record to verify whether a change is already present or has been superseded. Show that status alongside the proposed work. If two groups cannot be separated without breaking either one, preview them as one group.

All selectable groups are initially selected. Accept these replies.

| Reply                            | Result                                                       |
| -------------------------------- | ------------------------------------------------------------ |
| `yes`                            | Approve all listed groups.                                   |
| `pick 1, 3, 5`                   | Approve just those groups.                                   |
| `drop 2, 4` or `all except 2, 4` | Approve all groups except those listed.                      |
| `show 2`                         | Explain group 2 and its dependencies. Keep approval pending. |
| `cancel`                         | End the synchronization.                                     |

Apply additional implementation requirements supplied with an unambiguous selection. A valid approval authorizes the selected integration without a second confirmation. Silence leaves approval pending. Ask again for invalid or ambiguous selections, unresolved dependencies, destructive actions, or significant integration risks. If an excluded prerequisite is already satisfied locally, show the evidence. Otherwise explain the dependency and ask for a revised selection. Never add an excluded group as a side effect without approval.

## Integrate by ownership

For downstream work, use a dedicated branch or isolated worktree. Preserve downstream features, routes, copy, branding, auth policy, data, applied migrations, deployment identity, and guidance. Adapt changes at the current owning paths. Reconcile dependencies, scripts, config, and the lockfile together. Follow the local project's code comment policy and keep generator sources, release automation, and maintainer fixtures out of the downstream project.

Use a normal merge for a full sync only when there is a true merge base and the merge represents the reviewed changes. For a partial sync or unrelated history, apply the selected changes in dependency order as reviewable adaptations. Inspect the resulting diff by group, especially where one commit touched several groups. Avoid merges or ancestry markers that would hide exclusions from future comparisons. Avoid blanket copies, blanket deletions, hard resets, unrelated-history merges, and automatic ours/theirs resolutions.

For maintainer propagation from upstream `main` to its variant branches, use the existing merge workflow. Verify each target and adapt the merge to its runtime. The numbered selection applies to downstream syncs.

## Verify and record

Review the result for conflicts, unintended files, restored starter pages, and changed identity. Run the relevant project checks with disposable resources, plus `git diff --check`, `git diff --cached --check`, and `git ls-files -u`.

Append to `docs/upstream-sync.md`. Record the upstream URL, date, downstream starting commit, comparison base and evidence, target ref and SHA, validation, and prepared or committed state. List applied and excluded groups separately. For each group retain its name, upstream commit SHAs and, when a commit spans groups, the affected paths and hunks. Record local adaptations and already-satisfied groups with their evidence. Keep earlier entries.

On the next invocation, compare from the latest verified fully synchronized baseline and reconcile newer records against the current branch. Verify that recorded changes are present before treating them as applied. Carry unresolved exclusions into the next preview even if it targets a newer revision. Advance the fully synchronized baseline only when every incoming group is accounted for and no exclusions or unfinished work remain. A target SHA in a partial sync record is the comparison target. Verify any integration commit before reporting committed completion.
