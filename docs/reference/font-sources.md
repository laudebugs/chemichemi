# Pick a font source by its licence first, then by how it serves fonts

Check a font's licence before you design around it: fonts that look free carry very different rights. The OFL (SIL Open Font License) lets you self-host, subset and modify a font, and commit it to a public repository. A Fontshare font under the ITF Free Font License (an ITF font) is free to use, but [its licence forbids subsetting and redistribution](#fontshares-own-licence-forbids-subsetting-and-redistribution-and-its-api-may-change). Both kinds look the same on a download page. Evidence is as of December 2026; claims are logged in [the fact-check](../research/font-sources/fact-check-font-sources.md).

## Six font services differ in licence and in how a page gets the font

| Source | What it is | Licences | How a page gets the font |
|---|---|---|---|
| [Fontsource](https://fontsource.org) | Open-licensed fonts packaged as one npm package per family. Lists 2,193 families: 1,995 from Google Fonts, 198 from elsewhere | OFL 1.1 for 2,145 families; the rest Apache 2.0, UFL, MIT, CC0, Unlicense or CC BY | `npm install @fontsource/<family>`, then import the CSS; jsDelivr CDN also serves the files |
| [Google Fonts](https://fonts.google.com) | Google's catalogue and CSS API; the font files sit in the [google/fonts](https://github.com/google/fonts) repo | Repo folders by licence: `ofl`, `apache`, `ufl`, `cc-by-sa` | `fonts.googleapis.com` CSS API, or self-host (the repo README recommends Fontsource) |
| [Fontshare](https://www.fontshare.com) | Free service from the Indian Type Foundry (ITF). Its API listed 100 families | 64 families under the ITF Free Font License, 36 under OFL | `api.fontshare.com/v2/css` CSS API, or download a kit and self-host |
| [Bunny Fonts](https://fonts.bunny.net) | bunny.net's free CDN with a Google Fonts–compatible CSS API. Lists 1,975 families | "Openly licensed", per bunny.net | Swap `fonts.googleapis.com` for `fonts.bunny.net` |
| [coolLabs Fonts](https://fonts.coollabs.io) | Open-source proxy with the Google Fonts CSS API | Google Fonts' own licences | Swap `fonts.googleapis.com` for `api.fonts.coollabs.io` |
| [Font Squirrel](https://www.fontsquirrel.com) | Catalogue of free fonts with a webfont generator | Varies per font; not verified here | Download and self-host |

Fontsource lives at fontsource.org. The domain fontsource.com redirects to an unrelated handwriting-font company.

Bunny Fonts and coolLabs Fonts both say they log nothing about visitors; Bunny also says it sets no cookies and is hosted in Europe. Those are the services' own claims, not an audit. Recommendation: use one of them when you want a hosted CSS API without sending visitors' requests to Google.

## Open-licensed foundries and catalogues publish fonts, and each licence needs reading

These sources publish or collect fonts. Many of their families also appear on Fontsource, which installs them with one `npm install`.

| Source | What it is | Licence |
|---|---|---|
| [Collletttivo](https://collletttivo.it) | Open-source type foundry | OFL for all fonts; asks you to credit designer and foundry, and forbids selling the fonts |
| [The League of Moveable Type](https://www.theleagueofmoveabletype.com) | Free font foundry, started in 2009 | OFL for all fonts |
| [Velvetyne](https://velvetyne.fr) | Type collective | Its fonts on Fontsource are OFL; read each font's licence file |
| [SIL fonts](https://software.sil.org/fonts/) | Fonts from the authors of the OFL | Open licences such as OFL and MIT |
| [Open Foundry](https://open-foundry.com) | Curated catalogue of free fonts | Read each font's licence |
| [Use & Modify](https://usemodify.com) | Personal selection of open-source fonts, signed "Raphaël" | Mostly open licences; some entries list an EULA or "Other" |
| [UNCUT.wtf](https://uncut.wtf) | Catalogue of contemporary fonts, free for commercial use | Varies per font; the site states no licence |
| [Font Library](https://fontlibrary.org) | Catalogue of fonts | Not verified here |

Several companies publish their families under OFL in their own GitHub repositories: Inter (`rsms/inter`), IBM Plex (`IBM/plex`), Source Sans (`adobe-fonts/source-sans`) and JetBrains Mono (`JetBrains/JetBrainsMono`).

SIL's OFL site also lists Adobe Fonts' open-source section and V-fonts as sources. SIL adds a caveat that applies to every row above: "check the authorship information and licensing of each font yourself before you use it or build upon it."

## Fontshare's own licence forbids subsetting and redistribution, and its API may change

The ITF Free Font License (version 2.0, 17 August 2026) allows personal and commercial use, self-hosting for your own sites and apps, and embedding in apps and PDFs. It forbids four things that OFL fonts allow:

1. **Modifying the files.** The licence names subsetting and format conversion as modification. So do not run an ITF font through a subsetter (`pyftsubset`, `glyphhanger`, a bundler's font plugin), and do not convert TTF to WOFF2 yourself. Use the formats Fontshare ships.
2. **Redistributing the files.** A public repository counts as redistribution. Keep ITF font files out of a public repo; fetch them in the build or use the Fontshare API.
3. **Handing files to contractors.** Each designer or agency downloads its own copy from Fontshare.
4. **Serving the font to third parties.** A template editor or design tool may not offer it in its font picker.

ITF also says it may change or stop the Fontshare API without notice. Recommendation: for a production site, self-host the downloaded kit.

In our view, Fontshare is still worth browsing: 36 of its families are OFL and carry none of these limits. The API marks each family with `license_type` (`itf_ffl` or `sil_ofl`).

## Default to self-hosting an OFL font from Fontsource

Recommendation: for a new project, start with Fontsource. First, an npm package pins the font version in your lockfile, so the font cannot change under you. Second, the files come from your own domain, so visitors make no request to a font provider; Fontsource gives Google's usage tracking as one reason to self-host. Third, OFL lets you subset and commit the files. Reach for an ITF font only when no OFL family fits, and then follow its four limits above.
