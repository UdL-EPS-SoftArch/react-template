@community-map
Feature: Explore shared home cities
  Scenario: Guests see the destination without student locations
    Given I open the main page
    Then only Lleida is available on the community map

  Scenario: Explore a shared home city on a phone and sign out
    Given I have a registered user with password "password123"
    And I am logged in as that user
    When I open my profile
    And I set my country to "Bosnia & Herzegovina" and my home city to "Sarajevo"
    And I turn on community map sharing
    And I save my profile
    Then I should see the status "Profile saved."
    When I open the main page
    And I explore Sarajevo on the community map at phone width
    Then I can pause the map and reset the world view
    When I click the button "Logout"
    Then only Lleida is available on the community map
