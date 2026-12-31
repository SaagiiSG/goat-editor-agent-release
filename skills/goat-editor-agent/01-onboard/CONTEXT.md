# Stage 01: onboard

Learn the business and write it down once, so later stages never ask again.

## Inputs

- The buyer's answers.
- `_shared/talk.md`
- `01-onboard/business-template.md`
- Not the library (only the niche list in `library/tags.json`, once, to pick the niche id). Not the editing rules.

## Process

1. Create `goat-editor/` in the working directory if it is missing.
2. Ask the fields of `01-onboard/business-template.md` in order, one question per message. Skip any field an
   earlier answer already gave, including the reel language if stage 00 already asked it. Accept "skip" and write "not given".
3. For the business type, offer the six choices in the template and let the buyer pick one.
4. Pick the niche id from `library/tags.json` yourself, then ask the buyer to confirm it in plain words.
5. Write the filled card to `goat-editor/business.md`.
6. Read the card back in the buyer's language and ask whether it is right. Fix what they correct.

## Outputs

- `goat-editor/business.md`, the one file every later stage reads.

## Check

- Every field is filled or says "not given".
- The business type is one of the six and the niche id exists in `library/tags.json`.
- The buyer said yes to the read-back.
