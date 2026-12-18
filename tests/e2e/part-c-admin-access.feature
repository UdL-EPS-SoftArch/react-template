@part-c
Feature: Admin page access and states
  In order to protect moderation tools
  As the platform owner
  I want only admins to use the admin page

  Scenario: A visitor is asked to log in
    When I open the admin page
    Then I should see the admin message "with an admin account to see this page."

  Scenario: A student is denied
    When I log in as a student and open the admin page
    Then I should see the admin message "Access denied. Only an active admin account can use this page."
    And I should not see the button "Suspend"

  @admin
  Scenario: There are no reports
    Given the report list is empty
    When I log in as the admin and open the admin page
    Then I should see the admin message "There are no reports to review."

  @admin
  Scenario: The reports cannot be loaded
    Given the report list cannot be loaded
    When I log in as the admin and open the admin page
    Then I should see the admin message "Something went wrong. Please try again."
