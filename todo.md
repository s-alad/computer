# To do

Leftovers from finished work. Work in progress stays in its thread.

## Logging
- Turn on masking (`redact` in `packages/log/src/settings.ts`)
- Upgrade to evlog 3 once it is out (due 18 January 2027)

## Finance
- Upgrade Plaid to Pay as you go (salad)
- After the upgrade, ask Plaid support to remove the two lost logins (salad)
- Remove `PLAID_SECRET_SANDBOX` if sandbox testing is no longer needed
- Build the remaining mockup screens: looking back, bank needs a new sign-in, switching apps
- Make the phone's back button leave "One kind of money" (needs the router we held off on)

## Future
- Move scheduled jobs to one small scheduler service using `croner`, once a second app such as notes needs one. It calls each app at the set time, and the app does the work.
