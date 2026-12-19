@part-c @admin
Feature: Page and search the admin lists
  In order to moderate a growing community
  As an admin
  I want to page through reports and users and find an account quickly

  Scenario: Reports are paged and an emptied last page is left
    Given the last page of reports has a single report
    When I log in as the admin and open the admin page
    Then I should be on the first page of reports
    When I browse to the last page of reports
    And I click "Dismiss report" on the last report
    And I click "Yes, dismiss" on the last report
    Then I should be on the new last page of reports with 10 reports

  Scenario: Search results are paged
    Given 11 students whose name starts with "e2epage" exist
    When I log in as the admin and open the admin page
    And I search the users by the new students' prefix and status "all"
    Then I should see 10 users and "Page 1 of 2"
    When I open the "Next" page of users
    Then I should see 1 users and "Page 2 of 2"
    When I open the "Previous" page of users
    Then I should see 10 users and "Page 1 of 2"

  Scenario: Users are filtered by status
    Given a student "e2efind" exists
    When I log in as the admin and open the admin page
    And I search the users by the student's name and status "suspended"
    Then I should see the admin message "No users match your search."
    When I search the users by the student's name and status "active"
    And I click "Suspend" on the student
    And I click "Yes, suspend" on the student
    Then I should see the admin message "No users match your search."
    When I search the users by the student's name and status "suspended"
    Then the student should be suspended

  Scenario: An administrator cannot be suspended from the page
    When I log in as the admin and open the admin page
    Then the admin account should be marked "Administrator" and have no actions

  Scenario: Long names and comments fit on a phone
    Given an event titled "E2E Long" created by "demo" exists
    And a very long reported comment on the event "E2E Long" exists
    And a student with a very long name exists
    When I log in as the admin and open the admin page on a phone
    And I open every confirmation of the long comment and the long name
    Then the page should not scroll sideways
