import { projectsConfig } from "./projects.config.mjs";
import { fetchGitHubProjects } from "./githubProjects.mjs";

const elements = {
  grid: document.getElementById("projectsGrid"),
  status: document.getElementById("projectStatus"),
  emptyState: document.getElementById("emptyState"),
  search: document.getElementById("projectSearch"),
  sourceFilter: document.getElementById("projectSource"),
  refresh: document.getElementById("refreshProjects"),
  githubProfile: document.getElementById("githubProfileLink"),
};

function applySavedTheme() {
  try {
    document.documentElement.dataset.theme =
      localStorage.getItem("theme") === "dark" ? "dark" : "light";
  } catch {
    document.documentElement.dataset.theme = "light";
  }
}

function normalizeManualProject(project, index) {
  if (!project || !project.name || !project.href) return null;

  return {
    id: String(project.id || ("manual-" + (index + 1))),
    source: "manual",
    name: String(project.name),
    description: String(project.description || "Project page hosted on this site."),
    category: String(project.category || "Site project"),
    tags: Array.isArray(project.tags) ? project.tags.filter((tag) => typeof tag === "string") : [],
    href: String(project.href),
    repoUrl: typeof project.repoUrl === "string" ? project.repoUrl : "",
    demoUrl: typeof project.demoUrl === "string" ? project.demoUrl : "",
    updatedAt: "",
    featured: Boolean(project.featured),
  };
}

const manualProjects = projectsConfig.manualProjects
  .map(normalizeManualProject)
  .filter(Boolean);

let githubProjects = [];
let loading = false;
let loadError = "";

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function resolveSafeUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    const resolved = new URL(value, window.location.href);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return null;
    return {
      href: resolved.href,
      external: resolved.origin !== window.location.origin,
    };
  } catch {
    return null;
  }
}

function createActionLink(value, label) {
  const safeUrl = resolveSafeUrl(value);
  if (!safeUrl) return null;

  const link = createElement("a", "project-action", label);
  link.href = safeUrl.href;
  if (safeUrl.external) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  return link;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function createProjectCard(project) {
  const card = createElement("article", "project-card");
  if (project.featured) card.classList.add("project-card--featured");

  const topLine = createElement("div", "project-card__top");
  topLine.append(
    createElement(
      "span",
      "project-source project-source--" + project.source,
      project.source === "github" ? "GitHub repository" : "Site project",
    ),
    createElement("span", "project-category", project.category),
  );

  const title = createElement("h2", "project-card__title", project.name);
  const description = createElement("p", "project-card__description", project.description);
  const content = createElement("div", "project-card__content");
  content.append(title, description);

  const tags = createElement("div", "project-tags");
  project.tags.slice(0, 4).forEach((tag) => {
    tags.append(createElement("span", "project-tag", tag));
  });

  const dateLabel = formatDate(project.updatedAt);
  if (dateLabel) {
    const updated = createElement("time", "project-updated", "Updated " + dateLabel);
    updated.dateTime = project.updatedAt;
    content.append(updated);
  }

  const actions = createElement("div", "project-card__actions");
  const openLink = createActionLink(project.href, "Open project");
  const sourceLink = createActionLink(project.repoUrl, "Source code");
  const demoLink = createActionLink(project.demoUrl, "Live demo");
  [openLink, sourceLink, demoLink].filter(Boolean).forEach((link) => actions.append(link));

  card.append(topLine, content);
  if (tags.childElementCount > 0) card.append(tags);
  if (actions.childElementCount > 0) card.append(actions);

  return card;
}

function getVisibleProjects(projects) {
  const query = elements.search.value.trim().toLowerCase();
  const source = elements.sourceFilter.value;

  return projects.filter((project) => {
    if (source !== "all" && project.source !== source) return false;
    if (!query) return true;

    const searchable = [project.name, project.description, project.category, ...project.tags]
      .join(" ")
      .toLowerCase();
    return searchable.includes(query);
  });
}

function renderProjects() {
  const allProjects = [...githubProjects, ...manualProjects];
  const visibleProjects = getVisibleProjects(allProjects);

  elements.grid.replaceChildren(...visibleProjects.map(createProjectCard));
  elements.emptyState.hidden = visibleProjects.length > 0;

  if (visibleProjects.length === 0) {
    elements.emptyState.textContent = allProjects.length === 0
      ? "No projects are configured yet. Add one in scripts/projects.config.mjs or publish a public GitHub repository."
      : "No projects match this search or filter. Try changing your search or source filter.";
  }

  if (loading) {
    elements.status.textContent = "Loading public GitHub repositories…";
  } else if (loadError) {
    elements.status.textContent =
      "GitHub projects could not be loaded: " + loadError +
      " Showing " + manualProjects.length + " configured site projects.";
  } else {
    const githubCount = githubProjects.length;
    const manualCount = manualProjects.length;
    elements.status.textContent =
      allProjects.length + " projects · " + githubCount + " from GitHub · " +
      manualCount + " configured here";
  }

  elements.refresh.disabled = loading;
  elements.refresh.textContent = loading ? "Refreshing…" : "Refresh GitHub";
}

async function loadGitHubProjects() {
  loading = true;
  loadError = "";
  renderProjects();

  try {
    githubProjects = await fetchGitHubProjects(projectsConfig);
  } catch (error) {
    githubProjects = [];
    loadError = error instanceof Error ? error.message : "An unknown error occurred.";
  } finally {
    loading = false;
    renderProjects();
  }
}

applySavedTheme();
if (elements.githubProfile) {
  elements.githubProfile.href = "https://github.com/" + projectsConfig.github.owner;
}

elements.search.addEventListener("input", renderProjects);
elements.sourceFilter.addEventListener("change", renderProjects);
elements.refresh.addEventListener("click", loadGitHubProjects);

renderProjects();
loadGitHubProjects();
