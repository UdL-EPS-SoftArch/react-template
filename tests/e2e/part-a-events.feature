@part-a
Feature: Explore public events
  In order to find activities in Lleida and nearby destinations
  As a visitor
  I want to browse, search, filter, and view public events

  Scenario: Open event exploration from the homepage
    Given I open the main page
    When I click the link "Browse events"
    Then I should see the events page

  Scenario: Browse the list and open event details
    Given I open the main page
    And the Part A test events exist
    When I click the link "Events"
    Then I should see the events page
    And I should see the event "Part A E2E: Erasmus Study Meetup" in results
    And the event result "Part A E2E: Erasmus Study Meetup" should show subcategory "Meetings"
    When I click on the event link "Part A E2E: Erasmus Study Meetup"
    Then I should see the event detail page for "Part A E2E: Erasmus Study Meetup"
    And I should see the event address "Universitat de Lleida, Plaça de Víctor Siurana 1, Lleida"
    And I should see the event subcategory "Meetings"

  Scenario: Search events by title keyword
    Given I open the main page
    And the Part A test events exist
    When I click the link "Events"
    And I search events for keyword "Running"
    Then I should see the event "Part A E2E: Erasmus Running Group" in results
    And I should not see the event "Part A E2E: Erasmus Study Meetup" in results

  Scenario: Filter events by category
    Given I open the main page
    And the Part A test events exist
    When I click the link "Events"
    And I filter events by category "Trip"
    Then I should see the event "Part A E2E: Weekend Trip to Tarragona" in results
    And I should not see the event "Part A E2E: Erasmus Running Group" in results

  Scenario: Filter events by subcategory
    Given I open the main page
    And the Part A test events exist
    When I click the link "Events"
    And I filter events by subcategory "Sport / Running"
    Then I should see the event "Part A E2E: Erasmus Running Group" in results
    And I should not see the event "Part A E2E: Erasmus Study Meetup" in results

  Scenario: Combine a category and subcategory filter
    Given I open the main page
    And the Part A test events exist
    When I click the link "Events"
    And I filter events by subcategory "Sport / Running" and category "Sport"
    Then I should see the event "Part A E2E: Erasmus Running Group" in results
    And I should not see the event "Part A E2E: Erasmus Study Meetup" in results

  Scenario: Combine a keyword and category filter
    Given I open the main page
    And the Part A test events exist
    When I click the link "Events"
    And I search events for keyword "Meetup" and category "Study"
    Then I should see the event "Part A E2E: Erasmus Study Meetup" in results
    And I should not see the event "Part A E2E: Erasmus Running Group" in results

  Scenario: Show a helpful message when a search has no matches
    Given I open the main page
    When I click the link "Events"
    And I search events for keyword "No matching event"
    Then I should see the empty event search message
