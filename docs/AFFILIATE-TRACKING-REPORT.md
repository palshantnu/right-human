# Referral tracking: ChatGPT suggestion vs what is built

Date: 11 Dec 2026. Source: ChatGPT's "Anonymous Visitor Tracking + Deferred Deep Linking + Referral Attribution"
notes (pasted by the owner). The `AFFILIATE-NOTIFICATIONS-SPEC.md` file mentioned there is **not in the repo**.

## 1. The idea in short

A partner shares `righthuman.in/r/CODE`. The visitor can browse without giving a number. The browser or app quietly
remembers the partner, and so does the server. When the visitor buys days later (OTP at checkout), the account is
tied to that partner for good. The commission is earned on delivery.

## 2. Already built (live on staging)

| Item | Where |
| --- | --- |
| `/r/{code}` link, partner name shown, code kept **30 days** | web `RefLanding`, `lib/referral-client.ts`; app `screens/ref.tsx`, `auth-storage.ts` |
| Customer tied to the partner at the first OTP login (web and app; legacy `verifyotppost` takes an optional `ref_code`, same response) | `referral.service.js → attribute()` |
| Permanent link: one partner per customer, never changes (staff changes do not matter) | `referral_users.user_id` unique |
| Self-referral blocked; customers with old orders are not taken; partners cannot be referred | `attribute()` |
| Commission per order: pending → earned on delivery → paid by admin; cancelled when declined | `syncCommissions()`, admin Referral Program |
| Partner sees joined customers, purchases and commission (web + app) | Refer & Earn |
| Android: an installed app opens the link (App Links) | `AndroidManifest.xml` `/r/` |

## 3. Not built yet (gaps)

| # | Item | Notes |
| --- | --- | --- |
| G1 | **Anonymous Visitor ID** + server-side record of each visit (`referral_visits`) | Today the code lives only in the browser or phone. The server learns of it only at login |
| G2 | **Click counting** per partner (clicks, unique visitors) | Nothing is recorded before login |
| G3 | **Attribution window set by admin** (7 / 15 / 30 / 60 / custom) | Fixed at 30 days in code |
| G4 | **First-touch** before sign-up | Today a later link **overwrites** the saved code (works like last-touch). Needs a change so the first partner wins |
| G5 | **Last-touch record** for reports only | Not stored |
| G6 | **Android Play Install Referrer** (new installs keep the code) | The Play link already carries `referrer=ref_code=…`, but the app does not read it. Needs one native library and a new app build |
| G7 | iOS: Universal Links + "Partner code?" field at sign-up | There is no iOS build yet; an optional manual code field could go in for both apps |
| G8 | Fraud checks: same device/IP sign-ups in bulk, partner's own family numbers, quick cancel patterns | Only the basic rules exist |
| G9 | **Admin reports**: clicks, visitors, registered, pending (came but not registered), expired, conversion %, partner-wise orders and commission | The partner list has joined/sales/commission only |

## 4. Conflict: needs the owner's decision

**"Browse without a number, number only at checkout"** (ChatGPT) **vs** the earlier request **"login is required after
1 minute and cannot be closed"** (built and live on staging). Both cannot be true.

Options:

- **A.** Keep the 1-minute login for everyone (as now). Referral tracking still works: the visitor's partner is
  remembered and applied at that login.
- **B.** Visitors who came from a partner link get no forced login (they log in at checkout); everyone else gets the
  1-minute login.
- **C.** Remove the 1-minute login entirely; ask for the number only at checkout.

## 5. Known limit (cannot be solved)

The same person on another phone or browser, not logged in, cannot be linked to the first visit. This works only
on the same browser or phone, or after login. The Play Install Referrer (G6) covers the "opened the link, then
installed the app" case on Android.

## 6. Proposed work, in order

1. **Server tracking** (G1, G2, G4, G5): new tables `referral_visits` (visitor id, partner, first/last seen, source
   web/app, ip hash, user agent, user id once known) via migration `005`; `POST /api/web/referral/visit`
   records each link open. At login, the **earliest valid visit** in the window wins (first-touch).
2. **Admin settings** (G3): an attribution window option (default 30 days) in Referral Program.
3. **Reports** (G9): a "Reports" tab with clicks, visitors, registered, pending, expired and conversion, by partner and date range.
4. **Android Install Referrer** (G6) + an optional "Partner code" field at login (G7). Needs a new Play Store build.
5. **Fraud signals** (G8): flag partners with many sign-ups from one device or IP, or high cancel rates, in the admin panel.

Old app API stays unchanged throughout (new endpoints only; tables are additive).

## 7. Status (11 Dec 2026)

Owner's decisions: **keep the 1-minute login for everyone** (option A); build G1–G7 and G9. G8 (fraud signals) is not built yet.

| Item | Status |
| --- | --- |
| G1 Visitor ID + `referral_visits` | Done (web `rh_vid`, app install id; migration `005`) |
| G2 Click counting | Done (`hits`, unique visitors) |
| G3 Attribution window in admin | Done (Referral Program → Reports: 7/15/30/60/custom) |
| G4 First-touch | Done (server picks the earliest visit; browser and app no longer overwrite a valid code) |
| G5 Last-touch record | Done (`referral_users.last_partner_id`, shown as "went to first partner") |
| G6 Android Play Install Referrer | Done (`react-native-device-info`, read once on first launch). **Needs a new Play Store build** |
| G7 Partner code at login | Done (web + app, optional "Have a partner code?") |
| G9 Admin reports | Done (Reports tab + CSV) |
| G8 Fraud signals | Not built |
