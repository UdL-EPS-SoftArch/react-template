@part-c @admin
Feature: Dismiss unjustified reports
  In order to keep content that breaks no rule
  As an admin
  I want to dismiss a report without removing the content

  Background:
    Given an event titled "E2E Harmless" created by "demo" exists

  Scenario: The admin dismisses the report on an event
    Given the event "E2E Harmless" has been reported
    When I log in as the admin and open the admin page
    Then I should see "Pending review" on "Reported event: E2E Harmless"
    When I click "Dismiss report" on "Reported event: E2E Harmless"
    And I click "Yes, dismiss" on "Reported event: E2E Harmless"
    Then I should see the admin message "Report dismissed. The event is still published."
    And "Reported event: E2E Harmless" should not be listed
    And the report no longer exists
    And the event "E2E Harmless" exists

  Scenario: The admin dismisses the report on a comment
    Given a reported comment "E2E fine words" on the event "E2E Harmless" exists
    When I log in as the admin and open the admin page
    And I click "Dismiss report" on "Reported comment: E2E fine words"
    And I click "Yes, dismiss" on "Reported comment: E2E fine words"
    Then I should see the admin message "Report dismissed. The comment is still published."
    And the report no longer exists
    And the reported comment still exists

  Scenario: Cancelling keeps the report
    Given the event "E2E Harmless" has been reported
    When I log in as the admin and open the admin page
    And I click "Dismiss report" on "Reported event: E2E Harmless"
    And I click "Cancel" on "Reported event: E2E Harmless"
    Then the report still exists

  Scenario: A failed dismissal shows an error and keeps the report
    Given the event "E2E Harmless" has been reported
    And reports cannot be dismissed
    When I log in as the admin and open the admin page
    And I click "Dismiss report" on "Reported event: E2E Harmless"
    And I click "Yes, dismiss" on "Reported event: E2E Harmless"
    Then I should see the admin message "Something went wrong. Please try again."
    And the report still exists

  Scenario: Confirming twice sends only one request
    Given the event "E2E Harmless" has been reported
    When I log in as the admin and open the admin page
    And I click "Dismiss report" on "Reported event: E2E Harmless"
    And I click "Yes, dismiss" twice on "Reported event: E2E Harmless"
    Then I should see the admin message "Report dismissed. The event is still published."
    And only one dismissal was sent

  Scenario: A student cannot dismiss a report through the API
    Given the event "E2E Harmless" has been reported
    Then the API refuses to let "demo" dismiss the report
    And the report still exists
