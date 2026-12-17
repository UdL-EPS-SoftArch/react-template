@part-c @admin
Feature: Suspend and reactivate users
  In order to stop abusive accounts
  As an admin
  I want to suspend and reactivate users

  Background:
    Given a student "e2emod" exists

  Scenario: The admin suspends and reactivates a student
    When I log in as the admin and open the admin page
    And I click "Suspend" on the student
    And I click "Yes, suspend" on the student
    Then the student should be suspended
    When I click "Reactivate" on the student
    And I click "Yes, reactivate" on the student
    Then the student should be active

  Scenario: Cancelling does not suspend
    When I log in as the admin and open the admin page
    And I click "Suspend" on the student
    And I click "Cancel" on the student
    Then the student should be active
