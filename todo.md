# To do

Leftovers from finished work. Work in progress stays in its thread.

## Logging
- Turn on masking (`redact` in `packages/log/src/settings.ts`)
- Upgrade to evlog 3 once it is out (due 18 January 2027)

## Finance
- Upgrade Plaid to Pay as you go (salad)
- After the upgrade, ask Plaid support to remove the two lost logins (salad)

## Next
- Finance: switching apps
- Finance: handle accounts that aren't in US dollars (today they are added as if they were)
- Finance: save the logo images ourselves with Logo.dev's download API, so its free limits (100 images a minute, 500 credits a month) stop mattering

## Future
- Move scheduled jobs to one small scheduler service using `croner`, once a second app such as notes needs one. It calls each app at the set time, and the app does the work.
- Finance: explore 2 years of bank history instead of 90 days. Plaid fixes the depth when a bank is connected, so it means asking for 730 days and reconnecting each bank, and Capital One stays at 90 days.
- Finance: show who a transfer went to. Amex Rewards Checking sends every one as "Online Transfer / Payment", so it means asking Plaid support to fix it (salad). Until then a transfer can be named by hand.

## Etc
- Remove `PLAID_SECRET_SANDBOX` if sandbox testing is no longer needed
