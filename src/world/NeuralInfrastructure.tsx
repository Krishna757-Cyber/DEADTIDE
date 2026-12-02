import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges, Html, RoundedBox } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import type { PackageState } from '../engine';
import { LANDING_CENTER, type LandingPortalSpec } from '../data/landingPortalStore';
import { useSceneTheme } from '../theme/useSceneTheme';
import { useQualityStore } from './QualityManager';
import { createNetWeaveTexture, createSoftGlowTexture } from './RealisticMaterials';
import {
  createNeuralLatticeMaterial,
  createNeuralSynapseMaterial,
  createOrbitalPathwayMaterial
} from './shaders';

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

interface OrbitRingSpec {
  radius: number;
  tilt: [number, number, number];
  speed: number;
  phase: number;
  tubeRadius: number;
  packets: number;
}

const ORBIT_RING_SPECS: OrbitRingSpec[] = [
  { radius: 3.62, tilt: [1.18, 0.24, 0.14], speed: 0.26, phase: 0.1, tubeRadius: 0.025, packets: 4 },
  { radius: 4.18, tilt: [0.68, -0.52, -0.22], speed: -0.21, phase: 0.35, tubeRadius: 0.021, packets: 4 },
  { radius: 4.78, tilt: [1.46, 0.42, 0.62], speed: 0.17, phase: 0.62, tubeRadius: 0.018, packets: 3 },
  { radius: 5.38, tilt: [-0.95, 0.31, -0.4], speed: -0.14, phase: 0.85, tubeRadius: 0.015, packets: 3 }
];

/**
 * Multi-radius, multi-inclination 3D orbital waveguide pathways surrounding the Neural Sphere
 * with precessing volumetric TubeGeometry shaders and instanced photon energy packets + fading light trails.
 */
export function OrbitalPathwaySystem({
  center,
  highlighted,
  boostSignal
}: {
  center: [number, number, number];
  highlighted?: boolean;
  boostSignal?: number;
}) {
  const tokens = useSceneTheme();
  const tier = useQualityStore((s) => s.tier);
  const groupRef = useRef<THREE.Group>(null);
  const ringMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const packetMeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);

  const ringCount = tier === 'Low' ? 2 : 4;
  const activeRings = useMemo(() => ORBIT_RING_SPECS.slice(0, ringCount), [ringCount]);

  // Build closed 3D tubular curves for volumetric orbital pathways
  const ringGeometries = useMemo(() => {
    const segs = tier === 'Low' ? 64 : 96;
    return activeRings.map((spec) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < segs; i++) {
        const theta = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(theta) * spec.radius, Math.sin(theta) * spec.radius, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      return {
        spec,
        curve,
        euler: new THREE.Euler(...spec.tilt),
        tubeGeo: new THREE.TubeGeometry(curve, segs, spec.tubeRadius, tier === 'Low' ? 5 : 6, true)
      };
    });
  }, [activeRings, tier]);

  useEffect(() => {
    return () => {
      ringGeometries.forEach((r) => r.tubeGeo.dispose());
    };
  }, [ringGeometries]);

  const materials = useMemo(() => {
    return activeRings.map((spec) => {
      const mat = createOrbitalPathwayMaterial(
        tokens.isDark ? '#3FD4C5' : '#2E8F85',
        tokens.isDark ? '#E4FFFC' : '#FFFFFF'
      );
      mat.uniforms.uSpeed.value = Math.abs(spec.speed) * 1.65;
      mat.uniforms.uPhase.value = spec.phase;
      mat.uniforms.uOpacity.value = highlighted ? 0.56 : 0.36;
      return mat;
    });
  }, [activeRings.length]);

  useEffect(() => {
    materials.forEach((mat, i) => {
      mat.uniforms.uBaseColor.value.set(tokens.isDark ? '#46D9CA' : '#2C8A80');
      mat.uniforms.uPulseColor.value.set(tokens.isDark ? '#E8FFFD' : '#FFFFFF');
      mat.uniforms.uOpacity.value = highlighted ? 0.56 : tokens.isDark ? 0.38 : 0.45;
      mat.uniforms.uBoost.value = (highlighted ? 0.65 : 0.0) + (boostSignal ?? 0) * 0.4;
      mat.uniforms.uSpeed.value = Math.abs(activeRings[i].speed) * (highlighted ? 2.4 : 1.7);
    });
  }, [tokens.isDark, highlighted, boostSignal, materials, activeRings]);

  // 1 lead photon + 4 fading trail droplets per orbiting packet
  const totalPackets = useMemo(
    () => activeRings.reduce((sum, r) => sum + r.packets, 0),
    [activeRings]
  );
  const trailSteps = 5;
  const totalInstances = totalPackets * trailSteps;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const isMoving = tokens.scene.motion !== 'off';
    const animTime = isMoving ? t : 0;

    materials.forEach((mat, idx) => {
      if (isMoving) {
        mat.uniforms.uTime.value = t;
      }
      const mesh = ringMeshRefs.current[idx];
      if (mesh && isMoving) {
        const s = activeRings[idx];
        mesh.rotation.x = s.tilt[0] + Math.sin(t * 0.24 + idx) * 0.08;
        mesh.rotation.y = s.tilt[1] + Math.cos(t * 0.19 + idx * 1.3) * 0.1;
      }
    });

    if (groupRef.current && isMoving) {
      groupRef.current.rotation.y = Math.sin(t * 0.18) * 0.14;
      groupRef.current.rotation.z = Math.cos(t * 0.14) * 0.05;
    }

    if (!packetMeshRef.current) return;
    let instanceIdx = 0;

    for (let rIdx = 0; rIdx < ringGeometries.length; rIdx++) {
      const { spec, curve, euler } = ringGeometries[rIdx];
      if (isMoving) {
        euler.set(
          spec.tilt[0] + Math.sin(t * 0.24 + rIdx) * 0.08,
          spec.tilt[1] + Math.cos(t * 0.19 + rIdx * 1.3) * 0.1,
          spec.tilt[2]
        );
      }
      const baseSpeed = spec.speed * (highlighted ? 1.5 : 1.0);
      for (let p = 0; p < spec.packets; p++) {
        const uLead = ((animTime * baseSpeed + spec.phase + p / spec.packets) % 1 + 1) % 1;
        for (let tail = 0; tail < trailSteps; tail++) {
          const uTrail = ((uLead - Math.sign(baseSpeed || 1) * tail * 0.013) % 1 + 1) % 1;
          curve.getPointAt(uTrail, tmpVec);
          tmpVec.applyEuler(euler);
          dummy.position.copy(tmpVec);
          const scale = (1 - tail * 0.17) * (highlighted ? 0.105 : 0.078);
          dummy.scale.setScalar(Math.max(0.014, scale));
          dummy.updateMatrix();
          packetMeshRef.current.setMatrixAt(instanceIdx++, dummy.matrix);
        }
      }
    }
    packetMeshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={groupRef} position={center}>
      {ringGeometries.map((ring, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            ringMeshRefs.current[idx] = el;
          }}
          geometry={ring.tubeGeo}
          rotation={ring.spec.tilt}
          material={materials[idx]}
        />
      ))}
      <instancedMesh ref={packetMeshRef} args={[undefined, undefined, totalInstances]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial
          color={tokens.isDark ? '#D6FFFA' : '#FFFFFF'}
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}

/**
 * Volumetric 3D curved Bézier waveguide connecting an intelligent node to the Neural Sphere,
 * featuring traveling cyan-white pulse shaders and fading multi-stage light-trail packets.
 */
export function VolumetricBezierConduit({
  from,
  to,
  color,
  boosted,
  isDrift,
  phaseOffset
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  boosted: boolean;
  isDrift: boolean;
  phaseOffset: number;
}) {
  const tokens = useSceneTheme();
  const tier = useQualityStore((s) => s.tier);
  const trailRefs = useRef<(THREE.Sprite | null)[]>([]);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);

  const { curve, tubeGeo } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 1.45;
    mid.z += 0.45 * Math.sin(phaseOffset * Math.PI * 2);
    const c = new THREE.QuadraticBezierCurve3(start, mid, end);
    const tubularSegs = tier === 'Low' ? 20 : 32;
    return {
      curve: c,
      tubeGeo: new THREE.TubeGeometry(c, tubularSegs, 0.026, 5, false)
    };
  }, [from[0], from[1], from[2], to[0], to[1], to[2], phaseOffset, tier]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
    };
  }, [tubeGeo]);

  const beamMat = useMemo(
    () =>
      createOrbitalPathwayMaterial(
        color,
        tokens.isDark ? '#EAFFFD' : '#FFFFFF'
      ),
    []
  );

  useEffect(() => {
    beamMat.uniforms.uBaseColor.value.set(color);
    beamMat.uniforms.uPulseColor.value.set(tokens.isDark ? '#EAFFFD' : '#FFFFFF');
    beamMat.uniforms.uOpacity.value = boosted || isDrift ? 0.65 : tokens.isDark ? 0.34 : 0.42;
    beamMat.uniforms.uSpeed.value = boosted || isDrift ? 0.95 : 0.52;
    beamMat.uniforms.uPhase.value = phaseOffset;
    beamMat.uniforms.uBoost.value = boosted ? 0.85 : isDrift ? 0.6 : 0.0;
  }, [color, tokens.isDark, boosted, isDrift, phaseOffset, beamMat]);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const isMoving = tokens.scene.motion !== 'off';
    const animTime = isMoving ? t : 0;
    if (isMoving) {
      beamMat.uniforms.uTime.value = t;
    }

    const speed = boosted || isDrift ? 0.58 : 0.36;
    const baseT = ((animTime * speed + phaseOffset) % 1 + 1) % 1;

    trailRefs.current.forEach((sprite, idx) => {
      if (!sprite) return;
      const sampleT = ((baseT - idx * 0.038) % 1 + 1) % 1;
      // Travel from node (1) toward central hub (0)
      curve.getPointAt(1 - sampleT, tmpPos);
      sprite.position.copy(tmpPos);
      const scale = (boosted || isDrift ? 0.68 : 0.48) * (1 - idx * 0.24);
      sprite.scale.set(scale, scale, 1);
    });
  });

  return (
    <group>
      <mesh geometry={tubeGeo} material={beamMat} />
      {[0, 1, 2].map((idx) => (
        <sprite
          key={idx}
          ref={(el) => {
            trailRefs.current[idx] = el;
          }}
          scale={[0.45, 0.45, 1]}
        >
          <spriteMaterial
            map={glowTex}
            color={idx === 0 ? '#FFFFFF' : color}
            transparent
            opacity={(boosted || isDrift ? 0.92 : 0.7) * (1 - idx * 0.28)}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  );
}

/**
 * High-density living Central Neural Infrastructure Sphere:
 * - Custom GLSL interconnected triangular lattice with traveling signal bursts
 * - 1,600+ glowing synaptic points with breathing wave + click-triggered energy ripples
 * - Counter-rotating inner crystal geometry & brushed-metal astrolabe gimbal rings
 * - Refractive optical crystal shell + interactive shockwave halo
 */
export function CentralNeuralSphere({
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
  const dpr = useQualityStore((s) => s.dpr);
  const lowTier = tier === 'Low';

  const groupRef = useRef<THREE.Group>(null);
  const outerLatticeRef = useRef<THREE.Mesh>(null);
  const innerLatticeRef = useRef<THREE.Mesh>(null);
  const synapseRef = useRef<THREE.Points>(null);
  const ring1Ref = useRef<THREE.Group>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const scanRingRef = useRef<THREE.Mesh>(null);
  const scanMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const crystalCoreRef = useRef<THREE.Group>(null);
  const rippleMeshRef = useRef<THREE.Mesh>(null);
  const rippleMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const outerGlassMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const gemMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const innerWhiteMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const rippleState = useRef({ progress: -1 });
  const rippleTweenRef = useRef<gsap.core.Tween | null>(null);
  const worldVec = useMemo(() => new THREE.Vector3(...position), [position]);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);

  const coreColor = isAlert ? tokens.states.haunted : tokens.states.alive;
  const active = Boolean(isSelected || isHovered || isBeatActive);

  useEffect(() => {
    return () => {
      rippleTweenRef.current?.kill();
      document.body.style.cursor = 'auto';
    };
  }, []);

  const triggerRipple = () => {
    rippleTweenRef.current?.kill();
    rippleState.current.progress = 0;
    rippleTweenRef.current = gsap.to(rippleState.current, {
      progress: 1.25,
      duration: 1.35,
      ease: 'power2.out',
      onComplete: () => {
        rippleState.current.progress = -1;
      }
    });
  };

  // Trigger subtle ripple when beat transitions to Core or hovered becomes active
  useEffect(() => {
    if (isBeatActive && tokens.scene.motion !== 'off') {
      triggerRipple();
    }
  }, [isBeatActive]);

  // Build 1,650+ neural synapse points across outer geodesic vertices, Fibonacci mid-mantle, and inner shell
  const synapseData = useMemo(() => {
    const count = lowTier ? 720 : 1680;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    const layers = new Float32Array(count);

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const layer = i < count * 0.58 ? 0 : i < count * 0.86 ? 1 : 2;
      const baseR = layer === 0 ? 2.75 : layer === 1 ? 2.08 : 1.48;
      const jitterR = ((Math.sin(i * 41.7) * 0.5 + 0.5) - 0.5) * 0.14;
      const r = baseR + jitterR;

      const t = (i + 0.5) / count;
      const y = 1 - 2 * t;
      const radial = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i + layer * 1.1;

      positions[i * 3] = Math.cos(theta) * radial * r;
      positions[i * 3 + 1] = y * r;
      positions[i * 3 + 2] = Math.sin(theta) * radial * r;

      phases[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      sizes[i] = layer === 0 ? 0.14 + (i % 5) * 0.025 : layer === 1 ? 0.11 : 0.16;
      layers[i] = layer;
    }
    return { count, positions, phases, sizes, layers };
  }, [lowTier]);

  const latticeMat = useMemo(
    () =>
      createNeuralLatticeMaterial(
        tokens.isDark ? '#6EEFE1' : '#2C8E84',
        tokens.isDark ? '#EAFFFD' : '#FFFFFF'
      ),
    []
  );

  const innerLatticeMat = useMemo(
    () =>
      createNeuralLatticeMaterial(
        tokens.isDark ? '#4CDAC9' : '#3C9E93',
        '#FFFFFF'
      ),
    []
  );

  const synapseMat = useMemo(
    () =>
      createNeuralSynapseMaterial(
        tokens.isDark ? '#7CEFE2' : '#39B8A9',
        '#FFFFFF'
      ),
    []
  );

  useEffect(() => {
    latticeMat.uniforms.uBaseColor.value.set(tokens.isDark ? '#72F2E4' : '#26847A');
    latticeMat.uniforms.uPulseColor.value.set(tokens.isDark ? '#EBFFFD' : '#FFFFFF');
    latticeMat.uniforms.uOpacity.value = active ? 0.34 : tokens.isDark ? 0.2 : 0.24;
    latticeMat.uniforms.uBoost.value = active ? 0.75 : 0;

    innerLatticeMat.uniforms.uBaseColor.value.set(tokens.isDark ? '#46D4C2' : '#31968B');
    innerLatticeMat.uniforms.uOpacity.value = active ? 0.28 : 0.16;

    synapseMat.uniforms.uColor.value.set(tokens.isDark ? '#7BF2E4' : '#2FA396');
    synapseMat.uniforms.uPulseColor.value.set('#FFFFFF');
    synapseMat.uniforms.uPixelRatio.value = Math.min(2, dpr);
    synapseMat.uniforms.uBoost.value = active ? 0.85 : 0;
    synapseMat.uniforms.uDimmed.value = dimmed ? 0.26 : 1.0;
  }, [tokens.isDark, active, dpr, dimmed, latticeMat, innerLatticeMat, synapseMat]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const isMoving = tokens.scene.motion !== 'off';
    const clickProg = rippleState.current.progress;
    // Autonomous rhythmic neural heartbeat pulse every 3.6s when idle
    const autoCycle = isMoving ? ((t * 0.28) % 1) * 2.1 : -1;
    const autoProg = autoCycle >= 0 && autoCycle <= 1.2 ? autoCycle : -1;
    const rProg = clickProg >= 0 ? clickProg : autoProg;

    if (isMoving) {
      latticeMat.uniforms.uTime.value = t;
      innerLatticeMat.uniforms.uTime.value = -t * 0.85;
      synapseMat.uniforms.uTime.value = t;

      if (outerLatticeRef.current) {
        outerLatticeRef.current.rotation.y = t * (active ? 0.14 : 0.085);
        outerLatticeRef.current.rotation.z = Math.sin(t * 0.22) * 0.09;
      }
      if (synapseRef.current) {
        synapseRef.current.rotation.y = t * (active ? 0.14 : 0.085);
        synapseRef.current.rotation.z = Math.sin(t * 0.22) * 0.09;
      }
      if (innerLatticeRef.current) {
        innerLatticeRef.current.rotation.y = -t * 0.13;
        innerLatticeRef.current.rotation.x = Math.sin(t * 0.32) * 0.18;
      }
      if (ring1Ref.current) {
        ring1Ref.current.rotation.z = t * (active ? 0.44 : 0.24);
        ring1Ref.current.rotation.x = Math.PI / 2.3 + Math.sin(t * 0.3) * 0.14;
      }
      if (ring2Ref.current) {
        ring2Ref.current.rotation.y = -t * (active ? 0.36 : 0.19);
        ring2Ref.current.rotation.z = Math.cos(t * 0.26) * 0.16;
      }
      if (ring3Ref.current) {
        ring3Ref.current.rotation.x = t * 0.28;
        ring3Ref.current.rotation.y = t * 0.16;
      }
      if (scanRingRef.current && scanMatRef.current) {
        const scanY = Math.sin(t * 0.82) * 2.48;
        const r = Math.sqrt(Math.max(0.18, 2.86 * 2.86 - scanY * scanY));
        scanRingRef.current.position.y = scanY;
        scanRingRef.current.scale.set(r, r, 1);
        scanMatRef.current.opacity = (0.14 + (1 - Math.abs(scanY) / 2.6) * 0.24) * (dimmed ? 0.2 : 1);
      }
      if (crystalCoreRef.current) {
        crystalCoreRef.current.rotation.y = -t * 0.42;
        crystalCoreRef.current.rotation.x = Math.sin(t * 0.62) * 0.28;
      }
    }

    latticeMat.uniforms.uRippleProgress.value = rProg;
    innerLatticeMat.uniforms.uRippleProgress.value = rProg;
    synapseMat.uniforms.uRippleProgress.value = rProg;

    if (rippleMeshRef.current && rippleMatRef.current) {
      if (clickProg >= 0 && clickProg <= 1.25) {
        rippleMeshRef.current.visible = true;
        const norm = Math.min(1, clickProg / 1.25);
        const s = 2.7 + norm * 3.8;
        rippleMeshRef.current.scale.set(s, s, s);
        rippleMatRef.current.opacity = (1 - norm) * 0.65;
      } else {
        rippleMeshRef.current.visible = false;
      }
    }

    const dist = state.camera.position.distanceTo(worldVec);
    const nearFade = THREE.MathUtils.clamp((dist - 1.45) / 2.3, 0.2, 1.0);
    const dimMul = dimmed ? 0.28 : 1.0;

    if (outerGlassMatRef.current) {
      outerGlassMatRef.current.opacity = lowTier
        ? (active ? 0.42 : 0.3) * nearFade * dimMul
        : dimmed
          ? 0.3
          : 1.0;
      if (!lowTier) {
        outerGlassMatRef.current.thickness = 2.25 * nearFade;
      }
    }
    if (gemMatRef.current) {
      const pulse = isMoving ? Math.sin(t * 2.1) * 0.14 : 0;
      gemMatRef.current.emissiveIntensity = (active ? 0.88 : 0.56 + pulse) * nearFade * dimMul;
    }
    if (innerWhiteMatRef.current) {
      innerWhiteMatRef.current.opacity = nearFade;
    }

    if (groupRef.current) {
      const targetScale = isSelected ? 1.07 : isHovered || isBeatActive ? 1.04 : 1.0;
      groupRef.current.scale.lerp(worldVec.set(targetScale, targetScale, targetScale), 0.1);
      worldVec.set(position[0], position[1], position[2]);
    }
  });

  const satelliteOffsets = useMemo<[number, number, number][]>(
    () => [
      [3.38, 0, 0],
      [-3.38, 0, 0],
      [0, 3.38, 0],
      [0, -3.38, 0]
    ],
    []
  );

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        triggerRipple();
        onSelect?.();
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
      {/* Expanding Click Energy Shockwave Ring */}
      <mesh ref={rippleMeshRef} rotation={[Math.PI / 2.2, 0.2, 0]} visible={false}>
        <ringGeometry args={[0.92, 1.0, 64]} />
        <meshBasicMaterial
          ref={rippleMatRef}
          color={tokens.isDark ? '#B9FFF6' : '#FFFFFF'}
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Optical refractive crystal glass outer shell */}
      <mesh>
        <sphereGeometry args={[2.64, lowTier ? 32 : 56, lowTier ? 32 : 56]} />
        <meshPhysicalMaterial
          ref={outerGlassMatRef}
          color={tokens.isDark ? '#B2F5EC' : '#E8FFFC'}
          transmission={lowTier ? 0 : 0.88}
          transparent={lowTier}
          opacity={lowTier ? 0.34 : 1}
          ior={1.5}
          thickness={2.25}
          attenuationColor={tokens.isDark ? '#167F77' : '#6EDFD3'}
          attenuationDistance={4.4}
          roughness={0.09}
          metalness={0.02}
          clearcoat={0.75}
          clearcoatRoughness={0.16}
          iridescence={lowTier ? 0 : 0.52}
          iridescenceIOR={1.32}
          envMapIntensity={1.65}
          depthWrite={!lowTier}
        />
      </mesh>

      {/* Layer 1: High-density interconnected triangular neural lattice */}
      <mesh ref={outerLatticeRef} material={latticeMat}>
        <icosahedronGeometry args={[2.76, lowTier ? 3 : 4]} />
      </mesh>

      {/* Layer 2: Counter-rotating inner wireframe structure */}
      <mesh ref={innerLatticeRef} material={innerLatticeMat}>
        <icosahedronGeometry args={[2.08, lowTier ? 1 : 2]} />
      </mesh>

      {/* 1,680+ Glowing Neural Synaptic Connection Points */}
      <points key={`synapses-${synapseData.count}`} ref={synapseRef} material={synapseMat}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={synapseData.count}
            array={synapseData.positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aPhase"
            count={synapseData.count}
            array={synapseData.phases}
            itemSize={1}
          />
          <bufferAttribute
            attach="attributes-aSize"
            count={synapseData.count}
            array={synapseData.sizes}
            itemSize={1}
          />
          <bufferAttribute
            attach="attributes-aLayer"
            count={synapseData.count}
            array={synapseData.layers}
            itemSize={1}
          />
        </bufferGeometry>
      </points>

      {/* Primary brushed-platinum astrolabe gimbal ring */}
      <group ref={ring1Ref} rotation={[Math.PI / 2.3, 0.25, 0]}>
        <mesh>
          <torusGeometry args={[3.38, active ? 0.036 : 0.026, 14, 96]} />
          <meshStandardMaterial
            color={active ? '#E8FFFC' : '#A9ECE4'}
            metalness={0.92}
            roughness={0.16}
            emissive={tokens.states.alive}
            emissiveIntensity={active ? 0.28 : 0.08}
            envMapIntensity={1.85}
          />
        </mesh>
        {satelliteOffsets.map((satPos, idx) => (
          <mesh key={idx} position={satPos}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial
              color="#FFFFFF"
              metalness={0.85}
              roughness={0.12}
              emissive={tokens.states.alive}
              emissiveIntensity={0.62}
            />
          </mesh>
        ))}
      </group>

      {/* Secondary precision brushed-titanium orbital arc */}
      <mesh ref={ring2Ref} rotation={[Math.PI / 3.1, -0.45, 0]}>
        <torusGeometry args={[3.76, 0.018, 12, 96]} />
        <meshStandardMaterial
          color="#D4FFF8"
          metalness={0.88}
          roughness={0.18}
          transparent
          opacity={active ? 0.68 : 0.45}
        />
      </mesh>

      {/* Third inner diagonal kinetic stabilizer ring */}
      <mesh ref={ring3Ref} rotation={[-0.65, 0.52, 0.4]}>
        <torusGeometry args={[3.04, 0.014, 10, 84]} />
        <meshStandardMaterial
          color="#A6FFF3"
          metalness={0.9}
          roughness={0.15}
          transparent
          opacity={active ? 0.64 : 0.36}
        />
      </mesh>

      {/* Continuous holographic latitude sonar scanner sweeping across sphere */}
      <mesh ref={scanRingRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.982, 1.0, 64]} />
        <meshBasicMaterial
          ref={scanMatRef}
          color={tokens.isDark ? '#8BFFF0' : '#FFFFFF'}
          transparent
          opacity={0.28}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Active Core Selection Halo */}
      {active && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.95, 4.06, 64]} />
          <meshBasicMaterial color={tokens.focusRing} transparent opacity={0.82} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Multi-layered inner machined astrolabe cage + faceted cut-crystal neural reactor */}
      <group ref={crystalCoreRef}>
        <mesh>
          <octahedronGeometry args={[1.2, 0]} />
          <meshStandardMaterial color="#DDFBF7" transparent opacity={0.05} metalness={0.9} roughness={0.1} />
          <Edges threshold={1} color="#E6FFFC" transparent opacity={active ? 0.92 : 0.66} />
        </mesh>

        <mesh>
          <icosahedronGeometry args={[0.66, 0]} />
          <meshPhysicalMaterial
            ref={gemMatRef}
            color={coreColor}
            emissive={coreColor}
            emissiveIntensity={0.56}
            flatShading
            metalness={0.16}
            roughness={0.07}
            clearcoat={1}
            clearcoatRoughness={0.03}
            reflectivity={1}
            envMapIntensity={2.2}
          />
        </mesh>

        <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]}>
          <octahedronGeometry args={[0.25, 0]} />
          <meshBasicMaterial ref={innerWhiteMatRef} color="#FFFFFF" transparent opacity={1} />
        </mesh>
      </group>

      {/* Restrained Depth-Aware Core Optical Glow */}
      <sprite scale={[2.75, 2.75, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#FFFFFF"
          transparent
          opacity={active ? 0.4 : 0.24}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <sprite scale={[active ? 7.2 : 5.8, active ? 7.2 : 5.8, 1]}>
        <spriteMaterial
          map={glowTex}
          color={coreColor}
          transparent
          opacity={active ? 0.52 : tokens.isDark ? 0.4 : 0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {/* Centered Frosted-Glass Neural Core HUD Tag */}
      {(isHovered || isSelected || isBeatActive) && portalSpec && (
        <Html
          distanceFactor={16}
          position={[-0.2, 3.55, 0]}
          style={{ pointerEvents: 'none', transform: 'translate(-50%, -100%)' }}
        >
          <div className="neural-hud-tooltip">
            <div className="neural-hud-header">
              <span className="neural-hud-dot" style={{ background: portalSpec.accentVar }} />
              <span className="mono neural-hud-code" style={{ color: portalSpec.accentVar }}>
                {portalSpec.code}
              </span>
              <span className="mono neural-hud-tag">SYNAPSE HUB</span>
            </div>
            <div className="neural-hud-title">{portalSpec.featureTitle}</div>
            <div className="mono neural-hud-meta">
              {rootName ? `${rootName} · ` : ''}
              {isHovered ? 'Click core to trigger pulse & zoom' : 'Central Hub Active'}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Distinct 3D geometric node housing + glowing core + smart viewport-safe floating intelligence HUD.
 */
export function IntelligentDataNode({
  id,
  name,
  version,
  riskTotal,
  state,
  isRoot,
  hasAlertChild,
  position,
  isRightOfCenter,
  livePositionsRef,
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
  isRightOfCenter?: boolean;
  livePositionsRef?: React.MutableRefObject<Map<string, THREE.Vector3>>;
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
  const crystalShellRef = useRef<THREE.Group>(null);
  const reticleRef = useRef<THREE.Mesh>(null);
  const innerCoreRef = useRef<THREE.Group>(null);
  const gyroOuterRef = useRef<THREE.Group>(null);
  const gyroInnerRef = useRef<THREE.Mesh>(null);
  const cubeGlassMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const innerGemMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const innerWhiteMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const worldVec = useMemo(() => new THREE.Vector3(...position), [position]);
  const liveWorldVec = useMemo(() => new THREE.Vector3(), []);
  const [alignLeft, setAlignLeft] = useState(Boolean(isRightOfCenter));
  const color = stateHex(state, tokens);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);
  const netTex = useMemo(() => createNetWeaveTexture(), []);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const activityRatio = Math.min(1, Math.max(0.15, riskTotal / 100));
  const seed = useMemo(() => position[0] * 1.3 + position[1] * 0.9 + position[2] * 0.7, [position]);

  useFrame((clock) => {
    const t = clock.clock.getElapsedTime();
    const isMoving = tokens.scene.motion !== 'off';
    const activeNow = isSelected || isHovered || Boolean(isBeatActive);

    if (groupRef.current && isMoving) {
      groupRef.current.position.y = position[1] + Math.sin(t * 1.12 + seed) * 0.16;
      groupRef.current.position.x = position[0] + Math.cos(t * 0.84 + seed) * 0.08;
      if (crystalShellRef.current) {
        crystalShellRef.current.rotation.y = t * (activeNow ? 0.55 : 0.28) + seed;
        crystalShellRef.current.rotation.x = Math.sin(t * 0.65 + seed) * 0.24;
      }
      if (reticleRef.current) {
        reticleRef.current.rotation.z = -t * (activeNow ? 1.25 : 0.75);
      }
      if (gyroOuterRef.current) {
        gyroOuterRef.current.rotation.z = t * (activeNow ? 1.15 : 0.62);
        gyroOuterRef.current.rotation.x = Math.PI / 2.3 + Math.sin(t * 0.48 + seed) * 0.18;
      }
      if (gyroInnerRef.current) {
        gyroInnerRef.current.rotation.y = -t * (activeNow ? 1.35 : 0.78);
      }
      if (innerCoreRef.current) {
        innerCoreRef.current.rotation.y = -t * (0.58 + activityRatio * 0.42) + seed;
        innerCoreRef.current.rotation.x = Math.cos(t * 0.72 + seed) * 0.34;
      }
    }

    if (groupRef.current) {
      groupRef.current.getWorldPosition(liveWorldVec);
      if (livePositionsRef) {
        let entry = livePositionsRef.current.get(id);
        if (!entry) {
          entry = new THREE.Vector3();
          livePositionsRef.current.set(id, entry);
        }
        entry.copy(liveWorldVec);
      }
      if (activeNow) {
        const shouldAlignLeft = liveWorldVec.x >= LANDING_CENTER[0] - 0.35;
        if (shouldAlignLeft !== alignLeft) {
          setAlignLeft(shouldAlignLeft);
        }
      }
    }

    const posForDist = groupRef.current ? liveWorldVec : worldVec.set(...position);
    const dist = clock.camera.position.distanceTo(posForDist);
    const nearFade = THREE.MathUtils.clamp((dist - 0.85) / 1.5, 0.2, 1.0);
    const dimMul = dimmed ? 0.22 : 1.0;

    if (cubeGlassMatRef.current) {
      cubeGlassMatRef.current.opacity = lowTier
        ? (activeNow ? 0.54 : 0.4) * nearFade * dimMul
        : dimmed
          ? 0.32
          : 1.0;
      if (!lowTier) {
        cubeGlassMatRef.current.thickness = 1.65 * nearFade;
      }
    }
    if (innerGemMatRef.current) {
      const pulse = isMoving ? Math.sin(t * (2.6 + activityRatio * 2.8) + seed) * 0.2 : 0;
      const baseIntensity = activeNow ? 0.92 : 0.44 + activityRatio * 0.45 + pulse;
      innerGemMatRef.current.emissiveIntensity = baseIntensity * nearFade * dimMul;
    }
    if (innerWhiteMatRef.current) {
      innerWhiteMatRef.current.opacity = nearFade;
    }
  });

  if (isRoot) {
    return (
      <CentralNeuralSphere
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
  const size = isSelected || isHovered ? 1.64 : isBeatActive ? 1.52 : 1.38;

  const renderOuterHousing = () => {
    const matProps = {
      ref: cubeGlassMatRef,
      color: dimmed ? '#4D606B' : '#D4FFF7',
      transmission: lowTier ? 0 : 0.72,
      transparent: lowTier,
      opacity: lowTier ? 0.45 : 1,
      ior: 1.52,
      thickness: 1.7,
      attenuationColor: color,
      attenuationDistance: dimmed ? 1.0 : 2.3,
      roughness: 0.085,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      iridescence: lowTier ? 0 : 0.5,
      iridescenceIOR: 1.34,
      envMapIntensity: 2.6,
      depthWrite: !lowTier
    };
    const edgeEl = (
      <Edges threshold={15} color="#E6FFFC" transparent opacity={dimmed ? 0.2 : active ? 0.96 : 0.8} />
    );

    if (state === 'Ghost net') {
      return (
        <mesh scale={[0.84, 1.24, 0.84]}>
          <octahedronGeometry args={[size * 0.58, 0]} />
          <meshPhysicalMaterial {...matProps} />
          {edgeEl}
        </mesh>
      );
    }
    if (state === 'Possessed') {
      return (
        <group>
          <mesh>
            <octahedronGeometry args={[size * 0.62, 0]} />
            <meshPhysicalMaterial {...matProps} />
            {edgeEl}
          </mesh>
          <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]}>
            <octahedronGeometry args={[size * 0.52, 0]} />
            <meshStandardMaterial color={color} transparent opacity={0.14} wireframe />
          </mesh>
        </group>
      );
    }
    if (state === 'Haunted') {
      return (
        <mesh>
          <icosahedronGeometry args={[size * 0.56, 0]} />
          <meshPhysicalMaterial {...matProps} />
          {edgeEl}
        </mesh>
      );
    }
    if (state === 'Fading') {
      return (
        <mesh>
          <dodecahedronGeometry args={[size * 0.54, 0]} />
          <meshPhysicalMaterial {...matProps} />
          {edgeEl}
        </mesh>
      );
    }
    return (
      <RoundedBox args={[size, size, size]} radius={0.22} smoothness={lowTier ? 3 : 5}>
        <meshPhysicalMaterial {...matProps} />
        {edgeEl}
      </RoundedBox>
    );
  };

  // Smart HUD anchoring: dynamically flip inward based on live world position so orbiting nodes NEVER clip viewport edge!
  const hudPos: [number, number, number] = alignLeft ? [-1.15, 0.95, 0] : [0.35, 1.35, 0];
  const hudTransform = alignLeft ? 'translate(-100%, -50%)' : 'translate(-20%, -100%)';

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
      <group ref={crystalShellRef}>{renderOuterHousing()}</group>

      {/* Ghost net braided shroud */}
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

      {/* Precision octahedral titanium frame + cut-crystal neural gem core */}
      <group ref={innerCoreRef}>
        <mesh>
          <octahedronGeometry args={[0.56, 0]} />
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
            emissiveIntensity={0.48 + activityRatio * 0.4}
            flatShading
            metalness={0.18}
            roughness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.03}
            reflectivity={1}
            envMapIntensity={2.1}
          />
        </mesh>
        <mesh rotation={[0.4, 0.7, 0]}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshBasicMaterial ref={innerWhiteMatRef} color="#FFFFFF" transparent opacity={1} />
        </mesh>
      </group>

      {/* Restrained optical halo proportional to activity */}
      {!dimmed && (
        <sprite scale={[active ? 3.7 : 2.6 + activityRatio * 0.8, active ? 3.7 : 2.6 + activityRatio * 0.8, 1]}>
          <spriteMaterial
            map={glowTex}
            color={color}
            transparent
            opacity={active ? 0.5 : tokens.isDark ? 0.3 + activityRatio * 0.14 : 0.2}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      )}

      {/* Active Counter-Rotating Orbital Telemetry Gyro + Relay Beacon */}
      <group ref={gyroOuterRef} rotation={[Math.PI / 2.3, 0.3, 0]}>
        <mesh>
          <torusGeometry args={[1.18, active ? 0.034 : 0.022, 14, 72]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={active ? 0.5 : 0.22}
            metalness={0.88}
            roughness={0.16}
            transparent
            opacity={dimmed ? 0.2 : active || state !== 'Alive' ? 0.88 : 0.52}
            envMapIntensity={1.75}
          />
        </mesh>
        <mesh position={[1.18, 0, 0]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        {(state === 'Possessed' || state === 'Haunted' || active) && (
          <mesh ref={gyroInnerRef} rotation={[0.48, -0.52, 0]}>
            <torusGeometry args={[1.32, 0.015, 10, 64]} />
            <meshStandardMaterial
              color="#DCFFFA"
              metalness={0.92}
              roughness={0.14}
              transparent
              opacity={dimmed ? 0.16 : 0.74}
            />
          </mesh>
        )}
      </group>

      {/* Selection Reticle */}
      {active && (
        <mesh ref={reticleRef} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.45, 1.56, 48]} />
          <meshBasicMaterial color={tokens.focusRing} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Viewport-Safe Futuristic Frosted-Glass Floating HUD Tooltip */}
      {active && (
        <Html distanceFactor={16} position={hudPos} style={{ pointerEvents: 'none', transform: hudTransform }}>
          <div className="neural-hud-tooltip">
            <div className="neural-hud-header">
              <span className="neural-hud-dot" style={{ background: color }} />
              {portalSpec && (
                <span className="mono neural-hud-code" style={{ color: portalSpec.accentVar }}>
                  {portalSpec.code}
                </span>
              )}
              <span className="mono neural-hud-tag">{state.toUpperCase()}</span>
            </div>

            {portalSpec && <div className="neural-hud-title">{portalSpec.featureTitle}</div>}

            <div className="mono neural-hud-pkg">
              {name}@{version}
            </div>

            <div className="neural-hud-meter">
              <div className="neural-hud-meter-track">
                <div
                  className="neural-hud-meter-fill"
                  style={{
                    width: `${Math.max(4, Math.min(100, riskTotal))}%`,
                    background: color
                  }}
                />
              </div>
              <span className="mono neural-hud-score">RISK {riskTotal}/100</span>
            </div>

            {portalSpec && isHovered && (
              <div className="mono neural-hud-cta">CLICK TO ZOOM INSIDE</div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}
