@a11y @wcag-aa
Feature: WCAG 2.2 AA on every template
  As a visitor who uses a keyboard, a screen reader, a phone or a zoomed screen
  I want every kind of page to meet WCAG 2.2 AA
  So that I can use the site like anyone else

  One page of each template on a desktop (1366 px), the templates whose
  layout changes on a phone at 390 px too, and the documentation in its
  light and its dark mode, each width and mode at least once. axe checks the WCAG 2.2
  A and AA rules (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa): colour
  contrast, names, structure, target size and the others; its best practices
  are written to the report but do not fail a scenario. Every page of the
  sitemap is checked the same way by the full-site sweep, run by hand
  (scripts/a11y-sweep.js and the "WCAG 2.2 AA sweep" workflow).

  Scenario Outline: <page> meets WCAG 2.2 AA at <width> px
    Given I set the viewport size to <width>x900
    And I am on "<path>"
    Then the page should pass the WCAG 2.2 AA audit
    And the page should not scroll sideways

    Examples: The pages of the site
      | page                 | path                                  | width |
      | Home                 | /                                     | 1366  |
      | Home                 | /                                     | 390   |
      | Products             | /products                             | 1366  |
      | A product            | /products/webship-js                  | 1366  |
      | A product            | /products/webship-js                  | 390   |
      | A release            | /products/webship-js/releases/2.0.12  | 1366  |
      | The blog             | /blog                                 | 1366  |
      | The blog             | /blog                                 | 390   |
      | A blog post          | /blog/what-functional-testing         | 1366  |
      | A blog post          | /blog/what-functional-testing         | 390   |
      | About us             | /about-us                             | 1366  |
      | Contact              | /contact                              | 1366  |
      | Contact              | /contact                              | 390   |
      | Privacy policy       | /privacy-policy                       | 1366  |
      | The Workspace page   | /workspace                            | 1366  |
      | The Workspace page   | /workspace                            | 390   |
      | Search               | /search/node?keys=webship-js          | 1366  |
      | Search               | /search/node?keys=webship-js          | 390   |
      | Page not found       | /this-page-does-not-exist             | 1366  |

  Scenario Outline: <page> meets WCAG 2.2 AA at <width> px, <mode> mode
    Given I set the viewport size to <width>x900
    And I am on "<path>"
    When I switch the documentation to <mode> mode
    Then the page should pass the WCAG 2.2 AA audit
    And the page should not scroll sideways

    Examples: The documentation
      | page                  | path                                                                                     | width | mode  |
      | Documentation         | /docs                                                                                    | 1366  | light |
      | Documentation         | /docs                                                                                    | 390   | dark  |
      | Books                 | /docs/books                                                                              | 1366  | dark  |
      | A book chapter        | /docs/books/automated-functional-testing-recipes/chapter-15-accessibility-testing       | 1366  | light |
      | A book chapter        | /docs/books/automated-functional-testing-recipes/chapter-15-accessibility-testing       | 390   | dark  |
      | A Webship-js page     | /docs/webship-js/2.0.x/api-steps                                                         | 1366  | dark  |
      | A Webship-js page     | /docs/webship-js/2.0.x/api-steps                                                         | 390   | light |
      | External Steps        | /docs/webship-js/2.0.x/extra-steps                                                       | 1366  | light |
      | A step pack           | /docs/webship-js/2.0.x/drupal-core-step-definitions                                      | 390   | light |
      | A step of a pack      | /docs/webship-js/2.0.x/drupal-core-step-definitions/given-i-am-not-logged-in             | 390   | dark  |
      | The Workspace book    | /docs/webship-workspace/1.0.x                                                            | 1366  | dark  |
      | A Workspace plugin    | /docs/webship-workspace/1.0.x/plugins/docker                                             | 1366  | light |
