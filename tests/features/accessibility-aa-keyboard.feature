@a11y @wcag-aa
Feature: The keyboard and the focus, WCAG 2.2 AA
  As a visitor who uses a keyboard
  I want to reach every control with Tab and always see where I am
  So that I can use the site without a mouse

  Each focus stop shows a focus indicator with 3:1 against what is around
  it (2.4.7, 1.4.11), and nothing of the page, the header that stays at the
  top among them, hides what has the focus (2.4.11).

  Scenario Outline: The first focus stops of <page> are visible at <width> px
    Given I set the viewport size to <width>x900
    And I am on "<path>"
    Then the first 30 focus stops should show a focus indicator that nothing hides

    Examples:
      | page              | path                                                | width |
      | the home page     | /                                                   | 1366  |
      | the home page     | /                                                   | 390   |
      | the contact page  | /contact                                            | 1366  |
      | a docs page       | /docs/webship-js/2.0.x/api-steps                    | 390   |

  Scenario: The skip link comes first and moves the focus to the content
    The cookie consent's own button is the very first stop (Klaro puts it
    at the top of the page); the skip link is the next one.

    Given I am on "/about-us"
    When I press Tab until the focus is on "a.skip-link" within 2 presses
    And the focused element should be visible with a focus indicator
    When I press the key "Enter"
    Then the path should be "/about-us"
    And the url should match "#main-content$"

  @desktop
  Scenario: The main menu is reached and followed with the keyboard
    Given I am on "/about-us"
    When I press Tab until the focus is on "#header-nav a[href='/docs']"
    Then the focused element should be visible with a focus indicator
    When I press the key "Enter"
    And I wait until the page is loaded
    Then the path should be "/docs"

  @mobile
  Scenario: The Menu button opens the menu from the keyboard and Escape closes it
    Given I am on "/about-us"
    When I press Tab until the focus is on "button[aria-controls='header-nav']"
    Then the focused element should be visible with a focus indicator
    When I press the key "Enter"
    Then "button[aria-controls='header-nav']" should have attribute "aria-expanded" with value "true"
    When I press Tab until the focus is on "#header-nav a[href='/docs']"
    Then the focused element should be visible with a focus indicator
    When I press the key "Escape"
    Then "button[aria-controls='header-nav']" should have attribute "aria-expanded" with value "false"

  @desktop
  Scenario: The side navigation of the docs is reached with the keyboard
    Given I am on "/docs/webship-js/2.0.x/api-steps"
    When I press Tab until the focus is on "#docs-sidebar a[aria-current='page']" within 120 presses
    Then the focused element should be visible with a focus indicator
    When I press Tab until the focus is on "#docs-sidebar .docs-nav__toggle"
    Then the focused element should be visible with a focus indicator

  Scenario: The docs search opens, finds and closes with the keyboard
    Given I am on "/docs/webship-js/2.0.x/api-steps"
    When I press Tab until the focus is on "[data-docs-search-open]" within 120 presses
    Then the focused element should be visible with a focus indicator
    When I press the key "Enter"
    Then the focused element should match ".docs-search__input"
    When I fill in "Search the documentation…" with "keyboard" by its "placeholder" attribute
    Then "#docs-search" should contain text "Keyboard"
    When I press the key "Escape"
    Then the focused element should match "[data-docs-search-open]"

  Scenario: A copy button of a code block is reached with the keyboard
    Given I am on "/docs/webship-js/2.0.x/install-webship-js"
    When I press Tab until the focus is on ".docs-code__copy" within 200 presses
    Then the focused element should be visible with a focus indicator
    And the focused element should be labeled "Copy"

  Scenario: The cookie consent is opened and closed with the keyboard
    Its "Manage consents" button opens the consent dialog; the focus goes into
    the dialog, and its Save button closes it. (Escape does not close Klaro's
    dialog; Save does, so the keyboard is never trapped.)

    Given I am on "/about-us"
    When I press Tab until the focus is on "#klaro_toggle_dialog" within 2 presses
    Then the focused element should be visible with a focus indicator
    When I press the key "Enter"
    Then "#klaro [role='dialog']" should be visible
    And the focused element should match "#klaro [role='dialog'] *"
    When I press Tab until the focus is on "#klaro .cm-btn-accept" within 10 presses
    Then the focused element should be visible with a focus indicator
    When I press the key "Enter"
    Then "#klaro [role='dialog']" should not be attached
