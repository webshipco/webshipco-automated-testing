Feature: Contact
  As a visitor who wants help with testing
  I want to read the email address of Webship.co
  So that I can write from my own mail app

  The contact page and its form were removed on 2026-12-11 (a form page is
  never cached, so it always reached the host). The email block, first in the
  footer of every page of the site theme (the login page uses the admin
  theme), shows only the address, as text: no link, no button, no heading,
  and the address appears nowhere else on the page. /contact sends the
  visitor to the home page.

  Scenario Outline: The end of <page> shows only the address, once, as text
    Given I am on "<path>"
    Then "footer #block-ctaforcommercialprofessionalsupport" should contain text "info@webship.co"
    And "#block-ctaforcommercialprofessionalsupport a, #block-ctaforcommercialprofessionalsupport h2, #block-ctaforcommercialprofessionalsupport h3, #block-ctaforcommercialprofessionalsupport img" should have a count of 0
    And "text=info@webship.co" should have a count of 1
    And "a[href^='mailto:']" should have a count of 0

    Examples:
      | page                 | path                             |
      | the home page        | /                                |
      | About us             | /about-us                        |
      | a documentation page | /docs/webship-js/2.0.x/api-steps |
      | the privacy policy   | /privacy-policy                  |

  Scenario: /contact sends the visitor to the home page
    Given I am on "/contact"
    Then the url should match "^https://[^/]+/$"
    And "a[href='/contact']" should have a count of 0
