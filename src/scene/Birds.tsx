import { useEffect, useMemo } from 'react';
import {
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from 'three';
import { birdShape, BODY_HALF_WIDTH, flock, LOOP_SWELL_M, LOOP_WOBBLE } from './birdFlight';
import { prefersReducedMotion, sceneTime } from './clock';
import type { FarmLayout } from './layout';

/** Against a low sun a bird is a dark shape, warmer than black. */
const PLUMAGE = '#2b2420';

const VERTEX = /* glsl */ `
  uniform float uTime;
  // Centre x, centre z, radius, height.
  attribute vec4 aLoop;
  // Turn rate, phase, wingspan, beats a second.
  attribute vec4 aWing;
  attribute float aGlide;
  #include <common>
  #include <fog_pars_vertex>

  void main() {
    float angle = aWing.y + aWing.x * uTime;
    float way = sign(aWing.x);
    float key = aWing.y * 3.0;

    // Round a loop that swells and shrinks, rising and falling a little as it goes.
    float radius = aLoop.z * (1.0 + ${LOOP_WOBBLE.toFixed(3)} * sin(angle * 2.0 + key));
    float radiusRate = aLoop.z * ${(LOOP_WOBBLE * 2).toFixed(3)} * cos(angle * 2.0 + key);
    vec2 out2 = vec2(cos(angle), sin(angle));
    vec2 round2 = vec2(-out2.y, out2.x);
    vec3 at = vec3(
      aLoop.x + out2.x * radius,
      aLoop.w + sin(angle * 3.0 + key) * ${LOOP_SWELL_M.toFixed(3)},
      aLoop.y + out2.y * radius
    );

    // Nose along the path, and a lean into the turn.
    vec2 heading = normalize(radiusRate * out2 + radius * round2) * way;
    vec3 fwd = vec3(heading.x, 0.0, heading.y);
    vec3 inward = vec3(-out2.x, 0.0, -out2.y);
    vec3 up = normalize(vec3(0.0, 0.92, 0.0) + inward * 0.39);
    vec3 side = normalize(cross(up, fwd));
    up = cross(fwd, side);

    // The wings hinge at the body. The tip trails the root, so the stroke rolls outward.
    float arm = max(abs(position.x) - ${BODY_HALF_WIDTH.toFixed(3)}, 0.0);
    float stroke = uTime * aWing.w * 6.2831853 + aWing.y * 11.0;
    // Soaring birds hold their wings out, and only now and then row for height.
    float effort = mix(1.0, smoothstep(0.35, 0.75, sin(uTime * 0.5 + aWing.y * 5.0)), aGlide);
    float lift = 0.13 + 0.1 * aGlide + sin(stroke - arm * 1.1) * 0.62 * effort;
    vec3 local = vec3(
      sign(position.x) * (min(abs(position.x), ${BODY_HALF_WIDTH.toFixed(3)}) + arm * cos(lift)),
      position.y + arm * sin(lift) - sin(stroke) * 0.05 * effort,
      position.z
    );
    local *= aWing.z * 0.5;

    vec3 world = at + side * local.x + up * local.y + fwd * local.z;
    vec4 mvPosition = viewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uPlumage;
  #include <common>
  #include <fog_pars_fragment>

  void main() {
    gl_FragColor = vec4(uPlumage, 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/**
 * Birds over the farm. Each one's whole flight is worked out on the graphics
 * card from the shared clock, so a sky full of them costs one draw call and
 * no work per frame.
 */
export function Birds({ layout }: { layout: FarmLayout }) {
  const geometry = useMemo(() => {
    const birds = flock(layout);
    const shape = birdShape();
    const built = new InstancedBufferGeometry();
    built.setAttribute('position', new Float32BufferAttribute(shape.positions, 3));
    built.setIndex(shape.indices);
    built.setAttribute(
      'aLoop',
      new InstancedBufferAttribute(
        new Float32Array(birds.flatMap((b) => [b.centreX, b.centreZ, b.radius, b.height])),
        4,
      ),
    );
    built.setAttribute(
      'aWing',
      new InstancedBufferAttribute(new Float32Array(birds.flatMap((b) => [b.turn, b.phase, b.span, b.beat])), 4),
    );
    built.setAttribute('aGlide', new InstancedBufferAttribute(new Float32Array(birds.map((b) => b.glide)), 1));
    built.instanceCount = birds.length;
    return built;
  }, [layout]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        side: DoubleSide,
        fog: true,
        toneMapped: false,
        uniforms: {
          ...UniformsUtils.clone(UniformsLib.fog),
          uTime: sceneTime,
          uPlumage: { value: new Color(PLUMAGE) },
        },
      }),
    [],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  // A bird hung still in the air is worse than no bird, so less motion means none.
  if (prefersReducedMotion()) return null;

  // Every corner is moved in the shader, so the mesh has no bounds worth culling by.
  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
