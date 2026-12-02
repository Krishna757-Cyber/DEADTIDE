import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, QuadraticBezierLine } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import gsap from 'gsap';
import * as THREE from 'three';
import { useTranslation } from 'react-i18next';
import { useScanStore } from '../data/scanStore';
import {
  CORE_PORTAL_SPEC,
  LANDING_CENTER,
  ORBITING_PORTAL_SPECS,
  landingScrollRef,
  pickLandingBindings,
  useLandingPortalStore,
  type LandingConstellationBindings
} from '../data/landingPortalStore';
import { useAtmosphereStore } from '../data/atmosphereStore';
import { useSceneTheme, useThemeStore } from '../theme/useSceneTheme';
import {
  IntelligentDataNode,
  OrbitalPathwaySystem,
  VolumetricBezierConduit
} from './NeuralInfrastructure';
import { OceanSurface } from './OceanSurface';
import { useQualityStore } from './QualityManager';
import {
  GodRays,
  MarineSnowAndBubbles,
  OceanAtmosphereBackdrop,
  SeabedNecropolis
} from './UnderwaterArchitecture';

function LandingOrbitCarrier({
  center,
  paused,
  children
}: {
  center: [number, number, number];
  paused: boolean;
  children: React.ReactNode;
}) {
  const tokens = useSceneTheme();
  const carrierRef = useRef<THREE.Group>(null);
  const speedRef = useRef(0.14);
  const angleRef = useRef(0);

  useFrame((state, delta) => {
    if (!carrierRef.current || tokens.scene.motion === 'off') return;
    const dt = Math.min(0.05, delta);
    const t = state.clock.getElapsedTime();
    const targetSpeed = paused ? 0.008 : 0.145;
    speedRef.current = THREE.MathUtils.lerp(speedRef.current, targetSpeed, 1 - Math.exp(-dt * 4.5));
    angleRef.current += dt * speedRef.current;

    carrierRef.current.rotation.z = angleRef.current;
    carrierRef.current.rotation.x = Math.sin(t * 0.24) * 0.18;
    carrierRef.current.rotation.y = Math.cos(t * 0.19) * 0.24;
  });

  return (
    <group ref={carrierRef} position={center}>
      {children}
    </group>
  );
}

/**
 * GSAP-smoothed & frame-damped camera system for Landing:
 * - Organic idle camera orbital breathing around the underwater neural sanctuary
 * - Smooth pointer parallax + responsive mobile/desktop framing
 * - Scroll-synchronized CatmullRom spline through orbiting data nodes & core sphere
 * - Smooth dive impulse tracking each moving node's live orbital coordinates
 */
function LandingCameraRig({
  bindings,
  livePositionsRef
}: {
  bindings: LandingConstellationBindings;
  livePositionsRef: React.MutableRefObject<Map<string, THREE.Vector3>>;
}) {
  const { camera, pointer, size } = useThree();
  const tokens = useSceneTheme();
  const activePortalKey = useLandingPortalStore((s) => s.activePortalKey);
  const diveState = useRef({ impulse: 0 });
  const diveTweenRef = useRef<gsap.core.Tween | null>(null);
  const prevPortalRef = useRef<string | null>(null);
  const initializedRef = useRef(false);
  const currentLook = useRef(new THREE.Vector3(2.4, -3.2, 0.5));
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const targetFov = aspect < 1.1 ? 56 : aspect < 1.5 ? 51 : 47;
    if (cam.isPerspectiveCamera && Math.abs(cam.fov - targetFov) > 0.25) {
      cam.fov = targetFov;
      cam.updateProjectionMatrix();
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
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
      diveTweenRef.current?.kill();
      if (activePortalKey && tokens.scene.motion !== 'off') {
        diveState.current.impulse = 1;
        diveTweenRef.current = gsap.to(diveState.current, {
          impulse: 0,
          duration: 0.72,
          ease: 'power3.out'
        });
      } else {
        diveState.current.impulse = 0;
      }
    }
    return () => {
      diveTweenRef.current?.kill();
    };
  }, [activePortalKey, tokens.scene.motion]);

  const { posCurve, lookCurve } = useMemo(() => {
    const posPoints: THREE.Vector3[] = [new THREE.Vector3(-0.2, -2.0, 24.0)];
    const lookPoints: THREE.Vector3[] = [new THREE.Vector3(2.4, -3.2, 0.5)];

    for (const spec of ORBITING_PORTAL_SPECS) {
      const nodeId = bindings.portalToNodeId[spec.key];
      const p = (nodeId ? bindings.positions.get(nodeId) : undefined) ?? LANDING_CENTER;

      posPoints.push(new THREE.Vector3(p[0] - 2.65, p[1] + 0.34, p[2] + 6.4));
      lookPoints.push(new THREE.Vector3(p[0] - 1.45, p[1], p[2]));

      posPoints.push(new THREE.Vector3(p[0] - 1.45, p[1] + 0.08, p[2] + 2.05));
      lookPoints.push(new THREE.Vector3(p[0] - 0.85, p[1], p[2] - 0.95));
    }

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

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const tClock = state.clock.getElapsedTime();

    if (activePortalKey) {
      const nodeId = bindings.portalToNodeId[activePortalKey];
      const liveVec = nodeId ? livePositionsRef.current.get(nodeId) : undefined;
      const staticP = (nodeId ? bindings.positions.get(nodeId) : undefined) ?? LANDING_CENTER;
      const p: [number, number, number] = liveVec ? [liveVec.x, liveVec.y, liveVec.z] : staticP;
      const isCore = activePortalKey === 'core';
      const imp = diveState.current.impulse;

      const basePosX = p[0] - (isCore ? 2.45 : 1.68) + pointer.x * 0.25;
      const basePosY = p[1] + 0.12 + pointer.y * 0.18;
      const basePosZ = p[2] + (isCore ? 5.25 : 3.0);

      const divePosX = p[0] - (isCore ? 1.15 : 0.78);
      const divePosY = p[1] + 0.04;
      const divePosZ = p[2] + (isCore ? 2.0 : 1.2);

      desiredPos.set(
        THREE.MathUtils.lerp(basePosX, divePosX, imp),
        THREE.MathUtils.lerp(basePosY, divePosY, imp),
        THREE.MathUtils.lerp(basePosZ, divePosZ, imp)
      );
      desiredLook.set(
        p[0] - THREE.MathUtils.lerp(isCore ? 1.8 : 1.22, isCore ? 0.72 : 0.5, imp),
        p[1],
        p[2] - 0.58
      );

      if (tokens.scene.motion === 'off') {
        camera.position.copy(desiredPos);
        currentLook.current.copy(desiredLook);
      } else {
        const lerpAlpha = 1 - Math.exp(-dt * (imp > 0.1 ? 6.8 : 4.6));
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

    // Gentle organic current drift + subtle pointer parallax
    const parallaxScale = 1 - Math.min(0.55, t * 0.5);
    const swayX = Math.sin(tClock * 0.22) * 0.36;
    const swayY = Math.cos(tClock * 0.17) * 0.22;
    desiredPos.x += pointer.x * 0.78 * parallaxScale + swayX * parallaxScale;
    desiredPos.y += pointer.y * 0.46 * parallaxScale + swayY * parallaxScale;

    const alpha = 1 - Math.exp(-dt * 4.4);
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
  const rootPos = posMap.get(analysis.graph.rootId) ?? (isLanding ? LANDING_CENTER : ([0, -4, 0] as [number, number, number]));

  const highlightedAncestors = useMemo(() => {
    if (!driftHighlightNodeId) return null;
    const f = analysis.findingsById[driftHighlightNodeId];
    return new Set([driftHighlightNodeId, ...(f?.blastRadiusIds ?? [])]);
  }, [driftHighlightNodeId, analysis.findingsById]);

  const portalNodeId = activePortalKey ? landingBindings.portalToNodeId[activePortalKey] ?? null : null;
  const focusNodeId = hoveredNodeId ?? (isLanding ? portalNodeId : selectedNodeId);
  const centerX = isLanding ? LANDING_CENTER[0] : rootPos[0];
  const liveLandingPositionsRef = useRef(new Map<string, THREE.Vector3>());
  const orbitPaused = Boolean(hoveredNodeId || activePortalKey);

  const rootFinding = useMemo(
    () => landingNodes.find((f) => f.node.isRoot) ?? null,
    [landingNodes]
  );
  const orbitingLandingNodes = useMemo(
    () => (isLanding ? landingNodes.filter((f) => !f.node.isRoot) : landingNodes),
    [isLanding, landingNodes]
  );

  const localLandingPosMap = useMemo(() => {
    const m = new Map<string, [number, number, number]>();
    for (const [id, p] of posMap.entries()) {
      m.set(id, [p[0] - LANDING_CENTER[0], p[1] - LANDING_CENTER[1], p[2] - LANDING_CENTER[2]]);
    }
    return m;
  }, [posMap]);

  return (
    <>
      <fogExp2
        attach="fog"
        args={[tokens.waterFloor, 0.004 + tokens.scene.depthFog * 0.0055]}
      />

      <Environment key={`${tokens.mode}-${tokens.isDark ? 'd' : 'l'}-${tier}`} resolution={tier === 'Low' ? 128 : 256}>
        <Lightformer
          form="rect"
          intensity={tokens.isDark ? 1.45 : 2.1}
          color={tokens.isDark ? '#BDFDF4' : '#FFFFFF'}
          position={[4, 20, 6]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[24, 14, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.9}
          color={tokens.states.alive}
          position={[-12, 6, 10]}
          scale={[16, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#CFFDF6"
          position={[14, 4, -10]}
          scale={[18, 9, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          color={tokens.waterFloor}
          position={[8, -12, -6]}
          scale={[20, 7, 1]}
        />
      </Environment>

      <hemisphereLight args={[tokens.waterTop, tokens.waterFloor, tokens.isDark ? 0.72 : 1.05]} />
      <directionalLight
        castShadow
        position={[12, 26, 14]}
        intensity={tokens.isDark ? 1.6 : 2.05}
        color={tokens.isDark ? '#B9FFF6' : '#FFFFFF'}
      />
      <pointLight
        position={[xOffset, isLanding ? LANDING_CENTER[1] : -4, 6]}
        intensity={2.2}
        color={tokens.states.alive}
      />
      <pointLight
        position={[xOffset + 4, (isLanding ? LANDING_CENTER[1] : -4) + 3.5, -3]}
        intensity={1.5}
        color="#D9FFF9"
      />

      <FrameMonitor />
      <OceanAtmosphereBackdrop />
      <OceanSurface />
      {!isLanding && <SeabedNecropolis y={-21.2} />}
      <GodRays />
      <MarineSnowAndBubbles />

      {/* Multi-Radius 3D Volumetric Orbital Data Pathways & Orbiting Light Trails */}
      <OrbitalPathwaySystem
        center={rootPos}
        highlighted={Boolean(focusNodeId || activePortalKey || scrollBeat === 7)}
        boostSignal={hoveredNodeId ? 1 : 0}
      />

      {isLanding ? (
        <>
          {/* Central Neural Sphere Hub */}
          {rootFinding && (
            <IntelligentDataNode
              key={rootFinding.node.id}
              id={rootFinding.node.id}
              name={rootFinding.node.name}
              version={rootFinding.node.version}
              riskTotal={rootFinding.risk.total}
              state={rootFinding.classification.primaryState}
              isRoot
              hasAlertChild={hasAlertChild}
              position={LANDING_CENTER}
              isRightOfCenter
              isSelected={activePortalKey === CORE_PORTAL_SPEC.key}
              isHovered={hoveredNodeId === rootFinding.node.id}
              isBeatActive={scrollBeat === CORE_PORTAL_SPEC.beat}
              portalSpec={CORE_PORTAL_SPEC}
              dimmed={false}
              onHover={setHoveredNodeId}
              onSelect={() => openPortal(CORE_PORTAL_SPEC.key)}
            />
          )}

          {/* Synchronized Continuous Orbital Carousel for the 6 Feature Data Crystals & Beams */}
          <LandingOrbitCarrier center={LANDING_CENTER} paused={orbitPaused}>
            {landingConduits.map((edge, idx) => {
              const a = localLandingPosMap.get(edge.from);
              const b = localLandingPosMap.get(edge.to);
              if (!a || !b) return null;
              const isHoverEdge = Boolean(focusNodeId && (edge.from === focusNodeId || edge.to === focusNodeId));
              const lineColor = isHoverEdge
                ? tokens.states.alive
                : tokens.isDark
                  ? '#7CF5E5'
                  : '#D8FFF9';

              return (
                <VolumetricBezierConduit
                  key={`${edge.from}->${edge.to}`}
                  from={a}
                  to={b}
                  color={lineColor}
                  boosted={isHoverEdge}
                  isDrift={false}
                  phaseOffset={(idx * 0.21) % 1}
                />
              );
            })}

            {orbitingLandingNodes.map((f) => {
              const relPos = localLandingPosMap.get(f.node.id);
              const absPos = posMap.get(f.node.id);
              if (!relPos || !absPos) return null;
              const portalSpec = landingBindings.nodeToPortal[f.node.id];
              const isBeatActive = Boolean(portalSpec && scrollBeat === portalSpec.beat);
              const isNodeSelected = Boolean(portalSpec && activePortalKey === portalSpec.key);

              return (
                <IntelligentDataNode
                  key={f.node.id}
                  id={f.node.id}
                  name={f.node.name}
                  version={f.node.version}
                  riskTotal={f.risk.total}
                  state={f.classification.primaryState}
                  position={relPos}
                  isRightOfCenter={absPos[0] >= centerX - 0.35}
                  livePositionsRef={liveLandingPositionsRef}
                  isSelected={isNodeSelected}
                  isHovered={hoveredNodeId === f.node.id}
                  isBeatActive={isBeatActive}
                  portalSpec={portalSpec}
                  dimmed={false}
                  onHover={setHoveredNodeId}
                  onSelect={(id) => {
                    const spec = landingBindings.nodeToPortal[id] ?? CORE_PORTAL_SPEC;
                    openPortal(spec.key);
                  }}
                />
              );
            })}
          </LandingOrbitCarrier>
        </>
      ) : (
        <>
          {/* Explorer Mode Conduits + Force/Seabed Dependency Graph */}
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

            const lineColor = isDriftEdge
              ? tokens.states.haunted
              : isHoverEdge
                ? tokens.states.alive
                : tokens.isDark
                  ? '#7CF5E5'
                  : '#D8FFF9';

            if (isHoverEdge || isDriftEdge || isRisky) {
              return (
                <VolumetricBezierConduit
                  key={`${edge.from}->${edge.to}`}
                  from={a}
                  to={b}
                  color={lineColor}
                  boosted={isHoverEdge}
                  isDrift={isDriftEdge}
                  phaseOffset={(idx * 0.21) % 1}
                />
              );
            }

            const mid: [number, number, number] = [
              (a[0] + b[0]) * 0.5,
              (a[1] + b[1]) * 0.5 + 1.4,
              (a[2] + b[2]) * 0.5
            ];

            return (
              <QuadraticBezierLine
                key={`${edge.from}->${edge.to}`}
                start={a}
                end={b}
                mid={mid}
                color={lineColor}
                lineWidth={1.15}
                transparent
                opacity={tokens.isDark ? 0.36 : 0.48}
              />
            );
          })}

          {landingNodes.map((f) => {
            const pos = posMap.get(f.node.id);
            if (!pos) return null;
            const matchesQuery = !q || f.node.name.toLowerCase().includes(q);
            const matchesState = !stateFilter || f.node.isRoot || f.classification.primaryState === stateFilter;
            const dimmed = !matchesQuery || !matchesState;

            return (
              <IntelligentDataNode
                key={f.node.id}
                id={f.node.id}
                name={f.node.name}
                version={f.node.version}
                riskTotal={f.risk.total}
                state={f.classification.primaryState}
                isRoot={f.node.isRoot}
                hasAlertChild={hasAlertChild}
                position={pos}
                isRightOfCenter={pos[0] >= centerX - 0.35}
                isSelected={selectedNodeId === f.node.id}
                isHovered={hoveredNodeId === f.node.id}
                dimmed={dimmed}
                onHover={setHoveredNodeId}
                onSelect={selectNode}
              />
            );
          })}
        </>
      )}

      {isLanding ? (
        <LandingCameraRig bindings={landingBindings} livePositionsRef={liveLandingPositionsRef} />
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
            luminanceThreshold={0.94}
            luminanceSmoothing={0.22}
            intensity={tokens.isDark ? 0.32 : 0.22}
          />
          <Vignette
            eskil={false}
            offset={0.26}
            darkness={tokens.isDark ? 0.36 : 0.14}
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
        camera={{ position: route === '/' ? [-0.2, -2.0, 24.0] : [0, -5, 25], fov: 47 }}
        dpr={[1, dpr]}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
        onPointerMissed={() => {
          if (route === '/') closePortal();
        }}
      >
        <DependencyWorld route={route} />
      </Canvas>
    </div>
  );
}
