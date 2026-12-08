import { useEffect, useMemo } from 'react';
import { BackSide, Color, ShaderMaterial, Vector3 } from 'three';
import type { Atmosphere } from './atmosphere';
import { sceneTime } from './clock';

const VERTEX = /* glsl */ `
  varying vec3 vDir;

  void main() {
    vDir = position;
    // Rotation only, pushed to the far plane: the dome is always centred on
    // the camera and nothing can ever be behind it.
    vec4 clip = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
    gl_Position = clip.xyww;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uHaze;
  uniform vec3 uGlow;
  uniform vec3 uDisc;
  uniform vec3 uCloudLit;
  uniform vec3 uCloudShade;
  uniform vec3 uSun;
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float sum = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += amplitude * noise(p);
      p = p * 2.02 + vec2(7.3, 1.7);
      amplitude *= 0.5;
    }
    return sum;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    float s = max(dot(d, uSun), 0.0);

    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.26, h));
    col = mix(col, uZenith, smoothstep(0.16, 0.8, h));

    // The sun warms the sky around it, most of all near the ground.
    float low = 1.0 - smoothstep(0.0, 0.45, h);
    col += uGlow * (pow(s, 5.0) * 0.3 * (0.4 + 0.6 * low) + pow(s, 40.0) * 0.45);

    // High streaked cloud, drifting.
    if (h > 0.0) {
      vec2 uv = d.xz / (h + 0.18);
      uv += vec2(uTime * 0.004, uTime * 0.0015);
      float c = fbm(uv * vec2(0.7, 1.9) + 3.0);
      float cover = smoothstep(0.5, 0.8, c) * smoothstep(0.03, 0.2, h) * (1.0 - smoothstep(0.5, 0.95, h));
      vec3 cloud = mix(uCloudShade, uCloudLit, clamp(pow(s, 2.0) * 1.3 + 0.15, 0.0, 1.0));
      col = mix(col, cloud, cover * 0.7);
    }

    // The disc, with a soft limb and a little bloom.
    col = mix(col, uDisc, smoothstep(0.99962, 0.99982, s));
    col += uDisc * pow(s, 900.0) * 0.5;

    // Dust along the ground closes the horizon and meets the fog on the sand.
    float dust = 1.0 - smoothstep(-0.01, 0.085, h);
    col = mix(col, uHaze + uGlow * pow(s, 6.0) * 0.25, dust);

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/** A painted sky: gradient, sun, drifting cloud and dust at the horizon. */
export function Sky({ atmosphere }: { atmosphere: Atmosphere }) {
  const material = useMemo(() => {
    const { sky } = atmosphere;
    return new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: BackSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      uniforms: {
        uZenith: { value: new Color(sky.zenith) },
        uMid: { value: new Color(sky.mid) },
        uHorizon: { value: new Color(sky.horizon) },
        uHaze: { value: new Color(atmosphere.haze) },
        uGlow: { value: new Color(sky.glow) },
        uDisc: { value: new Color(sky.disc) },
        uCloudLit: { value: new Color(sky.cloudLit) },
        uCloudShade: { value: new Color(sky.cloudShade) },
        uSun: { value: new Vector3(...atmosphere.sun) },
        uTime: sceneTime,
      },
    });
  }, [atmosphere]);

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material} renderOrder={-1000} frustumCulled={false}>
      <sphereGeometry args={[1, 32, 20]} />
    </mesh>
  );
}
