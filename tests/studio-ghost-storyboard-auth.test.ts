import { describe, it, expect } from "vitest";
import {
  STORY_SHOTS,
  getStoryShot,
  buildStoryboardPrompt,
  generateStoryboardBatch,
  buildStoryboardManifest,
} from "../src/studio-storyboard";
import {
  buildGhostCaseStudyPayload,
  transformGhostPostToBoardItems,
  buildGhostBriefPagePayload,
  GhostRawPost,
} from "../src/studio-ghost";
import {
  ADMIN_EMAIL,
  isFounderEmail,
  resolveUserRole,
  validateAuthCredentials,
  requireStudioAuth,
  SUPPORTED_OAUTH_PROVIDERS,
} from "../src/studio-auth";
import type { Brief, Screen } from "../src/studio-schema";

const mockBrief: Brief = {
  direction: "Sophisticated editorial minimalism with high-contrast warm stone accents.",
  palette: [
    { role: "primary", hex: "#1F2937", name: "Charcoal" },
    { role: "secondary", hex: "#4B5563", name: "Muted Slate" },
    { role: "accent", hex: "#D97706", name: "Amber" },
    { role: "background", hex: "#FDFBF7", name: "Warm Cream" },
    { role: "text", hex: "#111827", name: "Ink" },
    { role: "surface", hex: "#FFFFFF", name: "Card Surface" },
  ],
  typography: {
    heading: "Playfair Display",
    body: "Inter",
    reasoning: "Expressive editorial serif headings paired with clean, highly readable grotesque sans.",
  },
  imagery: "Authentic documentary photography with natural window lighting.",
  layout: "Generous whitespace, 16px base grid, floating translucent cards.",
  tone: "Calm, precise, and authoritative.",
  avoid: ["generic gradients", "distorted hands", "skeuomorphic textures"],
};

const mockScreens: Screen[] = [
  {
    id: "screen-onboarding",
    title: "Welcome to Atelier",
    kind: "onboarding",
    caption: "First-time persona opening the design studio",
    blocks: [
      {
        kind: "hero",
        title: "Craft with precision",
        eyebrow: "Atelier Studio",
        tone: "primary",
      },
      { kind: "button", label: "Get Started", variant: "primary" },
    ],
  },
  {
    id: "screen-home",
    title: "Project Overview",
    kind: "home",
    caption: "Daily overview and active mood boards",
    blocks: [
      { kind: "header", title: "Active Canvases" },
      { kind: "cards", items: [{ title: "Autumn Makeover", tone: "accent" }] },
    ],
  },
  {
    id: "screen-feature",
    title: "Color Matcher",
    kind: "feature",
    caption: "Direct finger tap to extract palette tones",
    blocks: [
      { kind: "chips", items: ["Charcoal", "Warm Cream", "Amber"] },
      { kind: "button", label: "Extract Palette", variant: "primary" },
    ],
  },
  {
    id: "screen-detail",
    title: "Export Specs",
    kind: "detail",
    caption: "Completed design tokens export view",
    blocks: [{ kind: "text", body: "Tokens successfully synced to Ghost and GitHub." }],
  },
];

describe("StoryEngine Storyboard Pipeline", () => {
  it("maps each screen kind to exact StoryEngine shot directives", () => {
    expect(getStoryShot("onboarding").command).toBe("/establish");
    expect(getStoryShot("onboarding").lens).toContain("24mm");
    expect(getStoryShot("home").command).toBe("/dollyin");
    expect(getStoryShot("feature").command).toBe("/insert");
    expect(getStoryShot("feature").lens).toContain("85mm");
    expect(getStoryShot("detail").command).toBe("/reaction");
    expect(getStoryShot("unknown").command).toBe("/dollyin");
  });

  it("builds 16:9 cinematic storyboard prompts incorporating palette, typography, and guardrails", () => {
    const spec = buildStoryboardPrompt({
      screen: mockScreens[0],
      brief: mockBrief,
      moodboardTags: ["color", "layout"],
      audience: ["WCAG 2.2 AA", "Low Vision"],
    });

    expect(spec.aspectRatio).toBe("16:9");
    expect(spec.shotCommand).toBe("/establish");
    expect(spec.prompt).toContain("Cinematic storyboard illustration, 16:9 widescreen composition");
    expect(spec.prompt).toContain("#D97706");
    expect(spec.prompt).toContain("Playfair Display");
    expect(spec.prompt).toContain("Low Vision");
    expect(spec.prompt).toContain("generic gradients");
  });
  it("generates full storyboard batches and documentation manifests", () => {
    const batch = generateStoryboardBatch({
      screens: mockScreens,
      brief: mockBrief,
      moodboardTags: ["color", "layout"],
    });

    expect(batch.length).toBe(mockScreens.length);
    expect(batch[0].shotCommand).toBe("/establish");
    expect(batch[1].shotCommand).toBe("/dollyin");
    expect(batch[2].shotCommand).toBe("/insert");
    expect(batch[3].shotCommand).toBe("/reaction");

    const manifest = buildStoryboardManifest({
      scenes: batch,
      brief: mockBrief,
    });

    expect(manifest).toContain("# StoryEngine Cinematic Storyboard Manifest");
    expect(manifest).toContain("Scene 1: Welcome to Atelier");
    expect(manifest).toContain("`/establish`");
    expect(manifest).toContain("`/dollyin`");
  });
});

describe("Ghost CMS Triple Integration", () => {
  it("builds a rich Ghost case study post payload with brief, mockups, and storyboards", () => {
    const storyboards = mockScreens.map((screen) =>
      buildStoryboardPrompt({ screen, brief: mockBrief })
    );

    const payload = buildGhostCaseStudyPayload({
      title: "Visual Makeover Atelier Case Study",
      brief: mockBrief,
      screens: mockScreens,
      storyboards,
      status: "draft",
      tags: ["editorial", "v1"],
    });

    expect(payload.title).toBe("Visual Makeover Atelier Case Study");
    expect(payload.status).toBe("draft");
    expect(payload.tags).toContain("case-study");
    expect(payload.tags).toContain("storyboard");
    expect(payload.html).toContain("Playfair Display");
    expect(payload.html).toContain("/establish");
    expect(payload.html).toContain("Screen 1: Welcome to Atelier");
    expect(payload.custom_excerpt).toBeDefined();
  });

  it("transforms Ghost publication posts into valid moodboard items with resolved tags", () => {
    const rawPost: GhostRawPost = {
      id: "ghost_abc123",
      title: "Nordic Minimalist Architecture",
      slug: "nordic-architecture",
      feature_image: "https://images.unsplash.com/photo-minimal-nordic.jpg",
      custom_excerpt: "Natural timber, soft stone, and balanced white space.",
      tags: [
        { id: "t1", name: "Color Palette", slug: "color" },
        { id: "t2", name: "Photography", slug: "imagery" },
      ],
    };

    const boardItems = transformGhostPostToBoardItems(rawPost);
    expect(boardItems).toHaveLength(1);
    expect(boardItems[0].id).toBe("ghost-ghost_abc123-feature");
    expect(boardItems[0].src).toBe(rawPost.feature_image);
    expect(boardItems[0].tags).toContain("color");
    expect(boardItems[0].tags).toContain("imagery");
    expect(boardItems[0].note).toBe(rawPost.custom_excerpt);
  });

  it("builds a living Ghost CMS Page payload for brief and storyboard specs", () => {
    const storyboards = [buildStoryboardPrompt({ screen: mockScreens[0], brief: mockBrief })];
    const pagePayload = buildGhostBriefPagePayload({
      slug: "brand-design-brief",
      brief: mockBrief,
      storyboards,
    });

    expect(pagePayload.title).toBe("Design Brief & Storyboard Specs");
    expect(pagePayload.slug).toBe("brand-design-brief");
    expect(pagePayload.status).toBe("published");
    expect(pagePayload.html).toContain("Visual Design System & Storyboard Spec");
    expect(payload.html).toContain("#1F2937");
    expect(pagePayload.html).toContain("StoryEngine Scene Directives");
  });
});

describe("Studio Auth & Admin Governance", () => {
  it("identifies Founder admin email case-insensitively and with trimming", () => {
    expect(isFounderEmail(ADMIN_EMAIL)).toBe(true);
    expect(isFounderEmail("  FOUNDER@jussco.company  ")).toBe(true);
    expect(isFounderEmail("someone.else@jussco.company")).toBe(false);
    expect(isFounderEmail(null)).toBe(false);
  });

  it("resolves confirmed founder to admin, unconfirmed to user, and guest to guest", () => {
    expect(
      resolveUserRole({
        id: "usr_1",
        email: "founder@jussco.company",
        emailConfirmed: true,
      })
    ).toBe("admin");

    expect(
      resolveUserRole({
        id: "usr_2",
        email: "founder@jussco.company",
        emailConfirmed: false,
      })
    ).toBe("user");

    expect(
      resolveUserRole({
        id: "usr_3",
        email: "designer@example.com",
        emailConfirmed: true,
      })
    ).toBe("user");

    expect(resolveUserRole(null)).toBe("guest");
    expect(resolveUserRole({ role: "guest" })).toBe("guest");
  });

  it("validates credentials accurately according to security constraints", () => {
    const invalidEmail = validateAuthCredentials({ email: "not-an-email", password: "secretPassword" });
    expect(invalidEmail.valid).toBe(false);
    expect(invalidEmail.errors.email).toBeDefined();
    const shortPassword = validateAuthCredentials({
      email: "valid@jussco.company",
      password: "short",
      isSignUp: true,
    });
    expect(shortPassword.valid).toBe(false);
    expect(shortPassword.errors.password).toBeDefined();
    const validCreds = validateAuthCredentials({
      email: "founder@jussco.company",
      password: "strongPassword123!",
      isSignUp: true,
    });
    expect(validCreds.valid).toBe(true);
    expect(validCreds.errors).toEqual({});
  });

  it("enforces studio authentication gate requiring sign in or sign up", () => {
    const unauthedNull = requireStudioAuth(null);
    expect(unauthedNull.allowed).toBe(false);
    expect(unauthedNull.redirectTo).toBe("/auth");

    const guestSession = requireStudioAuth({ role: "guest" });
    expect(guestSession.allowed).toBe(false);
    expect(guestSession.redirectTo).toBe("/auth");

    const validMember = requireStudioAuth({
      id: "usr_member",
      email: "designer@atelier.co",
      emailConfirmed: true,
      role: "user",
    });
    expect(validMember.allowed).toBe(true);
    expect(validMember.redirectTo).toBeUndefined();

    const founderAdmin = requireStudioAuth({
      id: "usr_founder",
      email: "founder@jussco.company",
      emailConfirmed: true,
      role: "admin",
    });
    expect(founderAdmin.allowed).toBe(true);
    expect(founderAdmin.redirectTo).toBeUndefined();
  });

  it("registers supported OAuth providers including Lovable", () => {
    const providerIds = SUPPORTED_OAUTH_PROVIDERS.map((p) => p.id);
    expect(providerIds).toContain("google");
    expect(providerIds).toContain("apple");
    expect(providerIds).toContain("lovable");
  });
});
