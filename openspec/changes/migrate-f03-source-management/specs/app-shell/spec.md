## MODIFIED Requirements

### Requirement: Profile menu shows the user's name

Activating the "Profile menu" button SHALL open a menu that shows the user's display name as plain
text (not a menu item), followed by a menu item "Sources" that is a link to `/sources`. Following it
SHALL open the Sources page. Links to other feature pages SHALL appear in this menu only once their
pages exist.

#### Scenario: shows user name in popup
- **WHEN** the user "Test User" opens `/` and clicks the button "Profile menu"
- **THEN** the text "Test User" is visible

#### Scenario: navigates to sources from popup
- **WHEN** the user opens `/` and clicks the button "Profile menu"
- **THEN** the menu item "Sources" has the attribute `href` equal to `/sources`
- **AND WHEN** the user clicks the menu item "Sources"
- **THEN** a heading of level 1 named "Sources" is visible
