# Hardwood — Game Design Reference

A from-scratch basketball career sim: freshman year to the pros. This file is the
single source of truth for scope decisions made with the player before/during the
build, so every system stays consistent across a very large build. Update it if a
decision changes; don't let code and this file drift.

## Core identity

- **Name:** Hardwood. Tagline: "Live the game, one possession at a time."
- **Genre:** Basketball-only career sim. No unrelated life-sim systems (no jobs,
  crime, politics, business, generic life events). Family background is kept, but
  only insofar as it affects basketball access (private coaching, AAU/travel teams,
  equipment) — not a general life simulator.
- **Platform:** Mobile-first, portrait, phone-shaped (~430px column), same tested
  layout pattern as the prior project.
- **Tech base:** Built from scratch — new engine, new game logic, nothing copied
  from the old life-sim's sportsEngine. Same proven tooling (Vite + React 19 + TS +
  Tailwind v4 + Zustand + vitest), since that choice was about not reusing the old
  *game logic*, not the build tooling.
- **Branding:** Everything (leagues, conferences, schools, teams, the pro league
  itself) is fictional — no real NBA/NCAA/school names, avoiding trademark issues.

## Starting the game

Character creation is a real creator: name, gender, appearance, jersey number,
hometown, **and a choice of origin pathway**:

- **USA Pipeline (default):** Age 14, freshman year, unproven walk-on. Nothing is
  handed to you — the first thing you do is try out for the freshman/JV team, same
  earn-your-spot philosophy the old game's tryout system proved out. Then: 4 years
  of high school → recruiting → college (optional if draft-elite) → draft → pro →
  retirement.
- **International Pathway:** Age 14-16, joins a professional feeder academy/club
  overseas instead of a US high school. Develops as a young pro in an overseas
  league. Can stay overseas long-term as a career, OR declare for the same draft
  once age-eligible and cross into the US pipeline's pro stage. A genuinely
  different route, not just flavor text on the same track.

Position is chosen as a *preference* at creation (PG/SG/SF/PF/C or hybrid), but can
shift over a career if development pulls a different direction (coaches/scouts may
reclassify a player, e.g. a 6'2" ball-handler who becomes a lights-out shooter).

## Tryouts & making a team

Reuses the *principle* proven in the old game (a real, attribute-driven chance to
fail; making a team ≠ starting), rebuilt fresh for this engine:

- A tryout evaluation is computed deterministically from real attributes +
  circumstances (skill, athleticism, coordination, effort, experience, potential,
  program-tier access), then a single RNG roll resolves pass/fail.
- Failure is a real, permanently possible outcome, recorded in the player's career
  history — not something that eventually always succeeds via secret retries.
- Making a team starts you on the bench. Coach trust (built from real in-game
  performance) earns rotation minutes, then a starting role — never automatic.

## Family access (kept, basketball-scoped)

Family wealth tier (auto-generated: poor / working class / middle class / upper
middle class / wealthy) gates *access*, not talent:

- Wealthy families: private coaching, AAU/travel programs, camps, transportation,
  better equipment/nutrition.
- Poorer families: fewer paid programs, but a real path still exists — community
  leagues, hustle, getting noticed by a scout, earning a scholarship/opportunity.
- A wealthy prospect with every resource can still fail on ability/work ethic; a
  poor prospect can still become elite. Money buys access, not outcome.

## Gameplay format ("manage + watch, light choices")

No arcade movement/shooting mechanics, no twitch timing games. Games play out with
a running play-by-play, and the player sets pregame approach/strategy and makes
light in-game choices at key moments (similar spirit to the old game's youth
tournament decision moments) — a coach's-eye view of a game you're still part of,
not a fully manual-controlled character.

**Every single scheduled game is played**, at a realistic full schedule length:
~25-28 HS games/season × 4 years, ~30+ college games/season × up to 4 years,
up to 82 pro games/season across a full pro career. This is a LOT of games — the
per-game UI must stay fast (seconds, not minutes) to keep this pace playable.

## Persistent league & rivals

- Every opposing team (every HS in your conference, every college, every pro team)
  has a **real persistent roster** of named NPC players with real ratings, who
  develop, graduate/age, and get drafted over time — not abstracted difficulty
  numbers.
- A handful of **persistent rival players/teams** recur across a career (same HS
  conference rival, possibly resurfacing in college or the same draft class/pro
  era) with real accumulated storyline/flavor across those meetings.

## Rankings & recruiting spectacle (full version)

- Local/state/national high school rankings that update from real performance.
- A season-ending all-star exhibition game for top-ranked seniors (fictional
  branding, McDonald's-All-American-style spectacle).
- Mock drafts that update live as draft stock changes (HS and college prospects).
- A National-Signing-Day-style moment when committing to a college.
- Draft stock projection, scouting reports.

## Coaches & scouts

Flavor dialogue tied to real outcomes — coaches/scouts "speak" to the player at
real moments (post-game, at tryouts, recruiting visits) with lines that reflect
actual stats/performance, not generic filler. Not a full branching conversation
tree; not silent notifications either. This dialogue is also how relationship/trust
(which affects playing time and recruiting offers) becomes visible to the player.

## Development

Realistic curve, but **not punishing** — a real, believable climb from freshman to
senior to pro; elite prospects stand out early via potential, plateaus/late-bloomers
are still possible. Deliberately more forgiving than the old game's same-day
training caps — growth should feel earned but not throttled session to session.

## Draft & pro career

- **Prep-to-pro is allowed**: an elite-enough HS prospect (or international
  prospect) can declare straight for the draft, skipping college entirely.
- **Contracts are uncapped at the top**, driven by a real formula: overall rating +
  draft stock + team market size + in-game performance. A high pick in a big
  market who performs well can command a supermax; an undrafted bench player earns
  near the minimum.
- **Endorsements/fame are a second income stream**, separate from the contract —
  bigger for famous, likable, highlight-reel players.

## Save structure

One save = one full career (same pattern as the old game), multiple save slots so
different careers/pathways can run side by side.

## Build order

The full structural pipeline (character creation → tryouts → 4-year HS career →
recruiting/college → draft → pro career → retirement, for both the USA and
International pathways) is being built end-to-end before the first live demo/report
back — per explicit player instruction, not incrementally previewed.

"Full pipeline" is being read as *structurally complete end to end*, not
maximal content volume — e.g. dialogue variety, rival roster depth, and event
flavor-text libraries are built reasonably rather than exhaustively, so the whole
arc (not just one stage) is real and playable.
