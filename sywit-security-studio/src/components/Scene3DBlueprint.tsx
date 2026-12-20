import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Grid3X3, Move, RotateCcw } from 'lucide-react';
import type { SecurityMode } from '../data/architecture';
import {
  buildAllArchitectureNodes,
  buildCorpBundlePlate,
  type Node3DEntry,
} from '../three/buildModels';
import {
  buildAllCables,
  updateCableGeometry,
  type Cable3DEntry,
} from '../three/buildCables';
import { buildWorkbenchEnvironment } from '../three/buildWorkbenchEnv';
import {
  BUNDLE_GROUPS,
  MAT_BOUNDS,
  WORKBENCH_THEMES,
  snapVal,
  type LayoutMap,
  type WorkbenchThemeId,
} from '../three/workbenchThemes';

export type StageFilter = 'all' | 1 | 2 | 3;

interface ProjectedLabel {
  id: string;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  accent: string;
  active: boolean;
  visible: boolean;
}

interface ProjectedBadge {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface Scene3DBlueprintProps {
  securityMode: SecurityMode;
  stageFilter: StageFilter;
  showStage3: boolean;
  selectedId: string;
  onSelectNode: (id: string) => void;
  resetSignal: number;
  autoRotate: boolean;
  workbenchTheme: WorkbenchThemeId;
  editMode: boolean;
  layout: LayoutMap;
  onLayoutChange: (next: LayoutMap) => void;
  onResetLayout: () => void;
}

const CAMERA_PRESETS: Record<
  StageFilter,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  all: { pos: [0.0, 18.6, 30.8], target: [0.0, 0.45, -0.8] },
  1: { pos: [0.4, 16.5, 26.2], target: [0.2, 0.35, -0.4] },
  2: { pos: [-1.2, 16.8, 26.4], target: [-1.0, 0.3, 0.8] },
  3: { pos: [1.0, 17.6, 27.6], target: [0.6, 0.4, -0.6] },
};

const BUNDLE_BASE_Y = 0.095;

export default function Scene3DBlueprint({
  securityMode,
  stageFilter,
  showStage3,
  selectedId,
  onSelectNode,
  resetSignal,
  autoRotate,
  workbenchTheme,
  editMode,
  layout,
  onLayoutChange,
  onResetLayout,
}: Scene3DBlueprintProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [badges, setBadges] = useState<ProjectedBadge[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [draggingLabel, setDraggingLabel] = useState<string | null>(null);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const themeCfg = WORKBENCH_THEMES[workbenchTheme];

  const stateRef = useRef({
    securityMode,
    stageFilter,
    showStage3,
    selectedId,
    hoveredId,
    autoRotate,
    workbenchTheme,
    editMode,
    snapEnabled,
  });
  stateRef.current = {
    securityMode,
    stageFilter,
    showStage3,
    selectedId,
    hoveredId,
    autoRotate,
    workbenchTheme,
    editMode,
    snapEnabled,
  };

  const liveLayoutRef = useRef<LayoutMap>(layout);
  const syncLayoutFnRef = useRef<((next: LayoutMap) => void) | null>(null);
  const applyThemeFnRef = useRef<((tId: WorkbenchThemeId) => void) | null>(null);
  const onLayoutChangeRef = useRef(onLayoutChange);
  onLayoutChangeRef.current = onLayoutChange;

  const camGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(...CAMERA_PRESETS.all.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.all.target),
    active: false,
  });

  const camMountedRef = useRef(false);
  useEffect(() => {
    if (!camMountedRef.current) {
      camMountedRef.current = true;
      return;
    }
    const preset = CAMERA_PRESETS[stageFilter];
    camGoalRef.current = {
      pos: new THREE.Vector3(...preset.pos),
      target: new THREE.Vector3(...preset.target),
      active: true,
    };
  }, [stageFilter, resetSignal]);

  // Sync external layout resets into the live Three.js scene
  useEffect(() => {
    liveLayoutRef.current = { ...layout };
    if (syncLayoutFnRef.current) {
      syncLayoutFnRef.current(layout);
    }
  }, [layout]);

  // Sync theme changes instantly without rebuilding the WebGL context
  useEffect(() => {
    if (applyThemeFnRef.current) {
      applyThemeFnRef.current(workbenchTheme);
    }
  }, [workbenchTheme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('WebGL tidak tersedia di browser ini.');
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = WORKBENCH_THEMES[stateRef.current.workbenchTheme].exposure;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const initialTheme = WORKBENCH_THEMES[stateRef.current.workbenchTheme];
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialTheme.bgHex);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = initialTheme.envIntensity;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 180);
    const viewParam = new URLSearchParams(window.location.search).get('view');
    if (viewParam === 'garage') {
      camera.position.set(16, 12, 46);
    } else {
      camera.position.set(...CAMERA_PRESETS.all.pos);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.autoRotateSpeed = 0.5;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.minPolarAngle = 0.22;
    controls.minAzimuthAngle = -Math.PI * 0.72;
    controls.maxAzimuthAngle = Math.PI * 0.72;
    controls.minDistance = 8.0;
    controls.maxDistance = 64;
    if (viewParam === 'garage') {
      controls.target.set(0, -3.5, -2.0);
      camGoalRef.current.active = false;
    } else {
      controls.target.set(...CAMERA_PRESETS.all.target);
    }
    controls.update();

    const cancelCamGoal = () => {
      camGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelCamGoal);

    // Real workbench lighting rig (zero neon rave point lights, zero bloom!)
    const hemi = new THREE.HemisphereLight(
      initialTheme.hemiSky,
      initialTheme.hemiGround,
      initialTheme.hemiIntensity
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(initialTheme.keyColor, initialTheme.keyIntensity);
    keyLight.position.set(...initialTheme.keyPos);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 72;
    const sd = 28;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(initialTheme.fillColor, initialTheme.fillIntensity);
    fillLight.position.set(14, 10, 12);
    scene.add(fillLight);

    // Physical wooden desk, cutting mat w/ cm ruler, pegboard, hanging tools, desk lamp, & props
    const env = buildWorkbenchEnvironment(initialTheme);
    scene.add(env.group);

    // Real warm tungsten SpotLight mounted inside the articulated architect desk lamp shade
    const lampSpot = new THREE.SpotLight(0xffcb82, initialTheme.lampSpotIntensity, 58, Math.PI * 0.46, 0.78, 1.15);
    lampSpot.position.copy(env.lampBulbPos);
    lampSpot.target.position.copy(env.lampTargetPos);
    lampSpot.castShadow = true;
    lampSpot.shadow.mapSize.set(1024, 1024);
    lampSpot.shadow.bias = -0.0005;
    scene.add(lampSpot);
    scene.add(lampSpot.target);

    // Shared physical mounting baseplate locking Sywit Web Server + PostgreSQL 16 DB as ONE package
    const bundlePlate = buildCorpBundlePlate();
    scene.add(bundlePlate.group);

    // All 10 matte miniature hardware clusters + physical jumper wires
    const nodes: Node3DEntry[] = buildAllArchitectureNodes();
    const nodeById = new Map<string, Node3DEntry>();
    const hitMeshes: THREE.Mesh[] = [];

    nodes.forEach((n) => {
      nodeById.set(n.id, n);
      const pos = liveLayoutRef.current[n.id];
      if (pos) {
        n.group.position.x = pos.x;
        n.group.position.z = pos.z;
      }
      scene.add(n.group);
      hitMeshes.push(n.hitBox);
    });

    const syncBundlePlate = (layoutMap: LayoutMap) => {
      const w = layoutMap['sywit-web'];
      const d = layoutMap['sywit-db'];
      if (w && d) {
        bundlePlate.group.position.x = (w.x + d.x) / 2;
        bundlePlate.group.position.z = (w.z + d.z) / 2;
      }
    };
    syncBundlePlate(liveLayoutRef.current);

    const cables: Cable3DEntry[] = buildAllCables(liveLayoutRef.current);
    cables.forEach((c) => scene.add(c.group));

    const updateCablesForNodes = (ids: string[], layoutMap: LayoutMap) => {
      const set = new Set(ids);
      cables.forEach((c) => {
        if (set.has(c.fromNode) || set.has(c.toNode)) {
          updateCableGeometry(c, layoutMap);
        }
      });
    };

    syncLayoutFnRef.current = (next: LayoutMap) => {
      nodes.forEach((n) => {
        const p = next[n.id];
        if (p) {
          n.group.position.x = p.x;
          n.group.position.z = p.z;
        }
      });
      syncBundlePlate(next);
      cables.forEach((c) => updateCableGeometry(c, next));
    };

    applyThemeFnRef.current = (tId: WorkbenchThemeId) => {
      const cfg = WORKBENCH_THEMES[tId];
      scene.background = new THREE.Color(cfg.bgHex);
      scene.environmentIntensity = cfg.envIntensity;
      renderer.toneMappingExposure = cfg.exposure;
      hemi.color.setHex(cfg.hemiSky);
      hemi.groundColor.setHex(cfg.hemiGround);
      hemi.intensity = cfg.hemiIntensity;
      keyLight.color.setHex(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;
      keyLight.position.set(...cfg.keyPos);
      fillLight.color.setHex(cfg.fillColor);
      fillLight.intensity = cfg.fillIntensity;
      lampSpot.intensity = cfg.lampSpotIntensity;
      env.applyTheme(cfg);
    };

    // Raycaster + Drag-and-Drop on the cutting-mat plane (y = 0)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const groundHit = new THREE.Vector3();

    let downX = 0;
    let downY = 0;
    let activeDragIds: string[] | null = null;
    let dragAnchorStart = new THREE.Vector3();
    let dragInitialPositions: Record<string, { x: number; z: number }> = {};
    let dragMoved = false;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1
      );
    };

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
      dragMoved = false;

      if (!stateRef.current.editMode || ev.button !== 0) return;

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return;

      const hitId = String(hits[0].object.userData.nodeId);
      if (!raycaster.ray.intersectPlane(groundPlane, groundHit)) return;

      const groupIds = BUNDLE_GROUPS[hitId] ?? [hitId];
      activeDragIds = groupIds;
      dragAnchorStart.copy(groundHit);
      dragInitialPositions = {};
      groupIds.forEach((id) => {
        const cur = liveLayoutRef.current[id];
        if (cur) dragInitialPositions[id] = { x: cur.x, z: cur.z };
      });
      controls.enabled = false;
      camGoalRef.current.active = false;
      renderer.domElement.style.cursor = 'grabbing';
      renderer.domElement.setPointerCapture?.(ev.pointerId);
      onSelectNode(hitId);
      setDraggingLabel(
        groupIds.length > 1 ? 'Paket: Sywit Web + DB' : nodeById.get(hitId)?.title ?? hitId
      );
    };

    const onPointerMove = (ev: PointerEvent) => {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);

      if (activeDragIds && raycaster.ray.intersectPlane(groundPlane, groundHit)) {
        const rawDx = groundHit.x - dragAnchorStart.x;
        const rawDz = groundHit.z - dragAnchorStart.z;
        const dx = stateRef.current.snapEnabled ? snapVal(rawDx, 0.5) : rawDx;
        const dz = stateRef.current.snapEnabled ? snapVal(rawDz, 0.5) : rawDz;

        if (Math.hypot(dx, dz) > 0.02) dragMoved = true;

        // Compute group bounding clamp so NO miniature (or bundled pair) leaves the cutting mat
        let minDx = -Infinity;
        let maxDx = Infinity;
        let minDz = -Infinity;
        let maxDz = Infinity;
        activeDragIds.forEach((id) => {
          const init = dragInitialPositions[id];
          const node = nodeById.get(id);
          if (!init || !node) return;
          const hw = node.padSize[0] / 2 + MAT_BOUNDS.padMargin;
          const hd = node.padSize[1] / 2 + MAT_BOUNDS.padMargin;
          minDx = Math.max(minDx, -MAT_BOUNDS.halfW + hw - init.x);
          maxDx = Math.min(maxDx, MAT_BOUNDS.halfW - hw - init.x);
          minDz = Math.max(minDz, -MAT_BOUNDS.halfD + hd - init.z);
          maxDz = Math.min(maxDz, MAT_BOUNDS.halfD - hd - init.z);
        });
        const clampedDx = THREE.MathUtils.clamp(dx, minDx, maxDx);
        const clampedDz = THREE.MathUtils.clamp(dz, minDz, maxDz);

        const nextLayout: LayoutMap = { ...liveLayoutRef.current };
        activeDragIds.forEach((id) => {
          const init = dragInitialPositions[id];
          const node = nodeById.get(id);
          if (!init || !node) return;
          const nx = init.x + clampedDx;
          const nz = init.z + clampedDz;
          nextLayout[id] = { x: nx, z: nz };
          node.group.position.x = nx;
          node.group.position.z = nz;
        });
        liveLayoutRef.current = nextLayout;
        syncBundlePlate(nextLayout);
        updateCablesForNodes(activeDragIds, nextLayout);
        return;
      }

      const hits = raycaster.intersectObjects(hitMeshes, false);
      const nextHover = hits.length > 0 ? String(hits[0].object.userData.nodeId) : null;
      renderer.domElement.style.cursor = nextHover
        ? stateRef.current.editMode
          ? 'move'
          : 'pointer'
        : 'grab';
      setHoveredId((prev) => (prev === nextHover ? prev : nextHover));
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (activeDragIds) {
        renderer.domElement.releasePointerCapture?.(ev.pointerId);
        const wasMoved = dragMoved;
        activeDragIds = null;
        controls.enabled = true;
        renderer.domElement.style.cursor = 'grab';
        setDraggingLabel(null);
        if (wasMoved) {
          onLayoutChangeRef.current({ ...liveLayoutRef.current });
        }
        return;
      }
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        onSelectNode(String(hits[0].object.userData.nodeId));
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    let resizeRaf = 0;
    const ro = new ResizeObserver((entries) => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        for (const entry of entries) {
          const w = Math.max(Math.floor(entry.contentRect.width), 100);
          const h = Math.max(Math.floor(entry.contentRect.height), 100);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      });
    });
    ro.observe(container);

    const timer = new THREE.Timer();
    timer.connect(document);
    const tmpVec = new THREE.Vector3();
    let frameCount = 0;

    const animate = () => {
      timer.update();
      const rawDt = timer.getDelta();
      const fadeAlpha = 1 - Math.exp(-8.5 * Math.min(Math.max(rawDt, 0.008), 0.35));
      const elapsed = timer.getElapsed();
      const st = stateRef.current;

      controls.autoRotate = st.autoRotate && !camGoalRef.current.active && !activeDragIds;

      if (camGoalRef.current.active && !activeDragIds) {
        const camAlpha = 1 - Math.exp(-6.0 * Math.min(Math.max(rawDt, 0.008), 0.2));
        camera.position.lerp(camGoalRef.current.pos, camAlpha);
        controls.target.lerp(camGoalRef.current.target, camAlpha);
        if (
          camera.position.distanceTo(camGoalRef.current.pos) < 0.05 &&
          controls.target.distanceTo(camGoalRef.current.target) < 0.05
        ) {
          camGoalRef.current.active = false;
        }
      }
      controls.update();

      // Shared Sywit Web + DB package plate lift & stage fade
      const bundleDragged = Boolean(activeDragIds && activeDragIds.includes('sywit-web'));
      const bundleActive = st.stageFilter === 'all' || st.stageFilter === 1 || st.stageFilter === 2 || st.stageFilter === 3;
      const targetPlateY = bundleDragged ? 0.22 : 0.0;
      bundlePlate.group.position.y = THREE.MathUtils.lerp(bundlePlate.group.position.y, targetPlateY, fadeAlpha);
      const plateOpScale = bundleActive ? 1.0 : 0.16;
      bundlePlate.mats.forEach((bm) => {
        const nextOp = bm.baseOpacity * plateOpScale;
        bm.mat.opacity = THREE.MathUtils.lerp(bm.mat.opacity, nextOp, fadeAlpha);
        const wantTrans = bm.baseTransparent || bm.mat.opacity < bm.baseOpacity * 0.99;
        if (bm.mat.transparent !== wantTrans) {
          bm.mat.transparent = wantTrans;
          bm.mat.needsUpdate = true;
        }
      });

      // Update nodes with smooth dt-independent stage fade + subtle toy lift on drag/select
      nodes.forEach((n) => {
        const isStage3Hidden = !st.showStage3 && n.stageTag === 'STG-3';
        const isStageActive =
          !isStage3Hidden && (st.stageFilter === 'all' || n.activeInStages.includes(st.stageFilter));
        const isSel = n.id === st.selectedId;
        const isHov = n.id === st.hoveredId;
        const isDragged = Boolean(activeDragIds && activeDragIds.includes(n.id));
        const isBundled = n.id === 'sywit-web' || n.id === 'sywit-db';

        const targetOpacityScale = isStage3Hidden ? 0.08 : isStageActive ? 1.0 : 0.14;
        const targetEmissiveScale = isStageActive ? (isSel ? 1.35 : isHov ? 1.15 : 1.0) : 0.06;

        n.matSnapshots.forEach((snap) => {
          const nextOp = snap.baseOpacity * targetOpacityScale;
          const lerpedOp = THREE.MathUtils.lerp(snap.mat.opacity, nextOp, fadeAlpha);
          const finalOp = Math.abs(lerpedOp - nextOp) < 0.008 ? nextOp : lerpedOp;
          snap.mat.opacity = finalOp;

          const wantTransparent = snap.baseTransparent || finalOp < snap.baseOpacity * 0.99;
          const wantDepthWrite = wantTransparent
            ? snap.baseTransparent
              ? snap.baseDepthWrite
              : false
            : snap.baseDepthWrite;
          if (snap.mat.transparent !== wantTransparent || snap.mat.depthWrite !== wantDepthWrite) {
            snap.mat.transparent = wantTransparent;
            snap.mat.depthWrite = wantDepthWrite;
            snap.mat.needsUpdate = true;
          }

          if (
            snap.baseEmissiveIntensity > 0 &&
            (snap.mat instanceof THREE.MeshStandardMaterial ||
              snap.mat instanceof THREE.MeshPhysicalMaterial)
          ) {
            snap.mat.emissiveIntensity = THREE.MathUtils.lerp(
              snap.mat.emissiveIntensity,
              snap.baseEmissiveIntensity * targetEmissiveScale,
              fadeAlpha
            );
          }
        });

        const baseH = isBundled ? BUNDLE_BASE_Y : 0;
        const lift = isDragged ? 0.24 : isSel ? 0.09 : isHov ? 0.04 : 0;
        n.group.position.y = THREE.MathUtils.lerp(n.group.position.y, baseH + lift, fadeAlpha);

        if (n.update) n.update(elapsed, st.securityMode, isStageActive);
      });

      // Update physical matte jumper wires & directional bead tokens
      cables.forEach((c) => {
        const hideStage3 =
          !st.showStage3 && (c.id === 'cf-nginx' || c.id === 'vpn-nginx' || c.id === 'web-azure');
        const vis = !hideStage3 && c.visibleIn.includes(st.stageFilter);
        c.group.visible = vis;
        if (!vis) return;

        const hex = c.colorFn(st.securityMode);
        c.tubeMat.color.setHex(hex);

        c.packets.forEach((pkt) => {
          const t = (elapsed * pkt.speed + pkt.offset) % 1;
          pkt.mesh.position.copy(c.curve.getPointAt(t));
          const pm = pkt.mesh.material as THREE.MeshStandardMaterial;
          pm.emissive.setHex(hex);
        });
      });

      renderer.render(scene, camera);

      // Update projected 2D printed cardstock labels (~30Hz)
      frameCount += 1;
      if (frameCount % 2 === 0) {
        const rectW = renderer.domElement.clientWidth;
        const rectH = renderer.domElement.clientHeight;

        const nextLabels: ProjectedLabel[] = nodes.map((n) => {
          const isStage3Hidden = !st.showStage3 && n.stageTag === 'STG-3';
          const isStageActive =
            !isStage3Hidden && (st.stageFilter === 'all' || n.activeInStages.includes(st.stageFilter));
          tmpVec.copy(n.group.position).add(n.labelOffset);
          tmpVec.project(camera);
          const x = (tmpVec.x * 0.5 + 0.5) * rectW;
          const y = (-tmpVec.y * 0.5 + 0.5) * rectH;
          return {
            id: n.id,
            x,
            y,
            title: n.title,
            subtitle: n.subtitle,
            accent: n.accent,
            active: isStageActive,
            visible: tmpVec.z < 1 && !isStage3Hidden && x > -80 && x < rectW + 80 && y > -40 && y < rectH + 40,
          };
        });

        const nextBadges: ProjectedBadge[] = cables
          .filter((c) => c.group.visible && c.labelFn)
          .map((c) => {
            tmpVec.copy(c.badgePos).project(camera);
            return {
              id: c.id,
              x: (tmpVec.x * 0.5 + 0.5) * rectW,
              y: (-tmpVec.y * 0.5 + 0.5) * rectH,
              text: c.labelFn!(st.securityMode),
              color: c.labelColorFn!(st.securityMode),
            };
          });

        setLabels(nextLabels);
        setBadges(nextBadges);
      }
    };

    renderer.setAnimationLoop(animate);

    return () => {
      cancelAnimationFrame(resizeRaf);
      renderer.setAnimationLoop(null);
      ro.disconnect();
      controls.removeEventListener('start', cancelCamGoal);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      envRT.dispose();
      pmrem.dispose();
      env.disposeTextures();
      bundlePlate.tex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onSelectNode]);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center text-sm font-mono text-sig-danger">
        {webglError}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      {/* Projected 3D->2D Wire Tag Pills (printed label-maker look) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {badges.map((b) => (
          <div
            key={b.id}
            style={{
              left: `${b.x}px`,
              top: `${b.y}px`,
              backgroundColor: themeCfg.badgeBg,
              borderColor: `${b.color}99`,
              color: b.color,
              boxShadow: themeCfg.labelShadow,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-[3px] border font-mono text-[9.5px] font-bold whitespace-nowrap"
          >
            {b.text}
          </div>
        ))}
      </div>

      {/* Projected 3D->2D Miniature Cardstock Base Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((l) => {
          if (!l.visible) return null;
          const isSel = l.id === selectedId;
          const isHov = l.id === hoveredId;
          const isBundled = l.id === 'sywit-web' || l.id === 'sywit-db';
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onSelectNode(l.id)}
              style={{
                left: `${l.x}px`,
                top: `${l.y}px`,
                backgroundColor: themeCfg.labelBg,
                color: themeCfg.labelText,
                borderColor: isSel || isHov ? l.accent : themeCfg.labelBorder,
                borderLeftColor: l.accent,
                borderLeftWidth: '3px',
                boxShadow: themeCfg.labelShadow,
              }}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-[3px] border text-left transition-opacity cursor-pointer ${
                l.active ? 'opacity-100' : 'opacity-25'
              } ${isSel ? 'ring-1 ring-black/20' : ''}`}
            >
              <div className="font-display text-[10.5px] font-bold whitespace-nowrap leading-none flex items-center gap-1">
                <span>{l.title}</span>
                {editMode && isBundled && (
                  <span className="text-[7.5px] font-mono px-1 rounded bg-emerald-700/15 text-emerald-700 border border-emerald-700/30">
                    PAKET
                  </span>
                )}
              </div>
              <div
                className="font-mono text-[8.5px] font-semibold leading-tight mt-0.5 whitespace-nowrap"
                style={{ color: l.accent }}
              >
                {l.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Mode Edit Contextual Floating Bar (Top-Center inside viewport) */}
      {editMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#232624]/92 text-[#f7f4ec] border border-amber-400/60 shadow-xl font-mono text-[10.5px]">
          <Move className="w-3.5 h-3.5 text-amber-300" />
          <span className="font-bold text-amber-200 whitespace-nowrap">
            {draggingLabel ? `Geser: ${draggingLabel}` : 'Mode Edit · Geser Miniatur di Mat'}
          </span>
          <span className="hidden sm:inline text-white/45">|</span>
          <span className="hidden sm:inline text-emerald-300 whitespace-nowrap">
            Web + DB 1 Paket
          </span>
          <button
            type="button"
            onClick={() => setSnapEnabled((v) => !v)}
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9.5px] font-bold cursor-pointer ${
              snapEnabled
                ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                : 'bg-white/10 border-white/25 text-white/75'
            }`}
          >
            <Grid3X3 className="w-3 h-3" />
            Snap
          </button>
          <button
            type="button"
            onClick={onResetLayout}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-white/25 bg-white/10 hover:bg-white/20 text-[9.5px] text-white cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Posisi
          </button>
        </div>
      )}

      {/* Bottom-Left Controls Hint */}
      <div
        style={{
          backgroundColor: themeCfg.labelBg,
          color: themeCfg.labelText,
          borderColor: themeCfg.labelBorder,
          boxShadow: themeCfg.labelShadow,
        }}
        className="pointer-events-none absolute left-3 bottom-3 px-2.5 py-1 rounded-[4px] border font-mono text-[9.5px] font-medium"
      >
        {editMode
          ? 'Drag Miniatur: Atur Posisi (Tersimpan Otomatis) · Drag Area Kosong: Putar 3D'
          : `Tema: ${themeCfg.label} · Drag: Putar 3D · Scroll: Zoom · Klik: Inspeksi`}
      </div>
    </div>
  );
}
