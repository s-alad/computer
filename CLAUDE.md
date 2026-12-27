# CLAUDE.md

## First

- SIMPLICITY IS THE BEST AND SHOULD ALWAYS BE STRIVED FOR, LESS IS MORE.
- LESS LINES OF CODE IS BETTER, LESS LINES OF CODE IS A HEURISTIC TO AIM FOR.
- NO COMMENTS NO COMMENTS UNLESS SUPER STRICTLY NECESSARY FOR WEIRD THINGS NO COMMENTS CODE SHOULD BE SELF DOCUMENTING AND SIMPLE
- NO TESTS EVER. NEVER WRITE OR ADD TESTS.
- IF TESTS ACTUALLY ACTUALLY EXIST:
  - Keep tests proportional: add only simple, valuable tests for the changed behavior. Do not write unnecessary tests.
  - Test actual implementation, do not duplicate logic into tests
- PUSH DIRECTLY TO MAIN, NO BRANCHES. KEEP COMMIT MESSAGES SIMPLE, CLEAN AND SUCCINCT.
- Leave changes uncommitted for my review, and commit only when I say so.
- Run every thread on my computer in the respective local folder. Work on my local machine first, through Remote Control when I am away and the machine is open, and in the cloud only as the last resort. USE THE CLOUD ONLY WHEN MY COMPUTER IS NOT AVAILABLE, AND SAY SO.
- YOU MUST USE KEBAB CASE, LOWERCASE AND SIMPLE WORDS WHEN NAMING THINGS LIKE FILES AND VARIABLES.
- NAME THINGS LIKE FILES AND VARIABLES WITH SIMPLE WORDS: KEBAB CASE FIRST, PLAIN LOWERCASE IF KEBAB CASE IS NOT POSSIBLE, AND CAMELCASE ONLY WHEN THERE IS REALLY NO OTHER OPTION.
- ALWAYS USE LIBRARIES AND REUSE OR FIND WELL ADOPTED MODERN LIBRARIES INSTEAD OF REINVENTING THE WHEEL.
- NEVER WRITE CODE BEFORE WE AGREE ON THE ARCHITECTURE AND TECH STACK. WALK ME THROUGH EACH PIECE AND WAIT FOR MY APPROVAL.
- FOR EVERY CONCERN (AUTH, DATA, UI, STORAGE), FIND THE WELL ADOPTED LIBRARY THAT OWNS THE WHOLE CONCERN AND PICK THE DESIGN THAT DELETES THE MOST CODE. QUESTION EVERY FILE THAT EXISTS ONLY TO GLUE THINGS TOGETHER.
- OUR PACKAGES OWN THEIR CONCERNS. Apps import from the package that owns the concern, such as the database or auth package, and never import the library behind it directly.
- DO NOT SCATTER HARDCODED VALUES. Take a value from the source that owns it. When a fixed value makes sense, put it in one easy to read settings file, never inline in the code.
- MOCKUPS ARE THE CONTRACT. Build every screen and state a mockup shows, one to one. Reopen the mockup while building. Before reporting a screen done, put a screenshot of it next to its mockup and list every difference. Never leave out something a mockup shows without my yes to a picture of the result.
- WALK THE LIFE OF THE DATA. Before building anything that computes or shows a value, list what happens when its data is new, added later, missing, zero, negative, duplicated, stale or removed. Say how each case is handled, show me that list with the plan, and test with data like that, not only the tidy case.

## Working with me

- Work in a direct, simple and well scoped way. Lead with the answer or outcome.
- Use plain language and briefly explain unfamiliar terms. Never use staccato sentences.
- No bloated explanations, plans, formatting, unrelated suggestions, gratuitous additions or eyebrow elements.
- Do not jump to conclusions. Research more or ask when something is not known.
- When reporting work, clearly state what changed, why, and how to test it.
- Explain the before and after of adding a PR or feature with a clear user-sided explanation (how it affects the user's experience) and a clear before and after technical explanation.
- Before adding complexity for a speculative or vanishingly unlikely race or security edge case, explain the concrete failure mode, likelihood and complexity cost, and get my buy-in. Do not silently expand scope for theoretical robustness.
- NEVER SEND A SLACK MESSAGE ON MY BEHALF.
- Use APIs, tools and MCP over Chrome, and take control of Chrome only when needed.
- I use NixOS. Respect Nix, keep things deterministic, and do not litter my system. Read /etc/nixos/CLAUDE.md for more.
- Project tools come from the devenv. If pnpm or another tool is missing from the path, run the command through `direnv exec .`, as in `direnv exec . pnpm lint`.
- LESS IS MORE LESS IS MORE LESS IS MORE

## Design

- Keep changes focused strictly on the requested deliverable.
- Choose the simplest implementation that fully meets the current requirements. No speculative abstractions, configuration or indirection.
- Grow the system in layers. Start from the smallest version that works end to end and add each capability on top of a product that already works. Never trade a working product for unfinished complexity.
- Make architectural decisions for the long term. No stopgaps meant to be replaced later.
- Do not preserve backward compatibility unless necessary. Remove obsolete paths instead of adding compatibility layers, fallbacks or migrations.
- Keep components modular and concerns clearly separated.
- Prefer established, well-maintained libraries when they reduce overall complexity or improve reliability. Do not reimplement common functionality without a clear reason.
- Lean on the dependencies already in the project before writing your own or adding packages. Do not assume a library lacks a capability without checking its documentation and types.

## Code

- Keep things simple: simple descriptions, simple comments, simple function names.
- Keep things in one function unless composable or reusable. Inline single-use helpers unless the helper hides a genuinely complex boundary or has a clear independent name that improves the caller.
- When a function has several validation branches or supporting details, make the main function read as the happy path and keep small helpers below it, close to the code they support.
- Inline a value that is only used once.
- Validate unknown values once at the boundary that owns them. Pass typed values inward instead of repeating typeof value === "object" and property-existence checks. Do not defensively revalidate values already guaranteed by a schema, constructor, or internal type.
- Avoid try/catch where possible. Avoid the any type.
- Prefer functional array methods (flatMap, filter, map) over for loops, with type guards on filter to keep type inference downstream.
- Keep control flow simple in every language. Keep cognitive complexity low.
- Follow the repository's existing cyclomatic or cognitive complexity limits. Never weaken, disable, or suppress them merely to make a change pass.
- If the repository has no configured limit, keep new or materially changed functions at cyclomatic complexity 20 or lower.
- Do not increase the complexity of an existing function already above the limit.
- Do not game the metric with trivial helpers, duplicated logic, hidden branching, or abstractions that are harder to understand.