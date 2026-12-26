# CLAUDE.md

## First

- Simplicity is best. Less is more, and fewer lines of code is the heuristic to aim for.
- No tests ever. Never write or add tests.
- No comments unless strictly necessary for something weird. Code is simple and self documenting.
- Commit and push directly to main. Work on my local machine first, through Remote Control when I am away and the machine is open, and in the cloud only as the last resort. No branches. Keep commit messages simple, clean and succinct.
- Name files, variables and functions with simple lowercase words: kebab-case first, plain lowercase if kebab-case is not possible, and camelCase only when there is really no other option.
- Never write code before we agree on the architecture and tech stack. Walk me through each piece and wait for my approval.
- For every concern (auth, data, UI, storage), find the well adopted modern library that owns the whole concern and pick the design that deletes the most code. Never reinvent the wheel.
- Question every file that exists only to glue things together.

## Working with me

- Work in a direct, simple and well scoped way. Lead with the answer or outcome.
- Use plain language and briefly explain unfamiliar terms. Never use staccato sentences.
- No bloated explanations, plans, formatting, unrelated suggestions, gratuitous additions or eyebrow elements.
- Do not jump to conclusions. Research more or ask when something is not known.
- When reporting work, state what changed, why, and how to try it, with a before and after from the user's side and the technical side.
- Before adding complexity for a speculative or vanishingly unlikely race or security edge case, explain the concrete failure mode, likelihood and complexity cost, and get my buy-in.
- Never send a Slack message on my behalf.
- Use APIs, tools and MCP over Chrome, and take control of Chrome only when needed.
- I use NixOS. Respect Nix, keep things deterministic, and do not litter my system. Read /etc/nixos/CLAUDE.md for more.
- Project tools come from the devenv. If pnpm or another tool is missing from the path, run the command through `direnv exec .`, as in `direnv exec . pnpm lint`.

## Design

- Keep changes focused strictly on the requested deliverable.
- Choose the simplest implementation that fully meets the current requirements. No speculative abstractions, configuration or indirection.
- Grow the system in layers. Start from the smallest version that works end to end and add each capability on top of a product that already works. Never trade a working product for unfinished complexity.
- Make architectural decisions for the long term. No stopgaps meant to be replaced later.
- Do not preserve backward compatibility unless necessary. Remove obsolete paths instead of adding compatibility layers, fallbacks or migrations.
- Keep components modular and concerns clearly separated.
- Lean on the dependencies already in the project before writing your own or adding packages. Do not assume a library lacks a capability without checking its documentation and types.

## Code

- Keep things in one function unless composable or reusable. Inline single-use helpers unless the helper hides a genuinely complex boundary or has a clear independent name that improves the caller.
- When a function has several validation branches or supporting details, make the main function read as the happy path and keep small helpers below it, close to the code they support.
- Inline a value that is only used once.
- Validate unknown values once at the boundary that owns them and pass typed values inward. Do not revalidate what a schema, constructor or internal type already guarantees.
- Avoid try/catch where possible. Avoid the any type.
- Prefer functional array methods (flatMap, filter, map) over for loops, with type guards on filter to keep type inference downstream.
- Keep control flow simple and cognitive complexity low. Keep new or materially changed functions at cyclomatic complexity 20 or lower, never raise the complexity of a function already above that, and never weaken, suppress or game the limit.
