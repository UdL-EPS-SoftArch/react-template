@part-c
Feature: Password visibility, event chat and permissions
  In order to use the app comfortably and safely
  As a student
  I want to check my password, chat quickly and only manage my own events

  Background:
    Given an event titled "E2E Night chat" created by "demo" exists

  Scenario: The password can be shown and hidden
    Given I open the login page
    When I type the password "secret-words"
    Then the password is hidden
    When I click the password button "Show password"
    Then the password is readable
    When I click the password button "Hide password"
    Then the password is hidden

  Scenario: Enter sends a chat message
    Given I open the login page
    When I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the page of the event "E2E Night chat"
    And I write the comment "Meet at nine"
    And I press Enter in the chat
    Then I should see "Meet at nine" in the comment list

  Scenario: A student cannot manage someone else's event
    Given another student is logged in
    When I open the page of the event "E2E Night chat"
    Then I should see the text "0 / 5 participants"
    And I should not see the button "Delete event"
    And I should not see the link "Edit event"
