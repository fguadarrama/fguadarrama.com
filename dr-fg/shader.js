/* Noise and Aurora curtain field adapted from GradFlow 0.4.0, by Meer Bahadin (MIT).
   Source: https://github.com/meerbahadin/gradflow
   Notice: assets/GRADFLOW-NOTICE.txt.
   Reference-image color fields, spatial fitting and composition are local adaptations. */
window.ReferenceAuroraShaders = Object.freeze({
  vertex: `attribute vec2 position;
varying vec2 vUv;
void main(){vUv=position*.5+.5;gl_Position=vec4(position,0.,1.);}
`,
  fragment: `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float u_time;
uniform vec2 u_resolution;
uniform float u_anchor;
uniform float u_motion;
uniform vec3 u_density; // ivory, pale blue, cobalt
uniform float u_scale;
uniform float u_noise;
uniform vec3 u_cream;
uniform vec3 u_pale;
uniform vec3 u_cobalt;
uniform vec3 u_pointer;
uniform vec2 u_offset;
uniform float u_directional;
uniform sampler2D u_reference;
uniform float u_has_reference;
uniform vec3 u_effects; // organic deformation, drift, breathing
uniform float u_pointerRadius;
uniform float u_pointerMode;
uniform float u_reading;
uniform vec4 u_readingGeometry; // viewport center x/y, expansion x/y
uniform float u_readingRotation;
uniform float u_readingFalloff;
uniform vec2 u_readingBlur;
uniform float u_exposure;
varying vec2 vUv;
  float noise(vec2 st) {
    return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453);
  }

  vec2 hash(vec2 p) {
    p = vec2(dot(p, vec2(2127.1, 81.17)), dot(p, vec2(1269.5, 283.37)));
    return fract(sin(p) * 43758.5453);
  }

  float advancedNoise(in vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);

    vec2 u = f * f * (3.0 - 2.0 * f);
    float n = mix(mix(dot(-1.0 + 2.0 * hash(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
                      dot(-1.0 + 2.0 * hash(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
                  mix(dot(-1.0 + 2.0 * hash(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
                      dot(-1.0 + 2.0 * hash(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x), u.y);
    return 0.5 + 0.5 * n;
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 4; i++) {
      value += amplitude * advancedNoise(p);
      p *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }
// GradFlow Aurora's curtain displacement, shimmer and light envelope.
vec3 auroraFlow(vec2 uv, float time) {
  float t = time * 0.4;
  float curve = fbm(vec2(uv.x * 2.0 * u_scale + t * 0.5, t * 0.3)) - 0.5;
  float y = uv.y + curve * 0.5;
  float band = smoothstep(0.15, 0.55, y) * (1.0 - smoothstep(0.6, 1.05, y));
  float shimmer = fbm(vec2(uv.x * 5.0 * u_scale - t * 0.8, y * 3.0 + t * 0.5));
  return vec3(curve, shimmer, band * (0.5 + 0.9 * shimmer));
}
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 pointerDelta = uv - u_pointer.xy;
  pointerDelta.x *= u_resolution.x / max(u_resolution.y, 1.0);
  float lens = exp(-dot(pointerDelta, pointerDelta) / (u_pointerRadius*u_pointerRadius)) * u_pointer.z;
  uv -= (uv - u_pointer.xy) * lens * 0.4 * u_pointerMode;
  float ratio = u_resolution.x / max(u_resolution.y, 1.0);
  float sourceRatio = 1344.0 / 756.0;
  vec2 visibleArea = vec2(min(1.0, ratio / sourceRatio), min(1.0, sourceRatio / ratio));
  vec2 p = uv * visibleArea + (vec2(1.0) - visibleArea) * vec2(u_anchor, 0.5);
  p = (p - vec2(0.5)) * (u_scale / 1.2) + vec2(0.5);
  if (u_reading > 0.5) {
    // Enlarge and reposition the reference's actual blue smoke, in viewport space.
    // This is a still endpoint editor, not a solid overlay over the background.
    vec2 d = uv - u_readingGeometry.xy;
    float a = u_readingRotation;
    vec2 rotatedUv = vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a));
    p = vec2(0.735,0.315) + rotatedUv / u_readingGeometry.zw;
  }
  vec3 flow = auroraFlow(p, u_time);
  vec3 origin = auroraFlow(p, 0.0);
  // Visible drifting and breathing, with independent amplitude and clock speed.
  p += (flow.xy - origin.xy) * vec2(0.42, 0.28) * u_motion * u_effects.x;
  p += vec2(sin(u_time * 0.63) * 0.055, sin(u_time * 0.47) * 0.04) * u_motion * u_effects.y * (1.0 - u_directional);
  p -= u_offset;
  float ivory = max(u_density.x, 0.01);
  float spread = inversesqrt(max(ivory, 0.35));
  float breathing = 1.0 + sin(u_time * 0.52) * 0.12 * u_motion * u_effects.z;
  vec2 delta = p - vec2(0.662920099, 0.331507346);
  // Periodic field: directional movement re-enters smoothly at the opposite edge.
  delta = mod(delta + 1.0, 2.0) - 1.0;
  float angle = -0.359433613;
  vec2 rotated = vec2(delta.x * cos(angle) + delta.y * sin(angle), -delta.x * sin(angle) + delta.y * cos(angle));
  vec2 deepDistance = rotated / (vec2(0.276491695, 0.256171603) * spread * breathing * sqrt(max(u_density.z, 0.01)));
  float deep = 1.025775623 * exp(-pow(dot(deepDistance, deepDistance), 1.512433829));
  deep = clamp(deep * u_density.z * (1.0 + (flow.z - origin.z) * 0.18 * u_motion), 0.0, 1.0);
  if (u_reading > 0.5) deep = pow(deep,u_readingFalloff);
  vec2 lightCenter = vec2(0.359451544, 0.589414548) + vec2(sin(u_time * 0.38), cos(u_time * 0.43) - 1.0) * 0.035 * u_motion;
  vec2 lightDelta = mod(p - lightCenter + 1.0, 2.0) - 1.0;
  vec2 lightDistance = lightDelta / (vec2(0.250342622, 0.499809176) * spread * sqrt(max(u_density.y, 0.01)));
  float light = clamp(0.907961845 * u_density.y * exp(-dot(lightDistance, lightDistance)), 0.0, 1.0);
  vec3 cream = u_cream;
  vec3 cobalt = u_cobalt;
  vec3 pale = u_pale;
  vec3 base = u_density.x > 0.0 ? cream : mix(pale, cobalt, u_density.z / max(u_density.y + u_density.z, 0.001));
  vec3 color = mix(base, cobalt, deep);
  color = mix(color, pale, light);
  if (u_has_reference > 0.5) {
    // At t=0, scale=1.2 and density=1, sample the exact reference composition.
    // Mirrored tiling keeps directional movement continuous across image edges.
    vec2 samplePoint = (p - vec2(0.662920099, 0.331507346)) / breathing + vec2(0.662920099, 0.331507346);
    vec2 sampleUv = 1.0 - abs(mod(samplePoint, 2.0) - 1.0);
    vec3 source = texture2D(u_reference, sampleUv).rgb;
    if (u_reading > 0.5) {
      // Smooth the enlarged reference grain without blurring text or the UI.
      vec2 b = u_readingBlur;
      source = source * 0.25;
      source += (texture2D(u_reference,sampleUv+vec2(b.x,0.)).rgb+texture2D(u_reference,sampleUv-vec2(b.x,0.)).rgb+
        texture2D(u_reference,sampleUv+vec2(0.,b.y)).rgb+texture2D(u_reference,sampleUv-vec2(0.,b.y)).rgb)*0.125;
      source += (texture2D(u_reference,sampleUv+b).rgb+texture2D(u_reference,sampleUv-b).rgb+
        texture2D(u_reference,sampleUv+vec2(b.x,-b.y)).rgb+texture2D(u_reference,sampleUv+vec2(-b.x,b.y)).rgb)*0.0625;
    }
    vec3 sourceCream = vec3(238.0,234.0,222.0) / 255.0;
    vec3 sourceCobalt = vec3(7.0,61.0,172.0) / 255.0;
    vec3 sourcePale = vec3(203.0,217.0,227.0) / 255.0;
    vec3 a = sourceCobalt - sourceCream;
    vec3 b = sourcePale - sourceCream;
    vec3 d = source - sourceCream;
    float aa = dot(a,a), ab = dot(a,b), bb = dot(b,b);
    float determinant = max(aa*bb - ab*ab, 0.000001);
    vec2 weights = max(vec2((dot(a,d)*bb - dot(b,d)*ab), (dot(b,d)*aa - dot(a,d)*ab)) / determinant, 0.0);
    weights /= max(1.0, weights.x + weights.y);
    vec3 originalWeights = vec3(max(0.0,1.0-weights.x-weights.y),weights.y,weights.x);
    vec3 adjusted = originalWeights * u_density;
    if (u_reading > 0.5) adjusted.z = pow(originalWeights.z,u_readingFalloff) * u_density.z;
    float total = dot(adjusted,vec3(1.0));
    adjusted = total > 0.00001 ? adjusted/total : u_density/max(dot(u_density,vec3(1.0)),0.00001);
    vec3 residual = source - (sourceCream*originalWeights.x + sourcePale*originalWeights.y + sourceCobalt*originalWeights.z);
    // Reading preview keeps the fitted smoke field, with grain controlled below;
    // magnifying the photograph's residual would also magnify compression speckle.
    color = cream*adjusted.x + pale*adjusted.y + cobalt*adjusted.z + residual*(u_reading>0.5?0.0:1.0);
  }
  // GradFlow grain, stationary to avoid flicker at high densities.
  float grain = noise(gl_FragCoord.xy);
  color *= 1.0 - u_noise * 0.4 + u_noise * grain * 0.4;
  color *= u_exposure;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`
});
