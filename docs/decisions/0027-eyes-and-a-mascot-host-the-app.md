# 0027 Eyes and a mascot host the app

Accepted 2026-12-23

Outside the shows, the app was names in boxes. The shows draw people as
cartoon heads, with skin and caps dealt afresh each run. Dealing one of those
to a named colleague for good, on a list, would say something about them that
they never chose.

- Before and after a show, a person is a pair of eyes in the dark
  (`src/ui/Eyes.tsx`), or their own photo
  ([0026](0026-local-photo-faces.md)).
- The app has a host of its own: a rosette with eyes
  (`src/ui/Mascot.tsx`). It is never the winner and never wears a photo.
  It has moods and no words, so it adds no text to read over a call.
- A show may say which mood its host takes, in its own metadata, so a new
  show needs no edit elsewhere
  ([0006](0006-scenarios-are-self-contained-folders.md)).
- During a show both stay away: the scenario owns the window.

Enforced by `specs/people.feature`, `specs/setup.feature` and
`specs/result.feature`.
