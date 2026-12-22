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

## Checks

- `pnpm typecheck`
- `pnpm --filter mobile test` runs the game tests.
- `pnpm test:db` runs the database tests in a throwaway database on a local Postgres 16 or newer.
