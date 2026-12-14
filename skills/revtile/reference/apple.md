# App Store for RevTile

1. **A key for the App Store Server API** (the Worker's daily reconcile and the test notification use it): an In-App Purchase key (App Store Connect → Users and Access → Integrations → In-App Purchase → Generate), Apple documents In-App Purchase keys for this API; in RevTile's own proof run (December 2026) Apple also accepted a Team App Store Connect API key, but don't rely on that. Download the `.p8` (once only), note the **key id** and the **issuer id**.
2. **Notification URL:** App Store Connect → your app → App Information → App Store Server Notifications. Production Server URL and Sandbox Server URL both `<worker>/apple/notifications`, Version 2 notifications.
3. **Your user id:** pass `appAccountToken` (a UUID you map to your user) to `Product.purchase(options:)`. After a purchase, POST `{ signedTransaction: transaction.jwsRepresentation, userId }` to `<worker>/apple/verify`.
4. **Sales reports for "reached the bank"** are a different key: an App Store Connect **API** key of the **Team** type with the **Admin** role (Users and Access → Integrations → App Store Connect API), plus your **vendor number** (Payments and Financial Reports). PostHog's App Store Connect source uses those (`reference/posthog.md`).
5. **Check:** `scripts/apple-test-notification.ts --sandbox` asks Apple for a test notification and reports whether it was delivered.
