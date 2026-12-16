import test from "node:test";
import assert from "node:assert/strict";
import {
  fetchGitHubProjects,
  normalizeGitHubRepositories,
} from "../scripts/githubProjects.mjs";

const config = {
  github: {
    owner: "AllenRogers6",
    perPage: 100,
    includeForks: false,
    includeArchived: false,
    excludeRepositories: ["Allen-Rogers"],
  },
  repositoryOverrides: {
    maxer: {
      title: "Maxer",
      description: "A local-first job search application.",
      category: "Desktop application",
      demoUrl: "https://example.com/maxer",
      tags: ["Svelte", "Desktop"],
      featured: true,
    },
  },
};

function repository(overrides = {}) {
  return {
    id: 1,
    name: "maxer",
    full_name: "AllenRogers6/maxer",
    owner: { login: "AllenRogers6" },
    description: "Original repository description",
    html_url: "https://github.com/AllenRogers6/maxer",
    homepage: "",
    language: "JavaScript",
    topics: ["svelte", "desktop"],
    pushed_at: "2026-11-01T12:00:00Z",
    fork: false,
    archived: false,
    private: false,
    ...overrides,
  };
}

test("filters private, forked, archived, excluded, and other-owner repositories", () => {
  const projects = normalizeGitHubRepositories([
    repository(),
    repository({ name: "Allen-Rogers", full_name: "AllenRogers6/Allen-Rogers" }),
    repository({ name: "private-project", private: true }),
    repository({ name: "forked-project", fork: true }),
    repository({ name: "archived-project", archived: true }),
    repository({
      name: "another-user-project",
      full_name: "someone-else/another-user-project",
      owner: { login: "someone-else" },
    }),
  ], config);

  assert.deepEqual(projects.map((project) => project.name), ["Maxer"]);
});

test("applies repository overrides and merges tags without duplicates", () => {
  const [project] = normalizeGitHubRepositories([
    repository({ topics: ["svelte", "web"] }),
  ], config);

  assert.equal(project.name, "Maxer");
  assert.equal(project.description, "A local-first job search application.");
  assert.equal(project.category, "Desktop application");
  assert.equal(project.demoUrl, "https://example.com/maxer");
  assert.equal(project.featured, true);
  assert.deepEqual(project.tags, ["svelte", "web", "Svelte", "Desktop"]);
});

test("fetches the configured account's public repositories with bounded page size", async () => {
  let requestedUrl = "";
  let requestOptions = null;
  const response = {
    ok: true,
    json: async () => [repository()],
  };

  const projects = await fetchGitHubProjects(
    { ...config, github: { ...config.github, perPage: 500 } },
    async (url, options) => {
      requestedUrl = url;
      requestOptions = options;
      return response;
    },
  );

  const endpoint = new URL(requestedUrl);
  assert.equal(endpoint.pathname, "/users/AllenRogers6/repos");
  assert.equal(endpoint.searchParams.get("type"), "owner");
  assert.equal(endpoint.searchParams.get("sort"), "updated");
  assert.equal(endpoint.searchParams.get("per_page"), "100");
  assert.equal(endpoint.searchParams.get("page"), "1");
  assert.equal(requestOptions.headers.Accept, "application/vnd.github+json");
  assert.equal(projects.length, 1);
});

test("loads additional repository pages when the account has more than one page", async () => {
  const requestedPages = [];
  const projects = await fetchGitHubProjects(
    { ...config, github: { ...config.github, perPage: 2 } },
    async (url) => {
      const page = Number(new URL(url).searchParams.get("page"));
      requestedPages.push(page);
      const results = page === 1
        ? [
            repository({ name: "first-project", full_name: "AllenRogers6/first-project" }),
            repository({ name: "second-project", full_name: "AllenRogers6/second-project" }),
          ]
        : [repository({ name: "third-project", full_name: "AllenRogers6/third-project" })];
      return { ok: true, json: async () => results };
    },
  );

  assert.deepEqual(requestedPages, [1, 2]);
  assert.equal(projects.length, 3);
});

test("reports GitHub rate limiting with a useful message", async () => {
  await assert.rejects(
    () => fetchGitHubProjects(config, async () => ({
      ok: false,
      status: 403,
      headers: { get: () => "0" },
    })),
    /rate limit has been reached/i,
  );
});

test("rejects invalid usernames before making a request", async () => {
  let requested = false;
  await assert.rejects(
    () => fetchGitHubProjects({ github: { owner: "invalid/name" } }, async () => {
      requested = true;
      return { ok: true, json: async () => [] };
    }),
    /valid GitHub username/i,
  );
  assert.equal(requested, false);
});
