Feature: User login
  Scenario: Successful login
    Given I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"

  Scenario: Login sets a Secure session cookie
    Given I open the login page
    When I enter "demo" and "password"
    Then I should see the user page for "demo"
    And the session cookie "MYAPP_AUTH" should be set as Secure

  Scenario: A wrong password shows a clear message
    Given I open the login page
    When I enter "demo" and "wrong-password"
    Then I should see the message "Wrong username or password."
    And the session cookie "MYAPP_AUTH" should not be set

  Scenario: Logout clears the session cookie
    Given I open the login page
    When I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I click the button "Logout"
    Then the session cookie "MYAPP_AUTH" should not be set
    And I should see the button "Login" in the navbar
