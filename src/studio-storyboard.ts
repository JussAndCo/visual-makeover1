/**
 * StoryEngine Cinematic Shot Grammar & Storyboard Scene Pipeline
 * Maps UI screens and design briefs into visually grounded 16:9 scene specifications.
 */
import type { Brief, Screen } from "./studio-schema";
import type { Tag } from "./studio-types";

export const STORY_SHOTS = {
  onboarding: {
    command: "/establish",
    name: "Establishing shot",
    lens: "24mm wide",
    move: "static camera",
    purpose: "show the person and their real-world setting as they first open the app",
  },
  home: {
    command: "/dollyin",
    name: "Dolly in",
    lens: "50mm medium",
    move: "slow dolly in toward the phone",
    purpose: "draw attention to their daily overview",
  },
  feature: {
    command: "/insert",
    name: "Insert",
    lens: "85mm macro close-up",
    move: "static with micro drift",
    purpose: "focus on the hand and the key interaction",
  },
  detail: {
    command: "/reaction",
    name: "Reaction",
    lens: "50mm medium close-up",
    move: "subtle push in",
    purpose: "capture their reaction after getting what they needed",
  },
  settings: {
    command: "/reaction",
    name: "Reaction",
    lens: "50mm medium close-up",
    move: "subtle push in",
    purpose: "show calm confidence while they adjust things",
  },
} as const;

export type StoryShotKind = keyof typeof STORY_SHOTS;

export interface StoryboardSceneSpec {
  screenId: string;
  screenTitle: string;
  kind: StoryShotKind;
  shotCommand: string;
  lens: string;
  cameraMovement: string;
  prompt: string;
  aspectRatio: "16:9";
}

export function getStoryShot(kind: string) {
  return STORY_SHOTS[(kind in STORY_SHOTS ? kind : "home") as StoryShotKind];
}

export function buildStoryboardPrompt(params: {
  screen: Screen;
  brief: Brief;
  moodboardTags?: Tag[];
  audience?: string[];
}): StoryboardSceneSpec {
  const shot = getStoryShot(params.screen.kind);
  const paletteNotes = params.brief.palette
    .map((p) => `${p.role}: ${p.hex} (${p.name})`)
    .join(", ");
  const tags = (params.moodboardTags || []).join(", ") || "clean, modern, accessible";
  const audienceContext =
    (params.audience || []).length > 0
      ? `Designed with accessibility accommodations for: ${params.audience?.join(", ")}.`
      : "";

  const prompt = [
    `Cinematic storyboard illustration, 16:9 widescreen composition.`,
    `Camera directive: ${shot.command} (${shot.lens}, ${shot.move}). Directing intent: ${shot.purpose}.`,
    `Subject: A user interacting with an authentic mobile phone displaying the screen "${params.screen.title}" (${params.screen.caption}).`,
    `Art direction & mood: ${params.brief.direction}. Aesthetic tags: ${tags}.`,
    `Color palette strictly grounded in: ${paletteNotes}. Background environment illuminated by ambient light matching ${
      params.brief.palette.find((p) => p.role === "background")?.hex || "#FFFFFF"
    }.`,
    `Typography & feel: ${params.brief.typography.heading} headings with ${params.brief.typography.body} text personality. Tone: ${params.brief.tone}.`,
    `Avoid: ${params.brief.avoid.join(", ")}. Never render floating abstract tech elements or distorted hands.`,
    audienceContext,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    screenId: params.screen.id,
    screenTitle: params.screen.title,
    kind: (params.screen.kind in STORY_SHOTS ? params.screen.kind : "home") as StoryShotKind,
    shotCommand: shot.command,
    lens: shot.lens,
    cameraMovement: shot.move,
    prompt,
    aspectRatio: "16:9",
  };
}

/**
 * Generate a complete storyboard scene batch across all screen mockups
 */
export function generateStoryboardBatch(params: {
  screens: Screen[];
  brief: Brief;
  moodboardTags?: Tag[];
  audience?: string[];
}): StoryboardSceneSpec[] {
  return params.screens.map((screen) =>
    buildStoryboardPrompt({
      screen,
      brief: params.brief,
      moodboardTags: params.moodboardTags,
      audience: params.audience,
    })
  );
}

/**
 * Build storyboard manifest Markdown for documentation and ZIP packages
 */
export function buildStoryboardManifest(params: {
  scenes: StoryboardSceneSpec[];
  brief: Brief;
}): string {
  const sceneItems = params.scenes
    .map(
      (s, idx) => `### Scene ${idx + 1}: ${s.screenTitle}
- **Camera Shot**: \`${s.shotCommand}\` (${s.lens}, ${s.cameraMovement})
- **Aspect Ratio**: ${s.aspectRatio}
- **Prompt Directive**:
> ${s.prompt}
`
    )
    .join("\n");

  return `# StoryEngine Cinematic Storyboard Manifest

## Design System Grounding
- **Direction**: ${params.brief.direction}
- **Tone**: ${params.brief.tone}
- **Avoid**: ${params.brief.avoid.join(", ")}

---

## Storyboard Sequences
${sceneItems}
`.trim();
}
