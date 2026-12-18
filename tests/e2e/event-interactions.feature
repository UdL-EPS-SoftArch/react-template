@event-interactions
Feature: Event and comment interactions
  In order to keep VibeCheck useful and safe
  As a signed-in student
  I want to report content and manage my own comments

  Background:
    Given a fresh event is available for interaction tests

  Scenario: A signed-in user reports an event
    Given I sign in as "demo" with password "password"
    When I open the interaction event
    And I report the event
    Then I see confirmation that my event report was submitted

  Scenario: A signed-in user reports a comment
    Given this event has a comment "An inappropriate comment"
    And I sign in as "demo" with password "password"
    When I open the interaction event
    And I report the comment
    Then I see confirmation that my comment report was submitted

  Scenario: A signed-out visitor is prompted to sign in before reporting
    Given I am signed out
    When I open the interaction event
    Then I am prompted to log in or register before reporting

  Scenario: A duplicate event report is rejected with a warning
    Given this event has already been reported by the signed-in user
    And I sign in as "demo" with password "password"
    When I open the interaction event
    And I report the event
    Then I see a warning that I have already reported this event

  Scenario: A duplicate comment report is rejected with a warning
    Given this event has a comment "A comment reported twice"
    And this comment has already been reported by the signed-in user
    And I sign in as "demo" with password "password"
    When I open the interaction event
    And I report the comment
    Then I see a warning that I have already reported this comment

  Scenario: A comment author can edit and delete their comment
    Given this event has a comment "Original comment from the author"
    And I sign in as "demo" with password "password"
    When I open the interaction event
    And I edit my comment to "Updated comment from the author"
    Then I see my updated comment
    When I delete my comment
    Then my comment is removed from the event

  Scenario: Another signed-in user cannot edit or delete my comment
    Given this event has a comment "A comment owned by demo"
    When I register and sign in as another user
    And I open the interaction event
    Then I do not see controls to edit or delete the comment
