if ("IntersectionObserver" in window && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("motion-reveal");
        reveal.unobserve(entry.target);
      }
    }
  }, { rootMargin: "0px 0px -24px" });

  const items = document.querySelectorAll(
    ".resume-section > h2, .skill-card, .research-entry, .portfolio-section > h2, .project-card, .note-list > li",
  );
  items.forEach((item) => reveal.observe(item));
}
