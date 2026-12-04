# Studio Integration: Moodboard to Mockups & Visual Makeover

This integration bridges the **Moodboard to Mockups Studio** with the **Visual Makeover** evidence-first architecture in `JussAndCo/visual-makeover1`. All contract implementations and synchronization are read and written directly to this repository.

## 1. Authentication Gate & Access Model

- **Mandatory Gating:** All four studio phases (Mood Board `/`, Design Brief `/brief`, Your App `/app`, and Mockups `/mockups`) require an authenticated session.
- **Entry Gate (`/auth`):** Unauthenticated visitors are intercepted at the root boundary and redirected directly to `/auth` (Welcome, sign-in, and sign-up).
- **Supported Providers:** Google OAuth, Apple OAuth, Lovable OAuth, and standard email/password authentication with password-reset capabilities.
- **Founder Governance:** `founder@jussco.company` confirmed accounts automatically resolve to the `admin` role; other confirmed members resolve to `user`. Guest mode without authentication is prohibited from entering the studio.
- **Session Isolation:** Authenticated sessions maintain in-memory working state during design workflows without persisting client drafts to browser storage or tracking telemetry.

## 2. Trust Model & Evidence Pipeline

- **Evidence Ingestion:** Browser captures generated via the Opera MCP adapter (`tab_content`, `screenshot`, `go_to_page`) can be directly imported into the studio's Step 1 (Mood Board) with validated byte signatures and SHA-256 hashes.
- **Consent Gate:** In full alignment with Visual Makeover's 4-layer trust model (Identity -> Notice -> Grant -> Receipt), uploaded images and captured tabs require affirmative user consent before being downscaled and sent to vision AI models.
- **Fail-Closed Fallback:** When image consent is absent or vision models are unavailable, the studio falls back gracefully to annotation-only synthesis without fabricating visual claims.

## 3. Four-Step Design Workflow

1. **Mood Board (`/`):** Multi-file ingestion (PNG, JPEG, WebP) up to 10MB, 24 curated SVG templates, masonry layout, notes, and tags (requires >= 3 references to proceed).
2. **Design Brief (`/brief`):** Strict Zod schema validation producing 2–3 sentence art direction, 5–6 color swatches with semantic roles, and Google Font pairings.
3. **Your App (`/app`):** Core elevator pitch, 3–8 interactive feature specifications, and WCAG 2.2 AA accessibility profiles.
4. **Mockups & Storyboards (`/mockups`):** Feature-aware phone screen plans rendered using trusted React components (whitelisted tokens, no raw AI code execution) with client-side PNG ZIP export and Markdown brief downloads. Includes StoryEngine cinematic storyboard scene generation mapped to shot grammar directives (`/establish`, `/dollyin`, `/insert`, `/reaction`).

## 4. Triple Integration: Ghost CMS & StoryEngine

- **Ghost CMS:** Generates case study draft posts, moodboard visual imports, and living documentation pages for visual design systems.
- **StoryEngine:** 16:9 cinematic storyboard generator utilizing prompt templates with color tokens, typography rules, lens specifications, and scene camera commands.
- **Direct Repository Sync:** All specs, type definitions, schemas, and test suites are read and written directly to `JussAndCo/visual-makeover1`.
