# PerkPlay

A phone app for players and businesses, and a web portal for businesses and admins, for coupons at partner shops.

- `apps/mobile`: phone app with a player and a business layout (React Native, Expo)
- `apps/portal`: business and admin portal (Next.js)
- `packages/shared`: labels, error messages, money formatting and the business rules used by both
- `supabase/migrations`: database tables, access rules and functions

## Set up

1. Install Node 22 or newer and pnpm, then run `pnpm install`.
2. Create a [Supabase](https://supabase.com) project and apply the migrations: `npx supabase link`, then `npx supabase db push`.
3. Copy `.env.example` to `.env.local` in `apps/mobile` and `apps/portal`. Fill in the project URL and its publishable (anon) key.
4. Run `pnpm portal` for the portal, or `pnpm mobile` for the app.

To make someone an admin, run this in the Supabase SQL editor. Admins approve businesses at `/admin` in the portal.

```sql
insert into admins select id from auth.users where email = 'you@example.com';
```

## Email

People confirm their email and reset their password with a code. Supabase's built-in email only reaches your own team, and new free projects cannot edit its templates, so set up a provider before launch:

1. Verify your domain with an email provider, such as [Resend](https://resend.com/docs/knowledge-base/getting-started-with-resend-and-supabase), and connect it to the Supabase project.
2. In Supabase, open Authentication, then Emails. Paste `supabase/templates/confirmation.html` into "Confirm sign up" and `supabase/templates/recovery.html` into "Reset password". The subjects are in `supabase/config.toml`.
3. Raise the hourly email limit under Authentication, Rate Limits, if you need more than the default.

## Google and phone login

Players can also log in with Google or a Lebanese mobile number. The app shows each button only while that login is switched on in Supabase, under Authentication, Sign In / Providers. New players then enter their birth date once, because coupons need it.

**Google**

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create an OAuth client of type "Web application" with the redirect address `https://<project>.supabase.co/auth/v1/callback`. Publish the app under Audience, or only test users can log in.
2. In Supabase, turn on Google and paste the client id and secret.
3. Under Authentication, URL Configuration, add `offersapp://login` to the redirect URLs.

**Phone**

1. Create a [Twilio](https://www.twilio.com) account and a Verify service. Every code costs money, so allow only Lebanon in Twilio's geographic permissions and set up a spending alert.
2. In Supabase, turn on Phone, choose Twilio Verify, and paste the account SID, auth token and Verify service SID.
3. To send codes by WhatsApp instead of SMS, connect a WhatsApp Business sender in Twilio and build the app with `EXPO_PUBLIC_PHONE_CODES=whatsapp`.

## Points

Points from games and video ads share one balance, which players spend on offers.

A finished game round of at least 20 seconds gives 2 points, up to 10 rounds a day. The server times the round and never sees the score: Google Play does not allow loyalty points in games to depend on performance, and a phone could send a fake score. The numbers are in the `points_settings` table. In Tile Picnic and Color Jars a round is one board, so clearing it also finishes the round.

### Video ads

Players choose to watch a video ad and earn a fixed number of points. Google confirms each finished ad to the `ad-reward` function, which adds the points, so the phone never grants them itself. The rate and daily limit are in the `points_settings` table. Offers that cost points can give up to 25% off.

The Android app id and ad units are in `apps/mobile/app.config.ts` and `apps/mobile/lib/ads.native.ts`. Builds show Google's test ads, which earn no points, unless you build with `EXPO_PUBLIC_REAL_ADS=yes`. Set it for every Google Play build.

Banner ads give no points. They are at the end of the Games, Offers and Coupons lists, away from buttons and never in a game, as AdMob's [placement rules](https://support.google.com/admob/answer/6275345) ask.

These settings are in [AdMob](https://admob.google.com):

1. In the ad unit's advanced settings, turn on server-side verification with the URL `https://<project>.supabase.co/functions/v1/ad-reward`. After changing that function, run `npx supabase functions deploy ad-reward`.
2. Under Settings, Test devices, add your own phones before you open a build with real ads. Watching your own real ads can get the AdMob account closed.
3. Under Privacy & messaging, publish a European regulations message. Players it applies to then see "Ad privacy choices" under Account.
4. Once the app is on Google Play, link it to the store listing. The listing's developer website must be the portal's address, where AdMob checks `apps/portal/public/app-ads.txt`. New apps get few ads until AdMob has [checked this file](https://support.google.com/admob/answer/14538460).

For iOS, add the app and a rewarded ad unit in AdMob, put their ids in `apps/mobile/.env.local`, and set both ad unit numbers on the server: `npx supabase secrets set ADMOB_AD_UNITS=9387160454,<ios unit>`.

Ads need a development or release build of the app. They do not run in Expo Go or on the web.

## Offers and coupons

A business sets each offer's discount, last day and number of uses (the total across all players) on the Offers page, and can edit them at any time. Coupons that players already have keep their old discount and last day.

Admins can do the same for any business: open `/admin` and press "Offers" next to it. Offers added by an admin need no plan and do not count towards the plan's live offers.

## Player and business layouts

The phone app asks once whether to show the player or the business layout. People can switch at any time under Account, and one login works for both. The phone remembers the choice. It only changes what the app shows: the database still decides who can manage which business.

The business layout does what the portal does for a business: its details, offers, coupon redemption (with the camera or by typing the code), and sales reports. Admin work and buying plans stay in the portal.

The app does not sell plans, show their prices or say where to buy them, because [Google Play](https://support.google.com/googleplay/android-developer/answer/10281818) requires its own billing for such sales in an app.

## Google Play

The app's permanent id is `com.perkplay.app`. The portal serves the privacy policy at `/privacy` and the account deletion steps at `/delete-account`, both open to everyone. Their address and the contact email are `siteUrl` and `contactEmail` in `packages/shared/src/index.ts`. Update the policy whenever the apps start to collect something new.

To build the file for Play Console, raise `version` and `versionCode` in `apps/mobile/app.json`, then run this in `apps/mobile`. The upload key is not in this repository.

```bash
export EXPO_PUBLIC_REAL_ADS=yes # only for Google Play
npx expo prebuild --platform android --clean
cd android && ./gradlew bundleRelease \
  -PreactNativeArchitectures=armeabi-v7a,arm64-v8a \
  -Pandroid.injected.signing.store.file=/path/to/upload-key.p12 \
  -Pandroid.injected.signing.store.password=... \
  -Pandroid.injected.signing.key.alias=upload \
  -Pandroid.injected.signing.key.password=...
```

## Website hosting

The portal runs on [Netlify](https://www.netlify.com), because its free plan [allows commercial projects](https://www.netlify.com/blog/introducing-netlify-free-plan/) and Vercel's does not. The settings are in `netlify.toml`, so a new Netlify project only needs this repository connected, with every setting left as it is.

The free plan has no way to charge you, but it takes the website offline until the next month if you use up its 300 credits. Each deploy to the live site costs 15, so merge website changes together where you can. Changes outside the website are skipped, and previews of pull requests are free.

If the website's address changes, update `siteUrl` in `packages/shared/src/index.ts`, the Site URL in Supabase under Authentication, URL Configuration, and the Google Play listing.

## Business plans

A business needs a monthly plan to put offers live. It chooses one under Plans in the portal and pays you directly. An admin then presses "Confirm payment" at `/admin`, which starts one month. Plans do not renew by themselves.

| Plan | Price | Live offers | Reports |
| --- | --- | --- | --- |
| Starter | $7.99 | 2 | Totals |
| Growth | $13.99 | 10 | Adds weekly sales and best offers |
| Pro | $19.99 | Unlimited | Adds a spreadsheet download |

Prices and offer limits are in the `business_plans` table. Offers that are already live run to their last day, even if the plan ends first.

## Checks

- `pnpm typecheck`
- `pnpm test` runs the game, input, business rule and ad reward tests.
- `pnpm test:db` runs the database tests in a throwaway database on a local Postgres 16 or newer.
