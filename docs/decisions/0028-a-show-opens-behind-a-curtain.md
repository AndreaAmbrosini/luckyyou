# 0028 A show opens behind a curtain

Accepted 2026-12-23

A show used to start the moment Start was pressed. On a call the picture
arrives late, so its first second was often lost, and Surprise me had no
moment of surprise.

- A curtain closes for 2.6 seconds with the show's name on a sign, 3.2 for a
  surprise, which keeps its name back until late. Any key or a click skips it.
- The person is picked before it closes
  ([0005](0005-the-app-picks-before-the-show.md)), and nothing on it depends
  on who.
- The show starts as the curtain parts, so for under a second the app draws
  over it. After that it draws nothing. The 35-second limit counts from the
  show's start.
- It moves in CSS, off GSAP's clock, which stays the show's
  ([0007](0007-scenario-timing-runs-on-gsaps-clock.md)).
- Run again has no curtain: everyone is already watching. Specs leave it out
  unless they are about it.

Enforced by `specs/show.feature`.
