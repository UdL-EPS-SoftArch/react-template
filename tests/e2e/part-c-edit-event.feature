@part-c
Feature: Edit an event
  In order to keep my event up to date
  As the creator of an event
  I want to change its details

  Scenario: The creator renames the event
    Given an event titled "E2E Original" created by "demo" exists
    And I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the edit page of the event "E2E Original"
    And I change the event title to "E2E Renamed" and save
    Then the event "E2E Renamed" exists
