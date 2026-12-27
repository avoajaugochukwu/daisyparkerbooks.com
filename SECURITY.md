# Security notes

Sensitive paths: `app/components/Newsletter.tsx` `lib/newsletter.ts` `next.config.ts` `worker.js`

## What we protect

- Newsletter signups: one email address each. No accounts, payments, uploads or database.

## Rules that must hold

- The form posts to `/api/contact`. That route is the factory form relay (`shared/tools/infra/form-relay.mjs`), not code in this repo.
- The relay checks Turnstile and the hidden trap field (it accepts only an empty value or the prefilled `keep`), limits requests per network and for the whole site, then emails the signup to the inbox behind hello@.
- Nothing is stored on the site. The success line shows only after the relay answers `ok: true`.
- The Turnstile secret lives on the relay Worker and in the gitignored `.env`. The sitekey in `lib/site.ts` is public.
- No email is ever sent to the address a visitor types.
- An address is kept until its owner comes off the list. They write to hello@ and the signup email is deleted by hand.
