@part-a @discovery
Feature: Browse event pages, locations and personal events
  Scenario: Browse multiple pages without losing a search
    Given eleven running events exist for the pagination test
    When I open the main page
    And I click the link "Events"
    And I browse the next public page of events
    And I search events for keyword "Part A Paging" and category "Sport"
    Then I see page 1 of 2 with 10 event cards
    When I click the link "Next"
    Then I see page 2 of 2 with 1 event cards
    And the paging search and category are preserved
    When I click the link "Previous"
    Then I see page 1 of 2 with 10 event cards

  Scenario: Joined events stay ordered across pages
    Given eleven running events exist for the pagination test
    And the demo user joins the eleven pagination events
    And I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I click the link "My Events"
    Then I see page 1 of 2 with 10 event cards
    And I should see the event "Part A Paging 11" in results
    When I click the link "Next"
    Then I see page 2 of 2 with 1 event cards
    And I should see the event "Part A Paging 1" in results
    When I click the link "Previous"
    Then I see page 1 of 2 with 10 event cards

  Scenario: A visitor can open a map of the event address
    Given the Part A test events exist
    When I open the page of the event "Part A E2E: Erasmus Running Group"
    And I click the button "Show map"
    Then the map and directions use "Parc de la Mitjana, Lleida"

  Scenario: A signed out visitor cannot view personal events
    When I open My Events directly
    Then I am asked to log in to view my events

  Scenario: The Lleida bus station has one meeting point for the map and directions
    Given the Part A test events exist
    When I open the page of the event "Part A E2E: Weekend Trip to Tarragona"
    And I click the button "Show map"
    Then the map and directions use "41.62123,0.63193"

  Scenario: A user can see events they created, joined and left
    Given an event titled "Part A Personal Meetup" created by "demo" exists
    And I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I click the link "My Events"
    And I click the link "Created"
    Then I should see the event "Part A Personal Meetup" in results
    When I click on the event link "Part A Personal Meetup"
    And I click the button "Join event"
    Then I should see the text "1 / 5 participants"
    When I click the link "My Events"
    Then I should see the event "Part A Personal Meetup" in results
    When I click on the event link "Part A Personal Meetup"
    And I click the button "Leave event"
    Then I should see the text "0 / 5 participants"
    When I click the link "My Events"
    Then the joined list no longer includes "Part A Personal Meetup"
