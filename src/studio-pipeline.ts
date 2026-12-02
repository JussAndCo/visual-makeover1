/**
 * Studio Pipeline: Phases 1 to 3 Orchestrator
 * Phase 1: Moodboard Ingestion & Validation
 * Phase 2: Design Brief Consent & Generation Contract
 * Phase 3: App Specifications, Audience & Staleness Tracking
 */
import { BriefSchema, type Brief } from "./studio-schema";
import type { BoardItem, AppSpec, Tag } from "./studio-types";
import { fingerprint } from "./studio-fingerprint";

export const MIN_BOARD_ITEMS = 3;
export const RECOMMENDED_BOARD_ITEMS = 8;

export interface MoodboardValidationResult {
  valid: boolean;
  itemCount: number;
  duplicateCount: number;
  errors: string[];
}

/**
 * Phase 1: Validate moodboard items (minimum threshold and deduplication)
 */
export function validateMoodboard(items: BoardItem[]): MoodboardValidationResult {
  const errors: string[] = [];
  const hashes = new Set<string>();
  let duplicateCount = 0;

  for (const item of items) {
    if (item.contentHash) {
      if (hashes.has(item.contentHash)) {
        duplicateCount++;
      } else {
        hashes.add(item.contentHash);
      }
    }
  }

  if (items.length < MIN_BOARD_ITEMS) {
    errors.push(`Mood board requires at least ${MIN_BOARD_ITEMS} images to proceed (currently has ${items.length}).`);
  }

  if (duplicateCount > 0) {
    errors.push(`Detected ${duplicateCount} duplicate image(s) on the board.`);
  }

  return {
    valid: errors.length === 0,
    itemCount: items.length,
    duplicateCount,
    errors,
  };
}

/**
 * Phase 2: Prepare Brief generation payload with truthful consent enforcement
 */
export interface BriefPayloadContext {
  mode: "vision" | "metadata-only";
  annotations: Array<{ name: string; note: string; tags: Tag[] }>;
  imageSources: string[];
  consentEnforced: boolean;
}

export function prepareBriefPayload(params: {
  const { items, userConsentForVision } = params;

  const annotations = items.map((item) => ({
    name: item.name,
    note: item.note || "",
    tags: item.tags,
  }));

  // Preserve images locally unless user gave explicit consent to transmit them to vision AI
  if (!userConsentForVision) {
    return {
      mode: "metadata-only",
      annotations,
      imageSources: [],
      consentEnforced: true,
    };
  }

  const imageSources = items
    .filter((item) => item.src && item.src.length > 0)
    .map((item) => item.src);

  return {
    mode: "vision",
    annotations,
    imageSources,
    consentEnforced: true,
  };
}

/**
 * Phase 2: Render design brief to standardized Markdown
 */
export function renderBriefMarkdown(brief: Brief): string {
  const paletteTable = brief.palette
    .map((p) => `| ${p.name} | \`${p.hex}\` | ${p.role} |`)
    .join("\n");

  const avoidList = brief.avoid.map((item) => `- ${item}`).join("\n");

  return `# Visual Design Brief

## Direction
${brief.direction}

## Color Palette
| Token | Hex | Role |
| :--- | :--- | :--- |
${paletteTable}

## Typography & Hierarchy
- **Heading**: ${brief.typography.heading}
- **Body**: ${brief.typography.body}
- **Rationale**: ${brief.typography.reasoning}

## Aesthetic Guardrails
- **Imagery**: ${brief.imagery}
- **Layout**: ${brief.layout}
- **Tone**: ${brief.tone}

## Strictly Avoid
${avoidList}
`.trim();
}

/**
 * Phase 3: Validate App Specifications
 */
export interface AppSpecValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateAppSpec(spec: AppSpec): AppSpecValidationResult {
  const errors: string[] = [];

  if (!spec.description || spec.description.trim().length === 0) {
    errors.push("App description is required.");
  } else if (spec.description.trim().length < 5) {
    errors.push("App description must be at least 5 characters long.");
  }

  if (!Array.isArray(spec.features) || spec.features.length === 0) {
    errors.push("At least one core feature is recommended (suggested 3 to 6).");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Phase 1-3 Dependency & Fingerprint Tracker
 */
export interface StudioStateFingerprint {
  moodboardHash: string;
  briefHash: string;
  appSpecHash: string;
}

export function computeStudioFingerprints(state: {
  items: BoardItem[];
  brief: Brief | null;
  appSpec: AppSpec;
}): StudioStateFingerprint {
  const moodboardHash = fingerprint(state.items);
  const briefHash = state.brief ? fingerprint(state.brief) : "";
  const appSpecHash = fingerprint(state.appSpec);

  return {
    moodboardHash,
    briefHash,
    appSpecHash,
  };
}
