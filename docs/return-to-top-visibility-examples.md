## Visibility examples

| Path | Scroll position | Control |
| --- | ---: | --- |
| `/services/pan-card` | 301px | Visible |
| `/services` | 900px | Visible |
| `/eligibility` | 900px | Visible |
| `/privacy/data-controls` | 900px | Visible |
| `/login` | 900px | Hidden |
| `/signup` | 900px | Hidden |

The helper requires a finite scroll position strictly greater than 300px. It is available on content pages regardless of route depth and is suppressed on short account flows such as login, signup, and email verification. The component still respects the user's reduced-motion preference when scrolling to the top.
