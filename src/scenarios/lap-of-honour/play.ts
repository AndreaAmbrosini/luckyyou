// The director: draws every frame of the show from the plan, at the show's
// own time. The stage tells its story in data attributes too: what the cat is
// doing and on whose lap, and how everyone on the sofa takes it.

import { gsap } from 'gsap';
import { handOutLooks, nameTag, STAGE, type Show } from '../../scenario-kit';
import { catAt, clamp, exitAt, lapsOf, personAt, seatUnder, smooth } from './acting';
import { filmed, WIDE } from './camera';
import { cat as drawCat } from './cat';
import { armTop, LAP, layoutFor, tagsFor, type Seat, type TagSpec } from './layout';
import { catMusic } from './music';
import { heart, layer, person, propOf, room, sofaArms, sofaBack, zed, type Person } from './parts';
import { planShow, type Exit } from './plan';
import styles from './lap-of-honour.module.css';

const SVG = 'http://www.w3.org/2000/svg';
const ZEDS = 3;

const px = (value: number) => `${Math.round(value * 10) / 10}px`;

export async function playLapOfHonour(show: Show): Promise<void> {
  const layout = layoutFor(show.names);
  const { size, slot, cat: scale } = layout;
  const plan = planShow(show.unlucky, show.random, layout);
  const looks = handOutLooks(show.names, show.random, show.photos);
  const laps = lapsOf(plan, layout);
  const still = show.reducedMotion;
  // The whole room, which the camera moves over.
  const stage = show.stage.appendChild(layer('world'));
  const film = filmed(plan, layout);

  // Back to front: the room; each sofa with the people on it, its arms, and
  // whoever has got up from it; the cat; the names; Zs and hearts; the dark.
  const scene = room(layout);
  stage.append(scene.el);
  const svgLayer = (name: string) => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${STAGE.width} ${STAGE.height}`);
    svg.setAttribute('class', styles.layer!);
    svg.dataset.part = name;
    return svg;
  };
  const drawn = drawCat();
  const lurking = svgLayer('lurking');
  const shelf = layer('shelf');
  const prowling = svgLayer('prowling');
  const tags = layer('tags');
  const specs = tagsFor(layout);

  interface Sitter {
    readonly seat: Seat;
    readonly person: Person;
    readonly holder: HTMLElement;
    readonly spec: TagSpec;
    /** How much their tag may grow and stay on the stage. */
    readonly growth: number;
    readonly exit: Exit | undefined;
    readonly outside: HTMLElement;
    readonly phase: number;
  }
  const sitters: Sitter[] = [];
  const start = layout.sofas.length - 1;
  layout.sofas.forEach((sofa, row) => {
    stage.append(sofaBack(sofa, layout));
    // Whatever stands on the arm is before the cat, until it is pushed over the front.
    if (row === start) stage.append(lurking, shelf);
    const people = stage.appendChild(layer('people'));
    stage.append(sofaArms(sofa, layout));
    const outside = stage.appendChild(layer('leaving'));
    for (const seat of layout.seats.filter((each) => each.row === row)) {
      const who = person(looks.get(seat.name)!, seat.place + row);
      who.el.dataset.person = seat.name;
      who.el.style.width = px(size);
      who.el.style.height = px(size);
      who.el.style.top = px(seat.lap - LAP * size);
      people.append(who.el);
      const spec = specs.get(seat.name)!;
      const holder = tags.appendChild(document.createElement('div'));
      holder.className = styles.holder!;
      holder.dataset.tagOf = seat.name;
      const tag = holder.appendChild(nameTag(seat.name, spec));
      const tall = tag.offsetHeight || spec.size * 1.5;
      sitters.push({
        ...{ seat, holder, outside, person: who, spec },
        growth: Math.min(1.45, (STAGE.height - 8 - seat.lap - spec.knees) / tall),
        exit: plan.exits.find(({ name }) => name === seat.name),
        phase: show.random() * Math.PI * 2,
      });
    }
  });

  // The cat shows only over the arm it lurks behind.
  const arm = layout.sofas[start]!;
  const top = armTop(arm, layout);
  const clip = lurking.appendChild(document.createElementNS(SVG, 'clipPath'));
  clip.id = 'lap-arm';
  const over = clip.appendChild(document.createElementNS(SVG, 'rect'));
  for (const [key, value] of Object.entries({
    x: 0,
    y: -100,
    width: STAGE.width,
    height: top + 108,
  })) {
    over.setAttribute(key, String(value));
  }
  const hideout = lurking.appendChild(document.createElementNS(SVG, 'g'));
  hideout.setAttribute('clip-path', 'url(#lap-arm)');

  const cup = propOf(plan.prop);
  const cupSize = size / 165;
  cup.style.width = px(60 * cupSize);
  cup.style.height = px(50 * cupSize);
  const floorwards = layer('floor');
  shelf.append(cup);
  stage.append(floorwards, prowling, tags);
  const effects = stage.appendChild(layer('effects'));
  const kiss = effects.appendChild(heart());
  const zeds = Array.from({ length: ZEDS }, () => effects.appendChild(zed()));
  const dark = stage.appendChild(document.createElement('div'));
  dark.className = styles.dark!;
  dark.dataset.part = 'dark';
  const hole = size * 1.16;
  dark.style.setProperty('--hole', px(hole));
  dark.style.left = px(plan.unlucky.x);
  dark.style.top = px(plan.unlucky.lap - size * 0.42);

  const placeMark = (el: SVGElement, x: number, y: number, k: number, on: number) => {
    const wide = 48 * k;
    el.style.width = px(wide);
    el.style.height = px(wide);
    el.style.left = px(x - wide / 2);
    el.style.top = px(y - wide / 2);
    el.style.opacity = on.toFixed(2);
    el.style.visibility = on > 0.02 ? 'visible' : 'hidden';
  };

  const draw = (t: number) => {
    // With less motion, the camera stays put.
    const shot = still ? WIDE : film(t);
    stage.style.transform =
      `scale(${shot.zoom.toFixed(4)}) ` +
      `translate(${px(STAGE.width / 2 / shot.zoom - shot.x)}, ${px(STAGE.height / 2 / shot.zoom - shot.y)})`;
    const now = catAt(plan, layout, t, still);
    const parent = now.behind ? hideout : prowling;
    if (drawn.el.parentNode !== parent) parent.append(drawn.el);
    drawn.set(now.pose, now.yaw);
    drawn.el.setAttribute(
      'transform',
      `translate(${now.x.toFixed(1)} ${now.y.toFixed(1)}) scale(${scale.toFixed(3)})`,
    );
    const under = now.behind || now.state === 'leap' ? undefined : seatUnder(layout, now);
    drawn.el.dataset.state = now.state;
    drawn.el.dataset.on = under?.name ?? '';

    for (const { seat, person: who, holder, spec, growth, exit, outside, phase } of sitters) {
      const leaving = exit && exitAt(plan, layout, exit, t);
      const mine = personAt(plan, layout, seat, laps.get(seat.name)!, now, t);
      let x = seat.x;
      let y = 0;
      let tagTop = seat.lap + spec.knees;
      let tilt = mine.lean;
      let gone = false;
      if (leaving) {
        if (who.el.parentNode !== outside) outside.append(who.el);
        x += leaving.gone;
        const hop = still ? 0 : Math.abs(Math.sin(leaving.steps * 2 * Math.PI)) * 0.045;
        y = -(0.13 * leaving.up + hop) * size;
        tilt += exit.way * 5 * smooth(Math.abs(leaving.gone) / 60);
        // The tag goes up to their chest, once it is clear of the one next door.
        const clear = smooth((Math.abs(leaving.gone) - spec.over) / (0.4 * slot));
        tagTop += (spec.standing - spec.knees) * clear + y;
        gone = x < -slot || x > STAGE.width + slot;
      }
      who.look(mine.mood, leaving?.waving ? 'wave' : mine.arms, mine.sweat);
      who.walk(leaving ? leaving.steps : null);
      if (leaving?.waving) who.wave(still ? 0 : 16 * Math.sin(t * 2 * Math.PI * 2.4), exit!.way);
      who.el.dataset.state = !leaving ? 'sofa' : gone ? 'gone' : 'leaving';
      who.el.style.left = px(x - size / 2);
      who.el.style.visibility = gone ? 'hidden' : 'visible';
      who.el.style.transform = y === 0 ? '' : `translateY(${px(y)})`;
      const shiver = mine.sweat && !still ? 1.3 * Math.sin(t * 2 * Math.PI * 7) : 0;
      const idle = still || mine.arms === 'up' ? 0 : 0.008 * Math.sin(t * 2.2 + phase);
      who.upper.style.transform =
        `translate(${px(shiver)}, ${px((mine.slump * 0.6 + idle) * size)}) ` +
        `rotate(${tilt.toFixed(2)}deg) scaleY(${(1 - mine.slump * 0.75).toFixed(3)})`;
      holder.style.left = px(x);
      holder.style.top = px(tagTop);
      holder.style.visibility = gone ? 'hidden' : 'visible';
      // Up close on the front sofa, the names behind it would run into the caption.
      const behind = seat.row < start && shot.y > seat.lap + size;
      holder.style.opacity = (behind ? 1 - smooth((shot.zoom - 1.12) / 0.2) : 1).toFixed(2);
      if (seat === plan.unlucky) {
        const big = 1 + (Math.max(1, growth) - 1) * smooth((t - plan.dark + 0.2) / 0.4);
        holder.style.scale = big.toFixed(3);
      }
    }

    // What the cat pushes: along the arm, over the edge, on its side on the floor.
    const { push, falls, lands } = plan.shove;
    if (t >= falls && cup.parentNode !== floorwards) floorwards.append(cup);
    const slid = smooth((t - push) / (falls - push));
    const fell = clamp((t - falls) / (lands - falls));
    const floor = arm.lap + size * 0.55;
    const edge = plan.side < 0 ? arm.left : arm.right;
    const cupX = edge + plan.side * (layout.arm / 2 + (10 + 16 * slid) * cupSize);
    const cupY = top + 3 + slid * 7 + (floor - top - 10) * fell * fell;
    cup.style.left = px(cupX - 30 * cupSize);
    cup.style.top = px(cupY - 50 * cupSize);
    cup.style.transform = `scaleX(${-plan.side}) rotate(${(-9 * slid - 83 * fell).toFixed(1)}deg)`;
    cup.dataset.state = t < push ? 'up' : t < lands ? 'falling' : 'down';

    // Zs over its head: one that comes too soon and pops, then three that stay.
    const facing = Math.cos((now.yaw * Math.PI) / 180) < 0 ? -1 : 1;
    const doze = plan.visits.find(
      ({ shut, peek }) => shut !== undefined && t >= shut && t < peek! + 0.12,
    );
    zeds.forEach((el, k) => {
      if (t >= plan.asleep) {
        const life = still ? 0.25 + 0.25 * k : ((t - plan.asleep) / 2.4 + 1 - k / ZEDS) % 1;
        const born = still || t - plan.asleep > (k * 2.4) / ZEDS;
        const x = now.x + facing * (62 + 44 * life) * scale;
        const y = now.y - (62 + 78 * life) * scale;
        placeMark(
          el,
          x,
          y,
          (0.55 + 0.6 * life) * scale,
          born ? smooth(Math.min(life * 6, (1 - life) * 4)) : 0,
        );
      } else if (doze && k === 0) {
        const u = clamp((t - doze.shut! - 0.15) / 0.75);
        const pop = clamp((t - doze.peek!) / 0.12);
        placeMark(
          el,
          now.x + facing * (62 + 14 * u) * scale,
          now.y - (60 + 26 * u) * scale,
          (0.3 + 0.5 * u + 0.5 * pop) * scale,
          t < doze.shut! + 0.15 ? 0 : 1 - pop,
        );
      } else placeMark(el, 0, 0, 1, 0);
    });

    // A kiss blown from next door.
    const from = plan.exits.find(({ waves }) => waves);
    const blower = sitters.find(({ seat }) => seat.name === from?.name)?.seat;
    const flown = (t - plan.asleep - 0.8) / 0.75;
    if (blower && flown > 0 && flown < 1.25) {
      const u = smooth(flown);
      const face = { x: plan.unlucky.x, y: plan.unlucky.lap - 0.86 * size };
      const side = Math.sign(blower.x - face.x) || 1;
      const end = { x: face.x + side * 0.27 * size, y: face.y };
      const begin = { x: blower.x - side * 0.2 * size, y: blower.lap - 0.86 * size };
      placeMark(
        kiss,
        begin.x + (end.x - begin.x) * u,
        begin.y + (end.y - begin.y) * u - 0.35 * size * Math.sin(Math.PI * u),
        (size / 165) * (0.7 + 0.5 * u),
        smooth(Math.min(flown * 6, (1.25 - flown) * 6)),
      );
    } else placeMark(kiss, 0, 0, 1, 0);

    const night = smooth((t - plan.dark) / 0.2);
    dark.style.opacity = (0.72 * night).toFixed(2);
    stage.dataset.lamp = t < plan.dark ? 'on' : 'off';
    if (lampOn !== t < plan.dark) {
      lampOn = t < plan.dark;
      scene.light(lampOn);
    }
    // Whoever it is of, the portrait never takes its eyes off the cat.
    const spying = t >= plan.tries.from + 0.3 && t < plan.tries.to + 0.2;
    scene.watch(
      (now.x - STAGE.width / 2) / 420,
      t < plan.asleep ? 'open' : spying ? 'peek' : 'shut',
    );
  };
  let lampOn = true;

  const score = catMusic(plan);
  const music = show.sound.music(score.notes);
  const purr = show.sound.music(score.purr);
  const timeline = gsap.timeline({ paused: true });
  const clock = { t: 0 };
  timeline.to(
    clock,
    {
      t: plan.end,
      duration: plan.end,
      ease: 'none',
      onUpdate: () => {
        draw(clock.t);
        const { beat, speed } = score.at(clock.t);
        music.to(beat, speed);
        purr.to(clock.t, 1);
      },
    },
    0,
  );
  for (const [time, text] of plan.captions) timeline.call(() => show.caption(text), [], time);
  for (const [time, cue] of plan.cues) timeline.call(() => void show.sound.play(cue), [], time);
  draw(0);
  await show.play(timeline);
}
