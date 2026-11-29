import * as THREE from 'three';
import {
  evalLegPoint,
  evalLegPoseAtY,
  getLegCenterAtY,
  projectOutsideLeg,
  closeSeamNormals,
} from './anatomy.js';

const U_SEGS = 84;
const V_SEGS = 156;
const Y_TOP = 0.78;
const Y_BOT = -2.30;
const REST_OFFSET = 0.0046;
const MAX_TEARS = 16;

function wrapDeltaU(du) {
  let d = du;
  if (d > 0.5) d -= 1.0;
  if (d < -0.5) d += 1.0;
  return d;
}

function makeTearUniformArrays() {
  const rects = [];
  const metas = [];
  for (let i = 0; i < MAX_TEARS; i++) {
    rects.push(new THREE.Vector4(0, 0, 0, 0));
    metas.push(new THREE.Vector4(0, 0, 0, 0));
  }
  return { rects, metas };
}

/**
 * Sync per-leg tear descriptors into analytical GLSL uniform arrays so tears,
 * razor-thin curled borders, bridging nylon filaments, and tapering vertical
 * spindle ladder runs render at INFINITE pixel resolution (sharp even at 8x zoom!).
 */
function syncTearUniforms(leg) {
  const u = leg.material.uniforms;
  const su = leg.shadowCasterMat.uniforms;
  const count = Math.min(leg.tears.length, MAX_TEARS);
  u.uTearCount.value = count;
  su.uTearCount.value = count;

  for (let i = 0; i < MAX_TEARS; i++) {
    if (i < count) {
      const t = leg.tears[i];
      const prog = t.openProg;
      // Smooth elastic ease-out opening curve
      const ease = 1.0 - Math.pow(1.0 - prog, 3.0);
      u.uTearRect.value[i].set(t.u, t.v, t.ru * (0.25 + 0.75 * ease), t.rv * (0.25 + 0.75 * ease));
      u.uTearMeta.value[i].set(t.upLen * ease, t.downLen * ease, t.seed, ease);
      su.uTearRect.value[i].copy(u.uTearRect.value[i]);
      su.uTearMeta.value[i].copy(u.uTearMeta.value[i]);
    } else {
      u.uTearRect.value[i].set(0, 0, 0, 0);
      u.uTearMeta.value[i].set(0, 0, 0, 0);
      su.uTearRect.value[i].set(0, 0, 0, 0);
      su.uTearMeta.value[i].set(0, 0, 0, 0);
    }
  }
}

function createStockingMaterial(side, wardrobe, sharedUniforms, fabricState) {
  const tearArr = makeTearUniformArrays();
  const uniforms = {
    uIvory: { value: 0 },
    uPatternMode: { value: 0 },
    uPatternMap: { value: wardrobe.stockings[2].map },
    uPatternRepeat: { value: new THREE.Vector2(26, 40) },
    uFiberTint: { value: new THREE.Vector3(0.052, 0.054, 0.060) },
    uSheenTint: { value: new THREE.Vector3(0.76, 0.72, 0.69) },
    uGlossBoost: { value: 1.0 },
    uSheerBoost: { value: 1.0 },
    uSeamlessTop: { value: 0.0 },
    uDenier: { value: fabricState.denier },
    uInspectionLight: sharedUniforms.inspectionLight,
    uSkirtLift: sharedUniforms.skirtLift,
    uSilkLightPhase: sharedUniforms.silkLightPhase,
    uAmbColor: sharedUniforms.studioAmb,
    uKeyColor: sharedUniforms.studioKey,
    uRimColor: sharedUniforms.studioRim,
    uRimBoost: sharedUniforms.studioRimBoost,
    uSide: { value: side },
    // Gentle hover / caress warm silk micro-shimmer
    uHoverActive: { value: 0 },
    uHoverUV: { value: new THREE.Vector2(0.5, 0.35) },
    // Live pinch stretch optics (whole-thigh contact thinning + radial filaments!)
    uGrabActive: { value: 0 },
    uGrabUV: { value: new THREE.Vector2(0.5, 0.25) },
    uGrabTension: { value: 0 },
    // Analytical infinite-res tears (up to 8 per leg)
    uTearCount: { value: 0 },
    uTearRect: { value: tearArr.rects },
    uTearMeta: { value: tearArr.metas },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aStrain;
      attribute float aLift;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying float vStrain;
      varying float vLift;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        vUv = uv;
        vStrain = aStrain;
        vLift = aLift;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      #define MAX_TEARS 16

      uniform float uIvory;
      uniform int uPatternMode;
      uniform sampler2D uPatternMap;
      uniform vec2 uPatternRepeat;
      uniform vec3 uFiberTint;
      uniform vec3 uSheenTint;
      uniform float uGlossBoost;
      uniform float uSheerBoost;
      uniform float uSeamlessTop;
      uniform float uDenier;
      uniform float uInspectionLight;
      uniform float uSkirtLift;
      uniform float uSilkLightPhase;
      uniform vec3 uAmbColor;
      uniform vec3 uKeyColor;
      uniform vec3 uRimColor;
      uniform float uRimBoost;
      uniform float uHoverActive;
      uniform vec2 uHoverUV;
      uniform float uGrabActive;
      uniform vec2 uGrabUV;
      uniform float uGrabTension;
      uniform int uTearCount;
      uniform vec4 uTearRect[MAX_TEARS];
      uniform vec4 uTearMeta[MAX_TEARS];

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying float vStrain;
      varying float vLift;

      float wrapDU(float du) {
        if (du > 0.5) du -= 1.0;
        if (du < -0.5) du += 1.0;
        return du;
      }

      void main() {
        vec2 duvF = fwidth(vUv);
        float pxScale = max(length(duvF), 0.00025);

        // ------------------------------------------------------------------
        // 1. Analytical Infinite-Resolution Tear Holes, Bridging Filaments &
        //    Unified Tapering Vertical Spindle Ladder Runs (抽丝)
        // ------------------------------------------------------------------
        float holeDiscard = 0.0;
        float rolledBorder = 0.0;
        float bridgeStrand = 0.0;
        float ladderMask = 0.0;
        float ladderRungVis = 0.0;
        float ladderWaleLine = 0.0;

        for (int i = 0; i < MAX_TEARS; i++) {
          if (i >= uTearCount) break;
          vec4 tr = uTearRect[i]; // u, v, ru, rv
          vec4 tm = uTearMeta[i]; // upLen, downLen, seed, openEase
          if (tr.z <= 0.0001) continue;

          float du = wrapDU(vUv.x - tr.x);
          float dv = vUv.y - tr.y;
          float ru = tr.z;
          float rv = tr.w;
          float seed = tm.z;

          // Quick bounding box rejection (never call fwidth inside a branch!)
          if (abs(du) > ru * 2.2 || dv < -(rv + tm.x + 0.02) || dv > (rv + tm.y + 0.02)) {
            continue;
          }

          // Organic vertical-oval tear contour (taller vertical slit pulled open horizontally!)
          float nx = du / ru;
          float ny = dv / rv;
          float ang = atan(ny, nx);
          float contour = 1.0
            + 0.065 * sin(ang * 2.0 + seed)
            + 0.048 * cos(ang * 3.0 - seed * 1.4)
            + 0.022 * sin(ang * 7.0 + seed * 2.1)
            + 0.010 * cos(ang * 13.0 - seed * 0.7);

          // Slightly tapered almond/oval tips at top & bottom of opening
          float nxTaper = nx / max(0.38, 1.0 - 0.18 * ny * ny);
          float r = length(vec2(nxTaper, ny)) / contour;
          // Exact analytical pixel derivative in tear-normalized space (ZERO fwidth branch artifact!)
          float fwR = max(length(vec2(duvF.x / ru, duvF.y / rv)), 0.008);

          // Delicate 1px translucent curled nylon rim right at r = 1.0 (matches orig_tear_closeup!)
          float edgeLine = smoothstep(fwR * 1.65 + 0.012, fwR * 0.25, abs(r - 1.0));
          rolledBorder = max(rolledBorder, edgeLine);

          if (r < 1.0) {
            // 2 ultra-fine taut unbroken horizontal nylon filaments spanning near top/bottom of hole
            float strandW = max(fwR * 0.85, 0.011);
            float s1 = smoothstep(strandW * 1.5, strandW * 0.25, abs(ny + 0.64 - 0.035 * sin(nx * 2.4 + seed)));
            float s2 = smoothstep(strandW * 1.4, strandW * 0.25, abs(ny - 0.56 + 0.025 * cos(nx * 2.1 - seed)));
            float strand = max(s1, s2);
            if (strand > 0.20) {
              bridgeStrand = max(bridgeStrand, strand);
            } else {
              holeDiscard = 1.0;
            }
          }

          // Unified tapering vertical spindle ladder run (抽丝) seamless out of top & bottom of hole!
          if (r >= 0.96) {
            float runLen = dv < 0.0 ? tm.x : tm.y;
            if (runLen > 0.005) {
              float distFromCenter = abs(dv);
              float startV = rv * 0.52;
              if (distFromCenter > startV && distFromCenter < rv + runLen) {
                float tRun = clamp((distFromCenter - startV) / max(runLen + rv * 0.48, 0.001), 0.0, 1.0);
                float halfWidth = ru * 0.96 * pow(1.0 - tRun, 1.06);
                float uCenter = sin(dv * 22.0 + seed) * ru * 0.06 * tRun;
                float uDist = abs(du - uCenter);
                if (uDist < halfWidth) {
                  float across = uDist / max(halfWidth, 0.0005);
                  float softEdge = smoothstep(1.0, 0.78, across);
                  float vFade = smoothstep(1.0, 0.08, tRun);
                  float lEnv = softEdge * vFade;

                  // Fine vertical broken-wale columns (7-8 crisp vertical channels)
                  float colPhase = (du - uCenter) / max(ru * 0.145, 0.0018);
                  float waleDivider = pow(abs(cos(colPhase * 3.14159)), 14.0);
                  // Crisp dense horizontal stretched ladder rungs (梯子横丝)
                  float rungPhase = vUv.y * 860.0 + sin(colPhase * 2.0) * 0.35;
                  float rungAA = smoothstep(1.0, 3.2, 1.0 / max(duvF.y * 860.0, 0.001));
                  float rungPattern = smoothstep(0.28, 0.84, 0.5 + 0.5 * sin(rungPhase * 6.28318));
                  float rungs = mix(0.42, rungPattern, 0.35 + 0.65 * rungAA);

                  ladderMask = max(ladderMask, lEnv);
                  ladderRungVis = max(ladderRungVis, lEnv * rungs);
                  ladderWaleLine = max(ladderWaleLine, lEnv * waleDivider);
                }
              }
            }
          }
        }

        if (holeDiscard > 0.5) discard;

        // ------------------------------------------------------------------
        // 2. Physically-Based Beer-Lambert Sheer Hosiery Lighting & Stretch
        // ------------------------------------------------------------------
        vec3 N = normalize(vNormal);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewDir);

        vec3 keyDir = normalize(mix(vec3(-0.22, 0.34, 0.91), vec3(0.86, 0.16, 0.48), uInspectionLight));
        vec3 fillDir = normalize(vec3(0.66, -0.18, 0.73));
        vec3 rimDir = normalize(vec3(-0.78, 0.25, -0.58));

        float NdotV = clamp(abs(dot(N, V)), 0.0, 1.0);
        float NdotL = dot(N, keyDir);
        float denNorm = clamp((uDenier - 8.0) / 52.0, 0.0, 1.0);

        float opticalPath = 1.0 / mix(1.0, max(NdotV, 0.135), 0.90);

        // Anti-aliased micro-knit stitch grid (silky smooth at 1.0x, crisp fine mesh visible at 2.0x-8x!)
        float pxPerWale = 1.0 / max(duvF.x * 360.0, 0.001);
        float knitVis = smoothstep(1.15, 2.8, pxPerWale);
        float wale = sin(vUv.x * 360.0 * 6.28318) * 0.5 + 0.5;
        float course = sin(vUv.y * 540.0 * 6.28318) * 0.5 + 0.5;
        float microKnit = mix(1.0, 0.86 + 0.28 * (wale * 0.52 + course * 0.48), knitVis);

        // Live grab-induced whole-thigh contact thinning & radial stretch filaments!
        float contactThin = 0.0;
        float radialLines = 0.0;
        float preTearShimmer = 0.0;
        if (uGrabActive > 0.01 && uGrabTension > 0.01) {
          float gdu = wrapDU(vUv.x - uGrabUV.x);
          float gdv = vUv.y - uGrabUV.y;
          // Broad horizontal wrap across the entire thigh band at pull height!
          float bandV = exp(-(gdv * gdv) / (2.0 * 0.115 * 0.115));
          float bandU = exp(-(gdu * gdu) / (2.0 * 0.28 * 0.28));
          contactThin = bandV * bandU * uGrabTension * uGrabActive;

          // Crisp radial tension filaments fanning out from the pinched fingertip!
          float radAng = atan(gdv * 2.2, gdu);
          float radDist = length(vec2(gdu * 1.4, gdv * 2.4));
          float rayWave = 0.5 + 0.5 * sin(radAng * 44.0 + radDist * 18.0);
          float rayEnv = exp(-radDist * 4.2) * smoothstep(0.005, 0.035, radDist);
          radialLines = rayWave * rayEnv * uGrabTension * uGrabActive;

          // Subtle micro-snag glimmer right at pinch apex above 72% tension
          float nearApex = exp(-(gdu * gdu / 0.0014 + gdv * gdv / 0.0012));
          preTearShimmer = nearApex * smoothstep(0.68, 0.98, uGrabTension) * uGrabActive;
        }

        // Anisotropic silky longitudinal leg specular (enhanced dual-lobe liquid-silk gloss!)
        vec3 T = normalize(vec3(0.0, 1.0, 0.0) - N * N.y);
        vec3 H = normalize(keyDir + V);
        float TdotH = dot(T, H);
        float aniso = sqrt(max(0.0, 1.0 - TdotH * TdotH));
        float primarySilk = pow(aniso, mix(15.0, 7.0, denNorm)) * pow(max(dot(N, H), 0.0), mix(11.0, 5.5, denNorm));
        // Sharp longitudinal liquid-silk ribbon highlight (crisp specular streak without washing out black!)
        float liquidRibbon = pow(aniso, mix(52.0, 24.0, denNorm)) * pow(max(dot(N, H), 0.0), 42.0) * 0.85 * max(0.0, uGlossBoost - 0.85);
        vec3 H2 = normalize(normalize(vec3(-0.12, 0.15, 0.98)) + V);
        float legCrestSheen = pow(max(dot(N, H2), 0.0), mix(26.0, 12.0, denNorm)) * (0.56 + 0.18 * max(0.0, uGlossBoost - 1.0));
        float silkSpec = primarySilk + legCrestSheen + liquidRibbon;

        // Subtle warm silk shimmer right beneath gentle hover caress
        float caressGlow = 0.0;
        if (uHoverActive > 0.01) {
          float hdu = wrapDU(vUv.x - uHoverUV.x);
          float hdv = vUv.y - uHoverUV.y;
          caressGlow = exp(-(hdu * hdu / 0.0085 + hdv * hdv / 0.0045)) * uHoverActive;
        }

        float sheenShimmer = 0.94 + 0.06 * sin(uSilkLightPhase + vUv.x * 14.0 + vWorldPos.y * 4.5);
        float fresnel = pow(1.0 - NdotV, 2.5);
        float diff = clamp((NdotL + 0.40) / 1.40, 0.0, 1.0);
        float fill = clamp(dot(N, fillDir) * 0.5 + 0.5, 0.0, 1.0);
        float rimGlow = pow(1.0 - NdotV, 2.4) * clamp(dot(N, rimDir) * 0.5 + 0.65, 0.0, 1.0);

        vec3 fiberBase = uFiberTint;

        // Pulling stretches fibers apart both over skin (contactThin) and in open air (vLift)!
        float totalThin = 1.0 / (1.0 + vLift * 5.2 + vStrain * 0.95 + contactThin * 1.15);
        float alpha = 0.0;
        vec3 sheenColor = uSheenTint;

        if (uPatternMode == 0) {
          float kBase = mix(0.19, 1.88, pow(denNorm, 1.24)) * uSheerBoost;
          if (uIvory > 0.5) kBase *= 0.82;
          float k = kBase * totalThin * microKnit;
          alpha = 1.0 - exp(-k * opticalPath);
          // Hyper-translucent airy stretched tent when pulled off the leg into studio air!
          if (vLift > 0.008) {
            float liftFactor = smoothstep(0.010, 0.075, vLift);
            float airyAlpha = mix(0.18, 0.44, denNorm) * (0.72 + 0.55 * fresnel);
            alpha = mix(alpha, airyAlpha, liftFactor * 0.82);
            alpha += radialLines * 0.14 * liftFactor;
          }
          alpha *= 1.0 - preTearShimmer * 0.35;
        } else if (uPatternMode == 1) {
          vec2 puv = vUv * uPatternRepeat;
          float cord = texture2D(uPatternMap, puv).a;
          float sharpCord = smoothstep(0.18, 0.62, cord);
          float sheerVeil = (1.0 - exp(-mix(0.04, 0.30, denNorm) * opticalPath)) * totalThin;
          float cordAlpha = clamp(sharpCord * mix(0.92, 1.0, denNorm), 0.0, 0.98);
          alpha = max(sheerVeil, cordAlpha);
          fiberBase = vec3(0.035, 0.036, 0.042);
          silkSpec *= (0.35 + 0.90 * sharpCord);
        } else if (uPatternMode == 3) {
          // Architectural sheer vertical pinstripe rib (curves organically when stretched!)
          vec2 puv = vUv * uPatternRepeat;
          float rib = texture2D(uPatternMap, puv).a;
          float baseK = mix(0.16, 1.25, pow(denNorm, 1.2)) * totalThin * microKnit;
          float sheerGround = 1.0 - exp(-baseK * opticalPath);
          float ribBoost = rib * mix(0.46, 0.72, denNorm) * totalThin;
          alpha = clamp(sheerGround + ribBoost * (1.0 - sheerGround * 0.55), 0.0, 0.97);
          if (vLift > 0.008) {
            float liftFactor = smoothstep(0.010, 0.075, vLift);
            alpha = mix(alpha, alpha * 0.58 + rib * 0.22, liftFactor * 0.8);
          }
          silkSpec *= (0.65 + 0.75 * rib);
        } else {
          vec2 puv = vUv * uPatternRepeat;
          float laceMask = texture2D(uPatternMap, puv).a;
          float tulle = (1.0 - exp(-mix(0.14, 0.58, denNorm) * opticalPath)) * totalThin;
          float embroid = clamp(laceMask * mix(0.84, 0.98, denNorm), 0.0, 0.96);
          alpha = clamp(max(tulle, embroid * (0.80 + 0.20 * opticalPath * 0.42)), 0.0, 0.97);
          fiberBase = mix(fiberBase * 0.93, vec3(0.975, 0.968, 0.948), laceMask);
          silkSpec *= (0.45 + 0.85 * laceMask);
        }

        // Apply crisp analytical ladder runs (抽丝): sheer open gaps + delicate horizontal rungs & vertical wales!
        if (ladderMask > 0.01) {
          float rungAlpha = mix(alpha * 0.08, alpha * 0.48, ladderRungVis);
          rungAlpha = max(rungAlpha, ladderWaleLine * mix(0.24, 0.50, denNorm));
          alpha = mix(alpha, rungAlpha, ladderMask * 0.95);
          silkSpec += ladderRungVis * 0.08;
        }

        // Delicate translucent rolled nylon seam & ultra-fine bridging filaments
        if (rolledBorder > 0.02) {
          alpha = max(alpha, rolledBorder * mix(0.48, 0.74, denNorm));
          fiberBase = mix(fiberBase, uIvory > 0.5 ? vec3(0.76, 0.74, 0.70) : fiberBase * 0.65, rolledBorder * 0.68);
        }
        if (bridgeStrand > 0.12) {
          alpha = bridgeStrand * mix(0.45, 0.68, denNorm);
          fiberBase = mix(fiberBase * 1.15, vec3(0.92, 0.90, 0.86), uIvory);
        }

        // Consistent moody under-skirt cavity shadow matching skin & T-back
        float underSkirtZone = smoothstep(0.18, 0.40, vWorldPos.y);
        float skirtOpen = clamp(uSkirtLift, 0.0, 1.0);
        float skirtShade = mix(1.0, mix(0.42, 0.72, skirtOpen * 0.85), underSkirtZone);

        vec3 amb = (uAmbColor * 1.14) * mix(1.0, 0.60, uInspectionLight);
        vec3 keyCol = (uKeyColor * 0.95) * mix(0.94, 1.24, uInspectionLight);
        vec3 fillCol = (uRimColor * 0.96) * mix(0.28, 0.12, uInspectionLight);

        vec3 col = fiberBase * (amb + keyCol * diff + fillCol * fill);

        // Silky highlight + crisp radial tension thread glints + hover caress shimmer
        float sheenStrength = mix(0.32, 0.12, denNorm) * (0.85 + 0.45 * uGlossBoost) * mix(1.0, 1.55, uInspectionLight) * sheenShimmer;
        col += sheenColor * silkSpec * sheenStrength * (1.0 + vStrain * 0.85 + caressGlow * 0.65);
        col += sheenColor * caressGlow * 0.14;
        col += sheenColor * radialLines * (0.16 + 0.18 * smoothstep(0.01, 0.08, vLift));
        col += sheenColor * preTearShimmer * 0.22;

        float grazingGlow = fresnel * (1.0 - fresnel * 0.45) * mix(0.24, 0.09, denNorm) * (uIvory > 0.5 ? 1.15 : 0.95) * (0.85 + 0.25 * uGlossBoost);
        col += sheenColor * grazingGlow;
        // Sculptural editorial backlight rim along outer calf & thigh contours
        float flankRim = pow(1.0 - NdotV, 3.0) * smoothstep(0.18, 0.88, abs(N.x)) * (0.16 + 0.28 * uRimBoost) * (1.0 - underSkirtZone * 0.7);
        col += uRimColor * (rimGlow * 0.12 + flankRim);

        if (!gl_FrontFacing) {
          col *= 0.72;
          alpha *= 0.68;
        }

        // Switch smoothly between Seamless Sheer-to-Waist (无痕连裤) vs Stay-Up/Garter Satin Welt!
        if (uSeamlessTop > 0.5) {
          alpha *= smoothstep(0.68, 0.48, vWorldPos.y);
        } else {
          float weltTopY = 0.412;
          float weltBotY = 0.382;
          float weltZone = smoothstep(weltBotY - 0.008, weltBotY + 0.006, vWorldPos.y)
                         * (1.0 - smoothstep(weltTopY - 0.008, weltTopY + 0.004, vWorldPos.y));
          alpha = mix(alpha, clamp(alpha * 1.14 + 0.08, 0.0, 0.90), weltZone * 0.55);
          col += sheenColor * weltZone * 0.035;

          float topCut = 1.0 - smoothstep(weltTopY - 0.012, weltTopY + 0.006, vWorldPos.y);
          alpha *= topCut;
        }
        col *= skirtShade;

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.985));
      }
    `,
  });
}

function createYarnShadowCasterMaterial(stockingUniforms) {
  const tearArr = makeTearUniformArrays();
  return new THREE.ShaderMaterial({
    uniforms: {
      uDenier: stockingUniforms.uDenier,
      uPatternMode: stockingUniforms.uPatternMode,
      uPatternMap: stockingUniforms.uPatternMap,
      uPatternRepeat: stockingUniforms.uPatternRepeat,
      uTearCount: { value: 0 },
      uTearRect: { value: tearArr.rects },
      uTearMeta: { value: tearArr.metas },
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aLift;
      varying vec2 vUv;
      varying float vLift;
      void main() {
        vUv = uv;
        vLift = aLift;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      #define MAX_TEARS 16
      uniform float uDenier;
      uniform int uPatternMode;
      uniform sampler2D uPatternMap;
      uniform vec2 uPatternRepeat;
      uniform int uTearCount;
      uniform vec4 uTearRect[MAX_TEARS];
      uniform vec4 uTearMeta[MAX_TEARS];
      varying vec2 vUv;
      varying float vLift;
      void main() {
        float liftMask = smoothstep(0.012, 0.065, vLift);
        if (liftMask < 0.01) discard;
        for (int i = 0; i < MAX_TEARS; i++) {
          if (i >= uTearCount) break;
          vec4 tr = uTearRect[i];
          if (tr.z <= 0.0001) continue;
          float du = vUv.x - tr.x;
          if (du > 0.5) du -= 1.0;
          if (du < -0.5) du += 1.0;
          float dv = vUv.y - tr.y;
          if (length(vec2(du / tr.z, dv / tr.w)) < 0.95) discard;
        }
        float denNorm = clamp((uDenier - 8.0) / 52.0, 0.0, 1.0);
        float cov = mix(0.28, 0.78, denNorm);
        if (uPatternMode == 1) {
          cov = max(0.14, texture2D(uPatternMap, vUv * uPatternRepeat).a * 0.85);
        } else if (uPatternMode == 2) {
          cov = max(0.22, texture2D(uPatternMap, vUv * uPatternRepeat).a * 0.80);
        }
        cov *= liftMask;
        gl_FragColor = vec4(cov, 0.0, 0.0, cov);
      }
    `,
  });
}

function buildLegStocking(side, wardrobe, sharedUniforms, fabricState) {
  const cols = U_SEGS + 1;
  const rows = V_SEGS + 1;
  const count = cols * rows;

  const restPos = new Float32Array(count * 3);
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const strainAttr = new Float32Array(count);
  const liftAttr = new Float32Array(count);

  const p = new THREE.Vector3();
  let ptr = 0;
  let uvPtr = 0;

  for (let j = 0; j < rows; j++) {
    const v = j / V_SEGS;
    const y = THREE.MathUtils.lerp(Y_TOP, Y_BOT, v);
    for (let i = 0; i < cols; i++) {
      const u = i / U_SEGS;
      const theta = (u - 0.5) * Math.PI * 2;
      evalLegPoint(side, y, theta, p, REST_OFFSET);

      restPos[ptr] = positions[ptr] = p.x;
      restPos[ptr + 1] = positions[ptr + 1] = p.y;
      restPos[ptr + 2] = positions[ptr + 2] = p.z;
      ptr += 3;

      uvs[uvPtr++] = u;
      uvs[uvPtr++] = v;
    }
  }

  const indices = [];
  for (let j = 0; j < V_SEGS; j++) {
    for (let i = 0; i < U_SEGS; i++) {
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

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('aStrain', new THREE.BufferAttribute(strainAttr, 1));
  geometry.setAttribute('aLift', new THREE.BufferAttribute(liftAttr, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  closeSeamNormals(geometry, U_SEGS, V_SEGS);

  const material = createStockingMaterial(side, wardrobe, sharedUniforms, fabricState);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = side < 0 ? 'leftStocking' : 'rightStocking';
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;

  const shadowCasterMat = createYarnShadowCasterMaterial(material.uniforms);
  const shadowScene = new THREE.Scene();
  const shadowCasterMesh = new THREE.Mesh(geometry, shadowCasterMat);
  shadowScene.add(shadowCasterMesh);

  const posedRestPos = new Float32Array(restPos);
  const rowY = new Float32Array(rows);
  const rowCx = new Float32Array(rows);
  const rowCz = new Float32Array(rows);
  const tmpCenter = { cx: 0, cz: 0 };
  for (let j = 0; j < rows; j++) {
    const y = THREE.MathUtils.lerp(Y_TOP, Y_BOT, j / V_SEGS);
    getLegCenterAtY(side, y, tmpCenter);
    rowY[j] = y;
    rowCx[j] = tmpCenter.cx;
    rowCz[j] = tmpCenter.cz;
  }

  return {
    side,
    cols,
    rows,
    count,
    restPos,
    posedRestPos,
    rowY,
    rowCx,
    rowCz,
    positions,
    velocities,
    uvs,
    strainAttr,
    liftAttr,
    geometry,
    material,
    mesh,
    shadowCasterMat,
    shadowScene,
    shadowCasterMesh,
    tears: [],
    dirty: false,
    lastPoseSig: 0,
    maxLift: 0,
  };
}

/**
 * Sample any per-vertex vec3 buffer on a leg mesh at (u, v) via bilinear grid interpolation.
 */
function sampleLegBufferPoint(leg, buf, u, v, out = new THREE.Vector3()) {
  const fu = (((u % 1) + 1) % 1) * U_SEGS;
  const fv = THREE.MathUtils.clamp(v, 0, 1) * V_SEGS;
  const i0 = Math.floor(fu);
  const j0 = Math.floor(fv);
  const i1 = Math.min(U_SEGS, i0 + 1);
  const j1 = Math.min(V_SEGS, j0 + 1);
  const tx = fu - i0;
  const ty = fv - j0;

  const { cols } = leg;
  const idx00 = (j0 * cols + i0) * 3;
  const idx10 = (j0 * cols + i1) * 3;
  const idx01 = (j1 * cols + i0) * 3;
  const idx11 = (j1 * cols + i1) * 3;

  const w00 = (1 - tx) * (1 - ty);
  const w10 = tx * (1 - ty);
  const w01 = (1 - tx) * ty;
  const w11 = tx * ty;

  return out.set(
    buf[idx00] * w00 + buf[idx10] * w10 + buf[idx01] * w01 + buf[idx11] * w11,
    buf[idx00 + 1] * w00 + buf[idx10 + 1] * w10 + buf[idx01 + 1] * w01 + buf[idx11 + 1] * w11,
    buf[idx00 + 2] * w00 + buf[idx10 + 2] * w10 + buf[idx01 + 2] * w01 + buf[idx11 + 2] * w11
  );
}

/**
 * Sample the exact live deformed 3D position on a leg's cloth mesh at (u, v)
 * via bilinear grid interpolation — guarantees 0.0px gap between fingertips & cloth apex!
 */
function sampleLiveClothPoint(leg, u, v, out = new THREE.Vector3()) {
  return sampleLegBufferPoint(leg, leg.positions, u, v, out);
}

export function createStockings(renderer, wardrobe, sharedUniforms, fabricState) {
  const group = new THREE.Group();
  group.name = 'stockingsGroup';

  const left = buildLegStocking(-1, wardrobe, sharedUniforms, fabricState);
  const right = buildLegStocking(+1, wardrobe, sharedUniforms, fabricState);
  const legs = [left, right];
  group.add(left.mesh, right.mesh);

  const rtOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
  };
  const shadowTargetL = new THREE.WebGLRenderTarget(512, 512, rtOpts);
  const shadowTargetR = new THREE.WebGLRenderTarget(512, 512, rtOpts);
  sharedUniforms.yarnShadowMapL.value = shadowTargetL.texture;
  sharedUniforms.yarnShadowMapR.value = shadowTargetR.texture;

  const shadowCam = new THREE.OrthographicCamera(-1.25, 1.25, 0.95, -1.75, 0.1, 12);
  const shadowFocus = new THREE.Vector3(0, -0.35, 0);
  const shadowDir = new THREE.Vector3();

  const undoStack = [];
  let tearCounter = 0;

  function snapshotTears() {
    return legs.map((l) => l.tears.filter((t) => !t.closing).map((t) => ({ ...t })));
  }

  function totalTears() {
    let n = 0;
    for (const l of legs) {
      for (const t of l.tears) {
        if (!t.closing) n++;
      }
    }
    return n;
  }

  function applyFabricStyle() {
    const item = wardrobe.stockings[fabricState.color] || wardrobe.stockings[0];
    for (const leg of legs) {
      const u = leg.material.uniforms;
      u.uIvory.value = item.ivory;
      u.uPatternMode.value = item.pattern;
      u.uDenier.value = fabricState.denier;
      u.uGlossBoost.value = item.gloss ?? 1.0;
      u.uSheerBoost.value = item.sheerBoost ?? 1.0;
      u.uSeamlessTop.value = fabricState.accessory === 'seamless' ? 1.0 : 0.0;
      if (item.tint) u.uFiberTint.value.set(item.tint[0], item.tint[1], item.tint[2]);
      if (item.sheen) u.uSheenTint.value.set(item.sheen[0], item.sheen[1], item.sheen[2]);
      if (item.map) {
        u.uPatternMap.value = item.map;
        u.uPatternRepeat.value.set(item.repeat[0], item.repeat[1]);
      }
    }
  }

  const hover = {
    active: false,
    leg: null,
    u: 0.5,
    v: 0.35,
    intensity: 0,
    speed: 0,
  };

  function setHover(leg, uv, speed = 0) {
    if (!leg || !uv) {
      hover.active = false;
      hover.speed = 0;
      return;
    }
    hover.active = true;
    hover.leg = leg;
    hover.u = uv.x;
    hover.v = uv.y;
    hover.speed = Math.min(1, speed);
  }

  const grab = {
    active: false,
    pinned: false,
    leg: null,
    u: 0.5,
    v: 0.24,
    anchorLocal: new THREE.Vector3(),
    targetLocal: new THREE.Vector3(),
    pullLocal: new THREE.Vector3(),
    prevPullLocal: new THREE.Vector3(),
    pullSpeed: 0,
    tension: 0,
    tearCooldown: 0,
    nearExistingTear: null,
  };

  function maxStretchDist() {
    const eNorm = (fabricState.elastic - 20) / 75;
    const dNorm = (fabricState.denier - 8) / 52;
    // Calibrated so every spot (thigh, inner thigh, knee, calf) reliably stretches taut & tears cleanly!
    return 0.21 + eNorm * 0.22 + dNorm * 0.05;
  }

  function startGrab(leg, uv, localPoint) {
    grab.active = true;
    grab.pinned = false;
    grab.leg = leg;
    grab.u = uv.x;
    grab.v = uv.y;
    grab.anchorLocal.copy(localPoint);
    grab.targetLocal.copy(localPoint);
    grab.pullLocal.set(0, 0, 0);
    grab.prevPullLocal.set(0, 0, 0);
    grab.pullSpeed = 0;
    grab.tension = 0;
    grab.tearCooldown = 0;

    // Only peel/widen an existing tear if grabbing right along its actual open rim AND it can still grow!
    // Otherwise create a brand-new tear right at the grabbed spot (fixes dead/un-tearable zones!).
    grab.nearExistingTear = null;
    let bestDist = Infinity;
    for (const t of leg.tears) {
      if (t.closing) continue;
      if (t.ru >= 0.185 && t.rv >= 0.205) continue;
      const du = wrapDeltaU(uv.x - t.u);
      const dv = uv.y - t.v;
      const normDist = Math.hypot(du / Math.max(t.ru * 1.35, 0.042), dv / Math.max(t.rv * 1.35, 0.048));
      if (normDist < 1.25 && normDist < bestDist) {
        bestDist = normDist;
        grab.nearExistingTear = t;
      }
    }
  }

  function updateGrabTarget(localTarget) {
    if (!grab.active) return;
    grab.targetLocal.copy(localTarget);
  }

  function releaseGrab() {
    grab.active = false;
    grab.pinned = false;
    grab.pullLocal.set(0, 0, 0);
    grab.prevPullLocal.set(0, 0, 0);
    grab.pullSpeed = 0;
    grab.nearExistingTear = null;
  }

  function setPinned(flag) {
    if (!grab.active) return false;
    grab.pinned = flag;
    return grab.pinned;
  }

  function triggerTear(onTearCallback) {
    const leg = grab.leg;
    if (!leg) return false;

    undoStack.push(snapshotTears());
    if (undoStack.length > 24) undoStack.shift();

    const denNorm = (fabricState.denier - 8) / 52;
    const seed = ++tearCounter * 3.17 + grab.u * 19.3 + grab.v * 11.7;

    // Directional & viscoelastic pull physics: pulling up/down biases ladder direction; fast yanks widen tear!
    const pullMag = Math.max(grab.pullLocal.length(), 1e-4);
    const dirY = grab.pullLocal.y / pullMag; // +1 pulling up, -1 pulling down
    const horizRatio = Math.hypot(grab.pullLocal.x, grab.pullLocal.z) / pullMag;
    const yankBoost = THREE.MathUtils.clamp(grab.pullSpeed * 0.08, 0, 0.28);

    if (grab.nearExistingTear && (grab.nearExistingTear.ru < 0.185 || grab.nearExistingTear.rv < 0.205)) {
      // Peel & enlarge existing tear along actual pull direction + extend vertical spindle ladder run!
      const t = grab.nearExistingTear;
      t.ru = Math.min(0.19, t.ru + (0.022 + 0.012 * horizRatio) * (1 + yankBoost));
      t.rv = Math.min(0.21, t.rv + (0.024 + 0.014 * Math.abs(dirY)) * (1 + yankBoost));
      t.upLen = Math.min(0.34, t.upLen + 0.045 * (1.0 + Math.max(0, dirY) * 0.75));
      t.downLen = Math.min(0.42, t.downLen + 0.055 * (1.0 + Math.max(0, -dirY) * 0.75));
      t.openProg = 0.45; // crisp recoil pop
    } else {
      // Create crisp vertical-oval tear + unified tapering spindle ladder run right where user pulled!
      if (leg.tears.length >= MAX_TEARS) {
        // Evict oldest tear cleanly so tearing NEVER silently fails!
        leg.tears.shift();
      }
      const ru = (0.036 + (1 - denNorm) * 0.014 + horizRatio * 0.008) * (1 + yankBoost * 0.65);
      const rv = (0.044 + (1 - denNorm) * 0.016 + Math.abs(dirY) * 0.010) * (1 + yankBoost * 0.55);
      const upLen = (0.092 + (1 - denNorm) * 0.082) * (1.0 + Math.max(0, dirY) * 0.55);
      const downLen = (0.132 + (1 - denNorm) * 0.118) * (1.0 + Math.max(0, -dirY) * 0.55);

      leg.tears.push({
        u: grab.u,
        v: grab.v,
        ru,
        rv,
        upLen,
        downLen,
        seed,
        openProg: 0.02,
      });
    }

    syncTearUniforms(leg);

    // Elastic recoil burst across surrounding cloth vertices
    const { count, uvs, velocities } = leg;
    for (let idx = 0; idx < count; idx++) {
      const du = wrapDeltaU(uvs[idx * 2] - grab.u);
      const dv = uvs[idx * 2 + 1] - grab.v;
      const d = Math.hypot(du * 1.6, dv * 2.4);
      if (d < 0.24) {
        const impulse = (1.0 - d / 0.24) * 1.45;
        velocities[idx * 3] -= grab.pullLocal.x * impulse;
        velocities[idx * 3 + 1] -= grab.pullLocal.y * impulse;
        velocities[idx * 3 + 2] -= grab.pullLocal.z * impulse;
      }
    }

    grab.tearCooldown = 0.48;
    if (!grab.pinned) {
      releaseGrab();
    }

    if (onTearCallback) onTearCallback(totalTears());
    return true;
  }

  function undoLastTear() {
    if (undoStack.length === 0) return false;
    const prev = undoStack.pop();
    left.tears = prev[0];
    right.tears = prev[1];
    syncTearUniforms(left);
    syncTearUniforms(right);
    return true;
  }

  function repairAll() {
    if (totalTears() === 0 && undoStack.length === 0) return false;
    // Animate all open tears smoothly zipping/knitting closed instead of abrupt pop!
    for (const leg of legs) {
      for (const t of leg.tears) {
        t.closing = true;
      }
    }
    undoStack.length = 0;
    return true;
  }

  const _tmpP = new THREE.Vector3();
  const _poseRow = { dx: 0, dy: 0, dz: 0, twist: 0 };

  function calcPoseSig(pose) {
    if (!pose) return 0;
    return (
      Math.round(pose.hipSwingX * 1e5) * 1.13 +
      Math.round(pose.kneeBendX * 1e5) * 2.71 +
      Math.round(pose.kneeFlexZ * 1e5) * 4.37 +
      Math.round(pose.calfShiftX * 1e5) * 6.19 +
      Math.round(pose.twistY * 1e5) * 8.93
    );
  }

  function syncLegPosedRest(leg, pose) {
    const sig = calcPoseSig(pose);
    if (sig === leg.lastPoseSig) return false;
    leg.lastPoseSig = sig;

    const { side, rows, cols, restPos, posedRestPos, positions, rowY, rowCx, rowCz } = leg;
    for (let j = 0; j < rows; j++) {
      evalLegPoseAtY(side, rowY[j], pose, _poseRow);
      const cx = rowCx[j];
      const cz = rowCz[j];
      const c = Math.cos(_poseRow.twist);
      const s = Math.sin(_poseRow.twist);
      const dx = _poseRow.dx;
      const dy = _poseRow.dy;
      const dz = _poseRow.dz;

      const rowOff = j * cols;
      for (let i = 0; i < cols; i++) {
        const p3 = (rowOff + i) * 3;
        const rx = restPos[p3] - cx;
        const rz = restPos[p3 + 2] - cz;
        const nx = cx + rx * c + rz * s + dx;
        const ny = restPos[p3 + 1] + dy;
        const nz = cz - rx * s + rz * c + dz;

        // Carry live bent-leg reference delta onto cloth positions so un-pulled fabric
        // stays locked flush on the bending skin with ZERO lag or clipping!
        positions[p3] += nx - posedRestPos[p3];
        positions[p3 + 1] += ny - posedRestPos[p3 + 1];
        positions[p3 + 2] += nz - posedRestPos[p3 + 2];

        posedRestPos[p3] = nx;
        posedRestPos[p3 + 1] = ny;
        posedRestPos[p3 + 2] = nz;
      }
    }
    return true;
  }

  function update(dt, onTearCallback, legPoses = null) {
    const step = Math.min(dt, 0.032);
    if (grab.tearCooldown > 0) grab.tearCooldown = Math.max(0, grab.tearCooldown - step);

    // 1. Sync bent-leg reference meshes first so cloth & grab anchor track the bending leg seamlessly
    const poseDirty = [false, false];
    for (let k = 0; k < legs.length; k++) {
      const leg = legs[k];
      const pose = legPoses ? (leg.side < 0 ? legPoses.left : legPoses.right) : null;
      poseDirty[k] = syncLegPosedRest(leg, pose);
    }

    // Smoothly animate tear opening (180ms) AND self-healing stitch-close (280ms)
    for (const leg of legs) {
      let animDirty = false;
      for (let i = leg.tears.length - 1; i >= 0; i--) {
        const t = leg.tears[i];
        if (t.closing) {
          t.openProg = Math.max(0, t.openProg - step * 3.8);
          animDirty = true;
          if (t.openProg <= 0.005) {
            leg.tears.splice(i, 1);
          }
        } else if (t.openProg < 1.0) {
          t.openProg = Math.min(1.0, t.openProg + step * 5.8);
          animDirty = true;
        }
      }
      if (animDirty) syncTearUniforms(leg);
    }

    const eNorm = (fabricState.elastic - 20) / 75;
    const maxDist = maxStretchDist();
    // Crisp high-responsiveness spring so cloth follows fingertips tightly!
    const stiffness = THREE.MathUtils.lerp(240, 145, eNorm);
    const damping = THREE.MathUtils.lerp(23.0, 16.0, eNorm);

    let activeTension = 0;

    if (grab.active && grab.leg) {
      // Anchor follows the live bent-leg skin point so tension reflects true cloth stretch!
      sampleLegBufferPoint(grab.leg, grab.leg.posedRestPos, grab.u, grab.v, grab.anchorLocal);
      grab.prevPullLocal.copy(grab.pullLocal);
      grab.pullLocal.subVectors(grab.targetLocal, grab.anchorLocal);
      const rawLen = grab.pullLocal.length();
      const instSpeed = grab.pullLocal.distanceTo(grab.prevPullLocal) / Math.max(step, 0.004);
      grab.pullSpeed += (instSpeed - grab.pullSpeed) * Math.min(1, step * 12);

      // Viscoelastic nylon polymer physics: rapid sharp yanks snap slightly earlier (~13%),
      // and peeling an already-compromised tear rim snaps at 74% threshold!
      const speedFactor = 1.0 - THREE.MathUtils.clamp(grab.pullSpeed * 0.045, 0, 0.13);
      const effectiveMax = (grab.nearExistingTear ? maxDist * 0.74 : maxDist) * speedFactor;
      activeTension = THREE.MathUtils.clamp(rawLen / effectiveMax, 0, 1.08);
      grab.tension = Math.min(1, activeTension);

      if (rawLen > effectiveMax * 1.03) {
        grab.pullLocal.multiplyScalar((effectiveMax * 1.03) / rawLen);
      }

      if (activeTension >= 0.99 && !grab.pinned && grab.tearCooldown <= 0) {
        triggerTear(onTearCallback);
      }
    } else {
      grab.tension += (0 - grab.tension) * Math.min(1, step * 14);
    }

    let globalMaxLift = 0;

    for (let k = 0; k < legs.length; k++) {
      const leg = legs[k];
      const pose = legPoses ? (leg.side < 0 ? legPoses.left : legPoses.right) : null;
      const isGrabbedLeg = grab.active && grab.leg === leg;
      const isHoveredLeg = !grab.active && hover.active && hover.leg === leg;
      const uMat = leg.material.uniforms;
      uMat.uGrabActive.value += ((isGrabbedLeg ? 1.0 : 0.0) - uMat.uGrabActive.value) * Math.min(1, step * 16);
      uMat.uHoverActive.value += ((isHoveredLeg ? 1.0 : 0.0) - uMat.uHoverActive.value) * Math.min(1, step * 10);
      if (isHoveredLeg) {
        uMat.uHoverUV.value.set(hover.u, hover.v);
      }
      if (isGrabbedLeg) {
        uMat.uGrabUV.value.set(grab.u, grab.v);
        uMat.uGrabTension.value = grab.tension;
      } else {
        uMat.uGrabTension.value *= Math.max(0, 1 - step * 12);
      }

      const { cols, rows, count, posedRestPos, positions, velocities, uvs, strainAttr, liftAttr } = leg;

      // Crisp pointed conical sheer tent silhouette matching orig_stretch_high.png!
      const sigmaU = 0.088 + eNorm * 0.036;
      const sigmaV = 0.052 + eNorm * 0.022;
      const pullMag = isGrabbedLeg ? grab.pullLocal.length() : 0;

      const legMoved = isGrabbedLeg || leg.dirty || poseDirty[k];
      let maxVelSq = 0;
      let legMaxLift = 0;

      if (legMoved) {
        for (let idx = 0; idx < count; idx++) {
          const p3 = idx * 3;
          const u = uvs[idx * 2];
          const v = uvs[idx * 2 + 1];

          let tx = posedRestPos[p3];
          let ty = posedRestPos[p3 + 1];
          let tz = posedRestPos[p3 + 2];
          let localStrain = 0;

          if (isGrabbedLeg && pullMag > 1e-5) {
            const du = wrapDeltaU(u - grab.u);
            const dv = v - grab.v;
            const d2 = (du * du) / (2 * sigmaU * sigmaU) + (dv * dv) / (2 * sigmaV * sigmaV);
            if (d2 < 9.5) {
              const dist = Math.sqrt(d2);
              // Sharp catenary/conical tent profile peaking cleanly right between pinched fingertips!
              const sharpApex = Math.exp(-dist * 2.15);
              const catenary = Math.exp(-dist * 1.15);
              const w = sharpApex * 0.56 + catenary * 0.44;

              tx += grab.pullLocal.x * w;
              ty += grab.pullLocal.y * w;
              tz += grab.pullLocal.z * w;

              // Subtle inward catenary gather above & below pinch axis
              const gather = Math.exp(-d2 * 1.4) * pullMag * 0.14;
              ty -= Math.sign(dv) * Math.min(Math.abs(dv), 0.065) * gather * 2.1;

              localStrain = grab.tension * (sharpApex * 0.85 + catenary * 0.40);
            }
          }

          const ax = (tx - positions[p3]) * stiffness - velocities[p3] * damping;
          const ay = (ty - positions[p3 + 1]) * stiffness - velocities[p3 + 1] * damping;
          const az = (tz - positions[p3 + 2]) * stiffness - velocities[p3 + 2] * damping;

          velocities[p3] += ax * step;
          velocities[p3 + 1] += ay * step;
          velocities[p3 + 2] += az * step;

          _tmpP.set(
            positions[p3] + velocities[p3] * step,
            positions[p3 + 1] + velocities[p3 + 1] * step,
            positions[p3 + 2] + velocities[p3 + 2] * step
          );

          if (projectOutsideLeg(leg.side, _tmpP, 0.0042, pose)) {
            velocities[p3] *= 0.65;
            velocities[p3 + 2] *= 0.65;
          }

          positions[p3] = _tmpP.x;
          positions[p3 + 1] = _tmpP.y;
          positions[p3 + 2] = _tmpP.z;

          const lift = Math.hypot(
            _tmpP.x - posedRestPos[p3],
            _tmpP.y - posedRestPos[p3 + 1],
            _tmpP.z - posedRestPos[p3 + 2]
          );
          liftAttr[idx] = lift;
          strainAttr[idx] = Math.max(localStrain, Math.min(1.25, lift * 2.6));

          if (lift > legMaxLift) legMaxLift = lift;
          const vsq =
            velocities[p3] * velocities[p3] +
            velocities[p3 + 1] * velocities[p3 + 1] +
            velocities[p3 + 2] * velocities[p3 + 2];
          if (vsq > maxVelSq) maxVelSq = vsq;
        }

        for (let j = 0; j < rows; j++) {
          const i0 = j * cols;
          const i1 = i0 + U_SEGS;
          positions[i1 * 3] = positions[i0 * 3];
          positions[i1 * 3 + 1] = positions[i0 * 3 + 1];
          positions[i1 * 3 + 2] = positions[i0 * 3 + 2];
          strainAttr[i1] = strainAttr[i0];
          liftAttr[i1] = liftAttr[i0];
        }

        leg.geometry.attributes.position.needsUpdate = true;
        leg.geometry.attributes.aStrain.needsUpdate = true;
        leg.geometry.attributes.aLift.needsUpdate = true;
        leg.geometry.computeVertexNormals();
        closeSeamNormals(leg.geometry, U_SEGS, V_SEGS);

        leg.maxLift = legMaxLift;
        leg.dirty = isGrabbedLeg || maxVelSq > 1e-6 || legMaxLift > 0.0025;
      }

      if (leg.maxLift > globalMaxLift) globalMaxLift = leg.maxLift;
    }

    sharedUniforms.yarnShadowActive.value = THREE.MathUtils.clamp(globalMaxLift * 12.0, 0, 1);
  }

  function renderYarnShadows(bodyMatrixWorld) {
    if (sharedUniforms.yarnShadowActive.value < 0.01) return;

    const insp = sharedUniforms.inspectionLight.value;
    shadowDir
      .set(
        THREE.MathUtils.lerp(-0.22, 0.86, insp),
        THREE.MathUtils.lerp(0.34, 0.16, insp),
        THREE.MathUtils.lerp(0.91, 0.48, insp)
      )
      .normalize();

    shadowCam.position.copy(shadowFocus).addScaledVector(shadowDir, 4.5);
    shadowCam.lookAt(shadowFocus);
    shadowCam.updateMatrixWorld();
    sharedUniforms.yarnShadowMatrix.value.multiplyMatrices(
      shadowCam.projectionMatrix,
      shadowCam.matrixWorldInverse
    );

    const prevTarget = renderer.getRenderTarget();
    const prevClearColor = renderer.getClearColor(new THREE.Color());
    const prevClearAlpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);

    left.shadowCasterMesh.matrixAutoUpdate = false;
    left.shadowCasterMesh.matrixWorld.copy(bodyMatrixWorld);
    right.shadowCasterMesh.matrixAutoUpdate = false;
    right.shadowCasterMesh.matrixWorld.copy(bodyMatrixWorld);

    renderer.setRenderTarget(shadowTargetL);
    renderer.clear();
    renderer.render(left.shadowScene, shadowCam);

    renderer.setRenderTarget(shadowTargetR);
    renderer.clear();
    renderer.render(right.shadowScene, shadowCam);

    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClearColor, prevClearAlpha);
  }

  function getDefaultHintLocal(out = new THREE.Vector3()) {
    return evalLegPoint(+1, -0.105, 0.66, out, REST_OFFSET);
  }

  function getDefaultHintUV() {
    const u = 0.5 + 0.66 / (Math.PI * 2);
    const v = (Y_TOP - -0.105) / (Y_TOP - Y_BOT);
    return new THREE.Vector2(u, v);
  }

  const _liveApexLocal = new THREE.Vector3();

  /**
   * Returns live world-space hand pinch target welded directly to the ACTUAL
   * deformed cloth vertex at (grab.u, grab.v) — mathematically zero gap!
   */
  function getGrabHandInfo(bodyGroup) {
    if (!grab.active || !grab.leg) return null;
    sampleLiveClothPoint(grab.leg, grab.u, grab.v, _liveApexLocal);
    const tipWorld = _liveApexLocal.clone().applyMatrix4(bodyGroup.matrixWorld);
    const pullDirLocal = grab.pullLocal.clone();
    if (pullDirLocal.lengthSq() < 1e-4) {
      pullDirLocal.set(grab.leg.side * 0.90, -0.04, 0.35);
    }
    const pullDirWorld = pullDirLocal.normalize().transformDirection(bodyGroup.matrixWorld);
    return {
      tipWorld,
      pullDirWorld,
      side: grab.leg.side,
    };
  }

  /**
   * Gentle physical coupling: pulling thigh stocking outward subtly flares & lifts nearby skirt pleats!
   */
  function getSkirtCoupling() {
    if (!grab.active || !grab.leg || grab.v > 0.48) return null;
    const proximity = THREE.MathUtils.smoothstep(0.48 - grab.v, 0, 0.36);
    const pullMag = grab.pullLocal.length();
    if (pullMag < 0.015 || proximity < 0.01) return null;
    const theta = Math.atan2(_liveApexLocal.x, _liveApexLocal.z);
    return {
      theta,
      flare: Math.min(0.24, pullMag * 0.56 * proximity),
      lift: Math.min(0.11, pullMag * 0.25 * proximity),
      sway: THREE.MathUtils.clamp(grab.pullLocal.x * 0.28 * proximity, -0.14, 0.14),
    };
  }

  function rebuildForLegShape() {
    if (grab.active) releaseGrab();
    const p = new THREE.Vector3();
    const tmpCenter = { cx: 0, cz: 0 };

    for (const leg of legs) {
      const { side, rows, cols, restPos, posedRestPos, positions, velocities, rowY, rowCx, rowCz } = leg;
      let ptr = 0;
      for (let j = 0; j < rows; j++) {
        const y = THREE.MathUtils.lerp(Y_TOP, Y_BOT, j / V_SEGS);
        rowY[j] = y;
        getLegCenterAtY(side, y, tmpCenter);
        rowCx[j] = tmpCenter.cx;
        rowCz[j] = tmpCenter.cz;

        for (let i = 0; i < cols; i++) {
          const u = i / U_SEGS;
          const theta = (u - 0.5) * Math.PI * 2;
          evalLegPoint(side, y, theta, p, REST_OFFSET);

          restPos[ptr] = posedRestPos[ptr] = positions[ptr] = p.x;
          restPos[ptr + 1] = posedRestPos[ptr + 1] = positions[ptr + 1] = p.y;
          restPos[ptr + 2] = posedRestPos[ptr + 2] = positions[ptr + 2] = p.z;
          velocities[ptr] = velocities[ptr + 1] = velocities[ptr + 2] = 0;
          ptr += 3;
        }
      }

      leg.geometry.attributes.position.needsUpdate = true;
      leg.geometry.computeVertexNormals();
      closeSeamNormals(leg.geometry, U_SEGS, V_SEGS);
      leg.geometry.computeBoundingSphere();
      leg.geometry.computeBoundingBox();
      leg.lastPoseSig = NaN;
      leg.dirty = false;
      leg.maxLift = 0;
    }
  }

  applyFabricStyle();

  return {
    group,
    legs,
    left,
    right,
    grab,
    hover,
    setHover,
    applyFabricStyle,
    rebuildForLegShape,
    startGrab,
    updateGrabTarget,
    releaseGrab,
    setPinned,
    undoLastTear,
    repairAll,
    totalTears,
    canUndo: () => undoStack.length > 0,
    update,
    renderYarnShadows,
    getDefaultHintLocal,
    getDefaultHintUV,
    getGrabHandInfo,
    getSkirtCoupling,
  };
}
