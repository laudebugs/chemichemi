# K2: Clickable track cards and the project's own fonts on the kanban board

| Field | Value |
|---|---|
| ID | `K2` |
| Status | `done` |
| Plan | None: the owner said "yes" on 2026-12-08 to a 1.4.0 follow-up with the track cards and the four font items |
| Depends on | K1 |
| ADRs | None |
| Branch | `feat/k2-kanban-track-cards-fonts` |
| PR title | `feat(skills): clickable track cards and project fonts in create-kanban` |
| Size | M (200-400) |
| PR | [#9](https://github.com/laudebugs/scaffold/pull/9) |

## Goal

Make each track's progress card on the Todo board a filter. Make the skill set the board in the fonts the project's design names: fetch missing open-licensed font files on the owner's yes, read weights, serve the page from the project folder, and check in the browser that each font loaded. The suggestions came from installing the skill on another project; the owner kept the track cards there ("Keep it", 2026-12-08) and said "yes" here.

## Context

[Font sources reference](../../reference/font-sources.md): which sources allow self-hosting and committing font files.

## Scope

**In scope:**
- Track cards: the name is a button (`data-trackcard`, `aria-pressed`); a click shows only that track, a second click shows all; cards and pills stay in step, also for past steps; the active card has an outline.
- `SKILL.md` step 2.3: when the design names fonts the project does not ship, say so and offer to fetch them from Fontsource after the owner's yes (names, source, licence, size); save them where the app serves fonts, with each licence file; never a web font stylesheet; Fontshare ITF fonts may not be subset.
- Step 2.3: read heading and body weights from the design (`type.weightHeading`).
- `watch-todo-board.mjs --serve [port]`: serve the project folder on 127.0.0.1, so font paths outside `docs/todos` load.
- Step 7: check with `document.fonts` that each family loaded.

**Out of scope:** the other ten suggestions from the same install (owner to choose).

## Target files

| File | Change |
|---|---|
| `.agents/skills/create-kanban/scripts/build-todo-board.mjs` | track cards as filters |
| `.agents/skills/create-kanban/scripts/watch-todo-board.mjs` | `--serve` |
| `.agents/skills/create-kanban/SKILL.md`, `reference.md` | font steps, serve mode, version 1.4.0 |
| `.agents/skills/create-kanban/tests/` | tests for both |

## Steps

- [x] Track cards, with a test, checked in Chrome.
- [x] `--serve`, with tests (serves inside the root, refuses a path outside it, binds 127.0.0.1).
- [x] Font guidance in SKILL.md and reference.md.
- [x] `/code-review`, readability review, `/writing-review`; fix findings.

## Edge cases (must be covered)

| Input | Expected |
|---|---|
| Click the active track card | All tracks shown again |
| Click a pill, then a card | Pills and cards show the same track |
| `GET /../etc/passwd` on the server | 404, nothing outside the project |

## Acceptance criteria

`make check` and `make test` pass; the sample board filters by card in Chrome; `--serve` prints a `http://127.0.0.1:<port>/docs/todos/board.html` URL that loads.

## Tests

`.agents/skills/create-kanban/tests/`.

## Verification

```sh
make check
make test
```

## Docs to update

`.agents/skills/README.md` (version), `SKILL.md`, `reference.md`.

## Risks and open questions

A server, even local-only, is new surface: it must refuse paths outside the project and listen on 127.0.0.1 only.

## Definition of done

- [x] Claimed: first commit adds this file in `ongoing/`
- [x] Follows the applicable guidelines
- [x] `/code-review` run per `AGENTS.md`; findings and fixes in commit messages
- [x] `write-readable-code` readability review run; findings fixed or explained
- [x] `/writing-review` run on any prose
- [x] `make check` and `make test` green
- [x] Moved `ongoing/` -> `done/` in the last work commit; Implementation Record added

## Implementation Record (2026-12-08)

Built the track-card filter, `watch-todo-board.mjs --serve`, `type.weightBody`, and the font steps in SKILL.md (fetch on the owner's yes, weights, serve, check each font loaded); skill version 1.4.0. Review fixes: the server no longer crashes on an unreadable file, follows a symbolic link out of the project, refuses every request on port 80, or prints a URL into a hidden folder; the board is written to a temp file and renamed.

Deviations: body weight needed a new `type.weightBody` setting.

Not automated: the card clicks themselves (no browser in the tests); they were checked in Chrome, including a past step. Not run: fetching a real font with step 2.3. Open: the other ten suggestions from the same install, for the owner to choose.
