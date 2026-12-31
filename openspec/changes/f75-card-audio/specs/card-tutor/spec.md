# Spec Delta

## MODIFIED Requirements

### Requirement: Ask AI in the card's menu

The "Card actions" menu of a revealed card on the study page SHALL offer "Ask AI", directly before "Edit Card",
for every kind of card. Choosing it SHALL open a chat about that card in a dialog over the study page. The chat
SHALL start with an empty conversation, and no model is asked until the learner sends a question.

#### Scenario: Ask AI is offered for a revealed card

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the vocabulary card abfahren-elindulni for the verb "abfahren", translated as "elindulni", not flagged, shown and its answer revealed
- **WHEN** the learner opens "Card actions"
- **THEN** the menu offers, in this order, "Skip Card", "Voice Selection", "Flag Card", "Ask AI" and "Edit Card"

#### Scenario: The chat starts empty

- **GIVEN** a signed-in learner without remembered AI calls, studying goethe-a1 with abfahren-elindulni revealed
- **WHEN** the learner opens "Card actions" and chooses "Ask AI"
- **THEN** a dialog is shown with an empty conversation, named "Conversation" for assistive technology, an empty field "Ask a question" and a button "Send"
- **AND** the product remembers no AI call
