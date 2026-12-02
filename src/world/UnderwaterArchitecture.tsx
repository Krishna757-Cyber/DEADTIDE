import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAtmosphereStore } from '../data/atmosphereStore';
import { useSceneTheme } from '../theme/useSceneTheme';
import { useQualityStore } from './QualityManager';
import {
  createBubbleTexture,
  createRadialFadeTexture,
  createSoftGlowTexture,
  loadTiledTexture
} from './RealisticMaterials';
import {
  createCausticStoneMaterial,
  createCurvedPanoramaDomeMaterial,
  createGodRayMaterial
} from './shaders';

/**
 * Seamless 360-degree curved underwater sunken-ruins dome + optional live NASA ocean dome.
 * Anchored around camera X/Z so panning or scrolling never reveals flat backdrop seams.
 */
export function OceanAtmosphereBackdrop() {
  const tokens = useSceneTheme();
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;
  const { camera } = useThree();
  const { assets, activeIndex, nasaEnabled } = useAtmosphereStore();
  const activeAsset = assets[activeIndex];
  const domeGroupRef = useRef<THREE.Group>(null);

  const abyssRuinsTex = useMemo(() => {
    const tex = new THREE.TextureLoader().load('/textures/abyss-ruins-backdrop.jpg', (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.needsUpdate = true;
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const daybreakRuinsTex = useMemo(() => {
    const tex = new THREE.TextureLoader().load('/textures/daybreak-ruins-backdrop.jpg', (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.needsUpdate = true;
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const domeMat = useMemo(
    () =>
      createCurvedPanoramaDomeMaterial(
        abyssRuinsTex,
        tokens.waterTop,
        tokens.waterMid,
        tokens.waterFloor,
        '#E2FFF8'
      ),
    []
  );

  const [nasaTexture, setNasaTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!nasaEnabled || !activeAsset || activeAsset.nasaId === 'LOCAL-OCEAN-01') {
      setNasaTexture(null);
      return;
    }

    let cancelled = false;
    let videoEl: HTMLVideoElement | null = null;

    if (activeAsset.videoUrl) {
      videoEl = document.createElement('video');
      videoEl.src = activeAsset.videoUrl;
      videoEl.crossOrigin = 'anonymous';
      videoEl.loop = true;
      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.play().catch(() => {});
      const vTex = new THREE.VideoTexture(videoEl);
      vTex.colorSpace = THREE.SRGBColorSpace;
      setNasaTexture(vTex);
    } else if (activeAsset.imageUrl) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin('anonymous');
      loader.load(
        activeAsset.imageUrl,
        (tex) => {
          if (cancelled) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          setNasaTexture(tex);
        },
        undefined,
        () => {
          if (!cancelled) setNasaTexture(null);
        }
      );
    }

    return () => {
      cancelled = true;
      if (videoEl) {
        videoEl.pause();
        videoEl.src = '';
      }
    };
  }, [nasaEnabled, activeAsset]);

  useEffect(() => {
    domeMat.uniforms.uMap.value = tokens.isDark ? abyssRuinsTex : daybreakRuinsTex;
    domeMat.uniforms.uTop.value.set(tokens.waterTop);
    domeMat.uniforms.uMid.value.set(tokens.waterMid);
    domeMat.uniforms.uFloor.value.set(tokens.waterFloor);
    domeMat.uniforms.uTint.value.set(tokens.isDark ? '#8CFFEE' : '#FFFFFF');
    domeMat.uniforms.uMixStrength.value = tokens.isDark ? 0.94 : 0.84;
    domeMat.uniforms.uExposure.value = tokens.isDark ? 2.05 : 1.04;
  }, [tokens, abyssRuinsTex, daybreakRuinsTex, domeMat]);

  useFrame((state) => {
    const cur = tokensRef.current;
    domeMat.uniforms.uMap.value = cur.isDark ? abyssRuinsTex : daybreakRuinsTex;
    domeMat.uniforms.uTop.value.set(cur.waterTop);
    domeMat.uniforms.uMid.value.set(cur.waterMid);
    domeMat.uniforms.uFloor.value.set(cur.waterFloor);
    domeMat.uniforms.uTint.value.set(cur.isDark ? '#8CFFEE' : '#FFFFFF');
    domeMat.uniforms.uMixStrength.value = cur.isDark ? 0.94 : 0.84;
    domeMat.uniforms.uExposure.value = cur.isDark ? 2.05 : 1.04;

    if (cur.scene.motion !== 'off') {
      domeMat.uniforms.uTime.value = state.clock.getElapsedTime();
    }
    if (domeGroupRef.current) {
      domeGroupRef.current.position.set(
        camera.position.x,
        camera.position.y * 0.24 - 4,
        camera.position.z
      );
    }
  });

  return (
    <group ref={domeGroupRef}>
      <mesh material={domeMat}>
        <sphereGeometry args={[128, 64, 48]} />
      </mesh>

      {nasaTexture && (
        <mesh rotation={[0, Math.PI, 0]}>
          <sphereGeometry args={[118, 48, 32]} />
          <meshBasicMaterial
            map={nasaTexture}
            color={tokens.isDark ? '#6EE7D8' : '#EBF9F7'}
            side={THREE.BackSide}
            transparent
            opacity={0.14}
            blending={tokens.isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

/**
 * Volumetric sunbeams descending across foreground, midground, and background depth layers.
 */
export function GodRays() {
  const tokens = useSceneTheme();
  const intensity = tokens.scene.lightRays;
  const mat = useMemo(
    () => createGodRayMaterial(tokens.isDark ? '#7CECE0' : '#FFFFFF', intensity),
    []
  );

  useEffect(() => {
    mat.uniforms.uIntensity.value = intensity;
    mat.uniforms.uColor.value.set(tokens.isDark ? '#7CECE0' : '#FFFFFF');
    mat.blending = tokens.isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
  }, [intensity, tokens.isDark, mat]);

  useFrame((state) => {
    if (tokens.scene.motion !== 'off') {
      mat.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  const rays = useMemo(
    () => [
      { x: -10, z: -22, rotZ: -0.22, rotY: 0.14, width: 8.5, height: 50 },
      { x: -1.5, z: -15, rotZ: -0.18, rotY: -0.08, width: 6.2, height: 46 },
      { x: 6.5, z: -19, rotZ: -0.2, rotY: 0.1, width: 9.0, height: 52 },
      { x: 11.4, z: -8.5, rotZ: -0.15, rotY: 0.18, width: 6.8, height: 42 },
      { x: 15.8, z: -14, rotZ: -0.19, rotY: -0.12, width: 7.4, height: 48 },
      { x: 21.5, z: -24, rotZ: -0.24, rotY: 0.05, width: 9.2, height: 54 },
      { x: 8.2, z: -3.5, rotZ: -0.13, rotY: 0.35, width: 4.8, height: 38 }
    ],
    []
  );

  if (intensity <= 0.02) return null;

  return (
    <group>
      {rays.map((r, idx) => (
        <mesh
          key={idx}
          position={[r.x, 7.5, r.z]}
          rotation={[0, r.rotY, r.rotZ]}
          material={mat}
        >
          <planeGeometry args={[r.width, r.height]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Multi-depth GPU-efficient microscopic underwater dust, soft bio-motes, and rising micro-bubbles.
 */
export function MarineSnowAndBubbles() {
  const tokens = useSceneTheme();
  const particleCap = useQualityStore((s) => s.particleCap);
  const maxSnowCount = Math.max(1, Math.round(particleCap * 0.6));
  const maxDustCount = Math.max(1, Math.round(particleCap * 0.42));
  const maxBubbleCount = 160;
  const count = Math.min(maxSnowCount, Math.round(maxSnowCount * tokens.scene.particleDensity));
  const dustCount = Math.min(maxDustCount, Math.round(maxDustCount * tokens.scene.particleDensity));
  const bubbleCount = Math.min(maxBubbleCount, Math.round(maxBubbleCount * tokens.scene.particleDensity));

  const snowRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);
  const bubbleRef = useRef<THREE.Points>(null);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);
  const bubbleTex = useMemo(() => createBubbleTexture(), []);

  const positions = useMemo(() => {
    const arr = new Float32Array(maxSnowCount * 3);
    for (let i = 0; i < maxSnowCount; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.346) * 43758.5453;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 68;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 36 - 5;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 60;
    }
    return arr;
  }, [maxSnowCount]);

  const dustPositions = useMemo(() => {
    const arr = new Float32Array(maxDustCount * 3);
    for (let i = 0; i < maxDustCount; i++) {
      const s1 = Math.sin(i * 63.17 + 4.1) * 28411.9;
      const s2 = Math.sin(i * 29.41 + 1.9) * 28411.9;
      const s3 = Math.sin(i * 88.73 + 7.3) * 28411.9;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 42 + 6;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 24 - 4;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 30 - 2;
    }
    return arr;
  }, [maxDustCount]);

  const bubblePositions = useMemo(() => {
    const arr = new Float32Array(maxBubbleCount * 3);
    for (let i = 0; i < maxBubbleCount; i++) {
      const s1 = Math.sin(i * 91.17) * 19432.51;
      const s2 = Math.sin(i * 44.83) * 19432.51;
      const s3 = Math.sin(i * 17.61) * 19432.51;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 38 + 4;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 28 - 6;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 28;
    }
    return arr;
  }, [maxBubbleCount]);

  useEffect(() => {
    if (snowRef.current) snowRef.current.geometry.setDrawRange(0, count);
  }, [count, maxSnowCount]);

  useEffect(() => {
    if (dustRef.current) dustRef.current.geometry.setDrawRange(0, dustCount);
  }, [dustCount, maxDustCount]);

  useEffect(() => {
    if (bubbleRef.current) bubbleRef.current.geometry.setDrawRange(0, bubbleCount);
  }, [bubbleCount]);

  useFrame((state, delta) => {
    if (tokens.scene.motion === 'off') return;
    const t = state.clock.getElapsedTime();
    if (snowRef.current) snowRef.current.rotation.y += delta * 0.008;
    if (dustRef.current) {
      dustRef.current.rotation.y -= delta * 0.011;
      dustRef.current.position.y = Math.sin(t * 0.35) * 0.35;
    }
    if (bubbleRef.current && bubbleCount > 0) {
      const pos = bubbleRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const active = Math.min(bubbleCount, pos.count);
      for (let i = 0; i < active; i++) {
        let y = pos.getY(i) + delta * 0.9;
        if (y > 9) y = -20;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  });

  return (
    <group>
      <points key={`snow-${maxSnowCount}`} ref={snowRef} visible={count > 0}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={maxSnowCount} array={positions} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          size={0.34}
          color={tokens.isDark ? '#CFFBF5' : '#FFFFFF'}
          transparent
          opacity={tokens.isDark ? 0.45 : 0.58}
          blending={tokens.isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      <points key={`dust-${maxDustCount}`} ref={dustRef} visible={dustCount > 0}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={maxDustCount} array={dustPositions} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          size={0.16}
          color={tokens.isDark ? '#7CECE0' : '#D9FFFA'}
          transparent
          opacity={tokens.isDark ? 0.62 : 0.48}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      <points key={`bubble-${maxBubbleCount}`} ref={bubbleRef} visible={bubbleCount > 0}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={maxBubbleCount}
            array={bubblePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={bubbleTex}
          size={0.26}
          color="#E8FFFA"
          transparent
          opacity={0.55}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

/**
 * Edge-faded sculpted seabed with animated GLSL caustics.
 */
export function SeabedNecropolis({ y = -21.2 }: { y?: number }) {
  const tokens = useSceneTheme();
  const albedoTex = useMemo(() => {
    const tex = loadTiledTexture('/textures/seabed-albedo.jpg', 3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  const normalTex = useMemo(() => loadTiledTexture('/textures/seabed-normal.jpg', 3, 3), []);
  const causticTex = useMemo(() => loadTiledTexture('/textures/water-caustics.jpg', 3, 3), []);
  const fadeAlpha = useMemo(() => createRadialFadeTexture(), []);

  useFrame((state) => {
    if (tokens.scene.motion === 'off') return;
    const t = state.clock.getElapsedTime();
    causticTex.offset.set(t * 0.02, Math.sin(t * 0.22) * 0.03);
  });

  return (
    <group position={[6, y, -4]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[86, 86, 24, 24]} />
        <meshStandardMaterial
          map={albedoTex}
          normalMap={normalTex}
          alphaMap={fadeAlpha}
          color={tokens.isDark ? '#21424A' : '#6DB9B5'}
          transparent
          opacity={0.78}
          roughness={0.92}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <planeGeometry args={[72, 72]} />
        <meshBasicMaterial
          map={causticTex}
          alphaMap={fadeAlpha}
          color={tokens.isDark ? '#8DFCEE' : '#FFFFFF'}
          transparent
          opacity={tokens.isDark ? 0.22 : 0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

interface PillarSpec {
  pos: [number, number, number];
  radius: number;
  height: number;
  capWidth: number;
  broken?: boolean;
  tiltZ?: number;
}

/**
 * 3D Submerged Temple Ruins & Monumental Columns creating crisp foreground/midground/background parallax
 * with animated GLSL underwater caustics and depth-fog color absorption.
 */
export function UnderwaterRuins({ tier }: { tier: 'Low' | 'Medium' | 'High' }) {
  const tokens = useSceneTheme();
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;

  const stoneMat = useMemo(
    () =>
      createCausticStoneMaterial(
        tokens.isDark ? '#1A444F' : '#588B90',
        tokens.isDark ? '#89FFF0' : '#E2FFFC',
        tokens.waterFloor,
        0.022
      ),
    []
  );

  useEffect(() => {
    stoneMat.uniforms.uStoneColor.value.set(tokens.isDark ? '#1A444F' : '#588B90');
    stoneMat.uniforms.uCausticColor.value.set(tokens.isDark ? '#89FFF0' : '#E2FFFC');
    stoneMat.uniforms.uFogColor.value.set(tokens.waterFloor);
    stoneMat.uniforms.uFogDensity.value = 0.017 + tokens.scene.depthFog * 0.014;
    stoneMat.uniforms.uCausticStrength.value = tokens.isDark ? 0.65 : 0.52;
  }, [tokens, stoneMat]);

  useFrame((state) => {
    const cur = tokensRef.current;
    if (cur.scene.motion !== 'off') {
      stoneMat.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  // Columns and ruined arches positioned cleanly to frame the scene across foreground/midground/background
  // while keeping left UI cards and the right-side hero neural sphere completely unobstructed.
  const columns = useMemo<PillarSpec[]>(
    () => [
      // Foreground edge silhouette column (far right parallax pier)
      { pos: [24.2, -9.5, 9.8], radius: 1.55, height: 22, capWidth: 3.7, tiltZ: -0.02 },
      // Midground monumental temple piers flanking the sanctuary behind the sphere
      { pos: [19.4, -8.0, -10.5], radius: 1.45, height: 26, capWidth: 3.5 },
      { pos: [5.4, -7.8, -14.2], radius: 1.55, height: 26, capWidth: 3.8 },
      { pos: [-7.2, -9.5, -17.5], radius: 1.35, height: 23, capWidth: 3.3, broken: true, tiltZ: 0.03 },
      // Deep background temple colonnade absorbed in underwater fog
      { pos: [26.0, -9.5, -24.5], radius: 1.9, height: 28, capWidth: 4.4 },
      { pos: [12.5, -10.0, -29.0], radius: 2.1, height: 30, capWidth: 4.8 },
      { pos: [-2.0, -10.5, -31.0], radius: 1.85, height: 27, capWidth: 4.2 },
      // Broken sunken pedestals near floor
      { pos: [11.6, -15.4, -2.5], radius: 2.3, height: 9.5, capWidth: 5.2, broken: true },
      { pos: [15.5, -16.8, -6.2], radius: 1.25, height: 7.2, capWidth: 2.9, broken: true, tiltZ: 0.06 },
      { pos: [7.6, -17.2, -5.8], radius: 1.15, height: 6.4, capWidth: 2.7, broken: true, tiltZ: -0.05 }
    ],
    []
  );

  const visibleColumns = tier === 'Low' ? columns.slice(0, 6) : columns;
  const radialSegs = tier === 'Low' ? 12 : 18;

  return (
    <group>
      {visibleColumns.map((col, idx) => (
        <group key={idx} position={col.pos} rotation={[0, idx * 0.5, col.tiltZ ?? 0]}>
          {/* Plinth base */}
          <mesh position={[0, -col.height * 0.5 + 0.7, 0]} material={stoneMat} castShadow receiveShadow>
            <boxGeometry args={[col.capWidth, 1.4, col.capWidth]} />
          </mesh>
          {/* Fluted ancient stone shaft */}
          <mesh material={stoneMat} castShadow receiveShadow>
            <cylinderGeometry args={[col.radius * 0.92, col.radius * 1.04, col.height, radialSegs, 1]} />
          </mesh>
          {/* Decorative torus astragal collars */}
          <mesh position={[0, -col.height * 0.5 + 1.55, 0]} rotation={[Math.PI / 2, 0, 0]} material={stoneMat}>
            <torusGeometry args={[col.radius * 1.08, 0.16, 8, radialSegs]} />
          </mesh>
          {/* Top capital & abacus (or fractured diagonal top if broken) */}
          {!col.broken ? (
            <group position={[0, col.height * 0.5, 0]}>
              <mesh position={[0, 0.35, 0]} material={stoneMat}>
                <cylinderGeometry args={[col.capWidth * 0.44, col.radius * 0.94, 0.85, radialSegs]} />
              </mesh>
              <mesh position={[0, 1.0, 0]} material={stoneMat}>
                <boxGeometry args={[col.capWidth, 0.85, col.capWidth]} />
              </mesh>
            </group>
          ) : (
            <mesh position={[0, col.height * 0.5 + 0.15, 0]} rotation={[0.14, 0.4, -0.18]} material={stoneMat}>
              <dodecahedronGeometry args={[col.radius * 0.88, 0]} />
            </mesh>
          )}
        </group>
      ))}

      {/* Monumental submerged lintel beam + broken arch spanning midground colonnade */}
      <group position={[12.4, 5.8, -12.35]} rotation={[0, -0.26, 0]}>
        <mesh material={stoneMat}>
          <boxGeometry args={[17.8, 1.55, 2.8]} />
        </mesh>
        <mesh position={[0, 1.25, 0]} material={stoneMat}>
          <boxGeometry args={[18.6, 0.9, 3.2]} />
        </mesh>
      </group>

      {/* Deep background archway beam */}
      {tier !== 'Low' && (
        <group position={[19.2, 4.9, -26.75]} rotation={[0, -0.32, 0]}>
          <mesh material={stoneMat}>
            <boxGeometry args={[16.5, 1.75, 3.1]} />
          </mesh>
        </group>
      )}

      {/* Carved fallen temple blocks along seafloor */}
      <mesh position={[14.8, -19.8, -3.5]} rotation={[0.12, 0.65, -0.08]} material={stoneMat}>
        <boxGeometry args={[3.4, 1.4, 2.1]} />
      </mesh>
      <mesh position={[8.6, -20.1, -9.2]} rotation={[-0.08, -0.45, 0.11]} material={stoneMat}>
        <boxGeometry args={[4.2, 1.3, 2.4]} />
      </mesh>
    </group>
  );
}
