(() => {
  "use strict";

  const copyableCommands = document.querySelectorAll(".site-card a:not([href])");

  copyableCommands.forEach((command) => {
    command.addEventListener("click", async () => {
      const text = command.textContent.trim();
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        alert(`Copied: "${text}"`);
      } catch (error) {
        console.error("Failed to copy command:", error);
        alert("Unable to copy this command. Check clipboard permissions.");
      }
    });
  });

  const backToTop = document.getElementById("goBackToTop");
  if (backToTop) {
    const updateVisibility = () => {
      backToTop.style.display = window.scrollY > 200 ? "block" : "none";
    };
    window.addEventListener("scroll", updateVisibility, { passive: true });
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    updateVisibility();
  }
})();
