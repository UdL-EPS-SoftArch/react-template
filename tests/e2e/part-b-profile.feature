Feature: User profile
  Scenario: A user changes their full name and email
    Given I have a registered user with password "password123"
    And I am logged in as that user
    When I open my profile
    And I change my full name to "Renamed Person" and my email
    And I save my profile
    Then I should see the status "Profile saved."
    And the full name field should show "Renamed Person"

  Scenario: The username cannot be changed
    Given I have a registered user with password "password123"
    And I am logged in as that user
    When I open my profile
    Then the username field should be disabled

  Scenario: A short new password is rejected next to the field
    Given I have a registered user with password "password123"
    And I am logged in as that user
    When I open my profile
    And I enter the new password "123" and save
    Then I should see the error "Password must be at least 8 characters." next to the password field

  Scenario: Another user's profile has no edit link
    Given I have a registered user with password "password123"
    And I am logged in as that user
    When I open the public profile of "demo"
    Then I should not see the link "Edit your profile"

  Scenario: Changing the password keeps the user logged in
    Given I have a registered user with password "password123"
    And I am logged in as that user
    When I open my profile
    And I enter the new password "newpassword1" and save
    Then I should see the status "Profile saved."
    When I open my profile
    Then I should still be logged in as that user

  Scenario: An email already used by another account shows an error next to the field
    Given I have a registered user with password "password123"
    And I am logged in as that user
    When I open my profile
    And I change my email to "demo@sample.app" and save
    Then I should see the error "This email is already in use." next to the email field
