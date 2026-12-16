/**
 * Project catalog settings.
 *
 * Public repositories owned by the configured GitHub account are discovered
 * automatically. Use repositoryOverrides to improve their presentation and
 * manualProjects for projects that are not public GitHub repositories.
 */
export const projectsConfig = {
  github: {
    owner: "AllenRogers6",
    perPage: 100,
    includeForks: false,
    includeArchived: false,
    excludeRepositories: ["Allen-Rogers"],
  },

  repositoryOverrides: {
    // Example:
    // "repository-name": {
    //   title: "A clearer project title",
    //   description: "A short description for the project card.",
    //   category: "Developer tools",
    //   demoUrl: "https://example.com",
    //   tags: ["JavaScript", "Open source"],
    //   featured: true,
    // },
  },

  // Keep project pages hosted in this website here. Add another object to add
  // a card without changing the page markup or its rendering logic.
  manualProjects: [
    { id: "mock-lottery-ticket", name: "Mock-Lottery-Ticket", href: "mockLotLink.html" },
    { id: "gun-playing-game", name: "Gun-playing-game", href: "gunGame.html" },
    { id: "very-basic-calculator", name: "verybasiccalculator", href: "basicCalc.html" },
    { id: "simple-login-signup", name: "simple-login-signup-no-db-", href: "logInLink.html" },
    { id: "memory", name: "memory", href: "mem.html" },
    {
      id: "gun-playing-game-rewrite",
      name: "Gun-playing-game-Rewrite-temp-scrapped",
      href: "gunGame2.html",
    },
    {
      id: "model-interrupt-keyboards",
      name: "model-interrupt-for-keyboards",
      href: "intsKeyboard.html",
    },
    { id: "cobra-os", name: "cobraOS", href: "os.html" },
    { id: "primes", name: "primes", href: "prime.html" },
    { id: "ap-stats-review", name: "AP stats review", href: "apStatsReview.html" },
    { id: "okx", name: "okx", href: "okx.html" },
  ],
};
