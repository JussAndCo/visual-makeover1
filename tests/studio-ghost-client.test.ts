import { describe, it, expect, vi } from "vitest";
import {
  normalizeGhostUrl,
  buildAdminEndpoint,
  buildContentEndpoint,
  publishGhostCaseStudy,
  syncGhostSpecPage,
} from "../src/studio-ghost-client";
import type { GhostPostPayload, GhostPagePayload } from "../src/studio-ghost";

describe("Ghost Client API Suite", () => {
  describe("URL Normalization & Endpoints", () => {
    it("ensures https protocol and strips trailing slashes", () => {
      expect(normalizeGhostUrl("demo.ghost.io/")).toBe("https://demo.ghost.io");
      expect(normalizeGhostUrl("https://my-blog.com///")).toBe("https://my-blog.com");
      expect(normalizeGhostUrl("http://localhost:2368/")).toBe("http://localhost:2368");
    });

    it("constructs proper Admin API endpoints", () => {
      const postsUrl = buildAdminEndpoint("demo.ghost.io", "posts");
      expect(postsUrl).toBe("https://demo.ghost.io/ghost/api/admin/posts/?source=html");

      const pagesUrl = buildAdminEndpoint("demo.ghost.io", "pages");
      expect(pagesUrl).toBe("https://demo.ghost.io/ghost/api/admin/pages/?source=html");
    });

    it("constructs proper Content API endpoints", () => {
      const url = buildContentEndpoint("demo.ghost.io", "posts");
      expect(url).toBe("https://demo.ghost.io/ghost/api/content/posts/");
    });
  });

  describe("Publishing Case Study", () => {
    it("successfully creates a post on 201 response", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          posts: [
            {
              id: "post_123",
              url: "https://demo.ghost.io/case-study-test",
              slug: "case-study-test",
              status: "draft",
            },
          ],
        }),
      });

      const payload: GhostPostPayload = {
        title: "Atelier Studio Case Study",
        status: "draft",
        html: "<article>Test</article>",
        tags: ["case-study", "design-system"],
        custom_excerpt: "Summary excerpt",
      };

      const result = await publishGhostCaseStudy(
        { apiUrl: "demo.ghost.io" },
        payload,
        "mock-jwt-token",
        mockFetch as unknown as typeof fetch
      );

      expect(result.success).toBe(true);
      expect(result.id).toBe("post_123");
      expect(result.slug).toBe("case-study-test");
      expect(result.status).toBe("draft");

      expect(mockFetch).toHaveBeenCalledWith(
        "https://demo.ghost.io/ghost/api/admin/posts/?source=html",
        expect.objectContaining({
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Ghost mock-jwt-token",
          },
        })
      );
    });

    it("surfaces structured error message on non-200 failure", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        text: async () =>
          JSON.stringify({
            errors: [{ message: "Invalid Admin API Key token" }],
          }),
      });

      const payload: GhostPostPayload = {
        title: "Forbidden Case Study",
        status: "draft",
        html: "<p>Test</p>",
        tags: [],
      };

      const result = await publishGhostCaseStudy(
        { apiUrl: "demo.ghost.io" },
        payload,
        "bad-token",
        mockFetch as unknown as typeof fetch
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid Admin API Key token");
    });
  });

  describe("Syncing Spec Page", () => {
    it("successfully creates or updates spec page", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          pages: [
            {
              id: "page_456",
              url: "https://demo.ghost.io/specs",
              slug: "specs",
              status: "published",
            },
          ],
        }),
      });

      const payload: GhostPagePayload = {
        title: "Design System Specs",
        slug: "specs",
        status: "published",
        html: "<article>Specs</article>",
        tags: ["specs"],
      };

      const result = await syncGhostSpecPage(
        { apiUrl: "demo.ghost.io" },
        payload,
        "token",
        mockFetch as unknown as typeof fetch
      );

      expect(result.success).toBe(true);
      expect(result.id).toBe("page_456");
      expect(result.status).toBe("published");
    });
  });
});
