# taste: prowealth desk

fits: the BRI ProWealth marketing desk, a dense internal tool that a Private Banker uses every day, shown on a 1920x1080 projector
not for: any public or marketing page, because this look copies an existing internal product on purpose

## why the defaults stay

The blue primary and Inter for every role are slop tells in a new product. Here they are the brief. The prototype must look like one more menu inside ProWealth, and ProWealth uses BRI blue and Inter. A new look would break the one thing that the assessors must believe.

## palette

art: #0057C2 BRI blue, #003A70 navy, #1B2A4A lounge sign navy, #E9ECEF marble grey, #2F7BD8 swan blue

scheme desk (light)
  page        #F3F6FA  content area behind the card
  card        #FFFFFF  card, sidebar (tinted to oklch 0.995 0.003 250 in tokens)
  text        #111827
  quiet-text  #6B7280  captions, section labels, field labels
  line        #E5E7EB  dividers, outlined fields use #BFC7D1
  accent      oklch(0.52 0.17 252)  between PRD #0057C2 and the screenshot pill #0083D9 (the screenshot is washed out). Active nav pill, primary button, stepper, links, active tab
  on-accent   #FFFFFF

No dark scheme. The sun icon stays as an inert ProWealth control.

status (chip text on a 12% tint of the same hue)
  private     metallic gold chip (.chip-gold in styles.css), the top tier, by user request
  prioritas   blue #0057C2
  non-lnp     slate #475569
  ok          green #15803D  Terverifikasi, Aktif
  warn        amber #B45309  Dormant, Data belum diperbarui
  danger      red #B91C1C    errors, Meninggal, notification dot
  sim         amber #B45309  the "Simulasi konsep, data fiktif" ribbon

## type

display: Great Vibes, first letter of the banner title only, as in the "Form Add New Customer" banner
logo: Pacifico for the heavy looped "P", Inter 800 for the small "prowealth" wordmark on the baseline. No logo file exists, so the font pair stands in for it.
body: Inter
fallback pair: system-ui + Brush Script MT
source: Fontsource, bundled, so the demo works offline
scale ratio: 1.2, body 16px, table 14px, KPI numbers 32px

## shape

radius: 6 / 12 / 16 / pill (fields 6, cards 16, nested panels 12, nav pill and chips full)
shadow: two steps, card (0 4px 24px navy at 8%) and drawer (0 12px 40px navy at 16%)
borders: hairline in the line color, outlined fields in #BFC7D1
density: balanced, a desk tool with roomy rows for the projector

## motion

personality: quiet fades, 150 to 250ms, tab and drawer only
spring bounce: 0

## voice

tone: plain, short, everyday Indonesian, like ProWealth itself
words to use: nasabah, keluarga, anggota, anchor keluarga (UBO), CPS, dana, Family Linked, Portofolio Keluarga
words to avoid: anything that claims compliance or approval, English marketing phrases, "solusi inovatif"

## art direction

technique: one real photo, the BRI Prioritas lounge, washed light grey on the left and tinted dark navy on the right, same as the ProWealth banner
subjects: the lounge sign, marble, the blue swan mark
slots:
  page-banner -> top crop of ref/banner.jpg with the sign and swan, watermark and color band cropped away -> wide

## do

- Make every hover darker than the surface under it, never lighter and never a new colour. Use the `hover-dim` utility (a 7% dark layer over the existing background) on every clickable surface. Text links only darken their own colour.
- Align every table column to the left, numbers included. A base rule in `src/styles.css` sets this for every `th` and `td`, so a table never adds `text-right` or `text-center` to a cell.
- Put accent blue only on the active nav item, the one primary button per screen, the active tab, the stepper, and links.
- Show every rupiah value as `Rp38,4 M` with tabular digits and the full value in a tooltip.
- Keep the "Simulasi konsep, data fiktif" ribbon visible on every screen.

## don't

- Add a gradient, glow, or glass panel that ProWealth does not have.
- Use a second icon set. One outline set, one stroke width, like the ProWealth sidebar.
- Put cards inside cards. Inside the main card, separate sections with spacing and hairlines.
