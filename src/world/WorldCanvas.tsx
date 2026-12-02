import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Edges,
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  QuadraticBezierLine,
  RoundedBox
} from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useTranslation } from 'react-i18next';
import type { PackageState } from '../engine';
import { useScanStore } from '../data/scanStore';
import {
  CORE_PORTAL_SPEC,
  LANDING_CENTER,
  ORBITING_PORTAL_SPECS,
  landingScrollRef,
  pickLandingBindings,
  useLandingPortalStore,
  type LandingConstellationBindings,
  type LandingPortalSpec
} from '../data/landingPortalStore';
import { useAtmosphereStore } from '../data/atmosphereStore';
import { useSceneTheme, useThemeStore } from '../theme/useSceneTheme';
import { OceanSurface } from './OceanSurface';
import {
  createBubbleTexture,
  createNetWeaveTexture,
  createRadialFadeTexture,
  createSoftGlowTexture,
  loadTiledTexture
} from './RealisticMaterials';
import {
  createCurvedPanoramaDomeMaterial,
  createGodRayMaterial
} from './shaders';
import { useQualityStore } from './QualityManager';

function stateHex(state: PackageState, tokens: ReturnType<typeof useSceneTheme>): string {
  switch (state) {
    case 'Alive':
      return tokens.states.alive;
    case 'Fading':
      return tokens.states.fading;
    case 'Ghost net':
      return tokens.isDark ? tokens.states.ghost : tokens.states.ghostText;
    case 'Haunted':
      return tokens.states.haunted;
    case 'Possessed':
      return tokens.states.possessed;
    default:
      return tokens.states.unknown;
  }
}

/**
 * Seamless 360-degree curved underwater sunken-ruins dome + optional live NASA ocean dome.
 * Centered smoothly around the camera so it curves cleanly and never runs out of frame on scroll or orbit.
 */
function OceanAtmosphereBackdrop() {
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
    domeMat.uniforms.uMixStrength.value = tokens.isDark ? 0.96 : 0.85;
    domeMat.uniforms.uExposure.value = tokens.isDark ? 2.15 : 1.05;
  }, [tokens, abyssRuinsTex, daybreakRuinsTex, domeMat]);

  useFrame((state) => {
    const cur = tokensRef.current;
    domeMat.uniforms.uMap.value = cur.isDark ? abyssRuinsTex : daybreakRuinsTex;
    domeMat.uniforms.uTop.value.set(cur.waterTop);
    domeMat.uniforms.uMid.value.set(cur.waterMid);
    domeMat.uniforms.uFloor.value.set(cur.waterFloor);
    domeMat.uniforms.uTint.value.set(cur.isDark ? '#8CFFEE' : '#FFFFFF');
    domeMat.uniforms.uMixStrength.value = cur.isDark ? 0.96 : 0.85;
    domeMat.uniforms.uExposure.value = cur.isDark ? 2.15 : 1.05;

    if (cur.scene.motion !== 'off') {
      domeMat.uniforms.uTime.value = state.clock.getElapsedTime();
    }
    if (domeGroupRef.current) {
      // Keep the curved spherical horizon anchored to camera X/Z and smoothly following scroll Y
      domeGroupRef.current.position.set(
        camera.position.x,
        camera.position.y * 0.25 - 4,
        camera.position.z
      );
    }
  });

  return (
    <group ref={domeGroupRef}>
      {/* Seamless 360-degree curved sunken-ruins underwater dome */}
      <mesh material={domeMat}>
        <sphereGeometry args={[126, 64, 48]} />
      </mesh>

      {/* Optional live NASA Earth/Ocean satellite video or imagery curved veil */}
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
 * Silky feathered volumetric sunbeams without harsh rectangle edges.
 */
function GodRays() {
  const tokens = useSceneTheme();
  const intensity = tokens.scene.lightRays;
  const mat = useMemo(
    () => createGodRayMaterial(tokens.isDark ? '#8CF5EA' : '#FFFFFF', intensity),
    []
  );

  useEffect(() => {
    mat.uniforms.uIntensity.value = intensity;
    mat.uniforms.uColor.value.set(tokens.isDark ? '#8CF5EA' : '#FFFFFF');
    mat.blending = tokens.isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
  }, [intensity, tokens.isDark, mat]);

  useFrame((state) => {
    if (tokens.scene.motion !== 'off') {
      mat.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  const rays = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        x: -12 + i * 6.2,
        z: -18 - (i % 3) * 5,
        rotZ: -0.22 + (i % 4) * 0.055,
        width: 5.5 + (i % 2) * 1.8,
        height: 44
      })),
    []
  );

  if (intensity <= 0.02) return null;

  return (
    <group>
      {rays.map((r, idx) => (
        <mesh key={idx} position={[r.x, 7, r.z]} rotation={[0, 0, r.rotZ]} material={mat}>
          <planeGeometry args={[r.width, r.height]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Rising champagne micro-bubbles + suspended soft bokeh marine particles.
 */
function MarineSnowAndBubbles() {
  const tokens = useSceneTheme();
  const particleCap = useQualityStore((s) => s.particleCap);
  const maxSnowCount = Math.max(1, Math.round(particleCap * 0.45));
  const maxBubbleCount = 140;
  const count = Math.min(maxSnowCount, Math.round(maxSnowCount * tokens.scene.particleDensity));
  const bubbleCount = Math.min(maxBubbleCount, Math.round(maxBubbleCount * tokens.scene.particleDensity));
  const snowRef = useRef<THREE.Points>(null);
  const bubbleRef = useRef<THREE.Points>(null);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);
  const bubbleTex = useMemo(() => createBubbleTexture(), []);

  // Allocate fixed-capacity Float32Arrays per quality cap so theme density changes never resize WebGL VBOs
  const positions = useMemo(() => {
    const arr = new Float32Array(maxSnowCount * 3);
    for (let i = 0; i < maxSnowCount; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.346) * 43758.5453;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 64;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 34 - 5;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 56;
    }
    return arr;
  }, [maxSnowCount]);

  const bubblePositions = useMemo(() => {
    const arr = new Float32Array(maxBubbleCount * 3);
    for (let i = 0; i < maxBubbleCount; i++) {
      const s1 = Math.sin(i * 91.17) * 19432.51;
      const s2 = Math.sin(i * 44.83) * 19432.51;
      const s3 = Math.sin(i * 17.61) * 19432.51;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 36;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 28 - 6;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 28;
    }
    return arr;
  }, [maxBubbleCount]);

  useEffect(() => {
    if (snowRef.current) {
      snowRef.current.geometry.setDrawRange(0, count);
    }
  }, [count, maxSnowCount]);

  useEffect(() => {
    if (bubbleRef.current) {
      bubbleRef.current.geometry.setDrawRange(0, bubbleCount);
    }
  }, [bubbleCount]);

  useFrame((_, delta) => {
    if (tokens.scene.motion === 'off') return;
    if (snowRef.current) snowRef.current.rotation.y += delta * 0.009;
    if (bubbleRef.current && bubbleCount > 0) {
      const pos = bubbleRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const active = Math.min(bubbleCount, pos.count);
      for (let i = 0; i < active; i++) {
        let y = pos.getY(i) + delta * 0.85;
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
          size={0.32}
          color={tokens.isDark ? '#CFFBF5' : '#FFFFFF'}
          transparent
          opacity={tokens.isDark ? 0.5 : 0.62}
          blending={tokens.isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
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
          size={0.28}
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
 * Edge-faded sculpted seabed shadow-catcher so the underwater ruins backdrop
 * blends naturally with zero hard repeating tile horizons.
 */
function SeabedNecropolis() {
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
    causticTex.offset.set(t * 0.018, Math.sin(t * 0.18) * 0.025);
  });

  return (
    <group position={[0, -21.2, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[76, 76, 24, 24]} />
        <meshStandardMaterial
          map={albedoTex}
          normalMap={normalTex}
          alphaMap={fadeAlpha}
          color={tokens.isDark ? '#2D4D54' : '#7BC2BD'}
          transparent
          opacity={0.78}
          roughness={0.92}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <planeGeometry args={[64, 64]} />
        <meshBasicMaterial
          map={causticTex}
          alphaMap={fadeAlpha}
          color={tokens.isDark ? tokens.states.alive : '#FFFFFF'}
          transparent
          opacity={tokens.isDark ? 0.18 : 0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Signature Central Glass Constellation Sphere (inspired by the hero ecosystem centerpiece):
 * Refractive physical glass shell + delicate constellation lattice + metallic orbital rings + glowing core.
 */
function CentralConstellationCore({
  position,
  isAlert,
  isSelected,
  isHovered,
  isBeatActive,
  portalSpec,
  rootName,
  dimmed,
  onHover,
  onSelect
}: {
  position: [number, number, number];
  isAlert?: boolean;
  isSelected?: boolean;
  isHovered?: boolean;
  isBeatActive?: boolean;
  portalSpec?: LandingPortalSpec;
  rootName?: string;
  dimmed?: boolean;
  onHover?: (hovered: boolean) => void;
  onSelect?: () => void;
}) {
  const tokens = useSceneTheme();
  const tier = useQualityStore((s) => s.tier);
  const lowTier = tier === 'Low';
  const groupRef = useRef<THREE.Group>(null);
  const latticeRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Group>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const crystalCoreRef = useRef<THREE.Group>(null);
  const outerGlassMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const gemMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const innerWhiteMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const worldVec = useMemo(() => new THREE.Vector3(...position), [position]);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);

  const coreColor = isAlert ? tokens.states.haunted : tokens.states.alive;
  const active = Boolean(isSelected || isHovered || isBeatActive);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const vertexPoints = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(2.74, 2);
    return geo.attributes.position.array as Float32Array;
  }, []);

  const satelliteOffsets = useMemo<[number, number, number][]>(
    () => [
      [3.45, 0, 0],
      [-3.45, 0, 0],
      [0, 3.45, 0],
      [0, -3.45, 0]
    ],
    []
  );

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (tokens.scene.motion !== 'off') {
      if (latticeRef.current) latticeRef.current.rotation.y = t * (active ? 0.14 : 0.07);
      if (ring1Ref.current) ring1Ref.current.rotation.z = t * (active ? 0.34 : 0.18);
      if (ring2Ref.current) ring2Ref.current.rotation.y = -t * (active ? 0.26 : 0.14);
      if (crystalCoreRef.current) {
        crystalCoreRef.current.rotation.y = -t * 0.28;
        crystalCoreRef.current.rotation.x = Math.sin(t * 0.45) * 0.22;
      }
    }

    const dist = state.camera.position.distanceTo(worldVec);
    const nearFade = THREE.MathUtils.clamp((dist - 1.45) / 2.3, 0.2, 1.0);
    const dimMul = dimmed ? 0.28 : 1.0;

    if (outerGlassMatRef.current) {
      outerGlassMatRef.current.opacity = lowTier
        ? (active ? 0.46 : 0.34) * nearFade * dimMul
        : (dimmed ? 0.3 : 1.0);
      if (!lowTier) {
        outerGlassMatRef.current.thickness = 2.3 * nearFade;
      }
    }
    if (gemMatRef.current) {
      const pulse = tokens.scene.motion === 'off' ? 0 : Math.sin(t * 2.1) * 0.12;
      gemMatRef.current.emissiveIntensity = (active ? 0.85 : 0.55 + pulse) * nearFade * dimMul;
    }
    if (innerWhiteMatRef.current) {
      innerWhiteMatRef.current.opacity = nearFade;
    }

    if (groupRef.current) {
      const targetScale = isSelected ? 1.08 : isHovered || isBeatActive ? 1.05 : 1.0;
      groupRef.current.scale.lerp(worldVec.set(targetScale, targetScale, targetScale), 0.1);
      worldVec.set(position[0], position[1], position[2]);
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        if (!onSelect) return;
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        if (!onHover) return;
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover(true);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHover?.(false);
      }}
    >
      {/* Thick optical refractive crystal outer sphere */}
      <mesh>
        <sphereGeometry args={[2.68, lowTier ? 32 : 56, lowTier ? 32 : 56]} />
        <meshPhysicalMaterial
          ref={outerGlassMatRef}
          color={tokens.isDark ? '#BDF8EE' : '#ECFFFC'}
          transmission={lowTier ? 0 : 0.9}
          transparent={lowTier}
          opacity={lowTier ? 0.36 : 1}
          ior={1.5}
          thickness={2.3}
          attenuationColor={tokens.isDark ? '#1A8D84' : '#79E6DA'}
          attenuationDistance={4.4}
          roughness={0.045}
          metalness={0.02}
          clearcoat={1}
          clearcoatRoughness={0.03}
          iridescence={lowTier ? 0 : 0.55}
          iridescenceIOR={1.32}
          envMapIntensity={2.35}
          depthWrite={!lowTier}
        />
      </mesh>

      {/* Delicate titanium geodesic constellation lattice + vertex star points */}
      <group ref={latticeRef}>
        <mesh>
          <icosahedronGeometry args={[2.74, 2]} />
          <meshBasicMaterial
            color={active ? '#DCFFFA' : '#A8FFF0'}
            wireframe
            transparent
            opacity={active ? 0.42 : tokens.isDark ? 0.2 : 0.26}
          />
        </mesh>
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={vertexPoints.length / 3}
              array={vertexPoints}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            map={glowTex}
            size={active ? 0.34 : 0.25}
            color="#FFFFFF"
            transparent
            opacity={0.96}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
      </group>

      {/* Primary brushed-platinum astrolabe gimbal ring with optical bead satellites */}
      <group ref={ring1Ref} rotation={[Math.PI / 2.3, 0.25, 0]}>
        <mesh>
          <torusGeometry args={[3.45, active ? 0.038 : 0.028, 16, 96]} />
          <meshStandardMaterial
            color={active ? '#E8FFFC' : '#A9ECE4'}
            metalness={0.92}
            roughness={0.16}
            emissive={tokens.states.alive}
            emissiveIntensity={active ? 0.28 : 0.08}
            envMapIntensity={1.9}
          />
        </mesh>
        {satelliteOffsets.map((satPos, idx) => (
          <mesh key={idx} position={satPos}>
            <octahedronGeometry args={[0.095, 0]} />
            <meshStandardMaterial
              color="#FFFFFF"
              metalness={0.85}
              roughness={0.12}
              emissive={tokens.states.alive}
              emissiveIntensity={0.65}
            />
          </mesh>
        ))}
      </group>

      {/* Secondary precision brushed-titanium orbital arc */}
      <mesh ref={ring2Ref} rotation={[Math.PI / 3.1, -0.45, 0]}>
        <torusGeometry args={[3.86, 0.02, 16, 96]} />
        <meshStandardMaterial
          color="#D4FFF8"
          metalness={0.88}
          roughness={0.18}
          transparent
          opacity={active ? 0.72 : 0.48}
        />
      </mesh>

      {/* Active Core Selection Halo */}
      {active && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.06, 4.18, 64]} />
          <meshBasicMaterial color={tokens.focusRing} transparent opacity={0.84} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Multi-layered inner machined astrolabe cage + faceted cut-crystal diamond reactor */}
      <group ref={crystalCoreRef}>
        {/* Outer precision octahedron titanium cage */}
        <mesh>
          <octahedronGeometry args={[1.22, 0]} />
          <meshStandardMaterial color="#DDFBF7" transparent opacity={0.06} metalness={0.9} roughness={0.1} />
          <Edges threshold={1} color="#E6FFFC" transparent opacity={active ? 0.92 : 0.68} />
        </mesh>

        {/* Inner faceted gem crystal (replaces flat matte sphere) */}
        <mesh>
          <icosahedronGeometry args={[0.68, 0]} />
          <meshPhysicalMaterial
            ref={gemMatRef}
            color={coreColor}
            emissive={coreColor}
            emissiveIntensity={0.58}
            flatShading
            metalness={0.16}
            roughness={0.07}
            clearcoat={1}
            clearcoatRoughness={0.03}
            reflectivity={1}
            envMapIntensity={2.3}
          />
        </mesh>

        {/* White-hot inner diamond filament prism */}
        <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshBasicMaterial ref={innerWhiteMatRef} color="#FFFFFF" transparent opacity={1} />
        </mesh>
      </group>

      {/* Soft optical core bloom halos */}
      <sprite scale={[2.9, 2.9, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#FFFFFF"
          transparent
          opacity={active ? 0.45 : 0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <sprite scale={[active ? 7.6 : 6.2, active ? 7.6 : 6.2, 1]}>
        <spriteMaterial
          map={glowTex}
          color={coreColor}
          transparent
          opacity={active ? 0.62 : tokens.isDark ? 0.48 : 0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {(isHovered || isSelected || isBeatActive) && portalSpec && (
        <Html distanceFactor={16} position={[0, 3.35, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className="hud-glass"
            style={{
              padding: '0.55rem 0.85rem',
              borderRadius: 12,
              fontSize: '0.78rem',
              whiteSpace: 'nowrap',
              color: 'var(--ink)',
              display: 'grid',
              gap: '0.18rem',
              borderColor: 'color-mix(in srgb, var(--focus-ring) 55%, var(--panel-border))'
            }}
          >
            <span className="mono" style={{ fontSize: '0.7rem', color: portalSpec.accentVar, fontWeight: 700 }}>
              {portalSpec.code}
            </span>
            <span style={{ fontWeight: 600 }}>{portalSpec.featureTitle}</span>
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              {rootName ? `${rootName} · ` : ''}
              {isHovered ? 'Click to zoom into core' : 'Core Hub'}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Optical beveled crystal glass package cube housing a precision-machined faceted gem core.
 */
function LanternNode({
  id,
  name,
  version,
  riskTotal,
  state,
  isRoot,
  hasAlertChild,
  position,
  isSelected,
  isHovered,
  isBeatActive,
  portalSpec,
  dimmed,
  onHover,
  onSelect
}: {
  id: string;
  name: string;
  version: string;
  riskTotal: number;
  state: PackageState;
  isRoot?: boolean;
  hasAlertChild?: boolean;
  position: [number, number, number];
  isSelected: boolean;
  isHovered: boolean;
  isBeatActive?: boolean;
  portalSpec?: LandingPortalSpec;
  dimmed: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const tokens = useSceneTheme();
  const tier = useQualityStore((s) => s.tier);
  const lowTier = tier === 'Low';
  const groupRef = useRef<THREE.Group>(null);
  const reticleRef = useRef<THREE.Mesh>(null);
  const innerCoreRef = useRef<THREE.Group>(null);
  const cubeGlassMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const innerGemMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const innerWhiteMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const worldVec = useMemo(() => new THREE.Vector3(...position), [position]);
  const color = stateHex(state, tokens);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);
  const netTex = useMemo(() => createNetWeaveTexture(), []);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((clock) => {
    const t = clock.clock.getElapsedTime();
    if (groupRef.current && tokens.scene.motion !== 'off') {
      groupRef.current.position.y = position[1] + Math.sin(t * 0.95 + position[0]) * 0.1;
      groupRef.current.rotation.y = Math.sin(t * 0.35 + position[2]) * 0.18;
      if (reticleRef.current) {
        reticleRef.current.rotation.z = -t * 0.65;
      }
      if (innerCoreRef.current) {
        innerCoreRef.current.rotation.y = t * 0.45 + position[0];
        innerCoreRef.current.rotation.x = Math.sin(t * 0.55 + position[1]) * 0.25;
      }
    }

    const posForDist = groupRef.current ? groupRef.current.position : worldVec.set(...position);
    const dist = clock.camera.position.distanceTo(posForDist);
    const nearFade = THREE.MathUtils.clamp((dist - 0.85) / 1.5, 0.2, 1.0);
    const dimMul = dimmed ? 0.22 : 1.0;

    if (cubeGlassMatRef.current) {
      cubeGlassMatRef.current.opacity = lowTier
        ? (isSelected || isHovered || isBeatActive ? 0.54 : 0.4) * nearFade * dimMul
        : (dimmed ? 0.32 : 1.0);
      if (!lowTier) {
        cubeGlassMatRef.current.thickness = 1.6 * nearFade;
      }
    }
    if (innerGemMatRef.current) {
      innerGemMatRef.current.emissiveIntensity =
        (isSelected || isHovered || isBeatActive ? 0.85 : 0.52) * nearFade * dimMul;
    }
    if (innerWhiteMatRef.current) {
      innerWhiteMatRef.current.opacity = nearFade;
    }
  });

  if (isRoot) {
    return (
      <CentralConstellationCore
        position={position}
        isAlert={hasAlertChild}
        isSelected={isSelected}
        isHovered={isHovered}
        isBeatActive={isBeatActive}
        portalSpec={portalSpec}
        rootName={`${name}@${version}`}
        dimmed={dimmed}
        onHover={(over) => onHover(over ? id : null)}
        onSelect={() => onSelect(id)}
      />
    );
  }

  const active = isSelected || isHovered || Boolean(isBeatActive);
  const size = isSelected || isHovered ? 1.66 : isBeatActive ? 1.54 : 1.38;

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover(id);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHover(null);
      }}
    >
      {/* Optical refractive beveled crystal glass cube */}
      <RoundedBox args={[size, size, size]} radius={0.22} smoothness={lowTier ? 3 : 5}>
        <meshPhysicalMaterial
          ref={cubeGlassMatRef}
          color={dimmed ? '#4D606B' : '#D4FFF7'}
          transmission={lowTier ? 0 : 0.72}
          transparent={lowTier}
          opacity={lowTier ? 0.45 : 1}
          ior={1.52}
          thickness={1.7}
          attenuationColor={color}
          attenuationDistance={dimmed ? 1.0 : 2.3}
          roughness={0.085}
          metalness={0.04}
          clearcoat={1}
          clearcoatRoughness={0.04}
          iridescence={lowTier ? 0 : 0.52}
          iridescenceIOR={1.34}
          envMapIntensity={2.8}
          depthWrite={!lowTier}
        />
        <Edges threshold={15} color="#E6FFFC" transparent opacity={dimmed ? 0.2 : active ? 0.96 : 0.82} />
      </RoundedBox>

      {/* Ghost net delicate braided shroud around abandoned cubes */}
      {state === 'Ghost net' && (
        <mesh>
          <sphereGeometry args={[1.12, 24, 18]} />
          <meshBasicMaterial
            map={netTex}
            alphaMap={netTex}
            color={color}
            transparent
            opacity={dimmed ? 0.12 : 0.34}
            alphaTest={0.08}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Precision machined octahedral titanium frame + cut-crystal faceted gem core */}
      <group ref={innerCoreRef}>
        <mesh>
          <octahedronGeometry args={[0.58, 0]} />
          <meshStandardMaterial color="#E6FFFC" transparent opacity={0.05} metalness={0.9} roughness={0.12} />
          <Edges threshold={1} color="#E8FFFB" transparent opacity={dimmed ? 0.22 : 0.85} />
        </mesh>
        <mesh>
          {state === 'Haunted' || state === 'Possessed' ? (
            <dodecahedronGeometry args={[0.37, 0]} />
          ) : (
            <octahedronGeometry args={[0.39, 0]} />
          )}
          <meshPhysicalMaterial
            ref={innerGemMatRef}
            color={color}
            emissive={color}
            emissiveIntensity={0.52}
            flatShading
            metalness={0.18}
            roughness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.03}
            reflectivity={1}
            envMapIntensity={2.2}
          />
        </mesh>
        <mesh rotation={[0.4, 0.7, 0]}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshBasicMaterial ref={innerWhiteMatRef} color="#FFFFFF" transparent opacity={1} />
        </mesh>
      </group>

      {/* Restrained optical halo */}
      {!dimmed && (
        <sprite scale={[active ? 3.8 : 3.0, active ? 3.8 : 3.0, 1]}>
          <spriteMaterial
            map={glowTex}
            color={color}
            transparent
            opacity={active ? 0.56 : tokens.isDark ? 0.36 : 0.22}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      )}

      {/* Precision brushed-metal orbital gyro ring + twin satellite markers */}
      {(state === 'Fading' || state === 'Haunted' || state === 'Possessed' || active) && (
        <group rotation={[Math.PI / 2.3, 0.3, 0]}>
          <mesh>
            <torusGeometry args={[1.18, active ? 0.034 : 0.025, 16, 72]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={active ? 0.45 : 0.22}
              metalness={0.88}
              roughness={0.16}
              transparent
              opacity={dimmed ? 0.22 : 0.9}
              envMapIntensity={1.8}
            />
          </mesh>
          {(state === 'Possessed' || active) && (
            <mesh rotation={[0.48, -0.52, 0]}>
              <torusGeometry args={[1.32, 0.015, 12, 64]} />
              <meshStandardMaterial
                color="#DCFFFA"
                metalness={0.92}
                roughness={0.14}
                transparent
                opacity={dimmed ? 0.16 : 0.72}
              />
            </mesh>
          )}
        </group>
      )}

      {/* Selection Reticle */}
      {active && (
        <mesh ref={reticleRef} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.45, 1.56, 48]} />
          <meshBasicMaterial color={tokens.focusRing} side={THREE.DoubleSide} />
        </mesh>
      )}

      {active && (
        <Html distanceFactor={16} position={[0, 1.35, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className="hud-glass"
            style={{
              padding: '0.5rem 0.8rem',
              borderRadius: 11,
              fontSize: '0.78rem',
              whiteSpace: 'nowrap',
              color: 'var(--ink)',
              display: 'grid',
              gap: '0.16rem',
              borderColor: 'color-mix(in srgb, var(--focus-ring) 55%, var(--panel-border))'
            }}
          >
            {portalSpec && (
              <>
                <span className="mono" style={{ fontSize: '0.68rem', color: portalSpec.accentVar, fontWeight: 700 }}>
                  {portalSpec.code}
                </span>
                <span style={{ fontWeight: 600 }}>{portalSpec.featureTitle}</span>
              </>
            )}
            <span className="mono" style={{ fontWeight: portalSpec ? 500 : 600, fontSize: '0.74rem' }}>
              {name}@{version}
            </span>
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.72rem' }}>
              {state} · Risk {riskTotal}/100{portalSpec && isHovered ? ' · Click to zoom inside' : ''}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}

function DriftPulse({
  from,
  to,
  color,
  offset
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  offset: number;
}) {
  const tokens = useSceneTheme();
  const ref = useRef<THREE.Sprite>(null);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);

  const mid = useMemo<[number, number, number]>(
    () => [(from[0] + to[0]) * 0.5, (from[1] + to[1]) * 0.5 + 1.5, (from[2] + to[2]) * 0.5],
    [from, to]
  );

  useFrame((state) => {
    if (!ref.current || tokens.scene.motion === 'off') return;
    const t = (state.clock.getElapsedTime() * 0.34 + offset) % 1;
    const inv = 1 - t;
    ref.current.position.set(
      inv * inv * to[0] + 2 * inv * t * mid[0] + t * t * from[0],
      inv * inv * to[1] + 2 * inv * t * mid[1] + t * t * from[1],
      inv * inv * to[2] + 2 * inv * t * mid[2] + t * t * from[2]
    );
  });

  return (
    <sprite ref={ref} position={to} scale={[0.7, 0.7, 1]}>
      <spriteMaterial
        map={glowTex}
        color={color}
        transparent
        opacity={0.92}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </sprite>
  );
}

function LandingCameraRig({ bindings }: { bindings: LandingConstellationBindings }) {
  const { camera, pointer, size } = useThree();
  const tokens = useSceneTheme();
  const activePortalKey = useLandingPortalStore((s) => s.activePortalKey);
  const portalOpenedAtRef = useRef(0);
  const prevPortalRef = useRef<string | null>(null);
  const initializedRef = useRef(false);
  const currentLook = useRef(new THREE.Vector3(2.4, -3.2, 0.5));
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      const aspect = size.width / Math.max(1, size.height);
      const narrowZ = aspect < 1.65 ? (1.65 - aspect) * 7.2 : 0;
      camera.position.set(-0.2, -2.0, 24.0 + narrowZ);
      currentLook.current.set(2.4, -3.2, 0.5);
      camera.lookAt(currentLook.current);
    }
  }, [camera, size.height, size.width]);

  useEffect(() => {
    if (!activePortalKey && tokens.scene.motion === 'off') {
      const aspect = size.width / Math.max(1, size.height);
      const narrowZ = aspect < 1.65 ? (1.65 - aspect) * 7.2 : 0;
      camera.position.set(-0.2, -2.0, 24.0 + narrowZ);
      currentLook.current.set(2.4, -3.2, 0.5);
      camera.lookAt(currentLook.current);
    }
  }, [activePortalKey, camera, size.height, size.width, tokens.scene.motion]);

  useEffect(() => {
    if (activePortalKey !== prevPortalRef.current) {
      prevPortalRef.current = activePortalKey;
      if (activePortalKey) {
        portalOpenedAtRef.current = performance.now();
      }
    }
  }, [activePortalKey]);

  const { posCurve, lookCurve } = useMemo(() => {
    const posPoints: THREE.Vector3[] = [new THREE.Vector3(-0.2, -2.0, 24.0)];
    const lookPoints: THREE.Vector3[] = [new THREE.Vector3(2.4, -3.2, 0.5)];

    // Beats 1..6: swoop toward and dive through each of the 6 orbiting feature cubes cleanly clear of the wide left cards
    for (const spec of ORBITING_PORTAL_SPECS) {
      const nodeId = bindings.portalToNodeId[spec.key];
      const p = (nodeId ? bindings.positions.get(nodeId) : undefined) ?? LANDING_CENTER;

      // Approach waypoint framing the cube + conduits
      posPoints.push(new THREE.Vector3(p[0] - 2.65, p[1] + 0.34, p[2] + 6.4));
      lookPoints.push(new THREE.Vector3(p[0] - 1.45, p[1], p[2]));

      // Dive right up into/through the crystalline glass prism cleanly beside the wide left beat card
      posPoints.push(new THREE.Vector3(p[0] - 1.45, p[1] + 0.08, p[2] + 2.05));
      lookPoints.push(new THREE.Vector3(p[0] - 0.85, p[1], p[2] - 0.95));
    }

    // Beat 7 (Core): glide straight into the Central Constellation Sphere & luminous core rings
    posPoints.push(
      new THREE.Vector3(LANDING_CENTER[0] - 2.55, LANDING_CENTER[1] + 0.35, LANDING_CENTER[2] + 7.4),
      new THREE.Vector3(LANDING_CENTER[0] - 1.65, LANDING_CENTER[1] + 0.08, LANDING_CENTER[2] + 2.75),
      new THREE.Vector3(LANDING_CENTER[0] - 2.45, LANDING_CENTER[1] - 0.1, LANDING_CENTER[2] + 5.4)
    );
    lookPoints.push(
      new THREE.Vector3(LANDING_CENTER[0] - 1.65, LANDING_CENTER[1], LANDING_CENTER[2]),
      new THREE.Vector3(LANDING_CENTER[0] - 1.05, LANDING_CENTER[1], LANDING_CENTER[2] - 0.9),
      new THREE.Vector3(LANDING_CENTER[0] - 1.7, LANDING_CENTER[1], LANDING_CENTER[2])
    );

    return {
      posCurve: new THREE.CatmullRomCurve3(posPoints, false, 'catmullrom', 0.45),
      lookCurve: new THREE.CatmullRomCurve3(lookPoints, false, 'catmullrom', 0.45)
    };
  }, [bindings]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);

    if (activePortalKey) {
      const nodeId = bindings.portalToNodeId[activePortalKey];
      const p = (nodeId ? bindings.positions.get(nodeId) : undefined) ?? LANDING_CENTER;
      const isCore = activePortalKey === 'core';
      const elapsedMs = performance.now() - portalOpenedAtRef.current;
      const inDiveImpulse = tokens.scene.motion !== 'off' && elapsedMs < 360;

      if (inDiveImpulse) {
        desiredPos.set(
          p[0] - (isCore ? 1.15 : 0.78),
          p[1] + 0.04,
          p[2] + (isCore ? 2.0 : 1.2)
        );
        desiredLook.set(p[0] - (isCore ? 0.72 : 0.5), p[1], p[2] - 0.75);
      } else {
        desiredPos.set(
          p[0] - (isCore ? 2.45 : 1.68) + pointer.x * 0.25,
          p[1] + 0.12 + pointer.y * 0.18,
          p[2] + (isCore ? 5.25 : 3.0)
        );
        desiredLook.set(p[0] - (isCore ? 1.8 : 1.22), p[1], p[2] - 0.55);
      }

      if (tokens.scene.motion === 'off') {
        camera.position.copy(desiredPos);
        currentLook.current.copy(desiredLook);
      } else {
        const lerpAlpha = 1 - Math.exp(-dt * (inDiveImpulse ? 7.2 : 4.8));
        camera.position.lerp(desiredPos, lerpAlpha);
        currentLook.current.lerp(desiredLook, lerpAlpha);
      }
      camera.lookAt(currentLook.current);
      return;
    }

    if (tokens.scene.motion === 'off') return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const domRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const t = Math.min(1, Math.max(0, landingScrollRef.current || domRatio));

    posCurve.getPointAt(t, desiredPos);
    lookCurve.getPointAt(t, desiredLook);

    const aspect = size.width / Math.max(1, size.height);
    const narrowZ = aspect < 1.65 ? (1.65 - aspect) * 6.5 * (1 - t * 0.7) : 0;
    desiredPos.z += narrowZ;

    const parallaxScale = 1 - Math.min(0.55, t * 0.5);
    desiredPos.x += pointer.x * 0.72 * parallaxScale;
    desiredPos.y += pointer.y * 0.45 * parallaxScale;

    const alpha = 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(desiredPos, alpha);
    currentLook.current.lerp(desiredLook, alpha);
    camera.lookAt(currentLook.current);
  });

  return null;
}

function ExplorerCameraRig({ targetPos }: { targetPos: [number, number, number] | null }) {
  const { camera } = useThree();
  const desired = useRef(new THREE.Vector3(0, -5, 25));

  useEffect(() => {
    if (targetPos) {
      desired.current.set(targetPos[0] + 4, targetPos[1] + 2, targetPos[2] + 9);
    }
  }, [targetPos]);

  useFrame((_, delta) => {
    if (!targetPos) return;
    camera.position.lerp(desired.current, Math.min(1, delta * 3.5));
  });

  return null;
}

function FrameMonitor() {
  const setFps = useQualityStore((s) => s.setFps);
  const setTier = useQualityStore((s) => s.setTier);
  const frames = useRef(0);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    frames.current += 1;
    elapsed.current += delta;
    if (elapsed.current >= 2.0) {
      const fps = Math.round(frames.current / elapsed.current);
      setFps(fps);
      if (fps < 28) setTier('Low');
      frames.current = 0;
      elapsed.current = 0;
    }
  });

  return null;
}

function DependencyWorld({ route }: { route: string }) {
  const tokens = useSceneTheme();
  const tier = useQualityStore((s) => s.tier);
  const {
    analysis,
    selectedNodeId,
    selectNode,
    searchQuery,
    activeLens,
    driftHighlightNodeId,
    stateFilter
  } = useScanStore();
  const { activePortalKey, scrollBeat, openPortal } = useLandingPortalStore();
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const q = searchQuery.trim().toLowerCase();

  const isLanding = route === '/';
  const xOffset = isLanding ? LANDING_CENTER[0] : 0;

  const hasAlertChild = useMemo(
    () =>
      analysis.findings.some(
        (f) => f.classification.primaryState === 'Haunted' || f.classification.primaryState === 'Possessed'
      ),
    [analysis.findings]
  );

  const landingBindings = useMemo(() => pickLandingBindings(analysis), [analysis]);

  const posMap = useMemo(() => {
    if (isLanding) return landingBindings.positions;
    const m = new Map<string, [number, number, number]>();
    for (const n of analysis.layoutNodes) {
      const y = activeLens === 'Seabed' ? -17.5 + (n.y + 18) * 0.14 : n.y;
      m.set(n.id, [n.x, y, n.z]);
    }
    return m;
  }, [analysis.layoutNodes, activeLens, isLanding, landingBindings]);

  const landingConduits = useMemo(() => {
    if (!isLanding) return analysis.graph.edges;
    const visibleIds = new Set([analysis.graph.rootId, ...landingBindings.orbitNodeIds]);
    const edges = analysis.graph.edges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to));
    const connected = new Set<string>(edges.map((e) => e.to));
    for (const id of landingBindings.orbitNodeIds) {
      if (!connected.has(id)) {
        edges.push({ from: analysis.graph.rootId, to: id });
      }
    }
    return edges;
  }, [isLanding, analysis.graph.edges, analysis.graph.rootId, landingBindings.orbitNodeIds]);

  const landingNodes = useMemo(() => {
    if (!isLanding) return analysis.findings;
    const visibleIds = new Set([analysis.graph.rootId, ...landingBindings.orbitNodeIds]);
    return analysis.findings.filter((f) => visibleIds.has(f.node.id));
  }, [isLanding, analysis.findings, analysis.graph.rootId, landingBindings.orbitNodeIds]);

  const selectedPos = selectedNodeId ? posMap.get(selectedNodeId) ?? null : null;
  const highlightedAncestors = useMemo(() => {
    if (!driftHighlightNodeId) return null;
    const f = analysis.findingsById[driftHighlightNodeId];
    return new Set([driftHighlightNodeId, ...(f?.blastRadiusIds ?? [])]);
  }, [driftHighlightNodeId, analysis.findingsById]);

  const portalNodeId = activePortalKey ? landingBindings.portalToNodeId[activePortalKey] ?? null : null;
  const focusNodeId = hoveredNodeId ?? (isLanding ? portalNodeId : selectedNodeId);

  return (
    <>
      <fogExp2
        attach="fog"
        args={[tokens.waterFloor, 0.004 + tokens.scene.depthFog * 0.005]}
      />

      <Environment key={`${tokens.mode}-${tokens.isDark ? 'd' : 'l'}-${tier}`} resolution={tier === 'Low' ? 128 : 256}>
        <Lightformer
          form="ring"
          intensity={tokens.isDark ? 3.2 : 4.2}
          color="#FFFFFF"
          position={[4, 14, 7]}
          rotation={[Math.PI / 2.2, 0, 0]}
          scale={18}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color={tokens.states.alive}
          position={[-10, 5, 9]}
          scale={[14, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#CFFDF6"
          position={[11, 3, -10]}
          scale={[16, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color={tokens.waterFloor}
          position={[8, -11, -6]}
          scale={[18, 6, 1]}
        />
      </Environment>

      <hemisphereLight args={[tokens.waterTop, tokens.waterFloor, tokens.isDark ? 0.72 : 1.05]} />
      <directionalLight
        castShadow
        position={[12, 26, 14]}
        intensity={tokens.isDark ? 1.65 : 2.1}
        color={tokens.isDark ? '#B9FFF6' : '#FFFFFF'}
      />
      <pointLight
        position={[xOffset, isLanding ? LANDING_CENTER[1] : -4, 6]}
        intensity={2.4}
        color={tokens.states.alive}
      />
      <pointLight
        position={[xOffset + 4, (isLanding ? LANDING_CENTER[1] : -4) + 3.5, -3]}
        intensity={1.6}
        color="#D9FFF9"
      />

      <FrameMonitor />
      <OceanAtmosphereBackdrop />
      <OceanSurface />
      <GodRays />
      <MarineSnowAndBubbles />
      {!isLanding && <SeabedNecropolis />}

      {/* Glowing Fiber-Optic Dependency Conduits + Pulses */}
      {landingConduits.map((edge, idx) => {
        const a = posMap.get(edge.from);
        const b = posMap.get(edge.to);
        if (!a || !b) return null;
        const targetFinding = analysis.findingsById[edge.to];
        const isRisky = (targetFinding?.risk.total ?? 0) >= 25;
        const isHoverEdge = Boolean(focusNodeId && (edge.from === focusNodeId || edge.to === focusNodeId));
        const isDriftEdge =
          activeLens === 'Drift' &&
          (!highlightedAncestors ||
            (highlightedAncestors.has(edge.from) && highlightedAncestors.has(edge.to)));

        const mid: [number, number, number] = [
          (a[0] + b[0]) * 0.5,
          (a[1] + b[1]) * 0.5 + 1.5,
          (a[2] + b[2]) * 0.5
        ];

        const lineColor = isDriftEdge
          ? tokens.states.haunted
          : isHoverEdge
            ? tokens.states.alive
            : tokens.isDark
              ? '#8AFEE9'
              : '#FFFFFF';

        return (
          <group key={`${edge.from}->${edge.to}`}>
            <QuadraticBezierLine
              start={a}
              end={b}
              mid={mid}
              color={lineColor}
              lineWidth={isHoverEdge || isDriftEdge ? 2.4 : 1.25}
              transparent
              opacity={isHoverEdge || isDriftEdge ? 0.95 : tokens.isDark ? 0.52 : 0.65}
            />
            {(isDriftEdge || isHoverEdge || (isLanding && isRisky)) && (
              <DriftPulse
                from={a}
                to={b}
                color={isDriftEdge ? tokens.states.haunted : tokens.states.alive}
                offset={(idx * 0.23) % 1}
              />
            )}
          </group>
        );
      })}

      {/* Physical Beveled Glass Package Cubes */}
      {landingNodes.map((f) => {
        const pos = posMap.get(f.node.id);
        if (!pos) return null;
        const matchesQuery = !q || f.node.name.toLowerCase().includes(q);
        const matchesState = !stateFilter || f.node.isRoot || f.classification.primaryState === stateFilter;
        const dimmed = !matchesQuery || !matchesState;
        const portalSpec = isLanding ? landingBindings.nodeToPortal[f.node.id] : undefined;
        const isBeatActive = Boolean(isLanding && portalSpec && scrollBeat === portalSpec.beat);
        const isNodeSelected = isLanding
          ? Boolean(portalSpec && activePortalKey === portalSpec.key)
          : selectedNodeId === f.node.id;

        return (
          <LanternNode
            key={f.node.id}
            id={f.node.id}
            name={f.node.name}
            version={f.node.version}
            riskTotal={f.risk.total}
            state={f.classification.primaryState}
            isRoot={f.node.isRoot}
            hasAlertChild={hasAlertChild}
            position={pos}
            isSelected={isNodeSelected}
            isHovered={hoveredNodeId === f.node.id}
            isBeatActive={isBeatActive}
            portalSpec={portalSpec}
            dimmed={dimmed}
            onHover={setHoveredNodeId}
            onSelect={(id) => {
              if (isLanding) {
                const spec = landingBindings.nodeToPortal[id] ?? CORE_PORTAL_SPEC;
                openPortal(spec.key);
                return;
              }
              selectNode(id);
            }}
          />
        );
      })}

      {isLanding ? (
        <LandingCameraRig bindings={landingBindings} />
      ) : (
        <>
          <ExplorerCameraRig targetPos={selectedPos} />
          <OrbitControls
            enableDamping
            dampingFactor={0.07}
            target={[0, -6.5, 0]}
            maxDistance={52}
            minDistance={6}
          />
        </>
      )}
      {tier !== 'Low' && tokens.scene.motion !== 'off' && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.96}
            luminanceSmoothing={0.2}
            intensity={0.32}
          />
        </EffectComposer>
      )}
    </>
  );
}

export function WorldCanvas({ route }: { route: string }) {
  const { t } = useTranslation();
  const liteMode = useThemeStore((s) => s.liteMode);
  const dpr = useQualityStore((s) => s.dpr);
  const loadNasaAssets = useAtmosphereStore((s) => s.loadNasaAssets);
  const count = useScanStore((s) => s.analysis.graph.nodes.length);
  const closePortal = useLandingPortalStore((s) => s.closePortal);
  const [tabHidden, setTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    if (route !== '/') {
      closePortal();
      document.body.style.cursor = 'auto';
    }
  }, [route, closePortal]);

  useEffect(() => {
    loadNasaAssets('ocean currents earth');
  }, [loadNasaAssets]);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  if (liteMode) return null;

  return (
    <div
      role="img"
      aria-label={t('explorer.canvasSummary', { count })}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: route === '/explore' || route === '/' ? 'auto' : 'none'
      }}
    >
      <Canvas
        shadows
        frameloop={tabHidden ? 'never' : 'always'}
        camera={{ position: route === '/' ? [-0.2, -2.0, 24.0] : [0, -5, 25], fov: 48 }}
        dpr={[1, dpr]}
        gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
        onPointerMissed={() => {
          if (route === '/') closePortal();
        }}
      >
        <DependencyWorld route={route} />
      </Canvas>
    </div>
  );
}
