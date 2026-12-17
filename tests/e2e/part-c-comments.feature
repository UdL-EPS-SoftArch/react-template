@part-c
Feature: Comment on an event
  In order to talk with other participants
  As a logged-in student
  I want to post a comment on an event

  Background:
    Given an event titled "E2E Talk" created by "demo" exists
    And I open the main page

  Scenario: A posted comment appears and is saved
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the page of the event "E2E Talk"
    And I write the comment "See you there"
    And I click the button "Post comment"
    Then I should see "See you there" in the comment list
    When I reload the page
    Then I should see "See you there" in the comment list

  Scenario: A blank comment is rejected
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the page of the event "E2E Talk"
    And I write the comment "   "
    And I click the button "Post comment"
    Then I should see the form error "Write something before posting"
    And I should see the text "No comments yet."

  Scenario: A visitor is asked to log in
    When I open the page of the event "E2E Talk"
    Then I should see the text "Log in to write a comment."
    And I should not see the button "Post comment"
