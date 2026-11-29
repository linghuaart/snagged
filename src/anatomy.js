import * as THREE from 'three';

function sampleProfile(table, y) {
  const n = table.length;
  if (y >= table[0][0]) return table[0].slice(1);
  if (y <= table[n - 1][0]) return table[n - 1].slice(1);
  let i = 0;
  while (i < n - 2 && y < table[i + 1][0]) i++;
  const p0 = table[Math.max(0, i - 1)];
  const p1 = table[i];
  const p2 = table[i + 1];
  const p3 = table[Math.min(n - 1, i + 2)];
  const span = p1[0] - p2[0];
  const t = span > 1e-6 ? (p1[0] - y) / span : 0;
  const t2 = t * t;
  const t3 = t2 * t;
  const out = [];
  for (let k = 1; k < p1.length; k++) {
    const v0 = p0[k];
    const v1 = p1[k];
    const v2 = p2[k];
    const v3 = p3[k];
    const val =
      0.5 *
      (2 * v1 +
        (-v0 + v2) * t +
        (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 +
        (-v0 + 3 * v1 - 3 * v2 + v3) * t3);
    out.push(val);
  }
  return out;
}

/**
 * Leg profile fitted to the 1440x900 orthographic pixel silhouette
 * and extended smoothly down to ankle (y = -2.35) so tall mobile screens never clip.
 * [yWorld, |centerX|, radiusX, radiusZ, centerZ]
 */
const LEG_PROFILE = [
  [0.78, 0.175, 0.178, 0.188, -0.020],
  [0.64, 0.218, 0.224, 0.236, -0.018],
  [0.54, 0.268, 0.258, 0.272, -0.015],
  [0.46, 0.294, 0.278, 0.296, -0.014],
  [0.34, 0.302, 0.272, 0.290, -0.008],
  [0.28, 0.301, 0.266, 0.284, -0.004],
  [0.16, 0.293, 0.249, 0.266, 0.002],
  [0.03, 0.285, 0.229, 0.245, 0.006],
  [-0.09, 0.277, 0.210, 0.224, 0.006],
  [-0.22, 0.268, 0.190, 0.203, 0.002],
  [-0.34, 0.260, 0.174, 0.186, -0.004],
  [-0.47, 0.252, 0.172, 0.180, -0.009],
  [-0.59, 0.254, 0.163, 0.171, -0.014],
  [-0.72, 0.266, 0.165, 0.181, -0.022],
  [-0.84, 0.283, 0.180, 0.203, -0.033],
  [-0.97, 0.297, 0.190, 0.216, -0.042],
  [-1.03, 0.302, 0.191, 0.213, -0.043],
  [-1.15, 0.313, 0.176, 0.190, -0.037],
  [-1.28, 0.325, 0.145, 0.157, -0.028],
  [-1.40, 0.330, 0.123, 0.133, -0.020],
  [-1.62, 0.334, 0.100, 0.109, -0.014],
  [-1.95, 0.336, 0.088, 0.096, -0.011],
  [-2.35, 0.338, 0.084, 0.092, -0.010],
];

/**
 * Waist & upper pelvis profile fitted to reference silhouette.
 * Extended cleanly upward to y = +2.35 so tall mobile viewports never show cut-off waist.
 * Under-skirt pelvis stays cleanly tucked inside skirt inner pleat troughs from all 360° angles.
 * [yWorld, radiusX, radiusZ, centerZ]
 */
const TORSO_PROFILE = [
  [2.35, 0.435, 0.282, 0.008],
  [1.92, 0.402, 0.266, 0.004],
  [1.58, 0.372, 0.252, 0.0],
  [1.40, 0.366, 0.248, 0.0],
  [1.34, 0.378, 0.256, 0.003],
  [1.28, 0.403, 0.267, 0.006],
  [1.21, 0.440, 0.282, 0.006],
  [1.15, 0.466, 0.294, 0.002],
  [1.04, 0.492, 0.306, -0.004],
  [0.88, 0.514, 0.318, -0.012],
  [0.72, 0.534, 0.326, -0.018],
  [0.58, 0.554, 0.322, -0.018],
];

function gaussian(x, mu, sigma) {
  const d = (x - mu) / sigma;
  return Math.exp(-0.5 * d * d);
}

/**
 * 4 curated editorial aesthetic leg-shape presets:
 * - classic:  标准修长 (calibrated studio baseline)
 * - slender:  超模纤细 (runway slender, airy thigh gap, elongated tapered calf)
 * - curvy:    丰腴蜜桃 (luscious hourglass upper thigh & rounded glutes, dainty ankle)
 * - athletic: 运动健美 (sculpted quadriceps sweep, defined knee & high athletic calf)
 */
export const LEG_SHAPES = [
  {
    id: 'classic',
    name: '标准修长',
    desc: '经典杂志比例，匀称柔和',
    thighScale: 1.0,
    kneeScale: 1.0,
    calfScale: 1.0,
    ankleScale: 1.0,
    cxShift: 0.0,
    hipScale: 1.0,
    gluteBoost: 1.0,
    quadBoost: 1.0,
    calfBoost: 1.0,
    outerSweep: 0.0,
  },
  {
    id: 'slender',
    name: '超模纤细',
    desc: '修长漫画腿，清晰腿缝与细踝',
    thighScale: 0.885,
    kneeScale: 0.905,
    calfScale: 0.855,
    ankleScale: 0.90,
    cxShift: 0.011,
    hipScale: 0.965,
    gluteBoost: 0.86,
    quadBoost: 0.72,
    calfBoost: 0.68,
    outerSweep: -0.006,
  },
  {
    id: 'curvy',
    name: '丰腴蜜桃',
    desc: '丰润肉感大腿与饱满蜜桃臀弧',
    thighScale: 1.095,
    kneeScale: 0.985,
    calfScale: 1.045,
    ankleScale: 0.915,
    cxShift: -0.006,
    hipScale: 1.045,
    gluteBoost: 1.48,
    quadBoost: 1.15,
    calfBoost: 1.18,
    outerSweep: 0.014,
  },
  {
    id: 'athletic',
    name: '运动健美',
    desc: '紧致股四头弧线与高重心小腿',
    thighScale: 1.045,
    kneeScale: 0.965,
    calfScale: 1.065,
    ankleScale: 0.885,
    cxShift: 0.003,
    hipScale: 1.015,
    gluteBoost: 1.24,
    quadBoost: 1.85,
    calfBoost: 1.75,
    outerSweep: 0.011,
  },
];

let activeLegShape = LEG_SHAPES[0];
let activeAccessoryMode = 'stayup'; // 'seamless' | 'stayup' | 'garter'

/**
 * 3 living editorial standing pose presets (smoothly interpolated via articulated leg spring-dampers!):
 * - upright:      自然直立 (classic symmetrical studio baseline)
 * - contrapposto: 重心偏站 (iconic editorial S-curve hip weight shift & relaxed bent right knee)
 * - shy:          轻内扣   (delicate inward knee convergence & soft shy stance)
 */
export const POSES = [
  {
    id: 'upright',
    name: '自然直立',
    desc: '经典对称站姿',
    bodyTiltZ: 0,
    bodyShiftX: 0,
    bodyTwistY: 0,
    left: { hipSwingX: 0, kneeBendX: 0, kneeFlexZ: 0, calfShiftX: 0, twistY: 0 },
    right: { hipSwingX: 0, kneeBendX: 0, kneeFlexZ: 0, calfShiftX: 0, twistY: 0 },
  },
  {
    id: 'contrapposto',
    name: '重心偏站',
    desc: '单侧卸力轻屈膝，自然松弛',
    bodyTiltZ: 0.020,
    bodyShiftX: -0.016,
    bodyTwistY: -0.055,
    left: { hipSwingX: -0.008, kneeBendX: -0.006, kneeFlexZ: 0.05, calfShiftX: 0, twistY: 0.03 },
    right: { hipSwingX: 0.024, kneeBendX: 0.028, kneeFlexZ: 0.44, calfShiftX: 0.014, twistY: -0.095 },
  },
  {
    id: 'shy',
    name: '轻内扣',
    desc: '双膝微拢内收，柔和娇俏',
    bodyTiltZ: -0.008,
    bodyShiftX: 0.005,
    bodyTwistY: 0.022,
    left: { hipSwingX: 0.016, kneeBendX: 0.030, kneeFlexZ: 0.24, calfShiftX: -0.024, twistY: -0.09 },
    right: { hipSwingX: -0.016, kneeBendX: -0.030, kneeFlexZ: 0.28, calfShiftX: 0.024, twistY: 0.09 },
  },
];

export function setLegShape(shapeId) {
  const found = LEG_SHAPES.find((s) => s.id === shapeId);
  if (found) activeLegShape = found;
  return activeLegShape;
}

export function getLegShape() {
  return activeLegShape;
}

export function setAccessoryMode(mode) {
  if (mode === 'seamless' || mode === 'stayup' || mode === 'garter') {
    activeAccessoryMode = mode;
  }
  return activeAccessoryMode;
}

export function getAccessoryMode() {
  return activeAccessoryMode;
}

function sampleShapedLegProfile(y) {
  const [absCx0, rx0, rz0, cz] = sampleProfile(LEG_PROFILE, y);
  const s = activeLegShape;
  if (s.id === 'classic') return [absCx0, rx0, rz0, cz];

  // Smooth anatomical regional weights along leg height y
  const wThigh = gaussian(y, 0.14, 0.34);
  const wKnee = gaussian(y, -0.48, 0.18);
  const wCalf = gaussian(y, -0.96, 0.24);
  const wAnkle = THREE.MathUtils.smoothstep(-1.12 - y, 0, 0.42);
  const wSum = wThigh + wKnee + wCalf + wAnkle + 1e-4;

  const rScale =
    (wThigh * s.thighScale + wKnee * s.kneeScale + wCalf * s.calfScale + wAnkle * s.ankleScale) / wSum;

  // Keep upper hip tuck (y > 0.50) gentle so legs always stay cleanly nested inside torso/pelvis
  const activeZone = THREE.MathUtils.smoothstep(0.64 - y, 0, 0.22);
  const effScale = THREE.MathUtils.lerp(1.0, rScale, activeZone);

  const absCx = absCx0 + s.cxShift * THREE.MathUtils.smoothstep(0.56 - y, 0, 0.26) * (1 - wAnkle * 0.5);
  return [absCx, rx0 * effScale, rz0 * effScale, cz];
}

function sampleShapedTorsoProfile(y) {
  const [rx0, rz0, cz] = sampleProfile(TORSO_PROFILE, y);
  const s = activeLegShape;
  if (s.id === 'classic') return [rx0, rz0, cz];

  // Waistband & waist above y=1.18 stay unchanged so skirt waistband always fits seamlessly!
  const hipMask = THREE.MathUtils.smoothstep(1.08 - y, 0, 0.38);
  const scaleX = THREE.MathUtils.lerp(1.0, s.hipScale, hipMask);
  const scaleZ = THREE.MathUtils.lerp(1.0, 1.0 + (s.hipScale - 1.0) * 0.85, hipMask);
  return [rx0 * scaleX, rz0 * scaleZ, cz];
}

/**
 * Evaluate sculpted anatomical leg surface point for side (-1 left, +1 right),
 * height y, and circumferential angle theta (0 = front +Z, +PI/2 = outer, PI = back).
 */
export function evalLegPoint(side, y, theta, out = new THREE.Vector3(), radialOffset = 0) {
  const [absCx, rx0, rz0, cz] = sampleShapedLegProfile(y);
  const cx = side * absCx;
  const s = activeLegShape;

  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  let dr = 0;

  // 1. Soft anatomical thigh quadriceps, outer thigh sweep & vastus medialis fullness
  const thighBand = gaussian(y, 0.06, 0.30);
  dr += thighBand * Math.max(0, cosT) * 0.010 * s.quadBoost;
  dr += gaussian(y, -0.25, 0.16) * Math.max(0, cosT) * Math.max(0, -sinT) * 0.0085 * s.quadBoost;
  if (s.outerSweep !== 0) {
    // Sculpted outer thigh sweep (curves fuller in curvy/athletic, sleeker in slender)
    dr += gaussian(y, 0.12, 0.26) * Math.pow(Math.max(0, sinT), 1.6) * s.outerSweep;
  }

  // 2. Refined patella (kneecap) + delicate flanking parapatellar shadow pockets
  const kneeY = -0.478;
  const kneeBand = gaussian(y, kneeY, 0.095);
  const frontFocus = Math.pow(Math.max(0, cosT), 3.0);
  dr += kneeBand * frontFocus * 0.0135 * (0.85 + 0.15 * s.quadBoost);

  // Gentle suprapatellar hollow just above kneecap
  dr -= gaussian(y, -0.37, 0.06) * Math.pow(Math.max(0, cosT), 2.4) * 0.0055 * (0.8 + 0.2 * s.quadBoost);

  // Subtle medial/lateral parapatellar dimples
  const dimpleSide = gaussian(theta - 0.50, 0, 0.25) + gaussian(theta + 0.50, 0, 0.25);
  dr -= gaussian(y, -0.495, 0.075) * dimpleSide * 0.0095 * (0.8 + 0.2 * s.quadBoost);

  // Popliteal fossa behind knee
  dr -= gaussian(y, -0.48, 0.085) * Math.pow(Math.max(0, -cosT), 2.4) * 0.016;

  // 3. Gastrocnemius calf fullness + clean anterior tibial crest
  const calfPeakY = s.id === 'athletic' ? -0.90 : -0.95;
  const calfBand = gaussian(y, calfPeakY, 0.22);
  const backFocus = Math.pow(Math.max(0, -cosT), 2.0);
  const calfSplit = gaussian(sinT - 0.34, 0, 0.34) + gaussian(sinT + 0.34, 0, 0.34);
  dr += calfBand * backFocus * (0.013 + 0.007 * calfSplit) * s.calfBoost;

  const shinBand = gaussian(y, -0.96, 0.34);
  dr += shinBand * Math.pow(Math.max(0, cosT), 4.5) * 0.0045;

  // Subtle upper inner-thigh softening
  const upperInner = gaussian(y, 0.42, 0.22) * Math.max(0, -sinT);
  dr -= upperInner * 0.016;

  // Photorealistic soft-tissue micro-indentation ("绝对领域" stocking welt compression)
  // when wearing stay-up or garter thigh-highs (zero when seamless tights!)
  if (activeAccessoryMode !== 'seamless') {
    const bandPinch = gaussian(y, 0.402, 0.015) * 0.0052;
    const upperSwell = gaussian(y, 0.432, 0.022) * 0.0044;
    // Slightly fuller soft-tissue squish on curvy/classic thighs
    const squishScale = s.id === 'curvy' ? 1.25 : s.id === 'slender' ? 0.72 : 1.0;
    dr += (upperSwell - bandPinch) * squishScale;
  }

  const rx = rx0 + dr + radialOffset;
  const rz = rz0 + dr + radialOffset;

  const x = cx + side * sinT * rx;
  const z = cz + cosT * rz;
  return out.set(x, y, z);
}

const _tmpSurf = new THREE.Vector3();
const _tmpPoseRow = { dx: 0, dy: 0, dz: 0, twist: 0, cx: 0, cz: 0 };

export function createLegPose() {
  return {
    hipSwingX: 0,
    hipSwingXVel: 0,
    kneeBendX: 0,
    kneeBendXVel: 0,
    kneeFlexZ: 0,
    kneeFlexZVel: 0,
    calfShiftX: 0,
    calfShiftXVel: 0,
    twistY: 0,
    twistYVel: 0,
    _sig: 0,
  };
}

/**
 * Evaluate C1-smooth anthropomorphic standing leg bend at height y:
 * - Strictly 0 for y >= 0.60 (seamlessly anchored inside pelvis/brief).
 * - Peaks gracefully around the knee (y = -0.48) with soft forward flexion (+Z) & natural lateral curve,
 *   while the lower shin angles back toward the grounded foot (true human knee bend, not a rigid stick!).
 */
export function evalLegPoseAtY(side, y, pose, out = _tmpPoseRow) {
  if (!pose) {
    out.dx = 0;
    out.dy = 0;
    out.dz = 0;
    out.twist = 0;
    return out;
  }
  const hipT = THREE.MathUtils.smoothstep(0.60 - y, 0, 0.36); // 0 at y>=0.60, 1 at y<=0.24
  if (hipT <= 1e-5) {
    out.dx = 0;
    out.dy = 0;
    out.dz = 0;
    out.twist = 0;
    return out;
  }

  const thighT = THREE.MathUtils.clamp((0.60 - y) / 1.08, 0, 1);
  const thighRamp = thighT * thighT * (3 - 2 * thighT); // 0 at hip -> 1 at knee (-0.48)

  const calfT = THREE.MathUtils.clamp((-0.48 - y) / 1.45, 0, 1);
  const calfSmooth = calfT * calfT * (3 - 2 * calfT);
  const calfTaper = 1.0 - 0.72 * calfSmooth; // 1 at knee -> 0.28 toward grounded ankle
  const kneeArch = thighRamp * calfTaper;

  // Lateral standing knee curve + thigh yield + optional lower-calf pull follow
  out.dx =
    (pose.hipSwingX * (0.38 * thighRamp + 0.62 * kneeArch) +
      pose.kneeBendX * kneeArch +
      pose.calfShiftX * calfSmooth * 0.65) *
    hipT;

  // Forward knee flexion (+Z at knee) while lower calf angles naturally backward (-Z)
  const calfBackCurve = calfT * calfT * (2 - calfT);
  out.dz = (pose.kneeFlexZ * 0.088 * kneeArch - pose.kneeFlexZ * 0.145 * calfBackCurve) * hipT;

  // Subtle vertical shortening lift when knee flexes
  out.dy = Math.abs(pose.kneeFlexZ) * 0.015 * calfSmooth * hipT;

  // Subtle axial rotation around the leg's own centerline so kneecap/thigh highlights turn naturally
  out.twist = pose.twistY * kneeArch * hipT;
  return out;
}

export function getLegCenterAtY(side, y, out = { cx: 0, cz: 0 }) {
  const [absCx, , , cz] = sampleShapedLegProfile(THREE.MathUtils.clamp(y, -2.32, 0.78));
  out.cx = side * absCx;
  out.cz = cz;
  return out;
}

export function applyLegPoseToPoint(side, x, y, z, pose, out = new THREE.Vector3()) {
  if (!pose) return out.set(x, y, z);
  const row = evalLegPoseAtY(side, y, pose, _tmpPoseRow);
  if (
    Math.abs(row.dx) < 1e-6 &&
    Math.abs(row.dy) < 1e-6 &&
    Math.abs(row.dz) < 1e-6 &&
    Math.abs(row.twist) < 1e-6
  ) {
    return out.set(x, y, z);
  }
  const [absCx, , , cz] = sampleShapedLegProfile(THREE.MathUtils.clamp(y, -2.32, 0.78));
  const cx = side * absCx;
  const rx = x - cx;
  const rz = z - cz;
  const c = Math.cos(row.twist);
  const s = Math.sin(row.twist);
  return out.set(cx + rx * c + rz * s + row.dx, y + row.dy, cz - rx * s + rz * c + row.dz);
}

/**
 * Push cloth vertex safely outside the exact anatomical leg surface (including live bent pose!).
 */
export function projectOutsideLeg(side, point, minClearance = 0.0042, pose = null) {
  const y = THREE.MathUtils.clamp(point.y, -2.30, 0.78);
  const [absCx, , , cz] = sampleShapedLegProfile(y);
  const cx = side * absCx;

  let dxOff = 0;
  let dzOff = 0;
  let twist = 0;
  if (pose) {
    const row = evalLegPoseAtY(side, y, pose, _tmpPoseRow);
    dxOff = row.dx;
    dzOff = row.dz;
    twist = row.twist;
  }

  // Transform point back into un-bent leg cross-section frame to test exact radius
  const curCx = cx + dxOff;
  const curCz = cz + dzOff;
  const rxWorld = point.x - curCx;
  const rzWorld = point.z - curCz;
  const cosTw = Math.cos(-twist);
  const sinTw = Math.sin(-twist);
  const lx = rxWorld * cosTw + rzWorld * sinTw;
  const lz = -rxWorld * sinTw + rzWorld * cosTw;

  const theta = Math.atan2(lx * side, lz);
  const surf = evalLegPoint(side, y, theta, _tmpSurf, 0);
  const sx = surf.x - cx;
  const sz = surf.z - cz;
  const surfR = Math.hypot(sx, sz);

  const curR = Math.hypot(lx, lz);
  if (curR < surfR + minClearance) {
    const scale = (surfR + minClearance) / Math.max(curR, 1e-5);
    point.x = curCx + rxWorld * scale;
    point.z = curCz + rzWorld * scale;
    return true;
  }
  return false;
}

export function closeSeamNormals(geom, uSegs, vSegs) {
  const nAttr = geom.getAttribute('normal');
  const cols = uSegs + 1;
  for (let j = 0; j <= vSegs; j++) {
    const i0 = j * cols;
    const i1 = j * cols + uSegs;
    const nx = nAttr.getX(i0) + nAttr.getX(i1);
    const ny = nAttr.getY(i0) + nAttr.getY(i1);
    const nz = nAttr.getZ(i0) + nAttr.getZ(i1);
    const len = Math.hypot(nx, ny, nz) || 1;
    nAttr.setXYZ(i0, nx / len, ny / len, nz / len);
    nAttr.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  nAttr.needsUpdate = true;
}

function buildLegGeometry(side, uSegs = 80, vSegs = 152, yTop = 0.78, yBot = -2.32) {
  const geom = new THREE.BufferGeometry();
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const count = cols * rows;

  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const aoAttr = new Float32Array(count);
  const blushAttr = new Float32Array(count);

  const p = new THREE.Vector3();
  let ptr = 0;
  let uvPtr = 0;
  let vIdx = 0;

  for (let j = 0; j < rows; j++) {
    const v = j / vSegs;
    const y = THREE.MathUtils.lerp(yTop, yBot, v);
    for (let i = 0; i < cols; i++) {
      const u = i / uSegs;
      const theta = (u - 0.5) * Math.PI * 2;
      evalLegPoint(side, y, theta, p, 0);

      positions[ptr++] = p.x;
      positions[ptr++] = p.y;
      positions[ptr++] = p.z;
      uvs[uvPtr++] = u;
      uvs[uvPtr++] = v;

      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const innerProxy = Math.max(0, -sinT) * gaussian(y, 0.24, 0.36);
      const popliteal = Math.max(0, -cosT) * gaussian(y, -0.48, 0.08);
      // Soft anatomical shading pockets around kneecap matching reference photography
      const paraShadow =
        (gaussian(theta - 0.48, 0, 0.26) + gaussian(theta + 0.48, 0, 0.26)) *
        gaussian(y, -0.50, 0.085);
      const supraShadow = gaussian(y, -0.37, 0.055) * Math.pow(Math.max(0, cosT), 2.0);
      // Subtle soft-tissue contact AO groove right along stay-up/garter elastic welt
      const weltGrooveAO =
        activeAccessoryMode !== 'seamless' ? gaussian(y, 0.408, 0.010) * 0.11 : 0;
      const ao = THREE.MathUtils.clamp(
        1.0 - innerProxy * 0.24 - popliteal * 0.14 - paraShadow * 0.13 - supraShadow * 0.05 - weltGrooveAO,
        0.52,
        1.0
      );
      aoAttr[vIdx] = ao;

      // Subtle warm rose-peach undertone around patella & shin
      const kneeBlush = gaussian(y, -0.48, 0.10) * Math.pow(Math.max(0, cosT), 1.4);
      blushAttr[vIdx] = kneeBlush * 0.72;
      vIdx++;
    }
  }

  const indices = [];
  for (let j = 0; j < vSegs; j++) {
    for (let i = 0; i < uSegs; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = (j + 1) * cols + i;
      const d = c + 1;
      if (side > 0) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('aAO', new THREE.BufferAttribute(aoAttr, 1));
  geom.setAttribute('aBlush', new THREE.BufferAttribute(blushAttr, 1));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  closeSeamNormals(geom, uSegs, vSegs);
  return geom;
}

/**
 * Shared sculpted pelvis + gluteal contour evaluator used by BOTH torso skin and the
 * skin-tight semi-sheer T-back shell (+0.008 clearance) so skin NEVER clips through the T-back!
 * Smoothly continuous across ALL y (no branch step at y=0.78!).
 */
function evalPelvisContour(y, theta, radialOffset = 0, out = new THREE.Vector3()) {
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const absSin = Math.abs(sinT);
  const front = Math.max(0, cosT);
  const back = Math.max(0, -cosT);

  const [rxT, rzT, czT] = sampleShapedTorsoProfile(Math.max(0.58, y));
  const frontFlat = Math.pow(front, 4.0) * 0.011;
  const rxEff = rxT;
  const rzEff = rzT - frontFlat;
  const torsoR = (rxEff * rzEff) / Math.hypot(rzEff * sinT, rxEff * cosT);

  // Union with upper thigh ellipses ONLY in the lower pelvis (y < 0.72), ramping cleanly from 0 at y >= 0.84
  const unionW = THREE.MathUtils.smoothstep(0.84 - y, 0, 0.30);
  let r = torsoR;

  if (unionW > 1e-4) {
    // Use anatomical thigh envelope (evaluated at min(y, 0.48) so hip profile stays full & smooth!)
    const thighSampleY = Math.min(0.48, Math.max(0.38, y));
    const [absCx, rxL, rzL, czL] = sampleShapedLegProfile(thighSampleY);
    let legR = 0;
    for (const side of [-1, 1]) {
      const cx = side * absCx;
      const dz0 = czT - czL;
      const a = (sinT * sinT) / (rxL * rxL) + (cosT * cosT) / (rzL * rzL);
      const b = 2 * ((sinT * -cx) / (rxL * rxL) + (cosT * dz0) / (rzL * rzL));
      const c = (cx * cx) / (rxL * rxL) + (dz0 * dz0) / (rzL * rzL) - 1;
      const disc = b * b - 4 * a * c;
      if (disc > 0) {
        const tPos = (-b + Math.sqrt(disc)) / (2 * a);
        if (tPos > legR) legR = tPos;
      }
    }
    const pelvisPresence = THREE.MathUtils.smoothstep(y, 0.42, 0.64);
    const effTorso = torsoR * (0.86 + 0.14 * pelvisPresence);
    // Smoothly converge k -> 0.004 toward y=0.43 so torso flows flush into outer thighs with ZERO step!
    const k = THREE.MathUtils.lerp(0.004, 0.020, THREE.MathUtils.smoothstep(y, 0.43, 0.64));
    const softMax = 0.5 * (effTorso + legR + Math.sqrt((effTorso - legR) * (effTorso - legR) + k * k));
    r = THREE.MathUtils.lerp(torsoR, softMax, unionW);
  }

  // Soft inward curve beneath pelvis near bottom center saddle (y < 0.54)
  const lowT = THREE.MathUtils.smoothstep(0.54 - y, 0, 0.13);
  const centerMask = Math.exp(-Math.pow(absSin / 0.42, 2));
  r *= 1.0 - 0.18 * lowT * lowT * centerMask;

  // Sculpted rounded gluteal cheeks + refined central gluteal cleft + soft infragluteal curve
  const gluteBand = gaussian(y, 0.65, 0.15);
  const backMask = Math.pow(back, 1.8);
  const gluteSplit = Math.exp(-Math.pow((absSin - 0.46) / 0.30, 2));
  const gluteCleft = Math.exp(-Math.pow(sinT / 0.105, 2));
  const infraFold = gaussian(y, 0.465, 0.042) * backMask * gluteSplit * 0.015 * activeLegShape.gluteBoost;

  r += radialOffset;
  const x = sinT * r;
  let z = czT + cosT * r;
  z -= gluteBand * backMask * (0.024 * activeLegShape.gluteBoost * gluteSplit - 0.015 * gluteCleft);
  z += infraFold;

  return out.set(x, y, z);
}

function buildTorsoGeometry(uSegs = 128, vSegs = 132) {
  const geom = new THREE.BufferGeometry();
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const bodyCount = cols * rows;

  const sCols = 24;
  const sRows = 12;
  const saddleCount = (sCols + 1) * (sRows + 1);
  const count = bodyCount + saddleCount;

  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const aoAttr = new Float32Array(count);
  const blushAttr = new Float32Array(count);

  let ptr = 0;
  let uvPtr = 0;
  let vIdx = 0;

  const yTop = 2.35;
  const yNavel = 1.286;
  const tmpP = new THREE.Vector3();

  // Smooth anatomical lower border: flows cleanly down to y~0.432 (just behind the scalloped stay-up stocking welt!)
  function evalTorsoYBot(theta) {
    const absSin = Math.abs(Math.sin(theta));
    const back = Math.max(0, -Math.cos(theta));
    const cheekDrop = back * Math.exp(-Math.pow((absSin - 0.48) / 0.34, 2)) * 0.022;
    return 0.418 + Math.pow(absSin, 2.0) * 0.016 - cheekDrop;
  }

  for (let j = 0; j < rows; j++) {
    const v = j / vSegs;
    for (let i = 0; i < cols; i++) {
      const u = i / uSegs;
      const theta = (u - 0.5) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const yBot = evalTorsoYBot(theta);
      const y = THREE.MathUtils.lerp(yTop, yBot, v);

      // Single continuous smooth surface from waist down through pelvis & buttocks (ZERO hip notch!)
      const bottomTuck = THREE.MathUtils.smoothstep(v, 0.96, 1.0) * Math.pow(Math.abs(sinT), 1.6) * -0.004;
      evalPelvisContour(y, theta, bottomTuck, tmpP);
      let x = tmpP.x;
      let z = tmpP.z;

      // Delicate lower-back lumbar curve & iconic twin Dimples of Venus (腰窝) above rear waistband!
      const backLumbarMask = Math.pow(Math.max(0, -cosT), 3.2);
      const spineDip =
        gaussian(y, 1.38, 0.24) *
        Math.pow(Math.max(0, -cosT), 4.0) *
        Math.exp(-Math.pow(sinT / 0.12, 2));
      z += spineDip * 0.014;

      const venusDimple =
        backLumbarMask *
        gaussian(y, 1.248, 0.025) *
        Math.exp(-Math.pow((Math.abs(sinT) - 0.305) / 0.068, 2));
      z += venusDimple * 0.015;

      // Subtle linea alba & abdominal obliques
      const frontMask = Math.max(0, cosT);
      const lineaAlba =
        gaussian(y, 1.44, 0.14) *
        Math.pow(frontMask, 3.0) *
        Math.exp(-Math.pow(sinT / 0.065, 2));
      z -= lineaAlba * 0.0085;

      const obliques =
        gaussian(y, 1.34, 0.15) *
        Math.pow(frontMask, 2.2) *
        Math.exp(-Math.pow((Math.abs(sinT) - 0.46) / 0.22, 2));
      z += obliques * 0.0075;

      // Crisp realistic almond navel with soft shadowed center & subtle upper hood lip
      let navelAO = 0;
      let navelBlush = 0;
      if (cosT > 0.5 && y > 1.05) {
        const dx = x / 0.020;
        const dy = (y - yNavel) / 0.032;
        const r2 = dx * dx + dy * dy;
        const cavity = Math.exp(-r2 * 1.65);
        const core = Math.exp(-(Math.pow(x / 0.011, 2) + Math.pow((y - (yNavel + 0.004)) / 0.017, 2)));
        const hood = Math.exp(-(dx * dx * 0.8 + Math.pow((y - (yNavel + 0.028)) / 0.018, 2)));
        z -= cavity * 0.035;
        z += hood * 0.007;
        navelAO = cavity * 0.34 + core * 0.28;
        navelBlush = Math.exp(-r2 * 0.5) * 0.16;
      }

      const backMask = Math.pow(Math.max(0, -cosT), 1.6);
      const gluteBand = gaussian(y, 0.65, 0.16);
      const cleft = Math.exp(-Math.pow(sinT / 0.10, 2));
      const gluteCleftAO = cleft * gluteBand * backMask * 0.27;
      const cheekSpan = Math.exp(-Math.pow((Math.abs(sinT) - 0.46) / 0.30, 2));
      const infraFoldAO = gaussian(y, 0.465, 0.040) * backMask * cheekSpan * 0.18;

      positions[ptr++] = x;
      positions[ptr++] = y;
      positions[ptr++] = z;
      uvs[uvPtr++] = u;
      uvs[uvPtr++] = v;

      const pelvicShade = THREE.MathUtils.smoothstep(0.50 - y, 0, 0.09) * 0.14;
      aoAttr[vIdx] = THREE.MathUtils.clamp(
        1.0 - navelAO - lineaAlba * 0.045 - gluteCleftAO - infraFoldAO - pelvicShade - venusDimple * 0.23,
        0.28,
        1.0
      );
      blushAttr[vIdx] =
        navelBlush + gaussian(y, 0.64, 0.16) * Math.max(0, -cosT) * 0.11 + venusDimple * 0.14;
      vIdx++;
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

  // Smooth closed bottom pelvic saddle cap between front & back center
  const fEdge = [];
  const bEdge = [];
  for (let i = 0; i <= sCols; i++) {
    const s = (i / sCols) * 2 - 1;
    const thF = s * 0.42;
    const thB = Math.PI - s * 0.42;
    fEdge.push(evalPelvisContour(evalTorsoYBot(thF), thF, 0, new THREE.Vector3()));
    bEdge.push(evalPelvisContour(evalTorsoYBot(thB), thB, 0, new THREE.Vector3()));
  }

  const sBaseIdx = bodyCount;
  for (let j = 0; j <= sRows; j++) {
    const t = j / sRows;
    const arch = Math.sin(t * Math.PI);
    const pinchW = 1.0 - 0.24 * arch;
    for (let i = 0; i <= sCols; i++) {
      const pf = fEdge[i];
      const pb = bEdge[i];
      positions[ptr++] = THREE.MathUtils.lerp(pf.x, pb.x, t) * pinchW;
      positions[ptr++] = THREE.MathUtils.lerp(pf.y, pb.y, t) - 0.006 * arch;
      positions[ptr++] = THREE.MathUtils.lerp(pf.z, pb.z, t);
      uvs[uvPtr++] = i / sCols;
      uvs[uvPtr++] = 1.0;
      aoAttr[vIdx] = 0.72 - 0.16 * arch;
      blushAttr[vIdx] = 0.06;
      vIdx++;
    }
  }

  const sStride = sCols + 1;
  for (let j = 0; j < sRows; j++) {
    for (let i = 0; i < sCols; i++) {
      const a = sBaseIdx + j * sStride + i;
      const b = a + 1;
      const c = sBaseIdx + (j + 1) * sStride + i;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('aAO', new THREE.BufferAttribute(aoAttr, 1));
  geom.setAttribute('aBlush', new THREE.BufferAttribute(blushAttr, 1));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  closeSeamNormals(geom, uSegs, vSegs);
  return geom;
}

/**
 * Calibrated studio photographic skin shader with realistic flank falloff,
 * subsurface scatter terminator, soft satin highlight, and real-time yarn shadow map.
 */
function createSkinMaterial(sharedUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uInspectionLight: sharedUniforms.inspectionLight,
      uSkirtLift: sharedUniforms.skirtLift,
      uYarnShadowMapL: sharedUniforms.yarnShadowMapL,
      uYarnShadowMapR: sharedUniforms.yarnShadowMapR,
      uYarnShadowMatrix: sharedUniforms.yarnShadowMatrix,
      uShadowActive: sharedUniforms.yarnShadowActive,
      uLightDir: sharedUniforms.lightDir,
      uAmbColor: sharedUniforms.studioAmb,
      uKeyColor: sharedUniforms.studioKey,
      uRimColor: sharedUniforms.studioRim,
      uRimBoost: sharedUniforms.studioRimBoost,
    },
    vertexShader: /* glsl */ `
      attribute float aAO;
      attribute float aBlush;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vAO;
      varying float vBlush;
      varying vec2 vUv;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        vAO = aAO;
        vBlush = aBlush;
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uInspectionLight;
      uniform float uSkirtLift;
      uniform sampler2D uYarnShadowMapL;
      uniform sampler2D uYarnShadowMapR;
      uniform mat4 uYarnShadowMatrix;
      uniform float uShadowActive;
      uniform vec3 uLightDir;
      uniform vec3 uAmbColor;
      uniform vec3 uKeyColor;
      uniform vec3 uRimColor;
      uniform float uRimBoost;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vAO;
      varying float vBlush;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewDir);

        // Soft top-front-left studio key light matching reference belly/thigh highlight modeling
        vec3 keyDir = normalize(mix(vec3(-0.22, 0.34, 0.91), vec3(0.86, 0.16, 0.48), uInspectionLight));
        vec3 fillDir = normalize(vec3(0.66, -0.18, 0.73));
        vec3 rimDir = normalize(vec3(-0.78, 0.25, -0.58));

        // Natural photographic ivory-peach skin (richer, less chalky pink)
        vec3 baseSkin = vec3(0.845, 0.652, 0.562);
        vec3 blushTone = vec3(0.825, 0.545, 0.475);
        vec3 albedo = mix(baseSkin, blushTone, vBlush * 0.48);

        float grain = hash21(floor(vWorldPos.xy * 260.0 + vWorldPos.z * 90.0)) - 0.5;
        albedo *= 1.0 + grain * 0.010;

        float NdotL = dot(N, keyDir);
        float NdotV = clamp(dot(N, V), 0.0, 1.0);

        // Photographic wrap diffuse with noticeable flank curvature modeling (darker warm-taupe edges)
        float wrap = 0.28;
        float diff = clamp((NdotL + wrap) / (1.0 + wrap), 0.0, 1.0);
        diff = pow(diff, 1.12);

        // Warm blood-peach subsurface scatter in terminator
        float sssBand = pow(clamp(1.0 - abs(NdotL + 0.08), 0.0, 1.0), 2.3) * 0.24;
        vec3 sssColor = vec3(0.92, 0.38, 0.26);

        float fill = clamp(dot(N, fillDir) * 0.5 + 0.5, 0.0, 1.0);
        float rim = pow(1.0 - NdotV, 3.0) * clamp(dot(N, rimDir) * 0.5 + 0.55, 0.0, 1.0);

        // Subtle studio skin specular
        vec3 H = normalize(keyDir + V);
        float spec = pow(max(dot(N, H), 0.0), mix(30.0, 48.0, uInspectionLight)) * mix(0.11, 0.22, uInspectionLight);

        // Physically grounded under-skirt cavity shadow (covers ENTIRE y = 0.30..1.12 under skirt!):
        // Deep inside the skirt remains velvety dark; lifting a pleat lets soft ambient studio light
        // spill ONLY gently into the lower exposed opening, never blasting under-skirt skin brightly!
        float underSkirtZone = smoothstep(0.22, 0.42, vWorldPos.y) * (1.0 - smoothstep(1.04, 1.16, vWorldPos.y));
        float cavityDepth = smoothstep(0.36, 0.76, vWorldPos.y);
        float openLight = clamp(uSkirtLift, 0.0, 1.0) * (1.0 - cavityDepth * 0.70);
        float cavityShade = mix(0.30, 0.64, openLight * 0.88) * mix(1.0, 0.58, cavityDepth);
        float skirtShade = mix(1.0, cavityShade, underSkirtZone);
        // Subtle cool-slate shadow grading inside skirt cavity so skin value harmonizes with moody studio tone
        vec3 cavityTint = mix(vec3(1.0), vec3(0.84, 0.87, 0.93), underSkirtZone * (1.0 - openLight * 0.28));

        // Waistband subtle cast line at bottom of bare abdomen
        float waistAO = 1.0 - smoothstep(1.22, 1.16, vWorldPos.y) * smoothstep(1.06, 1.13, vWorldPos.y) * 0.24;
        float totalAO = vAO * skirtShade * waistAO;

        // Cast shadow from pulled/lifted sheer stocking onto bare skin
        float yarnShadow = 1.0;
        if (uShadowActive > 0.001 && vWorldPos.y < 0.45) {
          vec4 proj = uYarnShadowMatrix * vec4(vWorldPos, 1.0);
          vec2 suv = proj.xy / proj.w * 0.5 + 0.5;
          if (suv.x > 0.01 && suv.x < 0.99 && suv.y > 0.01 && suv.y < 0.99) {
            float covL = texture2D(uYarnShadowMapL, suv).r;
            float covR = texture2D(uYarnShadowMapR, suv).r;
            float cov = max(covL, covR);
            yarnShadow = mix(1.0, 1.0 - cov * mix(0.45, 0.72, uInspectionLight), uShadowActive);
          }
        }

        vec3 studioAmb = uAmbColor * mix(1.0, 0.58, uInspectionLight);
        vec3 keyCol = uKeyColor * mix(0.95, 1.18, uInspectionLight);
        vec3 fillCol = uRimColor * mix(0.28, 0.13, uInspectionLight);

        vec3 color = albedo * (studioAmb + keyCol * diff * yarnShadow + fillCol * fill);
        color += sssColor * sssBand * albedo * totalAO * yarnShadow;
        color += vec3(1.0, 0.93, 0.88) * spec * totalAO * yarnShadow;
        // Sculptural editorial backlight silhouette rim (elevates waist, hip & leg contours!)
        float flankMask = smoothstep(0.15, 0.88, abs(N.x));
        float sculptRim = pow(1.0 - NdotV, 3.1) * flankMask * (0.28 + 0.34 * uRimBoost) * (1.0 - underSkirtZone * 0.72);
        color += uRimColor * (rim * 0.24 + sculptRim);
        color *= totalAO * cavityTint;

        // Natural photographic tone compression
        color = color / (1.0 + color * 0.16);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * High-resolution skin-hugging anatomical pelvis & saddle shell for the
 * couture semi-sheer lace & tulle T-back (thong).
 * Uses the exact same `evalPelvisContour` surface as torso skin (+0.0075 clearance)
 * while the fragment shader carves an infinite-resolution, fwidth-antialiased
 * T-back silhouette with slender high-hip straps, scalloped lace trim, and sheer tulle.
 */
function buildUndergarmentGeometry() {
  const uSegs = 160;
  const vSegs = 64;
  const cols = uSegs + 1;
  const rows = vSegs + 1;

  function evalShellYBot(theta) {
    const absSin = Math.abs(Math.sin(theta));
    const back = Math.max(0, -Math.cos(theta));
    const cheekDrop = back * Math.exp(-Math.pow((absSin - 0.48) / 0.34, 2)) * 0.022;
    // Extend transparent shell slightly lower over thigh garter strap lanes (y ~ 0.382)
    // so French garter clasps clip flush onto the stay-up stocking welt!
    const garterDrop = THREE.MathUtils.smoothstep(absSin, 0.28, 0.48) * 0.036;
    return 0.418 + Math.pow(absSin, 2.0) * 0.016 - cheekDrop - garterDrop;
  }

  const bodyCount = cols * rows;
  const gCols = 28;
  const gRows = 16;
  const gussetCount = (gCols + 1) * (gRows + 1);
  const totalVerts = bodyCount + gussetCount;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const aoAttr = new Float32Array(totalVerts);
  // aSurf: (sin(theta), cos(theta), y, isGusset) — 100% seam-free angular coordinates!
  const surfAttr = new Float32Array(totalVerts * 4);
  const indices = [];

  const p = new THREE.Vector3();
  let ptr = 0;
  let uvPtr = 0;
  let sPtr = 0;
  let vIdx = 0;

  const yTop = 0.89;
  const CLEARANCE = 0.0075;

  for (let j = 0; j < rows; j++) {
    const v = j / vSegs;
    for (let i = 0; i < cols; i++) {
      const u = i / uSegs;
      const theta = (u - 0.5) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const yBot = evalShellYBot(theta);
      const y = THREE.MathUtils.lerp(yTop, yBot, v);

      // Add extra +0.006 clearance over the soft-tissue welt swell (y = 0.38..0.46)
      // so French garter straps & clasps sit 100% continuous and unbroken!
      const garterClearance = CLEARANCE + THREE.MathUtils.smoothstep(0.47 - y, 0, 0.07) * 0.0065;
      evalPelvisContour(y, theta, garterClearance, p);

      positions[ptr++] = p.x;
      positions[ptr++] = p.y;
      positions[ptr++] = p.z;
      uvs[uvPtr++] = u;
      uvs[uvPtr++] = v;

      surfAttr[sPtr++] = sinT;
      surfAttr[sPtr++] = cosT;
      surfAttr[sPtr++] = y;
      surfAttr[sPtr++] = 0.0;

      const back = Math.max(0, -cosT);
      const cleft = Math.exp(-Math.pow(sinT / 0.11, 2)) * back;
      const lowerShade = THREE.MathUtils.smoothstep(0.50 - y, 0, 0.09) * 0.14;
      aoAttr[vIdx] = THREE.MathUtils.clamp(1.0 - cleft * 0.22 - lowerShade, 0.62, 1.0);
      vIdx++;
    }
  }

  for (let j = 0; j < vSegs; j++) {
    for (let i = 0; i < uSegs; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = (j + 1) * cols + i;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Seamless narrow bottom saddle gusset connecting front & rear T-string cleanly underneath
  const frontEdge = [];
  const backEdge = [];
  for (let i = 0; i <= gCols; i++) {
    const s = (i / gCols) * 2 - 1;
    const thetaF = s * 0.36;
    const thetaB = Math.PI - s * 0.36;
    frontEdge.push(evalPelvisContour(evalShellYBot(thetaF), thetaF, CLEARANCE, new THREE.Vector3()));
    backEdge.push(evalPelvisContour(evalShellYBot(thetaB), thetaB, CLEARANCE, new THREE.Vector3()));
  }

  const gBaseIdx = bodyCount;
  for (let j = 0; j <= gRows; j++) {
    const t = j / gRows;
    const arch = Math.sin(t * Math.PI);
    const pinchW = 1.0 - 0.28 * arch;

    for (let i = 0; i <= gCols; i++) {
      const s = (i / gCols) * 2 - 1;
      const pf = frontEdge[i];
      const pb = backEdge[i];
      const x = THREE.MathUtils.lerp(pf.x, pb.x, t) * pinchW;
      const y = THREE.MathUtils.lerp(pf.y, pb.y, t) - 0.0085 * arch;
      const z = THREE.MathUtils.lerp(pf.z, pb.z, t);

      positions[ptr++] = x;
      positions[ptr++] = y;
      positions[ptr++] = z;
      uvs[uvPtr++] = i / gCols;
      uvs[uvPtr++] = t;

      // Encode normalized gusset coordinates in surfAttr (x: signed across-width s, y: front->back t)
      surfAttr[sPtr++] = s;
      surfAttr[sPtr++] = t;
      surfAttr[sPtr++] = y;
      surfAttr[sPtr++] = 1.0;

      aoAttr[vIdx] = 0.84 - 0.18 * arch;
      vIdx++;
    }
  }

  const gStride = gCols + 1;
  for (let j = 0; j < gRows; j++) {
    for (let i = 0; i < gCols; i++) {
      const a = gBaseIdx + j * gStride + i;
      const b = a + 1;
      const c = gBaseIdx + (j + 1) * gStride + i;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('aAO', new THREE.BufferAttribute(aoAttr, 1));
  geom.setAttribute('aSurf', new THREE.BufferAttribute(surfAttr, 4));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  closeSeamNormals(geom, uSegs, vSegs);
  return geom;
}

/**
 * Haute-couture semi-sheer tulle & Chantilly lace T-back (thong) shader:
 * - Infinite-resolution analytical T-back silhouette: ultra-slender high-hip satin straps,
 *   delicate concave high-cut sheer front triangle, rear small inverted lace V + narrow T-string.
 * - True semi-transparent optical depth ("隐隐约约"): fine diamond micro-tulle net lets warm
 *   skin glow softly through, contrasted with floral lace embroidery, scalloped eyelash trim,
 *   Fresnel silk sheen, and subtle soft-lined lower gusset.
 */
function createUndergarmentMaterial(sharedUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uInspectionLight: sharedUniforms.inspectionLight,
      uSkirtLift: sharedUniforms.skirtLift,
      uAmbColor: sharedUniforms.studioAmb,
      uKeyColor: sharedUniforms.studioKey,
      uRimColor: sharedUniforms.studioRim,
      uRimBoost: sharedUniforms.studioRimBoost,
      uIvoryMode: { value: 0 },
      uGarterMode: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aAO;
      attribute vec4 aSurf;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying float vAO;
      varying vec4 vSurf;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        vUv = uv;
        vAO = aAO;
        vSurf = aSurf;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uInspectionLight;
      uniform float uSkirtLift;
      uniform vec3 uAmbColor;
      uniform vec3 uKeyColor;
      uniform vec3 uRimColor;
      uniform float uRimBoost;
      uniform float uIvoryMode;
      uniform float uGarterMode;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying float vAO;
      varying vec4 vSurf;

      const float PI = 3.14159265359;

      // Polynomial smooth minimum for silky seamless strap-to-triangle joins
      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }

      // Delicate procedural Chantilly floral vine & diamond micro-tulle lace motif
      float evalLaceMotif(vec2 p) {
        vec2 q = vec2(abs(p.x), p.y);
        // Finer luxury Chantilly botanical filigree scale
        vec2 cell = fract(q * vec2(7.0, 7.8)) - 0.5;
        float r = length(cell);
        float ang = atan(cell.y, cell.x);
        float petal = 0.24 + 0.10 * cos(ang * 6.0);
        float flowerRing = smoothstep(0.048, 0.014, abs(r - petal)) * 0.68;
        float flowerCore = smoothstep(0.095, 0.032, r) * 0.48;
        float vineA = smoothstep(0.045, 0.012, abs(sin(q.x * 20.0 + q.y * 12.0) * 0.22 - (fract(q.y * 3.8) - 0.5)));
        float vineB = smoothstep(0.038, 0.010, abs(cos(q.x * 15.0 - q.y * 18.0) * 0.18));
        return clamp(max(max(flowerRing, flowerCore), max(vineA * 0.42, vineB * 0.24)), 0.0, 1.0);
      }

      void main() {
        vec3 N = normalize(vNormal);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewDir);
        float NdotV = clamp(dot(N, V), 0.0, 1.0);

        float isGusset = vSurf.w;
        float sdf = 1.0;
        float isStrap = 0.0;
        float isBorder = 0.0;
        float isLining = 0.0;
        float isBow = 0.0;
        float isMetal = 0.0;
        vec2 laceCoord = vec2(0.0);

        if (isGusset < 0.5) {
          float sinT = vSurf.x;
          float cosT = vSurf.y;
          float y = vSurf.z;

          float angFront = atan(sinT, cosT);       // -PI..PI, 0 = front center
          float absF = abs(angFront);              // 0 = front center, PI/2 = hip, PI = back center
          float absB = PI - absF;                  // 0 = back center, PI/2 = hip, PI = front center
          float sideMask = sin(absF);              // 0 front/back, 1 outer hips
          float frontMask = smoothstep(-0.05, 0.65, cosT);
          float backMask = smoothstep(-0.05, 0.65, -cosT);

          // 1. Refined low-rise hip-hugging satin strap proportional to restrained skirt peek
          float strapY = 0.618 + 0.046 * pow(sideMask, 1.35) - 0.014 * frontMask + 0.014 * backMask;
          float strapHalfH = mix(0.0125, 0.0075, pow(sideMask, 0.75));
          float dStrap = abs(y - strapY) - strapHalfH;

          // 2. Front high-cut concave sheer lace triangle (front half only)
          float tF = clamp((y - 0.418) / max(strapY - 0.418, 0.01), 0.0, 1.0);
          float halfWFront = 0.175 + 0.50 * pow(tF, 1.42);
          float scallopF = sin(tF * 28.0) * 0.0055 * smoothstep(0.08, 0.25, tF) * smoothstep(0.98, 0.82, tF);
          float dFrontHoriz = (absF - (halfWFront + scallopF)) * 0.36;
          float dFrontVert = max(y - (strapY + strapHalfH * 0.55), 0.412 - y);
          float dFront = max(dFrontHoriz, dFrontVert);
          if (cosT < -0.15) dFront = 0.5;

          // 3. Classic sleek Rear T-back / Thong (small inverted upper V + slender T-string down cleft!)
          float tB = clamp((y - 0.418) / max(strapY - 0.418, 0.01), 0.0, 1.0);
          float topTri = smoothstep(0.50, 1.0, tB);
          float botJoin = smoothstep(0.18, 0.0, tB);
          float halfWBack = 0.052 + 0.32 * pow(topTri, 1.55) + 0.12 * botJoin * botJoin;
          float scallopB = sin(tB * 30.0) * 0.005 * smoothstep(0.52, 0.70, tB) * smoothstep(0.98, 0.85, tB);
          float dBackHoriz = (absB - (halfWBack + scallopB)) * 0.36;
          float dBackVert = max(y - (strapY + strapHalfH * 0.55), 0.412 - y);
          float dBack = max(dBackHoriz, dBackVert);
          if (cosT > 0.15) dBack = 0.5;

          // Silky smooth union of high-hip strap + front triangle + rear T-back
          float dPanels = min(dFront, dBack);
          sdf = smin(dStrap, dPanels, 0.016);

          // 4. Optional Haute-Couture French Garter Straps + Metallic Clasp Clips (法式吊袜带)
          if (uGarterMode > 0.5) {
            // Front pair (absF ~ 0.48) & Rear pair (absB ~ 0.52) slender vertical satin ribbons
            float gAngF = abs(absF - 0.485);
            float gAngB = abs(absB - 0.525);
            float gDistHoriz = cosT >= 0.0 ? gAngF : gAngB;
            float gWidth = 0.0155; // ~8mm delicate satin ribbon
            float dGarterRibbon = max((gDistHoriz - gWidth) * 0.42, max(y - (strapY + 0.004), 0.402 - y));

            // Petite rounded metallic garter clasp buckle clipping right onto the stay-up stocking welt (y ~ 0.405)
            vec2 claspP = vec2(gDistHoriz * 0.42, y - 0.404);
            float dClasp = length(max(abs(claspP) - vec2(0.0085, 0.0105), 0.0)) - 0.0032;
            // Tiny matching metallic adjuster slider midway down ribbon (y ~ 0.505)
            vec2 slideP = vec2(gDistHoriz * 0.42, y - 0.505);
            float dSlider = length(max(abs(slideP) - vec2(0.0082, 0.0038), 0.0)) - 0.0018;
            // Tiny O-ring join at hip strap
            vec2 ringP = vec2(gDistHoriz * 0.42, y - strapY);
            float dRing = abs(length(ringP) - 0.0078) - 0.0022;

            float dMetalAll = min(min(dClasp, dSlider), dRing);
            float dGarterAll = min(dGarterRibbon, dMetalAll);

            sdf = min(sdf, dGarterAll);
            isStrap = max(isStrap, smoothstep(0.004, -0.002, dGarterRibbon) * 0.96);
            isMetal = smoothstep(0.0025, -0.0015, dMetalAll);
          }

          // Classify couture zones (satin strap, lace border piping, soft-lined lower core, center satin bow)
          isStrap = smoothstep(0.006, -0.004, dStrap);
          // Narrow T-string ribbon along back cleft also behaves as taut silky satin-lace band
          float isTString = backMask * smoothstep(0.58, 0.42, tB) * smoothstep(0.004, -0.004, dBack);
          isStrap = max(isStrap, isTString * 0.82);

          isBorder = smoothstep(0.013, 0.002, abs(sdf));
          // Tasteful veiled sheer-lined center core for refined layered opacity depth
          float coreW = smoothstep(halfWFront * 0.82, halfWFront * 0.34, absF);
          isLining = frontMask * smoothstep(0.46, 0.14, tF) * coreW;

          // Petite delicate satin center-knot / mini bow accent at front waistband center
          vec2 bowP = vec2(angFront * 0.38, y - strapY);
          float bowKnot = smoothstep(0.013, 0.006, length(bowP * vec2(1.1, 1.3)));
          float bowWingL = smoothstep(0.011, 0.004, length((bowP - vec2(-0.015, 0.001)) * vec2(0.85, 1.55)));
          float bowWingR = smoothstep(0.011, 0.004, length((bowP - vec2(0.015, 0.001)) * vec2(0.85, 1.55)));
          isBow = frontMask * clamp(bowKnot + (bowWingL + bowWingR) * 0.78, 0.0, 1.0);

          laceCoord = vec2((cosT >= 0.0 ? angFront : (PI - absF) * sign(sinT)) * 0.44, y * 1.45);
        } else {
          // Narrow rounded underside saddle connecting front gusset & rear T-string
          float s = vSurf.x; // -1..1 across gusset width
          float t = vSurf.y; // 0 front -> 1 back
          float narrowW = mix(0.54, 0.44, smoothstep(0.25, 0.85, t));
          sdf = (abs(s) - narrowW) * 0.12;
          isBorder = smoothstep(0.014, 0.002, abs(sdf));
          isLining = smoothstep(0.85, 0.25, t) * 0.85;
          laceCoord = vec2(s * 0.22, t * 0.45);
        }

        // Anti-aliased infinite-resolution cutout edge
        float aa = max(fwidth(sdf), 0.0014);
        float mask = 1.0 - smoothstep(-aa * 0.6, aa * 1.2, sdf);
        if (mask < 0.01) discard;

        // Ultra-fine diamond micro-tulle net (fwidth anti-aliased so zero moiré at 1x, crisp mesh at 2x!)
        vec2 tulleP = laceCoord * vec2(125.0, 125.0);
        vec2 fwT = fwidth(tulleP);
        float meshVis = smoothstep(0.95, 0.22, max(fwT.x, fwT.y));
        float d1 = abs(fract((tulleP.x + tulleP.y) * 0.5) - 0.5);
        float d2 = abs(fract((tulleP.x - tulleP.y) * 0.5) - 0.5);
        float tulleThread = max(smoothstep(0.14, 0.04, d1), smoothstep(0.14, 0.04, d2));
        float tullePattern = mix(0.32, tulleThread, meshVis);

        // Delicate embroidered Chantilly floral lace motif over the sheer tulle
        float lacePattern = evalLaceMotif(laceCoord);

        // Veiled misty couture semi-sheer opacity (refined "隐约" translucency, never overly bare):
        // - Micro-tulle body: rich misty ~0.46..0.62 alpha softly veiling warm skin underneath
        // - Chantilly lace embroidery: crisp ~0.80..0.87 relief contrast over the sheer tulle
        // - Soft double-tulle lower core & satin hip straps: ~0.86..0.95 tailored couture finish
        float fresnel = pow(1.0 - NdotV, 2.15);
        float sheerAlpha = mix(0.46, 0.62, tullePattern) + fresnel * 0.24;
        float laceAlpha = mix(sheerAlpha, mix(0.80, 0.87, uIvoryMode), lacePattern * 0.88);
        float alpha = laceAlpha;
        alpha = mix(alpha, mix(0.85, 0.89, uIvoryMode), isLining * 0.76);
        alpha = max(alpha, isBorder * mix(0.86, 0.90, uIvoryMode));
        alpha = max(alpha, isStrap * mix(0.91, 0.94, uIvoryMode));
        alpha = max(alpha, isBow * 0.97);
        alpha = max(alpha, isMetal * 0.98);
        alpha *= mask;

        // Studio lighting & silky satin-lace material response
        vec3 keyDir = normalize(mix(vec3(-0.22, 0.34, 0.91), vec3(0.86, 0.16, 0.48), uInspectionLight));
        vec3 fillDir = normalize(vec3(0.66, -0.18, 0.73));
        vec3 H = normalize(keyDir + V);

        float diff = clamp((dot(N, keyDir) + 0.36) / 1.36, 0.0, 1.0);
        float fill = clamp(dot(N, fillDir) * 0.5 + 0.5, 0.0, 1.0);
        float sheenPow = mix(22.0, 52.0, max(isStrap, isBow));
        float spec = pow(max(dot(N, H), 0.0), sheenPow) * mix(0.12, 0.34, max(isStrap, isBow));

        // Low-key, studio-harmonized color palette (deep muted obsidian-slate vs cool shadowed pearl-ivory)
        vec3 darkTulle = vec3(0.058, 0.062, 0.072);
        vec3 darkLace = vec3(0.086, 0.090, 0.104);
        vec3 ivoryTulle = vec3(0.73, 0.725, 0.712);
        vec3 ivoryLace = vec3(0.81, 0.802, 0.788);

        vec3 baseDark = mix(darkTulle, darkLace, max(lacePattern, max(isStrap, isBorder)));
        vec3 baseIvory = mix(ivoryTulle, ivoryLace, max(lacePattern, max(isStrap, isBorder)));
        vec3 albedo = mix(baseDark, baseIvory, uIvoryMode);

        // Subtle satin sheen boost on slender hip straps & center mini bow
        albedo *= 1.0 + max(isStrap, isBow) * (uIvoryMode > 0.5 ? 0.03 : 0.16);

        // Match the exact moody under-skirt cavity chiaroscuro of skin underneath (zero flat sticker glow!)
        float cavityDepth = smoothstep(0.38, 0.72, vWorldPos.y);
        float openLight = clamp(uSkirtLift, 0.0, 1.0) * (1.0 - cavityDepth * 0.65);
        float underSkirtShade = mix(0.28, 0.64, openLight * 0.88) * mix(1.0, 0.62, cavityDepth);
        float totalAO = vAO * underSkirtShade;

        vec3 amb = uAmbColor * 0.96 * mix(1.0, 0.64, uInspectionLight);
        vec3 keyCol = uKeyColor * 0.86 * mix(0.92, 1.14, uInspectionLight);
        vec3 fillCol = uRimColor * 0.74 * mix(0.28, 0.14, uInspectionLight);

        vec3 col = albedo * (amb + keyCol * diff + fillCol * fill) * totalAO;
        // Whisper of soft grazing studio rim light emerging from under-skirt shadow
        vec3 rimTint = mix(vec3(0.24, 0.27, 0.33), vec3(0.86, 0.85, 0.83), uIvoryMode);
        col += rimTint * fresnel * (0.14 + 0.10 * lacePattern) * totalAO;
        col += mix(vec3(0.58, 0.62, 0.68), vec3(0.92, 0.91, 0.89), uIvoryMode) * spec * totalAO;

        // Quiet luxury matte champagne-gold / soft rose-gold metallic sheen on French garter clasps!
        if (isMetal > 0.01) {
          vec3 metalTint = mix(vec3(0.76, 0.64, 0.44), vec3(0.88, 0.78, 0.66), uIvoryMode);
          float mSpec = pow(max(dot(N, H), 0.0), 68.0) * 1.45 + pow(fresnel, 1.5) * 0.55;
          vec3 metalCol = metalTint * (0.28 + 0.75 * diff + 0.35 * fill) * max(totalAO, 0.42) + metalTint * mSpec * 0.72;
          col = mix(col, metalCol, isMetal);
        }

        col = col / (1.0 + col * 0.22);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
      }
    `,
  });
}

export function createAnatomy(sharedUniforms) {
  const group = new THREE.Group();
  group.name = 'anatomy';

  const skinMat = createSkinMaterial(sharedUniforms);

  const torsoMesh = new THREE.Mesh(buildTorsoGeometry(), skinMat);
  torsoMesh.name = 'torso';
  group.add(torsoMesh);

  const LEG_U_SEGS = 80;
  const LEG_V_SEGS = 152;
  const LEG_Y_TOP = 0.78;
  const LEG_Y_BOT = -2.32;

  const leftGeo = buildLegGeometry(-1, LEG_U_SEGS, LEG_V_SEGS, LEG_Y_TOP, LEG_Y_BOT);
  const rightGeo = buildLegGeometry(+1, LEG_U_SEGS, LEG_V_SEGS, LEG_Y_TOP, LEG_Y_BOT);

  const leftLegMesh = new THREE.Mesh(leftGeo, skinMat);
  leftLegMesh.name = 'leftLegSkin';
  const rightLegMesh = new THREE.Mesh(rightGeo, skinMat);
  rightLegMesh.name = 'rightLegSkin';
  group.add(leftLegMesh, rightLegMesh);

  // Precompute per-row rest centers so per-frame articulated knee/thigh bend runs in <0.1ms!
  const legRows = LEG_V_SEGS + 1;
  const legCols = LEG_U_SEGS + 1;
  const rowY = new Float32Array(legRows);
  const rowAbsCx = new Float32Array(legRows);
  const rowCz = new Float32Array(legRows);
  function syncRowCenters() {
    for (let j = 0; j < legRows; j++) {
      const y = THREE.MathUtils.lerp(LEG_Y_TOP, LEG_Y_BOT, j / LEG_V_SEGS);
      const [absCx, , , cz] = sampleShapedLegProfile(y);
      rowY[j] = y;
      rowAbsCx[j] = absCx;
      rowCz[j] = cz;
    }
  }
  syncRowCenters();

  const legSkinData = [
    {
      side: -1,
      geo: leftGeo,
      rest: new Float32Array(leftGeo.attributes.position.array),
      lastSig: 0,
    },
    {
      side: +1,
      geo: rightGeo,
      rest: new Float32Array(rightGeo.attributes.position.array),
      lastSig: 0,
    },
  ];

  const rowTmp = { dx: 0, dy: 0, dz: 0, twist: 0 };

  function poseSignature(pose) {
    if (!pose) return 0;
    return (
      Math.round(pose.hipSwingX * 1e5) * 1.13 +
      Math.round(pose.kneeBendX * 1e5) * 2.71 +
      Math.round(pose.kneeFlexZ * 1e5) * 4.37 +
      Math.round(pose.calfShiftX * 1e5) * 6.19 +
      Math.round(pose.twistY * 1e5) * 8.93
    );
  }

  function applyLegPoses(leftPose, rightPose) {
    const poses = [leftPose, rightPose];
    for (let k = 0; k < 2; k++) {
      const data = legSkinData[k];
      const pose = poses[k];
      const sig = poseSignature(pose);
      if (sig === data.lastSig) continue;
      data.lastSig = sig;

      const posAttr = data.geo.attributes.position;
      const pos = posAttr.array;
      const rest = data.rest;
      const side = data.side;

      for (let j = 0; j < legRows; j++) {
        const y = rowY[j];
        evalLegPoseAtY(side, y, pose, rowTmp);
        const cx = side * rowAbsCx[j];
        const cz = rowCz[j];
        const c = Math.cos(rowTmp.twist);
        const s = Math.sin(rowTmp.twist);
        const dx = rowTmp.dx;
        const dy = rowTmp.dy;
        const dz = rowTmp.dz;

        const rowOff = j * legCols;
        for (let i = 0; i < legCols; i++) {
          const p3 = (rowOff + i) * 3;
          const rx = rest[p3] - cx;
          const rz = rest[p3 + 2] - cz;
          pos[p3] = cx + rx * c + rz * s + dx;
          pos[p3 + 1] = rest[p3 + 1] + dy;
          pos[p3 + 2] = cz - rx * s + rz * c + dz;
        }
      }

      posAttr.needsUpdate = true;
      data.geo.computeVertexNormals();
      closeSeamNormals(data.geo, LEG_U_SEGS, LEG_V_SEGS);
    }
  }

  // Haute-couture semi-sheer lace & tulle T-back (renders transparently atop sculpted skin & stockings)
  const linerMat = createUndergarmentMaterial(sharedUniforms);
  const linerMesh = new THREE.Mesh(buildUndergarmentGeometry(), linerMat);
  linerMesh.name = 'undergarment';
  linerMesh.renderOrder = 3;
  group.add(linerMesh);

  function setLinerTheme(isIvory) {
    linerMat.uniforms.uIvoryMode.value = isIvory ? 1.0 : 0.0;
  }

  function setLinerGarter(enabled) {
    linerMat.uniforms.uGarterMode.value = enabled ? 1.0 : 0.0;
  }

  function rebuildForLegShape() {
    syncRowCenters();

    const newTorsoGeo = buildTorsoGeometry();
    torsoMesh.geometry.dispose();
    torsoMesh.geometry = newTorsoGeo;

    const newLeftGeo = buildLegGeometry(-1, LEG_U_SEGS, LEG_V_SEGS, LEG_Y_TOP, LEG_Y_BOT);
    leftLegMesh.geometry.dispose();
    leftLegMesh.geometry = newLeftGeo;
    legSkinData[0].geo = newLeftGeo;
    legSkinData[0].rest = new Float32Array(newLeftGeo.attributes.position.array);
    legSkinData[0].lastSig = NaN;

    const newRightGeo = buildLegGeometry(+1, LEG_U_SEGS, LEG_V_SEGS, LEG_Y_TOP, LEG_Y_BOT);
    rightLegMesh.geometry.dispose();
    rightLegMesh.geometry = newRightGeo;
    legSkinData[1].geo = newRightGeo;
    legSkinData[1].rest = new Float32Array(newRightGeo.attributes.position.array);
    legSkinData[1].lastSig = NaN;

    const newLinerGeo = buildUndergarmentGeometry();
    linerMesh.geometry.dispose();
    linerMesh.geometry = newLinerGeo;
  }

  return {
    group,
    skinMat,
    torsoMesh,
    leftLegMesh,
    rightLegMesh,
    linerMesh,
    setLinerTheme,
    setLinerGarter,
    applyLegPoses,
    rebuildForLegShape,
  };
}
