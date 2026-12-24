# Hanukkah 5787 clock verification

Checked on 2026-12-03. This is the digital greeting's event schedule, not a ritual-lighting guide. The 60-minute interactive window is a product choice.

## Direct primary-source response

The following Hebcal JSON endpoint was fetched successfully with Python `urllib.request`. This was a live JSON response, not a search snippet:

https://www.hebcal.com/hebcal?v=1&cfg=json&start=2026-12-04&end=2026-12-12&maj=on&min=on&c=on&geo=geoname&geonameid=293397&M=on&b=18&i=on

Response location: `Tel Aviv, Israel`; `tzid: Asia/Jerusalem`; `geonameid: 293397`; latitude `32.08088`, longitude `34.78057`, elevation `15`.

| Exact response title | Exact response date |
| --- | --- |
| Chanukah: 1 Candle | `2026-12-04T16:15:00+02:00` |
| Chanukah: 2 Candles | `2026-12-05T17:16:00+02:00` |
| Chanukah: 3 Candles | `2026-12-06T16:55:00+02:00` |
| Chanukah: 4 Candles | `2026-12-07T16:55:00+02:00` |
| Chanukah: 5 Candles | `2026-12-08T16:55:00+02:00` |
| Chanukah: 6 Candles | `2026-12-09T16:55:00+02:00` |
| Chanukah: 7 Candles | `2026-12-10T16:56:00+02:00` |
| Chanukah: 8 Candles | `2026-12-11T16:16:00+02:00` |
| Chanukah: 8th Day | `2026-12-12` |
| Havdalah: 17:17 | `2026-12-12T17:17:00+02:00` |

The same response also returns Friday `Candle lighting: 16:15` and `Candle lighting: 16:16`, and Saturday December 5 `Havdalah: 17:16`.

## Settings and corroboration

The successful request explicitly includes `b=18`, `M=on`, and `i=on`. Hebcal's API documentation defines `M=on` as Havdalah at 8.5 degrees below the horizon. It also documents an Israel candle-lighting default of 20 minutes before sunset. The retrieved Tel Aviv PDF below explicitly labels its output as 20 minutes before sunset. Therefore the timestamps above are verified returned output; do not describe them as proof that the Friday calculation used an 18-minute offset merely because `b=18` appears in the request.

API parameter documentation:
https://www.hebcal.com/home/195/jewish-calendar-rest-api

The static December page (page 12) independently shows all eight same times, Thursday December 10 at **16:56**, Saturday December 12 Havdalah at **17:17**, and the footer `Candle-lighting times 20 min before sunset`:

https://download.hebcal.com/v4/CAEQARgBIAEoATABOAFAAVABWJX0EWDqD2oCYWh4EogBAQ/hebcal_2026_tel_aviv.pdf

Hebcal's holiday page confirms the holiday begins Friday December 4 and ends Saturday December 12 at nightfall:

https://www.hebcal.com/holidays/chanukah-2026

## Implementation consequence

The original plan's night 7 at 16:55 was one minute early relative to the directly retrieved Hebcal event. `_source/clock.js` correctly uses **16:56**. No further schedule correction is needed.

The archive transition at `2026-12-12T17:17:00+02:00` is a product decision tied to the returned final Havdalah boundary. The last melting interval is finite: Friday 16:16 to Saturday 17:17, 25 hours and 1 minute. At that point the greeting restores eight full lit candles for its archive state.
