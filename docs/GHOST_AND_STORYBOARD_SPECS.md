# Ghost CMS, StoryEngine Storyboards & Auth Governance Architecture

## 1. Triple Ghost Integration Architecture

### A. Mockups & Storyboard Case Study Publisher
- **Endpoint**: `/ghost/api/admin/posts/?source=html`
- **Client**: `src/studio-ghost-client.ts` (`publishGhostCaseStudy`)
- **Payload**: `src/studio-ghost.ts` (`buildGhostCaseStudyPayload`)
- **Output**: Generates full-fidelity Case Study posts containing:
  - Design Brief direction & token metadata
  - HTML palette swatches with hex, roles, and contrast targets
  - Rendered mobile screen mockup sections with block annotations
  - 16:9 StoryEngine cinematic shot panels
  - Automatic tags: `case-study`, `design-system`, `storyboard`
  - Configurable publication status (`draft` or `published`)

### B. Moodboard Inspiration Importer
- **Endpoint**: `/ghost/api/content/posts/`
- **Client**: `src/studio-ghost-client.ts` (`buildContentEndpoint`)
- **Transformer**: `src/studio-ghost.ts` (`transformGhostPostToBoardItems`)
- **Ingest Flow**:
  - Pulls featured photography and inline media from Ghost publications and newsletters
  - Extracts and normalizes semantic tags (`color`, `typography`, `layout`, `mood`, `imagery`, `spacing`)
  - Generates byte-validated `BoardItem` objects for the Step 1 Moodboard dropzone
  - Enforces duplicate rejection via SHA-256 / FNV-1a content hashes

### C. Living Design Brief & Storyboard Spec CMS Page
- **Endpoint**: `/ghost/api/admin/pages/?source=html`
- **Client**: `src/studio-ghost-client.ts` (`syncGhostSpecPage`)
- **Payload**: `src/studio-ghost.ts` (`buildGhostBriefPagePayload`)
- **Output**: Maintains a synchronized CMS Page containing:
  - Color token specifications table
  - Typography pairing and hierarchy reasoning
  - Brand guardrails and avoid list
  - StoryEngine shot grammar directives (`/establish`, `/dollyin`, `/insert`, `/reaction`)

---

## 2. StoryEngine Cinematic Shot Grammar

| Screen Kind | Shot Directive | Lens | Camera Movement | Directing Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Onboarding** | `/establish` | 24mm wide | Static camera | Establish user in their real-world environment as they open the app |
| **Home / Feed** | `/dollyin` | 50mm medium | Slow dolly in toward phone | Draw focus to their daily overview and project list |
| **Key Feature** | `/insert` | 85mm macro | Static with micro-drift | Focus tightly on hand ergonomics and core interaction |
| **Detail / Settings** | `/reaction` | 50mm medium close-up | Subtle push in | Capture user satisfaction and confidence after task completion |

### Batch Pipeline & Exporter
- **Batch Generator**: `generateStoryboardBatch(params)` in `src/studio-storyboard.ts` processes all active screens against the brief.
- **Export Manifest**: `buildStoryboardManifest(params)` formats Markdown manifests for ZIP bundles and technical documentation.

---

## 3. Auth & Role Governance

- **Designated Founder Admin**: `founder@jussco.company`
- **Elevation Trigger**: Account confirmation of `founder@jussco.company` automatically assigns `admin` role in `public.user_roles`
- **Default User Role**: All other authenticated users default to `user` role
- **Guest Bypass**: Fully supported zero-friction in-memory access allowing moodboard creation, brief synthesis, and screen mockups without mandatory login
- **Supported Social Sign-In**: Google OAuth and Apple Sign-In
