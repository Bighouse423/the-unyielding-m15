# fndS30a: fun pass (owner "do it all!")
Base: main dd7167ad (fndS29a). Master switch ?fndS30=0 (= fndS29a exactly).

## What each part does
1. hit (?fndS30hit=0): a regular foe now flinches away from the blow (sword swing side / whip / shot direction) instead of a coin flip, gets a short sideways shove, and holds a slumped pose briefly after heavy hits. Drawn only; bosses untouched. Lasting wound marks are built but OFF (opt-in ?fndS30marks=1) because the owner flagged red blotches on hurt foes (t759u).
2. style (?fndS30style=0): one toast "STYLE  D..SS" after a fight calms down (3+ kills), plus a BEST STYLE line on RUN HIGHLIGHTS. Nothing during fights or bosses.
3. chase (?fndS30chase=0): Codex RECORD page 2 gets vault / token marks and a gold star per complete stage row. Feats PACKRAT (every vault you pass, in one winning run), NO REST (win with no shrine REST), SKINFLINT (clear a stage under CURSE PACT): feats 105 -> 108. Mythic first finds: stage 5 vault offers Thornwheel, stage 8 vault Vesper Rose, first full pick after the Black Baron offers Hollow Crown (once per save each; old unlocks remain the fallback).
4. medal (?fndS30medal=0): best kill time + most parries for 11 bosses, gold/silver/bronze, toast at the kill, Codex RECORD page 3 (Down from page 2). Pars are estimates (75-170 s); no real kill-time data yet.
5. parry (?fndS30parry=0): perfect parry / perfect dodge = gold-white ring at the crosshair (scaled by the flash setting), an ElevenLabs ting, +0.035 s hit-stop on the next riposte hit (inside the 0.22 s cap). Timings unchanged.
6. flour (?fndS30flour=0): first time per save a weapon card is taken (stage 3 / 6 unlocks), a glint + gold motes on that hand + its own sound when play resumes. Never blocks input.
7. crypt (?fndS30crypt=0): first Sealed Crypt per run drops a reliquary that opens the usual 3-card boon pick instead of the vial.
8. puz (?fndS30puz=0): stage 7-10 puzzle rewards 8-10 shards (run gate 8, s8 9, s9 10, s10 10); stage 10 chains now need the order shown by which chain glows first (0.8 s each). Hint text for that room updated.
9. gate (?fndS30gate=0): stage 7 run gate 3.2 s -> 2.2 s. Measured (4 seeds, sprint 5.7 t/s): plate -> gate cell 0.58-0.70 s, -> latched 0.80-0.97 s. 2.2 s = 2.27x the worst latch (>= 1.8x). The gate also stays open while you stand in it.
10. chapel (?fndS30chapel=0): Quiet Chapel heals 15% (was 30%); the scene and lore card stay.

## Checks (port 8996, rebased tree)
- ks 34 cases 0 errors; samemap 0/50 on and off; sfxchk 235 OK (new sounds load lazily on their own bus)
- pubcheck 123 PASS + 3 known fails + 1 explained: the m21a feat-count formula expects 105, now 108 (the 3 new feats)
- errsweep 6 seeds 0 errs (1 load-timeout issue); freshtest clean; boss_all 10/10 sealed
- stab stage 1 (5 off/on pairs): median off 19.26 ms, on 19.25 ms; stabboss 1/5/10 equal within noise
- live fights 4 runs, 0 errors; headless probes: crypt pick returns to play, s10 chain order, style toast, Codex pages

## Sounds
ElevenLabs sound effects v3 (owner account, about 7 credits): ting, flourish, chime. js/fnds30snd.js (33 KB), loaded 6 s after start.
