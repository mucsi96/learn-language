# Proposal

## Why

Backlog item **F78 `provider-billing-alerts` (extend)** - Billing alerts for every provider. Learners can let
models of xAI and Google Gemini translate, classify and explain, and let Gemini voices read their cards. When the
credits there run out or billing is switched off, the learner only reads that the work failed, while the same
trouble at OpenAI, Anthropic or ElevenLabs is named and linked to the page that ends it. Whoever relies on xAI or
Gemini needs the same help.

## What Changes

- Refusals by xAI and Google Gemini because of credits, payment, a spending limit or billing that is not active
  raise the billing alert, with a link to that provider's billing page.
- They are also given as the reason wherever the app explains failed AI work.
- The alert always names the provider that refused, whichever kind of work it was asked for and whichever other
  providers failed at the same time.
- Google Gemini reports temporary limits as a used-up quota and points to "plan and billing details". Such a
  refusal alone is no billing trouble and raises no alert.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `provider-billing-alerts`: billing trouble at xAI and Google Gemini counts, has its own alert and link, and is
  told apart from Gemini's temporary limits.

## Impact

- With every provider the product uses, the learner learns when billing is the reason and where to fix it.
- Refusals by xAI and Google Gemini for other reasons stay the ordinary failures they are.
- A Gemini quota that is really used up for good looks like a temporary limit and raises no alert, unless Google
  names credits, payment, a spending limit or billing as the reason. The learner is spared false alarms instead.
- The texts of the alert, how it is resolved, who may see it and the alerts of the other providers do not change.
- Pictures are drawn by OpenAI only, so xAI and Google Gemini can be refused for a picture only while its scene is
  described.
