# Icon notes

Last updated: 22 December 2026

Sideways does not use custom-drawn interface icons. Every icon in the app comes from **Lucide**, an open-source icon library. This file records the source, the icons used, the changes made, and the license notices.

## Source

- Library: Lucide Icons
- Website: <https://lucide.dev>
- Repository: <https://github.com/lucide-icons/lucide>
- Package: `lucide-static@1.95.0` (npm)
- Raw SVG files: `https://unpkg.com/lucide-static@1.95.0/icons/<name>.svg`
- Retrieved: 22 December 2026
- License: ISC for Lucide work; MIT for icons derived from the Feather project. Both notices are copied below.

## Icons used

| Lucide icon | Used for | Where |
| --- | --- | --- |
| `undo-2` | Brand mark and back arrow | Home logo, mode bar, favicon |
| `corner-down-right` | Large home arrow beside the headline | Home hero |
| `arrow-right` | Forward action arrow | “Open” door button, “Surprise me”, Collide button |
| `arrow-left` | Backward action arrow and storyboard arrows | Last line first button, reverse storyboard, Last line first door symbol |
| `x` | Cross symbol and remove mark | Collide door symbol, Pressure deck rule remove button |
| `circle-question-mark` | Question symbol | Third degree door symbol |
| `layout-grid` | Four-square grid symbol | Pressure deck door symbol |
| `circle-slash` | Slashed circle symbol | Un-beige door symbol |
| `circle` | Empty radio mark | Unselected ending in Last line first |
| `circle-dot` | Filled radio mark | Selected ending in Last line first |

## How the icons are used

- `src/icons.js` holds the inner SVG elements for each icon. The path data is copied from the Lucide SVG files without changes.
- The `icon(name, className)` helper wraps that data in a standard 24×24 inline SVG. It adds `data-lucide="<name>"` so each icon can be traced to this table.
- The helper adds `aria-hidden="true"` and `focusable="false"`. All icons are decorative; buttons keep their own text labels or `aria-label`.
- `src/app.js` calls the helper. There are no hand-drawn icon paths left in the app.
- `assets/icons.css` sets icon sizes and placement for the door circles, the home arrow, the remove mark, and the radio marks. Color comes from `currentColor`.
- `assets/favicon.svg` is a modified copy of Lucide `undo-2`: same paths, recolored orange and placed on a navy rounded tile. See the comment in that file.
- Typographic characters such as the multiplication sign `×` in titles, samples, and the large Collide watermark are punctuation, not icons. They stay as text.

## Adding or changing an icon

1. Find the icon on <https://lucide.dev> or in the `lucide-static` package. Check its license in the Lucide repository.
2. Copy its inner SVG elements into `ICONS` in `src/icons.js`.
3. Add a row to the table above with the icon name and location.
4. Update the license notes below if the icon is new to this project.

## License notices

Copied from <https://github.com/lucide-icons/lucide/blob/main/LICENSE>.

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

The icons used here that appear in the Feather-derived list are `arrow-left`, `arrow-right`, `circle`, `corner-down-right`, and `x`. Lucide's notice also lists the help/question icon under the earlier name `help-circle`; this project uses its current name, `circle-question-mark`. The other icons used here are covered by Lucide's ISC notice.
