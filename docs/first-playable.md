# Van Kitchen: first-playable brief

Pilot of DoubleUStudios Game Starter v2, based on the exact kit from
doubleustudios/game-starter PR #12 (539bb359). The starter is not merged or changed by this pilot.

## The burger stand

One 90-second score-attack shift. A chef takes a raw patty from the pantry,
cooks and collects it from the grill, assembles a burger, adds toppings by
using Build again, and delivers the requested recipe. The current order
cycles classic, cheese, deluxe, with a 30-second patience meter. A mistake
is recoverable: return to Build to correct toppings; clear burnt patties
at the grill. Four served burgers is the shift goal. Each correct order
pays five coins and up to two speed tips. The bank funds two tiers each
of speed and grill upgrades.

Mouse/touch: tap a station to walk there and interact. Keyboard arrows/WASD
or touch joystick: move to the station and press E or Use station.
Escape, P or Pause stops all movement and the shift timer.
Title, order/status, pause and results can be read aloud. Clear text labels
accompany icons. The kitchen art is original vector shapes; shared sounds
and font retain the starter credits/license. Save ID: van-kitchen; v1.

## Acceptance evidence

- Rules, progression and shared components are checked by Vitest.
- Desktop Chromium and landscape iPad WebKit tests exercise real station
  interactions to serve actual burgers; synthetic end-of-shift test hooks
  isolate save, results and repeated restarts. Real physical iPad validation
  and a complete naturally timed human round are required before release.
- Check browser screenshots, sound/speech by ear, performance, rotation,
  touch cancellation and offline installation. Record actual results.
- Do not mark the draft as ready, enable hosting or merge automatically.

The hosting decision remains separate: keep this source repository private
and publish only the static production build when the game is approved.
