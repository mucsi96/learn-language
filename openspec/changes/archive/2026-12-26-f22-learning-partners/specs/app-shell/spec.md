## ADDED Requirements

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
- **AND** the first page of the navigation is shown (with this item alone, the heading "Learning Partners")

### Requirement: Settings navigation

The Settings area SHALL show a side navigation named "Settings navigation" next to the chosen
settings page. It SHALL hold one link per settings page, each opening its page, with the link of
the page shown marked as the current one. Pages SHALL appear in this order as the items that bring
them are delivered: "Voices", "Data Models", "Image Models", "Known Words", "Learning Partners",
"Source Groups", "Grammar Topics", "API Tokens", "Daily Sessions".

#### Scenario: The settings navigation links to Learning Partners

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" is shown
- **AND** it holds a link "Learning Partners"
- **AND** the "Learning Partners" link is marked as the current page
- **WHEN** the learner reloads the page
- **THEN** the navigation "Settings navigation" and the heading "Learning Partners" are shown again

### Requirement: Settings addresses and small screens

Opening the Settings area's own address SHALL show the first page of the navigation. Every settings
page's address SHALL be reachable directly and SHALL survive a reload. On a phone-sized screen the
navigation and the page SHALL fit the screen width without scrolling sideways.

#### Scenario: Settings fit a phone screen

- **GIVEN** a signed-in learner on a phone-sized screen (390 by 844)
- **WHEN** the learner opens the Learning Partners page
- **THEN** the navigation "Settings navigation", the heading "Learning Partners", "Partner name" and "Add" are all within the screen width
- **AND** the page does not scroll sideways
