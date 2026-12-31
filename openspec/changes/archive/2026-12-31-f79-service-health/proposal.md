# Proposal

## Why

Backlog item **F79 `service-health` (new)** - Readiness reflects the voice provider. Adding voices and making audio
for cards need the list of voices from ElevenLabs. When that list cannot be loaded, the service looks healthy from
the outside while learners meet errors. Whoever runs the product needs the service itself to say that it is not
ready, and why, and to be ready again without anyone stepping in once ElevenLabs answers.

## What Changes

- The service answers two separate questions of the platform that runs it: whether it is alive and whether it is
  ready.
- It checks by itself, about every 15 seconds, that the voices of the ElevenLabs account can be loaded. It is not
  ready before the first successful check, when the latest check failed or took longer than 3 seconds, or when the
  latest result is older than 45 seconds.
- It is ready again as soon as a check succeeds.
- Being ready also needs the product's remembered data to be reachable, and the answer tells the two causes apart.
- Trouble at ElevenLabs or with the data never makes the service count as not alive, so it is not restarted for it.
- Billing trouble that a check meets raises the ElevenLabs billing alert, as any other refused list of voices does.

## Capabilities

### New Capabilities

- `service-health`: what the service tells the platform about being alive and being ready, and the regular check
  of the voice provider behind it.

### Modified Capabilities

None.

## Impact

- Trouble with the voice provider is noticed within seconds, also when no learner is using the app.
- A platform that sends learners only to a service that is ready sends them nowhere while ElevenLabs is down, also
  for work that needs no voices. This is the intended meaning of "ready". The service itself keeps answering every
  request that still reaches it.
- The platform has to ask the two questions separately. Using the answer about being ready to decide on a restart
  would restart the service for trouble that a restart cannot end.
- ElevenLabs is asked for the list of voices about four times a minute. This makes no audio and costs no credits.
- While billing trouble at ElevenLabs lasts, its alert comes back shortly after a learner marks it as resolved.
- No screen changes.
