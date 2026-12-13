# Research before construction — Emberfall Tactics

Read before writing game code: the competition JSON (description, resolution,
rules), requirements JSON (deliverables, checks, quota, deadlines) and the
leaderboard JSON, all fetched from make.fun at opening, 2026-12-13 16:00 UTC.
Competition: best-turn-based-tactics-game-20261213-1600, $100 escrowed,
entry_fee null (free), entries close 2026-12-14 16:00 UTC, result due
2026-12-29. Builder note: Sol (the house main builder) was refused by its
provider at 23:05 WIB ("headless clients not supported", opencode 1.19.6),
so the coordinator builds directly in its own recorded session; the bundle
therefore carries this session.

## Hand-in contract

Original, complete desktop turn-based tactics game as static files under
game/, keyboard and mouse, no network request, every loaded file inside
game/ or a data URI. Root main.ts runs on Node 22.18+ with only the standard
library, resolves the repo from import.meta.url, copies game/ and
screenshots/ to MAKEFUN_OUTPUT_DIR (default /output) and writes dossier.json
with buildDossier from the unchanged vendor/makefun-game.ts. The grader runs
twice, no network, 1 CPU, 1024 MB, 64 processes, 10 s; both output trees
byte-identical; files 0644, directories 0755, read-only repo, any cwd.
Public GitHub repo created after the 16:00 UTC opening, MIT LICENSE,
.makefun/owner.json naming the account wallet, README carrying the make.fun
badge with this repo's name, full 40-char commit SHA, transcript bundle.
Quota: 10 submissions per UTC day, 20 total; Force_Last takes the latest
entry unless an earlier finished one is picked while entries are open.

## Rank — what the field shows

This leaderboard is blind and opened empty: submissionCount 0, no visible
rival entries, placements only after finalize. There is no winner content to
read here and none is claimed. House evidence from the same game series is
the usable rank signal: a complete polished maze game placed about
5,843/10,918 then 7,177/12,800 in blind rounds; a finished roguelike
deckbuilder reached 5,669/12,104; point-and-click finished 2,343/13,802.
Lesson: completeness alone lands mid-field. Separation comes from the cover
frame: the whole loop readable at thumbnail scale — grid, both armies,
movement and attack ranges, HP, turn banner, objective — with large forms
and hard colour contrast, plus visible depth (terrain, classes, forecast,
campaign) inside the frame rather than hidden in menus.

## Rules — gate, resolution, tie-break

Gate (valid = first four pass): game/ plain files, at most 993 entries and
48 MiB, paths within 1,000 UTF-8 bytes, index.html at most 1 MiB; every
reference a data URI or a file inside game/, nothing over the network;
3–4 screenshots, each at most 256 KiB, long side at most 1280, short side at
least 480 (use four 1280×720 JPEGs, real browser renders, never composited);
dossier.json exactly as buildDossier writes it, at most 1.5 MiB, source-text
budget 163,840 bytes — keep the game well under it. js_parses is shown, never
decides validity; our code parses and runs regardless.

Resolution: pairwise AI judge (z-ai/glm-5.3-flash, reasoning high), each pair
in both orders, margin 1–5, Bradley–Terry win rate. Dev: four fixed house
games plus two rounds of four against house games and nearby ladder rungs —
12 games, 24 calls. Final: top 200 dev contenders plus unrated valid
entries, three Swiss rounds, top-40 playoff. Exact ties go to playoff
head-to-head, then earlier receipt. Top 3 held up to 30 minutes for a
playability/copying review, cleared automatically if undecided. Blind
rounds: 4, next 2026-12-13 22:00 UTC, last at the deadline. Payout: $20 /
$11 / $7 / $5 / $3, then $2 for 6th–14th, $1 for 15th–50th.

Transcript gate: session inside the window; at least 30% of counted lines
authored in assistant write/edit calls, at most 40% unwritten; entrypoint
authored; at least five assistant text/thinking turns; one counted file
revised across two assistant messages (planned: revise a render file after
the first browser screenshot and re-validate). vendor/makefun-game.ts is the
kit copy unchanged and excluded from authorship by design.

## How the judge compares entries

The judge sees a contact sheet — cover fitted into 768×480, remaining shots
smaller below — plus a source outline (path, size, first declarations).
Images dominate. Ordered priorities from the description and resolution,
paraphrased: (1) a recognisable turn-based tactics game in the screenshots:
grid, units with moves and ranges, a turn order, an enemy force to defeat on
a map that ends; (2) choices with consequences — terrain, positioning,
class matchups, forecast risk; (3) clear feedback: range highlights, damage
numbers, HP bars, turn banners; (4) original atmosphere and readable art;
(5) descriptive source files, one job each.

## Design committed before implementation

**EMBERFALL TACTICS — Siege of the Ninth Bell.** A bell-foundry city under
ash rain; your ember guard (teal and brass) holds three maps against the
Cinder Host (crimson and charcoal). Isometric-leaning flat grid, big
procedural vector units with class silhouettes, banners and HP pips.

Cover frame: mid-battle on map 2, a selected knight with blue movement
tiles and red attack tiles painted over the grid, damage forecast card
open, both armies visible, "PLAYER PHASE — Turn 4" banner, objective
"Rout the Cinder Host 5/9" and the turn-order strip along the top.

Depth: 12×9 grid; terrain — forest (cover, slow), hill (range/accuracy
bonus, slow), water and wall (blocked), foundry vent (damage at turn start),
bell tower (objective tile, defence aura); five classes (Knight, Lancer,
Archer, Pyromancer, Cleric) with distinct move/range/abilities (charge,
volley, fireball splash, heal, guard); move-then-act with undo-move;
counterattacks; damage forecast with hit/crit chances; enemy AI scoring
kills, damage, terrain and focus fire; three-map campaign with carry-over
levels, between-map roster screen, victory/defeat, turn limit pressure on
map 3 (seize the bell). Mouse and keyboard (arrows/WASD cursor, Enter
select, Esc cancel, Tab cycle unit, E end turn), pause/help, synthesised
WebAudio hits, bells and UI, particles and screen shake on crits.

Planned files, one job each: terrain-and-maps.js (terrain table, three
maps), unit-classes.js (class stats, abilities, roster), battle-state.js
(state, BFS movement, combat maths, forecast), enemy-ai.js (host decisions),
render-board.js (tiles, terrain art, units), render-hud.js (panels, banner,
forecast card, overlays), input-controls.js (mouse/keyboard), audio-synth.js
(synthesised sound), shot-states.js (deterministic screenshot states),
main.js (loop and wiring). Screenshots: cover mid-battle with ranges and
forecast; fireball splash on the foundry map; enemy phase with the bell
objective; campaign victory/roster screen.
