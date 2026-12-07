import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { T };
export const TAU = 2 * Math.PI;
export const mod = (n, m) => ((n % m) + m) % m;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export function smooth(a, b, value) {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const random = randomSource(374822);
export const pick = list => list[Math.floor(random() * list.length)];

export function canvas(w, h, draw) {
  const surface = document.createElement('canvas');
  surface.width = w;
  surface.height = h;
  draw(surface.getContext('2d'), w, h);
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function grain(ctx, w, h, rand, intensity, base) {
  const image = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = (rand() - .5) * intensity + base;
    for (let c = 0; c < 3; c++) image.data[i + c] += v;
  }
  ctx.putImageData(image, 0, 0);
}

export function mineralMap(style, seed) {
  const rand = randomSource(seed);
  return canvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = { asphalt:'#747476', concrete:'#9b9994', rock:'#555456', roof:'#686766', tile:'#7f8481', metal:'#929196' }[style];
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const size = rand() * (style === 'asphalt' ? 5 : 18) + 1;
      const color = rand() > .52 ? '15,18,22' : '235,225,206';
      ctx.fillStyle = `rgba(${color},${rand() * .15})`;
      ctx.fillRect(rand() * w, rand() * h, size, size * (.2 + rand()));
    }
    if (style === 'concrete' || style === 'tile') {
      const grid = style === 'tile' ? 64 : 256;
      for (let y = 0; y < h; y += grid) {
        ctx.fillStyle = '#4d4e4f99';
        ctx.fillRect(0, y, w, 2);
        for (let x = 0; x < w; x += grid) {
          ctx.fillStyle = rand() > .5 ? '#25252d16' : '#d4d3d016';
          ctx.fillRect(x + 2, y + 3, grid - 3, grid - 3);
          ctx.fillStyle = '#25252d91';
          ctx.fillRect(x, y, 2, grid);
        }
      }
    }
    if (style === 'roof') {
      for (let y = 0; y < h; y += 23) {
        ctx.fillStyle = '#1715197c';
        ctx.fillRect(0, y, w, 1);
      }
    }
    if (style === 'metal') {
      for (let y = 0; y < h; y++) {
        ctx.fillStyle = rand() < .45 ? '#ffffff17' : '#16181c1b';
        ctx.fillRect(0, y, w, 1);
      }
    }
    grain(ctx, w, h, rand, style === 'asphalt' ? 75 : 50, 0);
  });
}

export function bricks(seed, base, rows, columns, stone = false) {
  const rand = randomSource(seed);
  return canvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = stone ? '#77706c' : '#4b4140';
    ctx.fillRect(0, 0, w, h);
    const bh = h / rows;
    const bw = w / columns;
    for (let row = 0; row < rows; row++) {
      for (let col = -1; col < columns; col++) {
        const x = col * bw + (row % 2) * bw / 2;
        const y = row * bh;
        const color = base.map(value => Math.round(value + (rand() - .5) * 25));
        ctx.fillStyle = `rgb(${color})`;
        ctx.fillRect(x + 1, y + 1, bw - 2, bh - 2);
        ctx.fillStyle = '#e7d3ab37';
        ctx.fillRect(x + 1, y + 1, bw - 3, 1);
        ctx.fillStyle = '#18121852';
        ctx.fillRect(x + 2, y + bh - 2, bw - 3, 1);
      }
    }
    for (let i = 0; i < 350; i++) {
      ctx.fillStyle = '#180e1234';
      ctx.fillRect(rand() * w, rand() * h, rand() * 22, rand() * 3);
    }
    grain(ctx, w, h, rand, 43, 0);
  });
}

export function mapped(texture, x, y) {
  const result = texture.clone();
  result.wrapS = result.wrapT = T.RepeatWrapping;
  result.repeat.set(x, y);
  return result;
}

export const solid = (color, roughness = .8, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
export const textured = (color, texture, strength = .065, roughness = .9, metalness = 0) =>
  new T.MeshStandardMaterial({ color, map: texture, bumpMap: texture, bumpScale: strength, roughness, metalness });
export const glow = (color, intensity = 1) => new T.MeshStandardMaterial({
  color, emissive: color, emissiveIntensity: intensity, roughness: .45
});

export const mats = {
  tar: textured('#797c84', mapped(mineralMap('asphalt', 1), 7, 2.4), .11, .71, .05),
  side: textured('#9d938b', mapped(mineralMap('concrete', 8), 17, 2.2), .09, .96),
  base: textured('#c2bdb1', mapped(mineralMap('concrete', 9), 10, 2), .12),
  floor: textured('#959d9e', mapped(mineralMap('tile', 10), 7, 2), .044, .64),
  steel: solid('#65747d', .47, .70),
  iron: solid('#333e47', .7, .45),
  black: solid('#15191e', .88),
  paint: solid('#c6c5ae', .88),
  yellow: solid('#ce9d41', .81),
  roof: textured('#828087', mapped(mineralMap('roof', 5), 2, 2), .06),
  amber: glow('#ffbc68', 3.2),
  tube: glow('#d0ebff', 2.7),
  green: glow('#51d29b', 2.8),
  red: glow('#ff4233', 2.6),
  blue: glow('#72caff', 1.18),
  cable: solid('#25272b', .86),
};

const sphere = new T.SphereGeometry(1, 10, 6);
const cube = new T.BoxGeometry(1, 1, 1);
const cyl = new T.CylinderGeometry(1, 1, 1, 12);
const forms = new Map();
const transform = new T.Object3D();
const direction = new T.Vector3();
const up = new T.Vector3(0, 1, 0);

export class Builder {
  constructor(root, batch = true) {
    this.root = root;
    this.batch = batch;
    this.batches = new Map();
  }

  shape(geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, shadow = true, quaternion) {
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(rx, ry, rz);
    if (quaternion) transform.quaternion.copy(quaternion);
    transform.updateMatrix();
    if (!this.batch) {
      const mesh = new T.Mesh(geo, mat);
      mesh.position.copy(transform.position);
      mesh.scale.copy(transform.scale);
      mesh.quaternion.copy(transform.quaternion);
      mesh.castShadow = shadow;
      mesh.receiveShadow = mat.userData.receiveShadow !== false;
      this.root.add(mesh);
      return mesh;
    }
    const key = mat.uuid + (shadow ? 's' : 'n');
    if (!this.batches.has(key)) this.batches.set(key, { mat, shadow, geometries: [] });
    const copy = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const attribute of Object.keys(copy.attributes)) {
      if (!['position', 'normal', 'uv', 'color'].includes(attribute)) copy.deleteAttribute(attribute);
    }
    this.batches.get(key).geometries.push(copy.applyMatrix4(transform.matrix));
  }

  box(m, x, y, z, w, h, d, ry = 0, shadow = true) {
    return this.shape(cube, m, x, y, z, w, h, d, 0, ry, 0, shadow);
  }

  bevel(m, x, y, z, w, h, d, radius = .08, ry = 0, shadow = true) {
    const key = [w, h, d, radius].join('/');
    if (!forms.has(key)) forms.set(key, new RoundedBoxGeometry(w, h, d, 1, radius));
    return this.shape(forms.get(key), m, x, y, z, 1, 1, 1, 0, ry, 0, shadow);
  }

  ball(m, x, y, z, rx, ry = rx, rz = rx, shadow = true) {
    return this.shape(sphere, m, x, y, z, rx, ry, rz, 0, 0, 0, shadow);
  }

  column(m, x, y, z, radius, h, shadow = true) {
    return this.shape(cyl, m, x, y, z, radius, h, radius, 0, 0, 0, shadow);
  }

  pipe(m, a, b, radius, shadow = true) {
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = direction.length();
    const quaternion = new T.Quaternion().setFromUnitVectors(up, direction.normalize());
    return this.shape(cyl, m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
      radius, length, radius, 0, 0, 0, shadow, quaternion);
  }

  tube(m, points, radius, segments = 24, shadow = true) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    return this.shape(new T.TubeGeometry(curve, segments, radius, 7, false), m, 0, 0, 0, 1, 1, 1, 0, 0, 0, shadow);
  }

  flush() {
    for (const { mat, shadow, geometries } of this.batches.values()) {
      const geo = mergeGeometries(geometries);
      const mesh = new T.Mesh(geo, mat);
      mesh.castShadow = shadow;
      mesh.receiveShadow = mat.userData.receiveShadow !== false;
      this.root.add(mesh);
      for (const part of geometries) part.dispose();
    }
    this.batches.clear();
    return this.root;
  }
}

const signs = new Map();
export function signMaterial(label, settings = {}) {
  const { color = '#fbdfaf', bg = '#222628', font = 'bold 55px Arial', sub = '', edge = '', lit = .34 } = settings;
  const key = JSON.stringify([label, color, bg, font, sub, edge, lit]);
  if (!signs.has(key)) {
    const texture = canvas(512, sub ? 144 : 112, (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      if (edge) {
        ctx.strokeStyle = edge;
        ctx.lineWidth = 5;
        ctx.strokeRect(8, 8, w - 16, h - 16);
      }
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(label, w / 2, sub ? h * .36 : h * .53, w - 40);
      if (sub) {
        ctx.font = '23px monospace';
        ctx.fillText(sub, w / 2, h * .74, w - 48);
      }
    });
    signs.set(key, new T.MeshStandardMaterial({ map: texture, color: 0xffffff, emissiveMap: texture,
      emissive: 0xffffff, emissiveIntensity: lit, roughness: .7, side: T.DoubleSide }));
  }
  return signs.get(key);
}

const panel = new T.PlaneGeometry(1, 1);
export function sign(b, label, x, y, z, w, h, settings, angle = 0) {
  b.shape(panel, signMaterial(label, settings), x, y, z, w, h, 1, 0, angle, 0, false);
}

const glowMap = canvas(128, 128, (ctx, w, h) => {
  const gradient = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
  gradient.addColorStop(0, '#ffffffed');
  gradient.addColorStop(.16, '#ffffffa0');
  gradient.addColorStop(.42, '#ffffff43');
  gradient.addColorStop(.76, '#ffffff0d');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
});
const glows = new Map();
export function haloMaterial(color, opacity, multiply = false) {
  const key = [color, opacity, multiply].join('/');
  if (!glows.has(key)) glows.set(key, new T.MeshBasicMaterial({
    color, map: glowMap, transparent: true, opacity, depthWrite: false,
    blending: multiply ? T.NormalBlending : T.AdditiveBlending, polygonOffset: true,
    polygonOffsetFactor: -1, toneMapped: false, side: T.DoubleSide
  }));
  return glows.get(key);
}

export function pool(b, x, y, z, w, d, color, opacity, dark = false, rotation = 0) {
  b.shape(panel, haloMaterial(color, opacity, dark), x, y, z, w, d, 1, -Math.PI / 2, 0, rotation, false);
}

export function aura(root, x, y, z, size, color, opacity = .32) {
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color, opacity, transparent: true,
    depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  root.add(sprite);
  return sprite;
}

export function customMesh(b, geo, mat, shadow = true) {
  return b.shape(geo, mat, 0, 0, 0, 1, 1, 1, 0, 0, 0, shadow);
}
