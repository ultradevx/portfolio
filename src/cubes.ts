import { reducedMotion } from "./dom";
import { createProgram } from "./shader";

// examples/cubes.cpp from the starter kit of my OpenGL course, for WebGL: the same cubes, pictures
// and colors, turning in the same way. The light, the shadows and the background are only for this page
const vertexShader = `#version 300 es
layout (location = 0) in vec3 aPos;
layout (location = 1) in vec3 aColor;
layout (location = 2) in vec2 aTexCoords;
layout (location = 3) in vec3 aNormal;

out vec3 ourColor;
out vec2 TexCoords;
out vec3 place;
out vec3 Normal;
out vec3 inCube;

uniform mat4 projection;
uniform mat4 models[10];
uniform mat4 view;
uniform int number; // of the cube, or -1 for the background

void main()
{
	TexCoords = aTexCoords;
	ourColor = aColor;
	if (number < 0)
	{
		gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 1.0, 1.0);
		return;
	}
	mat4 model = models[number];
	inCube = aPos;
	place = vec3(model * vec4(aPos, 1.0));
	Normal = mat3(model) * aNormal;
	gl_Position = projection * view * vec4(place, 1.0);
}`;
const fragmentShader = `#version 300 es
precision highp float;
precision highp int;
out vec4 FragColor;

in vec2 TexCoords;
in vec3 ourColor;
in vec3 place;
in vec3 Normal;
in vec3 inCube;

uniform sampler2D container_texture;
uniform sampler2D face_texture;
uniform float alpha;
uniform mat4 models[10];
uniform mat4 view;
uniform int number;
uniform vec2 size;

const vec3 lightPos = vec3(-3.4, 4.2, 4.0);
const vec3 lightColor = vec3(1.0, 0.90, 0.76);

vec3 toLinear(vec3 color) { return pow(color, vec3(2.2)); }

float hash(vec2 p)
{
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

// The blue of the lesson, with light from the upper left and dark corners
vec3 background(vec2 at)
{
	float wide = size.x / size.y;
	vec2 p = (at - vec2(0.36, 0.66)) * vec2(wide, 1.0);
	vec3 color = mix(vec3(0.0022, 0.0042, 0.0090), vec3(0.010, 0.034, 0.072), exp(-dot(p, p) * 2.8));
	return color + vec3(0.022, 0.032, 0.040) * exp(-dot(p, p) * 9.0);
}

// Follows a line from the wall of a cube to the lamp. A cube in between takes the light. A line that
// only just misses it gets a part of it, so the shadow has a soft edge
float shadow(vec3 from, vec3 to)
{
	float seen = 1.0;
	for (int i = 0; i < 10; i++)
	{
		if (i == number) continue;
		vec3 start = (from - models[i][3].xyz) * mat3(models[i]);
		vec3 way = to * mat3(models[i]);
		way = mix(vec3(1e-4), way, step(1e-4, abs(way)));
		vec3 middle = -start / way;
		vec3 reach = 0.5 / abs(way);
		vec3 near = middle - reach;
		vec3 far = middle + reach;
		float into = max(max(near.x, near.y), near.z);
		float out_ = min(min(far.x, far.y), far.z);
		if (out_ < 0.0 || into > 1.0) continue;
		seen = min(seen, smoothstep(-0.04, 0.05, into - out_));
	}
	return seen;
}

// Corners between cubes that are close get less light from around
float open(vec3 from, vec3 normal)
{
	float covered = 0.0;
	for (int i = 0; i < 10; i++)
	{
		if (i == number) continue;
		vec3 way = models[i][3].xyz - from;
		float d2 = dot(way, way);
		covered += max(dot(normal, way) / sqrt(d2), 0.0) * 0.42 / (d2 + 0.05);
	}
	return 1.0 / (1.0 + covered * 1.6);
}

// The planks of the picture stand out: brighter places are higher
vec3 withPlanks(vec3 normal)
{
	vec3 sx = dFdx(place);
	vec3 sy = dFdy(place);
	float height = dot(texture(container_texture, TexCoords).rgb, vec3(0.33));
	float hx = dot(texture(container_texture, TexCoords + dFdx(TexCoords)).rgb, vec3(0.33)) - height;
	float hy = dot(texture(container_texture, TexCoords + dFdy(TexCoords)).rgb, vec3(0.33)) - height;
	vec3 r1 = cross(sy, normal);
	vec3 r2 = cross(normal, sx);
	float det = dot(sx, r1);
	return normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * 0.016);
}

void main()
{
	vec3 color;
	if (number < 0) color = background(gl_FragCoord.xy / size);
	else
	{
		vec3 camera = -view[3].xyz * mat3(view);
		vec3 toCamera = normalize(camera - place);
		float away = length(camera - place);

		vec4 face = texture(face_texture, TexCoords);
		float isFace = alpha * face.a;
		vec3 wood = toLinear(texture(container_texture, TexCoords).rgb) * 3.6;
		vec3 mixed = pow(ourColor / max(max(ourColor.r, ourColor.g), ourColor.b), vec3(1.8));
		vec3 paint = mix(wood * mix(vec3(1.0), mixed, 0.86), toLinear(face.rgb) * mix(vec3(1.0), mixed, 0.42), isFace);

		// The edges are a little round, so they catch the light
		vec3 flat_ = normalize(Normal);
		vec3 edge = smoothstep(vec3(0.462), vec3(0.5), abs(inCube)) * sign(inCube);
		vec3 rounded = normalize(flat_ + mat3(models[number]) * edge * 0.55 - flat_ * 0.55);
		vec3 normal = normalize(mix(withPlanks(rounded), rounded, isFace));

		vec3 way = lightPos - place;
		vec3 toLight = normalize(way);
		float lit = shadow(place + flat_ * 0.002, way) * smoothstep(0.0, 0.12, dot(flat_, toLight) + 0.06);
		float power = 74.0 / (12.0 + dot(way, way));
		vec3 direct = lightColor * power * lit;

		float shine = mix(26.0, 90.0, isFace);
		float spec = pow(max(dot(normal, normalize(toLight + toCamera)), 0.0), shine) * mix(0.16, 0.26, isFace);
		float rim = pow(1.0 - max(dot(rounded, toCamera), 0.0), 5.0);
		float free = open(place, normal);
		vec3 around = mix(vec3(0.030, 0.034, 0.070), vec3(0.085, 0.13, 0.21), normal.y * 0.5 + 0.5) * free;

		color = paint * (direct * max(dot(normal, toLight), 0.0) + around);
		color += direct * spec + vec3(0.10, 0.26, 0.55) * rim * free * 0.4;
		color += toLinear(face.rgb) * mixed * isFace * 0.05; // The faces glow a little

		// Far cubes disappear in the air
		color = mix(background(gl_FragCoord.xy / size), color, exp(-max(away - 3.5, 0.0) * 0.10));
	}
	color = 1.0 - exp(-color * 1.5);
	FragColor = vec4(pow(color, vec3(1.0 / 2.2)) + (hash(gl_FragCoord.xy * 0.017) - 0.5) / 200.0, 1.0);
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
  // Where all four corners are the same is outside
  const normal = [0, 1, 2].map((axis) => (places.every((at) => at[axis] === places[0][axis]) ? places[0][axis] * 2 : 0));
  return [0, 1, 2, 2, 3, 0].flatMap((i) => [...places[i], ...corners[i], ...normal]);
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

  const program = createProgram(gl, vertexShader, fragmentShader);
  const place = (name: string) => gl.getUniformLocation(program, name);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  for (const [i, size, start] of [[0, 3, 0], [1, 3, 3], [2, 2, 6], [3, 3, 8]]) {
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 44, start * 4);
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
  gl.depthFunc(gl.LEQUAL); // The background is as far as possible

  const [projection, view, models, alpha, number, size] = ["projection", "view", "models", "alpha", "number", "size"].map(place);
  const turn = { x: 0, y: 0 };
  let time = 5.5; // The faces show first
  let last = 0;
  let frame = 0;
  let isOnScreen = true;
  let sharpest = 2; // How many pixels go into one of the page
  let slow = 0;

  function draw(now: number) {
    frame = 0;
    if (!isChosen() || !isOnScreen) return void (last = 0);
    if (last && !reducedMotion.matches) time += Math.min(now - last, 100) / 1000;
    // An old phone draws fewer pixels, so the cubes still turn smoothly
    if (last) slow = Math.max(slow + (now - last > 30 ? 1 : -1), 0);
    if (slow > 20) sharpest = 1;
    last = now;
    const scale = Math.min(devicePixelRatio, sharpest);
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
    gl!.uniform2f(size, width, height);
    // Each cube needs to know all the others, for their shadows
    gl!.uniformMatrix4fv(models, false, cubePositions.flatMap((position, i) => rotateAt(position, (-55 * Math.PI * time) / 180, [1, i, 0.32])));
    for (const i of cubePositions.keys()) {
      gl!.uniform1i(number, i);
      gl!.drawArrays(gl!.TRIANGLES, 0, 36);
    }
    gl!.uniform1i(number, -1);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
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
