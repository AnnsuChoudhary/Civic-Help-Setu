## Visibility examples

| Path | Scroll position | Control |
| --- | ---: | --- |
| `/services/pan-card` | 301px | Visible |
| `/services/birth-certificate-2026` | 450px | Visible |
| `/services` | 900px | Hidden |
| `/eligibility` | 900px | Hidden |
| `/services/pan-card/feedback` | 900px | Hidden |

The helper requires a single service identifier segment and a scroll position strictly greater than 300px. This avoids showing the floating control on short directory pages or unrelated workflows.
