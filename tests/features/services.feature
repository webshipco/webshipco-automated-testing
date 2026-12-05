Feature: Services
  As the owner of the site
  I want the Services page kept off the site
  So that no visitor finds it, from the menu, a link or its address

  The page was hidden on 2026-12-06 (archived, its menu link disabled, the home page's
  "See all services" link removed).

  Background:
    Given the API base URL is "/"

  Scenario: The address of the Services page is not public
    When I send a GET request to "/services"
    Then the API response code should be 403

  Scenario: No page links to the Services page
    Given I am on "/"
    Then "a[href='/services']" should have a count of 0
    When I go to "/about-us"
    Then "a[href='/services']" should have a count of 0
