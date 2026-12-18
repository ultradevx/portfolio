import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { reducedMotion } from "./dom";

const BLUES = [0x5f93e6, 0x8db5f2, 0xbdd6fa];
const GOLD = 0xf3b95f;

type Frame = (seconds: number) => void;

function createStage(canvas: HTMLCanvasElement, fov: number, distance: number) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const environment = new THREE.PMREMGenerator(renderer);
  scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  environment.dispose();

  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.z = distance;
  return { renderer, scene, camera };
}

function animate(
  { renderer, scene, camera }: ReturnType<typeof createStage>,
  layout: (width: number, height: number) => void,
  frame: Frame,
) {
  const canvas = renderer.domElement;
  const render = (seconds: number) => {
    frame(seconds);
    renderer.render(scene, camera);
  };

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    const height = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
    layout(height * camera.aspect, height);
    render(reducedMotion.matches ? 0 : performance.now() / 1000);
  }).observe(canvas);

  // Only draw while the canvas is on screen
  new IntersectionObserver(([entry]) => {
    const isPlaying = entry.isIntersecting && !reducedMotion.matches;
    renderer.setAnimationLoop(isPlaying ? (ms) => render(ms / 1000) : null);
  }).observe(canvas);

  return render;
}

function roundedRect(x: number, y: number, width: number, height: number, r: number) {
  const [right, top] = [x + width, y + height];
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y).lineTo(right - r, y).quadraticCurveTo(right, y, right, y + r);
  shape.lineTo(right, top - r).quadraticCurveTo(right, top, right - r, top);
  shape.lineTo(x + r, top).quadraticCurveTo(x, top, x, top - r);
  shape.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return shape;
}

// Three layers: data at the bottom, the server in the middle, the interface on top
function createStack() {
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.6 });
  const light = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

  const addBlock = (
    layer: THREE.Group,
    material: THREE.Material,
    [x, y, width, height]: [number, number, number, number],
    depth = 0.06,
  ) => {
    const shape = roundedRect(x, y, width, height, 0.06);
    const block = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth, bevelSize: 0.01, bevelThickness: 0.01 }),
      material,
    );
    block.position.z = 0.16;
    layer.add(block);
  };

  const [w, h, cut, r] = [1.75, 1.25, 0.55, 0.16];
  const outline = new THREE.Shape();
  outline.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r);
  outline.lineTo(w, h - cut).lineTo(w - cut, h);
  outline.lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r);
  outline.lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
  const plate = new THREE.ExtrudeGeometry(outline, {
    depth: 0.12,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 3,
  });

  const stack = new THREE.Group();
  const [data, server, screen] = BLUES.map((color, index) => {
    const layer = new THREE.Group();
    layer.rotation.x = -Math.PI / 2;
    layer.position.y = (index - 1) * 1.45;
    layer.add(new THREE.Mesh(plate, new THREE.MeshStandardMaterial({ color, roughness: 0.65 })));
    stack.add(layer);
    return layer;
  });

  const disc = new THREE.CylinderGeometry(0.36, 0.36, 0.13, 48);
  for (const x of [-1.05, 0, 1.05]) {
    for (let level = 0; level < 3; level++) {
      const mesh = new THREE.Mesh(disc, level === 1 ? light : gold);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, -0.35, 0.23 + level * 0.16);
      data.add(mesh);
    }
  }

  addBlock(server, gold, [-0.45, -0.45, 0.9, 0.9], 0.14);
  for (const y of [-0.75, -0.25, 0.25]) {
    addBlock(server, light, [-1.45, y, 0.6, 0.3]);
    addBlock(server, light, [0.85, y, 0.6, 0.3]);
  }

  addBlock(screen, light, [-1.5, 0.75, 2.2, 0.2]);
  addBlock(screen, light, [-1.5, -1, 0.65, 1.55]);
  addBlock(screen, gold, [-0.65, -0.15, 2.15, 0.7]);
  addBlock(screen, light, [-0.65, -1, 1, 0.65]);
  addBlock(screen, light, [0.5, -1, 1, 0.65]);
  return stack;
}

function createPulses() {
  const group = new THREE.Group();
  const line = new THREE.LineBasicMaterial({ color: 0x7fa6e0 });
  const dot = new THREE.MeshBasicMaterial({ color: 0xe99a2c, toneMapped: false });
  const ball = new THREE.SphereGeometry(0.055, 16, 16);

  const spots = [[-1.6, 1.1], [1.6, 1.1], [-1.6, -0.9], [0.9, -1.1]];
  const pulses = spots.map(([x, z], index) => {
    const ends = [new THREE.Vector3(x, -1.45, z), new THREE.Vector3(x, 1.45, z)];
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ends), line));
    const mesh = new THREE.Mesh(ball, dot);
    group.add(mesh);
    return { mesh, x, z, offset: index * 1.7 };
  });

  const move: Frame = (seconds) => {
    for (const { mesh, x, z, offset } of pulses) {
      mesh.position.set(x, Math.sin(seconds * 0.9 + offset) * 1.45, z);
    }
  };
  return { group, move };
}

export function startStack(canvas: HTMLCanvasElement, spot: HTMLElement) {
  const stage = createStage(canvas, 24, 17);
  const stack = createStack();
  const pulses = createPulses();
  stack.add(pulses.group);

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(-3, 6, 5);
  stage.scene.add(stack, light);

  const pointer = { x: 0, y: 0 };
  addEventListener("pointermove", ({ clientX, clientY }) => {
    pointer.x = clientX / innerWidth - 0.5;
    pointer.y = clientY / innerHeight - 0.5;
  });

  animate(
    stage,
    (width, height) => {
      const stageBox = canvas.getBoundingClientRect();
      const box = spot.getBoundingClientRect();
      const unit = height / stageBox.height;
      const x = (box.left + box.width / 2 - stageBox.left) * unit - width / 2;
      const y = height / 2 - (box.top + box.height / 2 - stageBox.top) * unit;
      stack.position.set(x, y, 0);
      stack.scale.setScalar(Math.min(box.width / 4.6, box.height / 5.4) * unit);
    },
    (seconds) => {
      const turn = -0.6 + Math.sin(seconds * 0.4) * 0.12 + pointer.x * 0.5;
      const tilt = 0.6 + pointer.y * 0.2;
      const ease = seconds ? 0.06 : 1;
      stack.rotation.x += (tilt - stack.rotation.x) * ease;
      stack.rotation.y += (turn - stack.rotation.y) * ease;
      pulses.move(seconds);
    },
  );
}

export function startSphere(
  canvas: HTMLCanvasElement,
  slider: HTMLInputElement,
  output: HTMLOutputElement,
) {
  const stage = createStage(canvas, 30, 6);
  const surface = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({
      color: GOLD,
      roughness: 0.6,
      flatShading: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
    }),
  );
  const edges = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0x8a5a14, transparent: true, opacity: 0.35 }),
  );
  const ball = new THREE.Group();
  ball.add(surface, edges);
  ball.rotation.x = 0.35;

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(3, 4, 5);
  stage.scene.add(ball, light);

  function update() {
    const detail = Number(slider.value);
    surface.geometry.dispose();
    edges.geometry.dispose();
    surface.geometry = new THREE.SphereGeometry(1, detail, Math.round(detail / 2) + 1);
    edges.geometry = new THREE.WireframeGeometry(surface.geometry);
    const triangles = (surface.geometry.index?.count ?? 0) / 3;
    output.value = `${triangles.toLocaleString("en")} triangles`;
  }
  update();

  const render = animate(
    stage,
    (width, height) => ball.scale.setScalar(Math.min(width, height) / 2.5),
    (seconds) => {
      ball.rotation.y = seconds * 0.25;
    },
  );
  slider.addEventListener("input", () => {
    update();
    if (reducedMotion.matches) render(0);
  });
}
