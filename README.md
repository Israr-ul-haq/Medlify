# Medlify

Medlify connects clinician-authored care plans with a patient mobile app. The [architecture plan](docs/architecture.md) describes the domain boundaries and rollout.

| Path | Purpose |
| --- | --- |
| `apps/web` | Next.js clinician and pharmacy portal |
| `apps/mobile` | Expo patient app |
| `services/api` | Node.js and TypeScript REST API using Node's built-in HTTP server |
| `packages/api-client` | Shared TypeScript client for web and mobile |
| `compose.yaml` | Docker development stack for API, web, Expo, and PostgreSQL |

## Run with Docker

For a fresh checkout, set a shared platform API token once from the repository root. Keep this token in the ignored `.env` file and share it only between the web and API services.

```bash
printf 'MEDLIFY_PLATFORM_API_TOKEN=%s\n' "$(openssl rand -hex 32)" >> .env
```

With Docker Desktop running, start the stack from the repository root:

```bash
docker compose up --build
```

Open the portal at http://localhost:3000 and check the API at http://localhost:8000/api/v1/health. Expo runs Metro in Docker on port 8081. The iOS simulator, Android emulator, or phone runs outside Docker and loads the app using Expo Go compatible with the project's Expo SDK.

Compose starts PostgreSQL, runs the versioned migrations through the one-shot `migrate` service, and then starts the API. If a migration fails, check `docker compose logs migrate`. The API checks database connectivity at `/api/v1/health/ready`.

| Where you run the app | Device host | Expo URL |
| --- | --- | --- |
| iOS Simulator on the same Mac | Default `127.0.0.1` | `exp://127.0.0.1:8081` |
| Standard Android Emulator | `10.0.2.2` | `exp://10.0.2.2:8081` |
| Physical phone on the same Wi-Fi | Your computer's LAN IP | For example, `exp://192.168.1.23:8081` |

For Android Emulator, start with `MEDLIFY_DEVICE_HOST=10.0.2.2 docker compose up --build`. For a physical phone, replace the example IP below with your computer's LAN IP:

```bash
MEDLIFY_DEVICE_HOST=192.168.1.23 MEDLIFY_BIND_HOST=0.0.0.0 docker compose up --build
```

On your phone, open the Expo URL or use the Expo QR code if it appears in `docker compose logs mobile`. The physical phone command exposes the API and Metro on your local network.

Next.js picks up saved changes in `apps/web/app`, `components`, `features`, `lib`, and `packages/api-client`. These source directories are mounted into the web container. Docker keeps its own `node_modules` and `.next` cache. If you already have the stack running, apply the mounts once with `docker compose up -d --no-deps web`. Rebuild the affected service after changing dependencies or files outside its source mounts, such as `apps/web/next.config.ts`.

Use `docker compose down` to stop the stack. The web and PostgreSQL volumes persist between runs. PostgreSQL is reachable from your Mac at `127.0.0.1:5433`. Set `MEDLIFY_DB_PORT` to use a different host port. Other containers can reach it at `db:5432`.

## Run without Docker

Use Node 22.16+ within the 22 release line or Node 24, and npm. Export the same `MEDLIFY_PLATFORM_API_TOKEN` in the API and web terminals. Super Admin screens also need a database connection and the applied migrations described below.

From the repository root:

```bash
npm ci
npm run dev:api
```

In separate terminals, start the web and mobile apps:

```bash
npm run dev:web
```

```bash
cp apps/mobile/.env.example apps/mobile/.env
npm run dev:mobile
```

The portal starts at http://localhost:3000. The API defaults to `127.0.0.1:8000`. The process health endpoint works without a database. To enable database readiness, set `DATABASE_URL` and apply the migrations before starting the API.

For a phone on your local network, start the API with `MEDLIFY_API_HOST=0.0.0.0 npm run dev:api` and set `EXPO_PUBLIC_MEDLIFY_API_URL` in the mobile environment file to your computer's LAN address and port. A standard Android emulator uses `10.0.2.2` to reach the host. Set `MEDLIFY_API_PORT` to change the API port.

## API foundation

- Under `services/api/src/modules/`, route files declare paths and methods, controllers handle requests, and models provide data. The health module shows the pattern.
- `services/api/src/http/` contains the JSON response helpers and Zod request validation. Controllers can call `schema.parse(input)` before passing data to a model. The router translates Zod errors into HTTP 400 with field paths. Startup settings are also validated with Zod.
- `services/api/src/db/` contains the Drizzle schema, connection pool, and migration runner.
- `apps/web/lib/api.ts` exposes typed Axios `get`, `post`, `put`, `patch`, and `delete` methods. Use paths relative to `/api/v1`, for example `api.get<Health>("/health")`. The helpers return `data` and throw an `ApiRequestError` with the API code, HTTP status, and optional details. The browser uses a same-origin Next.js rewrite. If the API runs on a different origin, set `MEDLIFY_API_URL` when starting development or when building and running the deployed frontend.

API clients share the same response contract. Both outcomes include `success`, `data`, and `error`.

```text
GET /api/v1/health → 200
{"success":true,"data":{"status":"ok"},"error":null}

GET /api/v1/unknown → 404
{"success":false,"data":null,"error":{"code":"NOT_FOUND","message":"Route not found."}}
```

### Database migrations

After changing the Drizzle schema, generate a migration and commit the SQL and its metadata together.

```bash
npm run db:generate -w @medlify/api -- --name describe_change
```

For development with PostgreSQL in Docker and the API on your Mac, run the following from the repository root.

```bash
docker compose up -d --wait db
export DATABASE_URL=postgresql://medlify:medlify_local@127.0.0.1:5433/medlify
npm run db:migrate -w @medlify/api
npm run dev:api
```

Apply existing migrations once per release before starting the API outside Compose. The migration runner records applied changes and serializes concurrent runs with a PostgreSQL advisory lock.

Run `npm run check` to type-check the workspaces. Use `npm run build:api` then `npm run start:api` to run the compiled service. Run `npm run build:web` for the portal build.

### Super Admin API

Super Admins sign in with an email and password. The API issues an eight-hour bearer token, and the web portal stores it in an HTTP-only session cookie. `MEDLIFY_PLATFORM_API_TOKEN` is reserved for server-side catalog reads and initialization. Hospital demo accounts use the existing demo sign-in.

| Screen | Endpoints |
| --- | --- |
| Super Admin sign-in and sign-out | `POST /login`, `GET /session`, `DELETE /session` |
| Hospital directory and create hospital | `GET /hospitals`, `POST /hospitals` |
| Hospital details, appearance, and portal settings | `GET /hospitals/:slug`, `PUT /hospitals/:slug` |
| Plan catalog and create plan | `GET /plans`, `POST /plans` |
| My profile | `GET /profile`, `PUT /profile` |

The first server-side catalog or hospital read imports the existing hospital registry and billing plan catalog into PostgreSQL, preserving IDs. Cash and Stripe payment records continue to use the existing billing store. Profile changes now save to PostgreSQL. A profile previously saved in a browser can be entered again on My profile.

To create a Super Admin on another local Docker database after the migrations have run, enter the password at a hidden prompt and send it on stdin. Replace the example email with the account to create.

```bash
printf 'Super Admin password: '
IFS= read -rs medlify_admin_password
printf '\n'
printf '%s\n' "$medlify_admin_password" | docker compose exec -T api node --experimental-strip-types services/api/src/modules/platform-auth/create-admin.ts admin@example.com
unset medlify_admin_password
```

### Test with Postman

Import [the Medlify Postman collection](docs/postman/medlify-super-admin.postman_collection.json). The default API URL is `http://localhost:8000`. Set the local `email` and `password` variables and send **Authorization → Log In**. The request saves `accessToken` for subsequent calls. **Session Cleanup → Log Out** revokes the token and clears it from the collection.

**Authorization → Log In** sends `POST /api/v1/super-admin/login`. In **Body → raw → JSON**, use the local variables or replace the placeholders with your credentials for a one-off test.

```json
{
  "email": "admin@example.com",
  "password": "your-password"
}
```

Start with **Plans → List Plans**. To test writes against local test data, send **Create Plan** and then **Hospitals → Create Hospital**. These requests save `planId` and `hospitalSlug` for the subsequent hospital requests. The update examples replace the saved record, so check the request body before sending them. Update this same file when adding or changing APIs.

### Hospital address lookup

Hospital setup works with manual address entry. The **Use device location** control can also add coordinates if the browser grants location access. To enable **Search address**, set `MEDLIFY_GEOCODER_URL` to a private or contracted Nominatim-compatible search endpoint that accepts JSON v2 searches. The search sends the hospital address or name entered in the lookup field only when the user selects **Search address**.

### Email verification

Open **Register your email** from the shared or hospital-branded sign-in. Docker development defaults to local email previews. Run `docker compose logs web` and look for the verification message for your test address. The preview writes to local logs and sends no external email.

For inbox delivery, configure `MEDLIFY_EMAIL_MODE=resend`, `RESEND_API_KEY`, and `MEDLIFY_EMAIL_FROM` with a verified sender. The registration demo records email verification in the web service's local data volume. Portal invitations and authenticated memberships are a separate workflow.

### Hospital subscriptions

In **Super Admin → Plans**, create a monthly or yearly plan with a currency and base price. Choose a fixed limit, included units plus paid extras, or unlimited for doctors, pharmacy staff, care coordinators, hospital admins, and patient enrollments. In **New hospital → Workspace access**, select at least one plan available to that hospital. Existing hospitals can assign plans through their profile. Assigned plans gate hospital sign-in. Hospitals with no assigned plan remain available for the UI demo.

**Profile → Manage payment** is the Super Admin entry point. Choose a plan and any additional quantities for resources priced with paid extras. Record a receipt reference for cash already received, or open Stripe Checkout on behalf of the hospital. Hospital payers verify their email before opening Stripe Checkout. Stripe renews the selected quantities. The demo applies paid limits to staff invitations and patient enrollments. Existing doctor-only plans retain their pricing and treat other resources as unlimited. Seat changes on an active Stripe subscription, live account roles, and a production billing data store are future integration work.

For sandbox Checkout, supply the sandbox restricted key through `STRIPE_BILLING_KEY`, a webhook signing secret through `STRIPE_BILLING_WEBHOOK_SECRET`, and the public return origin through `STRIPE_APP_URL`. The implementation accepts sandbox keys only. The webhook endpoint is `/api/stripe/webhook`. Register these events in the sandbox or forward them with Stripe CLI:

- `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`
- `invoice.paid`, `invoice.payment_failed`
- `customer.subscription.updated`, `customer.subscription.deleted`
- `charge.refunded`, `charge.dispute.created`, `radar.early_fraud_warning.created`

Access is granted by a verified payment webhook or a recorded cash receipt. A return from Checkout does not change access. Cash covers one billing period and requires manual renewal. Stripe currency acceptance depends on the merchant account and available payment methods. Stripe Tax is not enabled for this sandbox.
