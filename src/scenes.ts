import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { reducedMotion } from "./dom";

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

function createBall(geometry: THREE.BufferGeometry) {
  const ball = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.6, flatShading: true }),
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: 0x8a5a14, transparent: true, opacity: 0.3 }),
  );
  ball.add(edges);
  return ball;
}

export async function startDesk(canvas: HTMLCanvasElement, spot: HTMLElement) {
  const stage = createStage(canvas, 24, 17);
  const { scene: model } = await new GLTFLoader().loadAsync("/models/desk.glb");
  const desk = model.getObjectByName("desk") as THREE.Mesh;
  const ballModel = model.getObjectByName("ball") as THREE.Mesh;

  // The light is already painted into the texture
  const { map } = desk.material as THREE.MeshStandardMaterial;
  desk.material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const ball = createBall(ballModel.geometry);
  ball.position.copy(ballModel.position);

  const group = new THREE.Group();
  group.add(desk, ball);
  group.rotation.set(0.5, 0.55, 0);
  for (const part of group.children) part.position.y -= 0.6;

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(-3, 6, 5);
  stage.scene.add(group, light);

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
      group.position.set(x, y, 0);
      group.scale.setScalar(Math.min(box.width / 5.8, box.height / 4.8) * unit);
    },
    (seconds) => {
      const turn = 0.55 + Math.sin(seconds * 0.4) * 0.1 + pointer.x * 0.4;
      const tilt = 0.5 + pointer.y * 0.2;
      const ease = seconds ? 0.06 : 1;
      group.rotation.x += (tilt - group.rotation.x) * ease;
      group.rotation.y += (turn - group.rotation.y) * ease;
      ball.rotation.y = seconds * 0.4;
    },
  );
  canvas.classList.add("ready");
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
