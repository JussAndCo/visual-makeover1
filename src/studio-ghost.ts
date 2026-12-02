/**
 * Ghost CMS Triple Integration Suite:
 * 1. Publish mockups, StoryEngine scene illustrations, and design brief as Ghost case study articles.
 * 2. Import featured imagery and tagged assets from Ghost publications as moodboard items.
 * 3. Sync design tokens, typography specifications, and storyboard shot plans to Ghost CMS pages.
 */
import type { Brief, Screen } from "./studio-schema";
import type { BoardItem, Tag } from "./studio-types";
import type { StoryboardSceneSpec } from "./studio-storyboard";

export interface GhostPostPayload {
  title: string;
  slug?: string;
  status: "draft" | "published";
  html: string;
  feature_image?: string;
  tags: string[];
  custom_excerpt?: string;
}

export interface GhostPagePayload {
  title: string;
  slug: string;
  status: "draft" | "published";
  html: string;
  tags: string[];
}

export interface GhostRawPost {
  id: string;
  title: string;
  slug: string;
  feature_image?: string | null;
  html?: string;
  custom_excerpt?: string | null;
  tags?: Array<{ id: string; name: string; slug: string }>;
  published_at?: string;
}

/**
 * 1. Publish case study post containing Design Brief, Screen Mockups, and StoryEngine Storyboards
 */
export function buildGhostCaseStudyPayload(params: {
  title: string;
  brief: Brief;
  screens: Screen[];
  storyboards?: StoryboardSceneSpec[];
  status?: "draft" | "published";
  tags?: string[];
}): GhostPostPayload {
  const status = params.status || "draft";
  const tags = Array.from(new Set(["case-study", "design-system", "storyboard", ...(params.tags || [])]));

  const paletteHtml = params.brief.palette
    .map(
      (p) => `
      <div style="display:inline-block; margin: 8px 12px 8px 0; text-align:center;">
        <div style="width: 52px; height: 52px; border-radius: 8px; background-color: ${p.hex}; border: 1px solid rgba(0,0,0,0.1); margin-bottom: 4px;"></div>
        <div style="font-size: 11px; font-weight: 600;">${p.name}</div>
        <div style="font-size: 10px; color: #666;">${p.hex}</div>
        <div style="font-size: 9px; text-transform: uppercase; color: #888;">${p.role}</div>
      </div>`
    )
    .join("");

  const screensHtml = params.screens
    .map(
      (s, idx) => `
      <div style="margin-bottom: 24px; padding: 16px; border: 1px solid #e5e7eb; border-radius: 12px; background: #fafafa;">
        <h4 style="margin: 0 0 6px 0;">Screen ${idx + 1}: ${s.title}</h4>
        <p style="margin: 0 0 8px 0; font-size: 13px; color: #555;">${s.caption}</p>
        <span style="font-size: 11px; padding: 2px 8px; border-radius: 9999px; background: #e0e7ff; color: #3730a3; text-transform: capitalize;">Kind: ${s.kind}</span>
      </div>`
    )
    .join("");

  const storyboardsHtml = (params.storyboards || [])
    .map(
      (sb) => `
      <div style="margin-bottom: 24px; padding: 16px; border: 1px solid #e0e7ff; border-radius: 12px; background: #f8fafc;">
        <h4 style="margin: 0 0 4px 0;">${sb.screenTitle} &mdash; ${sb.shotCommand} (${sb.lens})</h4>
        <div style="font-size: 12px; color: #4338ca; margin-bottom: 8px;">Camera Movement: ${sb.cameraMovement}</div>
        <p style="margin: 0; font-size: 12px; color: #334155; line-height: 1.5; font-style: italic;">${sb.prompt}</p>
      </div>`
    )
    .join("");

  const html = `
    <article>
      <h2>Design Direction</h2>
      <p>${params.brief.direction}</p>
      <hr />
      <h3>Color Palette</h3>
      <div>${paletteHtml}</div>
      <hr />
      <h3>Typography & Tone</h3>
      <p><strong>Heading Font:</strong> ${params.brief.typography.heading}</p>
      <p><strong>Body Font:</strong> ${params.brief.typography.body}</p>
      <p><strong>Rationale:</strong> ${params.brief.typography.reasoning}</p>
      <p><strong>Tone:</strong> ${params.brief.tone}</p>
      <hr />
      <h3>Planned Mobile Screens</h3>
      ${screensHtml}
      ${
        params.storyboards && params.storyboards.length > 0
          ? `<hr /><h3>StoryEngine Cinematic Storyboard Panels</h3>${storyboardsHtml}`
          : ""
      }
    </article>
  `.trim();

  return {
    title: params.title,
    status,
    html,
    tags,
    custom_excerpt: params.brief.direction.slice(0, 200),
  };
}

/**
 * 2. Import featured imagery and tagged assets from Ghost publications as moodboard items
 */
export function transformGhostPostToBoardItems(post: GhostRawPost): BoardItem[] {
  const items: BoardItem[] = [];

  const postTags: Tag[] = [];
  if (post.tags) {
    for (const t of post.tags) {
      const lower = t.name.toLowerCase();
      if (lower.includes("color") || lower.includes("palette")) postTags.push("color");
      if (lower.includes("type") || lower.includes("font")) postTags.push("typography");
      if (lower.includes("layout") || lower.includes("grid")) postTags.push("layout");
      if (lower.includes("mood") || lower.includes("vibe")) postTags.push("mood");
      if (lower.includes("photo") || lower.includes("image")) postTags.push("imagery");
      if (lower.includes("space") || lower.includes("spacing")) postTags.push("spacing");
    }
  }
  const resolvedTags: Tag[] = postTags.length > 0 ? Array.from(new Set(postTags)) : ["imagery", "mood"];

  if (post.feature_image) {
    items.push({
      id: `ghost-${post.id}-feature`,
      source: "upload",
      src: post.feature_image,
      name: `${post.title} (Featured)`,
      note: post.custom_excerpt || post.title,
      tags: resolvedTags,
    });
  }

  return items;
}

/**
 * 3. Sync design tokens and StoryEngine shots to a living Ghost CMS Page
 */
export function buildGhostBriefPagePayload(params: {
  slug: string;
  brief: Brief;
  storyboards?: StoryboardSceneSpec[];
}): GhostPagePayload {
  const paletteTable = params.brief.palette
    .map(
      (p) => `<tr><td><strong>${p.name}</strong></td><td><code>${p.hex}</code></td><td>${p.role}</td></tr>`
    )
    .join("");

  const html = `
    <article>
      <h1>Visual Design System & Storyboard Spec</h1>
      <p class="lead">${params.brief.direction}</p>
      
      <h2>Color Tokens</h2>
      <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%;">
        <thead><tr><th>Token</th><th>Hex</th><th>Role</th></tr></thead>
        <tbody>${paletteTable}</tbody>
      </table>

      <h2>Typography Hierarchy</h2>
      <ul>
        <li><strong>Heading:</strong> ${params.brief.typography.heading}</li>
        <li><strong>Body:</strong> ${params.brief.typography.body}</li>
        <li><strong>Typographic Reasoning:</strong> ${params.brief.typography.reasoning}</li>
      </ul>

      <h2>Brand Guardrails & Constraints</h2>
      <p><strong>Imagery:</strong> ${params.brief.imagery}</p>
      <p><strong>Layout:</strong> ${params.brief.layout}</p>
      <p><strong>Tone:</strong> ${params.brief.tone}</p>
      <p><strong>Strictly Avoid:</strong> ${params.brief.avoid.join(", ")}</p>

      ${
        params.storyboards && params.storyboards.length > 0
          ? `<h2>StoryEngine Scene Directives</h2>` +
            params.storyboards
              .map(
                (sb) =>
                  `<blockquote><strong>${sb.screenTitle} [${sb.shotCommand}]</strong>: ${sb.lens}, ${sb.cameraMovement}<br /><small>${sb.prompt}</small></blockquote>`
              )
              .join("")
          : ""
      }
    </article>
  `.trim();

  return {
    title: "Design Brief & Storyboard Specs",
    slug: params.slug,
    status: "published",
    html,
    tags: ["design-brief", "storyboards", "specs"],
  };
}
