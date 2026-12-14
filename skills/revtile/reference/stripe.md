# Stripe for RevTile

- **Key:** Dashboard → Developers → API keys → Secret key. A restricted key works if it can read and write webhook endpoints and read subscriptions, invoices, charges and checkout sessions.
- **Webhook:** `scripts/stripe-webhook.ts` creates one endpoint at `<worker>/stripe/webhook` for: `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`, `charge.refunded`, `checkout.session.completed`. It puts the signing secret on the Worker as `STRIPE_WEBHOOK_SECRET`. Stripe shows that secret only when the endpoint is created.
- **Your user id:** pass `client_reference_id` on the Checkout Session, or set `metadata.user_id` on the subscription (`subscription_data.metadata.user_id` in Checkout).
- **Test mode:** a `sk_test_` key and its own endpoint. Test-mode rows are stored as `sandbox` and never counted as paying.
- **Try it:** `stripe trigger customer.subscription.created` with the Stripe CLI, then `/revtile doctor`.
