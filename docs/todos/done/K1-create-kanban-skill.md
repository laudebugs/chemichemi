# K1: Add the create-kanban skill

| Field | Value |
|---|---|
| ID | `K1` |
| Status | `done` |
| Plan | None: the owner asked for it directly on 2026-12-07 |
| Depends on | None |
| ADRs | None |
| Branch | `feat/create-kanban-skill` |
| PR title | `feat(skills): add create-kanban skill` |
| Size | L (over 400: a skill copied whole, which cannot be split) |
| PR | [#8](https://github.com/laudebugs/scaffold/pull/8) |

## Goal

Ship the owner's `create-kanban` skill in `.agents/skills/` and globally, so any project can set up a todo board. The owner's words: "we'll also add this skill /Users/laudebugs/Downloads/create-kanban to the folder. Let's add it globally as well", and later "let's add in the skill the ability to filter the board on the different sections" (the board columns).

## Context

The skill came from the owner's Downloads folder at version 1.2.0.

## Scope

**In scope:** the skill folder, its index row, review fixes, regression tests, the column filter, the global install.

**Out of scope:** installing the board into this repository, which keeps its own `docs/todos/` checker.

## Target files

| File | Change |
|---|---|
| `.agents/skills/create-kanban/` | (new) the skill |
| `.agents/skills/README.md` | index row |
| `Makefile`, `docs/agents/commands.md` | `make test` runs skill tests |

## Steps

- [x] Copy the skill and add the index row.
- [x] Run `/code-review` and the `write-readable-code` review; fix findings.
- [x] Add the column filter and check it in Chrome.

## Edge cases (must be covered)

| Input | Expected |
|---|---|
| A config label holding HTML | Escaped on the page |
| `--out AGENTS.md` | Refused |
| Every column hidden | A message says to press All |

## Acceptance criteria

`make test` and `make check` pass; the board builds from the samples.

## Tests

`.agents/skills/create-kanban/tests/build-todo-board.test.mjs`, five cases.

## Verification

```sh
make check
make test
```

## Docs to update

`.agents/skills/README.md`, `docs/agents/commands.md`.

## Risks and open questions

Structural readability findings are deferred: see the Implementation Record.

## Definition of done

- [x] Claimed: written directly into `done/`, since the PR existed before the todo
- [x] Follows the applicable guidelines
- [x] `/code-review` run per `AGENTS.md`; findings and fixes in commit messages
- [x] `write-readable-code` readability review run; findings fixed or explained
- [x] `/writing-review` not run: the skill's prose is the owner's own
- [x] `make check` and `make test` green
- [x] Moved to `done/`; Implementation Record added

## Implementation Record (2026-12-08)

Copied version 1.2.0, fixed the review's bugs with tests, applied the mechanical readability fixes, and added the column filter as version 1.3.0. Deferred, as structural changes too large for this PR: splitting `build-todo-board.mjs` (2,100 lines, over the 800-line budget) into modules and a separate client file, sharing the todo reader with `lib/todos.mjs`, renaming the short keys sent to the page, and one shared cycle finder.
