# Code comments

Do not add prose comments to handwritten source unless they preserve important information that code, types, tests, or existing documentation cannot reasonably express. This applies across the repository, including frontend and backend code, packages, tooling, and tests.

## Where comments belong

Under `apps/web/src/`, do not add prose comments to handwritten source. Ask before adding an exception unless the user has already approved it explicitly.

Use a comment elsewhere only to preserve important information the reader would otherwise miss.

- An external API constraint, important invariant, or correctness requirement that a reader cannot infer from the code.
- A security or concurrency assumption that affects how the code can change.
- An unavoidable workaround and the condition for removing it.
- A public API caller obligation, side effect, or error behavior that types cannot express.

### What to leave out

- Comments that restate code, narrate execution, or explain obvious assignments and calls.
- JSDoc that repeats TypeScript types and test comments that repeat test names or assertions.
- One-time review notes, generic instructions to developers or agents, and copies of `.agents/` guidance.
- Commented-out code and speculative TODOs or FIXMEs.

## Directives and notices

Preserve required license notices, generated markers, and compiler, linter, and bundler directives. For an intentional exception, use the narrowest directive, such as `// oxlint-disable-next-line <rule>`. Give the reason when a reader needs it to assess the exception.

## Keep comments accurate

When you edit source, review nearby comments and affected caller-facing documentation. Remove stale or misleading comments. Replace explanations with clearer names, APIs, types, structure, or executable checks when practical. Preserve important constraints and their rationale. Flag any security, data-integrity, or correctness requirement the code fails to enforce before removing the comment that describes it.

## Enforce recurring constraints

When a mistake recurs, establish the invariant and where it applies. Prefer enforcing it through APIs or architecture. Then consider TypeScript types, runtime validation, and tests. Use a focused Oxlint rule or CI check for an agreed rule that can be checked statically. Give the diagnostic a concrete fix.
