// Everyone is in the water and a shark circles. A helicopter lifts people out
// one at a time, slower and slower, as the shark gets bolder. The last one
// left in the water gets the job, and rides off on the shark.

import { defineScenario } from '../../scenario-kit';
import { playSharkBait } from './play';
// Made with `npm run still -- shark-bait 13 1.25 47 80`.
import still from './still.webp';

export default defineScenario({
  id: 'shark-bait',
  name: 'Shark Bait',
  description: 'The last one left in the water gets the job.',
  still,
  people: { min: 2, max: 12 },
  mascot: 'alarmed',
  play: playSharkBait,
});
