# 0029 A winner sits out the day

Accepted 2026-12-23

"Run again without Ben" unticked Ben in the saved list, so Ben was also
missing from next week's pick unless someone noticed.

- The result's main button is now "Next job, without Ben". It goes back to
  Who's in, where Ben is unticked and tagged "Won today".
- The list keeps the day Ben won, in the browser's own time zone. When the app
  opens on another day, or its tab is shown again, Ben is ticked and the day is
  forgotten. That is all it keeps: there is still no history
  ([PRODUCT.md](../../PRODUCT.md)).
- Ticking Ben undoes it at once. When only two were in, both stay in.
- Lists stored before this need no migration
  ([0004](0004-no-backend.md)).

Enforced by `specs/people.feature` and `specs/result.feature`.
