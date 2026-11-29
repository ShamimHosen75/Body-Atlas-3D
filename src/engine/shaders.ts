/**
 * Every anatomical piece lives in a few large merged buffers. Each vertex knows
 * its piece index (`partId`), and per-piece state (offset, scale, colour,
 * selection) is read from small float textures. That keeps draw calls to one
 * per chunk while still letting every piece move and react on its own.
 */
const partLookup = /* glsl */ `
  attribute float partId;
  uniform sampler2D tOffset;   // xyz: world offset, w: visibility (0-1)
  uniform sampler2D tCenter;   // xyz: rest centre,  w: selection (0-1)
  uniform sampler2D tColor;    // rgb: tissue colour
  uniform float uTexSize;

  ivec2 partCoord(float id) {
    float s = uTexSize;
    return ivec2(int(mod(id, s)), int(floor(id / s)));
  }

  vec3 partPosition(out float vis, out float sel, out vec3 color) {
    ivec2 uv = partCoord(partId);
    vec4 o = texelFetch(tOffset, uv, 0);
    vec4 c = texelFetch(tCenter, uv, 0);
    color = texelFetch(tColor, uv, 0).rgb;
    vis = smoothstep(0.0, 1.0, o.w);
    sel = c.w;
    // Back-out overshoot so pieces "pop" when they appear.
    float pop = vis + sin(vis * 3.14159) * 0.12;
    return c.xyz + (position - c.xyz) * pop + o.xyz;
  }
`;

export const atlasVertex = /* glsl */ `
  ${partLookup}
  uniform float uHover;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vColor;
  varying float vSel;
  varying float vHover;
  varying float vWorldY;

  void main() {
    float vis; float sel; vec3 color;
    vec3 p = partPosition(vis, sel, color);
    if (vis < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec4 world = modelMatrix * vec4(p, 1.0);
    vec4 view = viewMatrix * world;
    vViewPos = view.xyz;
    vNormal = normalize(normalMatrix * normal);
    vColor = color;
    vSel = sel;
    vHover = abs(partId - uHover) < 0.5 ? 1.0 : 0.0;
    vWorldY = world.y;
    gl_Position = projectionMatrix * view;
  }
`;

export const atlasFragment = /* glsl */ `
  uniform float uTime;
  uniform float uFocus;
  uniform float uReveal;
  uniform vec3 uAccent;
  uniform vec3 uAccent2;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vColor;
  varying float vSel;
  varying float vHover;
  varying float vWorldY;

  void main() {
    // Intro: the body is "printed" from the feet up.
    float edge = uReveal - vWorldY;
    if (edge < 0.0) discard;

    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(-vViewPos);

    vec3 key = normalize(vec3(-0.45, 0.75, 0.55));
    vec3 fill = normalize(vec3(0.7, 0.1, 0.4));
    vec3 back = normalize(vec3(0.1, 0.4, -1.0));

    float wrapKey = pow(clamp(dot(N, key) * 0.6 + 0.4, 0.0, 1.0), 1.4);
    float wrapFill = clamp(dot(N, fill) * 0.5 + 0.5, 0.0, 1.0);
    float spec = pow(max(dot(N, normalize(key + V)), 0.0), 36.0);
    float fres = pow(1.0 - max(dot(N, V), 0.0), 2.6);
    float rimBack = pow(max(dot(N, back), 0.0), 2.0) * fres;

    vec3 base = vColor;
    vec3 col = base * (0.2 + wrapKey * 0.85 + wrapFill * 0.18);
    col += spec * 0.22;
    col += fres * mix(base, uAccent, 0.55) * 0.42;
    col += rimBack * uAccent2 * 0.35;

    // Focus mode: everything not selected sinks into a cool, dark ghost.
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 ghost = vec3(lum) * vec3(0.32, 0.38, 0.46) + fres * uAccent * 0.08;
    col = mix(col, ghost, uFocus * (1.0 - vSel) * 0.82);

    // Selection: breathing cyan energy along the silhouette.
    float pulse = 0.55 + 0.45 * sin(uTime * 3.2);
    col = mix(col, col * 0.75 + uAccent * 0.35, vSel * 0.45);
    col += vSel * fres * uAccent * (0.9 + pulse * 0.8);

    // Hover: lift and outline.
    col += vHover * (0.07 + fres * uAccent * 0.9);

    // Reveal front: a bright scan line just below the printing edge.
    float band = smoothstep(0.05, 0.0, edge);
    col += band * mix(uAccent, vec3(1.0), 0.35) * 1.4;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const pickVertex = /* glsl */ `
  ${partLookup}
  varying float vId;
  void main() {
    float vis; float sel; vec3 color;
    vec3 p = partPosition(vis, sel, color);
    if (vis < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vId = partId + 1.0;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
  }
`;

export const pickFragment = /* glsl */ `
  varying float vId;
  void main() {
    float id = floor(vId + 0.5);
    float r = mod(id, 256.0);
    float g = mod(floor(id / 256.0), 256.0);
    float b = floor(id / 65536.0);
    gl_FragColor = vec4(r / 255.0, g / 255.0, b / 255.0, 1.0);
  }
`;

export const floorVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const floorFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uAccent;
  uniform vec3 uAccent2;
  varying vec2 vUv;
  #define PI 3.14159265

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float a = atan(vUv.y, vUv.x);

    // Concentric rings, a few brighter "major" rings.
    float rings = smoothstep(0.012, 0.0, abs(fract(r * 9.0) - 0.5) - 0.47);
    float major = smoothstep(0.01, 0.0, abs(r - 0.34)) + smoothstep(0.008, 0.0, abs(r - 0.62)) * 0.7;
    // Tick marks around the outer ring, slowly turning.
    float ticks = step(0.9, fract((a + uTime * 0.05) / (2.0 * PI) * 120.0)) * smoothstep(0.86, 0.87, r) * smoothstep(0.93, 0.92, r);
    // A sweeping radar arm.
    float sweepAngle = mod(a - uTime * 0.6, 2.0 * PI);
    float sweep = smoothstep(1.2, 0.0, sweepAngle) * smoothstep(1.0, 0.2, r) * 0.35;
    // Soft glow pool under the feet.
    float pool = exp(-r * r * 9.0) * 0.55;

    float fade = smoothstep(1.0, 0.25, r);
    vec3 col = uAccent * (rings * 0.22 + major * 0.5 + ticks * 0.6 + sweep) * fade;
    col += mix(uAccent2, uAccent, 0.4) * pool * 0.35;
    float alpha = clamp((rings * 0.22 + major * 0.5 + ticks * 0.6 + sweep) * fade + pool * 0.3, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha * uOpacity);
  }
`;

export const dustVertex = /* glsl */ `
  attribute float seed;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTime * (0.03 + seed * 0.05), 2.6) - 0.2;
    p.x += sin(uTime * 0.3 + seed * 20.0) * 0.05;
    p.z += cos(uTime * 0.25 + seed * 13.0) * 0.05;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.5 + seed * 3.0) * uPixelRatio * (2.2 / -mv.z);
    vAlpha = smoothstep(-0.2, 0.3, p.y) * smoothstep(2.4, 1.6, p.y) * (0.25 + 0.5 * seed);
  }
`;

export const dustFragment = /* glsl */ `
  uniform vec3 uAccent;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uAccent, a * vAlpha * uOpacity);
  }
`;
