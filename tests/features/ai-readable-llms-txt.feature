@ai-readable @api
Feature: /llms.txt for AI tools
  As an AI tool reading the site
  I want a /llms.txt built from the site name, a summary, the docs and the main and footer menus
  So that I find the main pages of the site without crawling every page

  The site serves /llms.txt (llmstxt.org) with the llms_txt module since
  2026-12-10. Its menus are read from the site's main and footer menus on
  each request, so a new menu link shows up here without an edit.

  Background:
    Given the API base URL is "/"

  Scenario: /llms.txt is Markdown with the site name, the docs and the main and footer menus
    When I send a GET request to "/llms.txt"
    Then the API response code should be 200
    And the response header "content-type" should contain "text/markdown"
    And the API response should contain "# Webship.co"
    And the API response should contain "## Docs"
    And the API response should contain "/docs/webship-js/2.0.x.md)"
    And the API response should contain "## Main navigation"
    And the API response should contain "[Products]("
    And the API response should contain "[Blog]("
    And the API response should contain "## Footer"
    And the API response should contain "[Privacy]("

  Scenario: robots.txt points AI tools at /llms.txt
    When I send a GET request to "/robots.txt"
    Then the API response code should be 200
    And the API response should contain "/llms.txt"
    And the API response should contain "Sitemap: https://webship.co/sitemap.xml"

  Scenario: Only /llms.txt is served: other .txt addresses are still not found
    When I send a GET request to "/llms.txt"
    Then the API response code should be 200
    When I send a GET request to "/no-such-file.txt"
    Then the API response code should be 404
