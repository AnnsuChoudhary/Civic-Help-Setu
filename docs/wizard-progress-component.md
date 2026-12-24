# Wizard progress component contract

The eligibility wizard has three current stages, but the progress indicator accepts a dynamic total so it can be reused if the workflow grows.

## Inputs

- `currentStep`: one-based current stage.
- `totalSteps`: number of stages to represent.
- `labels`: optional display names for stages.

Invalid numbers are normalized to a safe one-step workflow. Current position is clamped between the first and final stage.

## State presentation

Each step is exposed as a list item with a readable status. Only the current item receives `aria-current="step"`. Completed and upcoming labels remain visible in text, while the progress strip supplies a secondary visual cue.

The percentage is a stage-position summary. It is not a completion percentage for individual form fields and must not be used as a validation result.

## Integration boundary

The parent wizard owns validation, persistence, and navigation. The progress component is presentational and must not advance steps or change applicant answers.
