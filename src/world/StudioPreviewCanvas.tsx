import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneTheme } from '../theme/useSceneTheme';

function PreviewRig() {
  const tokens = useSceneTheme();
  const groupRef = useRef<THREE.Group>(null);
  const netRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (tokens.scene.motion === 'off') return;
    const t = state.clock.getElapsedTime();
    if (groupRef.current) groupRef.current.rotation.y = t * 0.3;
    if (netRef.current) netRef.current.rotation.x = Math.sin(t * 0.65) * 0.18;
  });

  const ghostCol = tokens.isDark ? tokens.states.ghost : tokens.states.ghostText;

  return (
    <>
      <color attach="background" args={[tokens.waterMid]} />
      <fog attach="fog" args={[tokens.waterFloor, 4, 16 - tokens.scene.depthFog * 5]} />
      <ambientLight intensity={tokens.isDark ? 0.7 : 1.15} />
      <pointLight position={[2, 4, 3]} intensity={1.8} color={tokens.states.alive} />

      <group ref={groupRef}>
        <mesh position={[-1.4, 0.35, 0]}>
          <sphereGeometry args={[0.46, 22, 22]} />
          <meshPhysicalMaterial
            color={tokens.states.alive}
            emissive={tokens.states.alive}
            emissiveIntensity={tokens.isDark ? 1.0 : 0.55}
            roughness={0.2}
            clearcoat={0.8}
          />
        </mesh>

        <mesh ref={netRef} position={[0, -0.1, 0]}>
          <icosahedronGeometry args={[1.05, 1]} />
          <meshBasicMaterial color={ghostCol} wireframe transparent opacity={0.78} />
        </mesh>

        <mesh position={[1.4, -0.45, 0.25]}>
          <sphereGeometry args={[0.44, 20, 20]} />
          <meshPhysicalMaterial
            color={tokens.states.haunted}
            emissive={tokens.states.haunted}
            emissiveIntensity={tokens.isDark ? 0.95 : 0.5}
            roughness={0.2}
            clearcoat={0.8}
          />
        </mesh>
      </group>
    </>
  );
}

export function StudioPreviewCanvas() {
  return (
    <div
      aria-label="Live 3D theme preview"
      style={{
        height: 145,
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid var(--panel-border)',
        position: 'relative'
      }}
    >
      <Canvas camera={{ position: [0, 0.4, 4.6], fov: 44 }} dpr={[1, 1.5]}>
        <PreviewRig />
      </Canvas>
    </div>
  );
}
