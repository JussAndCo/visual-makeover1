import { describe, it, expect } from "vitest";
import {
  validateMoodboard,
  prepareBriefPayload,
  renderBriefMarkdown,
  validateAppSpec,
  computeStudioFingerprints,
  MIN_BOARD_ITEMS,
} from "../src/studio-pipeline";
import type { BoardItem, AppSpec } from "../src/studio-types";
import type { Brief } from "../src/studio-schema";

const mockBrief: Brief = {
  direction: "Refined editorial minimalism with high-contrast warm stone accents.",
  palette: [
    { role: "primary", hex: "#1F2937", name: "Charcoal" },
    { role: "secondary", hex: "#4B5563", name: "Muted Slate" },
    { role: "accent", hex: "#D97706", name: "Amber" },
    { role: "background", hex: "#FDFFF7", name: "Warm Cream" },
    { role: "text", hex: "#111827", name: "Ink" },
    { role: "surface", hex: "#FFFFFF", name: "Card Surface" },
  ],
  typography: {
    heading: "Playfair Display",
    body: "Inter",
    reasoning: "Expressive editorial serif paired with clean readable grotesque sans.",
  },
  imagery: "Documentary photography with natural lighting.",
  layout: "Generous whitespace with translucent cards.",
  tone: "Calm, precise, and authoritative.",
  avoid: ["generic gradients", "distorted hands"],
};

const createMockItem = (id: string, hash?: string): BoardItem => ({
  id,
  source: "upload",
  src: `blob:http://localhost:8080/${id}`,
  name: `Image ${id}`,
  note: `Inspiration note for ${id}`,
  tags: ["color", "layout"],
  contentHash: hash || `hash-${id}`,
});

describe("Studio Pipeline: Phases 1 to 3", () => {
  describe("Phase 1: Moodboard Ingestion & Deduplication", () => {
    it("fails validation if fewer than MIN_BOARD_ITEMS images are provided", () => {
      const items = [createMockItem("1"), createMockItem("2")];
      const result = validateMoodboard(items);
      expect(result.valid).toBe(false);
      expect(result.itemCount).toBe(2);
      expect(result.errors[0]).toContain(`at least ${MIN_BOARD_ITEMS} images`);
    });

    it("passes validation with MIN_BOARD_ITEMS or more distinct images", () => {
      const items = [createMockItem("1"), createMockItem("2"), createMockItem("3")];
      const result = validateMoodboard(items);
      expect(result.valid).toBe(true);
      expect(result.duplicateCount).toBe(0);
    });

    it("detects and rejects duplicate image content hashes", () => {
      const items = [
        createMockItem("1", "duplicate-hash"),
        createMockItem("2", "duplicate-hash"),
        createMockItem("3", "unique-hash"),
      ];
      const result = validateMoodboard(items);
      expect(result.valid).toBe(false);
      expect(result.duplicateCount).toBe(1);
      expect(result.errors.some((e) => e.includes("duplicate"))).toBe(true);
    });
  });

  describe("Phase 2: Brief Consent & Markdown Synthesis", () => {
    it("excludes image sources when vision AI consent is withheld", () => {
      const items = [createMockItem("1"), createMockItem("2"), createMockItem("3")];
      const payload = prepareBriefPayload({ items, userConsentForVision: false });
      expect(payload.mode).toBe("metadata-only");
      expect(payload.imageSources).toEqual([]);
      expect(payload.annotations.length).toBe(3);
      expect(payload.consentEnforced).toBe(true);
    });

    it("includes image sources when vision AI consent is explicitly granted", () => {
      const items = [createMockItem("1"), createMockItem("2"), createMockItem("3")];
      const payload = prepareBriefPayload({ items, userConsentForVision: true });
      expect(payload.mode).toBe("vision");
      expect(payload.imageSources.length).toBe(3);
      expect(payload.consentEnforced).toBe(true);
    });

    it("renders valid structured Markdown containing design tokens", () => {
      const md = renderBriefMarkdown(mockBrief);
      expect(md).toContain("# Visual Design Brief");
      expect(md).toContain("## Color Palette");
      expect(md).toContain("| Charcoal | `#1F2937` | primary |");
      expect(md).toContain("Playfair Display");
      expect(md).toContain("generic gradients");
    });
  });

  describe("Phase 3: App Specifications & Staleness Tracking", () => {
    it("validates app description requirements", () => {
      const emptySpec: AppSpec = { description: "", features: ["Search"] };
      expect(validateAppSpec(emptySpec).valid).toBe(false);

      const validSpec: AppSpec = {
        description: "Mobile interior design curation atelier",
        features: ["Palette extractor", "Spatial scanner"],
      };
      expect(validateAppSpec(validSpec).valid).toBe(true);
    });

    it("detects fingerprint mutations to flag stale dependent assets", () => {
      const items = [createMockItem("1"), createMockItem("2"), createMockItem("3")];
      const spec: AppSpec = { description: "Atelier App", features: ["Curation"] };

      const fp1 = computeStudioFingerprints({ items, brief: mockBrief, appSpec: spec });

      // Change an item note
      const modifiedItems = [
        { ...items[0], note: "Updated artistic note" },
        items[1],
        items[2],
      ];
      const fp2 = computeStudioFingerprints({ items: modifiedItems, brief: mockBrief, appSpec: spec });

      expect(fp1.moodboardHash).not.toBe(fp2.moodboardHash);
      expect(fp1.briefHash).toBe(fp2.briefHash);
      expect(fp1.appSpecHash).toBe(fp2.appSpecHash);
    });
  });
});
