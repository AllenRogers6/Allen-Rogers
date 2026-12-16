const DEFAULT_DESCRIPTION = "No description has been added to this repository yet.";

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeTags(...collections) {
  return [...new Set(
    collections
      .flatMap((collection) => Array.isArray(collection) ? collection : [])
      .map(normalizeText)
      .filter(Boolean),
  )];
}

/** Convert GitHub repository objects into the small shape used by the UI. */
export function normalizeGitHubRepositories(repositories, config = {}) {
  if (!Array.isArray(repositories)) {
    throw new TypeError("GitHub returned an unexpected repository response.");
  }

  const githubConfig = config.github ?? {};
  const owner = normalizeText(githubConfig.owner).toLowerCase();
  const excluded = new Set(
    (githubConfig.excludeRepositories ?? []).map((value) => normalizeText(value).toLowerCase()),
  );
  const overrides = config.repositoryOverrides ?? {};

  return repositories
    .filter((repository) => {
      if (!repository || typeof repository !== "object") return false;
      if (repository.private === true) return false;
      if (!githubConfig.includeForks && repository.fork) return false;
      if (!githubConfig.includeArchived && repository.archived) return false;
      if (!repository.name || !repository.html_url) return false;

      const repositoryOwner = normalizeText(
        repository.owner?.login ?? repository.full_name?.split("/")[0],
      ).toLowerCase();
      if (owner && repositoryOwner && repositoryOwner !== owner) return false;

      const fullName = normalizeText(repository.full_name).toLowerCase();
      const shortName = normalizeText(repository.name).toLowerCase();
      return !excluded.has(fullName) && !excluded.has(shortName);
    })
    .map((repository) => {
      const override = overrides[repository.name] ?? {};
      const fullName = normalizeText(repository.full_name) || (owner + "/" + repository.name);
      const description = normalizeText(override.description) ||
        normalizeText(repository.description) || DEFAULT_DESCRIPTION;

      return {
        id: "github:" + fullName.toLowerCase(),
        source: "github",
        name: normalizeText(override.title) || repository.name,
        description,
        category: normalizeText(override.category) ||
          normalizeText(repository.language) || "GitHub project",
        tags: normalizeTags(repository.topics, override.tags),
        repoUrl: repository.html_url,
        demoUrl: override.demoUrl ?? repository.homepage ?? "",
        updatedAt: repository.pushed_at ?? repository.updated_at ?? "",
        featured: Boolean(override.featured),
      };
    });
}

/** Fetch every page of public repositories without exposing a browser token. */
export async function fetchGitHubProjects(config, fetchImpl = globalThis.fetch) {
  const owner = normalizeText(config?.github?.owner);
  if (!/^[A-Za-z0-9-]+$/.test(owner)) {
    throw new Error("Set a valid GitHub username in scripts/projects.config.mjs.");
  }
  if (typeof fetchImpl !== "function") {
    throw new Error("This browser does not support fetching GitHub projects.");
  }

  const requestedPageSize = Number(config.github.perPage) || 100;
  const pageSize = Math.min(100, Math.max(1, Math.trunc(requestedPageSize)));
  const endpoint = new URL("https://api.github.com/users/" + encodeURIComponent(owner) + "/repos");
  endpoint.searchParams.set("type", "owner");
  endpoint.searchParams.set("sort", "updated");
  endpoint.searchParams.set("per_page", String(pageSize));

  const repositories = [];
  let page = 1;

  while (true) {
    endpoint.searchParams.set("page", String(page));
    const response = await fetchImpl(endpoint.toString(), {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const remaining = response.headers?.get?.("x-ratelimit-remaining");
      if (response.status === 403 && remaining === "0") {
        throw new Error("GitHub's public API rate limit has been reached. Try again later.");
      }
      throw new Error("GitHub returned HTTP " + response.status + ".");
    }

    const pageRepositories = await response.json();
    if (!Array.isArray(pageRepositories)) {
      throw new TypeError("GitHub returned an unexpected repository response.");
    }

    repositories.push(...pageRepositories);
    if (pageRepositories.length < pageSize) break;
    page += 1;
  }

  return normalizeGitHubRepositories(repositories, config);
}
