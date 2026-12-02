import * as THREE from 'three';

export function createWaterBackdropMaterial(
  top: string,
  mid: string,
  floor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uMid: { value: new THREE.Color(mid) },
      uFloor: { value: new THREE.Color(floor) },
      uTime: { value: 0 },
      uCameraY: { value: 0 }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uFloor;
      uniform float uTime;
      uniform float uCameraY;
      varying vec3 vWorldPos;

      void main() {
        vec3 dir = normalize(vWorldPos);
        float depthShift = clamp(-uCameraY / 35.0, 0.0, 0.45);
        float h = clamp((dir.y + 0.52 - depthShift * 0.45) / 1.08, 0.0, 1.0);

        vec3 col = mix(uFloor, uMid, smoothstep(0.0, 0.46, h));
        col = mix(col, uTop, smoothstep(0.44, 1.0, h));

        float wave = sin(dir.x * 11.0 + uTime * 0.5) * cos(dir.z * 9.0 - uTime * 0.4);
        float surfaceGlow = smoothstep(0.62, 1.0, h) * (0.5 + 0.5 * wave) * 0.14;
        col = mix(col, uTop * 1.12 + vec3(0.05), surfaceGlow);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

/**
 * Seamless 360-degree curved underwater panorama dome shader with exposure lift
 * so dark/abyss underwater ruins remain richly illuminated with emerald-aqua rays.
 */
export function createCurvedPanoramaDomeMaterial(
  texture: THREE.Texture,
  top: string,
  mid: string,
  floor: string,
  tint: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uMap: { value: texture },
      uTop: { value: new THREE.Color(top) },
      uMid: { value: new THREE.Color(mid) },
      uFloor: { value: new THREE.Color(floor) },
      uTint: { value: new THREE.Color(tint) },
      uTime: { value: 0 },
      uMixStrength: { value: 0.92 },
      uExposure: { value: 1.55 }
    },
    vertexShader: `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uFloor;
      uniform vec3 uTint;
      uniform float uTime;
      uniform float uMixStrength;
      uniform float uExposure;
      varying vec3 vLocalPos;

      void main() {
        vec3 dir = normalize(vLocalPos);

        float lon = atan(dir.x, -dir.z) / 6.2831853 + 0.5;
        float u = abs(fract(lon * 2.0) * 2.0 - 1.0);

        float elev = asin(clamp(dir.y, -1.0, 1.0)) / 1.5707963;
        float v = clamp(elev * 1.1 + 0.50, 0.02, 0.98);

        float sway = sin(v * 10.0 + uTime * 0.45) * 0.0022;
        vec3 rawTex = texture2D(uMap, vec2(clamp(u + sway, 0.005, 0.995), v)).rgb;

        // Lift shadows & emerald midtones gently so dark underwater scenes glow cleanly
        vec3 texCol = pow(rawTex, vec3(0.86)) * uExposure * uTint;

        float h = clamp((dir.y + 0.55) / 1.15, 0.0, 1.0);
        vec3 waterCol = mix(uFloor, uMid, smoothstep(0.0, 0.48, h));
        waterCol = mix(waterCol, uTop, smoothstep(0.45, 1.0, h));

        float poleMask = smoothstep(-0.78, -0.25, dir.y) * (1.0 - smoothstep(0.38, 0.80, dir.y));
        vec3 finalCol = mix(waterCol, texCol, poleMask * uMixStrength);

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `
  });
}

/**
 * Custom Fresnel refractive-look crystal glass shader for 3D spheres & beveled package cubes.
 * Produces crisp luminous rim highlights, specular sky reflection, and translucent center.
 */
export function createCrystalGlassMaterial(
  colorHex: string,
  rimHex: string,
  opacity = 0.42
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uRim: { value: new THREE.Color(rimHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vWorldNormal;

      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uRim;
      uniform float uOpacity;
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vWorldNormal;

      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.3);

        // Top-down underwater sun specular reflection
        vec3 lightDir = normalize(vec3(0.25, 0.9, 0.4));
        vec3 halfVec = normalize(lightDir + normalize(vViewDir));
        float spec = pow(max(dot(normalize(vNormalView), halfVec), 0.0), 42.0);

        vec3 glassCol = mix(uColor * 0.55, uRim, fresnel * 0.85) + vec3(0.9, 1.0, 0.98) * spec * 0.95;
        float alpha = clamp(uOpacity * 0.35 + fresnel * 0.72 + spec * 0.5, 0.08, 0.92);

        gl_FragColor = vec4(glassCol, alpha);
      }
    `
  });
}

export function createGodRayMaterial(color: string, intensity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: intensity },
      uColor: { value: new THREE.Color(color) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        float edgeFade = pow(sin(vUv.x * 3.14159), 2.4);
        float vertFade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float shimmer = 0.78 + 0.22 * sin(vUv.x * 9.0 + uTime * 0.55) * cos(vUv.y * 3.0 - uTime * 0.3);
        float alpha = edgeFade * vertFade * shimmer * uIntensity * 0.18;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
}
