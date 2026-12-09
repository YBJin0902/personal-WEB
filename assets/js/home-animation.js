const introDuration = 4400;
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
  const base = new THREE.MeshStandardMaterial({ color: 0x163c2e, roughness: 0.68 });
  const surface = new THREE.MeshStandardMaterial({ color: 0x2b674e, roughness: 0.54 });
  const packageMaterial = new THREE.MeshStandardMaterial({ color: 0x172820, roughness: 0.58 });
  const die = new THREE.MeshStandardMaterial({ color: 0x33594b, roughness: 0.34, metalness: 0.18 });
  const contacts = new THREE.MeshStandardMaterial({ color: 0xd4b36d, metalness: 0.35, roughness: 0.42 });
  const traceMaterial = new THREE.LineBasicMaterial({ color: 0xc4a369 });
  const signalMaterial = new THREE.MeshBasicMaterial({ color: 0xffde88 });

  function addBox(parent, size, position, material) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    box.position.set(...position);
    parent.add(box);
  }

  addBox(assembly, [3.18, 0.13, 3.18], [0, -0.085, 0], base);
  addBox(assembly, [3.14, 0.025, 3.14], [0, -0.01, 0], surface);
  addBox(assembly, [1.55, 0.21, 1.55], [0, 0.14, 0], packageMaterial);
  addBox(assembly, [1.23, 0.045, 1.23], [0, 0.255, 0], die);
  addBox(assembly, [0.45, 0.03, 0.45], [0, 0.285, 0], packageMaterial);
  addBox(assembly, [0.3, 0.016, 0.3], [0, 0.305, 0], die);

  const contactGeometry = new THREE.BoxGeometry(0.085, 0.035, 0.26);
  const viaGeometry = new THREE.CylinderGeometry(0.044, 0.044, 0.019, 10);
  const signalGeometry = new THREE.SphereGeometry(0.045, 10, 8);
  const signals = [];

  for (let side = 0; side < 4; side += 1) {
    const edge = new THREE.Group();
    edge.rotation.y = side * Math.PI / 2;
    assembly.add(edge);

    for (let index = 0; index < 6; index += 1) {
      const x = (index - 2.5) * 0.205;
      const outerX = x * 1.48;
      const outerZ = 1.31 + (index % 2) * 0.09;
      const contact = new THREE.Mesh(contactGeometry, contacts);
      contact.position.set(x, 0.03, 0.83);
      edge.add(contact);

      const route = [
        new THREE.Vector3(x, 0.013, 0.91),
        new THREE.Vector3(x, 0.013, 1.02),
        new THREE.Vector3(outerX, 0.013, 1.17),
        new THREE.Vector3(outerX, 0.013, outerZ),
      ];
      edge.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(route), traceMaterial));

      const via = new THREE.Mesh(viaGeometry, contacts);
      via.position.copy(route[3]);
      edge.add(via);

      if (index === 2) {
        const path = new THREE.CurvePath();
        for (let point = 1; point < route.length; point += 1) {
          path.add(new THREE.LineCurve3(route[point - 1], route[point]));
        }
        const signal = new THREE.Mesh(signalGeometry, signalMaterial);
        edge.add(signal);
        signals.push({ path, signal });
      }
    }
  }

  const collar = new THREE.CylinderGeometry(0.112, 0.112, 0.02, 18);
  const opening = new THREE.CylinderGeometry(0.067, 0.067, 0.024, 18);
  for (const [x, z] of [[-1.29, -1.29], [-1.29, 1.29], [1.29, -1.29], [1.29, 1.29]]) {
    const ring = new THREE.Mesh(collar, contacts);
    ring.position.set(x, 0.014, z);
    assembly.add(ring);
    const center = new THREE.Mesh(opening, base);
    center.position.copy(ring.position);
    assembly.add(center);
  }

  return { assembly, signals };
}

function mountScene(THREE, canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 2.05, -2.05, 0.1, 40);
  camera.position.set(4.3, 5.5, 6.6);
  camera.lookAt(0, 0, 0);

  const { assembly, signals } = buildChip(THREE);
  scene.add(assembly);
  scene.add(new THREE.HemisphereLight(0xf3fff7, 0x8a906f, 1.65));
  const keyLight = new THREE.DirectionalLight(0xfff2d6, 1.8);
  keyLight.position.set(-4, 7, 5);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xb0d8c0, 0.75);
  fillLight.position.set(4, 2, -4);
  scene.add(fillLight);

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const target = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  let elapsed = reduceMotion.matches ? introDuration : 0;
  let lastFrame = null;
  let frame = 0;
  let visible = false;

  function draw() {
    const progress = elapsed / introDuration;
    const ease = 1 - (1 - progress) ** 3;
    assembly.rotation.y = -0.24 - 0.9 * (1 - ease) + tilt.x;
    assembly.rotation.x = tilt.y;
    assembly.position.y = Math.sin(Math.PI * progress) * 0.15;

    for (const [index, { signal, path }] of signals.entries()) {
      signal.visible = progress < 1;
      if (signal.visible) {
        const travel = (elapsed / 670 + index / signals.length) % 1;
        signal.position.copy(path.getPoint(travel));
        signal.position.y += 0.025;
      }
    }
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth, clientHeight } = stage;
    if (!clientWidth || !clientHeight) {
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(clientWidth, clientHeight, false);
    const halfWidth = 2.05 * clientWidth / clientHeight;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.updateProjectionMatrix();
    draw();
  }

  function animate(now) {
    frame = 0;
    if (lastFrame !== null) {
      elapsed = Math.min(introDuration, elapsed + now - lastFrame);
    }
    lastFrame = now;
    tilt.x += (target.x - tilt.x) * 0.18;
    tilt.y += (target.y - tilt.y) * 0.18;
    draw();

    const stillTilting = Math.abs(target.x - tilt.x) + Math.abs(target.y - tilt.y) > 0.001;
    if (elapsed < introDuration || stillTilting) {
      scheduleFrame();
    } else {
      lastFrame = null;
    }
  }

  function scheduleFrame() {
    if (visible && !reduceMotion.matches && !frame) {
      frame = requestAnimationFrame(animate);
    }
  }

  function stopFrames() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = null;
  }

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      scheduleFrame();
    } else {
      stopFrames();
    }
  });
  const layout = new ResizeObserver(resize);

  canvas.addEventListener("pointermove", (event) => {
    if (reduceMotion.matches || event.pointerType === "touch") {
      return;
    }
    const bounds = canvas.getBoundingClientRect();
    target.x = (2 * (event.clientX - bounds.left) / bounds.width - 1) * 0.34;
    target.y = (2 * (event.clientY - bounds.top) / bounds.height - 1) * 0.16;
    scheduleFrame();
  });
  canvas.addEventListener("pointerleave", () => {
    target.x = 0;
    target.y = 0;
    scheduleFrame();
  });
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) {
      stopFrames();
      elapsed = introDuration;
      target.x = tilt.x = 0;
      target.y = tilt.y = 0;
      draw();
    }
  });
  canvas.addEventListener("webglcontextlost", () => {
    stopFrames();
    visibility.disconnect();
    layout.disconnect();
    stage.hidden = true;
  });

  stage.hidden = false;
  resize();
  layout.observe(stage);
  visibility.observe(stage);
}

if (stage) {
  startAnimation().catch(() => {
    stage.hidden = true;
  });
}
