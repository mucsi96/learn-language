## MODIFIED Requirements

### Requirement: Home page welcome

The home page (`/`) SHALL show a heading "Welcome to Learn Language" followed by the text
"Select a source to start learning:". While the home page's study overview is loading, only its
loading indicator is shown and the welcome appears once loading ends.

#### Scenario: displays welcome message
- **WHEN** the user opens `/`
- **THEN** a heading with the exact name "Welcome to Learn Language" is visible

#### Scenario: Welcome after loading
- **WHEN** the user opens `/` and the study overview is still loading
- **THEN** no heading "Welcome to Learn Language" is visible
- **AND WHEN** loading ends
- **THEN** the heading "Welcome to Learn Language" and the text "Select a source to start
  learning:" are visible
