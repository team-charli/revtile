# Google Play for RevTile

1. **Google Cloud project.** Any project you own. Enable the **Google Play Android Developer API** and the **Cloud Pub/Sub API**.
2. **Service account.** In that project create one (IAM → Service accounts) and a JSON key. Give it the roles **Pub/Sub Admin** on the project, and **Service Account User** on itself (a push subscription that signs with this account needs `iam.serviceAccounts.actAs`), or create the Pub/Sub resources yourself in the console.
3. **Play Console access.** Play Console → Users and permissions → Invite new users → the service account's email, with **View financial data** and **Manage orders and subscriptions** for your app.
4. **Pub/Sub.** `scripts/google-pubsub.ts` creates the topic `revtile-rtdn`, lets `google-play-developer-notifications@system.gserviceaccount.com` publish to it, and creates the push subscription `revtile-rtdn-push` to `<worker>/google/rtdn` with an OIDC token signed for the service account and audience `<worker>/google/rtdn`. The Worker checks that token on every push.
5. **Play Console.** Monetize with Play → Monetization setup → Real-time developer notifications: paste the full topic name (`projects/<id>/topics/revtile-rtdn`), choose to receive subscription notifications, save, and press **Send test notification**.
6. **Your user id:** set `obfuscatedAccountId` in `BillingFlowParams` to your user id. After a purchase, POST `{ purchaseToken, userId }` to `<worker>/google/verify`, which verifies and acknowledges it.
