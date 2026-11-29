import * as THREE from 'three';

const PLEAT_COUNT = 16;
const U_SEGS = PLEAT_COUNT * 18; // 288 segments around circumference
const V_SEGS = 38;

/**
 * Soft plush wool pleat fold profile in [-1, +1]:
 * Broad softly rounded outer wool ribs with organic deep shadow valleys,
 * matching the soft tailored drape in the reference rather than rigid origami.
 */
function woolPleat(phase) {
  const a = phase * Math.PI * 2;
  // Blend cosine + slight 2nd harmonic asymmetry for soft knife-pleat fullness
  return Math.cos(a) * 0.78 + Math.sin(a * 2.0 - 0.5) * 0.22;
}

/**
 * Snug brushed-wool waistband gently hugging waist & curving softly down in front.
 */
function buildWaistbandGeometry() {
  const uSegs = 128;
  const vSegs = 12;
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const foldAO = new Float32Array(cols * rows);

  let ptr = 0;
  let uvPtr = 0;
  let idx = 0;

  for (let j = 0; j < rows; j++) {
    const v = j / vSegs;
    for (let i = 0; i < cols; i++) {
      const u = i / uSegs;
      const theta = (u - 0.5) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Gentle anatomical front-center curve matching reference waistband silhouette
      const frontDip = Math.pow(Math.max(0, cosT), 1.45) * 0.038;
      const backLift = Math.pow(Math.max(0, -cosT), 1.5) * 0.012;
      const yTop = 1.186 - frontDip + backLift;
      const yBot = 1.052 - frontDip * 0.78 + backLift * 0.6;
      const y = THREE.MathUtils.lerp(yTop, yBot, v);

      const rx = THREE.MathUtils.lerp(0.474, 0.526, v);
      const rz = THREE.MathUtils.lerp(0.312, 0.350, v);
      const cz = THREE.MathUtils.lerp(0.002, -0.006, v);

      positions[ptr++] = sinT * rx;
      positions[ptr++] = y;
      positions[ptr++] = cz + cosT * rz;
      uvs[uvPtr++] = u;
      uvs[uvPtr++] = v * 0.14;
      foldAO[idx++] = 0.88 + 0.10 * Math.sin(v * Math.PI);
    }
  }

  const indices = [];
  for (let j = 0; j < vSegs; j++) {
    for (let i = 0; i < uSegs; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = (j + 1) * cols + i;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('aFoldAO', new THREE.BufferAttribute(foldAO, 1));
  geom.setAttribute('aIsBand', new THREE.BufferAttribute(new Float32Array(cols * rows).fill(1), 1));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * 16-pleat convex bell-draped brushed-wool & tartan mini-skirt with zero skin clipping
 * from all 360° angles, plush soft wool shader, and interactive hem-grab + wind physics.
 */
export function createSkirt(wardrobe, sharedUniforms) {
  const group = new THREE.Group();
  group.name = 'skirtGroup';

  const cols = U_SEGS + 1;
  const rows = V_SEGS + 1;
  const count = cols * rows;

  const restPos = new Float32Array(count * 3);
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const foldAO = new Float32Array(count);
  const restFoldAO = new Float32Array(count);
  const isBand = new Float32Array(count);
  const colTheta = new Float32Array(cols);
  const colPleatPhase = new Float32Array(cols);

  let ptr = 0;
  let uvPtr = 0;
  let vIdx = 0;

  for (let i = 0; i < cols; i++) {
    const u = i / U_SEGS;
    colTheta[i] = (u - 0.5) * Math.PI * 2;
    // Slight organic phase variation so pleats don't look mathematically robotic
    colPleatPhase[i] = u * PLEAT_COUNT + 0.15 + Math.sin(u * Math.PI * 6) * 0.04;
  }

  for (let j = 0; j < rows; j++) {
    const v = j / V_SEGS;
    // Convex hip-hugging bell flare (curves softly outward over hips instead of flat cone!)
    const bell = Math.pow(v, 0.78);
    // Gentle pleat depth near hip (prevents clipping!) growing lushly toward hem
    const pleatAmp = 0.006 + Math.pow(v, 1.35) * 0.056;

    for (let i = 0; i < cols; i++) {
      const u = i / U_SEGS;
      const theta = colTheta[i];
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const frontDip = Math.pow(Math.max(0, cosT), 1.45) * 0.030 * (1.0 - v * 0.65);
      const backLift = Math.pow(Math.max(0, -cosT), 1.5) * 0.008 * (1.0 - v * 0.5);
      const pleat = woolPleat(colPleatPhase[i]);

      // Organic gravity hem drape undulation matching the soft scalloped bottom hem in reference
      const organicWave =
        (Math.sin(theta * 3.0 + 0.6) * 0.015 +
          Math.cos(theta * 5.0 - 0.3) * 0.009 +
          Math.sin(theta * 7.0 + 1.4) * 0.006) *
        Math.pow(v, 1.2);
      const pleatHemDip = pleat * 0.016 * Math.pow(v, 1.45);

      const yTop = 1.060 - frontDip + backLift;
      const yBot = 0.342 + organicWave * 1.15 - pleatHemDip;
      const y = THREE.MathUtils.lerp(yTop, yBot, v);

      // Generous clearance over hips/pelvis from ALL 360° angles (min inner trough > torso radius)
      const rxBase = THREE.MathUtils.lerp(0.525, 0.760, bell);
      const rzBase = THREE.MathUtils.lerp(0.352, 0.575, bell);
      const cz = THREE.MathUtils.lerp(-0.006, -0.022, bell);

      // Slightly bias pleats outward ([-0.35, +1.0]) so troughs never dig inward into hips
      const pleatOutward = (pleat * 0.65 + 0.35) * pleatAmp;
      const rx = rxBase + pleatOutward + organicWave * 0.55;
      const rz = rzBase + pleatOutward * 0.94 + organicWave * 0.48;

      const x = sinT * rx;
      const z = cz + cosT * rz;

      restPos[ptr] = positions[ptr] = x;
      restPos[ptr + 1] = positions[ptr + 1] = y;
      restPos[ptr + 2] = positions[ptr + 2] = z;
      ptr += 3;

      uvs[uvPtr++] = u;
      uvs[uvPtr++] = v;

      // Soft sculpted ambient occlusion tucked inside wool folds
      const valley = 1.0 - (pleat * 0.5 + 0.5);
      const ao = 1.0 - valley * (0.16 + Math.pow(v, 0.85) * 0.38);
      restFoldAO[vIdx] = foldAO[vIdx] = ao;
      isBand[vIdx] = 0;
      vIdx++;
    }
  }

  const indices = [];
  for (let j = 0; j < V_SEGS; j++) {
    for (let i = 0; i < U_SEGS; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = (j + 1) * cols + i;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  skirtGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  skirtGeo.setAttribute('aFoldAO', new THREE.BufferAttribute(foldAO, 1));
  skirtGeo.setAttribute('aIsBand', new THREE.BufferAttribute(isBand, 1));
  skirtGeo.setIndex(indices);
  skirtGeo.computeVertexNormals();

  const uniforms = {
    uInspectionLight: sharedUniforms.inspectionLight,
    uSkirtStyle: { value: 0 },
    uWoolTex: { value: wardrobe.brushedWool },
    uTartanTex: { value: wardrobe.skirts[1].map },
    uAmbColor: sharedUniforms.studioAmb,
    uKeyColor: sharedUniforms.studioKey,
    uRimColor: sharedUniforms.studioRim,
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aFoldAO;
      attribute float aIsBand;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying float vFoldAO;
      varying float vIsBand;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        vUv = uv;
        vFoldAO = aFoldAO;
        vIsBand = aIsBand;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uInspectionLight;
      uniform int uSkirtStyle;
      uniform sampler2D uWoolTex;
      uniform sampler2D uTartanTex;
      uniform vec3 uAmbColor;
      uniform vec3 uKeyColor;
      uniform vec3 uRimColor;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying float vFoldAO;
      varying float vIsBand;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 N = normalize(vNormal);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewDir);

        vec3 keyDir = normalize(mix(vec3(-0.20, 0.42, 0.89), vec3(0.86, 0.16, 0.48), uInspectionLight));
        vec3 fillDir = normalize(vec3(0.65, -0.10, 0.75));

        // Tactile brushed-wool melange grain + fine felt micro-speckle visible at 1.00x and macro zoom
        float woolA = texture2D(uWoolTex, vUv * vec2(24.0, 9.0)).r;
        float woolB = texture2D(uWoolTex, vUv * vec2(60.0, 24.0)).r;
        float felt = hash21(floor(vUv * vec2(720.0, 260.0))) - 0.5;
        float woolGrain = clamp(mix(woolA, woolB, 0.5) + felt * 0.22, 0.0, 1.0);

        vec3 albedo;
        if (uSkirtStyle == 0) {
          // Soft heathered charcoal brushed wool + warm ivory-stone double hem stripes
          albedo = vec3(0.145, 0.150, 0.162);
          if (vIsBand < 0.5) {
            float s1 = smoothstep(0.870, 0.876, vUv.y) * (1.0 - smoothstep(0.896, 0.902, vUv.y));
            float s2 = smoothstep(0.922, 0.928, vUv.y) * (1.0 - smoothstep(0.948, 0.954, vUv.y));
            float stripe = clamp(s1 + s2, 0.0, 1.0);
            vec3 ivoryStripe = vec3(0.645, 0.630, 0.598);
            albedo = mix(albedo, ivoryStripe, stripe);
          } else {
            albedo *= 0.89;
          }
        } else if (uSkirtStyle == 3) {
          albedo = vec3(0.85, 0.842, 0.822);
          if (vIsBand > 0.5) albedo *= 0.96;
        } else if (uSkirtStyle == 4) {
          // Warm editorial camel brushed wool
          albedo = vec3(0.68, 0.545, 0.405);
          if (vIsBand > 0.5) albedo *= 0.93;
        } else {
          vec2 tartanUv = vIsBand > 0.5 ? vUv * vec2(12.0, 1.8) : vUv * vec2(12.0, 3.6);
          albedo = texture2D(uTartanTex, tartanUv).rgb;
        }

        // Authentic heathered wool weave micro-contrast
        albedo *= mix(0.76, 1.24, woolGrain);

        float NdotL = dot(N, keyDir);
        float diff = clamp((NdotL + 0.36) / 1.36, 0.0, 1.0);
        float fill = clamp(dot(N, fillDir) * 0.5 + 0.5, 0.0, 1.0);
        float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.3);

        // Soft velvety wool microfiber fuzz sheen along grazing folds
        float sheen = fresnel * mix(0.15, 0.25, uInspectionLight) * (0.55 + 0.45 * woolGrain);
        float insideShade = gl_FrontFacing ? 1.0 : 0.58;

        vec3 amb = (uAmbColor * 1.15) * mix(1.0, 0.65, uInspectionLight);
        vec3 keyCol = (uKeyColor * 0.94) * mix(0.90, 1.15, uInspectionLight);
        vec3 fillCol = (uRimColor * 0.85) * mix(0.30, 0.15, uInspectionLight);

        vec3 col = albedo * (amb + keyCol * diff + fillCol * fill) * vFoldAO * insideShade;
        col += mix(uRimColor * 0.92, vec3(0.95, 0.94, 0.90), uSkirtStyle == 3 ? 0.72 : 0.25) * sheen * vFoldAO;

        if (vIsBand < 0.5) {
          col *= 0.84 + 0.16 * smoothstep(0.0, 0.09, vUv.y);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const waistbandMesh = new THREE.Mesh(buildWaistbandGeometry(), material);
  waistbandMesh.name = 'skirtWaistband';
  const skirtMesh = new THREE.Mesh(skirtGeo, material);
  skirtMesh.name = 'skirtBody';
  group.add(waistbandMesh, skirtMesh);

  const colFlare = new Float32Array(cols);
  const colFlareVel = new Float32Array(cols);
  const colLift = new Float32Array(cols);
  const colLiftVel = new Float32Array(cols);
  const colSway = new Float32Array(cols);
  const colSwayVel = new Float32Array(cols);

  const grabState = {
    active: false,
    theta: 0,
    pullOut: 0,
    pullUp: 0,
    pullSide: 0,
    worldAnchor: new THREE.Vector3(),
  };

  function setStyle(styleIndex) {
    uniforms.uSkirtStyle.value = styleIndex;
    const item = wardrobe.skirts[styleIndex];
    if (item && item.map) {
      uniforms.uTartanTex.value = item.map;
    }
  }

  function startGrab(localPoint) {
    grabState.active = true;
    grabState.theta = Math.atan2(localPoint.x, localPoint.z);
    grabState.pullOut = 0;
    grabState.pullUp = 0;
    grabState.pullSide = 0;
    grabState.worldAnchor.copy(localPoint);
  }

  function updateGrab(localTarget) {
    if (!grabState.active) return;
    const dx = localTarget.x - grabState.worldAnchor.x;
    const dy = localTarget.y - grabState.worldAnchor.y;
    const dz = localTarget.z - grabState.worldAnchor.z;

    const sinT = Math.sin(grabState.theta);
    const cosT = Math.cos(grabState.theta);
    const radial = dx * sinT + dz * cosT;
    const side = dx * cosT - dz * sinT;
    const planarPull = Math.hypot(dx, dz);

    // Restrained, gravity-weighted localized skirt lift (peeks open 2-3 pleats naturally
    // instead of flipping the entire mini-skirt up to the waist!)
    grabState.pullOut = THREE.MathUtils.clamp(Math.max(radial * 0.80, planarPull * 0.56), -0.04, 0.30);
    grabState.pullUp = THREE.MathUtils.clamp(dy * 0.56 + Math.max(0, grabState.pullOut) * 0.24, -0.05, 0.22);
    grabState.pullSide = THREE.MathUtils.clamp(side * 0.72, -0.22, 0.22);
  }

  function releaseGrab() {
    grabState.active = false;
    grabState.pullOut = 0;
    grabState.pullUp = 0;
    grabState.pullSide = 0;
  }

  function applyImpulse(sideX, strength = 1.0) {
    // Inject a realistic inertial whip/ripple wave across all pleats when body recoils on tear or release!
    for (let i = 0; i < cols; i++) {
      const theta = colTheta[i];
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      // Pleats on the recoil side kick outward & lift; opposite pleats swing tangentially
      colFlareVel[i] += (Math.abs(sinT) * 0.45 + 0.25) * strength * (sinT * sideX > 0 ? 1.15 : 0.45);
      colLiftVel[i] += (0.28 + 0.22 * Math.max(0, sinT * sideX)) * strength;
      colSwayVel[i] += -sideX * cosT * 0.85 * strength;
    }
  }

  function update(dt, elapsed, stillAir, coupling = null, motion = null) {
    const step = Math.min(dt, 0.033);
    // Slightly livelier natural pleated wool swing & ripple damping
    const stiffness = 46.0;
    const damping = 5.6;

    const bodyAccelX = typeof motion === 'number' ? motion : motion?.accelX || 0;
    const leftPose = typeof motion === 'object' && motion ? motion.left : null;
    const rightPose = typeof motion === 'object' && motion ? motion.right : null;

    let maxLift = 0;

    // Gentle evolving studio breeze gust envelope (organic breathing wind, never robotic)
    const gust = 0.62 + 0.38 * Math.sin(elapsed * 0.43 + 0.7) * Math.cos(elapsed * 0.19);
    const windAngle = elapsed * 0.35;

    for (let i = 0; i < cols; i++) {
      const theta = colTheta[i];
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      let targetFlare = 0;
      let targetLift = 0;
      let targetSway = 0;

      if (!stillAir) {
        // Multi-harmonic travelling breeze gently billowing pleats & hem edge
        const directional = 0.55 + 0.45 * Math.cos(theta - windAngle);
        const w1 = Math.sin(elapsed * 1.45 - theta * 2.0) * 0.022;
        const w2 = Math.cos(elapsed * 0.92 + theta * 3.0) * 0.014;
        const w3 = Math.sin(elapsed * 2.25 - theta * 5.0) * 0.006;
        targetFlare = (w1 + w2 + w3) * gust * directional + 0.008 * gust;
        targetLift = (0.009 + 0.008 * Math.sin(elapsed * 1.18 - theta * 2.0)) * gust * directional;
        targetSway = (Math.cos(elapsed * 1.05 - theta * 2.0) * 0.024 + Math.sin(elapsed * 0.64) * 0.012) * gust;
      }

      // Direct physical thigh-push on pleats over each individual bending leg
      const legPose = sinT >= 0 ? rightPose : leftPose;
      if (legPose) {
        const sideW = Math.min(1, Math.abs(sinT) * 1.35);
        const frontW = Math.max(0, cosT);
        // Outward thigh yield or forward knee flex gently pushes & lifts pleats resting on that thigh
        const legPushX = legPose.hipSwingX * sinT;
        const legPushZ = legPose.kneeFlexZ * 0.048 * frontW;
        const legVelSway = -(legPose.hipSwingXVel * 0.14) * cosT;
        targetFlare += Math.max(-0.04, Math.min(0.18, legPushX * 0.95 + legPushZ)) * sideW;
        targetLift += Math.max(0, legPushX * 0.42 + legPushZ * 0.55) * sideW;
        targetSway += Math.max(-0.14, Math.min(0.14, legVelSway * sideW));
      }

      // Inertial skirt follow-through from subtle hip acceleration
      if (Math.abs(bodyAccelX) > 1e-4) {
        targetFlare += Math.max(-0.14, Math.min(0.18, -bodyAccelX * sinT * 0.10));
        targetSway += Math.max(-0.18, Math.min(0.18, -bodyAccelX * cosT * 0.14));
      }

      if (coupling) {
        let dTheta = theta - coupling.theta;
        while (dTheta > Math.PI) dTheta -= Math.PI * 2;
        while (dTheta < -Math.PI) dTheta += Math.PI * 2;
        const cf = Math.exp(-(dTheta * dTheta) / (2 * 0.68 * 0.68));
        targetFlare += coupling.flare * cf;
        targetLift += coupling.lift * cf;
        targetSway += (coupling.sway || 0) * cf;
      }

      if (grabState.active) {
        let dTheta = theta - grabState.theta;
        while (dTheta > Math.PI) dTheta -= Math.PI * 2;
        while (dTheta < -Math.PI) dTheta += Math.PI * 2;
        // Localized 2-3 pleat lift falloff matching refined restrained garment physics
        const falloff = Math.exp(-(dTheta * dTheta) / (2 * 0.36 * 0.36));
        targetFlare += grabState.pullOut * falloff;
        targetLift += grabState.pullUp * falloff;
        targetSway += grabState.pullSide * falloff;
      }

      colFlareVel[i] += ((targetFlare - colFlare[i]) * stiffness - colFlareVel[i] * damping) * step;
      colLiftVel[i] += ((targetLift - colLift[i]) * stiffness - colLiftVel[i] * damping) * step;
      colSwayVel[i] += ((targetSway - colSway[i]) * stiffness - colSwayVel[i] * damping) * step;

      colFlare[i] += colFlareVel[i] * step;
      colLift[i] += colLiftVel[i] * step;
      colSway[i] += colSwayVel[i] * step;

      if (colLift[i] > maxLift) maxLift = colLift[i];
    }

    colFlare[U_SEGS] = colFlare[0];
    colLift[U_SEGS] = colLift[0];
    colSway[U_SEGS] = colSway[0];

    sharedUniforms.skirtLift.value = THREE.MathUtils.clamp(maxLift * 4.4, 0, 1);

    const posAttr = skirtGeo.getAttribute('position');
    const aoAttr = skirtGeo.getAttribute('aFoldAO');
    const posArr = posAttr.array;
    const aoArr = aoAttr.array;

    for (let j = 0; j < rows; j++) {
      const v = j / V_SEGS;
      const vWeight = v * v;
      const vLiftWeight = Math.pow(v, 1.55);

      for (let i = 0; i < cols; i++) {
        const idx = j * cols + i;
        const p3 = idx * 3;
        const theta = colTheta[i];
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);

        const flare = colFlare[i] * vWeight;
        const lift = colLift[i] * vLiftWeight;
        const sway = colSway[i] * vWeight;

        const openAmt = THREE.MathUtils.clamp(Math.abs(colFlare[i]) * 2.2, 0, 0.72) * v;
        const pleat = woolPleat(colPleatPhase[i]);
        const flatten = -pleat * 0.026 * openAmt;

        const rDelta = flare + flatten;
        posArr[p3] = restPos[p3] + sinT * rDelta + cosT * sway;
        posArr[p3 + 1] = restPos[p3 + 1] + lift;
        posArr[p3 + 2] = restPos[p3 + 2] + cosT * rDelta - sinT * sway;

        aoArr[idx] = THREE.MathUtils.lerp(restFoldAO[idx], 0.96, openAmt * 0.65);
      }
    }

    posAttr.needsUpdate = true;
    aoAttr.needsUpdate = true;
    skirtGeo.computeVertexNormals();

    const nAttr = skirtGeo.getAttribute('normal');
    for (let j = 0; j <= V_SEGS; j++) {
      const i0 = j * cols;
      const i1 = j * cols + U_SEGS;
      const nx = nAttr.getX(i0) + nAttr.getX(i1);
      const ny = nAttr.getY(i0) + nAttr.getY(i1);
      const nz = nAttr.getZ(i0) + nAttr.getZ(i1);
      const len = Math.hypot(nx, ny, nz) || 1;
      nAttr.setXYZ(i0, nx / len, ny / len, nz / len);
      nAttr.setXYZ(i1, nx / len, ny / len, nz / len);
    }
    nAttr.needsUpdate = true;
  }

  return {
    group,
    skirtMesh,
    waistbandMesh,
    setStyle,
    startGrab,
    updateGrab,
    releaseGrab,
    applyImpulse,
    update,
    grabState,
  };
}
