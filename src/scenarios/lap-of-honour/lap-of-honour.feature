Feature: Lap of Honour
  Everyone sits squeezed on a sofa of an evening. A cat goes from lap to lap:
  a sniff or a knead, all but asleep once or twice, and off again. Nobody is
  ever out and nobody is ever safe, not even whoever it has just left, until it
  curls up for good on the unlucky person's lap. They
  can't get up any more, so they may as well do the job. The contract in
  specs/scenarios.feature applies as well.

  Rule: Its card

    Scenario: The picker shows Lap of Honour
      Then its name is "Lap of Honour"
      And its description is "Whoever the cat settles on gets the job."
      And it takes 2 to 12 people

  Rule: The cat makes an entrance

    Scenario: It pushes something off the sofa's arm
      When the show is planned with 30 different random seeds
      Then it comes in from the left in some shows and from the right in others
      And what it pushes off is a mug in some shows, a cactus in some and a trophy in some
      And in the show it stands on the arm, falls, and stays on the floor
      And everyone gets a fright as it lands

  Rule: The cat falls asleep on the unlucky person

    Scenario Outline: <count> people, the unlucky person <position> in the list
      Given <count> people, with the unlucky person <position> in the list
      When the show runs
      Then the cat falls asleep on the unlucky person's lap, and never on another
      And everyone is still on the sofa until it does
      And then everyone else tiptoes off, and the unlucky person stays under the cat
      And the last caption says they can't get up and may as well do the job

      Examples:
        | count | position |
        | 2     | first    |
        | 2     | last     |
        | 8     | first    |
        | 8     | last     |
        | 12    | first    |
        | 12    | last     |

  Rule: It nearly settles, further every time

    Scenario: A sniff or a knead, then one or two lie-downs it gets up from
      Given 8 people
      When the show runs with 6 different random seeds
      Then the cat first stops on a lap to sniff it or to knead it, and lies down on none before that
      And then it lies down with its eyes shut once or twice, gets up again and leaves
      And a lie-down takes longer than the first stop, and the show looks closer

    Scenario: Every lie-down looks just like the real one
      Given 8 people
      When the show runs with 6 different random seeds
      Then on every lap it lies down on, the cat does the same things for as long, up to one eye opening
      And everyone takes it the same way, under the same caption, seen from as close by
      And only on the last does its eye shut again, and it stays

    Scenario: A second false alarm has its own words
      Given 8 people
      When the show runs with 6 different random seeds
      Then the first time it gets up the caption is "False alarm."
      And the second time, if there is one, it is "It does this."

    Scenario: The cat goes back
      Given 8 people, and a seed with which the cat goes back to the lap it has just left
      When the show runs
      Then it goes as far as next door and looks back, and the caption is "It’s coming back."
      And whoever had just been glad to see it go sits bolt upright again, before it has moved

  Rule: Nobody is given away

    Scenario: One near miss or two, whoever it is
      When the show is planned for 8 people with 200 different random seeds, once with each of them unlucky
      Then about half the shows have one lie-down it gets up from, and the others two
      And with the same seed the cat has the same near misses on the same laps, whoever it is

    Scenario: Having been tried means nothing
      When the show is planned for 8 people with 200 different random seeds, once with each of them unlucky
      Then the cat has sometimes lain on the unlucky person before, sometimes just before, and sometimes never
      And it goes back to the lap it has just left about as often for a near miss as for the real one

    Scenario: Nothing tells a second near miss from the real one
      When the show is planned for 8 people with 200 different random seeds, once with each of them unlucky
      Then its second lie-down starts between the same times whether it is a near miss or the real one, and on average as late
      And until the cat stays, the music is the same in every show

    Scenario: With two people it can still be either
      When the show is planned for 2 people with 100 different random seeds
      Then its last near miss is sometimes on the unlucky person and sometimes on the other

  Rule: A lap with a cat on it is a serious matter

    Scenario: Whoever it's on doesn't dare to move
      Given 8 people
      When the show runs
      Then whoever's lap the cat is on is scared, with their hands up
      And nobody else has their hands up
      And whoever it stays on starts to sweat
      And their neighbours lean away from it
      And whoever it leaves is glad

    Scenario: The unlucky person tries to get up
      Given 8 people
      When the show runs
      Then once the lamp is out they start to get up
      And the cat opens one eye, and they sit still again until the end

  Rule: Everyone can read it

    Scenario: Nobody gets small
      Then a head box is at least 160 stage pixels at every head count
      And from 9 people they sit on two sofas

    Scenario Outline: Names stay readable with <count> people
      Given <count> people with names of 15 characters
      When the show runs
      Then every name tag is set at 22 stage pixels or more
      And no two name tags overlap

      Examples:
        | count |
        | 2     |
        | 8     |
        | 12    |

    Scenario: Names of 30 characters don't overlap either
      Given 12 people with names of 30 characters
      When the show runs
      Then every name tag is set at 22 stage pixels or more
      And no two name tags overlap

    Scenario: One caption at a time
      Given 8 people
      When the show runs with 6 different random seeds
      Then every caption is up for at least a second, and shown when it is due

  Rule: It takes about 25 seconds

    Scenario: However many laps there are
      When the show is planned at every head count with 50 different random seeds
      Then it always lasts between 22 and 28 seconds

  Rule: The music tiptoes closer

    Scenario: It quickens without a break until the cat settles
      Given 8 people
      When the show runs with 6 different random seeds
      Then the music speeds up all the way until the cat's eye shuts for good, and never waits
      And then a lullaby plays, slower

  Rule: With less motion it tells the same story

    Scenario: No camera and no shivers
      Given 8 people and reduced motion
      When the show runs
      Then the cat stops on the same laps, at the same times, for as long
      And the room stays where it is
      And nobody shivers
