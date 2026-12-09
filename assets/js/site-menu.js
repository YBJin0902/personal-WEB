const siteMenu = document.querySelector(".floating-menu");
const menuTrigger = siteMenu.querySelector("summary");
const menuPanel = siteMenu.querySelector(".floating-panel");
const positionKey = "ybjin.floatingMenuPosition";
const edgeSpace = 8;
const dragThreshold = 6;

let position = readPosition();
let gesture = null;
let suppressClick = false;

function readPosition() {
  try {
    const saved = JSON.parse(localStorage.getItem(positionKey));
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) {
      return { x: clamp(saved.x, 0, 1), y: clamp(saved.y, 0, 1) };
    }
  } catch {
    // Storage may be unavailable in private or local-file previews.
  }
  return null;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function viewportSize() {
  const viewport = document.documentElement;
  return {
    width: viewport.clientWidth,
    height: Math.min(viewport.clientHeight, window.innerHeight),
  };
}

function dragArea() {
  const viewport = viewportSize();
  return {
    x: Math.max(0, viewport.width - menuTrigger.offsetWidth - 2 * edgeSpace),
    y: Math.max(0, viewport.height - menuTrigger.offsetHeight - 2 * edgeSpace),
  };
}

function placeTrigger() {
  if (!position) {
    return;
  }
  const area = dragArea();
  siteMenu.style.left = `${edgeSpace + position.x * area.x}px`;
  siteMenu.style.top = `${edgeSpace + position.y * area.y}px`;
  siteMenu.style.right = "auto";
  siteMenu.style.bottom = "auto";
}

function fitPanel() {
  if (!siteMenu.open) {
    return;
  }
  const viewport = viewportSize();
  const trigger = menuTrigger.getBoundingClientRect();
  const above = trigger.top;
  const below = viewport.height - trigger.bottom;
  siteMenu.toggleAttribute("data-opens-down", below > above);
  menuPanel.style.maxHeight = `calc(${Math.max(above, below) - edgeSpace}px - var(--panel-gap))`;

  const panelWidth = menuPanel.offsetWidth;
  const maxLeft = Math.max(edgeSpace, viewport.width - panelWidth - edgeSpace);
  const left = clamp(trigger.right - panelWidth, edgeSpace, maxLeft);
  menuPanel.style.left = `${left - trigger.left}px`;
  menuPanel.style.right = "auto";
}

menuTrigger.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) {
    return;
  }
  const trigger = menuTrigger.getBoundingClientRect();
  suppressClick = false;
  gesture = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    left: trigger.left,
    top: trigger.top,
    moved: false,
  };
  menuTrigger.setPointerCapture(event.pointerId);
});

menuTrigger.addEventListener("pointermove", (event) => {
  if (gesture?.pointerId !== event.pointerId) {
    return;
  }
  const dx = event.clientX - gesture.startX;
  const dy = event.clientY - gesture.startY;
  if (!gesture.moved && Math.hypot(dx, dy) < dragThreshold) {
    return;
  }
  gesture.moved = true;
  siteMenu.open = false;
  const area = dragArea();
  position = {
    x: area.x ? clamp((gesture.left + dx - edgeSpace) / area.x, 0, 1) : 0,
    y: area.y ? clamp((gesture.top + dy - edgeSpace) / area.y, 0, 1) : 0,
  };
  placeTrigger();
});

function finishDrag(event) {
  if (gesture?.pointerId !== event.pointerId) {
    return;
  }
  suppressClick = gesture.moved;
  gesture = null;
  if (suppressClick) {
    try {
      localStorage.setItem(positionKey, JSON.stringify(position));
    } catch {
      // Dragging still works for the current page without storage.
    }
  }
}

menuTrigger.addEventListener("pointerup", finishDrag);
menuTrigger.addEventListener("pointercancel", finishDrag);
menuTrigger.addEventListener("lostpointercapture", finishDrag);
menuTrigger.addEventListener("click", (event) => {
  if (suppressClick && event.detail > 0) {
    event.preventDefault();
    suppressClick = false;
  }
});

siteMenu.addEventListener("toggle", fitPanel);
window.addEventListener("resize", () => {
  placeTrigger();
  fitPanel();
});
placeTrigger();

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
