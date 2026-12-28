# sam's goal tracker

A private goal journal: the first pull-up, the 80/20 lifestyle, $22,666 saved, a daily check-in and midnight thoughts. Next.js (App Router), TypeScript, Tailwind CSS. It has no server and no accounts. Every entry stays on the device it was written on.

## Run it

```sh
npm install
npm run dev        # http://localhost:3000
npm test           # calculations
npm run build && npm run test:e2e   # every flow, at phone, tablet and desktop sizes
```

The browser tests need Chromium: `npx playwright install chromium`, or set `CHROME_PATH`.

## Deploy

Import the repository at [vercel.com/new](https://vercel.com/new) and press Deploy. There is nothing to configure.

## On an iPhone

Open the link in Safari, tap Share, then Add to Home Screen, and use it from there. The home screen app and the Safari tab keep separate data, so add it before logging anything. To move entries between them, or to a new phone, use Settings, Backup.

## How it's put together

- `src/lib` has the calculations, with no React in them. Progress and achievements are always worked out from the logged entries, never stored.
- `src/lib/storage` is where data is kept. `repository.ts` is the interface, `local.ts` is local storage.
- `src/components/forms` has the sheets for logging and editing.
- `src/app` has the pages. Colours and type are in `globals.css`.
- `scripts/make-icons.mjs` redraws the app icon and launch screens.

### How progress is measured

- **Workouts:** any exercise can be logged by name, with whatever weight, reps, sets or time applies. Those get their own records and chart, and never move the pull-up goal.
- **Pull-up:** four strength steps and the pull-up itself, a fifth each, by best single effort. Without a real unassisted rep it stops at 80%. With one it is 100%.
- **80/20:** healthy meals divided by healthy plus eating out, over the last 30 days, against 80%. It builds up over the first 20 meals. Treats are shown but never counted in the ratio.
- **Savings:** starting balance plus deposits minus withdrawals, against the target. Amounts are kept in whole cents.

### Adding Supabase later

Write a `Repository` (load, save, clear, subscribe) backed by Supabase and pass it to `createStore` in `src/lib/store.ts`. Each list in `AppData` maps to one table, and every record already has an id, `createdAt` and `updatedAt`.
