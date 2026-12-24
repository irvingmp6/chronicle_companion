# Skillcraft Field Companion

An independent, mobile-first static app for carrying Skillcraft inventory and recording completed deeds and chores while away from your desk. No account, server, build step, or connection to Skillcraft is required. Changes stay in this browser's local storage; use Export backup regularly, especially before changing phones or clearing site data.

## Water

Open Water for eight two-hour periods from 8 AM to midnight on the device clock. The reminder appears across tabs until answered. Snooze hides it until the next quarter hour. The last 15 minutes have no snooze. At 11 PM use Review to reconcile with Skillcraft. Unanswered expired periods appear as missed from the first day of use, including earlier periods that day. Choose a date to correct history. Switching between drank and missed reopens the entry. Processed is a manual checkmark only. No game penalties or rewards are applied.

History travels with browser backups. Reset clears every hydration date and starts tracking again in the current period. Other data is untouched. A suspended or closed app cannot reliably prompt you. For independent phone alerts import the calendar download once, enable calendar alerts and verify the next reminder. These recur at period starts and 11 PM even when an entry has been answered. Delete the repeating events separately to stop them.

## Daily use

1. In **Catalog**, search for an item, then press **+** or edit its quantity for a bulk transfer. Manually remove the same quantity from Skillcraft. Each adjustment creates a Field Log checklist entry describing the matching desktop change. Check it off after making that change. **−** returns stock to your desk; restore it manually there.
2. In **Backpack**, tap a carried item to eat, drink, rub, or turn it. The companion consumes one unit and shows the corresponding artwork, Skillcraft flavor text, effect descriptions, and action animation. Consumed transferred stock is already removed from the desktop inventory; these records appear under **All** and need no second desktop consumption. The active catalog contains consumables only; wearable gear and documents are excluded.
3. In **Deeds**, choose a completed action, date, and optional details. Confirm the occurrence has not already earned a quest/deed reward. The 69 bundled actions match Skillcraft's deed and chore categories. Each submission rolls once using its default distribution: 5 GP (50%), 10 GP (30%), 15 GP (15%), 20 GP (4%), or 50 GP (1%). You can decline gold. Field rolls stay pending and do not add spendable companion GP.
4. At your desk, use **Field Log → To transfer** to record each deed/chore in Skillcraft and check it off. Skillcraft rolls independently; its actual payout is authoritative. Checking off or reopening a field record never rolls another reward. Activities and existing fight logs remain available as manual notes.
5. Turn an **Hourglass** to consume one and start or extend leisure by ten minutes. Pause/resume retains the balance. Ending a session discards its unused time after confirmation. Running time is calculated from a stored deadline, so it continues through reloads and closed tabs. The app shows completion once when reopened; it cannot sound an alarm while the browser is closed.

The lamp cooldown is two hours; a Cracked Genie Lamp has a 25% chance to report losing a heart, matching Skillcraft. Companion feedback describes effects; it does not maintain or synchronize desktop health, hydration, XP, blessings, death, or equipped avatar state. Use the outcome as a manual note if those desktop systems need adjustment. Brew consumption asks for real-life confirmation. Original genie outcome scenes and consumption messages are bundled locally.

## Run and install

Serve this directory using any static web server, for example `python -m http.server 8080 --bind 127.0.0.1`, then open `http://localhost:8080`. To use it on your phone, host these static files on an HTTPS site and add that site to your home screen. Keep the same site address so browser storage stays available. No hosting or publication is performed by this source update.

Keep the app online for its first installation so the offline shell and the local consumable artwork can cache. After that, it works offline. Future updates activate after old tabs close. Phone installation and offline support require HTTPS (localhost is also supported). Backups include inventory, journal, lamp cooldown, and leisure state. Running timers keep their original deadline when imported; paused timers keep their remaining time. Import replaces the companion data after confirmation and never modifies Skillcraft.

## Reference snapshot and development

The bundle includes 83 consumables from Skillcraft's current migrations and `seed_game --demo`, including food, drinks, potions, Hourglasses, and lamps. Wearables, weapons, documents, and currency items are excluded from the active inventory and deployment artwork. It contains no player-owned inventory, quantities, account settings, or custom database records. Existing consumable quantities, custom consumables, legacy consumables, and field logs are retained on upgrade. Removed inventory entries are preserved in an inactive `excludedInventory` backup field, rather than appearing in Catalog or Backpack. Deed gold remains recorded in pending reward entries. Legacy/custom items are labeled in Catalog; old Leisure Time tokens are retained without silently converting them to Skillcraft Hourglasses.

To rebuild the bundled reference snapshot after Skillcraft changes, use its Python environment:

```powershell
& ../skillcraft/.venv/Scripts/python.exe tools/sync_reference.py ../skillcraft
```

The builder explicitly configures a new `:memory:` database before Django starts. It does not load Skillcraft settings, `.env`, SQLite files, prototype saves, or player records. It copies reference definitions and original local artwork, then updates the service-worker asset list and cache version. Skillcraft is a development input only; the deployed companion runs independently. See [asset provenance](assets/skillcraft/README.md).

Browser behavioral tests use Node's test runner and an installed Playwright package:

```powershell
node --test tests/companion.test.cjs
```

Set `NODE_PATH` to an existing Playwright installation if it is not locally installed. Tests use Chrome at the usual Windows path; set `CHROME_PATH` for another Chromium executable. They serve the app on a temporary localhost port and use isolated browser storage, without touching real player records. They cover manual transfers, reward odds and opt-out, duplicate submissions, desktop check-off, consumption, lamp cooldown, old-state migration, save failures, timer recovery, mobile layout, and offline reloads.

## Hosted deployment

The companion was uploaded to Netlify Drop at https://lively-crumble-eaa4b7.netlify.app on December 12, 2026. The HTTPS page, catalog, deed selector, and PWA manifest were verified on the hosted copy. The owner subsequently reported claiming the project. Public checks confirm the HTTPS app is available behind Netlify password protection, but this workspace cannot inspect the authenticated account ownership settings. The public Drop landing page is not a reliable ownership check.

After claiming, open the site on your phone. In Safari use Share → Add to Home Screen; in Android Chrome use the menu → Install and create shortcut → Install. Keep the same site address once you start tracking inventory, since local browser records belong to that address. Let the first online load finish before using it offline.

To prepare a later manual update, run `python tools/build-deploy.py` and upload `deploy/skillcraft-field-companion.zip` to the existing Netlify project's deploy page. The package includes only public static app files and local assets; it excludes Git history, development tools, browser sessions, and player records. Generated deployment packages and the isolated deployment-browser profile are ignored by Git.


### Phone installation verification

The hosted app passed an authenticated mobile-sized browser check: 586 item definitions, 69 deed/chore actions, no horizontal overflow, activated service worker, and an offline reload preserving a running Hourglass countdown. The manifest and both icons respond successfully with an authenticated request.

A native Chrome installation check found that its manifest fetch omitted the hosting access cookie and received HTTP 401. The source now requests the manifest with `crossorigin="use-credentials"`; the same change on the live page changed the response to HTTP 200 and cleared every Chrome installability error. A dedicated cookie-protected hosting regression test passes. This correction is packaged in `deploy/skillcraft-field-companion.zip` with an updated offline cache version; it has not yet been uploaded to the claimed project.

To apply it, unzip that package and drag the extracted folder into the existing project's Deploys area in the authenticated Netlify dashboard. This workspace has no authenticated Netlify deployment connection. Keep the existing project and URL so installed app storage stays attached to the same address. After the update, close existing app tabs and reopen while online, then install from Safari or Chrome using the steps above.


### Consumables-only inventory

The current source and deployment ZIP exclude all Skillcraft wearables and other non-consumables from the active catalog. Old inventory data is filtered during loading and backup imports, using both the reference exclusion list and item metadata. Excluded quantities remain available in exported backups. Historical field-log records, pending deed/chore rewards, consumable quantities, and leisure timers are preserved. Deployment packages and offline caches include only consumable artwork, shared UI/legacy-consumable icons, and genie feedback scenes. This update has not been published to the authenticated Netlify project.
