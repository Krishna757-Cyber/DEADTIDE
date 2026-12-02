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
 * Seamless 360-degree curved underwater panorama dome shader with water distortion shimmer,
 * zenith Snell optical scattering, and deep-turquoise/cyan atmospheric color grading.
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

        // Multi-frequency subtle underwater current refraction wave
        float swayU = sin(v * 11.0 + uTime * 0.42) * 0.0024 + cos(lon * 18.0 - uTime * 0.28) * 0.0012;
        float swayV = cos(u * 14.0 + uTime * 0.34) * 0.0014;
        vec3 rawTex = texture2D(uMap, vec2(clamp(u + swayU, 0.005, 0.995), clamp(v + swayV, 0.005, 0.995))).rgb;

        vec3 texCol = pow(max(rawTex, vec3(0.0001)), vec3(0.86)) * uExposure * uTint;

        float h = clamp((dir.y + 0.55) / 1.15, 0.0, 1.0);
        vec3 waterCol = mix(uFloor, uMid, smoothstep(0.0, 0.48, h));
        waterCol = mix(waterCol, uTop, smoothstep(0.45, 1.0, h));

        // Overhead Snell's window glow + caustic shimmer high in the water column
        vec3 sunDir = normalize(vec3(0.24, 0.94, -0.22));
        float sunAlign = pow(max(dot(dir, sunDir), 0.0001), 4.5);
        float upperShimmer = smoothstep(0.32, 0.95, h) * (0.55 + 0.45 * sin(dir.x * 15.0 + uTime * 0.7) * cos(dir.z * 13.0 - uTime * 0.55));
        waterCol += uTop * (sunAlign * 0.28 + upperShimmer * 0.09);

        float poleMask = smoothstep(-0.78, -0.25, dir.y) * (1.0 - smoothstep(0.38, 0.80, dir.y));
        vec3 finalCol = mix(waterCol, texCol, poleMask * uMixStrength);

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `
  });
}

/**
 * Custom Fresnel refractive-look crystal glass shader.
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

/**
 * Multi-harmonic volumetric light shaft shader with soft vertical feathering and caustic streaks.
 */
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
      varying float vDist;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vDist;

      void main() {
        float edgeFade = pow(max(sin(vUv.x * 3.14159265), 0.0001), 2.35);
        float vertFade = smoothstep(0.0, 0.82, vUv.y) * smoothstep(1.0, 0.70, vUv.y);
        float streak1 = sin(vUv.x * 14.0 + uTime * 0.48 + vUv.y * 2.2);
        float streak2 = cos(vUv.x * 23.0 - uTime * 0.36 - vUv.y * 3.1);
        float shimmer = 0.74 + 0.16 * streak1 + 0.10 * streak2;
        float depthFade = smoothstep(3.0, 14.0, vDist);
        float alpha = edgeFade * vertFade * shimmer * depthFade * uIntensity * 0.21;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
}

/**
 * Procedural ancient submerged stone shader with multi-layer animated underwater caustics
 * and depth-based turquoise/cyan optical absorption.
 */
export function createCausticStoneMaterial(
  stoneColor: string,
  causticColor: string,
  fogColor: string,
  fogDensity = 0.018
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uStoneColor: { value: new THREE.Color(stoneColor) },
      uCausticColor: { value: new THREE.Color(causticColor) },
      uFogColor: { value: new THREE.Color(fogColor) },
      uFogDensity: { value: fogDensity },
      uCausticStrength: { value: 0.72 }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vViewDist;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 mv = viewMatrix * wp;
        vViewDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uStoneColor;
      uniform vec3 uCausticColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uCausticStrength;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vViewDist;

      // Dual-layer interference caustic web without expensive texture lookups
      float causticPattern(vec2 p, float t) {
        vec2 uv1 = p * 0.24 + vec2(t * 0.18, -t * 0.13);
        vec2 uv2 = p * 0.31 + vec2(-t * 0.14, t * 0.21);
        float a = sin(uv1.x * 3.1 + sin(uv1.y * 2.7 + t * 0.7)) * cos(uv1.y * 3.3 + cos(uv1.x * 2.4 - t * 0.6));
        float b = sin(uv2.x * 3.7 - cos(uv2.y * 2.9 - t * 0.5)) * cos(uv2.y * 3.1 + sin(uv2.x * 2.8 + t * 0.65));
        float web = 1.0 - abs(a + b) * 0.5;
        return pow(clamp(web, 0.0001, 1.0), 5.5);
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(vec3(0.32, 0.91, 0.26));
        float ndotl = clamp(dot(N, L), 0.0, 1.0);

        // Chiseled limestone surface micro-grain + column fluting variation
        float strata = sin(vWorldPos.y * 2.6 + sin(vWorldPos.x * 1.4) * 0.6) * 0.08;
        float grain = sin(vWorldPos.x * 5.2 + vWorldPos.z * 4.8) * cos(vWorldPos.y * 7.1) * 0.04;
        vec3 albedo = uStoneColor * (0.86 + strata + grain);

        // Overhead underwater diffuse + subtle teal rim lighting
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float rim = pow(max(1.0 - max(dot(N, viewDir), 0.0), 0.0001), 3.0);
        vec3 lit = albedo * (0.34 + ndotl * 0.66) + uCausticColor * rim * 0.16;

        // Animated caustics project most intensely on upper/oblique faces near surface light
        vec2 cUv = vWorldPos.xz + vWorldPos.xy * 0.32;
        float caustic = causticPattern(cUv, uTime);
        float topMask = smoothstep(-0.25, 0.85, dot(N, L));
        float heightAtten = smoothstep(-26.0, 6.0, vWorldPos.y);
        lit += uCausticColor * caustic * topMask * heightAtten * uCausticStrength;

        // Underwater color absorption + exponential fog into abyssal/daybreak water
        float fogFactor = 1.0 - exp(-pow(max(vViewDist * uFogDensity, 0.0001), 1.38));
        vec3 finalCol = mix(lit, uFogColor, clamp(fogFactor, 0.0, 0.96));

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `
  });
}

/**
 * Custom GLSL Points shader for thousands of glowing neural synapses across the sphere
 * with harmonic twinkling, gentle breathing, and interactive outward click shockwaves.
 */
export function createNeuralSynapseMaterial(
  colorHex: string,
  pulseHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uPulseColor: { value: new THREE.Color(pulseHex) },
      uPixelRatio: { value: 1.4 },
      uBoost: { value: 0 },
      uDimmed: { value: 1.0 },
      uRippleProgress: { value: -1.0 }
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      attribute float aLayer;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uBoost;
      uniform float uRippleProgress;

      varying float vAlpha;
      varying float vHot;

      void main() {
        vec3 pos = position;
        float distR = length(pos);
        vec3 dir = normalize(pos);

        // Organic breathing wave
        float breath = sin(uTime * 1.15 + pos.y * 1.6 + pos.x * 1.1 + aPhase * 3.0) * 0.032;
        pos += dir * breath * (1.0 + uBoost * 0.45);

        // Click-triggered spherical ripple sweep across elevation/latitude
        float elevNorm = clamp((dir.y + 1.0) * 0.5, 0.0, 1.0);
        float rippleWave = 0.0;
        if (uRippleProgress >= 0.0 && uRippleProgress <= 1.25) {
          float wavePos = uRippleProgress * 1.25;
          float d = abs((1.0 - elevNorm) - wavePos * 0.85);
          rippleWave = exp(-d * d * 48.0) * (1.0 - smoothstep(0.85, 1.25, uRippleProgress));
          pos += dir * rippleWave * 0.16;
        }

        // Traveling synaptic activity signal
        float twinkle = 0.48 + 0.52 * sin(uTime * (1.8 + aLayer * 0.7) + aPhase * 6.2831);
        float stream = pow(max(0.0001, sin(uTime * 1.6 - pos.x * 1.4 + pos.z * 1.2 + aPhase)), 6.0);

        vHot = clamp(stream * 0.7 + rippleWave * 1.15 + uBoost * 0.35, 0.0, 1.0);
        vAlpha = clamp((0.35 + twinkle * 0.55 + rippleWave * 0.85) * (1.0 + uBoost * 0.3), 0.12, 1.0);

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        float dist = max(1.0, -mvPos.z);
        float basePt = aSize * (1.0 + stream * 0.55 + rippleWave * 0.95 + uBoost * 0.25);
        gl_PointSize = clamp(basePt * uPixelRatio * (185.0 / dist), 1.5, 22.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uPulseColor;
      uniform float uDimmed;

      varying float vAlpha;
      varying float vHot;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c) * 2.0;
        if (d > 1.0) discard;

        float core = exp(-d * d * 5.2);
        float halo = smoothstep(1.0, 0.15, d) * 0.55;
        float glow = clamp(core + halo, 0.0, 1.0);

        vec3 col = mix(uColor, uPulseColor, clamp(vHot + core * 0.35, 0.0, 1.0));
        gl_FragColor = vec4(col, glow * vAlpha * uDimmed);
      }
    `
  });
}

/**
 * Custom GLSL wireframe lattice shader that sweeps luminous cyan-white data bursts across edges.
 */
export function createNeuralLatticeMaterial(
  baseHex: string,
  pulseHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    wireframe: true,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseHex) },
      uPulseColor: { value: new THREE.Color(pulseHex) },
      uOpacity: { value: 0.24 },
      uRippleProgress: { value: -1.0 },
      uBoost: { value: 0 }
    },
    vertexShader: `
      uniform float uTime;
      uniform float uRippleProgress;
      varying vec3 vLocalPos;

      void main() {
        vec3 pos = position;
        vec3 dir = normalize(position);
        float breath = sin(uTime * 1.15 + pos.y * 1.6 + pos.x * 1.1) * 0.032;
        pos += dir * breath;

        if (uRippleProgress >= 0.0 && uRippleProgress <= 1.25) {
          float elev = 1.0 - clamp((dir.y + 1.0) * 0.5, 0.0, 1.0);
          float d = abs(elev - uRippleProgress);
          float shock = exp(-d * d * 42.0) * (1.0 - smoothstep(0.85, 1.25, uRippleProgress));
          pos += dir * shock * 0.14;
        }

        vLocalPos = pos;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uPulseColor;
      uniform float uOpacity;
      uniform float uRippleProgress;
      uniform float uBoost;
      varying vec3 vLocalPos;

      void main() {
        float waveA = pow(max(0.0001, 0.5 + 0.5 * sin(vLocalPos.x * 2.4 + vLocalPos.y * 1.9 - uTime * 2.2)), 7.0);
        float waveB = pow(max(0.0001, 0.5 + 0.5 * cos(vLocalPos.z * 2.6 - vLocalPos.y * 2.1 + uTime * 1.7)), 9.0);
        float signal = clamp(waveA * 0.7 + waveB * 0.7, 0.0, 1.0);

        float ripple = 0.0;
        if (uRippleProgress >= 0.0 && uRippleProgress <= 1.25) {
          float elev = 1.0 - clamp((normalize(vLocalPos).y + 1.0) * 0.5, 0.0, 1.0);
          float d = abs(elev - uRippleProgress);
          ripple = exp(-d * d * 42.0) * (1.0 - smoothstep(0.85, 1.25, uRippleProgress));
        }

        vec3 col = mix(uBaseColor, uPulseColor, clamp(signal * 0.85 + ripple + uBoost * 0.25, 0.0, 1.0));
        float alpha = clamp(uOpacity + signal * 0.38 + ripple * 0.65 + uBoost * 0.18, 0.04, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}

/**
 * Volumetric 3D tubular waveguide shader with Fresnel rim luminosity and traveling data pulses.
 */
export function createOrbitalPathwayMaterial(
  baseHex: string,
  pulseHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseHex) },
      uPulseColor: { value: new THREE.Color(pulseHex) },
      uOpacity: { value: 0.46 },
      uSpeed: { value: 0.55 },
      uPhase: { value: 0 },
      uBoost: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uPulseColor;
      uniform float uOpacity;
      uniform float uSpeed;
      uniform float uPhase;
      uniform float uBoost;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = mix(0.45, 1.15, pow(max(1.0 - ndotv, 0.0001), 1.4));

        float fwd = fract(vUv.x - uTime * uSpeed + uPhase);
        float tail = smoothstep(0.72, 1.0, fwd) * (1.0 - smoothstep(0.985, 1.0, fwd));
        float dual = smoothstep(0.84, 1.0, fract(vUv.x * 2.0 - uTime * (uSpeed * 1.35) + uPhase * 1.7));

        float energy = clamp(tail * 1.15 + dual * 0.55, 0.0, 1.0);
        vec3 col = mix(uBaseColor, uPulseColor, clamp(energy + uBoost * 0.35, 0.0, 1.0));
        float alpha = clamp((uOpacity + energy * 0.52 + uBoost * 0.28) * fresnel, 0.06, 0.95);

        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}
