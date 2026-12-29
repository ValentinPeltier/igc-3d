# Ideas

Requests of the owner that are not in the plan and not implemented yet, in this order. All date from
2026-12-29.

## Clouds and sun of the day of the flight

- Clouds that roughly match the weather and the cloud base of the place, day and hour. The owner accepts the
  daily limit of Open-Meteo (10,000 calls). A cloud never comes between the camera and the ground: clouds
  only show when looking up or to the horizon.
- Sun and light of the date and hour: night for a flight in December at 20:00, low rising sun for a flight in
  August at 7:00, local time.

When it is done, set `SHOWS_WEATHER` to true in `src/config.ts`: the about page then shows the credit of
Open-Meteo, which its licence requires, and the limits of the clouds. Check these texts against the result.

## Deployment

Milestone 10 of the plan, on Cloudflare Pages.
