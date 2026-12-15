Feature: User registration
  Scenario: A new user registers and is sent to the login page
    Given I open the registration page
    When I register a new user with password "password123"
    Then I should be on the login page

  Scenario: A username that is already taken shows an error next to the field
    Given I open the registration page
    When I register a new user with password "password123"
    And I open the registration page
    And I register the same username again with password "password123"
    Then I should see the error "This username or email is already registered." next to the username field

  Scenario: A password shorter than 8 characters is rejected before submitting
    Given I open the registration page
    When I register with username "shortpass" and password "123"
    Then I should see the error "Password must be at least 8 characters." next to the password field
