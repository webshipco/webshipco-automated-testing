Feature: Home page
  As a visitor of webship.co
  I want the home page to say what Webship.co does and what is new
  So that I know where to go next

  Scenario: The home page says what Webship.co helps with and shows the latest releases
    Given I am on the homepage
    Then "title" should have text "Home | Webship.co"
    And I should be on the front page
    And "text=Love to help in speeding up the work of having Automated Functional Acceptance Testing" should be visible
    And "text='We LOVE to help with:'" should be visible
    And I see visible latest Webship-js release, latest Workspace release, latest book release

  Scenario: The latest Webship-js release opens its release page
    Given I am on the homepage
    When I click on latest Webship-js release
    Then "Releases" should be in the breadcrumb
    And "Webship-js" should be in the breadcrumb
    And the url should match "/products/webship-js/releases/[0-9]+[.][0-9]+[.][0-9]+$"

  Scenario: The home page has no newsletter form
    The newsletter form was removed on 2026-12-11, with the webform module.

    Given I am on the homepage
    Then "form.webform-submission-form" should have a count of 0
    And I should not see "Subscribe to our newsletter"

  Scenario: The pictures of the latest blog posts do not link to the picture's edit form
    Each of the latest posts opens from its title. Until 2026-11-18 its
    picture linked to /media/<id>/edit, the form that edits the picture,
    which answers 403 to a visitor; the picture is no longer a link.

    Given I am on the homepage
    Then "main a[href*='/media/'][href$='/edit']" should have a count of 0
