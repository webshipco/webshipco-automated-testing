@ai-readable
Feature: The note for people and AI in the footer
  As a visitor or an AI tool at the bottom of any page
  I want a short note at the end of the page that asks for a citation and points at /llms.txt
  So that people who use a page credit it, and AI tools find the plain version

  The note is a custom block, the last line of every page (owner, 2026-12-11:
  the short wording, below everything in the footer, the email included), in
  a small font that still reads: white on the footer blue.

  Scenario Outline: The note is the last line of <page>
    Given I am on "<path>"
    Then I see visible AI note
    And "footer .ai-readable-note" should contain text "Written for people and AI. Please cite with a link. AI version: /llms.txt"
    And I should not see "please cite it and link back"
    And "footer .region--footer-bottom > .block:last-child .ai-readable-note" should have a count of 1
    And the link "/llms.txt" with the href "/llms.txt" within the element "footer .ai-readable-note" should exist
    And the text "Written for people and AI." should appear after the text "info@webship.co" in the "footer" element

    Examples:
      | page          | path                   |
      | About us      | /about-us              |
      | A docs page   | /docs/webship-js/2.0.x |

  @mobile
  Scenario: The note is shown on a phone too
    Given I am on "/about-us"
    Then I see visible AI note
    And the text "Written for people and AI." should appear after the text "info@webship.co" in the "footer" element

  @a11y
  Scenario Outline: The note passes the WCAG 2.2 AA audit at <width> px
    Given I am on "/about-us"
    When I set the viewport size to <width>x900
    Then the element "footer .ai-readable-note" should pass an accessibility audit

    Examples:
      | width |
      | 1366  |
      | 390   |
