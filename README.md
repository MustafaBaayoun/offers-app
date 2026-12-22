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

## Checks

- `pnpm typecheck`
- `pnpm --filter mobile test` runs the game tests.
- `pnpm test:db` runs the database tests in a throwaway database on a local Postgres 16 or newer.
