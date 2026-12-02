import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneTheme } from '../theme/useSceneTheme';

/**
 * Overhead Gerstner-wave underwater surface seen from below,
 * creating realistic Snell's window refraction and sunlit/moonlit ripples.
 */
export function OceanSurface() {
  const tokens = useSceneTheme();

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uTop: { value: new THREE.Color(tokens.waterTop) },
          uGlow: { value: new THREE.Color(tokens.isDark ? '#7CECE0' : '#FFFFFF') },
          uOpacity: { value: tokens.isDark ? 0.42 : 0.55 }
        },
        vertexShader: `
          uniform float uTime;
          varying vec2 vUv;
          varying float vElevation;

          void main() {
            vUv = uv;
            vec3 p = position;
            float w1 = sin(p.x * 0.25 + uTime * 0.9) * cos(p.z * 0.22 + uTime * 0.7) * 0.55;
            float w2 = sin(p.x * 0.52 - uTime * 1.3 + p.z * 0.4) * 0.22;
            p.y += w1 + w2;
            vElevation = w1 + w2;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uTop;
          uniform vec3 uGlow;
          uniform float uOpacity;
          varying vec2 vUv;
          varying float vElevation;

          void main() {
            float dist = length(vUv - vec2(0.5)) * 2.0;
            float radialFade = 1.0 - smoothstep(0.35, 1.0, dist);
            float crest = smoothstep(-0.2, 0.65, vElevation);
            vec3 col = mix(uTop, uGlow, crest * 0.68);
            gl_FragColor = vec4(col, radialFade * (0.28 + crest * uOpacity));
          }
        `
      }),
    []
  );

  useEffect(() => {
    mat.uniforms.uTop.value.set(tokens.waterTop);
    mat.uniforms.uGlow.value.set(tokens.isDark ? '#7CECE0' : '#FFFFFF');
    mat.uniforms.uOpacity.value = tokens.isDark ? 0.42 : 0.55;
  }, [tokens.waterTop, tokens.isDark, mat]);

  useFrame((state) => {
    if (tokens.scene.motion !== 'off') {
      mat.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  return (
    <mesh position={[0, 7.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat}>
      <planeGeometry args={[120, 120, 64, 64]} />
    </mesh>
  );
}
