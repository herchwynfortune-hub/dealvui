# DealVui brand kit

Everything needed to put the DealVui brand on dealvui.com. Written for Claude Code or any developer.

DealVui is a daily-deals site for Vietnam. *Vui* means "fun" or "happy". The icon is a price tag with a smiling face, and the smile doubles as the "u" in *vui*.

## Adding it to the website

1. Look at how the project already handles static files, global styles and page metadata, and follow that.
2. Copy `fonts/` to the public folder so the files are served at `/fonts/...`. If they live elsewhere, change the three `url(...)` paths in `css/brand.css`.
3. Import `css/brand.css` once, globally. Use its variables instead of typing colour codes into components. `css/tokens.json` has the same values for Tailwind or a JS theme.
4. Copy the SVGs you need from `logos/svg/` into the project.
5. Copy everything in `web/` to the public root, then add the tags below to every page.
6. Replace any existing placeholder logo, favicon, colours and fonts.
7. Check the header, a deal card and a button at phone and desktop widths, with Vietnamese text.

```html
<html lang="vi">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#FFD60A">
<meta property="og:image" content="https://dealvui.com/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
```

## Which logo to use

All of these have transparent backgrounds, except `icon-tile`. Prefer SVG. The PNGs are for places that don't accept SVG.

| Background | Logo | File |
|---|---|---|
| Black | Icon and name | `logo-on-dark.svg` |
| White or pale yellow | Icon and name | `logo-on-light.svg` |
| Yellow | Name only | `wordmark-black.svg` |
| Black, no icon | Name only | `wordmark-yellow.svg` |
| Square or narrow space, black | Icon above name | `logo-stacked-on-dark.svg` |
| Square or narrow space, white | Icon above name | `logo-stacked-on-light.svg` |
| Small spaces on black | Icon only | `icon.svg` |
| Yellow, photos, social profile pictures | Icon on a black tile | `icon-tile.svg` |

The site header is black with `logo-on-dark.svg` on the left.

- **Space:** keep clear space around the logo of at least half the icon's height.
- **Size:** show the icon-and-name logo at least 110px wide. Below that, use the icon alone.
- **Alt text:** `DealVui`. Write the name as "DealVui" in sentences. Only the logo is all lower case.

## Logo rules

**Never put "vui" in its own box, and never split the name into two colours.** In black and yellow, either one makes the logo look like a well-known adult website. This applies everywhere, including ads, social posts, loading screens and emails.

Also:

- Don't retype the name in a font. Use the supplied files.
- Don't recolour the icon. A black tag with red eyes looks unfriendly.
- Don't straighten the tag or rotate the face separately. They are tilted together on purpose.
- Don't stretch the logo or add outlines, shadows or gradients.
- Don't put the yellow icon straight onto yellow. Use `icon-tile.svg`.

## Colours

| Name | Code | Variable | Use |
|---|---|---|---|
| Yellow | `#FFD60A` | `--dv-yellow` | Main brand colour, large areas, text on black |
| Black | `#141414` | `--dv-black` | Text, header, main buttons |
| Sale red | `#D7261E` | `--dv-red` | Small accents and urgent messages |
| Pale yellow | `#FFF6C7` | `--dv-pale-yellow` | Soft backgrounds |
| White | `#FFFFFF` | `--dv-white` | Page and card backgrounds |
| Grey | `#555555` | `--dv-grey` | Secondary text on white |

Safe text pairings (contrast ratio; normal text needs 4.5):

| Pairing | Ratio | OK for text? |
|---|---|---|
| Black on yellow, or yellow on black | 13.0 | Yes |
| Black on white | 18.4 | Yes |
| White on red, or red on white | 5.0 | Yes |
| Red on yellow | 3.6 | Large text only |
| Red on black | 3.7 | Large text only |
| Yellow on white | 1.4 | Never |

## Type

Archivo, in one variable font file per character set. Vietnamese is included. It is free for commercial use under the licence in `fonts/OFL-LICENSE.txt`, which should stay with the font files.

| Use | Weight | Size | Notes |
|---|---|---|---|
| Headlines | 900 | 38 to 46px, about 32px on phones | Letter spacing -0.03em, line height 1.15 |
| Card titles | 800 | 20px | Line height 1.25 |
| Buttons | 800 | 17px | |
| Labels and menu links | 600 | 15 to 16px | |
| Body text | 400 | 15 to 16px | Line height about 1.5 |

Don't set line height below 1.15. Stacked Vietnamese accents (ẩ, ễ, ộ) can collide with the line above.

## Components

**Main button:** black background, yellow text, 10px corners, at least 46px tall. On a black background, swap to yellow with black text.

**Deal card:** white, 2px black border, 14px corners. Picture on top, then title, place, and a full-width button at the bottom.

**Discount badge:** black background, yellow text at weight 900 and 20px, 8px corners, 12px in from the picture's top left corner. Discount numbers only, never the brand name.

**Search box:** white, 52px tall, 10px corners, grey placeholder text.

Every link, button and input needs a visible keyboard focus style: a 3px outline in black on light or yellow areas, and in yellow on black areas.

## Text still to be checked

These phrases come from the design draft. A native Vietnamese speaker should approve them before launch:

- "Deal ngon, vui cả ngày." (tagline)
- "Ăn ngon. Chơi vui. Giá hời." (homepage headline)
- "Ưu đãi hôm nay" (today's deals)
- "Mua ngay" (buy now)
- "Đăng nhập" (log in)
- "Tìm quán ăn, spa, vé vui chơi" (search box)

Any deals, prices or discounts shown in the drafts were examples. Don't publish them as real offers.
