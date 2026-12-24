# Multi-step form progress

The eligibility workflow uses three stages: profile, additional details, and results. The progress component communicates each stage with more than colour alone.

## Status model

- **Completed**: a stage before the active stage.
- **Current**: the stage currently being edited or viewed. It receives `aria-current="step"`.
- **Upcoming**: a stage that has not yet been reached.

The component also provides a numeric position and percentage summary. The percentage is based on the current stage, not on the number of fields filled in; it must not be interpreted as a validation or completion score.

## Behaviour

The component is presentational. It does not change wizard state, validation, saved answers, or navigation. The parent remains responsible for deciding when the current step advances. Labels can be supplied by other workflows, while missing labels fall back to a neutral step number.

## Accessibility

Each list item includes its step label and status in its accessible name. The active item exposes `aria-current="step"`. A text status is retained alongside the visual progress strip so that completed/current/upcoming states are not conveyed by colour alone.
