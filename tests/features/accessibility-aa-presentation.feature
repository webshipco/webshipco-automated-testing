@a11y @wcag-aa
Feature: Zoom, text spacing and media, WCAG 2.2 AA
  As a visitor who reads zoomed in, with my own text spacing, or with a screen reader
  I want the pages to keep working when I change how text looks
  So that I can read everything without scrolling sideways or losing words

  1.4.4 Resize Text: at 200 % the page does not scroll sideways (zoom halves
  the width of the window in CSS pixels). 1.4.10 Reflow is checked at 390 px
  in the template feature. 1.4.12 Text Spacing: with the spacing of the
  criterion, no text is cut off. 1.4.2 Audio Control: nothing plays sound by
  itself; the short video of About us plays without sound.

  Scenario Outline: <page> reads at 200 % without scrolling sideways
    Given I set the viewport size to 1366x900
    And I am on "<path>"
    Then the page should not scroll sideways at 200 % zoom

    Examples:
      | page            | path                                                   |
      | Home            | /                                                      |
      | A product       | /products/webship-js                                   |
      | A docs page     | /docs/webship-js/2.0.x/api-steps                       |
      | A book chapter  | /docs/books/the-art-of-releasing/chapter-05-the-plan-issue |

  Scenario Outline: <page> keeps every word with the WCAG text spacing
    Given I am on "<path>"
    Then no text should be cut off with the WCAG text spacing

    Examples:
      | page            | path                                    |
      | Home            | /                                       |
      | Products        | /products                               |
      | Contact         | /contact                                |
      | A docs page     | /docs/webship-js/2.0.x/api-steps        |

  Scenario Outline: Nothing plays sound by itself on <page>
    Given I am on "<path>"
    Then no media should play sound by itself

    Examples:
      | page      | path      |
      | Home      | /         |
      | About us  | /about-us |
