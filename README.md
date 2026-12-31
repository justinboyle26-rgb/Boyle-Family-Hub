# Boyle Family Hub

Family to-dos, calendar, meals, and groceries. Live at [justinboyle26-rgb.github.io/Boyle-Family-Hub](https://justinboyle26-rgb.github.io/Boyle-Family-Hub/).

The page does not read or write the family database until someone signs in with the **family email and password**.

## Remodel

`remodel/index.html` is the multi-year plan for 25 Basildon Dr. It uses the same family email as the hub and stores the plan at `remodel` in the same Realtime Database. The existing rules already allow a signed-in family account to read and write that path.

Open it from **Remodel** in the hub menu, or at [justinboyle26-rgb.github.io/Boyle-Family-Hub/remodel/](https://justinboyle26-rgb.github.io/Boyle-Family-Hub/remodel/). The first sign-in creates a starter house from the public listing: 4,300 sq ft, 3 bedrooms, 5 baths, built in 1991. Room sizes are a starter, not a measured plan. The kitchen and the 1991 systems already have allowance lines. Other rooms get a scope when you choose **Add typical scope**. Ideas holds Pinterest pins, Plan holds the phases and dated steps, and Calendar shows them by month.

## One-time Firebase console steps

Do these in [Firebase console](https://console.firebase.google.com/) → project **boyle-family-hub-2533b**. The app cannot finish this for you.

1. **Authentication** → **Sign-in method** → enable **Email/Password**.
2. **Authentication** → **Settings** → **Authorized domains** — add:
   - `justinboyle26-rgb.github.io`
   - `localhost` (for local testing)
3. **Realtime Database** → **Rules** — paste the contents of `database.rules.json` and **Publish**:

```
{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null"
  }
}
```

Until those rules are published, anyone who knows the database URL can still read and write family data even if the login screen is showing.

4. Create the family user **once**. Either add it under **Authentication → Users → Add user**, or open the hub with `?create=1` (example: `https://justinboyle26-rgb.github.io/Boyle-Family-Hub/?create=1`) and tap **Create family account**. The create button is hidden on the normal URL so strangers cannot mint an account.
5. On every tablet and phone, open the hub **without** `?create=1` and **Sign in** with that same email. The device stays signed in until you sign out in Settings.

Optional tighter lock: after you know the family email, change rules to that address only:

```
{
  "rules": {
    ".read": "auth != null && auth.token.email == 'YOUR_FAMILY_EMAIL'",
    ".write": "auth != null && auth.token.email == 'YOUR_FAMILY_EMAIL'"
  }
}
```

## Deploy rules from a computer (optional)

If the Firebase CLI is installed and you are logged into this project:

```
firebase deploy --only database
```

## File map

The hub has no build step. `index.html` holds only the page markup and loads everything else in order as plain scripts, so globals are shared across files.

- `index.html`: head, page markup, and the inline `HUB_BUILD` line. Screens reload when `HUB_BUILD` changes, and every CSS and JS tag carries `?v=<HUB_BUILD>` so the new files load fresh. To bump, replace the old build string everywhere in `index.html` (for example `sed -i "s/OLD-BUILD/NEW-BUILD/g" index.html`).
- `css/hub.css`: all hub styles.
- `js/core.js`: Firebase, setup, state, theme and utils, sidebar, app start, Google Calendar fetch.
- `js/tasks.js`: tasks view, list page (kanban), list view, task CRUD, celebration, list CRUD, member edit.
- `js/calendar.js`: overview and calendar.
- `js/daily-office.js`: Daily Office (2019 BCP).
- `js/settings.js`: import, settings, Firebase sync, mass update, render view, quick links.
- `js/workouts.js`: Street Parking workouts.
- `js/input.js`: on-screen keyboard, icon rail, natural-language quick add, chore rotation.
- `js/glance.js`: Glance idle screen (events, weather, saint of the day), meal plan to groceries, auto-update, saint of the day.
- `js/groceries-meals.js`: groceries, meal plan and freezer meals.
- `js/smart.js`: smart hub (brief, auto-roll, kid mode, rotation, dinner ideas, learned groceries, before-you-leave).
- `js/ask.js`: Ask the hub. Answers questions and turns requests into cards (events, to-dos, groceries, dinners, workouts) that save only when tapped. Built-in rules by default; Gemini when `ask/ai` is on in Firebase and a key is set. Events reach Google Calendar through the normal sync. Guests go through a pre-filled Google Calendar event, because the sync account cannot send invites.
- `js/push.js`: phone reminders opt-in (Settings → Phone reminders); `.github/push-reminders.mjs` sends them every 10 minutes from the Google Calendar workflow.
- `js/boot.js`: boot and service worker registration.
- `sw.js`: offline service worker. If you add a JS or CSS file, add it to `PRECACHE` there and add its tag to `index.html`.

Syntax check: `for f in js/*.js sw.js; do node --check "$f"; done`
