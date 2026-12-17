@part-c
Feature: Join and leave an event
  In order to take part in an activity
  As a logged-in student
  I want to join an event and leave it again

  Background:
    Given an event titled "E2E Join me" created by "demo" exists

  Scenario: Join and then leave
    Given I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the page of the event "E2E Join me"
    Then I should see the text "0 / 5 participants"
    When I click the button "Join event"
    Then I should see the text "1 / 5 participants"
    When I click the button "Leave event"
    Then I should see the text "0 / 5 participants"

  Scenario: A full event cannot be joined
    Given the event "E2E Join me" is full
    And I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the page of the event "E2E Join me"
    Then I should see the text "1 / 1 participants"
    And the button "Event full" should be disabled
