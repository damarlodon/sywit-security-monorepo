import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SecurityMode } from '../data/architecture';
import {
  createAlertScreenTexture,
  createBrushedMetalTexture,
  createBundlePlateTexture,
  createCabinetFrontTexture,
  createContactShadowTexture,
  createDashboardScreenTexture,
  createEsp32PcbTexture,
  createKeyboardTexture,
  createLiveOscilloscope,
  createRackFaceplateTexture,
  createServerPanelTexture,
} from './createWorkbenchTextures';

export interface Node3DEntry {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  activeInStages: (1 | 2 | 3)[];
  stageTag: 'STG-1' | 'STG-2' | 'STG-3';
  position: [number, number, number];
  padSize: [number, number];
  group: THREE.Group;
  hitBox: THREE.Mesh;
  padRingMat: THREE.MeshStandardMaterial;
  padTopMat: THREE.MeshStandardMaterial;
  labelOffset: THREE.Vector3;
  update?: (elapsed: number, securityMode: SecurityMode, active: boolean) => void;
  matSnapshots: {
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial | THREE.MeshBasicMaterial;
    baseOpacity: number;
    baseEmissiveIntensity: number;
    baseTransparent: boolean;
    baseDepthWrite: boolean;
  }[];
}

function makePad(
  width: number,
  depth: number,
  colorHex: string,
  shadowTex: THREE.CanvasTexture
): {
  padGroup: THREE.Group;
  ringMat: THREE.MeshStandardMaterial;
  topMat: THREE.MeshStandardMaterial;
} {
  const padGroup = new THREE.Group();

  // Subtle grounded contact shadow beneath the physical diorama plinth
  const baseShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.9, depth + 0.9),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    })
  );
  baseShadow.rotation.x = -Math.PI / 2;
  baseShadow.position.y = 0.006;
  padGroup.add(baseShadow);

  // Outer matte painted ABS plinth rim (no neon glow!)
  const ringMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 0.04,
    roughness: 0.56,
    metalness: 0.08,
    transparent: true,
    opacity: 0.98,
  });
  const base = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.22, 0.16, depth + 0.22, 3, 0.06),
    ringMat
  );
  base.position.y = 0.08;
  base.receiveShadow = true;
  base.castShadow = true;
  padGroup.add(base);

  // Matte light-slate / warm-stone recessed scale-model top plate
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xd9dbd7,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
    roughness: 0.84,
    metalness: 0.04,
  });
  const top = new THREE.Mesh(new RoundedBoxGeometry(width - 0.04, 0.1, depth - 0.04, 2, 0.04), topMat);
  top.position.y = 0.14;
  top.receiveShadow = true;
  padGroup.add(top);

  // Soft contact AO decal sitting directly under the miniature hardware
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.9, depth * 0.88),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.34,
    })
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.195;
  padGroup.add(ao);

  return { padGroup, ringMat, topMat };
}

/** Shared physical mounting plate locking Sywit Web Server + PostgreSQL 16 DB as ONE package. */
export function buildCorpBundlePlate(): { group: THREE.Group; tex: THREE.CanvasTexture; mats: { mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial; baseOpacity: number; baseTransparent: boolean; baseDepthWrite: boolean }[] } {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xcbd4cf,
    roughness: 0.78,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x2b7a5a,
    roughness: 0.52,
    metalness: 0.12,
  });
  const slab = new THREE.Mesh(new RoundedBoxGeometry(4.35, 0.1, 9.65, 2, 0.08), mat);
  slab.position.set(0, 0.05, 0);
  slab.receiveShadow = true;
  slab.castShadow = true;
  g.add(slab);

  // Corner mounting bolts/pegs to sell the physical baseplate look
  const boltMat = new THREE.MeshStandardMaterial({ color: 0x869196, metalness: 0.75, roughness: 0.3 });
  [
    [-1.92, -4.55],
    [1.92, -4.55],
    [-1.92, 4.55],
    [1.92, 4.55],
  ].forEach(([bx, bz]) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 6), boltMat);
    bolt.position.set(bx, 0.12, bz);
    g.add(bolt);
  });

  // Thin emerald edge trim strip around perimeter
  const n = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.04, 0.08), trimMat);
  n.position.set(0, 0.055, -4.83);
  const s = n.clone();
  s.position.z = 4.83;
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 9.7), trimMat);
  w.position.set(-2.18, 0.055, 0);
  const e = w.clone();
  e.position.x = 2.18;
  g.add(n, s, w, e);

  // Printed front cardstock label plate: "PAKET: SYWIT WEB + DB"
  const tex = createBundlePlateTexture();
  const labelMat = new THREE.MeshBasicMaterial({ map: tex });
  const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 0.54), labelMat);
  labelMesh.rotation.x = -Math.PI / 2;
  labelMesh.position.set(0, 0.106, 4.38);
  g.add(labelMesh);

  return {
    group: g,
    tex,
    mats: [
      { mat, baseOpacity: 1, baseTransparent: false, baseDepthWrite: true },
      { mat: trimMat, baseOpacity: 1, baseTransparent: false, baseDepthWrite: true },
      { mat: boltMat, baseOpacity: 1, baseTransparent: false, baseDepthWrite: true },
      { mat: labelMat, baseOpacity: 1, baseTransparent: false, baseDepthWrite: true },
    ],
  };
}

function createOfficeChair(darkMat: THREE.Material, chromeMat: THREE.Material): THREE.Group {
  const chair = new THREE.Group();
  // 5-star wheeled caster base
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.36), chromeMat);
    arm.position.set(Math.sin(angle) * 0.16, 0.08, Math.cos(angle) * 0.16);
    arm.rotation.y = angle;
    chair.add(arm);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 10), darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(angle) * 0.31, 0.045, Math.cos(angle) * 0.31);
    chair.add(wheel);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.44, 12), chromeMat);
  stem.position.y = 0.3;
  chair.add(stem);

  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.1, 0.62, 2, 0.04), darkMat);
  seat.position.y = 0.54;
  seat.castShadow = true;
  chair.add(seat);

  const back = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.68, 0.09, 2, 0.04), darkMat);
  back.position.set(0, 0.94, 0.27);
  back.rotation.x = -0.12;
  back.castShadow = true;
  chair.add(back);

  // Subtle armrests
  [-0.36, 0.36].forEach((ax) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), darkMat);
    post.position.set(ax, 0.64, 0.04);
    chair.add(post);
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.04, 0.34, 1, 0.015), darkMat);
    pad.position.set(ax, 0.75, 0.02);
    chair.add(pad);
  });

  return chair;
}

function createCloudMesh(colorHex: number, emissiveHex: number, scale = 1): THREE.Group {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.04,
    roughness: 0.62,
    metalness: 0.0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.45,
    transparent: true,
    opacity: 0.98,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0.28, 0, 0.56],
    [-0.48, 0.14, 0.06, 0.42],
    [0.5, 0.14, -0.04, 0.44],
    [-0.22, 0.46, -0.08, 0.36],
    [0.24, 0.42, 0.08, 0.34],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    cloud.add(m);
  });
  const flatBase = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.28, 0.68, 2, 0.12), mat);
  flatBase.position.y = 0.06;
  cloud.add(flatBase);
  cloud.scale.setScalar(scale);
  return cloud;
}

function createTexturedCabinet(
  width: number,
  height: number,
  depth: number,
  frontTex: THREE.CanvasTexture
): THREE.Group {
  const g = new THREE.Group();
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x1b272c,
    roughness: 0.38,
    metalness: 0.72,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    emissive: 0xffffff,
    emissiveMap: frontTex,
    emissiveIntensity: 0.12,
    roughness: 0.54,
    metalness: 0.28,
  });
  const materials = [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat];
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), materials);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Subtle corner rails
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x60787b,
    metalness: 0.85,
    roughness: 0.3,
  });
  [
    [-width / 2, -depth / 2],
    [width / 2, -depth / 2],
    [-width / 2, depth / 2],
    [width / 2, depth / 2],
  ].forEach(([rx, rz]) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, height + 0.03, 0.055), railMat);
    rail.position.set(rx, height / 2, rz);
    g.add(rail);
  });
  return g;
}

function captureMaterials(root: THREE.Object3D): Node3DEntry['matSnapshots'] {
  const list: Node3DEntry['matSnapshots'] = [];
  const seen = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.nodeId) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (seen.has(m) || !m.visible) return;
        if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) {
          seen.add(m);
          list.push({
            mat: m,
            baseOpacity: m.opacity,
            baseEmissiveIntensity: m.emissiveIntensity ?? 0,
            baseTransparent: m.transparent,
            baseDepthWrite: m.depthWrite,
          });
        } else if (m instanceof THREE.MeshBasicMaterial) {
          seen.add(m);
          list.push({
            mat: m,
            baseOpacity: m.opacity,
            baseEmissiveIntensity: 0,
            baseTransparent: m.transparent,
            baseDepthWrite: m.depthWrite,
          });
        }
      });
    }
  });
  return list;
}

export interface NetworkZoneEntry {
  activeInStages: (1 | 2 | 3)[];
  mats: { mat: THREE.MeshBasicMaterial; baseOpacity: number }[];
}

/** Build subtle 3D Docker network perimeter brackets on the cutting-mat floor. */
export function buildNetworkZones(): { group: THREE.Group; entries: NetworkZoneEntry[] } {
  const zones = new THREE.Group();
  const entries: NetworkZoneEntry[] = [];
  const makeZone = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    color: number,
    activeInStages: (1 | 2 | 3)[]
  ) => {
    const g = new THREE.Group();
    const borderMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.34,
    });
    const fillMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.035,
      depthWrite: false,
    });
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.position.set(cx, 0.008, cz);
    g.add(fill);

    // Thin edge perimeter strips
    const thick = 0.06;
    const h = 0.025;
    const nEdge = new THREE.Mesh(new THREE.BoxGeometry(w, h, thick), borderMat);
    nEdge.position.set(cx, 0.014, cz - d / 2);
    const sEdge = nEdge.clone();
    sEdge.position.z = cz + d / 2;
    const wEdge = new THREE.Mesh(new THREE.BoxGeometry(thick, h, d), borderMat);
    wEdge.position.set(cx - w / 2, 0.014, cz);
    const eEdge = wEdge.clone();
    eEdge.position.x = cx + w / 2;
    g.add(nEdge, sEdge, wEdge, eEdge);

    // Bright corner L-bracket accents
    const cornerMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.78,
    });
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([sx, sz]) => {
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.04, 0.09), cornerMat);
      c1.position.set(cx + sx * (w / 2 - 0.32), 0.02, cz + sz * (d / 2));
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.65), cornerMat);
      c2.position.set(cx + sx * (w / 2), 0.02, cz + sz * (d / 2 - 0.32));
      g.add(c1, c2);
    });
    zones.add(g);
    entries.push({
      activeInStages,
      mats: [
        { mat: borderMat, baseOpacity: 0.34 },
        { mat: fillMat, baseOpacity: 0.035 },
        { mat: cornerMat, baseOpacity: 0.78 },
      ],
    });
  };

  // external_attacker_net (red)
  makeZone(-8.4, 5.5, 4.9, 4.1, 0xe85656, [2]);
  // corp_internal_net (emerald) — Sywit Web + PostgreSQL DB
  makeZone(6.4, 0.4, 4.9, 9.8, 0x2cc27e, [1, 2]);
  // corp_internal_net (emerald) — 4 PC Bots (LAN, 172.28.0.21-24)
  makeZone(-3.1, 5.5, 4.95, 2.75, 0x2cc27e, [2]);
  // edge_public_net (cyan) around Nginx Gateway
  makeZone(-0.2, 0.0, 5.4, 4.2, 0x4da3e8, [2, 3]);

  return { group: zones, entries };
}

export function buildAllArchitectureNodes(): Node3DEntry[] {
  const shadowTex = createContactShadowTexture();
  const dashTex = createDashboardScreenTexture();
  const redAlertTex = createAlertScreenTexture('#e85656', 'BOT FLOOD');
  const amberAlertTex = createAlertScreenTexture('#e5a93c', 'LAN WARN');
  const liveScope = createLiveOscilloscope();
  const espPcbTex = createEsp32PcbTexture();
  const serverPanelTex = createServerPanelTexture();
  const nginxFaceTex = createRackFaceplateTexture('#2cc27e', 8);
  const tunnelFaceTex = createRackFaceplateTexture('#e5a93c', 5);
  const routerFaceTex = createRackFaceplateTexture('#9b87f5', 4);
  const sywitCabTex = createCabinetFrontTexture('#38cf8e');
  const azureCabTex = createCabinetFrontTexture('#4da3e8');
  const redCabTex = createCabinetFrontTexture('#e85656');
  const brushedMetalTex = createBrushedMetalTexture();
  const keyboardTex = createKeyboardTexture();

  const aluminumMat = () =>
    new THREE.MeshStandardMaterial({ color: 0xbac7c4, roughness: 0.32, metalness: 0.78 });
  const chromeMat = () =>
    new THREE.MeshStandardMaterial({ color: 0xd0dad8, roughness: 0.18, metalness: 0.92 });
  const darkMetalMat = () =>
    new THREE.MeshStandardMaterial({ color: 0x212f33, roughness: 0.4, metalness: 0.72 });
  const rubberMat = () =>
    new THREE.MeshStandardMaterial({ color: 0x1a2022, roughness: 0.85, metalness: 0.08 });

  const makeEntry = (
    id: string,
    title: string,
    subtitle: string,
    accent: string,
    stageTag: 'STG-1' | 'STG-2' | 'STG-3',
    activeInStages: (1 | 2 | 3)[],
    position: [number, number, number],
    padSize: [number, number],
    buildHardware: (container: THREE.Group) => Node3DEntry['update']
  ): Node3DEntry => {
    const group = new THREE.Group();
    group.position.set(position[0], position[1], position[2]);

    const { padGroup, ringMat, topMat } = makePad(padSize[0], padSize[1], accent, shadowTex);
    group.add(padGroup);

    const hw = new THREE.Group();
    hw.position.y = 0.19;
    group.add(hw);
    const update = buildHardware(hw);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(padSize[0] + 0.35, 2.5, padSize[1] + 0.35),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.y = 1.05;
    hitBox.userData = { nodeId: id };
    group.add(hitBox);

    return {
      id,
      title,
      subtitle,
      accent,
      stageTag,
      activeInStages,
      position,
      padSize,
      group,
      hitBox,
      padRingMat: ringMat,
      padTopMat: topMat,
      labelOffset: new THREE.Vector3(0, 0.22, padSize[1] / 2 + 0.48),
      update,
      matSnapshots: captureMaterials(group),
    };
  };

  const nodes: Node3DEntry[] = [];

  // 1. Browser Host
  nodes.push(
    makeEntry(
      'host-browser',
      'Browser Host',
      '172.30.0.1 (NAT)',
      '#3bd8a4',
      'STG-1',
      [1, 2],
      [-8.5, 0, -4.9],
      [3.5, 2.7],
      (hw) => {
        const deskTop = new THREE.Mesh(new RoundedBoxGeometry(2.55, 0.09, 1.38, 2, 0.03), aluminumMat());
        deskTop.position.set(0, 0.84, -0.1);
        deskTop.castShadow = true;
        hw.add(deskTop);
        // Dark desk mat
        const mat = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.015, 0.62, 1, 0.006), rubberMat());
        mat.position.set(0.02, 0.895, 0.14);
        hw.add(mat);

        [
          [-1.12, -0.64],
          [1.12, -0.64],
          [-1.12, 0.42],
          [1.12, 0.42],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.82, 0.075), darkMetalMat());
          leg.position.set(lx, 0.41, lz);
          leg.castShadow = true;
          hw.add(leg);
        });

        // Sleek wide monitor
        const basePlate = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.04, 0.34, 2, 0.01), chromeMat());
        basePlate.position.set(0, 0.9, -0.45);
        hw.add(basePlate);
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.08), chromeMat());
        stand.position.set(0, 1.08, -0.48);
        hw.add(stand);
        const bezel = new THREE.Mesh(new RoundedBoxGeometry(1.86, 1.05, 0.08, 2, 0.02), darkMetalMat());
        bezel.position.set(0, 1.56, -0.42);
        bezel.castShadow = true;
        hw.add(bezel);
        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(1.74, 0.93),
          new THREE.MeshStandardMaterial({
            map: dashTex,
            emissive: 0xffffff,
            emissiveMap: dashTex,
            emissiveIntensity: 0.72,
            roughness: 0.22,
          })
        );
        screen.position.set(0, 1.56, -0.375);
        hw.add(screen);

        // Textured keyboard + mouse + tiny coffee mug
        const kb = new THREE.Mesh(
          new RoundedBoxGeometry(0.86, 0.035, 0.3, 1, 0.01),
          new THREE.MeshStandardMaterial({ map: keyboardTex, roughness: 0.5 })
        );
        kb.position.set(-0.08, 0.915, 0.14);
        hw.add(kb);
        const mouse = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.05, 0.22, 2, 0.02), aluminumMat());
        mouse.position.set(0.54, 0.92, 0.14);
        hw.add(mouse);
        const mug = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.075, 0.17, 14),
          new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.35 })
        );
        mug.position.set(-0.92, 0.97, 0.06);
        mug.castShadow = true;
        hw.add(mug);

        const chair = createOfficeChair(rubberMat(), chromeMat());
        chair.position.set(0.05, 0, 0.85);
        hw.add(chair);
        return undefined;
      }
    )
  );

  // 2. WireGuard VPN · Authentic ESP32-S3 DevKitC + dual-antenna router
  nodes.push(
    makeEntry(
      'wireguard-vpn',
      'WireGuard VPN · ESP32-S3',
      '10.8.0.0/24',
      '#9b87f5',
      'STG-3',
      [3],
      [-8.7, 0, 0.3],
      [3.8, 2.7],
      (hw) => {
        const esp = new THREE.Group();
        esp.position.set(-0.62, 0.24, 0.22);
        esp.rotation.y = 0.26;

        const pcb = new THREE.Mesh(
          new THREE.BoxGeometry(1.78, 0.07, 0.84),
          new THREE.MeshStandardMaterial({
            map: espPcbTex,
            roughness: 0.48,
            metalness: 0.28,
          })
        );
        pcb.castShadow = true;
        esp.add(pcb);

        // Silver RF shield can
        const shieldCan = new THREE.Mesh(
          new RoundedBoxGeometry(0.58, 0.12, 0.56, 2, 0.015),
          chromeMat()
        );
        shieldCan.position.set(-0.34, 0.095, 0);
        esp.add(shieldCan);

        // Voltage regulator IC + tactile EN/BOOT buttons
        const ic = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.14), rubberMat());
        ic.position.set(0.32, 0.06, -0.02);
        esp.add(ic);
        [-0.22, 0.22].forEach((bz) => {
          const btnBase = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.08), chromeMat());
          btnBase.position.set(0.55, 0.055, bz);
          const btnCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.04, 10), rubberMat());
          btnCap.position.set(0.55, 0.08, bz);
          esp.add(btnBase, btnCap);
        });

        // Blinking SMD power/status LEDs
        const ledGMat = new THREE.MeshStandardMaterial({
          color: 0x2cc27e,
          emissive: 0x2cc27e,
          emissiveIntensity: 1.5,
        });
        const ledG = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.04), ledGMat);
        ledG.position.set(0.16, 0.055, 0.22);
        esp.add(ledG);

        // USB-C port
        const usbC = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.085, 0.3, 1, 0.02), chromeMat());
        usbC.position.set(0.84, 0.075, 0.0);
        esp.add(usbC);

        // Dual gold pin headers (14 pins per side)
        const pinMat = new THREE.MeshStandardMaterial({
          color: 0xe6be54,
          metalness: 0.94,
          roughness: 0.2,
        });
        for (let i = 0; i < 14; i += 1) {
          const px = -0.74 + i * 0.11;
          [-0.36, 0.36].forEach((pz) => {
            const pin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.03), pinMat);
            pin.position.set(px, -0.1, pz);
            esp.add(pin);
          });
        }
        hw.add(esp);

        // Textured VPN mini-router
        const routerMat = [
          darkMetalMat(),
          darkMetalMat(),
          darkMetalMat(),
          darkMetalMat(),
          new THREE.MeshStandardMaterial({
            map: routerFaceTex,
            emissive: 0xffffff,
            emissiveMap: routerFaceTex,
            emissiveIntensity: 0.4,
            roughness: 0.38,
            metalness: 0.55,
          }),
          darkMetalMat(),
        ];
        const router = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.74), routerMat);
        router.position.set(0.95, 0.14, -0.25);
        router.castShadow = true;
        hw.add(router);
        [-0.36, 0.36].forEach((ax) => {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.96, 12), rubberMat());
          ant.position.set(0.95 + ax, 0.68, -0.52);
          hw.add(ant);
        });

        // Pulsing violet WiFi arc rings
        const arcGroup = new THREE.Group();
        arcGroup.position.set(0.95, 0.96, -0.52);
        const arcs: THREE.Mesh[] = [];
        [0.24, 0.42, 0.6].forEach((radius) => {
          const arcMat = new THREE.MeshStandardMaterial({
            color: 0xb19cff,
            emissive: 0x9b87f5,
            emissiveIntensity: 1.0,
            transparent: true,
            opacity: 0.85,
          });
          const arc = new THREE.Mesh(
            new THREE.TorusGeometry(radius, 0.024, 10, 28, Math.PI * 0.72),
            arcMat
          );
          arc.rotation.z = Math.PI * 0.14;
          arcGroup.add(arc);
          arcs.push(arc);
        });
        hw.add(arcGroup);

        // Hovering padlock with rotating accent ring
        const lockGroup = new THREE.Group();
        lockGroup.position.set(1.52, 0.96, 0.38);
        const lockBodyMat = new THREE.MeshStandardMaterial({
          color: 0xe85656,
          emissive: 0xc93838,
          emissiveIntensity: 0.55,
          roughness: 0.25,
        });
        const lockBody = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.3, 0.14, 2, 0.03), lockBodyMat);
        lockGroup.add(lockBody);
        const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 10, 20, Math.PI), chromeMat());
        shackle.position.y = 0.14;
        lockGroup.add(shackle);
        hw.add(lockGroup);

        return (t, mode, active) => {
          arcs.forEach((a, idx) => {
            const m = a.material as THREE.MeshStandardMaterial;
            if (active) m.emissiveIntensity = 0.4 + Math.max(0, Math.sin(t * 4.2 - idx * 0.9)) * 0.95;
          });
          ledGMat.emissiveIntensity = active ? 0.6 + Math.abs(Math.sin(t * 5)) * 1.4 : 0.2;
          lockGroup.position.y = 0.96 + Math.sin(t * 2.2) * 0.08;
          lockGroup.rotation.y = Math.sin(t * 0.9) * 0.25;
          const col = mode === 'secure' ? 0xe85656 : 0x9b87f5;
          lockBodyMat.color.setHex(col);
          lockBodyMat.emissive.setHex(col);
        };
      }
    )
  );

  // 3. External DDoS Cluster
  nodes.push(
    makeEntry(
      'ext-bots',
      '4 Bot External',
      '172.29.0.11–14',
      '#e85656',
      'STG-2',
      [2],
      [-8.4, 0, 5.5],
      [3.5, 2.75],
      (hw) => {
        [-0.82, 0.22].forEach((lx, idx) => {
          const lap = new THREE.Group();
          lap.position.set(lx, 0, 0.52 + idx * 0.18);
          lap.rotation.y = 0.18;
          const base = new THREE.Mesh(
            new RoundedBoxGeometry(0.9, 0.06, 0.66, 1, 0.015),
            new THREE.MeshStandardMaterial({ map: keyboardTex, roughness: 0.48 })
          );
          base.position.y = 0.03;
          base.castShadow = true;
          lap.add(base);
          const lid = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.58, 0.04, 1, 0.01), darkMetalMat());
          lid.position.set(0, 0.3, -0.35);
          lid.rotation.x = -0.22;
          lid.castShadow = true;
          lap.add(lid);
          const scr = new THREE.Mesh(
            new THREE.PlaneGeometry(0.8, 0.49),
            new THREE.MeshStandardMaterial({
              map: redAlertTex,
              emissive: 0xe85656,
              emissiveMap: redAlertTex,
              emissiveIntensity: 0.8,
            })
          );
          scr.position.set(0, 0.3, -0.322);
          scr.rotation.x = -0.22;
          lap.add(scr);
          hw.add(lap);
        });

        const t1 = createTexturedCabinet(0.7, 1.42, 0.72, redCabTex);
        t1.position.set(-0.55, 0, -0.58);
        hw.add(t1);
        const t2 = createTexturedCabinet(0.7, 1.28, 0.72, redCabTex);
        t2.position.set(0.48, 0, -0.52);
        hw.add(t2);

        // Flickering alert crystals
        const bMat = new THREE.MeshStandardMaterial({
          color: 0xff5a5a,
          emissive: 0xff3b3b,
          emissiveIntensity: 1.4,
        });
        const beacons = [
          new THREE.Mesh(new THREE.OctahedronGeometry(0.14), bMat),
          new THREE.Mesh(new THREE.OctahedronGeometry(0.12), bMat),
        ];
        beacons[0].position.set(-0.55, 1.72, -0.58);
        beacons[1].position.set(0.48, 1.56, -0.52);
        beacons.forEach((b) => hw.add(b));

        return (t, _mode, active) => {
          beacons.forEach((b, i) => {
            b.rotation.y = t * 2.8 + i;
            b.position.y = (i === 0 ? 1.72 : 1.56) + Math.sin(t * 5.2 + i) * 0.06;
          });
          if (active) bMat.emissiveIntensity = 0.7 + Math.abs(Math.sin(t * 6.5)) * 1.1;
        };
      }
    )
  );

  // 4. Internal LAN Bots (4 neat horizontal PC monitors + mini-PC boxes)
  nodes.push(
    makeEntry(
      'int-bots',
      '4 PC Bots (LAN)',
      '172.28.0.21–24',
      '#e5a93c',
      'STG-2',
      [2],
      [-3.1, 0, 5.5],
      [4.5, 2.0],
      (hw) => {
        for (let i = 0; i < 4; i += 1) {
          const x = -1.56 + i * 1.04;
          const base = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.035, 0.28, 1, 0.01), chromeMat());
          base.position.set(x, 0.02, -0.18);
          hw.add(base);
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.06), chromeMat());
          stand.position.set(x, 0.16, -0.2);
          stand.rotation.x = -0.15;
          hw.add(stand);
          const bezel = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.56, 0.05, 1, 0.015), darkMetalMat());
          bezel.position.set(x, 0.56, -0.16);
          bezel.castShadow = true;
          hw.add(bezel);
          const scr = new THREE.Mesh(
            new THREE.PlaneGeometry(0.75, 0.47),
            new THREE.MeshStandardMaterial({
              map: amberAlertTex,
              emissive: 0xe5a93c,
              emissiveMap: amberAlertTex,
              emissiveIntensity: 0.72,
            })
          );
          scr.position.set(x, 0.56, -0.13);
          hw.add(scr);
          // Mini-PC box behind each monitor
          const miniPc = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.38, 0.32, 1, 0.02), darkMetalMat());
          miniPc.position.set(x, 0.19, -0.52);
          hw.add(miniPc);
          const kb = new THREE.Mesh(
            new RoundedBoxGeometry(0.66, 0.03, 0.22, 1, 0.008),
            new THREE.MeshStandardMaterial({ map: keyboardTex, roughness: 0.5 })
          );
          kb.position.set(x, 0.02, 0.32);
          hw.add(kb);
        }
        return undefined;
      }
    )
  );

  // 5. Cloudflare Tunnel
  nodes.push(
    makeEntry(
      'cloudflare-tunnel',
      'Cloudflare Tunnel',
      'Edge Public',
      '#e5a93c',
      'STG-3',
      [3],
      [-0.2, 0, -5.2],
      [3.1, 2.3],
      (hw) => {
        const faceMats = [
          darkMetalMat(),
          darkMetalMat(),
          darkMetalMat(),
          darkMetalMat(),
          new THREE.MeshStandardMaterial({
            map: tunnelFaceTex,
            emissive: 0xffffff,
            emissiveMap: tunnelFaceTex,
            emissiveIntensity: 0.42,
            roughness: 0.35,
            metalness: 0.55,
          }),
          darkMetalMat(),
        ];
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 1.08), faceMats);
        box.position.y = 0.25;
        box.castShadow = true;
        hw.add(box);
        const cloud = createCloudMesh(0xffc966, 0xd8881e, 0.96);
        cloud.position.set(0, 1.06, 0);
        hw.add(cloud);
        return (t) => {
          cloud.position.y = 1.06 + Math.sin(t * 1.8) * 0.1;
          cloud.rotation.y = Math.sin(t * 0.6) * 0.08;
        };
      }
    )
  );

  // 6. Nginx Gateway (hero appliance with RJ-45 faceplate + 3D brick wall + crisp dynamic shield!)
  nodes.push(
    makeEntry(
      'nginx-gateway',
      'Nginx Gateway',
      ':80 (Satu Pintu)',
      '#2cc27e',
      'STG-2',
      [2, 3],
      [-0.2, 0, 0.0],
      [4.1, 3.0],
      (hw) => {
        const chassisMats = [
          darkMetalMat(),
          darkMetalMat(),
          darkMetalMat(),
          darkMetalMat(),
          new THREE.MeshStandardMaterial({
            map: nginxFaceTex,
            emissive: 0xffffff,
            emissiveMap: nginxFaceTex,
            emissiveIntensity: 0.48,
            roughness: 0.32,
            metalness: 0.65,
          }),
          darkMetalMat(),
        ];
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.72, 1.72), chassisMats);
        chassis.position.y = 0.36;
        chassis.castShadow = true;
        chassis.receiveShadow = true;
        hw.add(chassis);

        // Brushed aluminum rack ears + mounting screws
        [-1.49, 1.49].forEach((rx) => {
          const ear = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.68, 0.14, 1, 0.015), chromeMat());
          ear.position.set(rx, 0.36, 0.8);
          hw.add(ear);
        });

        // 3D Extruded Orange Brick Firewall Wall with mortar spacing
        const wall = new THREE.Group();
        wall.position.set(0.58, 0.74, -0.05);
        const brickMat = new THREE.MeshStandardMaterial({
          color: 0xe67237,
          emissive: 0xb84617,
          emissiveIntensity: 0.32,
          roughness: 0.52,
        });
        for (let r = 0; r < 4; r += 1) {
          const count = r % 2 === 0 ? 3 : 2;
          for (let c = 0; c < count; c += 1) {
            const brick = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.14, 0.18, 1, 0.02), brickMat);
            const offset = r % 2 === 0 ? -0.36 : -0.18;
            brick.position.set(offset + c * 0.36, r * 0.175 + 0.08, 0);
            brick.castShadow = true;
            wall.add(brick);
          }
        }
        hw.add(wall);

        // Dynamic crisp 3D shield
        const shieldShape = new THREE.Shape();
        shieldShape.moveTo(0, 0.56);
        shieldShape.lineTo(0.46, 0.36);
        shieldShape.quadraticCurveTo(0.44, -0.22, 0, -0.52);
        shieldShape.quadraticCurveTo(-0.44, -0.22, -0.46, 0.36);
        shieldShape.closePath();

        const shieldMat = new THREE.MeshPhysicalMaterial({
          color: 0x1ea86b,
          emissive: 0x168a57,
          emissiveIntensity: 0.36,
          roughness: 0.22,
          metalness: 0.28,
          clearcoat: 0.75,
          transparent: true,
          opacity: 0.94,
        });
        const shield = new THREE.Mesh(
          new THREE.ExtrudeGeometry(shieldShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }),
          shieldMat
        );
        shield.position.set(-0.46, 1.42, 0.02);
        shield.castShadow = true;
        hw.add(shield);

        const okGroup = new THREE.Group();
        const barMatOk = new THREE.MeshBasicMaterial({ color: 0xf4fff9 });
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.075, 0.07), barMatOk);
        b1.position.set(-0.1, -0.05, 0.18);
        b1.rotation.z = -0.78;
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.07), barMatOk);
        b2.position.set(0.09, 0.04, 0.18);
        b2.rotation.z = 0.78;
        okGroup.add(b1, b2);
        shield.add(okGroup);

        const xGroup = new THREE.Group();
        const barMatErr = new THREE.MeshBasicMaterial({ color: 0xfff5f5 });
        const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.085, 0.07), barMatErr);
        x1.position.set(0, 0.03, 0.18);
        x1.rotation.z = 0.78;
        const x2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.085, 0.07), barMatErr);
        x2.position.set(0, 0.03, 0.18);
        x2.rotation.z = -0.78;
        xGroup.add(x1, x2);
        xGroup.visible = false;
        shield.add(xGroup);

        return (t, mode, active) => {
          shield.position.y = 1.42 + Math.sin(t * 2.1) * 0.08;
          shield.rotation.y = Math.sin(t * 1.1) * 0.14;
          const isSec = mode === 'secure';
          shieldMat.color.setHex(isSec ? 0x1ea86b : 0xc93838);
          shieldMat.emissive.setHex(isSec ? 0x168a57 : 0xa32626);
          if (active) shieldMat.emissiveIntensity = 0.32 + Math.sin(t * 3) * 0.09;
          okGroup.visible = isSec;
          xGroup.visible = !isSec;
        };
      }
    )
  );

  // 7. Locust Master (live animated dual oscilloscope!)
  nodes.push(
    makeEntry(
      'locust-master',
      'Locust Master',
      'UI :8089 · 4 Worker',
      '#5c9ce6',
      'STG-2',
      [2],
      [2.8, 0, 5.5],
      [3.3, 2.55],
      (hw) => {
        const desk = new THREE.Mesh(new RoundedBoxGeometry(2.38, 0.09, 1.25, 2, 0.03), aluminumMat());
        desk.position.set(0, 0.78, -0.05);
        desk.castShadow = true;
        hw.add(desk);
        [
          [-1.02, -0.52],
          [1.02, -0.52],
          [-1.02, 0.42],
          [1.02, 0.42],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), darkMetalMat());
          leg.position.set(lx, 0.38, lz);
          hw.add(leg);
        });

        [-0.56, 0.56].forEach((mx, i) => {
          const mGroup = new THREE.Group();
          mGroup.position.set(mx, 1.26, -0.32);
          mGroup.rotation.y = i === 0 ? 0.24 : -0.24;
          const bez = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.66, 0.05, 1, 0.02), darkMetalMat());
          bez.castShadow = true;
          mGroup.add(bez);
          const scr = new THREE.Mesh(
            new THREE.PlaneGeometry(0.96, 0.56),
            new THREE.MeshStandardMaterial({
              map: liveScope.texture,
              emissive: 0xffffff,
              emissiveMap: liveScope.texture,
              emissiveIntensity: 0.78,
            })
          );
          scr.position.z = 0.03;
          mGroup.add(scr);
          hw.add(mGroup);
        });

        const kb = new THREE.Mesh(
          new RoundedBoxGeometry(0.84, 0.03, 0.26, 1, 0.008),
          new THREE.MeshStandardMaterial({ map: keyboardTex, roughness: 0.5 })
        );
        kb.position.set(-0.08, 0.84, 0.14);
        hw.add(kb);

        const tower = createTexturedCabinet(0.5, 0.72, 0.72, azureCabTex);
        tower.position.set(0.84, 0, 0.02);
        hw.add(tower);

        const chair = createOfficeChair(rubberMat(), chromeMat());
        chair.position.set(-0.08, 0, 0.82);
        hw.add(chair);

        let lastDraw = 0;
        return (t, mode, active) => {
          if (active && t - lastDraw > 0.08) {
            lastDraw = t;
            liveScope.draw(t, mode === 'secure');
          }
        };
      }
    )
  );

  // 8. Sywit Web Server (textured blade tower + spinning top exhaust fan + orbital halo!)
  nodes.push(
    makeEntry(
      'sywit-web',
      'Sywit Web Server',
      '172.28.0.10:8000',
      '#38cf8e',
      'STG-1',
      [1, 2, 3],
      [6.4, 0, -2.5],
      [3.3, 2.7],
      (hw) => {
        const tower = createTexturedCabinet(1.68, 2.86, 1.62, sywitCabTex);
        hw.add(tower);

        // Side glass panel with lightning + React atom graphic
        const sideTex = new THREE.Mesh(
          new THREE.PlaneGeometry(1.42, 2.48),
          new THREE.MeshStandardMaterial({
            map: serverPanelTex,
            emissive: 0xffffff,
            emissiveMap: serverPanelTex,
            emissiveIntensity: 0.24,
            roughness: 0.42,
          })
        );
        sideTex.position.set(-0.855, 1.44, 0);
        sideTex.rotation.y = -Math.PI / 2;
        hw.add(sideTex);

        // Physical roof exhaust fan inside a matte metallic fan shroud (no floating neon halo)
        const fanGroup = new THREE.Group();
        fanGroup.position.set(0, 2.9, 0);
        const fanRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.56, 0.045, 8, 28),
          chromeMat()
        );
        fanRing.rotation.x = Math.PI / 2;
        fanGroup.add(fanRing);
        const bladeMat = new THREE.MeshStandardMaterial({ color: 0x2b8c64, metalness: 0.25, roughness: 0.48 });
        for (let b = 0; b < 5; b += 1) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.14), bladeMat);
          const ang = (b / 5) * Math.PI * 2;
          blade.position.set(Math.cos(ang) * 0.26, 0, Math.sin(ang) * 0.26);
          blade.rotation.y = -ang;
          fanGroup.add(blade);
        }
        hw.add(fanGroup);

        // Tiny physical top status LED cap (green when secure, red when vulnerable)
        const statusLedMat = new THREE.MeshStandardMaterial({
          color: 0x2b8c64,
          emissive: 0x2b8c64,
          emissiveIntensity: 0.5,
          roughness: 0.25,
        });
        const statusLed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.09, 12), statusLedMat);
        statusLed.position.set(0.68, 2.86, 0.68);
        hw.add(statusLed);

        return (t, mode) => {
          fanGroup.rotation.y = t * (mode === 'secure' ? 3.5 : 10.5);
          const col = mode === 'secure' ? 0x2ea874 : 0xd64545;
          statusLedMat.color.setHex(col);
          statusLedMat.emissive.setHex(col);
          bladeMat.color.setHex(mode === 'secure' ? 0x2b8c64 : 0xc44848);
        };
      }
    )
  );

  // 9. PostgreSQL 16 DB (brushed radial silver vault + 3 vertical struts + glowing data rings)
  nodes.push(
    makeEntry(
      'sywit-db',
      'PostgreSQL 16 DB',
      '172.28.0.5:5432',
      '#2cc27e',
      'STG-1',
      [1, 2],
      [6.4, 0, 3.2],
      [3.1, 2.5],
      (hw) => {
        const silverSideMat = new THREE.MeshStandardMaterial({
          color: 0x8ea6a5,
          roughness: 0.34,
          metalness: 0.86,
        });
        const silverCapMat = new THREE.MeshStandardMaterial({
          map: brushedMetalTex,
          roughness: 0.28,
          metalness: 0.85,
        });
        const glowRingMat = new THREE.MeshStandardMaterial({
          color: 0x2b8c64,
          emissive: 0x1e6b4c,
          emissiveIntensity: 0.08,
          roughness: 0.48,
          metalness: 0.18,
        });

        const rings: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i += 1) {
          const platter = new THREE.Mesh(
            new THREE.CylinderGeometry(0.96, 0.96, 0.42, 40),
            [silverSideMat, silverCapMat, silverSideMat]
          );
          platter.position.y = 0.26 + i * 0.56;
          platter.castShadow = true;
          platter.receiveShadow = true;
          hw.add(platter);

          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.04, 12, 44), glowRingMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.47 + i * 0.56;
          hw.add(ring);
          rings.push(ring);
        }

        // 3 vertical chrome support struts around the cylinder
        for (let s = 0; s < 3; s += 1) {
          const ang = (s / 3) * Math.PI * 2 + 0.4;
          const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 10), chromeMat());
          strut.position.set(Math.cos(ang) * 0.99, 0.86, Math.sin(ang) * 0.99);
          hw.add(strut);
        }

        return (t, _mode, active) => {
          if (active) glowRingMat.emissiveIntensity = 0.08 + Math.sin(t * 2.4) * 0.04;
          rings.forEach((r, idx) => {
            r.scale.setScalar(1 + Math.sin(t * 2.4 - idx) * 0.008);
          });
        };
      }
    )
  );

  // 10. Azure Cloud (4 textured datacenter cabinets + hovering clearcoat cobalt cloud)
  nodes.push(
    makeEntry(
      'azure-cloud',
      'Azure Cloud',
      'Blob + PG Flex',
      '#4da3e8',
      'STG-3',
      [3],
      [10.8, 0, -0.4],
      [3.3, 3.0],
      (hw) => {
        const offsets: [number, number][] = [
          [-0.58, -0.52],
          [0.58, -0.52],
          [-0.58, 0.52],
          [0.58, 0.52],
        ];
        offsets.forEach(([ox, oz]) => {
          const r = createTexturedCabinet(0.76, 1.5, 0.72, azureCabTex);
          r.position.set(ox, 0, oz);
          hw.add(r);
        });
        const cloud = createCloudMesh(0x74beff, 0x2a7fd4, 1.15);
        cloud.position.set(0, 2.04, 0);
        hw.add(cloud);
        return (t) => {
          cloud.position.y = 2.04 + Math.sin(t * 1.5 + 0.8) * 0.12;
          cloud.rotation.y = Math.sin(t * 0.45) * 0.1;
        };
      }
    )
  );

  return nodes;
}
