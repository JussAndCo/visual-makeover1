/**
 * Ghost CMS Admin & Content API Client
 * Facilitates publishing design briefs, screen mockups, and StoryEngine storyboards
 * as Case Study posts or synchronized design system spec pages.
 */
import type { GhostPostPayload, GhostPagePayload, GhostRawPost } from "./studio-ghost";

export interface GhostClientConfig {
  apiUrl: string;
  adminApiKey?: string;
  contentApiKey?: string;
}

export interface GhostPublishResult {
  success: boolean;
  id?: string;
  url?: string;
  slug?: string;
  status?: string;
  error?: string;
}

export class GhostApiError extends Error {
  statusCode: number;
  details?: unknown;

  constructor(message: string, statusCode: number, details?: unknown) {
    super(message);
    this.name = "GhostApiError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Format base Ghost API URL ensuring proper protocol and no trailing slash
 */
export function normalizeGhostUrl(url: string): string {
  let clean = url.trim();
  if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
    clean = `https://${clean}`;
  }
  return clean.replace(/\/+$/, "");
}

/**
 * Build Ghost Admin API endpoint
 */
export function buildAdminEndpoint(baseUrl: string, resource: "posts" | "pages"): string {
  const base = normalizeGhostUrl(baseUrl);
  return `${base}/ghost/api/admin/${resource}/?source=html`;
}

/**
 * Build Ghost Content API endpoint
 */
export function buildContentEndpoint(baseUrl: string, resource: "posts"): string {
  const base = normalizeGhostUrl(baseUrl);
  return `${base}/ghost/api/content/${resource}/`;
}

/**
 * Publishes a Case Study Post to Ghost
 */
export async function publishGhostCaseStudy(
  config: GhostClientConfig,
  payload: GhostPostPayload,
  authToken: string,
  fetchFn: typeof fetch = fetch
): Promise<GhostPublishResult> {
  const url = buildAdminEndpoint(config.apiUrl, "posts");

  const body = JSON.stringify({
    posts: [
      {
        title: payload.title,
        slug: payload.slug,
        status: payload.status,
        html: payload.html,
        feature_image: payload.feature_image,
        tags: payload.tags.map((name) => ({ name })),
        custom_excerpt: payload.custom_excerpt,
      },
    ],
  });

  try {
    const res = await fetchFn(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Ghost ${authToken}`,
      },
      body,
    });

    if (!res.ok) {
      const errorText = await res.text();
      let message = `Ghost API returned status ${res.status}`;
      try {
        const parsed = JSON.parse(errorText);
        if (parsed.errors && parsed.errors.length > 0) {
          message = parsed.errors[0].message || message;
        }
      } catch {
        // Fall back to plain text
      }
      return { success: false, error: message };
    }

    const data = (await res.json()) as { posts: Array<{ id: string; url: string; slug: string; status: string }> };
    const created = data.posts?.[0];

    return {
      success: true,
      id: created?.id,
      url: created?.url,
      slug: created?.slug,
      status: created?.status,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error connecting to Ghost API",
    };
  }
}

/**
 * Publishes or synchronizes a Design System & Storyboard Spec Page to Ghost
 */
export async function syncGhostSpecPage(
  config: GhostClientConfig,
  payload: GhostPagePayload,
  authToken: string,
  fetchFn: typeof fetch = fetch
): Promise<GhostPublishResult> {
  const url = buildAdminEndpoint(config.apiUrl, "pages");

  const body = JSON.stringify({
    pages: [
      {
        title: payload.title,
        slug: payload.slug,
        status: payload.status,
        html: payload.html,
        tags: payload.tags.map((name) => ({ name })),
      },
    ],
  });

  try {
    const res = await fetchFn(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Ghost ${authToken}`,
      },
      body,
    });

    if (!res.ok) {
      const errorText = await res.text();
      return { success: false, error: `Ghost API returned status ${res.status}: ${errorText}` };
    }

    const data = (await res.json()) as { pages: Array<{ id: string; url: string; slug: string; status: string }> };
    const created = data.pages?.[0];

    return {
      success: true,
      id: created?.id,
      url: created?.url,
      slug: created?.slug,
      status: created?.status,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error syncing page to Ghost",
    };
  }
}
