@part-c
Feature: Create an event
  In order to organise activities for other students
  As a logged-in student
  I want to create an event with a valid form

  Scenario: Create an event with valid data
    Given I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the new event page
    And I fill the event form with title "E2E Picnic" and a future date
    And I submit the event form
    Then I should be on the page of the event "E2E Picnic"

  Scenario: The form rejects an empty title
    Given I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the new event page
    And I fill the event form with title "" and a future date
    And I submit the event form
    Then I should see the form error "Title is required"

  Scenario: The form rejects a past date
    Given I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the new event page
    And I fill the event form with title "Past event" and the date "2020-01-01T10:00"
    And I submit the event form
    Then I should see the form error "The date must be in the future"
