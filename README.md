# Fine CV — Resume Builder

A full-featured resume builder web app: pick from 100+ templates, edit content in a
split-screen studio with a live A4 preview, customize every design detail, export a
real selectable-text PDF with embedded fonts, and share a private read-only link.
Everything is free and unlimited — unlimited resumes, all templates, PDF downloads,
and sharing included, with no paywalls or Pro tiers.

Built with **React 18 + TypeScript + Vite**, **Tailwind CSS**, **Supabase**
(auth + database), **Zustand**, **@dnd-kit**, and **@react-pdf/renderer**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Clone and install](#1-clone-and-install)
  - [2. Configure environment variables](#2-configure-environment-variables)
  - [3. Set up Supabase](#3-set-up-supabase)
  - [4. Run the app](#4-run-the-app)
- [Environment Variables](#environment-variables)
- [How It Works](#how-it-works)
- [Project Structure](#project-structure)
- [Data Model](#data-model)
- [Design System](#design-system)
- [Responsive Layout](#responsive-layout)
- [Scripts](#scripts)
- [Troubleshooting](#troubleshooting)

---

## Features

### Authentication
- Email + password sign-up/sign-in (with email confirmation), password reset flow
- **Google Sign-In** via Supabase OAuth
- **Idle session timeout**: after 60 minutes of inactivity (configurable) the user
  is automatically signed out — the Supabase refresh token is revoked server-side —
  and redirected to the login page with an explanation banner. Applies equally to
  password and Google sessions. Background token refreshes do *not* extend the
  session; only real activity (pointer, keyboard, touch, scroll) does.

### Resume Dashboard (`/resumes`)
- Card grid of all your resumes with live first-page thumbnails
- Create from a template, start blank, or import an existing resume
- Rename, duplicate, AI-translate (creates a translated copy), download PDF, delete
- Empty-state onboarding with the template picker inline

### Editor — Content tab (`/resume/:id/content`)
- Personal Details card: photo upload (auto-compressed), name, title, email,
  phone, address, and custom links (LinkedIn, GitHub, portfolio…)
- 20+ section types (Summary, Work Experience, Education, Skills, Languages,
  Certifications, Projects, Awards, Interests, Declaration, custom…) with
  type-specific entry editors and rich-text descriptions
- Drag-and-drop section reordering, per-section visibility toggle, custom
  headings and icons, add/remove entries and sections
- Every keystroke updates the live preview instantly and autosaves

### Editor — Customize tab (`/resume/:id/customization`)
- **Document settings**: resume language, date format (with live example), A4 / US Letter
- **Layout**: 1-column / 2-column / mixed, header position (top/left/right),
  heading-layout editor with draggable sections and **page breaks**, column-width
  sliders, entry structure (full-width/two-column), date position, subtitle placement
- **Typography**: base font size plus name/heading/entry offsets, line height,
  element spacing, margins — all with steppers
- **Section headings**: plain/underline/short-line/bar/dots styles, capitalization,
  icon styles (none/outline/filled)
- **Fonts**: 35 locally bundled font families (serif, sans, mono) used identically
  in the on-screen preview and the exported PDF
- **Colors**: single-color, multi-color, or image-background modes; 5 muted solid
  accent presets (Charcoal, Forest, Slate Navy, Burgundy, Warm Bronze) plus a
  custom color picker, with per-element accent targets (name, headings, icons…)
- **Header, Photo, Link styling, Footer** (page numbers, name/email footer)
- **Section customizations**: per-section design overrides
- Save any design as a reusable custom template; send product feedback

### Editor — AI Tools tab (`/resume/:id/ai-tools`)
All tools run **locally in the browser** — no external AI provider, nothing leaves
the device, and every button does something real:
- **Translate in one click** — duplicates the resume and localizes headings and
  proficiency labels (Spanish, French, German, Portuguese, Italian, Dutch, …);
  the original is untouched
- **Improve writing** — heuristic rewrites (filler removal, stronger verbs) with
  copy/apply-to-resume
- **Draft cover letter** — generates a tailored letter from your resume content;
  copy it or download as `.txt`
- **Generate summary** — builds a professional summary from your role/experience;
  apply to an existing Summary section or add a new one
- **Check spelling & grammar** — scans every field for repeated words, double
  spaces, punctuation slips, and common typos; fix individually or fix all

### Templates
- 108 templates (12 archetypes × 9 named variants) across Simple / Modern /
  Creative categories, with lightweight generated thumbnails
- Applying a template restyles the design while preserving your content

### Import Resume
Import an existing resume and have it parsed into editable sections:
- PDF (selectable-text extraction), DOCX, TXT / pasted text
- Scanned PDFs and images via on-device OCR (Tesseract.js)
- Review screen to fix fields, choose which sections to keep, and pick a template

### Download & Share
- **PDF export** via `@react-pdf/renderer`: true A4/Letter pages, selectable text,
  embedded fonts, page-number footer — generated entirely in the browser
- **Private share link**: enable sharing to get a unique URL, optionally show a
  download button to visitors; the public page is read-only and needs no account
- Everything autosaves to Supabase (debounced) with a `localStorage` draft backup
  for crash/offline recovery

### Look & Feel
- Flat, solid, zero-glow design system (see [Design System](#design-system))
- **Light mode** and **OLED dark mode** toggle, persisted per browser
- Fully responsive: split-screen studio on desktop, slim icon rail on tablets,
  single-column with an Editor | Preview switcher on mobile

---

## Tech Stack

| Area | Technology |
| --- | --- |
| Framework | React 18 + TypeScript + Vite 5 |
| Styling | Tailwind CSS 3, CSS-variable design tokens |
| Routing | react-router-dom 7 |
| State | Zustand (auth, resume editor, UI/theme/toasts) |
| Backend | Supabase (Postgres + Auth + RLS), `@supabase/supabase-js` |
| Drag & drop | `@dnd-kit` |
| PDF generation | `@react-pdf/renderer` |
| PDF/DOCX parsing | `pdfjs-dist`, `mammoth` |
| OCR | `tesseract.js` (on-device) |
| Icons / UI font | `lucide-react`, DM Sans (Fontsource) |
| Resume fonts | 35 Google Fonts families bundled locally as TTF in `public/fonts` |

---

## Getting Started

### Prerequisites

- **Node.js 18+** and npm
- A **Supabase** project (free tier is enough): [supabase.com](https://supabase.com)

### 1. Clone and install

```bash
git clone https://github.com/Rajesh2215043/FINE-CV.git
cd FINE-CV
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local   # on Windows: copy .env.example .env.local
```

Fill in `.env.local` (see [Environment Variables](#environment-variables)):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
VITE_SESSION_IDLE_TIMEOUT_MINUTES=60
```

> `.env` and `.env.local` are git-ignored — never commit real keys.

### 3. Set up Supabase

In your Supabase project, run this SQL in **SQL Editor** (Dashboard → SQL Editor):

```sql
-- Profiles (created alongside auth users)
create table if not exists public.profiles (
  id uuid primary key,
  email text,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Resumes: content and design are stored as JSONB documents
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  title text not null default 'Untitled Resume',
  template_id text not null default 'classic-clear',
  content jsonb not null default '{}'::jsonb,
  design jsonb not null default '{}'::jsonb,
  share_enabled boolean not null default false,
  share_token uuid not null unique default gen_random_uuid(),
  share_show_download boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- User-saved custom templates
create table if not exists public.custom_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null,
  template_id text not null,
  design jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Product feedback messages
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid(),
  message text not null,
  created_at timestamptz not null default now()
);

-- Row Level Security: users only see their own rows
alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.custom_templates enable row level security;
alter table public.feedback enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own resumes" on public.resumes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own templates" on public.custom_templates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own feedback" on public.feedback
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Public read for shared resumes (only when sharing is enabled).
-- SECURITY DEFINER so anonymous visitors can fetch a shared resume by token
-- without opening up the whole table.
create or replace function public.get_shared_resume(p_token uuid)
returns table (
  id uuid, title text, template_id text, content jsonb, design jsonb,
  share_show_download boolean, updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select r.id, r.title, r.template_id, r.content, r.design,
         r.share_show_download, r.updated_at
  from public.resumes r
  where r.share_token = p_token and r.share_enabled = true
$$;
```

Then configure **Auth** (Dashboard → Authentication):

1. **URL Configuration → Redirect URLs**, add:
   - `http://localhost:5173/auth/callback`
   - `http://localhost:5173/reset-password`
   - (plus your production equivalents when deploying)
2. **Providers → Email**: enabled (turn off "Confirm email" only if you want
   instant sign-up during development).
3. **Providers → Google** (optional): create an OAuth client in
   [Google Cloud Console](https://console.cloud.google.com/apis/credentials),
   paste its Client ID/Secret into Supabase, and add
   `https://<your-project-ref>.supabase.co/auth/v1/callback` as an authorized
   redirect URI in Google's console.

### 4. Run the app

```bash
npm run dev
```

Open http://localhost:5173 — you'll be sent to the login page. Create an account
(email/password or Google) and start building.

Production build:

```bash
npm run build     # type-checks (tsc -b) and builds to dist/
npm run preview   # serve the production build locally
```

---

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | — | Supabase project URL (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Yes | — | Supabase anonymous/public key (safe to expose; RLS protects data) |
| `VITE_SESSION_IDLE_TIMEOUT_MINUTES` | No | `60` | Minutes of inactivity before auto sign-out (e.g. `120` for 2 hours; minimum 1) |

Without `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` the app renders but auth
and data calls fail with a "Supabase is not configured" error.

---

## How It Works

**One source of truth for rendering.** A resume is two JSON documents:
`content` (personal details, links, sections with entries) and `design`
(everything visual: fonts, sizes, spacing, colors, layout, section order).
The on-screen preview (`ResumePreview`), the dashboard thumbnails, and the PDF
export (`PdfResume`) are all pure renderers of `(content, design)` — so what
you see is byte-for-byte what you download.

**Autosave.** Editing happens in the Zustand resume store. Each change writes a
localStorage draft immediately (`flowcv:draft:<id>`) and debounces (~900 ms) a
save to Supabase; the draft is cleared once the save succeeds. A save-status pill
in the editor header shows *Saving… / All changes saved / Couldn't save (Retry)*.

**Normalization.** Rows read back from Supabase are merged over the current
defaults (`mergeDeep(blankDefaults(), saved)`), so older or partial documents
load safely as new design fields are added.

**Routing**
| Path | Page | Auth |
| --- | --- | --- |
| `/` | Public landing page when signed out; `/resumes` when signed in | — |
| `/login`, `/signup`, `/forgot-password`, `/reset-password` | Auth pages | Public |
| `/auth/callback` | OAuth callback (Google) | Public |
| `/resumes` | Dashboard | Required |
| `/resume/:id/content` | Editor — Content | Required |
| `/resume/:id/customization` | Editor — Customize | Required |
| `/resume/:id/ai-tools` | Editor — AI Tools | Required |
| `/resume/:shareId` | Public shared resume (read-only) | Public |

Note a share link uses the resume's `share_token` UUID at `/resume/:shareId`. Editors use `/resume/:id/content`, `/resume/:id/customization`, or `/resume/:id/ai-tools`; there is no protected bare `/resume/:id` editor route.

**Idle timeout.** `src/lib/idleSession.ts` records genuine activity
(pointer/keyboard/touch/scroll) in `localStorage`, shared across tabs. Fresh
sign-ins (`SIGNED_IN`) restart the clock; restored sessions resume from the
stored timestamp, so token refreshes and browser restarts never extend it.
On expiry the app signs out through Supabase (revoking the refresh token) and
redirects to `/login?reason=timeout`, which shows an explanatory banner.

**Import pipeline.** Files are parsed locally — PDF text via pdf.js, DOCX via
mammoth, images/scanned PDFs via Tesseract OCR (or paste raw text) — then a
heuristic parser splits the text into personal details and sections for review
before creating the resume.

**AI tools** are intentionally offline heuristics (`src/lib/aiTools.ts`,
`src/lib/translate.ts`): they run instantly, cost nothing, and keep resume
content on the user's device.

---

## Project Structure

```
.
├── index.html                 # App entry shell
├── package.json               # Dependencies + scripts
├── tailwind.config.js         # Design tokens mapped to CSS variables
├── vite.config.ts             # Dev server (port 5173, strict)
├── public/
│   ├── favicon.svg
│   └── fonts/                 # 70 local TTF files (35 families × 400/700)
├── scripts/
│   └── fetch-fonts.mjs        # Regenerates public/fonts + src/fonts.css
└── src/
    ├── main.tsx               # React bootstrap
    ├── App.tsx                # Router, auth guards, session bootstrap
    ├── index.css              # Theme variables (light/OLED), components, responsive studio layout
    ├── fonts.css              # @font-face rules for bundled fonts (generated)
    ├── types.ts               # Resume / Design / Content data model
    ├── lib/
    │   ├── supabase.ts        # Supabase client
    │   ├── api.ts             # CRUD, sharing RPC, normalization
    │   ├── idleSession.ts     # Idle-timeout watcher
    │   ├── defaults.ts        # Blank/populated defaults, section catalog, swatches
    │   ├── templates.ts       # 108-template catalog
    │   ├── renderModel.ts     # Page sizing / pagination model
    │   ├── ResumePreview.tsx  # HTML live preview renderer (+ thumbnails)
    │   ├── pdf.tsx            # @react-pdf renderer for downloads
    │   ├── sectionOps.ts      # Section/entry mutation helpers
    │   ├── importResume.ts    # PDF/DOCX/image/text import parsing
    │   ├── aiTools.ts         # Writing improvement, summary, cover letter, grammar
    │   ├── translate.ts       # Offline resume translation (copy-based)
    │   ├── fonts.ts           # Font catalog helpers
    │   └── utils.ts           # uuid, date formatting, image compression, etc.
    ├── store/
    │   ├── authStore.ts       # Session state + idle-expiry wiring
    │   ├── resumeStore.ts     # Editor state, autosave, CRUD actions
    │   └── uiStore.ts         # Theme (light/OLED) + toasts
    ├── components/
    │   ├── ui.tsx             # Modal, Toggle/TickBox, Checkbox, Segmented, Accordion, Stepper…
    │   ├── modals.tsx         # Preview, Download, Share, Create-template, Feedback, Translate…
    │   ├── TemplatePicker.tsx # Template grid + lightweight SVG thumbnails
    │   ├── ImportResumeModal.tsx
    │   ├── PreviewCanvas.tsx  # Fit-to-width scaled preview
    │   ├── Sidebar.tsx        # Editor rail + user menu + theme toggle
    │   ├── SidebarShell.tsx   # Dashboard shell
    │   ├── Brand.tsx / icons.tsx
    └── pages/
        ├── AuthPages.tsx      # Login, sign-up, reset, OAuth callback
        ├── Dashboard.tsx      # /resumes
        ├── Editor.tsx         # Editor shell (switcher, save status, modals)
        ├── SharedResumePage.tsx
        └── editor/
            ├── ContentTab.tsx
            ├── CustomizeTab.tsx
            └── AiToolsTab.tsx
```

---

## Data Model

A resume row stores two JSONB documents (types in `src/types.ts`):

- **`content: ResumeContent`** — `personal` (name, title, contact, photo, links)
  and `sections[]`, each with `type`, title/icon, visibility, column assignment,
  and `entries[]` (title, subtitle, location, dates, description, level, URL…).
  Section display order lives in the design (`design.sectionOrder`) and is kept
  in sync by `sectionOps` helpers.
- **`design: Design`** — page format/size, fonts, font-size offsets, line-height
  and spacing, margins, columns and column widths, header/photo/footer options,
  heading styles, color mode + accent targets, section order (including
  `pagebreak:<id>` tokens), and per-section customizations.

IDs and share tokens are UUIDs (the DB columns are `uuid`).

---

## Design System

Flat, solid, zero-glow — Linear/Notion-style workspace, no gradients, shadows,
or blur effects in the app chrome. All colors are CSS variables swapped by
`[data-theme]` on `<html>`; Tailwind color names (`canvas`, `panel`, `line`,
`ink`, `muted`, `accent`, …) map to those variables.

| Token | Light | OLED Dark |
| --- | --- | --- |
| Canvas | `#F7F7F5` | `#000000` |
| Panels | `#FFFFFF` | `#0E0E10` |
| Hover fill | `#EFEFEA` | `#18181B` |
| Borders (1px) | `#E4E3DE` | `#242427` |
| Text | `#18181B` | `#F4F4F5` |
| Secondary text | `#6B6B73` | `#8E8E93` |
| Primary button | `#18181B` on `#FFFFFF` | `#F4F4F5` on `#09090B` |

The resume sheet itself is always flat pure white with dark ink and a barely
visible 1px border, in both themes. Checkboxes/toggles are minimal
rounded-square "tick straps" with sharp checkmarks; all transitions are a
single `150ms ease-out` — no bouncing or scaling. Resume accent presets are
limited to five muted solids: Charcoal `#18181B`, Forest `#1F4D3D`,
Slate Navy `#1E293B`, Burgundy `#5B2333`, Warm Bronze `#6B4F3B`
(custom hex is still allowed via the color picker).

---

## Responsive Layout

Defined with CSS media queries in `src/index.css` (studio classes):

- **≥ 1024px** — full split-screen studio: nav rail + editor pane + live preview.
- **768–1023px** — slim 68px icon rail (labels hidden), editor reflows above the preview.
- **< 768px** — single column, slim top nav with horizontal tab strip, fixed
  bottom **Editor | Preview** segmented switcher, fit-to-width auto-scaled
  preview, ≥42px touch targets, zero horizontal overflow.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server at http://localhost:5173 |
| `npm run build` | Type-check (`tsc -b`) and production-build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `node scripts/fetch-fonts.mjs` | Re-download the 35 font families as real TTFs into `public/fonts` and regenerate `src/fonts.css` + `src/fontCatalog.json`. The fonts are committed, so this is only needed if you change the catalog. |

---

## Troubleshooting

- **"Supabase is not configured"** — `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`
  missing in `.env.local`; restart `npm run dev` after changing env files.
- **Port 5173 already in use** — another Vite instance is running; stop it or
  change the port in `vite.config.ts`.
- **Google sign-in loops or errors with redirect mismatch** — ensure
  `http://localhost:5173/auth/callback` is in Supabase **Redirect URLs** and
  `https://<ref>.supabase.co/auth/v1/callback` is an authorized redirect in the
  Google OAuth client.
- **RLS / permission errors on save** — re-run the SQL above (tables + policies),
  and confirm you're signed in; data rows are owner-only.
- **Shared link shows "not available"** — sharing must be enabled for that
  resume (Share modal → *Enable sharing*); the public page reads through the
  `get_shared_resume` RPC, which only returns enabled shares.
- **Fonts look wrong in preview/PDF** — fonts must be real TrueType files;
  `scripts/fetch-fonts.mjs` validates the `0x00010000` TTF magic and fails
  loudly otherwise (older versions of the script accidentally saved EOT data).
- **Idle timeout feels too aggressive/short** — set
  `VITE_SESSION_IDLE_TIMEOUT_MINUTES` (e.g. `120`) in `.env.local` and restart.

---

## Notes

- Sample/demo data uses a fictional persona (Alex Morgan, `example.com`) — no
  real personal data is bundled.
- There are no tests in this repo; verify changes with `npm run build` and a
  manual pass through auth → dashboard → editor → download/share.
- No license file is included; all rights reserved by default.
