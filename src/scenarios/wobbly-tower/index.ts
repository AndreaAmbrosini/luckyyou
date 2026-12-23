// People stand in a line around a tower of blocks and take turns along it,
// each tossing a block on top. If the tower holds, they are safe and hop up
// to the Safe bench, so fewer and fewer are at risk while the tower grows
// shakier. With three left the stage dims to a spotlight, and each block
// hovers over the top before it is set down. The tower falls with three or
// two left, on the unlucky person's turn, toward them, and they get a hard
// hat. With 2 or 3 people it is the final from the start.

import { defineScenario } from '../../scenario-kit';
import { playWobblyTower } from './play';
// Made with `npm run still -- wobbly-tower 12 1.5 30 100`.
import still from './still.webp';

export default defineScenario({
  id: 'wobbly-tower',
  name: 'Wobbly Tower',
  description: 'Whoever topples it gets the job.',
  still,
  people: { min: 2, max: 12 },
  mascot: 'alarmed',
  play: playWobblyTower,
});
