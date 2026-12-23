Feature: The people list
  The team's names, kept in this browser only. Ticking chooses who is in
  today's pick.

  Rule: Names are tidied and must be unique

    Scenario: Extra spaces are removed
      When I add "  Anna   Maria  "
      Then the list shows "Anna Maria"

    Scenario: A name already on the list is refused, whatever its case
      Given the list has "Marco"
      When I add "marco"
      Then I'm told "Marco is already on the list."
      And "Marco" is highlighted on the list

    Scenario Outline: A name has 1 to 30 characters
      When I add a name of <length> characters
      Then it is <outcome>

      Examples:
        | length | outcome |
        | 0      | refused |
        | 30     | added   |
        | 31     | refused |

    Scenario: An empty name says what to do
      When I add "   "
      Then I'm told "Type a name first."

    Scenario: A name that is too long says how long it is
      When I add a name of 31 characters
      Then I'm told "A name can have up to 30 characters. This one has 31."

    Scenario: Characters are counted as people see them
      When I add a name made of 30 flag emoji
      Then it is added, as 30 characters

  Rule: A whole team can be added at once

    Scenario Outline: Names separated by <separator> are added together
      When I add "Anna", "Ben" and "Carla", separated by <separator>
      Then the list is "Anna", "Ben", "Carla"
      And nothing is refused

      Examples:
        | separator  |
        | commas     |
        | semicolons |
        | tabs       |
        | new lines  |

    Scenario: Empty gaps between names are ignored
      When I add "Anna,, Ben,"
      Then the list is "Anna", "Ben"
      And nothing is refused

    Scenario: The add button counts the names it will add
      Given the list has "Marco"
      When I type "Anna, Ben, marco"
      Then the add button reads "Add 2"

    Scenario: Names that can't join are skipped, in one line
      Given the list has "Marco"
      When I add "Lena", "marco", a name of 31 characters and "Noor" at once
      Then the list is "Lena", "Marco", "Noor"
      And I'm told "Added 2. Marco is already on the list. 1 name is over 30 characters."
      And "Marco" is highlighted on the list
      And the add field keeps the name of 31 characters

    Scenario: Many names already on the list are summed up
      Given the list has "Anna", "Ben", "Carla", "Dario" and "Elena"
      When I add "anna, ben, carla, dario, elena"
      Then I'm told "Anna, Ben and 3 more are already on the list."

  Rule: The list is in alphabetical order

    Scenario: Case doesn't change the order
      Given the list has "ben", "Carla" and "Anna"
      Then the list is "Anna", "ben", "Carla"

    Scenario: A new person is added ticked, in their place
      Given the list is "Anna", "Carla"
      When I add "Ben"
      Then the list is "Anna", "Ben", "Carla"
      And "Ben" is ticked

  Rule: Ticking chooses who is in today's pick

    Scenario: Unticking keeps the person on the list
      Given the list has "Anna", ticked
      When I untick "Anna"
      Then "Anna" is still on the list, unticked

    Scenario: Everyone can be ticked or unticked at once
      Given the list has "Anna", ticked, and "Ben", unticked
      When I tick everyone
      Then "Anna" and "Ben" are ticked
      When I untick everyone
      Then nobody is ticked

  Rule: Whoever won sits out the rest of the day

    Scenario: A winner is out for today, and back in tomorrow
      Given "Anna", "Ben" and "Carla" are ticked, and "Ben" won today's first job
      When I go on to the next job
      Then "Ben" is unticked
      When I reload the page
      Then "Ben" is still unticked
      When I open the app the next day
      Then "Ben" is ticked

    Scenario: Ticking a winner brings them back
      Given "Anna", "Ben" and "Carla" are ticked, and "Ben" won today's first job
      When I go on to the next job
      And I tick "Ben"
      Then "Ben" is ticked, as if they had never won

    Scenario: A winner's tile says why they are out
      Given "Anna", "Ben" and "Carla" are ticked, and "Ben" won today's first job
      When I go on to the next job
      Then only "Ben" is marked "Won today"
      When I tick "Ben"
      Then nobody is marked "Won today"

  Rule: Everyone on the list is a pair of eyes

    Scenario: Whoever is in is awake, and whoever isn't sleeps
      Given the list has "Anna", ticked, and "Ben", unticked
      Then Anna's eyes are open and Ben's are shut
      When I tick "Ben"
      Then Ben's eyes are open

    Scenario: A saved photo takes the place of the eyes
      Given the list has "Anna", with a photo, and "Ben"
      Then Anna's photo button shows the photo, and Ben's a pair of eyes

    Scenario: Everyone looks at whoever was just ticked or unticked
      Given "Anna", "Ben" and "Carla" are on the list, side by side
      When I untick "Carla" with the keyboard
      Then "Anna" and "Ben" look right, at Carla

    Scenario: Everyone looks at the tile or button under the pointer
      Given "Anna", "Ben" and "Carla" are on the list, side by side
      When the pointer goes to Ben's tile
      Then "Anna" looks right and "Carla" left, and "Ben" looks straight out
      When the pointer rests on nothing for a while
      Then everyone looks straight out again

    Scenario: The main button makes everyone nervous
      Given "Anna", "Ben" and "Carla" are on the list, side by side, and "Carla" is out
      When the pointer goes to the main button
      Then "Anna" and "Ben" stare at it, wide-eyed, and "Carla" sleeps on
      When the pointer leaves it
      Then "Anna" and "Ben" calm down

    Scenario: While removing, everyone watches the pointer
      Given "Anna", "Ben" and "Carla" are on the list, side by side, and "Carla" is out
      When I choose "Remove people", and the pointer moves left of them all
      Then all three are wide-eyed, looking left

    Scenario: With less motion, the eyes stay put
      Given the browser asks for less motion
      And "Anna", "Ben" and "Carla" are on the list, side by side
      When the pointer goes to Ben's tile
      Then everyone looks straight out

  Rule: Removing someone is a separate step

    Scenario: Ticking never removes anyone
      Given the list has "Anna"
      Then there is no remove button for "Anna"
      When I choose "Remove people"
      Then there is a remove button for "Anna"

    Scenario: Removing takes the person off at once
      Given the list has "Anna"
      And I chose "Remove people"
      When I remove "Anna"
      Then the list is empty

    Scenario: While removing, nobody can be ticked or added
      Given I chose "Remove people"
      Then names can't be ticked or unticked
      And no name can be added
      When I choose "Done"
      Then names can be ticked and added again

  Rule: The list is kept in this browser only

    Scenario: The list survives a reload
      Given the list has "Anna"
      When I reload the page
      Then the list shows "Anna"

    Scenario: A damaged stored list keeps what still makes sense
      Given the stored list holds "Anna", an entry with no name and "anna"
      When the app starts
      Then the list is "Anna"

    Scenario: A list stored by an older version keeps what still makes sense
      Given the stored list holds "Anna" without a ticked state
      When the app starts
      Then "Anna" is on the list, ticked

    Scenario Outline: Storage that is <problem> doesn't stop the app
      Given this browser's storage is <problem>
      When I add "Anna"
      Then the list shows "Anna"

      Examples:
        | problem |
        | blocked |
        | full    |
