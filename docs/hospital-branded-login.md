# Hospital-branded sign-in and custom domains

A hospital gets a Medlify workspace with its own logo, colors, and sign-in URL. All workspaces use one deployed application. The URL identifies the hospital and the signed-in account determines which portal opens.

## Example

| URL | What opens |
| --- | --- |
| `console.medlify.example/login` | Medlify sign-in for platform operators |
| `app.medlify.example/h/north-hospital/login` | North Hospital's branded sign-in on a Medlify-managed address |
| `portal.northhospital.example/login` | The same North Hospital sign-in on the hospital's verified domain |

The addresses above are examples. At the custom address, signing in as a North Hospital doctor opens the Doctor portal on the same host. Hospital Admin, Pharmacist, Care Coordinator, and Patient accounts open their own portals. A clinician with multiple hospital memberships uses the membership for the current workspace.

## Super Admin workflow

1. In **New hospital**, enter the display name, an available workspace slug, and the first administrator's email.
2. In **Portal appearance**, upload the logo, enter its alternative text when needed, and choose the primary color, default light or dark mode, navigation layout, and loader. Preview the sign-in and dashboard. Creating the hospital publishes these initial values and assigns its Medlify URL.
3. In **Domains**, optionally enter the exact hospital-owned hostname, such as `portal.northhospital.example`. The platform shows the records for hospital IT to add and tracks setup progress. The Medlify URL is available during setup.
4. After verification and HTTPS provisioning, activate the custom domain. Show the preferred sign-in URL and let a Super Admin copy it. Publish later branding edits from **Appearance** to update both sign-in and dashboard.

Use a hospital subdomain such as `portal` so the existing hospital website can keep its current address.

## What happens on a custom domain

- The hosting provider supplies the routing target, typically for a CNAME record. Hospital IT adds that record. Medlify verifies that the hospital controls the hostname using the provider's ownership challenge or a dedicated TXT challenge. The host becomes active when ownership, routing, and TLS checks pass. [Let's Encrypt challenge types](https://letsencrypt.org/docs/challenge-types/)
- On each request, the edge and application resolve the normalized hostname through a registry of active custom domains. For the Medlify-managed URL, resolve the hospital from the path and verify the platform hostname. Handle unknown or pending domains with an unbranded page.
- Next.js loads the workspace's published public branding before rendering sign-in. Return only the public display name, logo asset, colors, default appearance, and support contact where configured. Use a text fallback when a logo is missing.
- After sign-in, the server checks the account's membership or patient enrollment in that workspace and resolves its role. Serve private data only after server-side authorization. Scope session cookies to the serving host and use approved callback origins for sign-in. Keep the platform operator console on its own host.
- Use the trusted edge's normalized host when selecting a tenant. Key caches by hospital and published revision. Keep role selection and browser-local fixtures for the demo environment.

## Data and status

| Record | Fields |
| --- | --- |
| Hospital | Stable ID, unique slug, display name, profile |
| Published branding | Hospital ID, logo asset ID, alternative text, colors, layout, mode, loader, revision |
| Domain mapping | Unique normalized hostname, hospital ID, hosting-provider reference, verification state, certificate state, preferred URL |
| Membership or enrollment | Account ID, hospital ID, permitted role |

Domain states are **Pending DNS → Verified → Securing HTTPS → Active**. Provide a clear error when verification or certificate issuance fails. A disabled or reassigned domain must stop resolving to its old workspace. Keep the Medlify-managed address usable if a custom domain is removed.

## Implementation order

1. **Local prototype.** Add the hospital-scoped sign-in route, logo upload during creation, and a sign-in preview. Use the selected hospital to limit the fictional account picker and keep the hospital path through sign-in and sign-out.
2. **API and persistence.** Save published branding, logo assets, and hospital slugs on the server. Add authentication and tenant-scoped authorization before using real hospital accounts or records.
3. **Hosted custom domains.** Integrate domain registration, verification, and certificate status with the chosen hosting provider. Pilot with one hospital subdomain.
4. **Verify the rollout.** Check two branded hospitals, valid and invalid role memberships, pending and unknown hostnames, expired or removed domains, and sign-out on each active address. Verify that changing one hospital's logo updates both of its addresses without changing the other hospital.

The current portal has a shared demo login and browser-local branding. Start with the hospital-scoped login route so the design can be tested locally before DNS and hosting are connected.

## Local setup and deployment

The demo serves `/h/<slug>/login`, for example `http://localhost:3000/h/northbank/login`. Use **New hospital → Portal appearance** to upload a logo and preview it. The hospital's **Profile** and **Appearance** show the branded link. Saving a logo draft leaves the public sign-in unchanged until that appearance is published.

The Docker web service saves workspace configuration in its `web_data` volume. Sign-in and portal branding are available in a fresh browser after the hospital is saved. Older browser-local workspace edits become available to other browsers when saved or published again. This registry is for the single-instance demo and is independent of the browser-local care data.

For a deployed custom hostname, verify ownership, DNS routing, and HTTPS in the hosting provider. Forward the verified hostname as the request's `Host` through your trusted proxy, and map it explicitly in the web server environment:

```dotenv
MEDLIFY_HOSPITAL_DOMAINS={"portal.northhospital.example":"north-hospital"}
```

The mapped domain serves that hospital's sign-in at `/login`. Keep the Medlify-hosted path available. The Super Admin form can record a requested hostname. Domain verification and certificate provisioning are performed in the hosting provider.
