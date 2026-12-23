import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type FormEvent,
} from 'react';
import { checkNewNames, sameName } from '../people/names';
import { today, type People, type Person } from '../people/people';
import { PhotoEditor } from '../people/PhotoEditor';
import { HEAD_COUNT } from '../scenario-kit/contract';
import { Button } from '../ui/Button';
import { Eyes, type EyesMood } from '../ui/Eyes';
import { ArrowRightIcon, CameraIcon, CheckIcon, CrossIcon, PlusIcon, TrashIcon } from '../ui/icons';
import type { MascotMood } from '../ui/Mascot';
import { useFitText } from '../ui/useFitText';
import { useGaze } from '../ui/useGaze';
import { Bar } from './Bar';
import layout from './layout.module.css';
import { useMascot } from './MascotStage';
import styles from './WhosIn.module.css';

// One empty list, so clearing what's already clear changes nothing.
const NONE: readonly string[] = [];

export interface WhosInProps {
  people: People;
  onNext(): void;
}

/** Step 1: who is on the team, and who is in today's pick. */
export function WhosIn({ people, onNext }: WhosInProps) {
  const { list } = people;
  const [draft, setDraft] = useState('');
  const [refusal, setRefusal] = useState<string | null>(null);
  // Names the last add found already on the list.
  const [highlight, setHighlight] = useState(NONE);
  // Names the last add put on the list: their tiles pop in.
  const [fresh, setFresh] = useState(NONE);
  const [removing, setRemoving] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<string | null>(null);
  // The pointer is on the main button: someone is about to be picked.
  const [nervous, setNervous] = useState(false);
  const fieldId = useId();
  const reasonId = useId();
  const wonId = useId();
  const sheet = useRef<HTMLElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const removePeople = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  // Where the keyboard focus goes once the next render is on screen.
  const focusNext = useRef<(() => HTMLElement | null | undefined) | null>(null);

  const inRemoveMode = removing && list.length > 0;
  const glance = useGaze(sheet, inRemoveMode);

  const names = list.map((person) => person.name);
  const ticked = list.filter((person) => person.ticked).length;
  const firstVisit = list.length === 0;
  const pending = checkNewNames(draft, names).add.length;

  // As on every step, the main button has the focus on arrival; a first visit's add field has it instead.
  useEffect(() => {
    if (list.length > 0) main.current?.focus();
    // Only on arrival: later, the focus goes where the user moves it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    target?.()?.focus();
  });

  useEffect(() => {
    // After an add: the one name added, or the one already there; after several, the field.
    let target: Element | null | undefined = field.current?.closest('form');
    if (fresh.length === 1) target = sheet.current?.querySelector('[data-fresh]');
    else if (fresh.length === 0) target = sheet.current?.querySelector('[data-highlighted]');
    target?.scrollIntoView?.({ block: 'nearest' });
  }, [highlight, fresh]);

  const isIn = (group: readonly string[], name: string) =>
    group.some((other) => sameName(other, name));

  const removeButton = (name: string) =>
    [...(sheet.current?.querySelectorAll<HTMLButtonElement>('[data-remove]') ?? [])].find(
      (button) => button.dataset.remove === name,
    );

  function add(event: FormEvent) {
    event.preventDefault();
    const check = checkNewNames(draft, names);
    setRefusal(check.message);
    setHighlight(check.existing);
    if (check.add.length === 0) return;
    for (const name of check.add) people.add(name);
    mascot.cheer();
    setFresh(check.add);
    // What's left is what can still join once shortened.
    setDraft(check.tooLong.join(', '));
    // The first visit's field gives way to the list's: the focus follows it.
    focusNext.current = () => field.current;
  }

  /** A pasted column or row of names arrives comma-separated, so it shows as several. */
  function paste(event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData('text');
    if (!/[\t\r\n]/.test(text)) return;
    event.preventDefault();
    const input = event.currentTarget;
    const start = input.selectionStart ?? draft.length;
    const end = input.selectionEnd ?? draft.length;
    const pasted = text
      .split(/[\t\r\n]+/)
      .map((piece) => piece.trim())
      .filter((piece) => piece !== '')
      .join(', ');
    const caret = start + pasted.length;
    setDraft(draft.slice(0, start) + pasted + draft.slice(end));
    setRefusal(null);
    setHighlight(NONE);
    focusNext.current = () => {
      field.current?.setSelectionRange(caret, caret);
      return field.current;
    };
  }

  function startRemoving() {
    setRemoving(true);
    setRefusal(null);
    setHighlight(NONE);
    setFresh(NONE);
    focusNext.current = () => sheet.current?.querySelector<HTMLButtonElement>('[data-remove]');
  }

  function stopRemoving() {
    setRemoving(false);
    focusNext.current = () => removePeople.current;
  }

  function remove(name: string) {
    const index = list.findIndex((person) => person.name === name);
    const neighbour = list[index + 1] ?? list[index - 1];
    if (neighbour) {
      focusNext.current = () => removeButton(neighbour.name);
    } else {
      setRemoving(false);
      focusNext.current = () => field.current;
    }
    people.remove(name);
  }

  // Enough people to pick from; until then, the team is still being added.
  const enough = list.length >= HEAD_COUNT.min;
  const heading = enough ? "Who's in today?" : "Who's on the team?";
  const reason = barReason(names, ticked);
  const mascot = useMascot(
    inRemoveMode ? 'alarmed' : draft || !enough ? 'curious' : moodFor(ticked),
    !enough,
  );
  // The fresh tiles pop one after another, in the order they appear.
  const freshOrder = names.filter((name) => isIn(fresh, name));

  const addForm = (
    <form className={firstVisit ? styles.firstAdd : styles.add} onSubmit={add}>
      <PlusIcon size={firstVisit ? 32 : 24} />
      <label htmlFor={fieldId} className="visually-hidden">
        Add a name
      </label>
      <input
        ref={field}
        id={fieldId}
        className={styles.field}
        value={draft}
        placeholder={firstVisit ? 'Anna, Ben, Carla…' : 'Add a name'}
        autoComplete="off"
        // The one thing to do on a first visit.
        autoFocus={firstVisit}
        onPaste={paste}
        onChange={(event) => {
          setDraft(event.target.value);
          setRefusal(null);
          setHighlight(NONE);
        }}
      />
      <Button type="submit" className={styles.addButton}>
        {pending > 1 ? `Add ${pending}` : 'Add'}
      </Button>
    </form>
  );

  return (
    <>
      <main className={`${layout.main} ${styles.main}`}>
        <div className={layout.titleRow}>
          <div className={layout.intro}>
            <div className={layout.group}>
              <h1 className={`${layout.heading} ${styles.heading}`}>{heading}</h1>
              {enough && (
                <p
                  className={layout.pill}
                  data-blocked={reason?.tone === 'block'}
                  aria-live="polite"
                >
                  {ticked} of {list.length} in
                </p>
              )}
            </div>
            {enough && (
              <p className={`${layout.say} ${styles.line}`}>Tick everyone on today's call.</p>
            )}
          </div>
          {list.length > 0 && !inRemoveMode && (
            <div className={`${layout.group} ${styles.actions}`}>
              {enough && <Button onClick={() => tickAll(true)}>Everyone</Button>}
              {enough && <Button onClick={() => tickAll(false)}>No one</Button>}
              <Button ref={removePeople} onClick={startRemoving}>
                <TrashIcon size={22} />
                <span>
                  Remove <span className={styles.people}>people</span>
                </span>
              </Button>
            </div>
          )}
        </div>

        <section
          ref={sheet}
          className={styles.sheet}
          data-removing={inRemoveMode}
          aria-label="Team"
        >
          {firstVisit ? (
            <div className={styles.welcome}>
              {addForm}
              <p className={styles.keep}>
                Paste the whole team in one go. It stays in this browser.
              </p>
            </div>
          ) : (
            <ul className={styles.grid}>
              {list.map((person, index) => (
                <li
                  key={person.name}
                  data-tile
                  className={styles.item}
                  data-highlighted={isIn(highlight, person.name) ? 'true' : undefined}
                  data-fresh={isIn(fresh, person.name) ? 'true' : undefined}
                  style={
                    isIn(fresh, person.name)
                      ? ({ '--pop-order': freshOrder.indexOf(person.name) } as CSSProperties)
                      : undefined
                  }
                >
                  {inRemoveMode ? (
                    <div className={`${styles.tile} ${styles.removable}`}>
                      <Name>{person.name}</Name>
                      <span className={styles.hole} data-eyes>
                        <Face person={person} mood="wide" index={index} />
                      </span>
                      <button
                        type="button"
                        className={styles.remove}
                        aria-label={`Remove ${person.name}`}
                        data-remove={person.name}
                        onClick={() => remove(person.name)}
                      >
                        <CrossIcon size={22} />
                      </button>
                    </div>
                  ) : (
                    <div className={`${styles.tile} ${person.ticked ? styles.ticked : ''}`}>
                      <label className={styles.selection}>
                        <input
                          type="checkbox"
                          className="visually-hidden"
                          checked={person.ticked}
                          aria-describedby={sitsOut(person) ? `${wonId}-${index}` : undefined}
                          onChange={(event) => {
                            const tile = event.currentTarget.closest('[data-tile]');
                            glance(tile);
                            mascot.nod(tile);
                            people.toggle(person.name);
                            setHighlight(NONE);
                            setFresh(NONE);
                          }}
                        />
                        <span className={styles.box} aria-hidden="true">
                          {person.ticked && <CheckIcon size={24} />}
                        </span>
                        <Name>{person.name}</Name>
                      </label>
                      {sitsOut(person) && (
                        <span id={`${wonId}-${index}`} className={styles.won}>
                          Won today
                        </span>
                      )}
                      <button
                        type="button"
                        className={`${styles.hole} ${styles.photo}`}
                        data-eyes
                        aria-label={`${person.photo ? 'Change' : 'Add'} photo for ${person.name}`}
                        title={`${person.photo ? 'Change' : 'Add'} photo`}
                        onClick={() => setEditingPhoto(person.name)}
                      >
                        <Face
                          person={person}
                          mood={!person.ticked ? 'shut' : nervous && !reason ? 'wide' : 'open'}
                          index={index}
                        />
                        <span className={styles.badge}>
                          <CameraIcon size={14} />
                        </span>
                      </button>
                    </div>
                  )}
                </li>
              ))}
              {!inRemoveMode && <li className={`${styles.item} ${styles.addItem}`}>{addForm}</li>}
            </ul>
          )}
        </section>
      </main>

      {people.saveFailed && (
        <p className={styles.saveWarning} role="status">
          This browser couldn't save your changes. They last only for this visit.
        </p>
      )}
      {editingPhoto !== null && (
        <PhotoEditor
          person={list.find((person) => person.name === editingPhoto)!}
          onClose={() => setEditingPhoto(null)}
          onSave={(photo) => {
            people.setPhoto(editingPhoto, photo);
            setEditingPhoto(null);
          }}
        />
      )}

      <Bar>
        {inRemoveMode ? (
          <>
            <p className={`${layout.say} ${styles.hint}`}>Click × to take someone off the team.</p>
            <span className={layout.spacer} />
            <Button variant="done" onClick={stopRemoving}>
              Done
            </Button>
          </>
        ) : (
          <>
            {/* Not live: the count pill already says each change. */}
            {!reason && !refusal && <p className={layout.say}>{ticked} in, 1 lucky winner.</p>}
            {refusal && (
              <p className={layout.note} role="alert">
                {refusal}
              </p>
            )}
            <div className={layout.end}>
              {reason && (
                <p
                  id={reasonId}
                  className={reason.tone === 'hint' ? `${layout.say} ${styles.hint}` : layout.note}
                  data-tone={reason.tone}
                  role="status"
                >
                  {reason.text}
                </p>
              )}
              <Button
                ref={main}
                variant="primary"
                aria-disabled={reason ? true : undefined}
                aria-describedby={reason ? reasonId : undefined}
                onPointerEnter={() => setNervous(true)}
                onPointerLeave={() => setNervous(false)}
                onClick={() => {
                  if (!reason) onNext();
                }}
              >
                Next: pick a show
                <ArrowRightIcon size={26} />
              </Button>
            </div>
          </>
        )}
      </Bar>
    </>
  );

  function tickAll(ticked: boolean) {
    mascot.nod();
    people.tickAll(ticked);
    setFresh(NONE);
  }
}

/** What the mascot makes of today's count. */
function moodFor(ticked: number): MascotMood {
  if (ticked === 0) return 'asleep';
  if (ticked < HEAD_COUNT.min) return 'sheepish';
  return ticked > HEAD_COUNT.max ? 'alarmed' : 'proud';
}

/** Won earlier today, and not ticked back in. */
const sitsOut = (person: Person) => person.wonOn === today() && !person.ticked;

/** Someone in the hole on their tile: their photo or, without one, their eyes. */
function Face({ person, mood, index }: { person: Person; mood: EyesMood; index: number }) {
  if (person.photo) return <img src={person.photo} alt="" />;
  return <Eyes className={styles.eyes} mood={mood} index={index} />;
}

/** A name on its tile, smaller while one of its words doesn't fit. */
function Name({ children }: { children: string }) {
  const ref = useFitText<HTMLSpanElement>(children);
  return (
    <span ref={ref} className={styles.name} dir="auto">
      {children}
    </span>
  );
}

/**
 * Why moving on can't happen yet, or null when it can. While the team is
 * still being added, a hint; once it's there, the count that blocks.
 */
function barReason(
  names: readonly string[],
  ticked: number,
): { tone: 'hint' | 'block'; text: string } | null {
  if (names.length === 0) {
    return { tone: 'hint', text: `Add ${HEAD_COUNT.min} or more. One gets lucky.` };
  }
  if (names.length === 1) {
    return { tone: 'hint', text: `${names[0]} can't win alone. Add one more.` };
  }
  if (ticked < HEAD_COUNT.min) {
    const count = ticked === 0 ? 'Nobody is ticked.' : `${ticked} is ticked.`;
    return { tone: 'block', text: `At least ${HEAD_COUNT.min} people are needed. ${count}` };
  }
  if (ticked > HEAD_COUNT.max) {
    return {
      tone: 'block',
      text: `At most ${HEAD_COUNT.max} people can take part. ${ticked} are ticked.`,
    };
  }
  return null;
}
