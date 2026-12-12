# Kids' tests

A small mobile-first web app (React + Vite, installable as a PWA) where the family notes
Ishaan's and Kanika's upcoming school tests. No notifications.

- Home screen: **Tomorrow** (highlighted) and **Day after** at the top,
  then **Coming up** grouped by date. Today's tests show above when there are any.
  Past tests are folded under "Show past tests".
- **+ Add test**: pick child, subject (quick chips or type), date (Tomorrow / Day after or a date), optional note.
  "Save and add another" keeps the form open for the next test. Tap a test to edit or delete it.
- Reloads the list whenever the app comes back to the front, so a test added on the other phone shows up.

## How sharing works (and why it's safe enough for a family)

- Data lives in a free Supabase Postgres database, so both phones read and write the same list.
- There are no logins. One **family code** (24 random hex characters, 96 bits) is created by
  `supabase/schema.sql`. Opening `https://<your-app>/?f=<code>` once saves the code on that phone.
- The tables have Row Level Security on and no policies, so the public anon key cannot read or write
  them directly. The browser can only call four functions (`list_tests`, `add_test`, `update_test`,
  `delete_test`), and each refuses a wrong code. Without the code, nobody can see your tests.
- Without Supabase settings the app still runs, saving only on that phone (handy for trying it).

## Setup (about 10 minutes)

1. **Supabase**: create a free project. Open SQL Editor → New query, paste `supabase/schema.sql`, Run.
   Copy the `your_family_code` value it shows. Then Project Settings → API: copy the Project URL and the `anon` public key.
2. **Vercel**: Add New → Project → import this repository (Vite is detected). Under Environment Variables add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then Deploy.
3. **Phones**: open `https://<your-app>.vercel.app/?f=<family code>`, then Share → Add to Home Screen
   (iPhone Safari) or ⋮ → Install app / Add to Home screen (Android Chrome). Send the same link to the other phone.

## Local development

```bash
npm install
cp .env.example .env   # fill in, or leave empty for this-phone-only mode
npm run dev
```
