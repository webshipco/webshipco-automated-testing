@ai-readable @api @access
Feature: AI tools read only what a visitor may read
  As the owner of the site
  I want /llms.txt and the Markdown pages to hold only published, public content
  So that a hidden page or the back end never reaches an AI tool

  The Services page was hidden on 2026-12-06: its HTML answers 403, and so
  must its Markdown. The Markdown route itself refuses it: the answer is
  the plain-text refusal of the Markdown route, which varies on Accept.

  Background:
    Given the API base URL is "/"

  Scenario: The Markdown of a hidden page is refused like its HTML
    When I send a GET request to "/services.md"
    Then the API response code should be 403
    And the API response should not contain "# Services"

  Scenario: Asking for the Markdown of a hidden page is refused too
    Given I set header "Accept" with value "text/markdown"
    When I send a GET request to "/services"
    Then the API response code should be 403
    And the response header "vary" should contain "Accept"
    And the response header "content-type" should contain "text/plain"
    And the API response should not contain "# Services"

  Scenario: /llms.txt lists no hidden page and no back-end address
    When I send a GET request to "/llms.txt"
    Then the API response code should be 200
    And the API response should not contain "/services"
    And the API response should not contain "/admin"
    And the API response should not contain "/user/"
    And the API response should not contain "/node/"
