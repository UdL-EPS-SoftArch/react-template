Feature: Suspended account login
  Scenario: A suspended user sees a clear message and no session is kept
    Given the API reports the account as suspended
    And I open the login page
    When I enter "demo" and "password"
    Then I should see the message "This account is suspended. Contact an administrator."
    And the session cookie "MYAPP_AUTH" should not be set
