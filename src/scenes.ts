import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { TeapotGeometry } from "three/addons/geometries/TeapotGeometry.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { isClassic, onLook, reducedMotion } from "./dom";

// 1 for the classic look, 0 for the modern one
const classic = { value: 1 };
onLook(() => (classic.value = Number(isClassic())));

// Paints a color like an old film would show it. Blue things become black or white, and only a
// strong red stays, like in the logo.
const FILM = /* glsl */ `
uniform float classic;
vec3 film(vec3 color) {
  float high = max(color.r, max(color.g, color.b));
  float spread = high - min(color.r, min(color.g, color.b)) + 0.0001;
  float strong = spread / (high + 0.0001);
  float light = dot(color, vec3(0.299, 0.587, 0.114));
  float hue = 60.0 * (high == color.r ? mod((color.g - color.b) / spread, 6.0)
    : high == color.g ? (color.b - color.r) / spread + 2.0
    : (color.r - color.g) / spread + 4.0);
  float blue = clamp((hue - 185.0) / 15.0, 0.0, 1.0) * clamp((300.0 - hue) / 20.0, 0.0, 1.0) * clamp(strong * 6.0, 0.0, 1.0);
  float ofBlue = light < 0.3 ? light * 0.15 + 0.03 : 0.075 + smoothstep(0.3, 0.78, light) * 0.875;
  float ofOthers = pow(clamp((light - 0.06) / 0.86, 0.0, 1.0), 1.35);
  float red = clamp(1.0 - min(abs(hue - 6.0), abs(hue - 366.0)) / 14.0, 0.0, 1.0)
    * clamp((strong - 0.42) / 0.15, 0.0, 1.0) * clamp((high - 0.35) / 0.1, 0.0, 1.0);
  vec3 gray = vec3(0.99, 0.995, 1.0) * mix(ofOthers, ofBlue, blue) * 0.95;
  return mix(gray, clamp(light / 0.62, 0.35, 1.05) * vec3(1.0, 0.18, 0.3), red);
}
`;
// The film in the second screen has no colors at all
const PHOTO = FILM.replace(/vec3 film[^]*/, "vec3 film(vec3 color) { return vec3(pow(dot(color, vec3(0.299, 0.587, 0.114)), 1.1) * 1.05); }\n");

function addFilm<T extends THREE.Material>(material: T, isPhoto = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.classic = classic;
    shader.fragmentShader = (isPhoto ? PHOTO : FILM) + shader.fragmentShader.replace(
      "#include <colorspace_fragment>",
      "#include <colorspace_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, film(gl_FragColor.rgb), classic);",
    );
  };
  material.customProgramCacheKey = () => (isPhoto ? "photo" : "film");
  return material;
}

type Stage = ReturnType<typeof createStage>;
type Frame = (seconds: number, passed: number) => void;

function createStage(canvas: HTMLCanvasElement, fov: number, distance: number) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  // Asking for shader errors makes the page wait for the graphics card
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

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
  { renderer, scene, camera }: Stage,
  layout: (width: number, height: number) => void,
  frame: Frame,
) {
  const canvas = renderer.domElement;
  let seconds = 0;
  const render = (passed = 0) => {
    seconds += passed;
    frame(seconds, passed);
    renderer.render(scene, camera);
  };

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    // Set here, because zooming the page changes it. A very wide canvas is sharp enough without
    // the extra pixels, which would be too much work for the graphics card.
    const sharpness = Math.min(Math.max(devicePixelRatio, clientWidth > 2600 ? 1 : 1.5), 3);
    renderer.setDrawingBufferSize(clientWidth, clientHeight, sharpness);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    const height = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
    layout(height * camera.aspect, height);
    render();
  }).observe(canvas);

  // Only draw while the canvas is on screen, and go on from the same moment after a pause
  new IntersectionObserver(([entry]) => {
    const isPlaying = entry.isIntersecting && !reducedMotion.matches;
    let last = performance.now();
    renderer.setAnimationLoop(isPlaying ? (now) => {
      if (!document.documentElement.classList.contains("changing")) render(Math.min(Math.max(now - last, 0) / 1000, 0.1));
      last = now;
    } : null);
  }).observe(canvas);

  return render;
}

function createShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d")!;
  const fade = context.createRadialGradient(128, 128, 40, 128, 128, 128);
  fade.addColorStop(0, "rgb(0 0 0 / 0.45)");
  fade.addColorStop(1, "rgb(0 0 0 / 0)");
  context.fillStyle = fade;
  context.fillRect(0, 0, 256, 256);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 6.2),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.6;
  return shadow;
}

// A grid on the floor that fades out towards its edge
function createFloor() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  context.strokeStyle = "rgb(140 142 150 / 0.55)";
  context.lineWidth = 2;
  for (let at = 0; at <= size; at += size / 16) {
    context.moveTo(at, 0);
    context.lineTo(at, size);
    context.moveTo(0, at);
    context.lineTo(size, at);
  }
  context.stroke();
  const fade = context.createRadialGradient(size / 2, size / 2, size / 8, size / 2, size / 2, size / 2);
  fade.addColorStop(0, "rgb(0 0 0 / 1)");
  fade.addColorStop(1, "rgb(0 0 0 / 0)");
  context.globalCompositeOperation = "destination-in";
  context.fillStyle = fade;
  context.fillRect(0, 0, size, size);

  const grid = new THREE.CanvasTexture(canvas);
  grid.colorSpace = THREE.SRGBColorSpace;
  grid.anisotropy = 8;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.MeshBasicMaterial({ map: grid, transparent: true, depthWrite: false, toneMapped: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  return floor;
}

// The light is already painted into the texture, so the material only adds the shine
function addShine(desk: THREE.Object3D) {
  desk.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const { map, name } = part.material as THREE.MeshStandardMaterial;
    if (map) map.anisotropy = 8;
    part.material = addFilm(new THREE.MeshStandardMaterial({
      color: 0x000000,
      emissive: 0xffffff,
      emissiveMap: map,
      roughness: name === "gloss" ? 0.18 : 0.5,
      toneMapped: false,
    }), part.name === "picture");
  });
}

// Sends one picture per frame to the graphics card, so the page never waits for all of them
async function sendPictures({ renderer }: Stage, model: THREE.Object3D) {
  const pictures = new Set<THREE.Texture>();
  model.traverse((part) => {
    const picture = part instanceof THREE.Mesh && (part.material as THREE.MeshStandardMaterial).emissiveMap;
    if (picture) pictures.add(picture);
  });
  for (const picture of pictures) {
    renderer.initTexture(picture);
    await new Promise(requestAnimationFrame);
  }
}

// The screen shows a still picture until the video runs
function playGame(
  screen: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>,
  { renderer, scene, camera }: Stage,
) {
  const canvas = renderer.domElement;
  const video = document.createElement("video");
  video.muted = video.loop = video.playsInline = video.hidden = true;
  for (const type of ["mp4", "webm"]) {
    const source = document.createElement("source");
    // Starts with the jeep, so it is clear that the picture moves
    source.src = `${import.meta.env.BASE_URL}videos/curled-world-small.${type}#t=3.6`;
    source.type = `video/${type}`;
    video.append(source);
  }
  canvas.after(video);

  video.addEventListener("playing", async () => {
    const still = screen.material.emissiveMap!;
    const film = new THREE.VideoTexture(video);
    film.colorSpace = THREE.SRGBColorSpace;
    film.flipY = still.flipY;
    film.offset.copy(still.offset);
    film.repeat.copy(still.repeat);
    film.generateMipmaps = true;
    film.minFilter = THREE.LinearMipmapLinearFilter;
    film.anisotropy = still.anisotropy;
    film.needsUpdate = true;
    const playing = screen.clone();
    playing.material = addFilm(screen.material.clone(), true);
    playing.material.emissiveMap = film;
    await renderer.compileAsync(playing, camera, scene);
    screen.material = playing.material;
  }, { once: true });

  // A browser that blocks autoplay lets the video start after the first tap
  const play = () => video.play().catch((error: Error) => {
    if (error.name === "NotAllowedError") addEventListener("pointerdown", play, { once: true });
  });
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) play();
    else video.pause();
  }).observe(canvas);
}

// Snow falls in front of the game screen
function createSnow() {
  const snow = new THREE.Group();
  snow.position.set(1.72, 1.06, -0.66);
  snow.rotation.y = -0.42;
  const shape = new THREE.SphereGeometry(0.01, 8, 6);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  for (let i = 0; i < 24; i++) {
    const flake = new THREE.Mesh(shape, white);
    flake.position.set((Math.random() - 0.5) * 1.5, 0, 0.04 + Math.random() * 0.28);
    flake.userData.start = Math.random();
    snow.add(flake);
  }
  return snow;
}

export async function startDesk(canvas: HTMLCanvasElement, spot: HTMLElement) {
  const stage = createStage(canvas, 24, 17);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.loadAsync(`${import.meta.env.BASE_URL}models/desk.glb`);
  const getPart = (name: string) => model.getObjectByName(name)!;

  const ring = getPart("ring");
  const sheep = getPart("sheep");
  const ground = sheep.position.y;
  const snow = createSnow();
  addShine(getPart("desk"));
  addShine(ring);
  const screen = getPart("picture") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  addShine(screen);
  model.traverse((part) => {
    if (part instanceof THREE.Mesh && !part.material.onBeforeCompile.length) addFilm(part.material);
  });

  model.add(createShadow(), snow);
  model.position.y = -0.55;
  const group = new THREE.Group();
  group.add(model);
  group.rotation.set(0.5, 0.55, 0);

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(-3, 6, 5);
  stage.scene.add(group, light);

  const pointer = { x: 0, y: 0 };
  addEventListener("pointermove", ({ clientX, clientY }) => {
    pointer.x = clientX / innerWidth - 0.5;
    pointer.y = clientY / innerHeight - 0.5;
  });

  await stage.renderer.compileAsync(stage.scene, stage.camera);
  await sendPictures(stage, model);
  const render = animate(
    stage,
    (width, height) => {
      const stageBox = canvas.getBoundingClientRect();
      const box = spot.getBoundingClientRect();
      const unit = height / stageBox.height;
      const x = (box.left + box.width / 2 - stageBox.left) * unit - width / 2;
      const y = height / 2 - (box.top + box.height / 2 - stageBox.top) * unit;
      group.position.set(x, y, 0);
      group.scale.setScalar(Math.min(box.width / 6.9, box.height / 5) * unit);
    },
    (seconds, passed) => {
      const turn = 0.55 + Math.sin(seconds * 0.4) * 0.1 + pointer.x * 0.4;
      const tilt = 0.5 + pointer.y * 0.2;
      group.rotation.x = THREE.MathUtils.damp(group.rotation.x, tilt, 3, passed);
      group.rotation.y = THREE.MathUtils.damp(group.rotation.y, turn, 3, passed);
      ring.rotation.z = -seconds * 0.15;
      sheep.position.y = ground + Math.max(0, Math.sin(seconds * 2.4)) ** 2 * 0.06;
      snow.children.forEach((flake) => {
        const fallen = (seconds * 0.1 + flake.userData.start) % 1;
        flake.position.y = 0.54 - fallen * 0.98;
        flake.scale.setScalar(Math.min(1, fallen * 8, (1 - fallen) * 8));
      });
    },
  );
  onLook(() => {
    render();
  });
  canvas.classList.add("ready");
  if (!reducedMotion.matches) playGame(screen, stage);
}

function createDot() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "white";
  context.arc(32, 32, 30, 0, Math.PI * 2);
  context.fill();
  return new THREE.CanvasTexture(canvas);
}

export type Step = "points" | "triangles" | "light";

export async function startTeapot(
  canvas: HTMLCanvasElement,
  slider: HTMLInputElement,
  output: HTMLOutputElement,
) {
  const stage = createStage(canvas, 30, 6);
  stage.scene.environmentIntensity = 0.9;
  const lit = new THREE.MeshPhysicalMaterial({
    roughness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.15,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
  });
  // Draws nothing, but still hides the points and lines at the back
  const invisible = new THREE.MeshBasicMaterial({
    colorWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 6,
  });
  const surface = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.BufferGeometry(), lit);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial());
  const points = new THREE.Points(
    surface.geometry,
    new THREE.PointsMaterial({ color: 0xff2e4d, size: 0.14, map: createDot(), alphaTest: 0.5 }),
  );
  const teapot = new THREE.Group();
  const shadow = createShadow();
  shadow.scale.setScalar(0.42);
  shadow.position.y = -0.8;
  const floor = createFloor();
  floor.position.y = -0.81;
  teapot.add(floor, shadow, surface, lines, points);

  const light = new THREE.DirectionalLight(0xffffff, 2.2);
  light.position.set(-3, 4, 5);
  stage.scene.add(teapot, light);

  // Prepares every step, so that changing it never stops the page
  surface.geometry = points.geometry = new TeapotGeometry(1, 2).deleteAttribute("uv");
  for (const material of [invisible, lit]) {
    surface.material = material;
    await stage.renderer.compileAsync(stage.scene, stage.camera);
  }

  const turn = { x: 0.35, y: -0.4 };
  const render = animate(
    stage,
    (width, height) => teapot.scale.setScalar(Math.min(width / 5, height / 2.9)),
    (seconds, passed) => {
      const follow = (from: number, to: number) => (passed ? THREE.MathUtils.damp(from, to, 10, passed) : to);
      teapot.rotation.x = follow(teapot.rotation.x, turn.x);
      teapot.rotation.y = follow(teapot.rotation.y, turn.y + seconds * 0.25);
    },
  );
  const refresh = () => {
    render();
  };
  onLook(() => {
    lit.color.set(isClassic() ? 0xe6e4de : 0xff2e4d);
    lines.material.color.set(isClassic() ? 0xf1f0ec : 0x16171d);
    render();
  });

  function showDetail() {
    surface.geometry.dispose();
    lines.geometry.dispose();
    surface.geometry = new TeapotGeometry(1, Number(slider.value)).center();
    // With these, every dot would show only one pixel of its picture
    surface.geometry.deleteAttribute("uv");
    points.geometry = surface.geometry;
    lines.geometry = new THREE.WireframeGeometry(surface.geometry);
    const triangles = surface.geometry.index!.count / 3;
    output.value = `${triangles.toLocaleString("en")} triangles`;
    const filled = (Number(slider.value) - Number(slider.min)) / (Number(slider.max) - Number(slider.min));
    slider.style.setProperty("--filled", `${filled * 100}%`);
    refresh();
  }

  function showStep(step: Step) {
    surface.material = step === "light" ? lit : invisible;
    lines.visible = step === "triangles";
    points.visible = step !== "light";
    refresh();
  }

  slider.addEventListener("input", showDetail);
  canvas.addEventListener("pointerdown", ({ pointerId }) => canvas.setPointerCapture(pointerId));
  canvas.addEventListener("pointermove", ({ pointerId, movementX, movementY }) => {
    if (!canvas.hasPointerCapture(pointerId)) return;
    turn.y += movementX * 0.01;
    turn.x = THREE.MathUtils.clamp(turn.x + movementY * 0.01, -1.2, 1.2);
    refresh();
  });

  showDetail();
  showStep("light");
  return showStep;
}
