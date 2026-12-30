# GreenWay India • Private pilot

Practice only. Use fictional details. This app cannot send real emergency help.

## Start on a trusted machine

Use Node 22.13 or newer, npm and tar. Extract the archive into a private folder and run `npm run demo`. It unpacks the bundled runtime dependency and starts [the authenticated app](http://127.0.0.1:4173/). The app creates accounts.sqlite and practice.sqlite automatically. Keep this terminal running. Use a second terminal in the same directory for account management.

| Operator command | Effect |
|---|---|
| `npm run intake` | Issue one command-centre account and two traffic-officer accounts. Run once per team. |
| `npm run invite` | Issue one civilian invitation valid for 24 hours and one successful registration. |
| `npm run account -- add officer-blr7 officer intake` | Issue an additional field officer. |
| `npm run account -- add desk-blr7 desk intake` | Issue another command-centre account. |
| `npm run account -- revoke officer-blr7` | Permanently retire this name and reject its sessions at the next server check. Reassign active cases first. |

Staff credentials and invitations appear once in the operator terminal. Share them privately with the intended individual. Never put them in the source, chat, screenshots or deployment logs. Existing registered users keep their accounts. Review the existing roster before any deployment. Use fresh databases for a new pilot.

Open three fresh tabs manually. Sign in to each with its own account. Staff use their issued name and key. The civilian chooses **New civilian**, enters the invitation and sets a username and password. Start the officer shift, create a civilian trip and check the assignment at the desk. Closing a tab does not explicitly sign out. End the shift and sign out on shared devices. A server restart ends all sessions.

## What each account can do

| Account | Scope |
|---|---|
| Signed out | Sign-in page and public assets, authentication and invitation redemption only |
| Civilian | Own requests and history, limited traffic notices, operator application. Ambulance requests require desk approval. |
| Traffic police | Shift status, assigned cases and own reports. Reassignment removes access to the active trip. |
| Command centre | Entire practice intake pool, officer roster, assignments, priorities, notices, operator decisions and case activity |
| Host operator | Local command-line account provisioning and revocation. No public administrator registration. |

Civilian registration requires an invitation by default. Set CIVILIAN_SIGNUP=open only if the pilot intentionally allows anyone to create a civilian account. Existing accounts can still sign in when invitations are required. Changing this setting never grants staff access. Google sign-in and Twilio verification are optional and require real provider setup. GOOGLE_CLIENT_ID must match the registered origin. The SMS adapter reads TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SID and a stable private PHONE_HASH_KEY of at least 32 characters from the server environment. Set provider spending limits before enabling SMS.

## Hosting a private pilot

1. Run a single Node process as a dedicated, unprivileged operating-system user with durable private storage. Use the bundled dist directory through the Node server. Never serve this project directory as a static site. Never upload the offline demo, historical archives, databases or secrets to a public host.
2. Use a dedicated HTTPS hostname, for example practice.example.org. Point DNS at the reverse proxy, replace the example hostname in Caddyfile.example and configure TLS. Keep Node bound to loopback. The proxy must preserve Host, overwrite X-Real-IP with the client address and set X-Forwarded-Proto to https. The example assumes Caddy is the only proxy. Allow only the intended audience through the network gateway during pilot testing.
3. Run `PUBLIC_ORIGIN=https://practice.example.org npm run demo` with the real hostname and no trailing slash. Use a process supervisor for restarts. A mismatched host or protocol is rejected. In this profile session cookies require HTTPS. The local profile accepts only localhost or 127.0.0.1 on port 4173.
4. Use separate accounts to verify enrollment, sign-out, reassignment, expiry and revocation through the actual proxy. Enable staff MFA at the gateway, configure backup and recovery, review logs and obtain an independent security assessment before considering real data. No public deployment or live proxy test was performed here.

## Boundaries and checks

Each tab retains a selector. The credential is an HttpOnly, SameSite=Strict cookie. The server rechecks identity, role, room, action and assignment. Sessions last one hour maximum. Rate limits and sessions live in one process. The SQLite pilot has one intake jurisdiction. It does not implement nationwide agency isolation, built-in staff MFA, self-service password recovery or operational emergency dispatch. Automatic assignments pause after 45 seconds without officer updates. The officer must start the shift again. Existing assignments stay with their lead until desk reassignment. Maps use public demonstration services with preset coordinates. Trip locations and traffic are simulated. The separate My location dialog uses an optional real device reading.

Run `npm test` after the launcher prepares dependencies. Five legacy offline tests are skipped when the optional offline fixture is absent. Run `npm run replay` for the dispatch simulation. Stop the app before `npm run check:http` because the check uses port 4173. Developers can install build tooling with `npm install` and rebuild with `npm run build`. Only `npm run build -- --offline-test` creates an independent, unrestricted practice fixture for those five tests. Keep that file off the web server.


## Emergency access and congestion reporting

- **Call 112** opens the device phone handler for India's actual emergency number. Never use the link to test a drill. A browser without phone support may do nothing. Dial 112 on a phone in a real emergency. The app cannot request help on your behalf.
- **My location** is available without signing in. It offers a landmark prompt and a one-time coordinate reading after permission. The reading is kept in the open dialog for up to two minutes. No device coordinates are attached to cases or supplied to the map. Copying places coordinates on the system clipboard, where they can outlast the dialog. The operating system may use its own location service. Do not rely on a reading from a moving device.
- **Report traffic delay** sends a practice status only to the active case. The desk or assigned officer can acknowledge it. The civilian can mark movement again. Passage or cancellation clears the flag. An assignment does not imply acknowledgement. Disconnected writes are never silently replayed. Check the refreshed status before repeating a request.
- Waiting requests are considered in arrival order when a shift starts or a lead becomes free. Manual assignments remain under desk control. There is no background push service, proximity selection or external police dispatch.
- Run `npm run check:journey` with port 4173 free to run the three-role HTTP rehearsal. All accounts use an isolated in-memory database. It exercises fleet approval, delay reporting, roster changes, road blockage, reporting and sign-out without contacting any live agency or calling 112.
