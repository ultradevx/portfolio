import { reducedMotion } from "./dom";

// examples/cubes.cpp from the starter kit of my OpenGL course, for WebGL. The shaders are the same,
// only their first lines are different
const vertexShader = `#version 300 es
layout (location = 0) in vec3 aPos;
layout (location = 1) in vec3 aColor;
layout (location = 2) in vec2 aTexCoords;

out vec3 ourColor;
out vec2 TexCoords;

uniform mat4 projection;
uniform mat4 model;
uniform mat4 view;

void main()
{
	TexCoords = aTexCoords;
	ourColor = aColor;
	gl_Position = projection * view * model * vec4(aPos , 1.0f);
}`;
const fragmentShader = `#version 300 es
precision highp float;
out vec4 FragColor;

in vec2 TexCoords;
in vec3 ourColor;

uniform sampler2D container_texture;
uniform sampler2D face_texture;

uniform float alpha;

void main()
{
	FragColor = mix(texture(container_texture, TexCoords), texture(face_texture, TexCoords), alpha) * vec4(ourColor, 1.0f);
}`;

// The four corners of each side. Every corner has its own color and its place in the picture
const sides = ["--+ +-+ +++ -++", "--- +-- ++- -+-", "--- -+- -++ --+", "+-- ++- +++ +-+", "-+- ++- +++ -++", "--- +-- +-+ --+"];
const corners = [
  [1, 0, 0, 0, 0],
  [0, 1, 0, 1, 0],
  [0, 0, 1, 1, 1],
  [1, 1, 0, 0, 1],
];
const vertices = sides.flatMap((side) => {
  const places = side.split(" ").map((corner) => [...corner].map((sign) => (sign === "+" ? 0.5 : -0.5)));
  return [0, 1, 2, 2, 3, 0].flatMap((i) => [...places[i], ...corners[i]]);
});
const cubePositions = [
  [0, 0, 0],
  [2, 5, -15],
  [-1.5, -2.2, -2.5],
  [-3.8, -2, -12.3],
  [2.4, -0.4, -3.5],
  [-1.7, 3, -7.5],
  [1.3, -2, -2.5],
  [1.5, 2, -2.5],
  [1.5, 0.2, -1.5],
  [-1.3, 1, -1.5],
];

// What glm::perspective, glm::rotate and glm::translate do in the lesson, column by column
function perspective(angle: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(angle / 2);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
}
function rotateAt([px, py, pz]: number[], angle: number, axis: number[]) {
  const length = Math.hypot(...axis);
  const [x, y, z] = axis.map((part) => part / length);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, px, py, pz, 1];
}

export async function startCubes(canvas: HTMLCanvasElement, isChosen: () => boolean) {
  const gl = canvas.getContext("webgl2", { alpha: false });
  if (!gl) throw new Error("No WebGL 2");

  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "The shader doesn't work");
  gl.useProgram(program);
  const place = (name: string) => gl.getUniformLocation(program, name);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  for (const [i, size, start] of [[0, 3, 0], [1, 3, 3], [2, 2, 6]]) {
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 32, start * 4);
    gl.enableVertexAttribArray(i);
  }

  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const pictures = await Promise.all(["container", "face"].map(async (name) => {
    const picture = new Image();
    picture.src = `/images/cubes-${name}.webp`;
    await picture.decode();
    return picture;
  }));
  for (const [i, picture] of pictures.entries()) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  gl.uniform1i(place("container_texture"), 0);
  gl.uniform1i(place("face_texture"), 1);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.1, 0.2, 0.3, 1);

  const [projection, view, model, alpha] = ["projection", "view", "model", "alpha"].map(place);
  const turn = { x: 0, y: 0 };
  let time = 5.5; // The faces show first
  let last = 0;
  let frame = 0;
  let isOnScreen = true;

  function draw(now: number) {
    frame = 0;
    if (!isChosen() || !isOnScreen) return void (last = 0);
    if (last && !reducedMotion.matches) time += Math.min(now - last, 100) / 1000;
    last = now;
    const scale = Math.min(devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl!.viewport(0, 0, width, height);
    }
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.uniform1f(alpha, Math.cos(time) / 2 + 0.5);
    gl!.uniformMatrix4fv(projection, false, perspective(Math.PI / 4, width / height, 0.1, 100));
    gl!.uniformMatrix4fv(view, false, look());
    for (const [i, position] of cubePositions.entries()) {
      gl!.uniformMatrix4fv(model, false, rotateAt(position, (-55 * Math.PI * time) / 180, [1, i, 0.32]));
      gl!.drawArrays(gl!.TRIANGLES, 0, 36);
    }
    canvas.classList.add("ready");
    if (!reducedMotion.matches) show();
  }

  // The camera stands 3 away, like in the lesson, and goes around the first cube when you drag
  function look() {
    const [cx, sx, cy, sy] = [Math.cos(turn.x), Math.sin(turn.x), Math.cos(turn.y), Math.sin(turn.y)];
    return [cy, sx * sy, -cx * sy, 0, 0, cx, sx, 0, sy, -sx * cy, cx * cy, 0, 0, 0, -3, 1];
  }

  function show() {
    frame ||= requestAnimationFrame(draw);
  }

  function turnBy(x: number, y: number) {
    const limit = (value: number) => Math.max(-1, Math.min(1, value));
    turn.x = limit(turn.x + x);
    turn.y = limit(turn.y + y);
    show();
  }

  canvas.addEventListener("pointerdown", ({ pointerId }) => canvas.setPointerCapture(pointerId));
  canvas.addEventListener("pointermove", ({ pointerId, movementX, movementY }) => {
    if (canvas.hasPointerCapture(pointerId)) turnBy(movementY * 0.005, movementX * 0.005);
  });
  const keys: Record<string, [number, number]> = { ArrowUp: [-0.1, 0], ArrowDown: [0.1, 0], ArrowLeft: [0, -0.1], ArrowRight: [0, 0.1] };
  canvas.addEventListener("keydown", (event) => {
    if (!keys[event.key]) return;
    event.preventDefault();
    turnBy(...keys[event.key]);
  });
  // Then the picture is there again
  canvas.addEventListener("webglcontextlost", () => canvas.classList.remove("ready"));
  new IntersectionObserver(([{ isIntersecting }]) => {
    isOnScreen = isIntersecting;
    if (isOnScreen) show();
  }).observe(canvas);
  new ResizeObserver(show).observe(canvas);
  return show;
}
