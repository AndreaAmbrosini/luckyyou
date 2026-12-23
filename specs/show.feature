Feature: The show
  A curtain names the show, then a scenario acts out the pick. The app hands
  it the window and stays out of its way.

  Rule: A curtain opens the show

    Scenario: The curtain names the show, then parts on it
      Given 8 people are in
      When I start the show
      Then a sign on the curtain names the show, over one dry line
      And 8 pairs of eyes peek out under it
      And nothing on it says who is in the pick
      When 2.6 seconds have passed
      Then the show starts as the curtain parts
      And a second later the curtain is gone

    Scenario: Eight pairs of eyes are the most that fit
      Given 12 people are in
      When I start the show
      Then 8 pairs of eyes peek out under it

    Scenario: Surprise me keeps its show until the last moment
      When I start Surprise me
      Then the sign says "?", and nothing names the show
      When 2.3 seconds have passed
      Then the sign names the show
      When 0.9 more seconds have passed
      Then the show starts as the curtain parts

    Scenario: The mascot is the sign's counterweight
      Given a show that makes the mascot sheepish
      When I start the show
      Then the mascot hangs beside the sign, alarmed to be hoisted, then sheepish
      When the curtain parts
      Then it drops, glad

    Scenario: A click on the mascot skips to the opening too
      Given the curtain is closed
      When I click the mascot
      Then the show starts as the curtain parts
      And the mascot drops, dizzy

    Scenario: The mascot can't look until the surprise is out
      Given 2 shows that make the mascot proud
      When I start Surprise me
      Then the mascot is peeking until the sign names the show, then proud

    Scenario: The dry line is never the same twice in a row
      When I start the show 12 times
      Then no curtain has the line of the one before

    Scenario Outline: <action> skips to the opening
      Given the curtain is closed
      When the host uses <action>
      Then the show starts as the curtain parts

      Examples:
        | action  |
        | a key   |
        | a click |

    Scenario: A double click on Start doesn't skip
      When I double-click Start
      Then the curtain is still closed

    Scenario: The key press that started the show doesn't skip
      When I press Enter on the chosen show's ticket
      Then the curtain is still closed

    Scenario: The keys that change the music don't skip
      Given the curtain is closed
      When I press the up arrow, the down arrow and M
      Then the curtain is still closed
      And "♪ off" shows for a second, then goes

    Scenario: Esc behind the curtain cancels the show
      Given the curtain is closed
      When I press Esc
      Then I'm back to picking a show
      And the show never started

    Scenario: Leaving fullscreen behind the curtain cancels the show
      Given the curtain is closed in fullscreen
      When the page leaves fullscreen
      Then I'm back to picking a show
      And the show never started

    Scenario: Run again starts at once
      Given a show has reached its result
      When I choose "Run again"
      Then the show starts without a curtain

    Scenario: With reduced motion the curtain stands still, and for less time
      Given the browser asks for reduced motion
      When I start the show
      And 1.6 seconds have passed
      Then the show starts as the curtain parts

    Scenario: Screen readers hear the show's name once
      When I start the show
      Then the show's name is announced politely, once

  Rule: The show has the whole window

    Scenario: Nothing but the scenario is on screen
      When the curtain is up
      Then the scenario fills the whole window
      And the app draws nothing on top of it
      And the mouse pointer is hidden

  Rule: Sound follows the mute switch

    Scenario: A muted show makes no sound
      Given the sound is off
      When the show plays a sound
      Then nothing is heard

    Scenario: A drum roll plays behind the curtain, and stops with it
      Given the sound is on
      When the curtain closes
      Then a drum roll is heard
      When I press Esc
      Then its sound is over

    Scenario: A curtain skipped before the drums come in stays without them
      Given the sound is on
      When the curtain is skipped at once
      Then nothing is heard

    Scenario: A muted curtain makes no sound
      Given the sound is off
      When the curtain closes and parts
      Then nothing is heard

  Rule: Music follows the music switch and volume

    Scenario: With the music off, the show plays its sounds without music
      Given the sound is on and the music is off
      When the show plays music and a sound
      Then the sound is heard
      And the music isn't

    Scenario: Music plays at the chosen volume
      Given the music volume is 40%
      When the show plays music
      Then the music plays at 40% of its full level

    Scenario: The arrow keys change the music's volume during the show
      Given the music is on, at 70%
      When I press the up arrow during the show
      Then the music plays at 75% from then on
      And "♪ 75%" shows for a second, then goes
      And the music is still at 75% after the show

    Scenario: M turns the music off and on during the show
      Given the music is on, at 70%
      When I press M during the show
      Then the music goes quiet, and "♪ off" shows
      When I press M again
      Then the music plays at 70% again

  Rule: Esc or leaving fullscreen cancels

    Scenario: Esc cancels the show
      Given the show is playing
      When I press Esc
      Then I'm back to picking a show
      And no result is shown

    Scenario: Leaving fullscreen cancels the show
      Given the show is playing in fullscreen
      When the page leaves fullscreen
      Then I'm back to picking a show
      And no result is shown

  Rule: A broken show still gives a result

    Scenario: A scenario that fails still leads to the result
      Given a scenario that throws an error mid-show
      When the show starts
      Then the result names the app's pick

    Scenario: A scenario that never ends is stopped 35 seconds after the curtain parts
      Given a scenario that never finishes, behind the curtain
      When the show has run for 35 seconds
      Then the scenario is stopped
      And the result names the app's pick
