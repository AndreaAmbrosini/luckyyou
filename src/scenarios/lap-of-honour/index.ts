// Everyone sits squeezed on a sofa of an evening, and the cat goes from lap to
// lap: a sniff, a knead, all but asleep, and off again. Nobody is out and
// nobody is safe until it curls up on the unlucky person's, who can't get up
// any more, so they may as well do the job.

import { defineScenario } from '../../scenario-kit';
import { playLapOfHonour } from './play';
// Made with `npm run still -- lap-of-honour 5.25 1.42 100 60`.
import still from './still.webp';

export default defineScenario({
  id: 'lap-of-honour',
  name: 'Lap of Honour',
  description: 'Whoever the cat settles on gets the job.',
  still,
  people: { min: 2, max: 12 },
  mascot: 'glad',
  play: playLapOfHonour,
});
