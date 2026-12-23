# Design

LuckyYou's look is **Backstage**: dark screens around a bright show,
marigold for what's chosen, tomato for the button that goes on. Every value
is in [tokens.css](src/styles/tokens.css).

## Every screen

- Body text is `--size-body`; nothing is smaller than `--size-small`.
- Text is text or text-soft on ground, panel or raised, and ground or ink
  on marigold, tomato, mint and white. Every pair is at least 4.5:1.
- Flat fills only: no gradients, glows or blur. Panels have a `--line-thin`
  edge; the only shadow is the main button's `--shadow-press`.
- On and off differ without colour: ticked, done and chosen things have a
  check; anything off or disabled has a dashed outline.
- One main button per screen, in tomato.
- Click targets are at least `--target-min`. Keyboard focus shows as
  `--focus`, offset 3px; on the white sheet, in grape.
- Header and bar keep to one row, on a phone two; short of room, they fold
  ([setup.feature](specs/setup.feature)).

## Type

- **Bricolage Grotesque** (`--font-title`), weight 800, `font-stretch: 88%`,
  −1px letter-spacing at heading size: the logo, headings and show names.
- **Figtree** (`--font-text`) at weight 600 to 900: everything else.
- **Lilita One** (`--font-display`): shows and the curtain's sign.
- **Nunito** (`--font-body`): shows.

## Colour roles

| Token       | Used for                                                  |
| ----------- | --------------------------------------------------------- |
| ground      | every screen's ground                                     |
| panel       | the bar, cards, panels, icon and secondary buttons        |
| raised      | a done step, chips and marks on a panel                   |
| edge        | panel edges, the bar's top line, the line between steps   |
| edge-mid    | secondary buttons, the add tile                           |
| edge-strong | dashed outlines, the way back                             |
| text-soft   | help lines, descriptions, unticked names, a step's choice |
| text-faint  | placeholders, disabled text                               |
| marigold    | the current step, what's ticked, chosen or pinned, "You"  |
| tomato      | the main button, a count that blocks, remove buttons      |
| tomato-text | a reason that blocks, a refused name                      |
| mint        | a count that's fine, "Last time", "Done", a done step     |
| paper-…     | stickers and the sheet, their wells, edges and soft text  |
| grape       | the winner's name, focus on white                         |
| the rest    | shows only                                                |

## Parts

- **Header**: the logo, the step pills, then sound, music and fullscreen as
  round panel buttons.
- **Step pills**: numbered. The current one marigold; a done one raised, with
  a mint check and what was chosen; the rest dashed.
- **Eyes**: people are pairs of eyes in the dark, or their photo; the app
  never invents a face. Open, wide, shut or glad.
- **Mascot**: a rosette with eyes, the app's host, never the winner. It
  stands at the bar's left end, big on a first visit, covering nothing.
  Wordless: its mood is in its eyes, brows, tilt and two ribbons, its arms.
  One reaction, then calm.
- **Person tile**: four across, two on a phone, `--radius-person`: a check
  box, the name, and their eyes or photo in a round hole. Ticked: marigold,
  awake. Unticked: dashed, asleep, tagged "Won today" in mint if that's why.
  In remove mode: raised, a round tomato ×, eyes wide.
- **Add tile**: panel, two tiles wide: a plus, the field and a white "Add".
- **Count pill**: "8 of 10 in", mint from 2 to 12 ticked, tomato otherwise.
- **Buttons**: secondary on panel; outline unfilled; quiet as underlined text;
  "Done" in mint; disabled dashed, its reason beside it.
- **Bar**: a panel along the bottom of every setup step: the way back left,
  the main button right, a status between, tomato-text when it
  blocks, marigold for a hint.
- **Poster**: the chosen show's still in a marigold frame under a tomato
  pelmet, its name, its line and what comes next. A new choice parts like a
  curtain.
- **Ticket**: a still, its name on a paper label. Chosen: marigold ring,
  label and check. Can't run: dashed, dimmed, with why.
- **Sticker**: white on the ground, unoutlined. Its controls have an ink
  outline; pressed, marigold.

## Screens

**Who's in.** The heading, the count pill and a line; "Everyone", "No one" and
"Remove people" right. The tiles scroll, the add tile last. A first visit is
one wide add field.

**Pick a show.** The poster left, the tickets right, Surprise me's curtain
last. Up to eleven shows fit; more scroll.

**Line-up.** A smaller heading. Postcards are stickers, the chosen one
ringed. "Shuffle everyone" is white, marigold while it offers a new
theme's deal. Everyone stands on the theme's ground over sticker cards.

**Sheet.** White from the right over the dimmed Line-up. An open view tab is
ground; an open group and chosen tiles, marigold.

**Show.** It opens behind tomato curtains under a marigold pelmet: a paper
sign, the mascot its counterweight, eyes in the gap. Then the
scenario owns the window ([show.feature](specs/show.feature)).

**Result.** Stars round a tilted sticker card: "Lucky you," over the name in
grape, "Sorry for your win" on a marigold ribbon. Left, the winner's framed
photo with the mascot pinned to it, or the mascot alone. The others' eyes
along the bottom. No other words.

## Shows

- Draw each show first for the usual head count in
  [PRODUCT.md](PRODUCT.md), then check its smallest and largest.
- Drawings use flat fills and ink outlines of 4 to 5 stage pixels.
- Name tags are paper stickers with ink outline and text, straight,
  at least `--size-stage-tag-min`, never over another tag. They grow as fewer
  people are left. On land they sit on the chest, so hands can hold things
  overhead; on a mount or a creature, beside the face, behind it.
- Captions are one at a time, top centre, in the display font at
  `--size-stage-caption` on a paper sticker.
- People are cartoon heads with a mood and a cap, goggles or snorkel, handed
  out per run, or their theme's costume. On land they wear a shirt, and sweat when nervous. A show may cast
  people as creatures: modern cartoons whose own faces carry the mood, shaded
  with ink at 18% on each part's lower left.
- Movement that matters lasts at least 0.4 seconds, lights don't blink, and
  nothing flashes more than three times a second. With `prefers-reduced-motion`,
  a show keeps its story and drops shaking and speed lines.
- Every show reads with the sound off.
- Nobody gets hurt.
