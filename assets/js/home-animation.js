const introDuration = 4600;
const burstDuration = 1550;
const minimumFrameInterval = 15;
const scrollIdleDelay = 120;
const turn = Math.PI * 2;
const stage = document.querySelector(".chip-visual");

async function startAnimation() {
  const canvas = stage.querySelector("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) {
    return;
  }

  const THREE = await import("./vendor/three-r187.js");
  mountScene(THREE, canvas, context);
}

function buildChip(THREE) {
  const assembly = new THREE.Group();
  const substrate = new THREE.Group();
  const core = new THREE.Group();
  core.position.y = 0.24;
  assembly.add(substrate, core);
  const base = new THREE.MeshStandardMaterial({ color: 0x11382f, roughness: 0.65 });
  const surface = new THREE.MeshStandardMaterial({ color: 0x124838, roughness: 0.46, metalness: 0.18 });
  const packageMaterial = new THREE.MeshStandardMaterial({ color: 0x102528, roughness: 0.38 });
  const die = new THREE.MeshStandardMaterial({ color: 0x1e826c, roughness: 0.26, metalness: 0.3 });
  const contacts = new THREE.MeshStandardMaterial({ color: 0xe7c876, metalness: 0.35, roughness: 0.38 });
  const platedEdge = new THREE.MeshBasicMaterial({ color: 0x409180 });
  const coreLight = new THREE.MeshBasicMaterial({ color: 0x72ffce });
  const traceMaterial = new THREE.LineBasicMaterial({ color: 0x48b59a });
  const signalMaterial = new THREE.MeshBasicMaterial({ color: 0xb6ffdc });
  const haloMaterial = new THREE.MeshBasicMaterial({
    color: 0x3cffb8,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  function addBox(parent, size, position, material) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    box.position.set(...position);
    parent.add(box);
  }

  addBox(substrate, [3.02, 0.14, 3.02], [0, -0.2, 0], base);
  addBox(substrate, [3.07, 0.024, 3.07], [0, -0.13, 0], platedEdge);
  addBox(assembly, [3.28, 0.12, 3.28], [0, -0.06, 0], base);
  addBox(assembly, [3.23, 0.025, 3.23], [0, 0, 0], surface);
  addBox(assembly, [1.49, 0.05, 1.49], [0, 0.038, 0], contacts);
  addBox(core, [1.56, 0.17, 1.56], [0, -0.08, 0], packageMaterial);
  addBox(core, [1.27, 0.042, 1.27], [0, 0.02, 0], platedEdge);
  addBox(core, [1.18, 0.074, 1.18], [0, 0.06, 0], die);
  addBox(core, [0.66, 0.022, 0.66], [0, 0.103, 0], packageMaterial);
  addBox(core, [0.26, 0.018, 0.26], [0, 0.118, 0], coreLight);

  const contactGeometry = new THREE.BoxGeometry(0.08, 0.037, 0.25);
  const viaGeometry = new THREE.CylinderGeometry(0.044, 0.044, 0.019, 10);
  const signalGeometry = new THREE.SphereGeometry(0.033, 8, 6);
  const haloGeometry = new THREE.SphereGeometry(0.077, 8, 6);
  const signals = [];

  for (let side = 0; side < 4; side += 1) {
    const edge = new THREE.Group();
    edge.rotation.y = side * turn / 4;
    assembly.add(edge);
    const coreEdge = new THREE.Group();
    coreEdge.rotation.y = edge.rotation.y;
    core.add(coreEdge);

    for (let index = 0; index < 8; index += 1) {
      const x = (index - 3.5) * 0.167;
      const outerX = x * 1.6;
      const outerZ = 1.35 + (index % 2) * 0.13;
      const contact = new THREE.Mesh(contactGeometry, contacts);
      contact.position.set(x, 0.037, 0.8);
      edge.add(contact);
      addBox(coreEdge, [0.034, 0.011, 0.16], [x * 0.8, 0.101, 0.455], index % 2 ? platedEdge : coreLight);

      const route = [
        new THREE.Vector3(x, 0.024, 0.89),
        new THREE.Vector3(x, 0.024, 1.04),
        new THREE.Vector3(outerX, 0.024, 1.17),
        new THREE.Vector3(outerX, 0.024, outerZ),
      ];
      edge.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(route), traceMaterial));

      const via = new THREE.Mesh(viaGeometry, contacts);
      via.position.copy(route[3]);
      edge.add(via);

      if (index % 2 === 0) {
        const path = new THREE.CurvePath();
        for (let point = 1; point < route.length; point += 1) {
          path.add(new THREE.LineCurve3(route[point - 1], route[point]));
        }
        const signal = new THREE.Group();
        signal.add(new THREE.Mesh(signalGeometry, signalMaterial), new THREE.Mesh(haloGeometry, haloMaterial));
        edge.add(signal);
        signals.push({ path, signal, offset: index / 8 + side * 0.12 });
      }
    }
  }

  const collar = new THREE.CylinderGeometry(0.112, 0.112, 0.02, 18);
  const opening = new THREE.CylinderGeometry(0.067, 0.067, 0.024, 18);
  for (const [x, z] of [[-1.29, -1.29], [-1.29, 1.29], [1.29, -1.29], [1.29, 1.29]]) {
    const ring = new THREE.Mesh(collar, contacts);
    ring.position.set(x, 0.03, z);
    assembly.add(ring);
    const center = new THREE.Mesh(opening, base);
    center.position.copy(ring.position);
    assembly.add(center);
  }

  return { assembly, core, substrate, coreLight, signals };
}

function buildOrbits(THREE) {
  function arc(radius, start, length, color, opacity) {
    const points = [];
    const steps = Math.ceil(64 * length / turn);
    for (let step = 0; step <= steps; step += 1) {
      const angle = start + step / steps * length;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    const material = new THREE.LineBasicMaterial({ color, opacity, transparent: true, depthWrite: false });
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
  }

  const platform = new THREE.Group();
  platform.position.y = -0.6;
  platform.add(arc(2.65, 0, turn, 0x5aa491, 0.55), arc(2.88, 0, turn, 0x44685e, 0.66));
  const sweep = new THREE.Group();
  platform.add(sweep);
  for (let quarter = 0; quarter < 4; quarter += 1) {
    const start = quarter * turn / 4;
    sweep.add(arc(2.89, start, 0.56, 0x9dffcc, 0.9));
    sweep.add(arc(2.72, start + 0.66, 0.16, 0xffcf73, 0.95));
    sweep.add(arc(2.98, start + 0.42, 0.09, 0x5acac1, 0.84));
  }

  const waves = [arc(1, 0, turn, 0x9dffce, 0), arc(1, 0, turn, 0x48cfb1, 0)];
  platform.add(...waves);
  return { platform, sweep, waves };
}

function mountScene(THREE, canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 2.38, -2.38, 0.1, 40);
  camera.position.set(4.1, 5.8, 7.4);
  camera.lookAt(0, -0.04, 0);

  const { assembly, core, substrate, coreLight, signals } = buildChip(THREE);
  const { platform, sweep, waves } = buildOrbits(THREE);
  scene.add(platform, assembly);
  scene.add(new THREE.HemisphereLight(0xdaffef, 0x3a6e80, 1.48));
  const keyLight = new THREE.DirectionalLight(0xf6ffdd, 2.2);
  keyLight.position.set(-4, 7, 5);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x63f3e1, 1.5);
  fillLight.position.set(4, 2, -4);
  scene.add(fillLight);

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const target = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  let elapsed = reduceMotion.matches ? introDuration : 0;
  let burst = burstDuration;
  let sweepAngle = 0.85;
  let lastFrame = null;
  let frame = 0;
  let visible = false;
  let scrollTimer = 0;
  let resizePending = true;
  let redrawPending = true;

  function draw() {
    const progress = elapsed / introDuration;
    const ease = 1 - (1 - progress) ** 3;
    const separation = (1 - progress) ** 3;
    const burstProgress = burst / burstDuration;
    const lift = Math.sin(Math.PI * burstProgress) * (1 - burstProgress);
    assembly.rotation.y = -0.22 - 2.75 * (1 - ease) + tilt.x;
    assembly.rotation.x = tilt.y + separation * 0.26;
    assembly.position.y = Math.sin(Math.PI * progress) * 0.19 + lift * 0.18;
    core.position.y = 0.24 + separation * 0.97 + lift * 0.52;
    core.rotation.y = separation * 0.65;
    substrate.position.y = -separation * 0.68;
    sweep.rotation.y = sweepAngle;
    coreLight.color.setHSL(0.42, 0.96, 0.65 + 0.18 * Math.sin(Math.PI * progress) + 0.16 * lift);

    const signalTime = progress < 1 ? elapsed : burst;
    for (const { signal, path, offset } of signals) {
      signal.visible = (elapsed > 540 && progress < 0.95) || burst < burstDuration;
      if (signal.visible) {
        const travel = (signalTime / 820 + offset) % 1;
        signal.position.copy(path.getPoint(travel));
        signal.position.y += 0.046;
      }
    }

    const waveTime = burst < burstDuration ? burst : elapsed - 580;
    for (const [index, wave] of waves.entries()) {
      const spread = (waveTime - index * 240) / 900;
      wave.visible = spread > 0 && spread < 1;
      if (wave.visible) {
        wave.scale.setScalar(0.67 + Math.sqrt(spread) * 2.62);
        wave.material.opacity = (1 - spread) ** 1.5 * 0.96;
      }
    }
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth, clientHeight } = stage;
    if (!clientWidth || !clientHeight) {
      return;
    }
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
    renderer.setDrawingBufferSize(clientWidth, clientHeight, pixelRatio);
    const aspect = clientWidth / clientHeight;
    const halfHeight = Math.max(2.38, 3.58 / aspect);
    const halfWidth = halfHeight * aspect;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
  }

  function animate(now) {
    frame = 0;
    const delta = lastFrame === null ? minimumFrameInterval : now - lastFrame;
    if (delta < minimumFrameInterval) {
      scheduleFrame();
      return;
    }

    if (resizePending) {
      resize();
      resizePending = false;
    }

    if (lastFrame !== null) {
      if (elapsed < introDuration || burst < burstDuration) {
        sweepAngle += Math.min(delta, 32) * (burst < burstDuration ? 0.002 : 0.00072);
      }
      elapsed = Math.min(introDuration, elapsed + delta);
      burst = Math.min(burstDuration, burst + delta);
    }
    lastFrame = now;
    const damping = 1 - Math.exp(-Math.min(delta, 50) / 88);
    tilt.x += (target.x - tilt.x) * damping;
    tilt.y += (target.y - tilt.y) * damping;
    draw();
    redrawPending = false;

    scheduleFrame();
    if (!frame) {
      lastFrame = null;
    }
  }

  function scheduleFrame() {
    if (!visible || scrollTimer || frame) {
      return;
    }

    const stillTilting = Math.abs(target.x - tilt.x) + Math.abs(target.y - tilt.y) > 0.001;
    if (resizePending || redrawPending || elapsed < introDuration || burst < burstDuration || stillTilting) {
      frame = requestAnimationFrame(animate);
    }
  }

  function stopFrames() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = null;
  }

  function pauseForScroll() {
    stopFrames();
    clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      scrollTimer = 0;
      scheduleFrame();
    }, scrollIdleDelay);
  }

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      scheduleFrame();
    } else {
      stopFrames();
    }
  });
  const layout = new ResizeObserver(() => {
    resizePending = true;
    scheduleFrame();
  });

  function energize() {
    if (!reduceMotion.matches && elapsed >= introDuration) {
      burst = 0;
      scheduleFrame();
    }
  }

  canvas.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") {
      energize();
    }
  });
  canvas.addEventListener("pointerup", energize);
  canvas.addEventListener("pointermove", (event) => {
    if (reduceMotion.matches || event.pointerType === "touch") {
      return;
    }
    const bounds = canvas.getBoundingClientRect();
    target.x = (2 * (event.clientX - bounds.left) / bounds.width - 1) * 0.54;
    target.y = (2 * (event.clientY - bounds.top) / bounds.height - 1) * 0.28;
    scheduleFrame();
  });
  canvas.addEventListener("pointerleave", () => {
    if (target.x === 0 && target.y === 0) {
      return;
    }
    target.x = 0;
    target.y = 0;
    scheduleFrame();
  });
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) {
      stopFrames();
      elapsed = introDuration;
      burst = burstDuration;
      target.x = tilt.x = 0;
      target.y = tilt.y = 0;
      redrawPending = true;
      scheduleFrame();
    }
  });
  canvas.addEventListener("webglcontextlost", () => {
    stopFrames();
    visible = false;
    clearTimeout(scrollTimer);
    window.removeEventListener("scroll", pauseForScroll);
    visibility.disconnect();
    layout.disconnect();
    stage.hidden = true;
  });

  stage.hidden = false;
  window.addEventListener("scroll", pauseForScroll, { passive: true });
  layout.observe(stage);
  visibility.observe(stage);
}

if (stage) {
  startAnimation().catch(() => {
    stage.hidden = true;
  });
}
