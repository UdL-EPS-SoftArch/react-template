@part-a
Feature: Explore public events
  In order to find activities in Barcelona
  As a visitor
  I want to browse, search, filter, and view public events

  Scenario: Open event exploration from the homepage
    Given I open the main page
    When I click the link "Browse events"
    Then I should see the events page

  Scenario: Browse the list and open event details
    Given I open the main page
    When I click the link "Events"
    Then I should see the events page
    And I should see the event "Part A Sample: Erasmus Study Meetup" in results
    When I click on the event link "Part A Sample: Erasmus Study Meetup"
    Then I should see the event detail page for "Part A Sample: Erasmus Study Meetup"
    And I should see the event address "Universitat de Barcelona, Gran Via de les Corts Catalanes 585, Barcelona"

  Scenario: Search events by title keyword
    Given I open the main page
    When I click the link "Events"
    And I search events for keyword "Running"
    Then I should see the event "Part A Sample: Erasmus Running Group" in results
    And I should not see the event "Part A Sample: Erasmus Study Meetup" in results

  Scenario: Filter events by category
    Given I open the main page
    When I click the link "Events"
    And I filter events by category "Trip"
    Then I should see the event "Part A Sample: Weekend Getaway Planning" in results
    And I should not see the event "Part A Sample: Erasmus Running Group" in results

  Scenario: Combine a keyword and category filter
    Given I open the main page
    When I click the link "Events"
    And I search events for keyword "Meetup" and category "Study"
    Then I should see the event "Part A Sample: Erasmus Study Meetup" in results
    And I should not see the event "Part A Sample: Erasmus Running Group" in results

  Scenario: Show a helpful message when a search has no matches
    Given I open the main page
    When I click the link "Events"
    And I search events for keyword "No matching event"
    Then I should see the empty event search message
