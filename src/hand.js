import * as THREE from 'three';

/**
 * Tailored matte-ivory archivist cotton glove modeled to match the original
 * Filament O-pinch silhouette:
 * - Local origin (0, 0, 0) is the EXACT pinch contact point between thumb tip
 *   and index fingertip, welded directly to the live cloth apex vertex (zero gap!).
 * - Delicate stitched dorsal ribs on the back of the hand + hollow cuff rim.
 */
export function createGlovedHand() {
  const group = new THREE.Group();
  group.name = 'glovedHand';
  group.visible = false;

  const uOpacity = { value: 0 };
  const uPinned = { value: 0 };

  const gloveMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity, uPinned },
    transparent: true,
    depthWrite: true,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uPinned;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(vec3(-0.22, 0.58, 0.78));
        vec3 L2 = normalize(vec3(0.6, -0.3, 0.72));
        float diff = clamp((dot(N, L) + 0.36) / 1.36, 0.0, 1.0);
        float fill = clamp(dot(N, L2) * 0.5 + 0.5, 0.0, 1.0);
        float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.3);
        vec3 ivory = mix(vec3(0.91, 0.895, 0.845), vec3(0.94, 0.91, 0.81), uPinned * 0.35);
        vec3 col = ivory * (0.34 + 0.64 * diff + 0.16 * fill) + vec3(0.98, 0.96, 0.92) * fresnel * 0.14;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });

  const ribMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity },
    transparent: true,
    depthWrite: true,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vNormal;
      void main() {
        float d = clamp(dot(normalize(vNormal), normalize(vec3(-0.2, 0.5, 0.8))) * 0.5 + 0.5, 0.0, 1.0);
        gl_FragColor = vec4(vec3(0.56, 0.54, 0.49) * (0.55 + 0.45 * d), uOpacity * 0.92);
      }
    `,
  });

  const cuffInteriorMat = new THREE.MeshBasicMaterial({
    color: 0x262928,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });

  const handRig = new THREE.Group();
  group.add(handRig);

  // Build smooth curved finger tube from explicit 3D control points
  function makeCurvedTube(points, radius, mat = gloveMat, segs = 22) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, segs, radius, 12, false);
    const mesh = new THREE.Mesh(geo, mat);
    // Rounded hemispherical fingertip caps
    const cap0 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.96, 12, 10), mat);
    cap0.position.copy(curve.getPoint(0));
    const cap1 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.92, 12, 10), mat);
    cap1.position.copy(curve.getPoint(1));
    const g = new THREE.Group();
    g.add(mesh, cap0, cap1);
    return g;
  }

  // Exact O-pinch geometry:
  // Pinch contact apex sits right at (0, 0, 0)!
  // Upper index finger arches gracefully from palm (0.14, 0.036, 0) up-over-down to (0.004, 0.011, 0)
  const indexFinger = makeCurvedTube(
    [
      [0.145, 0.036, 0.002],
      [0.095, 0.058, 0.004],
      [0.044, 0.046, 0.002],
      [0.006, 0.011, 0.0],
    ],
    0.0155
  );
  handRig.add(indexFinger);

  // Lower thumb curves gracefully from palm (0.138, -0.028, 0.014) down-under-up to (0.004, -0.011, 0.002)
  const thumbFinger = makeCurvedTube(
    [
      [0.140, -0.026, 0.014],
      [0.092, -0.048, 0.016],
      [0.042, -0.040, 0.009],
      [0.006, -0.011, 0.002],
    ],
    0.017
  );
  handRig.add(thumbFinger);

  // Gracefully curled middle, ring & pinky fingers tucked along palm side
  const middleFinger = makeCurvedTube(
    [
      [0.155, 0.022, 0.024],
      [0.105, 0.034, 0.036],
      [0.068, 0.004, 0.034],
      [0.088, -0.016, 0.022],
    ],
    0.0145
  );
  handRig.add(middleFinger);

  const ringFinger = makeCurvedTube(
    [
      [0.162, 0.004, 0.038],
      [0.118, 0.008, 0.048],
      [0.086, -0.016, 0.044],
      [0.104, -0.028, 0.030],
    ],
    0.0135
  );
  handRig.add(ringFinger);

  const pinkyFinger = makeCurvedTube(
    [
      [0.168, -0.014, 0.048],
      [0.132, -0.016, 0.056],
      [0.106, -0.032, 0.050],
    ],
    0.012
  );
  handRig.add(pinkyFinger);

  // Sculpted glove palm
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.064, 24, 18), gloveMat);
  palm.scale.set(1.22, 0.72, 0.86);
  palm.position.set(0.175, 0.002, 0.018);
  handRig.add(palm);

  // Three signature dorsal stitched glove ribs on the back of the glove
  for (const offset of [-0.016, 0, 0.016]) {
    const rib = makeCurvedTube(
      [
        [0.150, 0.026 + offset * 0.45, -0.028 + offset * 0.15],
        [0.182, 0.024 + offset * 0.45, -0.031 + offset * 0.15],
        [0.214, 0.018 + offset * 0.45, -0.026 + offset * 0.15],
      ],
      0.0026,
      ribMat,
      10
    );
    handRig.add(rib);
  }

  // Tailored short wrist cuff with rolled ivory rim + recessed dark cuff opening (matches reference!)
  const cuffOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.050, 0.072, 24, 1, true), gloveMat);
  cuffOuter.rotation.z = -Math.PI * 0.5;
  cuffOuter.position.set(0.246, -0.004, 0.018);
  handRig.add(cuffOuter);

  const cuffRim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0055, 10, 28), gloveMat);
  cuffRim.rotation.y = Math.PI * 0.5;
  cuffRim.position.set(0.281, -0.004, 0.018);
  handRig.add(cuffRim);

  const cuffHole = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), cuffInteriorMat);
  cuffHole.rotation.y = Math.PI * 0.5;
  cuffHole.position.set(0.279, -0.004, 0.018);
  handRig.add(cuffHole);

  let alpha = 0;
  const currentPos = new THREE.Vector3();
  const targetQuat = new THREE.Quaternion();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _mat = new THREE.Matrix4();
  const _xAxis = new THREE.Vector3();
  const _yAxis = new THREE.Vector3();
  const _zAxis = new THREE.Vector3();

  function update(dt, grabInfo, tension, pinned) {
    const active = !!grabInfo;
    const targetAlpha = active ? 1.0 : 0.0;
    const rate = active ? 22.0 : 14.0;
    alpha += (targetAlpha - alpha) * Math.min(1, dt * rate);

    if (alpha < 0.01) {
      group.visible = false;
      return;
    }

    group.visible = true;
    uOpacity.value = alpha * 0.98;
    uPinned.value = pinned ? 1.0 : 0.0;
    cuffInteriorMat.opacity = alpha * 0.95;

    if (grabInfo) {
      const { tipWorld, pullDirWorld, side } = grabInfo;
      // Weld directly to the live cloth apex vertex with near-zero lag!
      if (alpha < 0.25) {
        currentPos.copy(tipWorld);
      } else {
        currentPos.lerp(tipWorld, Math.min(1, dt * 45));
      }
      group.position.copy(currentPos);

      _dir.copy(pullDirWorld);
      if (_dir.lengthSq() < 1e-5) {
        _dir.set(side >= 0 ? 1 : -1, -0.06, 0.25);
      }
      _dir.normalize();

      _xAxis.copy(_dir);
      _zAxis.crossVectors(_xAxis, _up);
      if (_zAxis.lengthSq() < 1e-4) _zAxis.set(0, 0, 1);
      _zAxis.normalize();
      _yAxis.crossVectors(_zAxis, _xAxis).normalize();

      _mat.makeBasis(_xAxis, _yAxis, _zAxis);
      targetQuat.setFromRotationMatrix(_mat);
      group.quaternion.slerp(targetQuat, Math.min(1, dt * 24));

      const s = 1.05;
      handRig.scale.set(s, s, side < 0 ? -s : s);

      // Subtle tactile pinch compression + imminent-rupture micro-shudder (> 84% tension!)
      const squeeze = THREE.MathUtils.clamp(tension, 0, 1);
      indexFinger.position.y = -squeeze * 0.0045;
      thumbFinger.position.y = squeeze * 0.0045;

      if (!pinned && squeeze > 0.84) {
        const tremor = (squeeze - 0.84) / 0.16;
        const tNow = performance.now() * 0.065;
        group.position.x += Math.sin(tNow * 1.9) * tremor * 0.0042;
        group.position.y += Math.cos(tNow * 2.3) * tremor * 0.0032;
      }
    }
  }

  return { group, update };
}
