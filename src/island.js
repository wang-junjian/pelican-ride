import * as THREE from 'three';

const TAU = Math.PI * 2;
const ivory = 0xfff6de;
const red = 0xf43d2d;
const navy = 0x193858;
const gold = 0xffbd3f;

// Bake the static scenery into a single faceted mesh per material.
function batch() {
  const positions = [], colors = [];
  const color = new THREE.Color();
  const point = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const cube = new THREE.BoxGeometry();
  const stone = new THREE.DodecahedronGeometry(1);

  function triangle(a, b, c, paint) {
    positions.push(...a, ...b, ...c);
    color.set(paint);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  function quad(a, b, c, d, paint) {
    triangle(a, b, c, paint);
    triangle(a, c, d, paint);
  }
  function stamp(geometry, center, size, paint, rotation) {
    matrix.makeRotationFromEuler(new THREE.Euler(...rotation, 'YXZ'));
    matrix.scale(new THREE.Vector3(...size)).setPosition(...center);
    color.set(paint);
    const p = geometry.attributes.position;
    const index = geometry.index;
    for (let k = 0; k < (index ? index.count : p.count); k++) {
      point.fromBufferAttribute(p, index ? index.getX(k) : k).applyMatrix4(matrix);
      positions.push(point.x, point.y, point.z);
      colors.push(color.r, color.g, color.b);
    }
  }
  function box(center, size, paint, rotation = [0, 0, 0]) {
    stamp(cube, center, size, paint, rotation);
  }
  function rock(center, size, paint, yaw = 0) {
    stamp(stone, center, size, paint, [0.11, yaw, -0.09]);
  }
  function belt(lower, upper, paint) {
    const count = lower.length;
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      quad(lower[i], lower[j], upper[j], upper[i], Array.isArray(paint) ? paint[i % paint.length] : paint);
    }
  }
  function lathe(x, z, profile, sides = 20, phase = 0) {
    let previous;
    for (const [y, radius, paint] of profile) {
      const ring = Array.from({ length: sides }, (_, i) => {
        const angle = i * TAU / sides + phase;
        return [x + Math.sin(angle) * radius, y, z + Math.cos(angle) * radius];
      });
      if (previous) belt(previous, ring, paint);
      previous = ring;
    }
    const top = profile[profile.length - 1];
    previous.forEach((p, i) => triangle([x, top[0], z], p, previous[(i + 1) % sides], top[2]));
  }
  function mesh(name, material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const result = new THREE.Mesh(geometry, material);
    result.name = name;
    return result;
  }
  return { triangle, quad, box, rock, belt, lathe, mesh };
}

function coast(land, surf) {
  // Follow the same irregular outline for the surf, sandstone strata and turf.
  const coastLine = [
    [0, 4.4], [1.7, 4.05], [3.6, 4.15], [4.7, 3.32], [6.25, 3.1], [6.7, 2],
    [7.85, 1.5], [8.1, 0.1], [7.5, -1.6], [6.55, -2.65], [4.6, -3.75], [3.2, -3.85],
    [1.2, -4.45], [-1.8, -4.3], [-3.1, -4], [-4.8, -4], [-6.55, -3], [-7.6, -1.5],
    [-8, 0.4], [-7.4, 1.65], [-6, 2.35], [-5.3, 3.3], [-3.5, 3.57], [-2, 4.24]
  ];
  const rim = (scale, y, relief = 0) => coastLine.map(([x, z], i) => [
    x * scale, y + relief * (0.14 * Math.sin(i * 9) - 0.96 * (x / 8) ** 2), z * scale
  ]);
  surf.belt(rim(1.22, 0.04), rim(1.085, 0.04), 0x4de7d5);
  surf.belt(rim(1.085, 0.04), rim(0.85, 0.04), 0x94f4e0);
  surf.belt(rim(1.038, 0.075), rim(0.95, 0.075), 0xfffef5);
  const breakers = rim(1.14, 0.08);
  for (let i = 0; i < breakers.length; i += 3) {
    const a = breakers[i], b = breakers[(i + 1) % breakers.length];
    const inset = ([x, y, z]) => [0.986 * x, y, 0.98 * z];
    surf.quad(a, b, inset(b), inset(a), 0xd7fffa);
  }
  const layers = [
    [rim(1, -0.3)],
    [rim(0.98, 0.43, 0.14), [0xffcf83, 0xe7a364, 0xf2b579]],
    [rim(0.905, 0.72, 0.25), 0xffdba1],
    [rim(0.86, 1.74, 0.82), [0xcf8460, 0xe99d69, 0xd78857, 0xf0b478, 0xf4bc83]],
    [rim(0.82, 1.93, 0.8), 0xffcd86],
    [rim(0.795, 2.54, 1.08), [0xe8a66f, 0xf2b17c, 0xffcd92]],
    [rim(0.806, 2.73, 1.1), 0x62ae49],
    [rim(0.75, 2.95, 1.1), 0x99d84a],
    [rim(0.53, 3.12, 0.4), 0xb7df54]
  ];
  for (let i = 1; i < layers.length; i++) land.belt(layers[i - 1][0], ...layers[i]);
  const top = layers[layers.length - 1][0];
  top.forEach((v, i) => land.triangle([0, 3.17, 0], v, top[(i + 1) % top.length], 0xb7df54));

  // Detached boulders around the foot of the cliffs.
  const outcrops = [
    [-8.1, 0.8, 1.06], [-8.84, 1.42, 0.51], [-6.13, 2.66, 0.81],
    [-4.9, 3.45, 0.54], [-3.45, 3.66, 1.13], [-2.49, 4.18, 0.59],
    [1.23, 4.16, 0.47], [3.49, 3.87, 0.96], [6.3, 2.86, 0.55],
    [7.43, 1.65, 1.34], [8.37, 1.19, 0.78], [9.15, 1.57, 0.47]
  ];
  outcrops.forEach(([x, z, r], i) => {
    land.rock([x, 0.17 * r, z], [r, r * 0.94, r * 0.8], [0xcb7f5c, 0xf9b880, 0xf7cb92][i % 3], i);
    surf.lathe(x, z, [[0.071, r], [0.09, 1.08 * r, 0xf4fffb]], 9, i);
  });
}

function lighthouse({ lathe, box, rock, triangle }) {
  const x = 1.55, z = -0.4;
  const radial = (yaw, r, y) => [x + r * Math.sin(yaw), y, z + r * Math.cos(yaw)];
  lathe(x, z, [
    [2.68, 1.92], [3.22, 1.92, 0xb68866], [3.37, 1.86, ivory],
    [3.41, 1.68, ivory], [3.65, 1.68, navy], [3.74, 1.61, navy],
    [5.31, 1.48, ivory], [6.84, 1.35, red], [8.37, 1.22, ivory],
    [9.9, 1.09, red], [10.1, 1.07, ivory], [10.38, 1.53, ivory],
    [10.53, 1.58, ivory], [10.68, 1.58, navy], [10.68, 0.9, navy],
    [10.94, 0.9, navy]
  ], 24);
  // Lantern glazing, metal mullions, balcony rail and a flared red cap.
  lathe(x, z, [[10.94, 0.82], [12.05, 0.82, 0xffda65]], 8);
  for (let i = 0; i < 16; i++) {
    const a = TAU * i / 16;
    const angle = a + Math.PI / 16;
    box(radial(a, 1.48, 11.02), [0.067, 0.7, 0.067], navy, [0, a, 0]);
    box(radial(angle, 1.45, 11.36), [0.61, 0.085, 0.084], navy, [0, angle, 0]);
    if (i % 2 === 0) box(radial(a, 0.82, 11.5), [0.1, 1.15, 0.1], navy, [0, a, 0]);
  }
  lathe(x, z, [
    [12, 0.94], [12.09, 1.08, navy], [12.13, 1.37, 0x8d2031],
    [12.24, 1.39, red], [12.79, 0.88, red], [13.12, 0.25, red],
    [13.23, 0.22, navy], [13.29, 0.08, gold], [13.68, 0.065, gold]
  ]);
  rock([x, 13.72, z], [0.145, 0.145, 0.145], gold);
  const flag = [[x, 13.58, z], [x, 13.23, z], [x + 1.12, 13.35, z]];
  triangle(...flag, red);
  triangle(...flag.reverse(), red);

  // The openings follow a spiral staircase behind the alternating stripes.
  function opening(a, y, radius, width, height, frame) {
    const tilt = [-0.084, a, 0];
    box(radial(a, radius, y), [width + 0.145, height + 0.13, 0.13], frame, tilt);
    box(radial(a, radius + 0.065, y), [width, height, 0.08], navy, tilt);
    box(radial(a, radius + 0.07, y - height / 2), [width + 0.21, 0.082, 0.24], frame, tilt);
  }
  opening(-0.46, 4.34, 1.55, 0.69, 1.21, 0xec5936);
  opening(0.52, 6.06, 1.41, 0.32, 0.59, ivory);
  opening(-0.31, 7.62, 1.29, 0.33, 0.65, 0xf3d9ad);
  opening(-0.97, 9.13, 1.15, 0.31, 0.61, ivory);
  opening(2.58, 7.62, 1.29, 0.33, 0.65, ivory);
}

function cottage({ box, triangle }) {
  const x = -2.91, z = 0.22, yaw = 0.36;
  const at = (u, v, w) => [x + u * Math.cos(yaw) + w * Math.sin(yaw), v, z + w * Math.cos(yaw) - u * Math.sin(yaw)];
  const part = (u, v, w, size, paint, pitch = 0) => box(at(u, v, w), size, paint, [pitch, yaw, 0]);
  part(0, 3.57, 0, [3.45, 1.97, 2.06], ivory);
  for (const s of [-1, 1]) {
    triangle(at(s * 1.725, 4.55, s * 1.03), at(s * 1.725, 4.55, -s * 1.03), at(s * 1.725, 5.48, 0), ivory);
    part(0, 4.98, s * 0.61, [3.91, 0.19, 1.82], 0xe54a30, s * 0.73);
    part(s * 1.73, 4.65, 0, [0.07, 0.43, 0.4], navy);
    part(s * 1.06, 3.9, 1.04, [0.49, 0.59, 0.07], navy);
    for (const side of [-1, 1]) part(s * 1.06 + 0.35 * side, 3.9, 1.05, [0.16, 0.65, 0.11], 0x159295);
    part(s * 1.06, 3.57, 1.08, [0.85, 0.09, 0.19], 0xe29552);
  }
  part(0, 3.71, 1.05, [0.57, 1.23, 0.1], 0xc7372a);
  part(0, 5.56, 0, [3.94, 0.13, 0.15], 0xff7541);
  part(-1.06, 5.41, -0.41, [0.46, 1.16, 0.48], ivory);
  part(-1.06, 5.95, -0.41, [0.56, 0.17, 0.57], 0xca4835);
}

function garden({ lathe, rock, box }) {
  const conifers = [
    [-5.76, 1.83, -0.35, 2.59], [-4.74, 2.39, -1.26, 4], [-3.68, 2.8, -1.73, 2.64],
    [-1.8, 2.94, -1.64, 3.55], [3.5, 2.76, -1.72, 3.71], [4.63, 2.32, -0.4, 3.06],
    [5.62, 1.95, 0.08, 2.17]
  ];
  conifers.forEach(([x, y, z, h], i) => {
    const r = h * 0.23;
    const pine = i % 2 ? 0x178765 : 0x138779;
    const tip = i % 2 ? 0x67bc49 : 0x27b788;
    box([x, y + 0.28, z], [0.22, 0.92, 0.22], 0x986044);
    lathe(x, z, [
      [y + h * 0.13, r * 0.42], [y + h * 0.25, r, pine], [y + h * 0.53, 0.56 * r, pine],
      [y + h * 0.47, 0.86 * r, pine], [y + h * 0.73, 0.42 * r, tip],
      [y + h * 0.69, 0.57 * r, pine], [y + h, 0.03, tip]
    ], 8, i);
  });
  const hedges = [
    [-5.7, 2.28, 0.48, 0.76], [-4.9, 2.59, 1.27, 0.65], [-4.08, 2.78, 1.83, 0.45],
    [-0.67, 3.04, 0.67, 0.56], [3.42, 2.96, 0.8, 0.63], [4.14, 2.76, 1.41, 0.59],
    [4.63, 2.55, 0.76, 0.7], [5.49, 2.24, 0.69, 0.51]
  ];
  hedges.forEach(([x, y, z, r], i) => {
    rock([x, y + 0.14, z], [1.13 * r, r, r], [0x49be56, 0x9bd933, 0x239d76][i % 3], i);
  });
  for (const x of [-1.9, 1.11]) {
    for (let i = 0; i < 4; i++) box([x + i * 0.66, 3.23, 2.21], [0.105, 0.68, 0.105], ivory);
    box([x + 0.99, 3.39, 2.21], [2.12, 0.1, 0.1], ivory);
  }
}

let prototype;
export function createIsland() {
  if (prototype) return prototype.clone();
  const land = batch(), surf = batch();
  coast(land, surf);
  lighthouse(land);
  cottage(land);
  garden(land);
  prototype = new THREE.Group();
  prototype.name = 'Lighthouse Island';
  prototype.add(
    land.mesh('Lighthouse and cliffs', new THREE.MeshLambertMaterial({ vertexColors: true })),
    surf.mesh('Lagoon and breakers', new THREE.MeshBasicMaterial({ vertexColors: true }))
  );
  return prototype.clone();
}
