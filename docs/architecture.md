# Medlify architecture

## Product and deployment model

Medlify is a multi-tenant SaaS for outpatient care. Clinicians publish care plans and review patient-reported activity. Patients see tasks and appointments in a mobile app. Pharmacy staff record what was dispensed, and clinic staff resolve projected supply gaps. The first pilot assumes one clinic, one pharmacy, fictional patients, and manual entry. Organization membership, patient assignment, and enrollment establish access from the first release.

Start with a Node.js and TypeScript modular monolith and PostgreSQL. Deploy the API, background worker, and scheduler independently from the same codebase. Use Next.js for the clinician and pharmacy web application and Expo for the patient app. Keep business rules in the API so web, mobile, and future integrations produce the same results. Use versioned REST endpoints and a shared TypeScript client. Add an OpenAPI contract as the first clinical endpoints are introduced.

```mermaid
flowchart LR
    Web[Clinician and pharmacy web] --> API[Node.js API]
    Mobile[Patient Expo app] --> API
    Web --> ID[Identity provider]
    Mobile --> ID
    API --> DB[(PostgreSQL)]
    Scheduler[Scheduler] --> DB
    Worker[Background workers] --> DB
    Worker --> Push[Push provider]
    Worker <--> External[Hospital and pharmacy adapters]
    Worker <--> Files[Private object storage]
```

Object storage enters with document uploads. External adapters enter with the first partner integration. Run separate development, staging, and production environments. Choose a hosting region and provider with the pilot partner before storing live records. Make the organization-to-region mapping explicit when expanding to multiple regions.

## Backend boundaries

| Module | Owns |
| --- | --- |
| Identity and enrollment | Organizations, memberships, patient enrollments, invitations, care-team assignments, and authorization |
| Care plans | Drafts, published revisions, effective dates, medication and diet instructions, and measurement schedules |
| Tasks and adherence | Scheduled occurrences, patient-reported Taken and Skipped events, corrections, and snoozes |
| Appointments | Recommended follow-ups, booked visits, cancellations, and rescheduling |
| Dispensing and supply | Actual pickups, stock corrections, supply projections, and clinic follow-up cases |
| Observations | BP and glucose readings, units, measurement time, meal context, and clinician review |
| Notifications | Reminder jobs, device registrations, delivery attempts, and cancellation |
| Integrations | External identifiers, inbound messages, reconciliation, and outbound sync |
| Care-plan Q&A | Authorized retrieval of current published instructions and citations |
| Operations | Organization entitlements, usage metering, audit, and exports |

Each module owns its writes and exposes application-level operations to other modules. Keep a single database initially so publishing a plan and recording the corresponding outbox event can commit atomically. Build cross-module dashboards using scoped read queries. Introduce cached projections only when query performance requires them.

## Data model and correctness

- Every clinical record carries an organization ID. Use tenant-scoped foreign keys and indexes so cross-organization references fail at the database boundary. Apply PostgreSQL row-level policies as defense in depth for application and worker roles, and test both paths. Use a distinct migration role.
- Separate the login identity from the patient chart and enrollment. A person may enroll with multiple clinics. A clinician's access requires an active membership and an authorized assignment. A partner pharmacist receives explicit, limited access to the dispensing workflow. Support access should be scoped, time-limited, and audited.
- Store immutable published plan revisions. Publish with an expected revision to prevent concurrent overwrites. Each replacement has an effective time and preserves past instructions and events. Treat a draft as private until publication.
- Give each scheduled dose a stable occurrence ID. Store the schedule's IANA time zone, materialized UTC timestamps, and original local timing. Define and test daylight-saving transitions and changes to a patient's time zone. Keep occurrence timing, patient-reported intake time, and server receipt time distinct.
- Record adherence as patient-reported events with correction history. Use request idempotency keys and database uniqueness to collapse retries and double taps. An elapsed occurrence with no report is Unconfirmed. Use the same pattern for measurement submissions and pharmacy imports.
- Keep medication instructions, dispensed quantities, and patient reports in separate records. Project supply against future scheduled doses using a fixed schedule, reported stock corrections, and documented assumptions. Keep the estimate and its inputs visible. A booked visit changes the number of uncovered doses before review. A completed course closes its refill follow-up.
- Capture observations as structured data. BP is a paired reading. Glucose retains the reported unit, measurement time, and meal context when supplied. Keep chart aggregation deterministic. The care team controls instructions.

## Workflows and failure handling

1. **Publish a plan.** Validate the clinician's access and revision, save the published plan and an outbox event in one transaction, then generate upcoming dose occurrences and reminder jobs. The patient immediately sees the published plan. Make any pending schedule generation observable.
2. **Deliver reminders.** Materialize upcoming tasks in a rolling window. Workers lease due jobs, check that the occurrence is still valid, then send a generic notification that opens the authenticated Today screen. A schedule change cancels pending jobs for superseded occurrences. A notification already accepted by the push provider may still arrive, so the app resolves its link against current state.
3. **Record a dose.** The mobile app submits the occurrence ID, action, and timestamp. A retry returns the same result. If a plan changed while the device was offline, retain legitimate historical reports and prompt the patient to refresh stale future tasks. Begin with an online-first UX. Add encrypted offline storage after the pilot demonstrates a need.
4. **Recalculate supply.** A pickup, stock correction, plan change, or appointment update triggers recalculation. Use stable follow-up identifiers so retries cannot open duplicate cases. Record ownership, status changes, and resolution. Re-evaluate open cases when inputs change.
5. **Synchronize partners.** Each adapter maps a partner's external identifiers to Medlify records and defines which system owns each field. Verify inbound messages, deduplicate them, and surface conflicts or unmatched records for review. Start with a mock adapter, then validate the actual capabilities of the first partner's test system before implementing live reads or writes.

Use a PostgreSQL-backed outbox and job queue initially. Assume at-least-once processing. Apply bounded retries, backoff, failure visibility, and controlled replay. For network sends, preserve a stable notification identifier and use provider idempotency where supported. Track push acceptance separately from patient acknowledgement.

## Security and care-plan Q&A

Use a managed identity provider with staff MFA and short-lived sessions. Make enrollment codes single-use and expiring, with rate limits and a clinic-approved identity check. Encrypt traffic, storage, and backups. Keep medication names, clinical values, and patient identifiers out of push payloads, logs, traces, and analytics. Audit access to sensitive records, changes to published plans, dispensing, exports, and privileged support actions. Keep user-accessible attachments private and issue short-lived download URLs after authorization.

Before processing live patient records, document what is collected and where it goes, agree on clinic and vendor responsibilities, verify retention and restore procedures, and assess privacy and clinical obligations with the pilot partner. Exercise tenant isolation, failed notification delivery, backup restoration, and revocation of patient or staff access before go-live.

Add RAG after plans and patient access are stable. Index approved plan passages and approved educational material with tenant, patient, and revision metadata. Resolve the effective revision server-side and authorize before retrieval. Cite the exact instruction, and route undocumented or clinical questions to the care team. Read dose schedules, recent measurements, appointment dates, and stock estimates through structured application APIs. Exclude clinical interpretation and treatment recommendations from the assistant's scope. Review data sent to any model provider before enabling it for live records.

## How it scales

| When the workload demands it | Change |
| --- | --- |
| More concurrent web and mobile requests | Run stateless API replicas behind a load balancer. Use pooled DB connections, cursor pagination, and indexed tenant-scoped queries. |
| Reminder traffic spikes around common dose times | Scale workers from queue age and deadline lag. Isolate notifications from integration imports and AI jobs. Add a managed queue if database job traffic becomes a measurable bottleneck. |
| Large histories slow clinic dashboards | Measure real queries first. Add projections or read replicas for workloads that tolerate lag. Keep current care plans and patient task reads on the primary when freshness matters. Partition high-volume append-only tables once it improves measured performance or retention operations. |
| A hospital needs stronger isolation or regional residency | Route the organization to a dedicated database or regional deployment while keeping the same application contracts and data model. |
| A workload needs its own uptime, deploy cadence, or scale profile | Extract the proven module through its existing APIs or event contracts. Notifications and partner integrations are likely early candidates. |

Track API latency and errors, queue lag, notification acceptance, integration reconciliation failures, and DB saturation without exposing clinical data. Load-test concurrent plan changes, common reminder times, and retries with synthetic traffic. Agree on measurable pilot availability, recovery, and reminder-latency targets before promising service levels.

## Build order

1. **Foundation and first demo.** Create the apps, DB migrations, CI, tenant access, and synthetic seed data. Ship one fictional patient, one fixed-schedule medication, a booked visit, Today, a phone reminder, and clinician review of the reported dose.
2. **Supply-gap demo.** Add pharmacy pickup, remaining supply, and a claimable staff follow-up. Verify that 10 daily tablets collected April 1 cover through April 10. A visit before the April 15 dose leaves four uncovered occurrences. Moving the visit to April 9 clears the pre-visit gap. Ending the course April 10 clears the refill follow-up.
3. **Pilot readiness.** Add review queues, restore drills, access revocation, and audit visibility. Add BP, glucose, and diet as the pilot workflow calls for them. Validate one real hospital or pharmacy integration in its test environment.
4. **Expansion.** Introduce approved-plan Q&A, usage metering, additional partners, and regional or tenant isolation when the product and operational requirements justify them.
