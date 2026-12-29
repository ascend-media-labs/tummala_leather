import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Four materials shared by all the panels of each piece. Bake transforms and
// merge the small fittings into batches instead of drawing every stitch.
export function leatherModel(preset, tint, grain) {
  const leather = new T.Color(tint || '#9e5030');
  const materials = {
    calf: new T.MeshStandardMaterial({
      color: leather,
      roughness: 0.49,
      map: grain,
      bumpMap: grain,
      bumpScale: 0.055,
    }),
    edge: new T.MeshStandardMaterial({
      color: leather.clone().multiplyScalar(0.42),
      roughness: 0.48,
      map: grain,
      bumpMap: grain,
      bumpScale: 0.055,
    }),
    lining: new T.MeshStandardMaterial({ color: '#22140f', roughness: 0.8 }),
    gold: new T.MeshStandardMaterial({ color: '#efbf75', roughness: 0.24, metalness: 0.88 }),
    thread: new T.MeshStandardMaterial({
      color: leather.clone().lerp(new T.Color('#f9d3a3'), 0.49),
      roughness: 0.75,
    }),
  };
  const parts = {};
  const pi = Math.PI;
  function put(mat, geo, pos = [0, 0, 0], rot = [0, 0, 0]) {
    geo
      .rotateZ(rot[2])
      .rotateX(rot[0])
      .rotateY(rot[1])
      .translate(...pos);
    const g = geo.index ? geo.toNonIndexed() : geo;
    (parts[mat] ||= []).push(g);
    if (g !== geo) geo.dispose();
  }
  function pad(mat, pos, dims, radius = 0.035, rot) {
    put(mat, new RoundedBoxGeometry(...dims, radius > 0.05 ? 3 : 1, radius), pos, rot);
  }
  function ring(pos, r, width = 0.012, rot, mat = 'gold') {
    put(mat, new T.TorusGeometry(r, width, 7, 30), pos, rot);
  }
  function stud(x, y, z, r = 0.016, mat = 'gold') {
    put(mat, new T.CylinderGeometry(r, r, 0.015, 14), [x, y, z], [pi / 2, 0, 0]);
  }
  function cord(mat, points, r = 0.01, closed = false) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
      closed
    );
    put(mat, new T.TubeGeometry(curve, Math.max(16, points.length * 3), r, 6, closed));
  }
  // Stitched panels are bevelled on all sides including the reverse.
  function panel(mat, pts, z, depth = 0.025, bevel = 0.01, trim = false) {
    const shape = new T.Shape(pts.map((p) => new T.Vector2(...p)));
    shape.closePath();
    put(
      mat,
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
      }),
      [0, 0, z]
    );
    if (!trim) return;
    const path = shape.getSpacedPoints(100);
    const box = new T.Box2().setFromPoints(path),
      c = box.getCenter(new T.Vector2());
    for (let i = 0; i < 100; i++) {
      const a = path[i].lerp(c, 0.067),
        b = path[i + 1].clone().lerp(c, 0.067);
      const v = b.clone().sub(a);
      put(
        'thread',
        new T.BoxGeometry(v.length() * 0.58, 0.0038, 0.003),
        [(a.x + b.x) / 2, (a.y + b.y) / 2, z + depth + bevel],
        [0, 0, v.angle()]
      );
    }
  }
  // A rounded, tapered cross section lofted through the pattern stations.
  function loft(mat, rows, power = 0.5, rot) {
    const n = 36,
      pts = [],
      uv = [],
      idx = [];
    const bend = (x) => Math.sign(x) * Math.pow(Math.abs(x), power);
    rows.forEach(([y, w, d, cx = 0, cz = 0], j) => {
      for (let k = 0; k <= n; k++) {
        const a = (k * 2 * pi) / n;
        pts.push(cx + w * bend(Math.cos(a)), y, cz + d * bend(Math.sin(a)));
        uv.push(k / n, j / (rows.length - 1));
        const i = j * (n + 1) + k;
        if (k < n && j > 0) idx.push(i - n - 1, i, i + 1, i - n - 1, i + 1, i - n);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    put(mat, g, undefined, rot);
  }
  const handle = (w, y, h, z) => {
    cord(
      'edge',
      [
        [-w, y, z],
        [-w * 0.85, y + h * 0.62, z],
        [-w * 0.48, y + h * 0.93, z],
        [0, y + h, z],
        [w * 0.48, y + h * 0.93, z],
        [w * 0.85, y + h * 0.62, z],
        [w, y, z],
      ],
      0.036
    );
    for (const s of [-1, 1]) {
      ring([s * w, y - 0.036, z], 0.047, 0.012);
      pad('edge', [s * w, y - 0.125, z], [0.078, 0.137, 0.037], 0.016);
      stud(s * w, y - 0.15, z + Math.sign(z) * 0.022);
    }
  };
  const lock = (y, z) => {
    pad('gold', [0, y, z], [0.23, 0.12, 0.034], 0.014);
    pad('lining', [0, y, z + 0.02], [0.12, 0.05, 0.014], 0.007);
    pad('gold', [0, y, z + 0.039], [0.081, 0.038, 0.037], 0.014);
  };
  const zip = (y, z, w) => {
    pad('lining', [0, y, z], [2 * w, 0.028, 0.016], 0.006);
    pad('gold', [0, y, z + 0.007], [2 * w, 0.011, 0.009], 0.004);
    pad('gold', [w * 0.78, y - 0.044, z + 0.023], [0.028, 0.108, 0.016], 0.008, [0, 0, 0.35]);
  };
  switch (preset) {
    case 'crossbody':
      pad('edge', [0, 0, 0], [1.35, 0.862, 0.356], 0.16);
      pad('calf', [0, 0, 0.129], [1.35, 0.852, 0.206], 0.095);
      panel(
        'calf',
        [
          [-0.65, 0.366],
          [0.65, 0.366],
          [0.643, 0.012],
          [0.52, -0.12],
          [0, -0.22],
          [-0.52, -0.12],
          [-0.643, 0.012],
        ],
        0.239,
        0.025,
        0.018,
        true
      );
      for (const side of [-1, 1]) {
        ring([side * 0.683, 0.284, 0], 0.068, 0.014);
        pad('edge', [side * 0.666, 0.177, 0], [0.07, 0.156, 0.137]);
      }
      cord(
        'edge',
        [
          [-0.71, 0.332, 0],
          [-0.738, 0.786, -0.05],
          [-0.472, 1.062, -0.194],
          [0.26, 0.99, -0.165],
          [0.617, 0.792, -0.07],
          [0.71, 0.33, 0],
        ],
        0.034
      );
      lock(-0.125, 0.287);
      zip(0.103, -0.191, 0.448);
      break;
    case 'accessory':
      ring([0, 0.53, 0], 0.319, 0.037);
      ring([0, 0.53, 0.041], 0.317, 0.022);
      pad('edge', [0, -0.27, 0.03], [0.55, 1.08, 0.139], 0.064);
      panel(
        'calf',
        [
          [-0.25, 0.237],
          [0.25, 0.237],
          [0.25, -0.698],
          [0.185, -0.782],
          [-0.185, -0.782],
          [-0.25, -0.698],
        ],
        0.099,
        0.026,
        0.01,
        true
      );
      pad('edge', [0, 0.181, 0.142], [0.295, 0.336, 0.067], 0.032);
      stud(0, 0.113, 0.169, 0.058);
      ring([0, -0.49, 0.132], 0.092, 0.01);
      break;
    case 'wallet':
      pad('edge', [0, 0, 0], [1.54, 1, 0.13], 0.064);
      pad('lining', [0, 0, 0.061], [1.49, 0.94, 0.059]);
      panel(
        'calf',
        [
          [-0.73, -0.45],
          [-0.73, 0.44],
          [-0.7, 0.475],
          [0.7, 0.475],
          [0.74, 0.44],
          [0.74, -0.44],
          [0.7, -0.475],
          [-0.7, -0.475],
        ],
        0.082,
        0.04,
        0.018,
        true
      );
      for (let i = 0; i < 2; i++)
        panel(
          i ? 'calf' : 'edge',
          [
            [-0.71, -0.44],
            [-0.71, 0.22 - i * 0.18],
            [0.7, 0.08 - i * 0.18],
            [0.7, -0.44],
          ],
          0.147 + i * 0.046,
          0.026,
          0.009,
          true
        );
      pad('edge', [0.59, 0, 0.245], [0.37, 0.22, 0.045], 0.02);
      stud(0.5, 0, 0.27, 0.051);
      break;
    case 'belt':
      for (let i = 0; i < 4; i++) {
        const r = 0.76 - i * 0.066;
        put('calf', new T.CylinderGeometry(r, r, 0.34, 64, 1, true));
        put(
          'edge',
          new T.CylinderGeometry(r - 0.041, r - 0.041, 0.34, 64, 1, true, 0, pi * 2).scale(-1, 1, 1)
        );
        for (const s of [-1, 1]) ring([0, s * 0.17, 0], r - 0.02, 0.023, [pi / 2, 0, 0], 'edge');
      }
      pad('calf', [-0.31, 0, 0.746], [0.7, 0.334, 0.067]);
      for (const s of [-1, 1]) {
        pad('gold', [0.19, s * 0.197, 0.802], [0.5, 0.053, 0.06]);
        pad('gold', [0.19 + s * 0.237, 0, 0.802], [0.055, 0.395, 0.06]);
      }
      pad('gold', [0.17, 0, 0.84], [0.536, 0.036, 0.04]);
      pad('edge', [-0.21, 0, 0.786], [0.102, 0.372, 0.075]);
      for (const x of [-0.53, -0.39]) stud(x, 0, 0.784, 0.019, 'lining');
      break;
    case 'backpack':
      pad('calf', [0, 0, 0], [1.18, 1.47, 0.56], 0.238);
      for (const s of [-1, 1]) {
        cord(
          'edge',
          [
            [s * 0.29, 0.6, -0.19],
            [s * 0.38, 0.39, -0.55],
            [s * 0.45, -0.25, -0.59],
            [s * 0.44, -0.62, -0.18],
          ],
          0.062
        );
        pad('edge', [s * 0.567, -0.31, 0], [0.12, 0.5, 0.36], 0.053);
      }
      cord(
        'edge',
        [
          [-0.15, 0.68, 0],
          [-0.105, 0.86, 0],
          [0.105, 0.86, 0],
          [0.15, 0.68, 0],
        ],
        0.028
      );
      pad('edge', [0, -0.284, 0.28], [0.98, 0.61, 0.19], 0.09);
      pad('calf', [0, -0.276, 0.35], [0.951, 0.59, 0.125], 0.06);
      zip(-0.11, 0.414, 0.406);
      pad('gold', [0, 0.296, 0.283], [0.18, 0.06, 0.017]);
      cord(
        'gold',
        [
          [-0.586, 0.025, 0],
          [-0.564, 0.55, 0],
          [-0.44, 0.713, 0],
          [0, 0.734, 0],
          [0.44, 0.713, 0],
          [0.564, 0.55, 0],
          [0.586, 0.025, 0],
        ],
        0.009
      );
      break;
    case 'laptop_bag':
    case 'travel_bag': {
      const travel = preset === 'travel_bag',
        z = travel ? 0.426 : 0.166;
      pad('edge', [0, 0, 0], [1.91, 1.04, 2 * z], travel ? 0.235 : 0.107);
      pad('calf', [0, 0, 0], [1.87, 1.02, 2 * z + 0.017], travel ? 0.21 : 0.103);
      for (const s of [-1, 1]) {
        handle(0.396, 0.578, 0.29, z * s * 0.69);
        for (const x of [-0.396, 0.396]) {
          pad('edge', [x, -0.023, s * z], [0.101, 0.96, 0.066], 0.028);
          stud(x, 0.29, s * (z + 0.038));
        }
        pad('gold', [s * 0.914, 0.272, 0], [0.12, 0.039, 0.2]);
        for (const t of [-1, 1])
          pad('gold', [s * 0.66, -0.526, t * z * 0.56], [0.077, 0.032, 0.055]);
      }
      if (!travel) {
        panel(
          'calf',
          [
            [-0.845, 0.17],
            [0.845, 0.17],
            [0.845, -0.417],
            [-0.845, -0.417],
          ],
          z + 0.035,
          0.018,
          0.012,
          true
        );
        zip(0.099, z + 0.067, 0.735);
      } else {
        for (const x of [-0.767, 0.767]) {
          const pts = Array.from({ length: 40 }, (_, i) => {
            const a = (i * pi) / 20;
            const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.43);
            return [x, 0.515 * f(Math.cos(a)), 0.435 * f(Math.sin(a))];
          });
          cord('edge', pts, 0.016, true);
        }
      }
      pad('gold', [0, 0.204, z + 0.019], [0.172, 0.056, 0.02]);
      pad('gold', [0, 0.52, 0], [1.62, 0.016, 0.024]);
      break;
    }
    case 'footwear': {
      // Local Y is the length of the last. Rotate the completed sections onto the sole.
      const stations = [
        [-0.95, 0.013, 0.015, 0, 0.09],
        [-0.9, 0.199, 0.079, 0, 0.117],
        [-0.72, 0.294, 0.103, 0, 0.135],
        [-0.43, 0.33, 0.135, 0, 0.16],
        [-0.18, 0.31, 0.177, 0, 0.2],
        [0.11, 0.264, 0.22, 0, 0.254],
        [0.31, 0.248, 0.195, 0, 0.217],
        [0.65, 0.274, 0.189, 0, 0.209],
        [0.8, 0.188, 0.149, 0, 0.177],
        [0.85, 0.001, 0.001, 0, 0.15],
      ];
      const rot = [-pi / 2, -pi / 2, 0];
      loft(
        'lining',
        stations.map(([y, w]) => [y, w + 0.025, 0.05, 0, -0.012]),
        0.48,
        rot
      );
      loft('calf', stations, 0.77, rot);
      pad('lining', [0.57, -0.071, 0], [0.5, 0.12, 0.48], 0.057);
      const mouth = new T.SphereGeometry(1, 28, 14);
      mouth.scale(0.285, 0.068, 0.16);
      put('lining', mouth, [0.435, 0.377, 0], [0, 0, -0.1]);
      cord(
        'edge',
        [
          [-0.048, 0.206, -0.28],
          [-0.065, 0.384, -0.159],
          [-0.07, 0.41, 0],
          [-0.065, 0.384, 0.159],
          [-0.048, 0.206, 0.28],
        ],
        0.042
      );
      cord(
        'gold',
        [
          [-0.083, 0.401, -0.149],
          [-0.083, 0.45, 0],
          [-0.083, 0.401, 0.149],
        ],
        0.014
      );
      for (const s of [-1, 1])
        cord(
          'edge',
          [
            [-0.85, 0.177, 0],
            [-0.716, 0.202, s * 0.204],
            [-0.43, 0.258, s * 0.223],
            [-0.08, 0.351, s * 0.184],
          ],
          0.01
        );
      break;
    }
    case 'jacket':
      loft(
        'calf',
        [
          [-0.779, 0, 0],
          [-0.762, 0.466, 0.204],
          [-0.656, 0.466, 0.205],
          [-0.571, 0.437, 0.188],
          [-0.17, 0.483, 0.196],
          [0.28, 0.546, 0.223],
          [0.54, 0.536, 0.19],
          [0.651, 0.242, 0.153],
          [0.654, 0.001, 0.001],
        ],
        0.55
      );
      for (const s of [-1, 1]) {
        loft(
          'calf',
          [
            [-0.76, 0, 0, s * 0.705],
            [-0.743, 0.118, 0.118, s * 0.705],
            [-0.6, 0.116, 0.126, s * 0.693],
            [-0.117, 0.154, 0.158, s * 0.654],
            [0.03, 0.14, 0.141, s * 0.649],
            [0.438, 0.186, 0.192, s * 0.522],
            [0.543, 0.153, 0.151, s * 0.487],
            [0.589, 0.005, 0.005, s * 0.463],
          ],
          0.78
        );
        panel(
          'edge',
          [
            [0, 0.263],
            [s * 0.329, 0.504],
            [s * 0.166, 0.707],
            [s * 0.027, 0.59],
          ],
          0.204
        );
        pad('gold', [s * 0.301, -0.385, 0.199], [0.015, 0.305, 0.013], 0.005, [0, 0, -s * 0.42]);
        stud(0.26 * s, 0.504, 0.244);
        pad('edge', [s * 0.705, -0.695, 0], [0.243, 0.116, 0.267]);
      }
      pad('edge', [0, -0.711, 0], [0.948, 0.136, 0.437]);
      pad('gold', [0, -0.176, 0.228], [0.02, 1.163, 0.021]);
      break;
    default:
      loft(
        'edge',
        [
          [-0.616, 0.001, 0.001],
          [-0.611, 0.735, 0.257],
          [-0.52, 0.767, 0.274],
          [0.213, 0.669, 0.198],
          [0.3, 0.633, 0.162],
          [0.31, 0.001, 0.001],
        ],
        0.27
      );
      for (const s of [-1, 1]) {
        const front = [
          [-0.725, -0.586],
          [-0.749, -0.536],
          [-0.641, 0.244],
          [-0.61, 0.287],
          [0.61, 0.287],
          [0.641, 0.244],
          [0.749, -0.536],
          [0.725, -0.586],
        ];
        panel('calf', front, s > 0 ? 0.242 : -0.296, 0.04, 0.015, true);
        handle(0.351, 0.426, 0.474, s * 0.207);
        for (const x of [-0.35, 0.35]) {
          pad('edge', [x, 0.284, s * 0.236], [0.086, 0.11, 0.059], 0.022);
          stud(x, 0.287, s * 0.268);
        }
        for (const x of [-0.594, 0.594]) pad('gold', [x, -0.627, s * 0.167], [0.068, 0.035, 0.068]);
      }
      panel(
        'edge',
        [
          [-0.63, 0.256],
          [0.63, 0.256],
          [0.67, -0.023],
          [0.2, -0.16],
          [-0.2, -0.16],
          [-0.67, -0.023],
        ],
        0.3,
        0.018,
        0.014
      );
      panel(
        'calf',
        [
          [-0.622, 0.264],
          [0.622, 0.264],
          [0.661, -0.008],
          [0.2, -0.144],
          [-0.2, -0.144],
          [-0.661, -0.008],
        ],
        0.322,
        0.022,
        0.012,
        true
      );
      panel(
        'edge',
        [
          [-0.087, 0.266],
          [0.087, 0.266],
          [0.087, -0.248],
          [0.066, -0.27],
          [-0.066, -0.27],
          [-0.087, -0.248],
        ],
        0.36,
        0.014,
        0.009,
        true
      );
      lock(-0.123, 0.402);
      zip(0.061, -0.316, 0.469);
      cord(
        'edge',
        [
          [0.539, 0.335, 0.17],
          [0.585, 0.281, 0.361],
          [0.609, 0.057, 0.391],
        ],
        0.009
      );
      pad('calf', [0.609, 0.019, 0.393], [0.104, 0.185, 0.024], 0.011, [0, 0, 0.09]);
      stud(0.603, 0.083, 0.411, 0.01);
  }
  const root = new T.Group();
  for (const [key, m] of Object.entries(materials)) {
    const batch = parts[key];
    if (!batch) {
      m.dispose();
      continue;
    }
    const merged = mergeGeometries(batch);
    const geometry = mergeVertices(merged);
    root.add(new T.Mesh(geometry, m));
    merged.dispose();
    batch.forEach((g) => g.dispose());
  }
  return root;
}
