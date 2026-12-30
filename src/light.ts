import { reducedMotion } from "./dom";
import { createProgram } from "./shader";

const vertexShader = `#version 300 es
void main()
{
	// One big triangle over everything
	gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

// Everything has the same places as in the lesson: a window with 440 rows, and x = 290 in its middle.
// z comes out of the wall. The colors are linear until the last lines
const fragmentShader = `#version 300 es
precision highp float;
out vec4 FragColor;

uniform vec2 size;
uniform vec3 light;
uniform float level;
uniform sampler2D lamp;
uniform vec3 keys[10];
uniform int pressed;

const vec2 bulb = vec2(297.0, 97.0);
const float radius = 77.0;
const vec3 lightPos = vec3(297.0, 108.0, 62.0);
const vec3 wall = vec3(0.60, 0.52, 0.50);
const vec3 night = vec3(0.0040, 0.0056, 0.0086); // #0d1117

vec3 toLinear(vec3 color) { return pow(color, vec3(2.2)); }

float hash(vec2 p)
{
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float noise(vec2 p)
{
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// How high the plaster of the wall is
float plaster(vec2 p)
{
	return noise(p * 0.035) * 5.0 + noise(p * 0.11 + 7.0) * 1.3 + noise(p * 0.42) * 0.28;
}

float roundedBox(vec2 p, vec2 halfSize, float corner)
{
	vec2 d = abs(p) - halfSize + corner;
	return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - corner;
}

// The nearest of the ten buttons: two rows with five, 70 apart
ivec2 nearestKey(vec2 p)
{
	return clamp(ivec2(floor((p - vec2(120.0, 290.0)) / 70.0)), ivec2(0), ivec2(4, 1));
}

float keyDistance(vec2 p)
{
	return roundedBox(p - (vec2(155.0, 325.0) + vec2(nearestKey(p)) * 70.0), vec2(25.0), 7.5);
}

// The glass of the lamp: a ball that flows into its neck
float glassDistance(vec2 p)
{
	float ball = length(p - bulb) - radius;
	float neck = roundedBox(p - vec2(297.0, 178.0), vec2(26.0, 22.0), 2.0);
	float h = clamp(0.5 + 0.5 * (neck - ball) / 26.0, 0.0, 1.0);
	return mix(neck, ball, h) - 26.0 * h * (1.0 - h) * 0.6;
}

float segment(vec2 p, vec2 a, vec2 b)
{
	vec2 ab = b - a;
	return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0));
}

// Soft shadows: walk from the wall to the lamp, and look how much the buttons cover. The farther
// a button is away, the softer is its shadow, because the lamp is big
float shadow(vec2 p)
{
	const float height = 15.0;
	vec3 way = lightPos - vec3(p, 0.0);
	float seen = 1.0;
	for (int i = 1; i <= 16; i++)
	{
		float t = (height / way.z) * float(i) / 16.0;
		float walked = length(way.xy) * t;
		seen = min(seen, smoothstep(-1.0, 1.0, keyDistance(p + way.xy * t) / (1.5 + walked * 0.3) + 0.1));
	}
	return seen;
}

// The socket below the glass covers the light too
float socketShadow(vec2 p)
{
	float below = max(p.y - 205.0, 0.0);
	float wide = 22.0 + below * 0.42;
	float across = (p.x - 297.0) / wide;
	return 1.0 - 0.62 * exp(-across * across * 1.6) * smoothstep(0.0, 35.0, below) * exp(-below / 260.0);
}

void main()
{
	float scale = 440.0 / size.y;
	vec2 p = vec2((gl_FragCoord.x - size.x * 0.5) * scale + 290.0, (size.y - gl_FragCoord.y) * scale);
	vec3 power = light * level;

	// The wall
	float e = 0.6;
	float here = plaster(p);
	vec3 normal = normalize(vec3(here - plaster(p + vec2(e, 0)), here - plaster(p + vec2(0, e)), e * 3.2));
	vec3 way = (lightPos - vec3(p, 0.0)) / 100.0;
	float falloff = max(dot(normal, normalize(way)), 0.0) / (0.25 + 1.35 * pow(dot(way, way), 1.15));
	vec3 color = night + power * wall * falloff * shadow(p) * socketShadow(p);

	// The buttons
	float d = keyDistance(p);
	ivec2 key = nearestKey(p);
	int number = key.y * 5 + key.x;
	vec2 inKey = p - (vec2(155.0, 325.0) + vec2(key) * 70.0);
	float edge = smoothstep(-6.0, -0.5, d);
	vec2 outward = normalize(vec2(keyDistance(p + vec2(0.5, 0)) - keyDistance(p - vec2(0.5, 0)), keyDistance(p + vec2(0, 0.5)) - keyDistance(p - vec2(0, 0.5))) + 1e-5);
	vec3 keyNormal = normalize(vec3(outward * edge * 1.1 + inKey * 0.004, 1.0));
	vec3 keyWay = (lightPos - vec3(p, 11.0)) / 100.0;
	vec3 toLight = normalize(keyWay);
	float keyLight = max(dot(keyNormal, toLight), 0.0) / (0.35 + dot(keyWay, keyWay));
	float shine = pow(max(dot(keyNormal, normalize(toLight + vec3(0, 0, 1))), 0.0), 40.0);
	vec3 paint = toLinear(keys[number]);
	float bright = dot(power, vec3(0.3, 0.5, 0.2));
	vec3 keyColor = paint * (0.34 + 1.5 * bright * keyLight) + power * paint * keyLight + power * shine * 0.2;
	if (number == pressed) keyColor += paint * 0.35 * level;
	color = mix(color, keyColor, smoothstep(0.5, -0.5, d / max(scale, 0.5)));

	// The lamp, with the picture of the lesson: the glass, the wire in it, and the socket
	vec2 uv = (p - vec2(170.0, 20.0)) / 240.0;
	vec4 picture = all(greaterThan(uv, vec2(0))) && all(lessThan(uv, vec2(1))) ? texture(lamp, uv) : vec4(0);
	float isGlass = smoothstep(200.6, 199.4, p.y);
	float isWire = smoothstep(0.32, 0.12, picture.b) * isGlass;
	float isShine = smoothstep(0.55, 0.68, picture.b) * isGlass;
	vec2 ball = (p - bulb) / radius;
	float wire = min(segment(p, vec2(280, 157), vec2(314, 157)), min(segment(p, vec2(284, 157), vec2(284, 196)), segment(p, vec2(310, 157), vec2(310, 196))));
	vec3 white = mix(power, vec3(level), 0.72);
	float glass = glassDistance(p);

	vec3 inGlass = power * (0.42 + 0.55 * exp(-dot(ball, ball) * 1.4));
	inGlass += white * (0.95 * exp(-wire / 26.0) + 0.5 * exp(-wire / 7.0));
	inGlass += power * 0.5 * smoothstep(-9.0, 0.0, glass);
	inGlass += white * 0.35 * isShine;
	inGlass = mix(inGlass, white * 3.4 + 0.02, isWire);

	float round = (p.x - 297.0) / 27.0;
	float side = sqrt(max(1.0 - round * round, 0.0));
	vec3 socket = toLinear(picture.rgb) * (0.03 + 0.16 * side + power * (0.25 + 0.9 * exp(-(p.y - 200.0) / 26.0)) * (0.25 + 0.75 * side));
	socket += power * 0.35 * pow(max(1.0 - abs(round + 0.45) * 2.2, 0.0), 2.0);
	color = mix(color, mix(socket, inGlass, isGlass), picture.a);

	// The glow in the air around the glass
	float away = max(glass, 0.0);
	color += power * (0.20 * exp(-away / 9.0) + 0.13 * exp(-away / 38.0) + 0.035 * exp(-away / 120.0)) * mix(1.0, 0.35, picture.a);

	// Bright light becomes white slowly, like in a camera. The noise hides steps in the dark
	color = 1.0 - exp(-color * 1.55);
	color = pow(color, vec3(1.0 / 2.2)) + (hash(gl_FragCoord.xy * 0.017) - 0.5) / 200.0;
	FragColor = vec4(color, 1.0);
}`;

// Until you press a color, the lamp is warm like an old one
const warm = "255 190 84";
const parts = (color: string) => color.trim().split(/\s+/).map((part) => Number(part) / 255);

// Dark colors, like the blue, get more power
function power(color: string) {
  const [r, g, b] = parts(color).map((part) => part ** 2.2);
  const more = 1 / (0.3 + 0.7 * (0.3 * r + 0.55 * g + 0.15 * b));
  return [r, g, b].map((part) => part * more);
}

// How bright the lamp is after a press: it goes out, flickers once and is on
const flicker: [number, number][] = [[0, 0.3], [90, 0.08], [170, 0.75], [230, 0.35], [420, 1.12], [900, 1]];
function levelAt(time: number) {
  const next = flicker.findIndex(([at]) => at > time);
  if (next === -1) return 1;
  const [[from, a], [to, b]] = [flicker[next - 1], flicker[next]];
  return a + (b - a) * ((time - from) / (to - from));
}

export async function startLight(lamp: HTMLElement, buttons: HTMLButtonElement[]) {
  const canvas = lamp.querySelector("canvas")!;
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) throw new Error("No WebGL 2");
  const program = createProgram(gl, vertexShader, fragmentShader);
  const place = (name: string) => gl.getUniformLocation(program, name);

  const picture = new Image();
  picture.src = "/images/raylib-lamp.webp";
  await picture.decode();
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.uniform3fv(place("keys"), buttons.flatMap((button) => parts(button.style.getPropertyValue("--color"))));
  const [size, light, level, pressed] = ["size", "light", "level", "pressed"].map(place);

  let chosen = buttons.findIndex((button) => button.getAttribute("aria-pressed") === "true");
  let color = power(chosen < 0 ? warm : buttons[chosen].style.getPropertyValue("--color"));
  let since = -Infinity; // When the last color was pressed
  let frame = 0;

  function draw(now: number) {
    frame = 0;
    if (gl!.isContextLost() || !canvas.clientWidth) return;
    const scale = Math.min(devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl!.viewport(0, 0, width, height);
    }
    const time = reducedMotion.matches ? Infinity : Math.max(now - since, 0);
    gl!.uniform2f(size, width, height);
    gl!.uniform3fv(light, color);
    gl!.uniform1f(level, levelAt(time));
    gl!.uniform1i(pressed, chosen);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    lamp.classList.add("lit");
    if (time < 900) show(); // Then nothing changes, so it doesn't draw
  }

  function show() {
    frame ||= requestAnimationFrame(draw);
  }

  canvas.addEventListener("webglcontextlost", () => lamp.classList.remove("lit"));
  new ResizeObserver(show).observe(canvas);
  return (button: HTMLButtonElement) => {
    chosen = buttons.indexOf(button);
    color = power(button.style.getPropertyValue("--color"));
    since = performance.now();
    show();
  };
}
