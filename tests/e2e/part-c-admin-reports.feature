@part-c @admin
Feature: Moderate reported content
  In order to keep the platform safe
  As an admin
  I want to review reports and remove inappropriate content

  Background:
    Given an event titled "E2E Reported" created by "demo" exists

  Scenario: The admin removes a reported event
    Given the event "E2E Reported" has been reported
    When I log in as the admin and open the admin page
    And I click "Remove event" on "Reported event: E2E Reported"
    And I click "Yes, remove" on "Reported event: E2E Reported"
    Then "Reported event: E2E Reported" should not be listed
    And the event "E2E Reported" no longer exists

  Scenario: The admin removes a reported comment and keeps the event
    Given a reported comment "E2E rude words" on the event "E2E Reported" exists
    When I log in as the admin and open the admin page
    And I click "Remove comment" on "Reported comment: E2E rude words"
    And I click "Yes, remove" on "Reported comment: E2E rude words"
    Then "Reported comment: E2E rude words" should not be listed
    And the event "E2E Reported" exists

  Scenario: Cancelling keeps the reported event
    Given the event "E2E Reported" has been reported
    When I log in as the admin and open the admin page
    And I click "Remove event" on "Reported event: E2E Reported"
    And I click "Cancel" on "Reported event: E2E Reported"
    Then the event "E2E Reported" exists
