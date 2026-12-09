# Milestone 1 — Hospital portal UI and branding

Build a clickable Medlify web portal using fictional hospitals. A Super Admin can create a hospital workspace, enter its details, customize its appearance, and publish the result. A Hospital Admin can open that workspace and see the published branding throughout the dashboard.

## Design system

Use **shadcn/ui with Tailwind CSS** across the Next.js web project, including platform administration, hospital administration, and later clinical and pharmacy screens. Keep shared primitives in `apps/web/components/ui` and reusable portal compositions in `apps/web/components`. Start with Sidebar, Breadcrumb, Button, Card, Table, Tabs, Field, Input, Select, Dialog, Sheet, Badge, Alert, and Skeleton. Use them for real interface needs such as navigation, forms, loading, and confirmation. [shadcn/ui theming](https://ui.shadcn.com/docs/theming)

Use shadcn/ui semantic CSS variables for brand colors, surfaces, text, sidebar, focus, and radius. Apply the hospital theme at its workspace layout so the same components pick up the correct colors throughout. Scope overlays such as dialogs and dropdown menus to the active theme as well. Keep the platform console on Medlify branding. Share semantic design tokens with the Expo patient app when its UI milestone begins, using React Native components for its native screens.

## Screens and permissions

| Role | Screen | Workflow |
| --- | --- | --- |
| Super Admin | Hospitals | Search and filter fictional hospitals. View their status, primary location, and workspace branding. Start a new workspace. |
| Super Admin | Create hospital | Enter profile, facility, contact, and workspace settings. Review the first Hospital Admin invitation. |
| Super Admin | Hospital workspace | Open Overview, Profile, Appearance, Admin Access, and Activity for the selected hospital. |
| Super Admin | Appearance | Edit brand assets, colors, and supported dashboard layout settings. Preview, save a draft, publish, and restore the default appearance. |
| Hospital Admin | Dashboard | See the hospital's branding and onboarding tasks, with navigation to hospital details, staff, and patient enrollment. |
| Hospital Admin | Hospital profile and access | View published hospital details and appearance. Preview staff and enrollment screens with fictional records. Branding edits belong to the Super Admin. |

Doctor and patient flows follow this milestone. The Super Admin's preview uses sample dashboard data and gives no access to patient charts. Platform and hospital routes use separate layouts, for example `/platform/hospitals` and `/hospital/[slug]/dashboard`. Route guards in the prototype demonstrate the expected role boundaries. Server-side role and tenant authorization will be required when connecting the UI to the Node.js API.

## Hospital profile fields

| Group | Fields |
| --- | --- |
| Identity | Hospital display name, legal name, facility type, workspace slug, optional registration reference, workspace status |
| Location | Country, primary address, city, postal code, time zone, and optional additional locations |
| Contacts | Public phone, public email, website, operating hours, and separate internal admin name and email |
| Regional settings | Default language and date/time display |
| Workspace setup | Standalone or integrated mode, onboarding status, and first Hospital Admin invitation status |
| Branding | Display name override, logo, compact mark, brand colors, and appearance preferences |

Require the display name, workspace slug, country, time zone, and first admin email during setup. Additional profile details can be completed after creation. Keep internal contact details inside authorized staff views. Treat integration mode and invitation status as UI states during this milestone.

## Appearance controls

- **Identity.** Set a logo and compact mark with a text or initials fallback. Preview both at sidebar and header sizes.
- **Colors.** Choose primary, secondary, accent, sidebar, and surface colors. Generate or validate readable foreground colors and focus indicators. Preserve shared error and warning meanings.
- **Layout.** Offer two dashboard presets, sidebar navigation or top navigation, plus compact or comfortable density. Both presets keep core navigation and actions accessible. Expose structured settings so each hospital uses the same maintained screens and features.
- **Preview and publish.** Preview the selected hospital dashboard on desktop and narrow screens. Save changes as a draft and keep the current published appearance visible to Hospital Admins until publication. Show the active version and publish time. Restore defaults as a new draft and preview before publishing.
- **Storage.** Prototype profile data and appearance revisions with fictional fixtures and browser-local updates. Model profiles and appearance revisions by organization ID so the future API can persist them in PostgreSQL. Use a development asset handler for mock uploads. Validate asset type and size when production uploads are introduced.

## Build sequence

1. **Foundation.** Configure shadcn/ui and Tailwind. Build the responsive portal shell, shared navigation, forms, and status states.
2. **Hospital management.** Build the Super Admin hospital list, create workspace form, hospital profile, and first-admin invitation preview.
3. **Appearance editor.** Build image and color controls, layout presets, preview, draft and publish actions, and reset to defaults.
4. **Hospital dashboard.** Apply the published theme and details across the workspace. Seed two fictional hospitals with distinct branding. Add staff and enrollment screen previews.
5. **Review.** Walk through creation, branding, publication, and workspace switching. Check keyboard navigation, focus visibility, text contrast, narrow layouts, missing logos, invalid fields, and loading and empty states.

## Completion criteria

- A Super Admin can create a fictional hospital and open its profile and appearance settings.
- A Super Admin can change the logo, colors, layout preset, and density, then preview and publish the result.
- A Hospital Admin sees the published appearance across that hospital's dashboard and can view the hospital profile. Drafts stay in the appearance editor.
- Switching between two hospitals shows each hospital's own details and theme. The platform console keeps Medlify branding.
- The same shadcn/ui components support both layout presets, with readable labels, visible keyboard focus, and accessible contrast.
- The demo works with fictional data. Production authentication, permanent storage, real invitations, and hospital integration belong to subsequent implementation milestones.
