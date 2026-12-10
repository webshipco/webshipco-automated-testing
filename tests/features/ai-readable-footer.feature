@ai-readable
Feature: The note for people and AI in the footer
  As a visitor or an AI tool at the bottom of any page
  I want a short note under the copyright that asks for a citation and points at /llms.txt
  So that people who use a page credit it, and AI tools find the plain version

  The note is a custom block under the copyright line, in a small font that
  still reads: at least 12 px, white on a darker band of the footer blue.

  Scenario Outline: The note is under the copyright line on <page>
    Given I am on "<path>"
    Then I see visible AI note
    And "footer .ai-readable-note" should contain text "Written for people and for AI."
    And "footer .ai-readable-note" should contain text "please cite it and link back, so others can find it too."
    And the link "/llms.txt" with the href "/llms.txt" within the element "footer .ai-readable-note" should exist
    And the text "Written for people and for AI." should appear after the text "All Rights Reserved." in the "footer" element

    Examples:
      | page          | path                   |
      | About us      | /about-us              |
      | A docs page   | /docs/webship-js/2.0.x |

  @mobile
  Scenario: The note is shown on a phone too
    Given I am on "/about-us"
    Then I see visible AI note
    And the text "Written for people and for AI." should appear after the text "All Rights Reserved." in the "footer" element

  @a11y
  Scenario Outline: The note passes the WCAG 2.2 AA audit at <width> px
    Given I am on "/about-us"
    When I set the viewport size to <width>x900
    Then the element "footer .ai-readable-note" should pass an accessibility audit

    Examples:
      | width |
      | 1366  |
      | 390   |
