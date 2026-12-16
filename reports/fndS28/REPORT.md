# fndS28a - background rattle + stage 2 bell trap

Base: fndS27a (main edbaf035).

## 1. Rattle (constant on stage 1, louder near enemies, heard almost everywhere, not music)
Cause: the fndS26 gait sounds (js/fnda26.js). On stage 1 the enemies are mostly in state "idle" with awake=0, but many of them
wander around, and their walk phase advances, so they play footsteps. Bats play wingbeats from a clock (e.t), even when perched
and standing still (one perched bat: 0 movement, about 2.4 wingbeats/s). Steps were audible out to 13 tiles, so with several enemies
this ran about 5-8 step/wing sounds per second across the stage. Steps still played with enemies frozen in place (still test:
146 in 20 s, 121 of them wingbeats). SFX.play logs show no 'rattle' on stage 1. The hall echo adds some ring, but the sounds are the steps.
Fix (in fnda26 stepTick, audio only):
- move: ground enemies only step while really moving (> 0.12 tiles/s smoothed); flyers only flap while awake or moving.
- seen: no steps from hidden/ambush or still-rising enemies, or enemies with no line of sight.
- gap: at least 0.3 s between steps of the same enemy.
- dist: range 13 -> 9 tiles, steeper falloff; bone/skitter steps 30% softer.
Boss tells untouched. Measured stage 1, 20 s: steps 132 -> 76 normally; with enemies held still 146 -> 50.

## 2. Bell trap (stage 2)
Cause: the m38 set-piece "great bell" (LEVEL.m38rooms, kind bell) is a round blocker (solid 0.55 + player radius 0.24) in m38's
blocked() wrapper. Walking in stops at the edge, but anything that places the player directly (e.g. blink/pierce landing behind a
foe, crowd unstick) can put the player inside the circle. Once inside, every small move step is still inside the circle, so the
player cannot move in any direction. Repro: put the player at the bell centre on stage 2 and press W/A/S/D: distance stays 0.
The reliquary and altar use the same collider and trap the same way. These rooms appear on stages 2-10 depending on seed (stage 1 has none).
Fix: new js/fnds28.js checks every 50 ms; if the player is inside one of these colliders (same test and z rule as m38), it moves
them to the nearest free spot just outside. After the fix the player is pushed out to ~0.83 tiles and can walk away.
Striking the bell still works (cooldown starts, same as with the fix off).

## Switches
?fndS28=0 master (fndS27a behaviour), ?fndS28move=0, ?fndS28seen=0, ?fndS28gap=0, ?fndS28dist=0, ?fndS28bell=0.
