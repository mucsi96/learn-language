# Proposal

## Why

Backlog item **F62 `provider-billing-alerts` (new)** - Billing alerts. When the credits at an AI provider run
out, cards can no longer be completed, illustrated or voiced, and all the learner reads is that something
failed. Trying again does not help, and nothing says that the way out is the provider's billing page. A
persistent alert now names the provider, explains what to do and links there.

## What Changes

- When OpenAI, Anthropic or ElevenLabs refuses work because of credits, payment or a spending limit, the
  product remembers it and shows an alert on every page, one per provider.
- The alert gives an explanation and the time of the last refusal, opens the provider's billing page, and
  stays until the learner says that billing is resolved, also after work succeeds again.
- Being asked to slow down, a wrong key and other failures raise no alert.
- Where the app gives a reason for failed AI work (completing drafts, making pictures, making and previewing
  audio), a billing refusal is named as such.
- When the billing status itself cannot be checked, a quiet line on the page says so and offers a retry.

## Capabilities

### New Capabilities

- `provider-billing-alerts`: which refusals are billing trouble, the alert and its texts, when it appears and
  how it is resolved, the reason given for failed work, and who may see and resolve alerts.

### Modified Capabilities

- `draft-completion`: the reason for a card that no model could complete when billing was involved.
- `card-images`: the reason for pictures that an image model refused for billing reasons.
- `card-audio`: the reason for previews and cards whose audio was refused for billing reasons.
- `app-shell`: checks for billing alerts report their failure on the page instead of in a notification.

## Impact

- The learner learns why AI work fails and can fix it in two clicks, instead of trying again and again.
- The product cannot see a provider's balance. Only the learner ends an alert, and a wrongly ended one comes
  back with the next refusal.
- Not part of this change: billing refusals of xAI and Google Gemini, which stay ordinary failures until
  billing alerts cover every provider (F78), and those of voice questions (F67).
