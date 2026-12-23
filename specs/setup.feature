Feature: Setting up a pick
  Two steps before the show: the person sharing their screen ticks who is in
  today, then chooses the show to play and starts it. A show with a line-up
  adds a third: specs/line-up.feature.

  Rule: Every step before the show has the same frame

    Scenario: The way back on the left, the one main button on the right
      When I am on Who's in, Pick a show or a Line-up
      Then a bar along the bottom holds the way back, where there is one, on the left, and the step's main button on the right
      And a main button that can't be pressed has its reason beside it

    Scenario: A done step shows what was chosen there
      Given 8 people are ticked and "The Race" is chosen
      When its Line-up is open
      Then the steps read "Who's in · 8", "Show · The Race" and "Line-up", the last one current
      And each done step has a check mark

    Scenario: The Line-up step shows once a show with a line-up is chosen
      When I am on Pick a show
      Then the steps read "Who's in" and "Show" while the chosen show has no line-up
      And "Line-up" joins them as soon as a show with a line-up is chosen

    # Decision 0024.
    Scenario: The header and the bar keep to one row in a small window
      Given an 800 by 600 window, on Who's in, Pick a show with "The Race" chosen, or its Line-up
      Then the header and the bottom bar are one row each
      And short of room, the logo goes down to its star, a done step to its check, a step to come to its number, the mascot and a status away and the way back to its arrow
      And each still reads out in full

    # Decision 0024.
    Scenario: A big window shows the steps bigger
      Given a window over about 1460 by 920, as at 1920 by 1080
      Then everything on the steps before the show grows with the window, up to half as big again

    Scenario: Who's in fits a phone
      Given a 390 by 844 window and 10 people, one of them "Maria-Elena Ros"
      Then the tiles stand two across, every name in whole words, clear of its tick box and its eyes
      And the middle scrolls, down to the add field, between the header and the bar

    Scenario: The header takes two rows on a phone
      Given a 390 by 844 window
      Then the logo's star and the round buttons are on one row, and the steps on the next
      And the music panel spans the header

    Scenario: A full team fits without scrolling
      Given a 1280 by 720 window and 13 or 14 people
      Then every tile and the add field are in view

  Rule: The mascot hosts every step before the show
    It stands at the left end of the bar and never says a word.

    Scenario: A first visit has it big, reading along
      Given a first visit
      Then the mascot is big and curious
      When I type "Anna, Ben"
      Then it looks at what I type
      When I press Enter
      Then it is glad, and no longer big
      And a moment later it is proud

    Scenario Outline: It minds how many are in: <ticked> ticked
      Given <ticked> of 14 people are ticked
      Then the mascot is <mood>

      Examples:
        | ticked | mood     |
        | 0      | asleep   |
        | 1      | sheepish |
        | 2      | proud    |
        | 12     | proud    |
        | 13     | alarmed  |

    Scenario: The first tick wakes it with a start
      Given nobody is ticked
      When I tick "Anna"
      Then the mascot is alarmed, then sheepish

    Scenario: Removing people alarms it
      Given 8 people are ticked
      When I press "Remove people"
      Then the mascot is alarmed
      When I press "Done"
      Then the mascot is proud

    Scenario: It takes the chosen show to heart
      Given "Shark Bait" alarms the mascot, and "Hot Potato" doesn't say
      When I move on to the shows, and choose "Shark Bait", "Hot Potato" and "Surprise me"
      Then it is alarmed, then curious, then peeking between its ribbons

    Scenario: A click makes it dizzy for a moment
      Given a first visit
      When I click the mascot
      Then it is dizzy, then curious again
      And the add field still has the keyboard focus

    Scenario: It is only a decoration
      Given any window from a phone's to 1920 by 1080, and a team of 1 to 18
      Then the mascot covers no control and no word
      And where the bar has no room for it, it is gone
      And screen readers pass over it, and it takes no focus

  Rule: Moving on needs 2 to 12 ticked people

    Scenario Outline: Moving on with <ticked> ticked
      Given <ticked> people are ticked
      Then moving on to the shows is <state>

      Examples:
        | ticked | state   |
        | 1      | blocked |
        | 2      | allowed |
        | 12     | allowed |
        | 13     | blocked |

    Scenario: A first visit is ready for names, and asks for two without scolding
      Given a first visit
      Then the add field has the keyboard focus
      And beside the main button, a hint says "Add 2 or more. One gets lucky."
      When I add "Anna"
      Then the hint says "Anna can't win alone. Add one more."

    Scenario: Arriving at Who's in, Enter goes on
      Given 3 people are ticked
      When I open the app, go back from the shows, or go on to the next job from a result
      Then the main button has the keyboard focus each time, so Enter moves on to the shows

    Scenario: A double click goes one step
      Given 3 people are ticked
      When I double-click "Next: pick a show"
      Then I'm picking a show, and none has started

    Scenario: Ready says how many are in the running
      Given 8 people are ticked
      Then the bar says "8 in, 1 lucky winner."

    Scenario: Too few ticked says why
      Given 1 person is ticked
      Then I'm told "At least 2 people are needed. 1 is ticked."

    Scenario: Too many ticked says why
      Given 13 people are ticked
      Then I'm told "At most 12 people can take part. 13 are ticked."

  Rule: Pick a show follows Who's in

    Scenario: The shows step says how many are in
      Given "Anna", "Ben" and "Carla" are ticked
      When I move on to the shows
      Then "3 in" sits beside "Pick a show", and no names

    Scenario: Going back keeps the ticks
      Given "Anna" and "Ben" are ticked
      And I moved on to the shows
      When I go back to who's in
      Then "Anna" and "Ben" are still ticked

  Rule: Pick a show is one big poster and a wall of small tickets

    Scenario: The poster is the chosen show, big
      Given "Hot Potato", described as "A bomb goes round the circle.", is chosen
      Then the poster shows its still, 16 : 9, its name and its description
      When I choose "Shark Bait"
      Then a curtain parts on the poster, and it is Shark Bait's

    Scenario: A ticket is the show's still with its name on it
      Given a scenario named "Hot Potato", described as "A bomb goes round the circle."
      Then its ticket is its still, with "Hot Potato" on a label over it
      And its description is read out with it, and shown on the poster

    # Decision 0024.
    Scenario: Every ticket is in view without scrolling
      Given 11 shows and Surprise me, in a 1280 by 720 or 1920 by 1080 window
      Then all 12 tickets are whole, in 4 rows of 3
      And with 9 or 10 shows, Surprise me widens to fill the last row
      And with more shows than fit, the tickets scroll, and a row half in view says so

    # Decision 0024.
    Scenario: A small window has two tickets across
      Given an 800 by 600 window, or a phone's
      Then the tickets are two across, and scroll
      And on the phone the poster comes first and scrolls with them, over a bar that stays put

  Rule: Choosing a show, then starting it

    Scenario: Clicking a show chooses it, and nothing starts
      Given "Anna", "Ben" and "Carla" are ticked
      And I moved on to the shows
      When I click "Shark Bait"
      Then "Shark Bait" is chosen, marked by a check mark as well as by colour
      And the poster names it
      And the show hasn't started

    Scenario: Start plays the chosen show
      Given "Anna", "Ben" and "Carla" are ticked, and "Shark Bait" is chosen
      When I press "Start Shark Bait"
      Then Shark Bait starts with "Anna", "Ben" and "Carla"

    Scenario: The keyboard moves between the shows, and Enter on the chosen one goes on
      Given 8 people are ticked, and one of the shows can't run with 8
      When the focus is on a ticket and I press the right or the left arrow
      Then the focus moves to the next or the previous ticket, round from the last to the first, skipping none
      When I press the down or the up arrow
      Then the focus moves to the nearest ticket in the row below or above, and stays put at the wall's edge
      When I press Enter on a show's ticket
      Then it is chosen, and nothing starts
      When I click it again
      Then nothing starts
      When I press Enter on it again
      Then it starts, as the main button would start it

    Scenario: A show with a line-up leads to it
      When I choose "The Race"
      Then the poster says "Next: the place and everyone's hat."
      And the main button reads "Next: line up the racers", from the line-up's heading

    Scenario: Start with last line-up
      Given "The Race" is chosen, and its Line-up was last left on "Autumn"
      When I press "Start with last line-up"
      Then The Race starts at once, everyone in the look kept for them, on "Autumn"
      And a Line-up last left on "Surprise" draws its theme afresh

    Scenario: No last line-up until one is kept
      Given no Line-up was ever kept for "The Race" in this browser
      When I choose "The Race"
      Then the bar offers "Skip the line-up", not "Start with last line-up"
      When I open its Line-up, then go back to the shows
      Then the bar offers "Start with last line-up", not "Skip the line-up"

    Scenario: Skip the line-up
      Given "The Race" is chosen, and no Line-up was ever kept for it
      When I press "Skip the line-up"
      Then The Race starts at once, everyone's look and its theme drawn afresh

  Rule: Tickets show whether their show can run

    Scenario Outline: A ticket that can't run with today's count is disabled, with the reason
      Given a scenario that takes 3 to 6 people
      And <count> people are ticked
      Then its ticket is disabled
      And it says "<reason>", and nothing about how many it takes when it can run

      Examples:
        | count | reason     |
        | 8     | At most 6  |
        | 2     | At least 3 |

  Rule: The show played last time is ready to play again

    Scenario: The show played last time is chosen, and Enter goes on with it
      Given I played "Hot Potato" on my last visit
      When I move on to the shows
      Then "Hot Potato" is chosen and marked "Last time"
      And the main button has the keyboard focus, so Enter starts it again

    Scenario: If the last show can't run today, the first one that can is chosen
      Given I played "Hot Potato" on my last visit, and it takes at most 6 people
      And 8 people are ticked
      When I move on to the shows
      Then the first scenario that takes 8 people is chosen
      And the main button has the keyboard focus

    Scenario: A show stopped before its result isn't last time's
      Given I played "Hot Potato" on my last visit
      When I start "Shark Bait" and press Esc before its result
      Then "Hot Potato" is still marked "Last time"
      And "Surprise me" still draws from every show but Hot Potato

    Scenario: If no show can run, the step says why
      Given no scenario takes 11 people
      And 11 people are ticked
      When I move on to the shows
      Then every ticket is disabled
      And I'm told no show can run with 11 people

  Rule: Surprise me lets the app draw the show

    Scenario: Surprise me is the last ticket
      Given I played "Hot Potato" last time, and 8 people are ticked
      When I move on to the shows
      Then after the shows' tickets comes "Surprise me", a curtain with eyes in its gap
      And the eyes are open, and shut when Surprise me can't run

    Scenario: Choosing Surprise me
      Given I played "Hot Potato" last time, and 8 people are ticked
      And I moved on to the shows
      When I click "Surprise me"
      Then "Surprise me" is chosen, marked by a check mark, and no show is
      And the poster says "Even you won’t know which show." and "One of 2 shows. Not Hot Potato again."
      And the main button reads "Start a surprise"

    Scenario: A surprise is any show that can run, but last time's
      Given I played "Hot Potato" last time, and 8 people are ticked
      And "The Race" takes at most 6 people
      When I start a surprise once for each draw the app can make
      Then "Shark Bait" and "Snail Race" each start once
      And the app picks the unlucky person as it does for any show

    Scenario: A show with a line-up skips it
      Given a surprise can only draw "The Race", whose Line-up was last left on "Autumn"
      When I press "Start a surprise"
      Then The Race starts at once, everyone in the look kept for them, on "Autumn"
      And with no line-up kept, a surprise draws everyone's look afresh

    Scenario: Surprise me needs two shows that can run
      Given only 1 of the shows takes 9 people
      When I move on to the shows
      Then "Surprise me" is disabled
      And it says "Only 1 show can run"

    Scenario: A host who likes surprises gets one again
      Given I started a surprise, and it drew "Shark Bait" and played to the result
      When I reload the page and move on to the shows
      Then "Surprise me" is chosen again, and "Shark Bait" is marked "Last time"
      When I play "Hot Potato" myself, reload and move on to the shows
      Then "Hot Potato" is chosen

    Scenario: Run again after a surprise plays the same show
      Given I started a surprise, and it drew "Shark Bait"
      When the show ends and I choose "Run again"
      Then Shark Bait plays again

  Rule: Mute and fullscreen

    Scenario: Mute is remembered in this browser
      Given I turned the sound off
      When I reload the page
      Then the sound is still off

    Scenario: Fullscreen is offered where the browser allows it
      Given the browser supports fullscreen
      Then I can switch the page to fullscreen and back

    Scenario: No fullscreen control where the browser can't do it
      Given the browser doesn't support fullscreen
      Then no fullscreen control is shown

  Rule: Music has its own switch and volume

    Scenario: The music button opens the music panel
      When I click the music button in the header
      Then a panel opens under it with a "Music" switch and a "Volume" slider showing its value
      And Esc or a click outside closes the panel, and the focus goes back to the button

    Scenario: Music starts on, at 70%
      Given a first visit
      Then the music is on, at 70%

    Scenario: Music and its volume are remembered in this browser
      Given I turned the music off and set its volume to 40%
      When I reload the page
      Then the music is still off, at 40%

    Scenario: Sound off silences the music too
      Given the sound is off
      Then the music button shows the music as off
      And the panel's switch and slider are disabled, with the reason "Sound is off."
      When I turn the sound back on
      Then the music is on or off, at the volume, as I left it

    Scenario: Moving the volume plays a sample
      When I move the volume slider
      Then a short sample of music plays at the new volume
      And moving it again while the sample plays changes its volume without starting it over
      And the sample stops when the panel closes
