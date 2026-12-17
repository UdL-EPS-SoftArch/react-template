@part-c
Feature: Delete an event
  In order to remove an activity that will not take place
  As the creator of an event
  I want to delete it after confirming

  Background:
    Given an event titled "E2E Delete me" created by "demo" exists
    And I open the main page

  Scenario: The creator confirms the deletion
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the page of the event "E2E Delete me"
    And I click the button "Delete event"
    And I click the button "Yes, delete"
    Then I should be back on the event list
    And the event "E2E Delete me" no longer exists

  Scenario: Cancelling keeps the event
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the page of the event "E2E Delete me"
    And I click the button "Delete event"
    And I click the button "Cancel"
    Then I should not see the button "Yes, delete"
    And the event "E2E Delete me" exists

  Scenario: A visitor cannot delete the event
    When I open the page of the event "E2E Delete me"
    Then I should see the text "Log in to join this event."
    And I should not see the button "Delete event"
