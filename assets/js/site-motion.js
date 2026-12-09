if ("IntersectionObserver" in window && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  const reveal = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect, rootBounds } of entries) {
      if (!isIntersecting) {
        continue;
      }

      reveal.unobserve(target);
      // Skip items already well inside the viewport, including after large scroll jumps.
      if (rootBounds && boundingClientRect.top >= rootBounds.bottom - 88) {
        target.classList.add("motion-reveal");
      }
    }
  }, { rootMargin: "0px 0px 18px" });

  const items = document.querySelectorAll(
    ".resume-section > h2, .skill-card, .research-entry, .portfolio-section > h2, .project-card, .note-list > li",
  );
  items.forEach((item) => reveal.observe(item));
}
