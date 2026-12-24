# Fonts

Glacial Indifference (Regular, Bold, Italic) as WOFF2, under the SIL Open Font License 1.1. The licence text is `OFL.txt`; keep it with the files if you redistribute them.

- `fonts.css` declares the faces with relative URLs. Link it next to `tokens.css` on a real site.
- `components/bundle.css` also embeds the same faces as data URIs, so previews and single-file pages work without extra requests.
- The display type is set in Bold, uppercase. Italic is available for running text.
- Missing glyphs: arrows (→ ↗), the middle dot and the euro sign. The font stack falls back to Avenir Next, Century Gothic or Trebuchet MS for those. Draw arrows with CSS or SVG, and set currency in the body font.
