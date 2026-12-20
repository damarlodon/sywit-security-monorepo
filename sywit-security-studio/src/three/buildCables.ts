import * as THREE from 'three';
import type { SecurityMode } from '../data/architecture';
import type { LayoutMap } from './workbenchThemes';

export interface Cable3DEntry {
  id: string;
  fromNode: string;
  toNode: string;
  fromOffset: [number, number, number];
  toOffset: [number, number, number];
  arcHeight: number;
  sideBow: number;
  radius: number;
  visibleIn: ('all' | 1 | 2 | 3)[];
  group: THREE.Group;
  tubeMesh: THREE.Mesh;
  tubeMat: THREE.MeshStandardMaterial;
  socketMeshes: THREE.Mesh[];
  socketMats: THREE.MeshStandardMaterial[];
  curve: THREE.CatmullRomCurve3;
  packets: { mesh: THREE.Mesh; offset: number; speed: number }[];
  badgePos: THREE.Vector3;
  badgeT: number;
  badgeOffset: [number, number, number];
  control: boolean;
  speed: number;
  colorFn: (mode: SecurityMode) => number;
  labelFn?: (mode: SecurityMode) => string;
  labelColorFn?: (mode: SecurityMode) => string;
}

interface CableDef {
  id: string;
  fromNode: string;
  toNode: string;
  fromOffset: [number, number, number];
  toOffset: [number, number, number];
  arcHeight?: number;
  sideBow?: number;
  radius?: number;
  control?: boolean;
  packetCount?: number;
  speed?: number;
  visibleIn: ('all' | 1 | 2 | 3)[];
  colorFn: (mode: SecurityMode) => number;
  labelFn?: (mode: SecurityMode) => string;
  labelColorFn?: (mode: SecurityMode) => string;
  badgeT?: number;
  badgeOffset?: [number, number, number];
}

// Tasteful matte physical silicone jumper-wire palette (no neon!)
const COL_OK = 0x248a5e;
const COL_WARN = 0xcc8b24;
const COL_ERR = 0xc23c37;
const COL_VPN = 0x6f5bc2;
const COL_CLOUD = 0x3b7ec2;
const COL_CTRL = 0x637587;

const CABLE_DEFS: CableDef[] = [
  // STAGE 1 ONLY: Direct Browser -> Sywit Web (:8000) bypassing Nginx
  {
    id: 'stage1-direct',
    fromNode: 'host-browser',
    toNode: 'sywit-web',
    fromOffset: [1.75, 0.14, -0.05],
    toOffset: [-1.65, 0.14, -0.35],
    arcHeight: 1.05,
    sideBow: -1.65,
    visibleIn: [1],
    packetCount: 3,
    speed: 0.34,
    colorFn: () => COL_OK,
    labelFn: () => 'DIRECT :8000 (Tanpa Nginx)',
    labelColorFn: () => '#1f7a53',
    badgeT: 0.5,
    badgeOffset: [0, 0.42, 0],
  },

  // STAGE 2 + ALL: Browser -> Nginx Gateway (:80)
  {
    id: 'browser-nginx',
    fromNode: 'host-browser',
    toNode: 'nginx-gateway',
    fromOffset: [1.75, 0.12, 0.55],
    toOffset: [-2.05, 0.12, -0.95],
    arcHeight: 0.14,
    sideBow: -0.25,
    visibleIn: ['all', 2],
    packetCount: 2,
    speed: 0.32,
    colorFn: () => COL_OK,
    labelFn: () => 'HTTP :80 (200)',
    labelColorFn: () => '#1f7a53',
    badgeT: 0.48,
    badgeOffset: [0, 0.44, 0],
  },

  // STAGE 3 + ALL: Cloudflare Tunnel -> Nginx
  {
    id: 'cf-nginx',
    fromNode: 'cloudflare-tunnel',
    toNode: 'nginx-gateway',
    fromOffset: [0.0, 0.12, 1.15],
    toOffset: [0.0, 0.12, -1.55],
    arcHeight: 0.14,
    sideBow: 0.0,
    visibleIn: ['all', 3],
    packetCount: 2,
    speed: 0.38,
    colorFn: () => COL_WARN,
    labelFn: () => 'HTTPS→:80',
    labelColorFn: () => '#b57414',
    badgeT: 0.46,
    badgeOffset: [3.35, 0.38, 0.2],
  },

  // STAGE 3 + ALL: WireGuard VPN (ESP32-S3) -> Nginx
  {
    id: 'vpn-nginx',
    fromNode: 'wireguard-vpn',
    toNode: 'nginx-gateway',
    fromOffset: [1.9, 0.12, 0.0],
    toOffset: [-2.05, 0.12, 0.1],
    arcHeight: 0.14,
    sideBow: 0.0,
    visibleIn: ['all', 3],
    packetCount: 2,
    speed: 0.36,
    colorFn: (m) => (m === 'secure' ? COL_ERR : COL_VPN),
    labelFn: (m) => (m === 'secure' ? 'BLOCK 403' : 'UNFILTERED'),
    labelColorFn: (m) => (m === 'secure' ? '#b8322e' : '#5e4aa8'),
    badgeT: 0.5,
    badgeOffset: [0, 0.44, 0],
  },

  // STAGE 2 + ALL: External DDoS Cluster -> Nginx
  {
    id: 'ext-nginx',
    fromNode: 'ext-bots',
    toNode: 'nginx-gateway',
    fromOffset: [1.4, 0.12, -1.4],
    toOffset: [-2.05, 0.12, 0.8],
    arcHeight: 0.16,
    sideBow: -0.75,
    visibleIn: ['all', 2],
    packetCount: 3,
    speed: 0.65,
    colorFn: () => COL_ERR,
    labelFn: (m) => (m === 'secure' ? '403 DENY' : 'FLOOD→504'),
    labelColorFn: () => '#b8322e',
    badgeT: 0.46,
    badgeOffset: [0, 0.44, 0],
  },

  // STAGE 2 + ALL: Internal LAN Bots -> Nginx
  {
    id: 'int-nginx',
    fromNode: 'int-bots',
    toNode: 'nginx-gateway',
    fromOffset: [0.9, 0.12, -1.05],
    toOffset: [-0.4, 0.12, 1.5],
    arcHeight: 0.14,
    sideBow: 0.25,
    visibleIn: ['all', 2],
    packetCount: 2,
    speed: 0.48,
    colorFn: () => COL_WARN,
    labelFn: (m) => (m === 'secure' ? 'LOLOS → 429' : 'NO LIMIT→504'),
    labelColorFn: () => '#b57414',
    badgeT: 0.3,
    badgeOffset: [-0.85, 0.4, 0.1],
  },

  // STAGE 2 + ALL: Locust Master thin jumper control wires
  {
    id: 'locust-int',
    fromNode: 'locust-master',
    toNode: 'int-bots',
    fromOffset: [-1.45, 0.08, 0.0],
    toOffset: [2.25, 0.08, 0.0],
    arcHeight: 0.06,
    sideBow: 0.0,
    radius: 0.048,
    control: true,
    packetCount: 1,
    speed: 0.28,
    visibleIn: ['all', 2],
    colorFn: () => COL_CTRL,
  },
  {
    id: 'locust-ext',
    fromNode: 'locust-master',
    toNode: 'ext-bots',
    fromOffset: [-0.55, 0.08, 1.32],
    toOffset: [0.75, 0.08, 1.32],
    arcHeight: 0.05,
    sideBow: 0.95,
    radius: 0.048,
    control: true,
    packetCount: 1,
    speed: 0.24,
    visibleIn: ['all', 2],
    colorFn: () => COL_CTRL,
  },

  // STAGE 2 + 3 + ALL: Nginx -> Sywit Web (:8000 internal only)
  {
    id: 'nginx-web',
    fromNode: 'nginx-gateway',
    toNode: 'sywit-web',
    fromOffset: [2.05, 0.12, -0.35],
    toOffset: [-1.65, 0.12, 0.35],
    arcHeight: 0.14,
    sideBow: 0.0,
    visibleIn: ['all', 2, 3],
    packetCount: 2,
    speed: 0.4,
    colorFn: (m) => (m === 'secure' ? COL_OK : COL_ERR),
    labelFn: () => ':8000',
    labelColorFn: (m) => (m === 'secure' ? '#1f7a53' : '#b8322e'),
    badgeT: 0.52,
    badgeOffset: [0, 0.44, 0],
  },

  // STAGE 1 + 2 + ALL: Sywit Web -> PostgreSQL DB (:5432, locked inside shared corp-app-bundle!)
  {
    id: 'web-db',
    fromNode: 'sywit-web',
    toNode: 'sywit-db',
    fromOffset: [0.0, 0.14, 1.38],
    toOffset: [0.0, 0.14, -1.28],
    arcHeight: 0.14,
    sideBow: 0.0,
    visibleIn: ['all', 1, 2],
    packetCount: 2,
    speed: 0.38,
    colorFn: () => COL_OK,
    labelFn: () => 'SQL :5432',
    labelColorFn: () => '#1f7a53',
    badgeT: 0.62,
    badgeOffset: [-2.35, 0.25, 0.55],
  },

  // STAGE 3 + ALL: Sywit Web -> Azure Cloud
  {
    id: 'web-azure',
    fromNode: 'sywit-web',
    toNode: 'azure-cloud',
    fromOffset: [1.65, 0.12, 0.35],
    toOffset: [-1.05, 0.12, -0.55],
    arcHeight: 0.14,
    sideBow: 0.0,
    visibleIn: ['all', 3],
    packetCount: 2,
    speed: 0.34,
    colorFn: () => COL_CLOUD,
    labelFn: () => 'Blob / PG',
    labelColorFn: () => '#2d6ea8',
    badgeT: 0.48,
    badgeOffset: [0, 0.44, 0],
  },
];

function computeCurve(def: {
  fromNode: string;
  toNode: string;
  fromOffset: [number, number, number];
  toOffset: [number, number, number];
  arcHeight: number;
  sideBow: number;
}, layout: LayoutMap): { start: THREE.Vector3; end: THREE.Vector3; curve: THREE.CatmullRomCurve3 } {
  const a = layout[def.fromNode] ?? { x: 0, z: 0 };
  const b = layout[def.toNode] ?? { x: 0, z: 0 };
  const start = new THREE.Vector3(a.x + def.fromOffset[0], def.fromOffset[1], a.z + def.fromOffset[2]);
  const end = new THREE.Vector3(b.x + def.toOffset[0], def.toOffset[1], b.z + def.toOffset[2]);

  const dir = new THREE.Vector3().subVectors(end, start);
  const len = Math.max(dir.length(), 0.01);
  // Perpendicular horizontal vector for graceful natural tabletop wire bow
  const perp = new THREE.Vector3(-dir.z / len, 0, dir.x / len);

  const mid1 = new THREE.Vector3().lerpVectors(start, end, 0.32);
  mid1.y += def.arcHeight * 0.88;
  mid1.addScaledVector(perp, def.sideBow * 0.72);

  const mid2 = new THREE.Vector3().lerpVectors(start, end, 0.68);
  mid2.y += def.arcHeight * 0.88;
  mid2.addScaledVector(perp, def.sideBow * 0.72);

  const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
  return { start, end, curve };
}

export function buildAllCables(initialLayout: LayoutMap): Cable3DEntry[] {
  const socketGeo = new THREE.CylinderGeometry(0.115, 0.14, 0.16, 14);
  const packetGeo = new THREE.SphereGeometry(0.11, 14, 12);

  return CABLE_DEFS.map((def) => {
    const group = new THREE.Group();
    const arcHeight = def.arcHeight ?? 0.14;
    const sideBow = def.sideBow ?? 0.0;
    const radius = def.radius ?? 0.088;
    const badgeT = def.badgeT ?? 0.5;
    const badgeOffset: [number, number, number] = def.badgeOffset ?? [0, 0.44, 0];

    const { start, end, curve } = computeCurve(
      {
        fromNode: def.fromNode,
        toNode: def.toNode,
        fromOffset: def.fromOffset,
        toOffset: def.toOffset,
        arcHeight,
        sideBow,
      },
      initialLayout
    );

    const initialColor = new THREE.Color(def.colorFn('secure'));

    // Physical matte-satin silicone jumper wire (NO additive neon shader!)
    const tubeMat = new THREE.MeshStandardMaterial({
      color: initialColor.clone(),
      roughness: 0.46,
      metalness: 0.08,
    });
    const tubeGeo = new THREE.TubeGeometry(curve, 36, radius, 10, false);
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.castShadow = true;
    tubeMesh.receiveShadow = true;
    group.add(tubeMesh);

    // Molded dark-charcoal/colored physical cable plug collars at both endpoints
    const socketMeshes: THREE.Mesh[] = [];
    const socketMats: THREE.MeshStandardMaterial[] = [];
    if (!def.control) {
      [start, end].forEach((pt) => {
        const sMat = new THREE.MeshStandardMaterial({
          color: 0x2c3336,
          roughness: 0.48,
          metalness: 0.25,
        });
        const sock = new THREE.Mesh(socketGeo, sMat);
        sock.position.copy(pt);
        sock.castShadow = true;
        group.add(sock);
        socketMeshes.push(sock);
        socketMats.push(sMat);
      });
    }

    // Glossy tactile bead markers gliding along the jumper wire to show traffic direction
    const packets: Cable3DEntry['packets'] = [];
    const pCount = def.packetCount ?? 2;
    for (let i = 0; i < pCount; i += 1) {
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xfbfaf6,
        emissive: initialColor.clone(),
        emissiveIntensity: 0.22,
        roughness: 0.2,
        metalness: 0.08,
      });
      const mesh = new THREE.Mesh(packetGeo, pMat);
      if (def.control) mesh.scale.setScalar(0.66);
      mesh.castShadow = true;
      group.add(mesh);
      packets.push({
        mesh,
        offset: i / pCount,
        speed: def.speed ?? 0.35,
      });
    }

    const badgePos = curve.getPointAt(badgeT).clone();
    badgePos.x += badgeOffset[0];
    badgePos.y += badgeOffset[1];
    badgePos.z += badgeOffset[2];

    return {
      id: def.id,
      fromNode: def.fromNode,
      toNode: def.toNode,
      fromOffset: def.fromOffset,
      toOffset: def.toOffset,
      arcHeight,
      sideBow,
      radius,
      visibleIn: def.visibleIn,
      group,
      tubeMesh,
      tubeMat,
      socketMeshes,
      socketMats,
      curve,
      packets,
      badgePos,
      badgeT,
      badgeOffset,
      control: Boolean(def.control),
      speed: def.speed ?? 0.35,
      colorFn: def.colorFn,
      labelFn: def.labelFn,
      labelColorFn: def.labelColorFn,
    };
  });
}

/** Recompute a cable's curve, TubeGeometry, plug collars, and status pill position after dragging a miniature. */
export function updateCableGeometry(entry: Cable3DEntry, layout: LayoutMap): void {
  const { start, end, curve } = computeCurve(
    {
      fromNode: entry.fromNode,
      toNode: entry.toNode,
      fromOffset: entry.fromOffset,
      toOffset: entry.toOffset,
      arcHeight: entry.arcHeight,
      sideBow: entry.sideBow,
    },
    layout
  );

  entry.curve = curve;
  const oldGeo = entry.tubeMesh.geometry;
  entry.tubeMesh.geometry = new THREE.TubeGeometry(curve, 36, entry.radius, 10, false);
  oldGeo.dispose();

  if (entry.socketMeshes.length === 2) {
    entry.socketMeshes[0].position.copy(start);
    entry.socketMeshes[1].position.copy(end);
  }

  entry.badgePos.copy(curve.getPointAt(entry.badgeT));
  entry.badgePos.x += entry.badgeOffset[0];
  entry.badgePos.y += entry.badgeOffset[1];
  entry.badgePos.z += entry.badgeOffset[2];
}
