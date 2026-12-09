const siteMenu = document.querySelector(".floating-menu");
const menuTrigger = siteMenu.querySelector("summary");

document.addEventListener("click", (event) => {
  if (siteMenu.open && !siteMenu.contains(event.target)) {
    siteMenu.open = false;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !siteMenu.open) {
    return;
  }

  const focusWasInside = siteMenu.contains(document.activeElement);
  siteMenu.open = false;
  if (focusWasInside) {
    menuTrigger.focus();
  }
});
