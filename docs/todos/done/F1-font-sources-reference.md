# F1: Font sources reference

| Field | Value |
|---|---|
| ID | `F1` |
| Status | `done` |
| Plan | None: the owner asked for it directly on 2026-12-07 |
| Depends on | None |
| ADRs | None |
| Branch | `docs/font-sources` |
| PR title | `docs: add font sources reference with licence comparison` |
| Size | M (200-400) |
| PR | [#7](https://github.com/laudebugs/scaffold/pull/7) |

## Goal

Give projects built from this scaffold one page of font sources beyond Fontsource and Google Fonts, Fontshare among them, with what each source's licence allows. The owner's words: "add here options for font sources, in addition to fontsource.com and google fonts, https://www.fontshare.com/. Let's also research alternative open source font sources".

## Context

[Research and fact-check](../../research/font-sources/README.md).

## Scope

**In scope:** a reference page in `docs/reference/`, the research folder with its fact-check log, and both index rows.

**Out of scope:** installing fonts in any project.

## Target files

| File | Change |
|---|---|
| `docs/reference/font-sources.md` | (new) the reference |
| `docs/research/font-sources/README.md` | (new) what was and was not verified |
| `docs/research/font-sources/fact-check-font-sources.md` | (new) claim-by-claim log |

## Steps

- [x] Research each source against its own pages and APIs.
- [x] Write the reference and log every claim.
- [x] Run `/writing-review` and `/code-review`; fix findings.

## Edge cases (must be covered)

None.

## Acceptance criteria

Every claim in the reference has a fact-check row; `make check` passes.

## Tests

None: prose only.

## Verification

```sh
make check
```

## Docs to update

`docs/reference/README.md`, `docs/research/README.md`.

## Risks and open questions

Font Squirrel and Font Library could not be read and are marked "not verified".

## Definition of done

- [x] Claimed: written directly into `done/`, since the PR existed before the todo
- [x] Follows the applicable guidelines
- [x] `/code-review` run per `AGENTS.md`; findings and fixes in commit messages
- [x] If code changed: not applicable, prose only
- [x] `/writing-review` run on any prose
- [x] `make check` green
- [x] Moved to `done/`; Implementation Record added

## Implementation Record (2026-12-07)

Built the reference, research README and a 42-row fact-check log. Deviation: the todo was written after the PR opened, because the owner asked for the work in conversation. Open: Font Squirrel and Font Library licences.
