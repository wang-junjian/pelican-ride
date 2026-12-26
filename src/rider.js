import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, TAU = 2 * PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), OUT = V(0, 0, 1);
const WHITE = 0xfffdf4, PLUME = 0xe7f2f7, INK = 0x17283a, BLACK = 0x111922;
const CARMINE = 0xc12226, RED = 0xff3c2a, GOLD = 0xffba37, ORANGE = 0xf98217;
const MILK = 0xfff1cc, TEAL = 0x048b8c, PETROL = 0x074859, STEEL = 0x95acb4;
const sides = [-1, 1];

function pivot(parent, x = 0, y = 0, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

// Each row defines the center and radii of an elliptical cross section.
// Interpolating the sections gives the bill, neck and wings separate silhouettes.
function loft(rows, vertical = false, resolution = 20, steps = 4) {
  const p = [], indices = [];
  const n = (rows.length - 1) * steps;
  for (let i = 0; i <= n; i++) {
    const k = Math.min(Math.floor(i / steps), rows.length - 2);
    const t = i / steps - k;
    const [x, y, z, a, b] = rows[k].map((v, j) => {
      const next = rows[k + 1][j];
      const m = .5 * (next - rows[Math.max(0, k - 1)][j]);
      const n = .5 * (rows[Math.min(rows.length - 1, k + 2)][j] - v);
      return v + t * (m + t * (3 * (next - v) - 2 * m - n + t * (2 * (v - next) + m + n)));
    });
    for (let j = 0; j < resolution; j++) {
      const angle = j * TAU / resolution;
      const u = Math.max(a, 0) * Math.cos(angle), w = Math.max(b, 0) * Math.sin(angle);
      if (vertical) p.push(x + u, y, z - w);
      else p.push(x, y + u, z + w);
      if (i < n) {
        const s = i * resolution + j;
        const e = i * resolution + ((j + 1) % resolution);
        indices.push(s, e, s + resolution, e, e + resolution, s + resolution);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Bake trim, piping and individual feathers into the mesh of their moving part.
class Part {
  constructor() { this.pieces = []; }

  add(geo, color, position = [0, 0, 0], rotation) {
    geo.deleteAttribute('uv');
    if (rotation) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
    geo.translate(...position);
    const c = new THREE.Color(color);
    const paint = new Float32Array(3 * geo.attributes.position.count);
    for (let i = 0; i < paint.length; i += 3) c.toArray(paint, i);
    geo.setAttribute('color', new THREE.BufferAttribute(paint, 3));
    this.pieces.push(geo);
  }

  oval(color, center, size, rotation, segments = 16) {
    this.add(new THREE.SphereGeometry(1, segments, Math.ceil(segments * .65)).scale(...size), color, center, rotation);
  }

  rod(color, from, to, r, end = r, segments = 10) {
    const a = V(...from), b = V(...to);
    const delta = b.clone().sub(a);
    const geo = new THREE.CylinderGeometry(end, r, delta.length(), segments);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, delta.normalize()));
    this.add(geo, color, a.lerp(b, .5).toArray());
  }

  pipe(color, path, r, segments = 16) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => V(...p)));
    this.add(new THREE.TubeGeometry(curve, segments, r, 8), color);
  }

  ring(color, center, radius, width, start = 0, arc = TAU, segments = 48) {
    this.add(new THREE.TorusGeometry(radius, width, 10, segments, arc), color, center, [0, 0, start]);
  }

  finish(parent, material) {
    const merged = mergeGeometries(this.pieces);
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    this.pieces.forEach(g => g.dispose());
    return mesh;
  }
}

function bicycle(group, material) {
  const frame = new Part();
  const axle = [-.17, .59, 0], saddle = [-.42, 1.32, 0];
  const forkTop = [.52, 1.32, 0], forkFoot = [.65, .96, 0];
  frame.rod(RED, axle, saddle, .052, .045);
  frame.rod(RED, axle, forkFoot, .059, .068);
  frame.rod(RED, [-.39, 1.23, 0], [.54, 1.25, 0], .049);
  frame.rod(CARMINE, forkFoot, forkTop, .069);
  frame.rod(MILK, [.60, 1.10, 0], [.53, 1.29, 0], .072);
  frame.rod(MILK, [.32, .811, 0], [.49, .888, 0], .067);
  frame.rod(GOLD, [.26, .784, 0], [.29, .798, 0], .067);
  frame.rod(MILK, [-.309, .995, 0], [-.36, 1.145, 0], .051);
  frame.rod(STEEL, [-.41, 1.3, 0], [-.46, 1.48, 0], .034);
  frame.rod(INK, [-.40, 1.272, 0], saddle, .057);
  frame.oval(INK, [-.44, 1.46, 0], [.314, .079, .164]);
  frame.oval(0x913d25, [-.455, 1.49, 0], [.31, .07, .16]);
  frame.rod(STEEL, [-.17, .59, -.15], [-.17, .59, .15], .084);
  for (const s of sides) {
    const hub = [-.92, .60, s * .108];
    frame.rod(RED, hub, [-.17, .59, s * .072], .031);
    frame.rod(RED, hub, [-.405, 1.27, s * .048], .03);
    frame.oval(STEEL, hub, [.053, .053, .038], null, 10);
  }
  frame.ring(CARMINE, [-.92, .60, 0], .646, .029, .92, 1.88, 26);
  frame.oval(RED, [-1.525, .847, 0], [.066, .044, .074], [0, 0, -.45], 12);
  // The upper chain run and lower return are tangent to the two sprockets.
  frame.rod(INK, [-.92, .686, .126], [-.17, .787, .126], .017);
  frame.rod(INK, [-.92, .514, .126], [-.17, .393, .126], .017);
  frame.ring(INK, [-.92, .60, .126], .084, .017, 0, TAU, 20);
  frame.finish(group, material);

  const steering = pivot(group, .92, .6, 0);
  const fork = new Part();
  for (const s of sides) {
    fork.pipe(RED, [[0, 0, s * .10], [-.121, .11, s * .115], [-.272, .405, s * .064]], .036);
    fork.oval(STEEL, [0, 0, s * .109], [.054, .054, .042], null, 10);
    fork.pipe(STEEL, [[-.172, .975, 0], [-.135, .985, s * .19], [-.151, .999, s * .31], [-.25, .97, s * .44]], .026);
    fork.rod(INK, [-.15, .995, s * .305], [-.266, .966, s * .455], .047);
    fork.oval(GOLD, [-.266, .966, s * .455], [.042, .043, .042], null, 10);
  }
  fork.pipe(STEEL, [[-.396, .711, 0], [-.427, .891, 0], [-.172, .975, 0]], .04);
  fork.pipe(INK, [[-.137, .994, .28], [.036, .854, .16], [.012, .604, .108], [-.29, .463, .074]], .011);
  fork.oval(INK, [-.223, .767, 0], [.139, .116, .116]);
  fork.rod(GOLD, [-.166, .767, 0], [-.13, .767, 0], .11);
  fork.oval(MILK, [-.129, .767, 0], [.049, .102, .101]);
  fork.oval(GOLD, [-.147, 1.045, .204], [.079, .059, .072]);
  fork.finish(steering, material);

  const wheels = [pivot(group, -.92, .60), pivot(steering)];
  const wheel = new Part();
  wheel.ring(INK, [0, 0, 0], .53, .07, 0, TAU, 60);
  wheel.ring(STEEL, [0, 0, 0], .457, .024);
  wheel.rod(STEEL, [0, 0, -.096], [0, 0, .096], .068);
  for (const s of sides) {
    wheel.ring(MILK, [0, 0, s * .043], .503, .0265);
    wheel.ring(0xe4dcca, [0, 0, s * .018], .463, .01);
  }
  for (let i = 0; i < 16; i++) {
    const t = i * TAU / 16;
    const end = [.456 * Math.cos(t), .456 * Math.sin(t), 0];
    const start = [.052 * Math.cos(t), .052 * Math.sin(t), i % 2 ? .052 : -.052];
    wheel.rod(0x879eac, start, end, .009, .009, 5);
    if (i === 0) wheel.oval(GOLD, [.372, 0, .01], [.031, .062, .02], null, 10);
  }
  const rear = wheel.finish(wheels[0], material);
  wheels[1].add(rear.clone());

  const crank = pivot(group, ...axle);
  const drive = new Part();
  drive.ring(INK, [0, 0, .132], .184, .027, 0, TAU, 32);
  drive.ring(STEEL, [0, 0, .158], .176, .013, 0, TAU, 32);
  for (let i = 0; i < 5; i++) {
    const t = i * TAU / 5;
    drive.rod(INK, [0, 0, .132], [.179 * Math.cos(t), .179 * Math.sin(t), .132], .026, .017, 6);
  }
  for (const s of sides) {
    drive.rod(INK, [0, 0, s * .187], [.255 * s, 0, s * .219], .037, .03);
    drive.rod(STEEL, [.255 * s, 0, s * .219], [.255 * s, 0, s * .41], .024);
  }
  drive.rod(INK, [0, 0, -.19], [0, 0, .19], .066);
  drive.rod(STEEL, [0, 0, .19], [0, 0, .21], .044, .044, 6);
  drive.finish(crank, material);
  return { crank, steering, wheels };
}

function pelicanHead(parent, material, gloss) {
  const head = pivot(parent, .315, 3.045);
  const face = new Part();
  face.oval(WHITE, [0, 0, 0], [.651, .575, .567], null, 32);
  face.oval(WHITE, [-.481, -.15, 0], [.315, .108, .29], [0, 0, .24]);
  face.oval(WHITE, [-.44, -.264, 0], [.266, .102, .237], [0, 0, .38]);
  const eyes = [];
  for (const s of sides) {
    face.oval(0xffac7b, [.114, -.118, s * .546], [.127, .067, .024], [s * .18, s * .128, .06]);
    const eye = pivot(head, .358, .079, s * .467);
    eye.rotation.y = s * .53;
    const iris = new Part();
    iris.oval(0xfff8e2, [0, 0, 0], [.155, .18, .069]);
    iris.oval(INK, [.025, .003, s * .029], [.125, .151, .075]);
    iris.oval(BLACK, [.047, .016, s * .056], [.098, .125, .059]);
    iris.oval(0xffffff, [.076, .072, s * .106], [.041, .042, .017], null, 12);
    iris.oval(WHITE, [.005, -.041, s * .102], [.016, .016, .01], null, 8);
    iris.finish(eye, gloss);
    eyes.push(eye);
  }
  // The upper jaw extends into a downturned nail over the flexible orange pouch.
  const pouch = loft([
    [.265, -.15, 0, 0, 0], [.423, -.25, 0, .174, .323],
    [.688, -.396, 0, .317, .401], [.945, -.442, 0, .332, .39],
    [1.255, -.414, 0, .271, .332], [1.565, -.321, 0, .138, .228],
    [1.755, -.255, 0, 0, 0]
  ], false, 24);
  face.add(pouch, ORANGE);
  const warm = new THREE.Color(0xffb42c);
  const rim = new THREE.Color(0xe96112);
  const tint = new THREE.Color();
  for (let i = 0; i < pouch.attributes.position.count; i++) {
    const y = pouch.attributes.position.getY(i);
    tint.copy(rim).lerp(warm, THREE.MathUtils.smoothstep(-y, .15, .8))
      .toArray(pouch.attributes.color.array, 3 * i);
  }
  face.add(loft([
    [.328, -.057, 0, 0, 0], [.455, -.044, 0, .028, .338],
    [.663, -.114, 0, .027, .407], [1.021, -.166, 0, .028, .382],
    [1.455, -.196, 0, .027, .276], [1.728, -.228, 0, 0, 0]
  ]), 0x96311b);
  face.add(loft([
    [.334, .01, 0, 0, 0], [.485, .03, 0, .096, .331],
    [.65, .029, 0, .145, .402], [.871, -.011, 0, .137, .403],
    [1.255, -.071, 0, .111, .338], [1.583, -.127, 0, .097, .254],
    [1.733, -.185, 0, .104, .144], [1.797, -.254, 0, .071, .076],
    [1.795, -.338, 0, 0, 0]
  ], false, 24), GOLD);
  for (const s of sides) {
    face.oval(0xb3541e, [.738, .087, s * .32], [.066, .019, .028], [s * .43, 0, -.117], 12);
    face.pipe(0x973319, [[.461, -.038, s * .36], [.532, -.084, s * .397], [.68, -.117, s * .415], [.98, -.164, s * .396], [1.332, -.19, s * .317], [1.597, -.211, s * .233]], .017);
    face.oval(0x973319, [.456, -.04, s * .36], [.029, .027, .026], null, 10);
  }
  face.finish(head, material);

  const helmet = pivot(head, -.043, .272);
  helmet.rotation.z = .158;
  const shell = new Part();
  shell.add(new THREE.SphereGeometry(1, 40, 16, 0, TAU, 0, PI / 2).scale(.711, .564, .625), TEAL);
  const band = (angle, width, color) => {
    const arc = new THREE.SphereGeometry(1, 28, 4, 0, PI, PI / 2 + angle - width / 2, width);
    shell.add(arc.rotateX(-PI / 2).scale(.715, .569, .63), color);
  };
  band(0, .326, MILK);
  shell.oval(PETROL, [0, .002, 0], [.721, .078, .633], null, 32);
  shell.oval(TEAL, [.477, .002, 0], [.385, .051, .511], [0, 0, -.064], 24);
  for (const s of sides) {
    band(.241 * s, .046, GOLD);
    for (let i = 0; i < 3; i++) {
      const x = -.345 + i * .208, y = .263 + i * .039;
      const z = s * .625 * Math.sqrt(1 - (x / .711) ** 2 - (y / .564) ** 2);
      const vent = new THREE.SphereGeometry(1, 12, 8).scale(.045, .112, .021);
      const normal = V(x / (.711 ** 2), y / (.564 ** 2), z / (.625 ** 2)).normalize();
      vent.rotateZ(-.62).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, s), normal));
      shell.add(vent, PETROL, [x, y, z]);
    }
    shell.rod(MILK, [-.127, .083, s * .575], [-.127, .083, s * .632], .097, .091, 24);
    shell.rod(GOLD, [-.127, .083, s * .632], [-.127, .083, s * .644], .063, .061, 20);
    shell.pipe(PETROL, [[-.331, -.01, s * .49], [-.205, -.262, s * .553], [-.122, -.45, s * .523], [.056, -.656, s * .394], [.168, -.751, s * .208]], .036);
    shell.oval(GOLD, [-.173, -.322, s * .573], [.053, .043, .026], [0, 0, .38], 12);
  }
  shell.finish(helmet, gloss);
  return { head, eyes };
}

function pelicanBody(parent, material) {
  const body = new Part();
  for (const s of [-1, 0, 1]) {
    body.oval(INK, [-1.016, 2.179, .13 * s], [.365 - Math.abs(s) * .07, .084, .112], [0, s * .126, -.332], 14);
    body.oval(PLUME, [-.889, 2.222, .138 * s], [.354, .118, .139], [0, s * .152, -.365], 16);
  }
  body.add(loft([
    [-.313, 1.428, 0, 0, 0], [-.315, 1.48, 0, .322, .218],
    [-.324, 1.755, 0, .699, .481], [-.336, 2.035, 0, .785, .539],
    [-.311, 2.28, 0, .732, .496], [-.201, 2.445, 0, .60, .436],
    [-.027, 2.571, 0, .423, .393],
    [.087, 2.75, 0, .375, .39], [.223, 3.061, 0, .371, .374],
    [.27, 3.265, 0, 0, 0]
  ], true, 28), WHITE);
  body.oval(CARMINE, [.012, 2.485, 0], [.485, .158, .457], [0, 0, -.194], 24);
  body.oval(RED, [.024, 2.545, 0], [.494, .145, .472], [0, 0, -.124], 24);
  body.oval(RED, [-.393, 2.603, .151], [.166, .149, .196], [0, 0, .272]);
  body.finish(parent, material);

  const tails = [0, 1].map(i => {
    const ribbon = new Part();
    ribbon.add(loft([
      [-1.535, .04, 0, 0, 0], [-1.472, .064, .001, .101, .033],
      [-1.199, .04, .05, .13, .033], [-.779, .012, .113, .127, .046],
      [-.304, .01, .05, .105, .059], [0, 0, 0, .072, .061],
      [.052, 0, 0, 0, 0]
    ], false, 12, 6), i ? CARMINE : RED);
    const mesh = ribbon.finish(parent, material);
    mesh.position.set(-.456, 2.594, i ? .036 : .188);
    if (i) mesh.scale.set(.762, .75, -1);
    const attr = mesh.geometry.attributes.position;
    const rest = attr.array.slice();
    return (time, wind, jump) => {
      mesh.rotation.z = (i ? .154 : -.027) - wind * .102 + jump * .156;
      for (let j = 0; j < attr.count; j++) {
        const off = j * 3;
        const x = rest[off], d = -x / 1.535;
        const wave = x * 5.26 + time * (6.5 + 3 * i);
        attr.setY(j, rest[off + 1] + d * (.095 + .064 * wind) * Math.sin(wave) - .09 * d * d * (1 - wind));
        attr.setZ(j, rest[off + 2] + d * .083 * Math.cos(wave * .81));
      }
      attr.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    };
  });
  return tails;
}

function wing(parent, material, s) {
  const joint = pivot(parent, -.435, 2.145, s * .398);
  const feathers = new Part();
  feathers.add(loft([
    [-.241, -.041, 0, 0, 0], [-.088, -.032, .052 * s, .19, .137],
    [.168, -.098, .098 * s, .245, .174], [.46, -.232, .139 * s, .229, .152],
    [.757, -.359, .131 * s, .159, .105], [1.066, -.502, .032 * s, 0, 0]
  ]), INK);
  for (let i = 0; i < 3; i++) {
    feathers.oval(i === 1 ? 0x2a4058 : INK,
      [.811 + i * .054, -.504 + i * .065, s * (.07 + i * .009)],
      [.321, .087, .103], [0, .23 * s, -.202 - i * .118], 14);
  }
  feathers.add(loft([
    [-.276, -.036, 0, 0, 0], [-.154, -.025, s * .067, .224, .17],
    [.104, -.057, s * .105, .284, .195], [.366, -.159, s * .136, .232, .183],
    [.552, -.236, s * .124, .163, .134], [.704, -.321, s * .114, 0, 0]
  ]), WHITE);
  for (let i = 0; i < 3; i++) {
    feathers.oval(i === 0 ? PLUME : WHITE, [.349 + .096 * i, -.316 + .071 * i, s * .193],
      [.244, .092, .099], [0, s * .092, -.375 - .092 * i], 14);
  }
  feathers.finish(joint, material);
  joint.rotation.order = 'YXZ';
  return joint;
}

function leg(group, material, s) {
  const thigh = new Part(), shank = new Part(), foot = new Part();
  // Both links are authored along Y, then posed from the hip, knee and ankle.
  thigh.rod(ORANGE, [0, .48, 0], [0, 1, 0], .092, .075);
  thigh.oval(WHITE, [0, .358, 0], [.209, .53, .181], null, 18);
  shank.rod(ORANGE, [0, 0, 0], [0, 1, 0], .076, .055);
  shank.oval(ORANGE, [0, .008, 0], [.084, .143, .085]);
  const top = thigh.finish(group, material), bottom = shank.finish(group, material);
  foot.add(new THREE.BoxGeometry(.19, .058, .21), INK, [0, 0, 0]);
  foot.add(new THREE.BoxGeometry(.134, .025, .218), GOLD, [0, 0, 0]);
  foot.oval(ORANGE, [-.093, .112, 0], [.10, .09, .086], [0, 0, -.405]);
  foot.oval(ORANGE, [.059, .087, 0], [.183, .058, .141]);
  for (const i of [-1, 0, 1]) {
    foot.oval(0xff9019, [.131, .073, i * .086], [.133 - .019 * Math.abs(i), .048, .063],
      [0, -.31 * i, -.103], 12);
  }
  const shoe = foot.finish(group, material);
  const hip = V(-.363, 1.79, .297 * s), knee = V(), ankle = V(), axis = V();
  function connect(mesh, from, to) {
    mesh.position.copy(from);
    axis.subVectors(to, from);
    mesh.scale.y = axis.length();
    mesh.quaternion.setFromUnitVectors(UP, axis.normalize());
  }
  return (phase, bob) => {
    const c = s * Math.cos(phase), u = s * Math.sin(phase);
    shoe.position.set(-.17 + .255 * c, .59 + .255 * u, s * .323);
    const bend = shoe.rotation.z = .089 * u - .071 * c;
    hip.y = 1.79 + bob;
    ankle.set(-.095, .126, 0).applyAxisAngle(OUT, bend).add(shoe.position);
    const dx = ankle.x - hip.x, dy = ankle.y - hip.y;
    const d = Math.hypot(dx, dy);
    const k = Math.sqrt(Math.max(.001, .717 ** 2 - d ** 2 / 4)) / d;
    knee.set(hip.x + dx / 2 - dy * k, hip.y + dy / 2 + dx * k, s * .383);
    connect(top, hip, knee);
    connect(bottom, knee, ankle);
  };
}

export function createRider() {
  const group = new THREE.Group();
  group.name = 'Pelican';
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74 });
  const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32 });
  const { crank, steering, wheels } = bicycle(group, gloss);
  const body = pivot(group);
  const tails = pelicanBody(body, material);
  const { head, eyes } = pelicanHead(body, material, gloss);
  const wings = sides.map(s => wing(body, material, s));
  const legs = sides.map(s => leg(group, material, s));

  function update({ time = 0, distance = 0, speed = 0, jump = 0, steer = 0, hit = 0, boost = 0 } = {}) {
    const wind = Math.min(1, Math.abs(speed) / 6);
    const spin = -(distance / .6) % TAU;
    const phase = (.439 - distance / 1.426) % TAU;
    for (const wheel of wheels) wheel.rotation.z = spin;
    steering.rotation.y = -.134 * steer;
    crank.rotation.z = phase;
    const bob = .021 * wind * Math.cos(phase * 2) + .009 * Math.sin(time * 3.27);
    body.position.y = bob;
    body.position.x = boost * .072;
    body.rotation.x = .019 * Math.sin(phase) * wind;
    for (const pose of legs) pose(phase, bob);
    for (const flutter of tails) flutter(time, wind, jump);
    const blink = time % 3.91;
    const lid = Math.max(.052, Math.min(1, Math.abs(blink - 2.24) * 13.5)) * (1 - .86 * hit);
    for (const eye of eyes) eye.scale.y = lid;
    head.rotation.z = .02 * Math.sin(time * 2.263) + .024 * wind * Math.sin(phase * 2 + .68)
      + .082 * jump - .092 * boost + .23 * hit;
    head.rotation.y = -.115 - .064 * Math.sin(time * 1.137) - steer * .224;
    head.position.y = 3.045 + bob * .43 + .015 * Math.sin(time * 2.413);
    wings.forEach((joint, i) => {
      const s = sides[i];
      joint.rotation.z = jump * (.882 + .244 * Math.sin(12 * time)) - bob * .71;
      joint.rotation.y = -s * (2.302 * jump + .012) + .043 * steer;
      joint.scale.x = 1 + .373 * jump;
    });
    const flash = hit * (.45 + .44 * Math.sin(time * 39));
    material.emissive.setRGB(flash, flash * .155, flash * .052);
    gloss.emissive.copy(material.emissive);
  }
  update();
  return { group, update };
}
