# Code comments

Prefer clear names, explicit APIs, and executable contracts. Encode requirements through TypeScript types, package boundaries, runtime validation, or tests wherever practical.

## Where comments belong

- Do not add prose comments to handwritten web app source under `apps/web/src/`. Express intent through names, structure, or an executable check. Ask before adding a prose comment there unless the user explicitly approves that exception.
- In packages, server code, and tooling, use comments sparingly for durable constraints the code cannot express. Public API JSDoc can record caller obligations, side effects, or error behavior. Put project-wide guidance in the relevant `.agents/` guide.
- Preserve required notices and generated markers. Use machine-readable directives only when the compiler, linter, or bundler needs them. For an intentional lint exception, use the narrowest directive, such as `// oxlint-disable-next-line <rule>`, and give the reason when it is non-obvious.

Skip comments that paraphrase code, narrate a change, or turn a one-time review note into a permanent rule. A comment gives no permission to bypass a convention.

## Keep comments accurate

When you change code, review comments in the edited area and any caller-facing documentation affected by the change. Update incorrect assumptions and examples in the same change. Remove comments whose behavior or rationale no longer applies.

## Enforce recurring constraints

When the same mistake recurs, establish the intended invariant and its scope. Prefer an API, type, or architecture that prevents it. Use validation and tests for behavior they can prove. For an agreed rule that can be checked statically, add a focused Oxlint rule or CI check with a diagnostic that explains how to fix the violation.
