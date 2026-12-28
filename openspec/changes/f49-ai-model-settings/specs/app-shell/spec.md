# app-shell Specification Delta

## MODIFIED Requirements

### Requirement: Settings entry in the profile menu

The profile menu SHALL offer a "Settings" entry after "Sources" (later items may add entries
between them and after "Settings"). It SHALL be a link, so it can also be opened in a new tab, and
choosing it SHALL open the Settings area on the first page of its navigation.

#### Scenario: Navigating to the settings from the profile menu

- **GIVEN** a signed-in learner on the home page
- **WHEN** the learner opens the profile menu
- **THEN** the menu offers a "Settings" entry, below "Sources", that is a link
- **WHEN** the learner chooses "Settings"
- **THEN** the Settings area is shown with the navigation "Settings navigation"
- **AND** the first page of the navigation is shown (with the pages delivered so far, "Data Models" with the heading "Data Models")
