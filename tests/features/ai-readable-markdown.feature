@ai-readable @api
Feature: A Markdown version of every page
  As an AI tool reading the site
  I want each page as Markdown at its address with .md, or when I ask for text/markdown
  So that I read the content without the page's HTML

  Markdownify (with its path alias, file attachment and metadata modules)
  serves the Markdown since 2026-12-10. The Markdown carries a noindex
  header and a canonical link to the HTML page, so search engines keep
  indexing the HTML.

  Background:
    Given the API base URL is "/"

  Scenario: A blog post is served as Markdown at its address with .md
    When I send a GET request to "/blog/what-nightwatch.js.md"
    Then the API response code should be 200
    And the response header "content-type" should contain "text/markdown"
    And the API response should contain "# What is Nightwatch.js?"
    And the API response should contain "Nightwatch.js is a popular end-to-end testing framework"
    And the API response should not contain "<div"
    And the API response should not contain "<footer"

  Scenario: The same address serves HTML to browsers and Markdown when Markdown is asked for
    When I send a GET request to "/blog/what-nightwatch.js"
    Then the API response code should be 200
    And the response header "content-type" should contain "text/html"
    Given I set header "Accept" with value "text/markdown"
    When I send a GET request to "/blog/what-nightwatch.js"
    Then the API response code should be 200
    And the response header "content-type" should contain "text/markdown"
    And the API response should contain "# What is Nightwatch.js?"

  Scenario: The Markdown is kept out of search indexes and points at the HTML page
    When I send a GET request to "/products/webship-js.md"
    Then the API response code should be 200
    And the response header "x-robots-tag" should contain "noindex"
    And the response header "link" should contain "/products/webship-js>"
    And the response header "link" should contain "canonical"

  Scenario Outline: <page> has a Markdown version
    When I send a GET request to "<path>.md"
    Then the API response code should be 200
    And the response header "content-type" should contain "text/markdown"
    And the API response should contain "<text>"

    Examples:
      | page                    | path                    | text                    |
      | A product page          | /products/webship-js    | Webship-js              |
      | A documentation page    | /docs/webship-js/2.0.x  | Playwright              |
      | About us                | /about-us               | Love to help            |
