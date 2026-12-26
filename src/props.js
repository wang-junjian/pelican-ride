import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ink = 0x122842;
const white = 0xfffef1;
const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
const halfPi = Math.PI / 2;

// Model in the rider's view (right, up, towards rider), then bake to world axes.
function assembly(name) {
  const pieces = [];
  function add(geometry, color, x, y, z) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    g.translate(x, y, z);
    const c = new THREE.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pieces.push(g);
  }
  function oval(color, x, y, z, rx, ry, rz, tilt = 0, n = 12) {
    const g = new THREE.SphereGeometry(1, n, Math.max(6, n / 2));
    add(g.scale(rx, ry, rz).rotateZ(tilt), color, x, y, z);
  }
  function block(color, x, y, z, w, h, d) {
    add(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  }
  function panel(color, shape, x, y, z, depth, bevel = 0, flat = false) {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: bevel > 0, bevelSegments: 2,
      bevelThickness: bevel, bevelSize: bevel, curveSegments: 4
    });
    g.translate(0, 0, -depth * 0.5);
    if (flat) g.rotateX(-halfPi);
    add(g, color, x, y, z);
  }
  function arc(color, points, radius) {
    const path = new THREE.QuadraticBezierCurve3(...points.map(p => new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(path, 8, radius, 6, false), color, 0, 0, 0);
  }
  function finish(shadow = true) {
    const group = new THREE.Group();
    group.name = name;
    const mesh = new THREE.Mesh(mergeGeometries(pieces).rotateY(-halfPi), paint);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return group;
  }
  return { oval, block, panel, arc, finish };
}

function rounded(w, h, r) {
  const a = w / 2, b = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.quadraticCurveTo(a, -b, a, -b + r);
  s.lineTo(a, b - r);
  s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b);
  s.quadraticCurveTo(-a, b, -a, b - r);
  s.lineTo(-a, -b + r);
  s.quadraticCurveTo(-a, -b, -a + r, -b);
  return s;
}

function polygon(points) {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

export function createFish() {
  const { oval, panel, arc, finish } = assembly('goldfish');
  const amber = 0xff8b08;
  const tail = new THREE.Shape();
  tail.moveTo(-0.19, 0);
  tail.bezierCurveTo(-0.31, 0.13, -0.58, 0.31, -0.52, 0.13);
  tail.quadraticCurveTo(-0.46, 0, -0.52, -0.13);
  tail.bezierCurveTo(-0.58, -0.31, -0.31, -0.13, -0.19, 0);
  panel(amber, tail, 0, 0, 0, 0.076, 0.018);
  oval(amber, -0.021, 0.218, 0, 0.141, 0.081, 0.054, -0.75);
  oval(amber, -0.038, -0.218, 0, 0.141, 0.081, 0.054, 0.75);
  oval(0xffce19, 0.11, 0, 0, 0.425, 0.275, 0.136, 0, 20);
  for (const side of [-1, 1]) {
    oval(amber, -0.048, -0.042, 0.122 * side, 0.116, 0.065, 0.033, 0.29);
    oval(white, 0.282, 0.06, 0.119 * side, 0.096, 0.098, 0.028);
    oval(ink, 0.293, 0.058, 0.142 * side, 0.063, 0.068, 0.017);
    oval(white, 0.277, 0.083, 0.16 * side, 0.021, 0.021, 0.005, 0, 8);
    oval(0xff9240, 0.235, -0.064, 0.129 * side, 0.047, 0.026, 0.01);
    oval(0xfff7ac, 0.051, 0.19, 0.094 * side, 0.076, 0.018, 0.013, 0.14);
    arc(0xa54915, [[0.328, -0.048, 0.117 * side], [0.376, -0.14, 0.1 * side],
      [0.454, -0.039, 0.079 * side]], 0.012);
  }
  return finish();
}

export function createCrab() {
  const { oval, panel, arc, finish } = assembly('crab');
  const red = 0xff4428;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = 0.475 + 0.122 * i;
      const z = 0.19 - 0.19 * i;
      const c = [0xff552c, 0xeb3624, 0xc02c27][i];
      arc(c, [[s * 0.28, 0.315, z * 0.56], [s * (x + 0.018), 0.322, z],
        [s * x, 0.055, z]], 0.051);
      oval(c, s * x, 0.055, z, 0.056, 0.055, 0.054, 0, 8);
    }
    arc(0xd52a1b, [[s * 0.39, 0.45, 0], [s * 0.65, 0.305, 0],
      [s * 0.68, 0.73, 0.065]], 0.074);
    const claw = new THREE.Shape();
    claw.moveTo(s * 0.712, 0.896);
    claw.bezierCurveTo(s * 0.761, 0.952, s * 0.759, 1.195, s * 0.83, 1.077);
    claw.bezierCurveTo(s * 0.929, 0.885, s * 0.893, 0.637, s * 0.718, 0.637);
    claw.bezierCurveTo(s * 0.565, 0.637, s * 0.482, 0.821, s * 0.518, 0.96);
    claw.bezierCurveTo(s * 0.539, 1.05, s * 0.627, 0.903, s * 0.712, 0.896);
    panel(red, claw, 0, 0, 0.06, 0.122, 0.031);
    oval(0xff9862, s * 0.812, 0.921, 0.152, 0.023, 0.064, 0.009, s * 0.095);
    oval(red, s * 0.18, 0.673, 0.072, 0.075, 0.132, 0.075);
    oval(white, s * 0.194, 0.79, 0.094, 0.14, 0.15, 0.131, 0, 16);
    oval(ink, s * 0.183, 0.799, 0.205, 0.086, 0.092, 0.049);
    oval(white, s * 0.183 - 0.025, 0.835, 0.25, 0.029, 0.029, 0.013);
    oval(0xff886f, s * 0.264, 0.445, 0.256, 0.088, 0.045, 0.028);
  }
  oval(red, 0, 0.438, 0, 0.543, 0.3, 0.295, 0, 24);
  oval(0xff9350, 0, 0.297, 0.005, 0.407, 0.178, 0.262, 0, 16);
  arc(ink, [[-0.128, 0.492, 0.281], [0, 0.34, 0.335], [0.128, 0.492, 0.281]], 0.02);
  return finish();
}

export function createBarrier() {
  const { oval, block, panel, finish } = assembly('barricade');
  for (const s of [-1, 1]) {
    const x = s * 0.769;
    panel(ink, rounded(0.365, 0.58, 0.052), x, 0.052, 0, 0.068, 0.018, true);
    block(0x294560, x, 0.47, -0.057, 0.14, 0.825, 0.134);
    block(0xff8627, x, 0.233, -0.053, 0.147, 0.061, 0.141);
    block(ink, x, 0.879, -0.028, 0.244, 0.076, 0.21);
    panel(0xff9311, rounded(0.172, 0.183, 0.061), x, 1.013, -0.029, 0.106, 0.03);
    oval(0xffde31, x, 1.019, 0.053, 0.082, 0.081, 0.025);
    oval(white, x - 0.022, 1.047, 0.077, 0.023, 0.023, 0.009);
  }
  panel(white, rounded(1.95, 0.436, 0.033), 0, 0.613, 0.053, 0.087, 0.023);
  const stripe = polygon([[-0.202, -0.183], [-0.01, -0.183], [0.202, 0.183], [0.01, 0.183]]);
  for (let i = -2; i <= 2; i++) panel(0xf53922, stripe, i * 0.363, 0.613, 0.121, 0.008);
  for (const s of [-1, 1]) {
    for (const y of [0.465, 0.76]) oval(ink, s * 0.938, y, 0.121, 0.022, 0.022, 0.012, 0, 8);
  }
  return finish();
}

export function createBoost() {
  const { panel, finish } = assembly('boost');
  panel(0x096086, rounded(2, 2.8, 0.23), 0, 0.013, 0, 0.026, 0, true);
  panel(0x36f9e4, rounded(1.96, 2.76, 0.208), 0, 0.031, 0, 0.011, 0, true);
  panel(0x079fba, rounded(1.79, 2.584, 0.141), 0, 0.041, 0, 0.011, 0, true);
  const arrow = polygon([[-0.686, -0.53], [0, -0.005], [0.686, -0.53],
    [0.686, 0.016], [0, 0.542], [-0.686, 0.016]]);
  for (const z of [-0.546, 0.546]) panel(white, arrow, 0, 0.053, z, 0.014, 0, true);
  return finish(false);
}
