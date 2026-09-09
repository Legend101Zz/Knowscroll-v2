---
status: draft
authority: discussion
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: The questions this design needs your reaction on before any of it is formalized. Numbered so you can answer by number. Where I have a lean, I say it.
---

# Open questions: where I need you

I have tried to design the whole engine rather than leave gaps, so most of these are "is this the shape you want", not "I could not decide". Answer by number; a one-line answer is enough. Where I have a lean I say it, and I have tried to make each question one that actually changes what gets built.

## The shape

1. **One Steward per universe, off the serving path, with proposal rights only.** Is that the "central intelligence" you had in mind, or did you want it to hold more authority (for example, over family weights or publication)? My lean: no authority over ranking, ever; the calibration block is what earns it trust, and we can widen its allocation rights later if its hit rates justify it.

2. **Names.** Steward, Cartographer, Composer, Quartermaster, Keeper, Verifier, Scribe, Projector. They are there so that every process has one word. Keep, rename, or drop the naming and use plain module names?

3. **The Ledger as one table with a dispatcher** rather than the existing per-kind tables as the source of truth. This is the biggest structural change to `ARCHITECTURE.md` §7. It is what makes replay and "why" possible. Are you comfortable that the existing tables become materialized views of the log?

4. **No perpetual loop anywhere.** D-011 queued a Headlong-style resident as an experiment. I am proposing we close that experiment: residents and the Steward are event-woken with a backing-off heartbeat, and that is final. Do you still want a continuous-thinking experiment somewhere, even a sandboxed one, or is "persistent in state, not in execution" the answer?

## The numbers that shape the universe

5. **Episode weights: 0.5 for watching, up to 6.5 for acting.** This ratio is the engine's whole stance on "behaviour is evidence, not proof". Too harsh on watching? Too generous on a single keep?

6. **Two independently viable children ignite a system.** You asked "2 vs 3". I answer 2 with independence and a deliberate route. Agree, or do you want the visible drama of a system to be rarer?

7. **"Star" is the hub of a system, and "load-bearing" is a property any place can earn** (brightness and pull lines). This keeps your vocabulary and the README's other meaning. Does that reconcile it for you, or do you want load-bearing to be its own object?

8. **A black hole moves to open space when it draws from two systems** (as you decided in the Cosmos v4 pass) and resolves only by the evidence contract. Should a resolved hole become a small planet ("an idea now"), as the prototype does, or should it stay a resolved hole with its history?

9. **Dormancy at 30 days below the retention line; archive at 150.** Rediscovery in one act. Do you want archived places visible at all (as faint sky marks), or fully out of view until rediscovered?

10. **Galaxies need three systems, two used bridges, and an organizing relation, and the model can veto the name.** You may use the product for a year and have one galaxy. Is that right, or do you want galaxies to be the normal state after a few months?

## The feed

11. **Engagement as a floor (viability ≥ 0.35), never a score.** Marks and returns are the objective. Do you accept that a session might be shorter because of this, and that we will only know from the substitution and residue measures whether it is working?

12. **Frontier ≥ 1 per window, 15% exploration floor, 5% random swap.** Too much outside? Too little?

13. **Channels** ("your worlds", "next door", "another dimension", "the argument", "from the rooms", "through a friend", "you left this") as the visible origin of every item. Is this the Interdimensional Cable idea done right, or is it too much labelling for a feed?

14. **Calibration over kinds of thinking** (no act above 50%, predict/manipulate/revise ≥ 15%). This is my addition; nothing in the founding docs asks for it. Keep?

15. **Cold start = a 4×4 door grid, no picker, no planet before three episodes on two days.** Should the owner's four worlds (D-016) be *your* door grid, and the general grid be for friends?

## Rooms

16. **Attention-funded cognition.** Rooms earn credits from your acts and spend them on nights; a room you ignore goes quiet and costs nothing. Should the credit balance be visible to you (a small "energy" mark on the room), or hidden so it never becomes a score to feed?

17. **Residents have names and roles; visitors are ephemeral and can be promoted.** Do you want residents to have names at all (the earlier pass leaned to roles only), and do you want to see a resident retire?

18. **The disagreement floor summons a visitor when everyone agrees.** Is that the right instinct, or would you rather a room be allowed to agree and go quiet?

19. **A resident may be invited into one other room on the same place**, keeping its journal. Do you like cross-room residents, or should each room's cast be its own?

20. **Reflex mode answers from memory and promises to check later.** This is what makes rooms cheap to talk to. Does "I will check tonight" feel alive or evasive?

## Social

21. **The two-context rule** (social exposure never writes your model; conversion needs your own act ≥ 4 hours later, or an explicit keep during the visit makes a sighting). Is the four-hour gap the right idea, or should a keep during a visit count as full evidence?

22. **A Blend's requests are paid equally from both people's budgets and owned by the Blend.** Fair? Or should the requester pay?

23. **Friends' public discoveries as a candidate source in your own Cable** with its own quota. Opt-in per friendship, or default on?

## Supply

24. **Retrieve before generate; briefs need a gap; no "fill the feed" ever.** This means some slots will be sourced Scrolls rather than reels when video is not ready. You said no filler; is a sourced Scroll in a reel-shaped slot acceptable, or should the window be shorter instead?

25. **Night pool $2, session pool $0.80 per session and $3 per day, $5 per day typical cap.** The heavy-month number is $60–90 in video. Is that the budget you expect for yourself, or should the night pool be smaller by default and grow only when the calibration block shows night briefs are getting marks?

26. **The session-start burst** (warm one continuation for the top two places on session start). It spends before you have done anything in the session. Keep, or only warm after the first swipe?

## Quality

27. **The editorial reference set is yours to choose** (~30 examples with a sentence each), and the judge is paused when it disagrees with you. That is real work for you every month. Willing?

28. **Monitors freeze a production lane and write a question instead of adjusting anything automatically.** Do you want any automatic response at all (for example, lowering the generated share when outcome-per-exposure falls), or is "ask the owner" always right at this scale?

## Things I am unsure about

29. **The Steward's `propose_hypothesis` tool.** It lets the model write typed hypotheses with `permitted_uses` limited to its own context and chronicle wording. Even that much might be more inference than you want a model to make about a person. Keep, or drop until there is a reason?

30. **Leiden over the route layer.** I have kept it behind a "≥ 40 routed concepts in a place" trigger. Should it exist at all in the first year, or should the substrate hierarchy be the only structure generator until a real case appears?

31. **Ask.** I gave it no proposal rights beyond a note to self. Do you want Ask to be able to open a room or request a probe directly ("go find out")? That would make the person a commander of research, which the laws discourage, but it might be the most natural thing to want.

32. **Where the sky comes from.** I seed the substrate from an editorial concept map of a few hundred concepts and grow it only by research. Is that enough of a universe to be "almost infinite" at the top rung, or do you want the sky populated from a public ontology (Wikidata-scale) from day one, with the risks that brings?
