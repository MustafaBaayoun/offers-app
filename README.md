# Offers

A player app and a business portal for coupons at partner shops.

- `apps/mobile`: player app (React Native, Expo)
- `apps/portal`: business and admin portal (Next.js)
- `packages/shared`: labels, error messages and money formatting used by both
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

## Points

Points from games and video ads share one balance, which players spend on offers.

A finished game round of at least 20 seconds gives 2 points, up to 10 rounds a day. The server times the round and never sees the score: Google Play does not allow loyalty points in games to depend on performance, and a phone could send a fake score. The numbers are in the `points_settings` table.

### Video ads

Players choose to watch a video ad and earn a fixed number of points. Google confirms each finished ad to the `ad-reward` function, which adds the points, so the phone never grants them itself. The rate and daily limit are in the `points_settings` table. Offers that cost points can give up to 25% off.

Without the values below, the app shows Google's test ads, which earn no points.

1. In [AdMob](https://admob.google.com), add the Android and iOS apps and create a rewarded ad unit for each.
2. Put the app ids and ad unit ids in `apps/mobile/.env.local`, as shown in `.env.example`.
3. Set the accepted ad units, using only the number after the `/` in each id: `npx supabase secrets set ADMOB_AD_UNITS=1234567890,0987654321`.
4. Run `npx supabase functions deploy ad-reward`.
5. In each ad unit's settings, turn on server-side verification with the URL `https://<project>.supabase.co/functions/v1/ad-reward`.

Ads need a development or release build of the app. They do not run in Expo Go or on the web.

## Checks

- `pnpm typecheck`
- `pnpm test` runs the game and ad reward tests.
- `pnpm test:db` runs the database tests in a throwaway database on a local Postgres 16 or newer.
