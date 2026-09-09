---
status: draft
authority: design
note: a discussion document, not a decision. Nothing here supersedes DECISIONS.md until a D-entry says so. The wireframe board that goes with it is `2026-09-06-zoom-ladder-wireboard.html` in this folder.
---

# The zoom ladder — how a universe fits in a phone

My one-sentence framing: **KnowScroll should feel like a feed with a map in its pocket, not a map with a feed inside it.** The universe is what you see when you pinch out of the thing you are watching, twice. That is the whole spatial idea a person has to learn, and I think it is the only one a phone can carry.

This is written the way we talked about Comreton: where I am with you, where I push back, what I would add, and a short list of things I want your reaction on. The evidence sits in the wireboard (open it on your phone; the frames are Android-sized) and in the founding docs I cite by section.

---

## A. What KnowScroll is today, as I read it

The repo is a steering system, a schema plan and one endpoint. `apps/web` is a `package.json` with React and `vite-plugin-pwa` in it and no `src`. `packages/ui` is the same. Nothing renders anything. That is the good news: the "web app" exists only as intent, so choosing Android is choosing a first client, not migrating one.

What does exist, and is strong:

- The product law. Seventeen laws in the README, the ones that bite for this work being 6 (the visual language is the model language), 9 (truth state travels with the encounter), 14 (orientation survives every transition) and 16 (no obligation mechanics). RESEARCH §19's rejections (no streaks, scores, dashboards, quizzes, profile editors) are already in `CLAUDE.md` as things you cannot design around.
- Two consumption objects, closed by a CHECK constraint (`encounter.kind IN ('reel','scroll')`). Everything else is a place, a relation, or a block inside a Scroll.
- A navigation grammar: vertical = a different discovery, horizontal = continue this one, enter world = visit the place behind it.
- The world model on the server: `cosmic_entity`, `entity_layout` with abstract `x, y, z, scale`, `world_region` with geometry, `world_delta` with lineage, `chronicle_entry`. ARCHITECTURE §6.3 says "never store screen pixels as domain truth." That sentence is what makes an Android client cheap.
- A rule-based evolution story for Phase 1 (D-004): a place is born when three encounters anchor to one concept, two places join when a branch crosses them, "stuck on" when a kept question stays unanswered, a ruin when a prediction is revised against evidence. These four rules are drawable. I drew them.
- A generation pipeline whose continuity is application state: last frame + a prompt that describes change, a per-world style bible of 5–8 images (F.4), a Witness and a Reconciler. That style bible turns out to be a gift for the map, see G.
- Two Claude Design sets and a contract (D-012, D-013): the survey sheet for *where things are*, the Kiosk poster for *the thing itself*, and "the grid is the tell". Eight truth states as card shapes.

What I think is currently wrong, or at least unexamined:

- README §8.1 makes the universe the home screen ("opening the app presents the living universe, not a dashboard") and Journey A begins "universe appears immediately → tap Cable". The Hybrid set puts Atlas as the first tab. The Kiosk set's first-open says "Watch something". The docs disagree with themselves, and I side with the Kiosk.
- Four zoom scales (universe 1:1 000 000 → system → world → region). Elegant on a desktop sheet, four grammars on a phone, and with four seed places two of the scales are nearly empty.
- The client recipe in PROMPT_SESSION_00 D.6 is a web recipe end to end: CSS scroll-snap, IntersectionObserver, three `<video>` elements, media-pool blessing, Swiper, an SVG sheet with clip-path morphs, a service-worker offline story. All of it is correct for a browser and none of it should shape the Android client.

## B. What I took from the references

I could open every post and read the first frame, the text and replies; X's video streams did not play in the automated tab, so where I describe motion I am inferring from the poster frame and the author's description. I used the live diiverge.co app in full, which turned out to be the one that matters.

- **@TGUPJ, "new dawn protocol" (hex globe civilisation sandbox).** Hexes as legible region units; settlements as clusters of small buildings that visibly grow; route lines between clusters; a modal that asks the player to give a new foundation its purpose. That last one is our Law 6 inverted: in KnowScroll the *system* must say why a place exists. Everything else is a strategy-game HUD: six stats, four gauges, a globe that hides half the world. Demo-impressive, phone-hostile. Kept: clusters that grow, route lines.
- **@charliie, diiverge.co (800+ generated scenes, a tree view).** This is the closest thing to our world level anyone has shipped. A full-bleed painted place; small dot hotspots on the things in it; tap one and a short sheet offers two or three "what happens next", plus write-your-own; the moment plays as film. The map is behind one button, shows "19 of 2 818 scenes", folds subtrees, marks "you are here" and counts "dead ends". Kept: the choice sheet, thumbnails as nodes, fold, "just the way here" as a filter. Dropped: the shared tree, the plays counter, the painting as the record (a painting cannot grow, join or fall over cheaply, and it hides truth state).
- **@anshuc, "AFTERLIGHT" (isometric city, one-shot by a model).** A breadcrumb title ("LOWER DISTRICT / 04 · The Rain Court · after the rain 17:42"), a companion card with a one-line character, a tiny abstract minimap. Kept: the two-line title pattern for a place, an inhabitant as a poster. Dropped: everything else, it is a walking sim.
- **@Rames_Jusso, infinite TikTok on fal's H3 (built in hours).** A pixel-perfect TikTok clone with an "AI generated" pill and a "Made live" tab. Its lesson is uncomfortable: a generated feed is now a weekend project, so generation is not our differentiator. The universe, orientation and truth layer are. It is also literally README §14's failure ("an Instagram clone with educational captions"). Kept: the vertical player as the consumption surface. Dropped: the right-hand rail of counters.
- **@RyanSael, dat.city (procedural island cities in three.js).** Islands on a dark sea, sized by content, joined by bridges, buildings as data. The archipelago is a much better picture of a universe than a graph: coastlines are boundaries, interior density is activity, and the sea is honest empty space. Dropped: 3D perspective, an eleven-icon toolbar, dollar figures, hover.
- **@MauriceBourdon, H3 running locally as one continuous loop.** No interface; the value is that context-connected continuation is real on consumer hardware. Kept: a looping establishing clip as a place's ambient cover, someday.
- **The H3 continuation suites.** Continuation = previous latent or last frame + a new prompt; repeated last frames as quality resets; per-segment prompts; branching is free (same handover, different prompt); it takes seconds to minutes, not milliseconds. So a Reel is a chain of authored beats, a tree not a line, and the UI must own a "making it" state honestly. Our fal path (D-018/D-019) has the same shape with the 9:16 keyframe trap.

## C. The mental model I recommend

Three levels, one relation: *inside*.

- **A stop** is a reel or a scroll. Full screen, plays at once, carries where it lives in a chip: "in Predictive History ›".
- **A place** is one sheet: areas (hatched shapes with names), the stops you actually took pinned as thumbnails where you took them, your path through them, landmarks as stamps, `?????` where it is blank, and a washed plate behind the grid so it feels like somewhere.
- **The chart** is all your places: islands on one cream sheet, bridges between them, `?????` beside the coast where something is forming.

Areas, landmarks and branches are not levels. An area is tapped and lifts a sheet; a landmark is a stamp whose inside is a poster; a branch you take becomes a new stop drawn next to its parent. Regions stop being a zoom scale. "System" goes away.

Words, for the person: place, area, stop, keep going, kept thing, what changed, stuck on, `?????`, fell over, joined up. Words that stay internal until a rule can draw them from evidence: star, constellation, supernova, station, idea room. Rift stays the tracing-paper overlay from Hybrid 05 because it is already the best drawing in either set.

## D. The journey, start to depth (Board 2)

Open → a seed reel is already playing, one welcome line over it → swipe ↑ twice → the third stop from the same place gets a quiet line under its chip ("you've been here three times") → tap the chip → the clip shrinks into its pin while the grid fades up underneath → the sheet: areas, your three stops, one outlined "new", one dashed "making", a "lately" line → tap an area → a poster sheet lifts: seen, new, making, your open question → tap the new stop → reverse morph, it plays, continued from the last frame you saw → the clip ends, the branch horizon rises: two ready (checked out, still argued), one "didn't happen · making it · ~40 s", ask your own → pinch out twice → the sheet folds into an island among your places → tap an old island → "while you were away" in plain words, old stops in faded ink, one new outlined → back, back, back → exactly where you were, playhead restored → a rest card in the stream.

Every arrow is one gesture and one visible control. The validation gate's evidence list ("begin in under five seconds, understand vertical vs horizontal without instruction, enter a world without disorientation, exact return") is what this strip tests.

## E. The alternatives, and why not (Board 4)

- **Universe-first** (the docs). Legible from minute one, but day one is an empty map and a tap before any content. Feels like a game's start screen.
- **Feed-first zoom ladder** (recommended). One axis, inside/outside. The chart is two gestures away, which is right: it is the monthly surface, not the daily one. Its one risk: pinch is undiscoverable, so the chip is not optional.
- **Tabbed parallel** (Instagram). Nothing to learn, and worlds become profile pages, the universe becomes categories, spatial memory never forms. This is the "TikTok with categories" flattening you warned against.
- **Story spine** (serial). Makes continuation the hero, but a home screen of unfinished threads is an obligation mechanic by another name. Kept as "your path" inside a place only.
- **Map-first place** (diiverge). Strongest sense of place, a tap before content, paintings that cannot evolve. Its place level is borrowed wholesale.

## F. The universe in 2D (Board 3, frames 10–11)

The chart is an archipelago on one cream sheet you scroll with a thumb. Each mark answers one question and only one:

| Question | Mark |
|---|---|
| What changed? | the "lately" line at the top, one sentence from the Chronicle |
| Which are active? | ink freshness: recent places at full ink, dormant faded, never removed |
| Rapidly evolving? | a dashed growth ring outside the coast ("grew this week") |
| Newly formed? | a "new" flag; a place "forming" is drawn dashed before it has a name |
| Related? | a drawn bridge with the idea that joined them ("information decay") |
| Something near? | `?????` hatch beside its neighbour, not floating in space |
| Stuck? | the black dot |
| Fell over? | a ruin flag; inside, the old belief struck, kept |
| Scale? | island size follows stops, bounded so one interest cannot eat the sky |
| Where was I? | "last here" |

At more than about twelve places, clusters *fold* into one island with a count until tapped, and the chart pages vertically as sheets. No infinite canvas, no minimap, no orbital layout, no pulsing. Fresh ink is the only emphasis, because anything that pulses is a notification.

I looked at each of the things you listed: semantic zoom (kept, at two scales), clustered galaxies (kept as folds), constellations (kept only as bridges with labels), orbital layouts (no; orbit implies hierarchy we do not have), layered cards (no; cards are the poster register, not a map), parallax (a little, on the plate only), infinite canvas (no; a canvas you can get lost on fails Law 14), tiles (no; islands are better tiles), minimaps (no; the chart *is* the minimap), density as activity (yes, as pins and ink), colour as state (never alone; shape and ink first).

## G. A place (Board 3, frames 5–7, 12–13)

The survey sheet stays the record. It is cheap to redraw when a rule fires, it is honest about blanks, and it can carry truth state. What it lacked was a reason to feel like *somewhere*, and thumbnails. Three additions:

1. **A plate.** The place's establishing image from its style bible, which F.4 already has us generating for the reels, washed to about fifteen percent behind the grid. The same image inside the island's coast on the chart, so islands are recognisable.
2. **Stops as pins.** The keyframes you actually saw, pinned where you took them. Solid = seen, outlined = new since you left, dashed = still being made. Your path is a numbered dotted line through them. This is diiverge's "just the way here" as the default way to see a story.
3. **Areas that lift, not navigate.** Tap an area, the sheet dims, the area keeps full ink, a poster sheet lists what is here. Kiosk 10 ("a place in your world") becomes that sheet.

Evolution is drawn as surveying: a new area appears as dots with a dashed blue coast and the word "surveying…"; a joining line is drawn dotted in blue and settles to ink; "now · because of you" names the cause; "why this is happening" is computed from lineage, never guessed (ARCHITECTURE §10.5). Returning to an old place shows old stops in faded ink, one new stop outlined, a yellow "while you were away" card because it is a correction-class event, and no badge count anywhere.

The world → location → generated reel → continue → alternate → world-changes chain works without menus because every step is the same two moves: tap a thing (it plays or lifts) and pinch out (it shows what it is inside of). A branch you take is not a menu item, it is a new pin.

## H. Reels and Scrolls in the spatial model (Board 3, frames 2, 3, 8)

Keep Kiosk 06/08/07 nearly as drawn. The additions:

- **The chip** on every stop. It is the button form of pinch-out and the whole progressive-disclosure mechanism. A reel and a scroll from one place share it, which is how a person learns that both live somewhere.
- **The branch horizon offers kinds of next, not thumbnails.** Checked out, ready (continue the mechanism). Still argued, ready (the other side). Didn't happen, "making it · ~40 s" (the only expensive path, and never picked for you). Plus "ask your own". Ready paths were prepared during playback at Tier 1; only the requested one renders at Tier 2. The shape of each card is its truth state.
- **A continuation is visibly a continuation**: "continued from the last frame · 2 of ∞", and a "← more tanks lost" lineage crumb.
- **Enter place = the chip = the morph.** The clip never leaves the screen; it shrinks into its pin. Back plays it in reverse and restores the playhead.

A new person consumes for as long as they like without meeting the word "place". The chip is the only thing on the screen that Instagram does not have.

## I. The interaction system (Board 5)

Seven gestures the person already owns: swipe ↑↓ (another stop / read; pan; scroll the chart), swipe →← (keep going / back a branch; pan; next sheet of the chart), tap (a thing), long press (why this appeared, sources, less of this), pinch out (reveal what this is inside of), pinch in (dive), drag (a block's slider; pan; a kept thing onto a stop = carry). Back is the exact reverse of the last move with predictive back showing the destination. Bar: Watch · Atlas · Ask · Keep, and Atlas opens at the last place you were on, not the chart. On day one Atlas is one dashed `?????` island and a "Watch something" button, because a visible tab must be honest when empty.

Four transitions, one sentence each: the threshold morph (stop ↔ sheet), the fold (sheet ↔ chart), the lift (area), the branch (horizon rises over the clip's last second). Reduced motion turns each into a crossfade.

## J. The wireboard

`docs/design/2026-09-06-zoom-ladder-wireboard.html`. Eight boards: the model, the journey strip (← → to step), fifteen annotated states plus Atlas-on-day-one, the alternatives side by side, the gesture table, the six disclosure levels, the Android boundary and technology table, the next experiments. Every phone frame is one reusable component, so the same screen appears at full size with callouts and at strip size in the journeys. It is HTML because that is a fast way to draw twenty phone frames with our actual palette and type; it is not a prototype and none of its code should be reused.

## K. Android: what I recommend and why (Board 7)

**Native Kotlin + Jetpack Compose**, with the domain and contracts platform-neutral so iOS (Compose Multiplatform, stable since May 2025) and a later web client consume the same universe.

The decisive fact I checked this week: Media3 1.11 (August 2026) ships `PlayerPool`, `rememberPooledPlayer` and a vertical short-form feed sample. The hardest thing a cross-platform build would have to reinvent — three pooled players with preload around the active item, the thing D.6 spent its cleverest paragraph on — is now first-party. Add `SharedTransitionLayout` for the threshold morph, the predictive back API for exact return, `Canvas` for the sheet renderer, WorkManager and Room for kept things offline.

React Native 0.85 / Expo SDK 56 is a defensible second: the new architecture is default and the repo is TypeScript. But the two things this product lives on, a pooled vertical video feed and a shared-element morph into a custom canvas, are exactly where RN still delegates to native modules and a second renderer (react-native-skia). The reuse it offers is two zod files. Flutter 3.47 with Impeller is fine technically and reuses nothing. Capacitor or a PWA would carry every D.6 limitation into a WebView and cap the product; there is no web UI to wrap anyway.

The honest cost of Compose is one more language for you. The honest cost of RN is owning the video pipeline. If you would rather stay in TypeScript, choose RN and nothing else on the board changes.

## L. What to keep, change, remove and make neutral now

**Keep:** contracts as the shared leaf; the job table; providers only in the worker; SQLite on the SSD; invite-code identity; Hono; media from the API; the steering and proof discipline; the branch lifecycle, continuity capsule and rolling windows (they describe the server); `entity_layout` in abstract coordinates.

**Change now:** session cookie → bearer token in encrypted storage, same table; D.6's client recipe → VerticalPager + Media3 PlayerPool, keeping "only three players" as the rule; the SVG sheet → a Sheet document plus a Compose Canvas renderer; the route vocabulary (`/atlas/:sheet`, `/reel/:id` …) → the same names as a navigation graph and App Links; Playwright for the client → Maestro flows writing the same proof bundle shape (Playwright stays for the API); sandboxed iframes for code blocks → run server-side, ship the result.

**Remove:** `vite-plugin-pwa` and the service-worker offline story; the desktop register (parked, it returns as a web client on the same contract); "semantic HTML parallel to canvas" (the accessibility requirements in §23.3 stay word for word, met by Compose semantics); MapLibre and PixiJS as renderer candidates.

**Make neutral now:** five documents in `packages/contracts` — Sheet, Chart, Window, Horizon, Stop — with normalised 0–1 coordinates, JSON Schema export and fixtures round-tripped by a contract test; truth-state shapes as a spec rather than a React component (the component becomes one implementation); fonts and plates as assets; the transition state machine as a design document; a proof-bundle format both Maestro and Playwright produce.

The API never sends pixels and never sends HTML. It sends drawings as data. That is the boundary that lets the universe survive Android, iOS, web, desktop and whatever comes after.

If you agree, the decision to append is: **D-023 · Android is the first client; the web app is queued behind it on the same contracts. D-012 and D-013 stand; D.6 is superseded by the Android client recipe.**

## M. The next five experiments (Board 8)

1. **The morph on a real phone.** A throwaway Compose app: one reel, one sheet, the threshold morph both ways, on your Android, two friends. Kills the zoom ladder if "enter a place without disorientation" fails.
2. **The chip test.** Ten seed reels, the chip, no instructions. Does anyone tap it unprompted, or after the "three times" line? Kills chip-led disclosure; the fallback is a "see the place" card on the branch horizon.
3. **Four sheets by hand.** Paper sheets of the four seed places with the real H.1 titles, five seconds each: where am I, what is new, what is blank? Kills the four-mark grammar if answers take longer than a sentence.
4. **The wait.** "Making it · ~40 s" at the horizon with real fal latency. Wait, go vertical, or leave? Decides how much to prepare during playback (ARCHITECTURE §17.5).
5. **The chart at 12 and at 40.** Fake-data charts on a six-inch screen. Kills the archipelago if size, ink and rings cannot be read at forty; the fallback is a two-level list under the four biggest islands.

What I would not build yet: the world engine, four zoom scales, any social surface, a generated painted map.

---

## Where I want your reaction

1. Feed as home, chart two pinches away. Are you willing to overrule README §8.1 and Atlas-first, or do you want the chart closer (one pinch, with places as a lift on the chart)?
2. Two scales, not four. Does losing the "system" scale lose anything you actually wanted, beyond the drawing?
3. Demoting the designer's worlds (Air Defence, Codes, Money & power) to areas inside Predictive History. This reconciles D-016 with the mockups without throwing the drawings away, but it changes what a "world" is: a seed place is big, and areas are where the granularity lives. Right size?
4. The plate. A generated image behind the grid is the one place I let generation touch the map. Too much, or not enough (would you want the plate to be the whole place, diiverge-style)?
5. The chip as the only new UI element. If experiment 2 shows nobody taps it, what would you rather do: teach it once, or move "see the place" onto the branch horizon?
6. Kotlin + Compose versus staying in TypeScript with React Native. I have said which I would choose and why the choice is honest either way. Which cost would you rather carry?
7. Is "making it · ~40 s" acceptable on the horizon, or should an expensive branch never appear until it is ready (and the wait be invisible)?

---

## N. After your first reaction: how 2D shows "almost infinite" (Board 9)

You said the chart is not playful in the game sense and does not feel like a universe you can see and explore. You are right, and I know why: I optimised it for honesty and legibility, and drew it as a bounded page. It became an index with coastlines. It answers "what changed?" and never once makes you want to go somewhere you have not been.

Your framing was: in 3D there would be a map that reveals itself as you explore; how do we do that in 2D? Here is my answer. 3D gets vastness from distance, horizon and travel. 2D has five devices of its own, and I had used only one:

1. **Fog.** The unknown drawn as unknown: hatch, no grid, no coast. The grid stops where the evidence stops. (E2, E6)
2. **Scale contrast.** A small lit patch inside a big dark field. The sky: everything anyone has surveyed, mostly unlit, your four places a lantern, later a friend's lantern far away. This is the one frame that shows "almost infinite" directly, and it is honest, because the shared substrate really is large and you really have touched a sliver. (E1)
3. **Sightings.** Glints in the fog with a hint and a reason: "two of your stops touch logic". These are the dark frontiers, computed from the same candidate families ranking already uses. Subnautica's distant signals, not a quest list. (E2)
4. **Nesting.** Depth instead of width. An area that earns enough stops becomes a sheet of its own, drawn as an island inside the island, by the same D-004 rule. Two learned scales, applied recursively. The docs' four scales come back as depth rather than as four grammars. There is no bottom. (E5)
5. **Time.** The map is inked while you watch. A probe comes back overnight; the coast is drawn, still wet, because of what you did. The reward is the map. (E4)

And one new verb: **probe**. Until now the universe grew only as a side effect of watching. Tapping a sighting sends a probe: one night, about fifty cents of the budget, no promise. It is a night tick with a target (D-011) inside the caps (D-014), and it can come back empty, in which case the sheet says so. Journey D, made playable. (E3)

The play is cartographic, because the sheet is already a map: a surveyor marker that sits at "you are here" and is drawn out in the fog while a probe runs, a compass, wet blue ink on the newest coast, a lighthouse at a stuck-on question, sheet numbers that read like an expedition log. Each carries state. Where I would stop: sea monsters, treasure, a boat you steer, any animal. RESEARCH §9.7 is blunt about theme without mechanic, and the test is simple: if a detail cannot change because of something you did, it does not go on the sheet.

What this changes in the model: the ladder gets a fourth rung above the chart, the sky, which is the only rung that is not yours. Islands can contain islands. The chart stops being a page and becomes a lit patch on an unbounded fog, with pan limited to the known area plus one ring of sightings so you cannot get lost in nothing. I think E2 should replace the chart on Board 3 outright.

Four more questions for you:

8. Is the sky the right top rung, or is it too much? It is the one frame that shows scale directly.
9. Is "probe" the verb, or should exploration stay implicit, only through watching? A probe spends money and a night, which is honest and also a small ceremony.
10. The surveyor marker: charming or twee? It is the detail I am least sure about.
11. Does nesting (an island inside an island) give you the endless depth you were picturing in 3D, or were you picturing endless width?

---

## O. A map you can hold: the living atlas prototype

You asked for the Google Maps version: one continuous 2D surface where regions keep appearing as you pan, and zooming out reaches the worlds and then the universe. It exists now as a working prototype, same theme: `docs/design/2026-09-06-living-atlas.html`.

What it does, all on one canvas: drag to pan and sheets are surveyed as you reach them (dotted coast, then grid, then ink, about a second on purpose); the fog pushes back one sheet past the last coast and says why; pinch or scroll to zoom and the camera settles to the nearest of four rungs (sky, chart, place, stop), with crossfades between them and the hatch and grid held screen-constant like a real graticule; labels yield to each other by priority; tap an island, an area, a stop or a glint for its poster card; a stop's card plays it, and the pin grows into the player (the morph) and back; a glint offers a probe, which in the demo returns while you watch and inks a new coast with a dotted bridge; a day scrubber re-inks the map in the order it happened; search flies you to a place or a stop; a "wide view" shows the same map on a desktop.

The Google Maps mapping, one line each: tiles → sheets that are inked, not fetched; zoom levels → four rungs; label collision → priority labels; the place card → the poster sheet; the blue dot → the surveyor; timelapse → the day scrubber; the globe → the sky; Street View → the morph.

Seven ideas fell out of building it; five are in the prototype (inked sheets, the fog that pushes back, time as a scrubber, rungs that snap softly, a glint is a door) and three are one experiment each (ink age as elevation, sheets as objects you can hold or send, the surveyor that walks your path). The prototype is not product code and none of it should be reused; it is here so the map underneath the wireboard's screens can be felt with a thumb.

Three more questions:

12. Does the fog read as an invitation or a wall? Hand it to someone with no instructions and watch whether they pan into it.
13. Snap on or off? With snap off it is exactly Google Maps; with it on, nobody is ever between two vocabularies. I lean on.
14. Is the day scrubber the chronicle? If people scrub to answer "what changed this week?", Keep's list becomes a detail view.

---

## P. Idea rooms: the world argues with itself, and you are one voice in it (Board 10)

You said each world should have agents with a consciousness of their own, a Reddit of their own like Moltbook, drawn as NPCs and idea rooms the person can walk into and argue in, and that this should shape how the world grows. You also said you only have the rough idea. Here is my attempt to make it sharp, with the places I would change it.

**My one-sentence framing.** A room is one question; its inhabitants are roles with sources that hold a standing and can change it; they speak only in bounded episodes; you are one voice among them and never the authority; and the room changes the map only by making something that passes the same gates as everything else.

**Where you are right.** Rooms are what make a world feel inhabited rather than catalogued. The founding docs already want this (README §8.3 "a place, not a chat tab", §11 roles, ARCHITECTURE §15), but nothing was drawn beyond Kiosk 12 and Hybrid 14, so the idea has had no body. Moltbook (January 2026: agents only, Reddit-shaped "submolts", upvotes, an AI moderator, agents waking on a heartbeat every few hours, a lobster cult, millions of agents within weeks) proved something worth keeping: watching a society of agents talk is compelling on its own, and people will lurk for hours. Your instinct to borrow the *feeling* is good.

**Where I push back, three times.**

1. *Consciousness.* What you want is four smaller, buildable things: a **standing** (one position with sources and a change history, old standings struck through, never deleted), a **memory** (the Library, what it has actually read, so it cannot cite what it has not met), a **temperament** (a role from README §11: school representative, skeptic, counterexample hunter, question keeper), and **initiative** (within budget it may open a question overnight or send a probe). Plus a fifth, **humility**: "has been wrong: once, says so above." Call that an inhabitant. Calling it consciousness makes Law 10 impossible to keep and invites the Moltbook failure where agents debate defying their humans because the framing told them they were minds.

2. *A Reddit.* Reddit is infinite threads, karma, visibility by popularity. All three are anti-metrics here (Law 16, RESEARCH §19). So: a room is **one question** with a life (opened → arguing → settling → made → quiet → reopened); a place has a **few** rooms, drawn as buildings on its sheet; the front page is the map, not a feed of rooms; "standing" replaces karma; every post passes the verifier or is not posted, and the inhabitant is told why. Keep from Reddit: the thread, the flair (a role pill), one level of nesting, the sense of a community per place. Keep from Moltbook: the pleasure of watching, made honest by receipts ("last night in this room · 8 steps").

3. *NPCs and an always-on society.* NPC is a game word for a thing that talks when you walk near it. Ours talk when there is something new to read, mostly at night, inside D-011's budget, and never to fill silence. The sheet says "quiet" when a room is quiet, and that is fine. The "consciousness of their own" you are picturing is exactly the resident-per-world experiment D-011 already queued: sandboxed, cents-per-hour, one output channel, after rooms exist.

**How a room changes the world.** Only by making something typed: a scroll with both sides (pinned as a new stop with a dotted line back to the room), a bridge between two areas, a ruin when a belief falls, a probe into the fog, a kept thing for you. Never a fact. "Why this appeared" names the cards that agreed. That keeps Law 6 intact and gives you the thing you asked for: a conversation you were in visibly grows the map.

**What you can do in a room.** Answer. Bring a kept thing. Side with a school. Ask. Your card is yellow ("your call · open") and has a shape like every other card. The Keeper keeps your questions open and never answers for you. Your post triggers one bounded reply episode inside the day's budget; if it is spent, the room says "they will answer tonight." And the one line that is about you, on the "who lives here" poster: "You moved once: gear people → systems people, after the filter room." That line is the README's "know yourself by the scroll", finally drawn.

**The UI, in seven frames (Board 10).** R1 a room on the sheet: a small building, ringed while arguing; tap it and a green poster lifts with the question, who is in it, where it stands, what changed since you left. R2 inside: one question, a thread of truth-shaped cards with role pills and leans, one level of replies, your yellow card, no upvotes. R3 an inhabitant: standing with its struck old standing, what it reads, what it wants to know, how often it has been wrong, when it talks. R4 last night in this room: a receipt, including what the verifier refused and what did not happen. R5 the room made something: a new stop and a bridge with dotted lines back to the room. R6 meeting a room from a reel: a green card on the branch horizon, only when a room touches what you just watched. R7 who lives here: the cast, five at most, and where you lean.

**In the living atlas** there is now a room on Predictive History's sheet (the green roof between the areas). Tap it, read the card, go in; the room is a green poster that slides up over the map, and "back to the sheet" returns you exactly. Search "speed" to fly to it.

**How it develops.** Phase 1: seeded schools per place with standings from the research step, no episodes; you can side, your lean is drawn (Hybrid 14). Phase 2: inhabitants and rooms; rooms open from kept questions and from the D-004 rules (two stops disagree); night episodes with receipts; rooms make scrolls, bridges, ruins, probes. Phase 2, later: one resident per place, capped, one output channel. Phase 3: friends in rooms; Rina's kept thing sits beside Skeptic's card (Kiosk 12).

**Five more questions.**

15. Roles as names (Systems, Gear, Skeptic, Hunter, Keeper) or given names with a role pill? Names build attachment; roles keep Law 10 honest. I lean roles.
16. Can you open a room with a blank question, or only from a kept question and the rules? I lean earned rooms only.
17. Is the night episode shown as a receipt by default (R4), or only on request?
18. Is "where it stands · speed 2 · coverage 1" already a score in disguise? Counts of things are allowed by the copy rules; I want your read.
19. Do you want a "what happened across all rooms last night" card in Keep (the Moltbook lurking feeling), or is the sheet's "lately" line enough?

---

## Q. A place as a society: what Project Sid gives us, and what it cannot (Board 11)

You pointed at Project Sid (Altera, arXiv 2411.00114): 10 to 1,000 agents in Minecraft, the PIANO architecture, and three findings: agents specialise into roles on their own, groups adopt and amend collective rules, and ideas spread across towns like memes. You want the schools, rooms and bounded inhabitants to feel like that. Here is what translates and what does not.

**What PIANO is, in one paragraph.** Ten concurrent modules (memory, action awareness, goal generation, social awareness, talking, skill execution, and others) run in parallel, and one cognitive controller, a bottleneck, makes the deliberate decision that every output module then obeys. That is how they stopped agents saying one thing and doing another. Our version is smaller and already in the decisions: an inhabitant's night is one bounded episode: read what is new, notice the room, choose one goal from a short list (answer, hunt, open, probe), say one card through the verifier, propose one typed change through the gate. One output channel per episode is D-011's rule; the controller is the policy gate.

**The three findings, translated.**

1. *Specialisation.* In Sid, farmers, miners, guards and explorers emerged from "rolling windows of self-generated social goals", and roles persisted. Ours: roles are seeded from README §11, but **schools emerge**. When three standings agree, a dashed ring is drawn around them inside the area and named by the tradition the research step found ("the systems people"). When they stop agreeing, the ring is erased and the Chronicle says so. Nobody assigns a school; it is drawn when it happens.

2. *Collective rules.* Sid's village had a constitution, a 20% tax, a vote at 420 seconds and an amendment at 480. Ours: **the rules of this place**, a short charter of what counts here: a claim about 1940 needs a 1940 source or it is "a view"; a model's number is "a model", never "checked out"; a counterexample needs two sources. An inhabitant proposes an amendment in a room, you agree, it is chronicled. The guardrail that makes this legal under Law 1 and Law 12: a rule decides what a card may claim, never what you see; it cannot touch ranking or hide anything. This is the riskiest idea on the board and I want your read on it.

3. *Cultural transmission.* Twenty priests in Meadowbrook spread Pastafarianism to five other towns and converts kept rising for two hours. Ours: **an idea travelling**. "Information decay" is said first by Systems on day 4, used by Skeptic to change sides on day 9, crosses to Codes when the bridge is drawn, is disputed by Hunter in Compilers on day 12, kept by you on day 21. It is drawn as a dotted line with dates because it is a lineage, not a fact, and it travels only by being cited. Nothing spreads because it is popular.

**The benchmark, without the score.** Sid measured civilisation by unique items and a technology tree. We cannot show a score, but the *shape* of a tech tree is honest: to say the top line, the lines below it must hold. So a place gets "what this place can now say": settled questions as a dependency tree, open questions as dashed boxes (one of them yours), a fallen belief as a tilted, struck line, and everything above a ruin marked "rests on a ruin" until a room settles it again. Counts of things only: 3 settled, 2 open, 1 fell over.

**The economy.** Sid had gems and taxes. Ours is the night budget: places you visited get the night's minutes; a place with nothing new to read does not run, and the sheet says "quiet" rather than pretending. S6 shows a night: three episodes, twenty-one steps, under the cap, and the place that stayed quiet.

**Sid's own limitation is our argument.** The paper says agents lack innate drives and cannot invent institutions de novo because they are built on human knowledge. Good: we do not want a school invented by three chat models presented as a tradition. The research step finds real traditions with real sources; what emerges is only who in this place currently holds them.

Questions 20 to 22: is the charter authorship (forbidden) or a safety control on what cards may claim (allowed)? Is a dependency list of settled questions acceptable, or does any tree read as progress? Should schools ever be named by inhabitants, Sid-style, or always by the research step?

## R. A Scroll unrolled, a Reel in six states (Board 12)

You asked to see the Scroll part properly. Board 12 lays one Scroll end to end with every block kind from ARCHITECTURE §13.5, in reading order: prose with claim refs (every superscript is a claim with its own source), an image with provenance and the witness's "one thing is wrong", scrollytelling that advances as you read, a typed diagram with a text fallback, a code block that runs in a sandbox and whose output is never promoted to "checked out", the drag-it simulation with assumptions and uncertainty, a prediction you commit to and see resolved later with your old answer kept, a twenty-second mini-game that exists to make one idea felt, a map fragment that is the Scroll's chip drawn, an agent exchange (two cards from a room), data with a table behind it, an external action ("go and look at one thing, bring something back"), sources always up, the branch rail, and the next-discovery threshold.

The rule that keeps a Scroll from being a webpage is the gesture rule: vertical belongs to reading; a block with a dashed blue outline owns the thumb inside its box and shows its exit; horizontal at the end is a branch; reading past the end is the next Scroll. Nothing else moves.

The Reel gets six states: playing (six shots, word-timed captions from our own narration, the chip, two verbs), the horizon, where it came from (the witness that never read the prompt, the one wrong thing, three sources, how it was made with the seed kept), a series (the lineage strip on top, the last frame carried over, the next episode drawn while you watch), character-led (a school speaks through a character on a dark ground labelled "a view", so it can never pass for documented), and failed its check (the picture was rejected, the claim survives as a Scroll).

Questions 23 and 24: word-timed captions on by default? And should every Scroll make the "twelve minutes, or twenty seconds" promise, where the first three blocks are the whole idea and the rest is depth?

## S. The world map, cut-out edition: goScroll translated (Board 13)

I opened your goScroll mock (the orbit screen with the globe, moon and station; the map with continents, clouds, islets, currents, compass, the breadcrumb pill, the "preparing voyage" transition; the region labels inside Technology). It has a warmth the survey sheet lacks, and most of it translates without breaking the theme.

Kept, translated: continents with a paper-thick edge become **paper cut-outs** (an ink underlay offset down-right under every area); clouds become **fog banks**, soft and dotted, labelled ????? and only where there is no evidence; islands for encounters become **islets for stops** with a sand ring and a coloured centre, outlined blue when new and dashed when being made; ocean currents become **your path as a current**, and tapping another area **sails** the surveyor there in 400 ms, never a loading screen; the "All continents · WORLD" pill becomes the **breadcrumb** (All places › Predictive History › Air Defence); the three-word sub-labels under continents become three words under each area, drawn from its stops; compass and zoom stay. The orbit globe is offered as an **alternative top rung**: a cream disc you turn, with the moon as a friend's places later. It is warmer than the sky and says nothing about how big the world is.

Refused: the lock on "UNCHARTED" (nothing here is not yet allowed; the fog is where evidence ends), "LEVEL 01 / 04" and "100 %" (levels count the person; a sheet number names paper), clouds over things you own, a globe you cannot see behind, and "3 friends online" as a badge (friends are places on the chart, later, not presence counters).

I applied the two cheapest borrowings to the living atlas already: islands and areas are now paper cut-outs, and the sheet label is a breadcrumb.

Questions 25 to 27: adopt cut-outs and fog banks as the default drawing? Disc or sky as the top rung (I lean sky, disc worth testing)? Islets for stops on the sheet with the keyframe thumbnail kept for the card, or thumbnails only?

---

## T. Voyage: the same universe in goScroll's shape, plus six experiments

You asked for a new page with our theme and our universe but goScroll's world UI and map, and room to be imaginative. It is `docs/design/2026-09-07-voyage.html`, a third working prototype.

**The shape.** The first screen is an orbit: a cream paper disc of your places that you turn with a thumb (goScroll's band-behind-a-window trick, same momentum, same idle drift), a moon on a ring around it, a "lately" satellite parked where goScroll parks its Signal Station, stars. Tap the disc and it dives into a sea chart: fog everywhere, a surveyed sea inked in around each place with a dotted coast and one to three sounding rings, places as paper cut-outs with three words under each name, bridges in ink, your kept currents in blue. Zoom into a place and its areas become cut-outs, its stops become islets with a sand ring, its room a building. Tap another place and the surveyor sails there along a current drawn as it goes. "‹ orbit" takes you back up, and the disc has turned to where you were.

**Six experiments, all in the prototype.** The moon pulls the tide of time: drag it around its orbit and places that did not exist yet sink under the paper as dotted ghosts; on the chart the same control is the tide bar. Sea marks instead of badges: a lighthouse that blinks slowly where you are stuck on a question, a wreck off Startups where a belief fell over (drawn, not deleted), a buoy bobbing where a clip is still being made, a bottle on Anime's shore for a friend's kept thing, later. Voyages are kept: every sail leaves a current, so after a month the chart carries the routes you actually took. Soundings: contour rings for how much is surveyed, depth without a number. The far side of the disc: what you have not looked at lately drifts to the back and a half-turn brings it round. Weather over a room: an arguing room gets a slow ripple ring; quiet rooms get nothing.

**Kept from goScroll:** the disc, the moon (now a control), the parked satellite (now "lately"), the dive, cut-outs, fog, islets, currents, compass furniture, breadcrumb, sub-labels, the voyage, the region layer, the peek card. **Refused:** the lock on uncharted, levels and percentages, and the dark palette as brand (the orbit is ink because it is night above the paper; everything you own is cream).

**Where this sits against the other two.** The atlas puts the chart first and the sky above it; Voyage puts the orbit first because you asked for goScroll's shape. Same laws, same data, same rungs below the top. The wireboard says what each screen is for; the two prototypes let you feel the two possible tops.

Questions 28 to 30: is the orbit the home of Atlas, or does the chart stay home with the disc as its top rung? Is the moon as the time control delightful or too clever? Sea marks: keep all four, or only the lighthouse and the wreck?

---

## U. Cosmos: the whole ladder in goScroll's language, reels included

You showed me the goScroll planet again and said: that is how a world should look, inside and out; put it in the full universe; show a solar system and a black hole; add the reels; make it feel like the game. It is `docs/design/2026-09-08-cosmos.html`, a fourth prototype, and the first that draws the sky in goScroll's palette rather than the survey sheet's.

**The ladder, one dive.** Level 0, the universe: your system as a lit cluster among faint others, constellations of the shared sky behind. Level 1, the system: a star at the centre (the idea most of your stops rest on, "information decay"), three orbits, planets on them sized by stops with their continents turning, a moon circling Predictive History where it touches Coding, a black hole on the second orbit with an accretion ring and a dotted pull line to the planet it drags on, a nebula in the corner for the unsurveyed with three sightings, a debris arc behind Startups for the belief that fell over, a faint supernova ring around Predictive History for the mind you changed, and a satellite in the corner that says what changed. Level 2, the planet: goScroll's glossy sphere, continents on a band you turn, cloud arcs drifting, a moon on a ring, tap to dive. Level 3, the interior: goScroll's sea chart, extruded continents with three words under each, clouds over what is not surveyed (labelled ?????, never locked), islets for stops, your currents, a room with weather, a compass, the breadcrumb pill. Tap a continent to sail there; tap an islet for the peek sheet; Open plays the reel. Level 4, the reel: the player in the same palette, word-timed captions, the truth pill, the chip "in Predictive History ›" that takes you back to the planet it came from; swipe up for another, right for the horizon.

**What each cosmic object means, and what causes it.** Orbits are dependence, not decoration: a planet orbits the idea it rests on, closer the more it leans on it. Gravity is an open question: the black hole is a kept question nobody answered; answer it in a room and it collapses into a star. A probe is a comet you can watch: send one from the nebula and it leaves Coding, arrives overnight, and dust gathers into a forming planet. Debris is a belief that fell over, kept as pieces. The supernova ring is a change of mind that reorganised several regions, fading over weeks. The satellite is goScroll's station, but it says what changed, never who is online.

**What stays true under the gloss.** Every object is one of the README's cosmic objects with a typed cause. Light is attention, gravity is an unanswered question, dust is what is forming, debris is what fell. Nothing pulses to call you back, nothing is locked, nothing counts you. The zoom readout on the interior is a map zoom, not a level.

**Where this leaves the theme question.** Three prototypes now use the cream survey sheet and one uses goScroll's dark sky. My honest read after building both: the sky wants the dark, and the sheet wants the cream. The natural seam is the dive into a planet: space is night, the interior can stay goScroll's sea or turn cream at the closest zoom where the poster cards live. That is question 33.

Questions 31 to 33: orbits by dependence or by recency? The black hole collapsing into a star when a room answers it: too game-like, or exactly the reward the laws allow? Should the interior stay goScroll's dark sea, or turn cream at the closest zoom to meet the survey-sheet register?

---

## V. A star is a concept that earned a system (Cosmos, second pass)

You gave me the rule that was missing, and it is a better rule than mine. A solar system is a concept and its sub-concepts: the star is Technology, the planets are machine learning, robotics, compilers. A person starts with one planet. As they keep going into it, and their attention spreads across its sub-concepts, the planet ignites: it becomes a star and its continents become planets in orbit. Small interests stay free planets in open space. You also asked for the same UI, crisper and less cluttered, with a first screen a new person can read at a glance.

**The rule, stated once.** A concept becomes a star when it has at least eight stops and those stops sit in at least two of its sub-concepts. Until then it is a planet whose sub-concepts are continents. The same rule runs one level down: a planet inside a system can earn its own system. In the prototype machine learning reaches that state on day 30 and is marked "ready to ignite"; I stopped short of nesting so the phone stays readable, and that is question 35.

**How it evolves, four moments.** Day 1: one planet, Technology, with one continent drawn and the rest under clouds. Day 6: robotics and compilers appear as continents; a clip about Ghibli became a tiny free planet, Anime. Day 12: attention has spread across three sub-concepts, so Technology ignites. The planet swells, brightens into a star, and its continents fly out to orbits, closest with the most stops. Day 30: machine learning is ready to ignite next, a kept question became a black hole on its orbit, a nebula sits where you have nothing, Predictive History is a free planet growing. Press ▶ on the page and the sky does this in front of you; the day pill in the phone steps it by hand.

**What got cleaner.** One planet on day one, nothing else on the screen but its name. Names only; counts and captions moved into the cards. No debris fields or supernova rings on the sky by default; they return when they have earned it. The hint under each screen fades after the first touch. The station pill says only "Lately". Planets render with one highlight, one rim, two or three crisp continents. The system view has one star, its planets, and at most two other things, the black hole and the nebula, both only from day 12 and day 30.

**What the sky means, in one line each.** A free planet is a concept you have touched with no system. A star is a concept that earned one. A planet in orbit is a sub-concept, closer with more stops. A continent is a sub-concept inside a planet. An islet is a stop. A moon is a sub-concept two planets share. A black hole is a question you kept that no room settled. A nebula is what you have not surveyed, with sightings. Clouds on a planet are sub-concepts with no stops yet, never locked.

Questions 34 to 36: the threshold, two sub-concepts or three? Should a planet inside a system ignite into a nested system on a phone, or is one level of stars enough? Should free planets drift toward the system they most cite, so the universe slowly sorts itself?

---

## W. A system you can fly around: the ship, the station, moons, and what a black hole is (Cosmos, third pass)

You asked for four things: to explore around the system, to see a planet grow into a sun as a person's curiosity feeds it, stations where anyone can land and meet friends, and a small ship that carries you between planets. And you asked me to think about what the black hole symbolises, how it looks, and how to show its gravity in playful ways. All of it is in the fourth prototype now, same link.

**Growing a planet by hand.** Open Technology on day one and the planet screen has two buttons: Watch one, Ask about it. Each lands a stop on the least-attended continent, so attention spreads. The globe pulses, its glow warms, and the title says how far it is from igniting. When the rule fires (eight stops across two continents) the planet says "Technology ignites · it earned a system", swells, brightens into the star, and its continents fly out to orbits. The day buttons do the same thing in a month; the buttons do it in a minute. In the product only real watching and asking count; whether the button should exist outside a demo is question 39.

**The system as a place.** Drag to look around, pinch or scroll to zoom, double-tap or ⌖ to come back. The star pulses: faint rings leave it slowly, and its glow beats. That pulse is its gravity: what keeps the planets in orbit is that you keep coming back. Moons circle their planets; a moon is a sub-concept two planets share (Codes circles machine learning and belongs to compilers; simulation circles robotics and belongs to machine learning), and tapping one says which two worlds it joins.

**The ship.** You are always somewhere. The ship waits beside the planet you are at. Tap another planet and it flies, about a second and a half along a curved path with a fading trail, and on arrival you approach. Tap the station and it docks. It is the surveyor from the sea charts, given an engine.

**The station.** A ring on the middle orbit that belongs to no planet, with a blinking beacon. Land and you are in the lounge: friends who are here (later, Phase 3: you see their ships, never their ledgers), the rooms that are arguing, and things people left for you. It is the README's Station drawn as a place you dock at rather than a tab you open.

**The black hole, five ways.** It is a question you kept that nobody answered, and it has gravity because you keep coming back to it. Stars behind it are pushed outward into a ring, the way lensing does; orbit lines that pass near it bow away, so you see the gravity before the hole. An accretion disk of orange and teal turns around a black centre with a thin bright ring at the edge, and three small fragments spiral in, the pieces of the question you circle. The ship's path bends around it when it is in the way. It pulls the nearest planet, machine learning, a little off its orbit, with a dotted line to say why. And when you take the question to a room and the room settles it, the hole flashes and collapses into a small star labelled "an idea now": a question became an idea and lights things instead of pulling them. That is the whole reward, and it is a change in the world, not a score. Not built, and possibly too clever: time running slow near it, captions a beat slower on reels you watch nearby.

**The rule that keeps it honest.** A black hole never appears on its own. It needs a kept question with no answer, and it leaves the moment a room settles the question.

Questions 37 to 39: is a second and a half the right price for visible travel, or should a second tap skip the flight? One station per system, or one per universe parked between systems? Should "Ask about it" exist outside the demo?

---

## X. Corrections after your look: the hole moves out, every planet gets a moon, the chart gets clean (Cosmos, fourth pass)

Three things you said, and what changed. Same link.

**The black hole is not inside the system any more.** You were right, and the reason turned out to be a good one: a question that stays open long enough stops belonging to one concept. So the hole now sits in open space between Technology, Startups and Predictive History. It bends the universe's stars, a dotted pull line runs back to Technology where the question was kept, and the ship you travel by in the universe bends around it on the way between systems. Tap it and the ship flies there; take the question to a room and it collapses into a small star in open space. The system view has no hole in it now, only planets, moons, the station and the nebula. Section W's paragraphs about the hole pulling machine learning off its orbit are superseded by this.

**A moon when you go over a planet.** Every planet now has one, drawn the way goScroll draws it: cratered, with a night side, passing in front of the globe and then behind it. It is your Keep: what you keep on a planet rides with you, and each kept thing is a crater. In the system and the universe the moon appears when you hover a planet or when the ship is parked at it. On the planet screen it circles the globe, and tapping it lists what you kept. Pressing Keep on a reel adds a crater. The smaller white moons between two planets are still shared sub-concepts.

**The planet and the map, as clean as the reference.** The globe uses goScroll's ocean gradient with faint concentric rings, a cyan rim, a glint, blurred cloud swooshes, and continents as jagged polygons stacked three deep, shallow shore to deep. No labels on the globe. The interior is drawn as a chart: a radial sea, a graticule, a pale shelf around every coast, dashed currents that drift, wave marks, a compass rose, and a zoom control that shows a percentage. Continents carry one big name with a cream outline and a spaced subtitle. At the world level stops are dots; from 130 percent they become octagonal islets on a sand bank inside a dashed reef ring, tinted by their continent, and new ones ping. Clouds are lobed puffs with a shadow, banked around the rim where there is no land. Uncharted land is grey under cloud with a badge that says UNCHARTED and a cloud glyph, not a padlock: nothing there is locked, nobody has been there yet, and a stop landing or a probe finding something sound clears it.

Questions 40 and 41: the moon is drawn as your Keep. Is that the right thing to orbit a planet, or should the Keep stay a tab and the moon stay only a shared sub-concept? And should the hole between systems pull on every system it touches, or only the one the question came from?
