---
status: current
authority: design
note: read-only. The UI contract. Where it conflicts with PROMPT_SESSION_00 Part E on seed content, D-016 resolves it: the four worlds win.
---

# Design contract extracted from the two Claude Design sets (for the prompt)

## Files
- Kiosk: "KnowScroll Kiosk (standalone).html" — "theme 1d · kiosk", 25 surfaces, mobile 300x620 frames + desktop 1000x625 frames
- Hybrid: "KnowScroll Hybrid Set (standalone).html" — "the full set · two registers", 24 surfaces: 7 survey-sheet (navigation) + 17 poster (consumption)
- Both are Claude Design bundles (React runtime + template). Real font: Bricolage Grotesque (headlines, weights 500-800) + a monospace for small caps labels.

## Palette (from the SVG thumbnails + inline styles)
- ink #111214 (page ground for dark surfaces, outlines 3px)
- cream #FFFBF0 (paper ground)
- overlay cream #EFEADE / #E8E4DA (rift / tracing-paper overlay), sunk ground #E8E4DA-ish for "a view"
- blue #2C46E8 (primary action, reel player ground, "why this appeared" ground, places)
- green #14C79B (idea room ground, rest state ground, "checked out" pill)
- yellow #FFE44D (keep/save, "made up" ground, fixed band, rift keep)
- red #C2341A (still argued, failed check, "one thing is wrong") — a lighter orange-red #FF5A36-ish appears for "Money & power"

## Truth states = card SHAPES (Kiosk header block, "structural vocabulary")
| label (UI copy) | ARCHITECTURE.md truth_state | shape |
|---|---|---|
| checked out | documented | hard outline, square-ish corners, green pill |
| put together | synthesis | card inside a card (double outline) |
| a view | interpretation | no outline, quote bar, sunk ground |
| still argued | disputed | card split down the middle, red lower half |
| a model | modelled | cut corner, graph-paper ground |
| didn't happen | counterfactual | tilted, dashed outline, "off the record" |
| made up | fictional | blob corners, yellow ground |
| we got it wrong | correction | yellow band "fixed 12 aug", struck original |

## Tab bar (bottom, pill buttons, active = blue fill)
- Kiosk: World · Watch · Ask · Keep
- Hybrid: Atlas · Watch · Ask · Keep

## Surfaces (Kiosk numbering) → route/feature
01 first open ("Come here when you want to scroll. Leave with a slightly larger world." / your world starts empty / Watch something / no sign-up · no topics to pick)
02 your world home (blob map: places as filled ellipses, "you are here" tag, "?????" dashed blank places, "stuck" black dot, "9 stops", "Four places are still blank. Go somewhere and they fill in.")
03 zooming in (far out: "20th century · 4 areas" → area: Air Defence / Codes "2 places · 1 link" → place: The Filter Room with Library·14 / Theatre·3 / Workshop·1 / Stuck on·1; "Zooming shows more things, never bigger pixels.")
04 interdimensional cable (dark ground; LIVE pill; big current card with hatch thumbnail; next cards stacked with truth-state pills; "↑ something else → more of this · it never repeats what you swiped past")
05 interdimensional scroll (cream; stacked scroll cards incl. "a model · drag it" mini chart and "made up" blob; "every card shows how it was made → opens it")
06 reel player (blue ground; clip area 9:16-ish hatch placeholder "CLIP GOES HERE"; "checked out · 3 sources" header; huge headline "The side with more tanks lost"; one-line claim; "keep going →" row with a question chip "Why did that happen? →"; buttons "Not so fast" (red) / "Keep this" (yellow); tab bar)
07 branch horizon (paused · what's next; "…more tanks lost"; black card "you carry all of this with you: Your question · 3 sources · your guess · 1 kept thing"; three branch cards each with truth state + readiness: checked out/READY "Radio in every tank", still argued "Doctrine, not radios", didn't happen/MAKING IT "If France held the Meuse"; footer "nothing is picked for you / we don't count what you never saw")
08 scroll reader (cream; checked-out pill; big title; lede; body; superscript source refs; "a view" quote block; footer "↑ is reading until the end · → branches now")
09 interactive blocks ("this block owns your thumb"; a model with slider Reporting delay 8 min → Caught in time 52%; code block "change it" tracks = merge(plots, tol=2) / launch(tracks, delay=8) → 52% caught; put together · 4,100 people poll bar radar 62% / reporting 38% · you)
10 world view (blue; "a place in your world · Air Defence"; "You got here from a tank clip six days ago. Nine stops since."; Library 14 sources / Theatre 3 clips / Workshop 1 model / Stuck on 1 question; "next door: Codes, through 'information decay' →")
11 school of thought ("who gets the credit · Three sides of 1940": the gear people / the systems people · argued (red, "you lean here") / the doubters (a view); "You moved once: gear people → systems people, after the filter room.")
12 idea room (green; "3 here"; Rina brought a kept thing; you asked; "nobody has answered"; Bring something / Answer)  — SOCIAL, v1 OUT
13 rift · what-if world (overlay cream; didn't happen; "What if the delay were halved in June 1940?"; what changes table 52→71%, 12→9, night raids no change; "what it can't tell you"; Back to real / Keep this)
14 library & theatre (two landmarks; Library 14 held "every source you have actually met, in the order you met it"; Theatre 3 clips with seen/seen/new; "a landmark is a place in a world, never a third feed")
15 relics · keep, carry, run ("Kept · 7 things · all still run"; a model you can run: run/compare/carry →; your call · standing; still open; a frame "Plotting table, 03:40"; "these are not bookmarks, they open where you left them")
16 chronicle ("What changed · no streaks · no scores"; today: Air Defence and Codes joined up; 2 days ago: You changed your mind about radar (old answer kept, not deleted); 4 days ago: Something you believed fell over → ruin; "Four blank places are still blank. That is fine.")
17 why this appeared (blue; "Because you kept a question about decision speed."; bullet evidence; "not used: Clips we made but you never saw. Anything from a friend. How long you stared at one frame."; Less of this / Fair enough)
18 sources & truth state ("Where this came from"; what the clip shows (witness); "one thing is wrong" red card (wall map from 1943 — marked, not deleted); 3 sources with first-hand/argued tags; Keep all three sources)
19 friend's world (looking only) — SOCIAL, v1 OUT
20 blend · shared hour — SOCIAL, v1 OUT
21 restrained messages — SOCIAL, v1 OUT
22 ask (dark; question; grounded answer "from your 3 sources · 1 argued"; "this turns into a place, not a chat log"; Make it a scroll (with the model) / Open the workshop (test it) / Keep the question (unanswered); "ask about what you're looking at")
23 rest state (green; "That's a good place to stop."; "You changed your mind once today and left one question open. Both will still be here."; nothing refills on its own / nothing is waiting for you; Close it / One more)
24 system states: getting ready ("Two follow-ups being drawn · Quiet on purpose. Getting ready isn't choosing."), loading ("shapes land before words"), fixed ("we fixed this 12 aug · It lasted four weeks → Six weeks. Checked again. Your guess was made against the old number and still counts."), failed ("we didn't show it · This clip failed its check · It showed equipment that didn't exist in 1940, so you never saw it. → Read it instead"), offline ("Your world works offline · Seven kept things, four scrolls and the map are on the phone. New clips aren't. models still run"), blank ("nothing here yet · This place is still blank · ????? · Blank is honest. Not an error, not locked.")
25 privacy/pause/reset/export/delete ("Everything here is yours to stop": Pause everything; Friends see my places (never your guesses or kept things); Forget a place; Take it all with you (export); Start over, blank (reset, cannot be undone); "never worked out about you: Mood, politics, money, health. Only subjects and changes of mind.")
Desktop: 02 your world · desktop (left rail legend "what the shapes mean": a place you know / growing / stuck on / still blank; "lately" list; shortcuts wheel·zoom, space·watch, k·keep), 08 scroll reader · desktop (left: "in this scroll" outline + "you came from"; centre: reader with inline model; right: "sources · always up" + Keep this · K; → branch, ↓ next at the end, e · enter place)

## Hybrid survey-sheet register (World/Atlas only)
- cream ground with printed grid, coloured diagonal hatch per region, 3px outlines, numbered references 1–6 with a key, scale bar (1:1 000 000 → 1:250 000 → 1:50 000 → 1:10 000), sheet number "12/SW", "continues on sheet 13 → codes"
- 01 personal universe home; 02 semantic zoom (universe/system/world/region); 03 world view; 04 landmarks as buildings (Library/Theatre/Workshop/School) "A landmark is a building on the sheet. Its inside is a poster, not a map."; 05 rift = tracing paper overlay "not the record"; 06 friend visit; 07 blend
- "The grid is the tell. When it appears you are navigating; when it goes you are consuming."

## Copy voice
Plain, short, second person, no jargon: "kept things" not Relics, "checked out" not documented, "a place" not World, "stuck on" for black hole, "?????" for dark frontier, "fell over → ruin". No numbers-as-scores except counts of things ("9 stops", "3 sources").

## Example content universe used in the designs
1940 Battle of Britain / Filter Room / plot latency / "The side with more tanks lost" (May 1940) / rationing arithmetic / "Codes" (cryptanalysis) / "Money & power". Friend "Rina". Reuse this as seed world #1 so the shipped app matches the mockups pixel-for-word.
