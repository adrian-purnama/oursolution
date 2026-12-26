# Direction

Condensed from Taste Skill 2.6 by Leonxlnx (MIT,
github.com/Leonxlnx/taste-skill), adapted to Fedier templates.

## Find the subject

Start from the trade's own objects, materials, signs and light, in the
customer's country. An Indonesian coffee shop has enamel mugs, glass jars,
plastic stools and painted banners before it has a Scandinavian counter.
Pick one and let it lead: large, cut by the edge of the screen, not a small
rounded picture beside the heading.

Take colour from that object. Take type from how the trade writes its signs.

**Avoid what everyone makes:** cream background with a serif and terracotta;
black with one neon; purple gradients; centred heading over three cards.

## Opening screen

- A stranger knows what it is and what to do next within three seconds.
- One heading, at most one short paragraph, one main action.
- One thing dominates. Keep prices, controls and captions lower down unless
  the action needs them.
- The next section shows at the bottom, so people know to scroll.

## The rest of the page

- Each section answers one new question, with evidence: a list with prices,
  a table of facts, a photo that proves something.
- Change the scale halfway. Two neighbouring sections never share a layout.
- Lists and tables of real facts beat cards.
- What this visitor asks in this country counts: parking, prayer room, QRIS,
  WhatsApp, opening hours in Ramadan.

## Type

- Two families at most. One may be loud; the other must read well at 16px.
- Serif only if the brief or identity calls for it.
- Set the real words first, then size and break lines to fit them.
- Menu text near 16px, normal letter spacing.

## Pictures

- For each: what it shows, where it is quiet, what it proves. If the page
  reads the same without it, remove it.
- One picture leads. Others come in clearly different sizes.
- Crop for the subject with `object-position`; crop again for phones.
- Match the light and colour across a set. When no free photos match, make
  the set: cut objects out of CC0 photos onto one drawn ground, or model them
  and render in headless Chrome (`render/` in the example; `ANGLE=vulkan`
  when it picks a slow graphics card). Keep the scripts in `render/`.
- A library photo stands for a material or a method. Never caption it as
  the shop's own room, food or staff.

## Words

- Plain, spoken language in the site's language. Read it aloud.
- Name the thing and add one fact the picture cannot show.
- No slogans, no questions as headings to set up an answer.
- Buttons are two to four words, an action and an object: "Lihat menu".
- Limits sit beside the action they affect.
- Text should survive replacement: no heading that only works because of a
  pun on the sample name, no line break that depends on one word.
