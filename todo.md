# To do

Leftovers from finished work. Work in progress stays in its thread.

## Logging
- Turn on masking (`redact` in `packages/log/src/settings.ts`)
- Upgrade to evlog 3 once it is out (due 18 January 2027)

## Finance
- Upgrade Plaid to Pay as you go (salad)
- After the upgrade, ask Plaid support to remove the two lost logins (salad)

## Next
- Finance: look back at a past day on the chart
- Finance: show when a bank needs a new sign-in (today it just stops updating, with only a log line)
- Finance: switching apps
- Finance: make the phone's back button leave "One kind of money" (needs the router we held off on)
- Finance: date readings in local time (they are dated in UTC, so one taken after 7 PM Eastern counts as the next day)
- Finance: handle accounts that aren't in US dollars (today they are added as if they were)

## Future
- Move scheduled jobs to one small scheduler service using `croner`, once a second app such as notes needs one. It calls each app at the set time, and the app does the work.

## Etc
- Remove `PLAID_SECRET_SANDBOX` if sandbox testing is no longer needed
