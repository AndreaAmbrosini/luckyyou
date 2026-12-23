Feature: The result screen
  Winning is losing: the person picked gets the job, and a sarcastic
  congratulation.

  Rule: The result names the unlucky person

    Scenario: The unlucky person is congratulated
      Given the app picked "Ben"
      When the show ends
      Then the heading says "Lucky you, Ben 🎉"
      And below it says "Sorry for your win"
      And the heading has the keyboard focus

  Rule: The news arrives one piece at a time

    Scenario: The card comes in, then the name and the ribbon, then the buttons
      When the show ends
      Then the card, the name and the ribbon come in, in that order
      And the buttons come in after the ribbon
      And they can't take the focus or a press until they are in
      And confetti falls behind the card

    Scenario: With reduced motion, everything is simply there
      Given the browser asks for reduced motion
      When the show ends
      Then every part is there from the start, the buttons ready to press
      And no confetti falls
      And the mascot is sheepish already, and the others are glad

  Rule: The mascot takes the news harder than anyone

    Scenario: It beams at the ta-da, then sags with the trombone
      When the show ends
      Then the mascot is glad as the name lands
      And it is alarmed, and sags a step further with each of the trombone's four notes
      And it ends up sheepish

    Scenario: The winner's photo gets a frame, with the mascot pinned to it
      Given the app picked "Ben", who has a photo
      When the show ends
      Then Ben's photo is framed beside the mascot

    Scenario: Without a photo the mascot stands in
      Given the app picked "Ben", who has no photo
      When the show ends
      Then there is no frame, only the mascot

    Scenario: A click makes it dizzy for a moment, without a sound
      Given the sound is on
      And the mascot has settled
      When I click the mascot
      Then it is dizzy, then sheepish again
      And the click made no sound

    Scenario: It is only a decoration
      When the show ends
      Then screen readers pass over the mascot, and it takes no focus

  Rule: The others watch from the dark

    Scenario: Everyone who got away is glad
      Given "Anna", "Ben" and "Carla" are ticked, and "Carla" has a photo
      When the show ends on "Ben"
      Then a pair of eyes and Carla's photo watch from the bottom of the screen
      And the eyes are glad once the name lands
      And screen readers pass over them

    Scenario: Every eye follows the pointer
      Given the mascot has settled
      When the pointer moves to the right
      Then the mascot and the others look to the right

  Rule: A ta-da that deflates

    Scenario: A ta-da turns into a sad trombone
      Given the sound is on
      When the show ends
      Then a ta-da plays and deflates into a sad trombone
      And it stops when I leave the result

    Scenario: A muted run's result is silent
      Given the sound is off
      When the show ends
      Then nothing is heard

  Rule: What happens next

    Scenario: Run again plays the same show for the same people
      Given the result says "Lucky you, Ben 🎉"
      When I choose "Run again"
      Then a new show starts with the same people and scenario

    Scenario: The next job is for everyone but the winner
      Given "Anna", "Ben" and "Carla" are ticked
      And the result says "Lucky you, Ben 🎉"
      When I choose "Next job, without Ben"
      Then I'm on the who's-in step, with "Anna" and "Carla" ticked

    Scenario: Two people both stay in for the next job
      Given "Anna" and "Ben" are ticked
      And the result says "Lucky you, Ben 🎉"
      When I choose "Next job"
      Then I'm on the who's-in step, with "Anna" and "Ben" ticked

    Scenario: A different show for the same people
      Given the result is showing
      When I choose "Different show"
      Then I'm picking a show, with the same people in
