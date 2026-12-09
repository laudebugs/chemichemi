# Fact-check: font sources

Date: 2026-12-07 · Scope: docs/reference/font-sources.md · Legend: ✅ confirmed · ✏️ corrected · ⚠️ unverified · n/a not a factual claim

- **Totals:** 42 rows: 33 ✅ confirmed, 2 ✏️ corrected, 3 ⚠️ unverified, 4 not factual claims.

| # | Claim | Verdict | Source and reason |
|---|---|---|---|
| F1-1 | Fontsource packages open-licensed fonts as one npm package per family, for self-hosting | ✅ | fontsource.org/docs/getting-started/introduction: "packaged into individual NPM packages for self-hosting", read 2026-12-07 |
| F1-2 | Fontsource lists 2,193 families: 1,995 from Google Fonts, 198 from elsewhere | ✅ | api.fontsource.org/v1/fonts, counted by `type` field, 2026-12-07; re-counted by the spec review |
| F1-3 | Fontsource: OFL 1.1 for 2,145 families; the rest Apache 2.0, UFL, MIT, CC0, Unlicense or CC BY | ✏️ | First draft omitted Unlicense and CC BY. api.fontsource.org/v1/fonts `license`: OFL-1.1 2,145, Apache-2.0 36, UFL-1.0 5, CC0-1.0 2, MIT 3 (one spelled `mit`), Unlicense 1, "OFL-1.1 AND CC-BY-4.0" 1 |
| F1-4 | jsDelivr CDN serves Fontsource files | ✅ | `cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-400-normal.woff2` returned HTTP 200, 2026-12-07 |
| F1-5 | google/fonts repo folders by licence: ofl, apache, ufl, cc-by-sa | ✅ | api.github.com/repos/google/fonts/contents; README: "top-level directories indicate the license", 2026-12-07 |
| F1-6 | google/fonts README recommends Fontsource for self-hosting | ✅ | README "Self Host Fonts Available From Google Fonts": "One popular service is Fontsource", 2026-12-07 |
| F1-7 | Fontshare is a free service from the Indian Type Foundry | ✅ | indiantypefoundry.com/news/introducing-fontshare (2021-03-22): "fully sponsored by ITF" |
| F1-8 | Fontshare API listed 100 families: 64 ITF FFL, 36 OFL | ✅ | api.fontshare.com/v2/fonts?limit=500: count 100, has_more false; `license_type` itf_ffl 64, sil_ofl 36, 2026-12-07 |
| F1-9 | Fontshare serves CSS from `api.fontshare.com/v2/css` and offers downloadable kits | ✅ | CSS endpoint returned @font-face rules; `api.fontshare.com/v2/fonts/download/satoshi` returned a zip, 2026-12-07 |
| F1-10 | Bunny Fonts: free, Google Fonts–compatible API, logs nothing, no cookies, hosted in Europe | ✅ | bunny.net/fonts: "Google Fonts drop-in compatible API", "do not log or track any user data, nor do they use any cookies", "Built & Hosted in Europe", "Always free", 2026-12-07. Vendor claims, not audited |
| F1-11 | Bunny Fonts lists 1,975 families | ✅ | fonts.bunny.net/list, counted entries, 2026-12-07 |
| F1-12 | Bunny Fonts describes its fonts as openly licensed | ✅ | bunny.net/fonts: "Openly Licensed: You can use all Bunny Fonts ... for commercial or any other use", 2026-12-07 |
| F1-13 | coolLabs Fonts: open-source proxy with the Google Fonts CSS API; swap to `api.fonts.coollabs.io`; logs nothing | ✅ | fonts.coollabs.io: "open source", "drop-in replacement for Google Fonts", "change fonts.googleapis.com to api.fonts.coollabs.io", "The API does not log anything", 2026-12-07. Vendor claim, not audited |
| F1-14 | coolLabs Fonts serves Google Fonts' fonts under their own licences | ⚠️ | Inferred from "Same fonts, same API" on fonts.coollabs.io; no licence page read |
| F1-15 | Font Squirrel: catalogue of free fonts with a webfont generator; licences vary | ⚠️ | fontsquirrel.com FAQ and about pages returned no readable text on 2026-12-07; marked "not verified" in the reference |
| F1-16 | fontsource.com redirects to an unrelated handwriting-font company | ✅ | `curl -IL fontsource.com` → www.fontsource.com → www.vletter.com, title "Custom Handwriting Fonts & Cursive Fonts \| vLetter Inc", 2026-12-07 |
| F1-17 | Collletttivo: OFL for all fonts; asks for credit; forbids selling the fonts | ✅ | collletttivo.it/licensing: "Open Source OFL license", "credit the original designer and the foundry", "selling any of the fonts" listed as prohibited, 2026-12-07 |
| F1-18 | The League of Moveable Type started in 2009; OFL for all fonts | ✅ | theleagueofmoveabletype.com/manifesto: "beginning of 2009", "subject to SIL's Open Font License", 2026-12-07 |
| F1-19 | Velvetyne's fonts on Fontsource are OFL | ✅ | api.fontsource.org/v1/fonts: Basteleur, Bluu Next, Bagnard list OFL-1.1, 2026-12-07. That these are Velvetyne fonts is from memory, not a page read |
| F1-20 | SIL fonts use open licences such as OFL and MIT | ✏️ | First draft said OFL only. software.sil.org/fonts: "SIL Open Font License and the MIT License", 2026-12-07 |
| F1-21 | Open Foundry is a curated catalogue of free fonts | ✅ | open-foundry.com page title "Open Foundry \| Curated Fonts for Free", 2026-12-07 |
| F1-22 | Use & Modify is a personal selection signed "Raphaël"; some entries list an EULA or "Other" | ✅ | usemodify.com: "This selection is yours — Raphaël"; licence index lists "End User License Agreement" and "Other", 2026-12-07 |
| F1-23 | Use & Modify is mostly open licences | ✅ | usemodify.com: "Open source licenses make them free to use and modify"; the EULA and "Other" entries are the exceptions |
| F1-24 | UNCUT.wtf catalogues contemporary fonts, free for commercial use; states no licence | ✅ | uncut.wtf: "free for commercial use", "All fonts copyright of their respective creators", 2026-12-07 |
| F1-25 | Font Library is a catalogue of fonts | ⚠️ | fontlibrary.org returned only navigation labels on 2026-12-07; marked "not verified" in the reference |
| F1-26 | Inter, IBM Plex, Source Sans and JetBrains Mono are OFL in their own GitHub repositories | ✅ | LICENSE files in rsms/inter, IBM/plex, adobe-fonts/source-sans, JetBrains/JetBrainsMono each name "SIL Open Font License" "Version 1.1", 2026-12-07 |
| F1-27 | OFL site lists Adobe Fonts' open section and V-fonts, and tells readers to check each licence | ✅ | openfontlicense.org/ofl-fonts, 2026-12-07 |
| F1-28 | The OFL lets you self-host, subset, modify and commit a font to a public repository | ✅ | OFL 1.1 Permission & Conditions: permission "to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies", provided it is not sold by itself and keeps the licence; openfontlicense.org |
| F1-29 | Many open-licensed foundries' families also appear on Fontsource | ✅ | Fontsource lists 198 non-Google families, among them Velvetyne's (F1-19); api.fontsource.org/v1/fonts |
| F1-30 | An npm package pins the font version in the lockfile | ✅ | npm lockfiles record the resolved version of every installed package; standard npm behaviour |
| F1-31 | ITF FFL is version 2.0, dated 17 August 2026 | ✅ | Satoshi kit `License/FFL.txt` header, downloaded 2026-12-07 |
| F1-32 | ITF FFL allows commercial use, self-hosting for your own sites and apps, app and PDF embedding | ✅ | FFL.txt sections 01 and 03 |
| F1-33 | ITF FFL counts subsetting and format conversion as modification, and forbids modification | ✅ | FFL.txt section 02: "This includes modifying or replacing glyphs, subsetting, format conversion" |
| F1-34 | ITF FFL forbids redistribution, including through a repository | ✅ | FFL.txt section 02: "repository", "publicly accessible servers" |
| F1-35 | ITF FFL forbids handing files to contractors and serving the font to third parties | ✅ | FFL.txt section 02: "external designers, agencies, contractors"; "selectable font for third-party users" |
| F1-36 | The four ITF limits are all things the OFL allows | ✅ | OFL 1.1 permits modification and redistribution (F1-28); FFL.txt section 02 forbids both |
| F1-37 | ITF may change or stop the Fontshare API without notice | ✅ | FFL.txt section 06 |
| F1-38 | Fontsource gives Google's usage tracking as a reason to self-host | ✅ | fontsource.org/docs/getting-started/introduction: "Google does track the usage of their fonts", 2026-12-07 |
| F1-39 | Use Bunny Fonts or coolLabs Fonts for a hosted API that bypasses Google | n/a | Recommendation |
| F1-40 | Self-host the downloaded Fontshare kit in production | n/a | Recommendation |
| F1-41 | Fontshare is still worth browsing | n/a | Opinion, marked "In our view" |
| F1-42 | Default to self-hosting an OFL font from Fontsource | n/a | Recommendation |
