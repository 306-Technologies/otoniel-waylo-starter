---
"@waylo-commerce/waylo-pay": minor
"@waylo-commerce/preset": minor
---

Add card and ACH payments through Authorize.net: `pp_card_waylo-pay` and `pp_ach_waylo-pay`, registered by the preset when `AUTHORIZE_NET_API_LOGIN_ID` is set. Card authorizes at checkout and captures once (partial captures allowed); ACH debits at checkout unless `AUTHORIZE_NET_ACH_CAPTURE=deferred`. Refunds void unsettled transactions refunded in full. Webhooks at `/hooks/payment/card_waylo-pay` are signature-checked, deduped on `notificationId` in the new `waylo_pay_webhook_event` table, and mapped from the transaction's current state. Run `pnpm db:migrate` after upgrading.
