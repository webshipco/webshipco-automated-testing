@a11y
Feature: Accessibility of the main pages
  As a visitor who uses a keyboard, a screen reader or a zoomed screen
  I want the main pages to follow WCAG 2.2 AA
  So that I can use the site like anyone else

  Scenario Outline: <page> has a language, landmarks, a skip link and named controls
    Given I am on "<path>"
    Then the page should declare a language
    And the page should have a main landmark
    And the page should have a navigation landmark
    And the page should have a skip link
    And every link should have an accessible name
    And every button should have an accessible name
    And every form field should have an accessible label
    And user zoom should be allowed
    And the page should pass the accessibility rules "button-name, link-name, label, html-has-lang, document-title, bypass, aria-valid-attr, aria-allowed-attr, duplicate-id-aria, list, listitem, meta-viewport"

    Examples:
      | page                  | path                             |
      | Home                  | /                                |
      | Products              | /products                        |
      | A documentation page  | /docs/webship-js/2.0.x/api-steps |
      | Blog                  | /blog                            |
      | Contact               | /contact                         |
