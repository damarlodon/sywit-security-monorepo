import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MAT_BOUNDS, type WorkbenchThemeConfig } from './workbenchThemes';
import {
  createAerosolLabelTexture,
  createBlueprintPosterTexture,
  createClockFaceTexture,
  createConcreteFloorTexture,
  createGarageWallTexture,
  createMatRulerTexture,
  createMugLabelTexture,
  createMultimeterTexture,
  createNotebookTexture,
  createPegboardTexture,
  createSteelRulerTexture,
  createStickyNoteTexture,
  createWarningSignTexture,
  createWoodTexture,
} from './createWorkbenchTextures';

export interface WorkbenchEnv {
  group: THREE.Group;
  lampBulbMat: THREE.MeshStandardMaterial;
  lampBulbPos: THREE.Vector3;
  lampTargetPos: THREE.Vector3;
  applyTheme: (theme: WorkbenchThemeConfig) => void;
  disposeTextures: () => void;
}

const FLOOR_Y = -14.5;
const DESK_TOP_Y = -0.15;

/** Create a cylindrical rod connecting two exact 3D points cleanly. */
function makeStrut(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 12), mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  return mesh;
}

/**
 * Full 3D Garage Workshop Environment surrounding the cutting mat:
 * - Enclosed cinderblock garage room + poured concrete floor + left industrial window + ceiling rafters
 * - Heavy-duty 4-leg steel workbench with butcher-block slab, pull-out tool drawer, lower storage shelf, & bench vise
 * - Mechanically accurate articulated architect desk lamp (vector-joined arms, clear of viewport top edge, corded to wall outlet)
 * - Framed pegboard with realistic sculpted tools (hammer, wrenches, screwdrivers, pliers, tape measure, coiled cable, shelf bins, aerosol cans, bolt jar)
 * - Flanking wall decor: Blueprint poster, electrical conduit + AC outlet, analog garage clock, yellow/black safety sign
 * - Detailed tabletop props strictly outside cutting mat (multimeter, spiral notebook, sticky notes, hollow tape roll, stoneware mug on cork coaster, engraved steel ruler, divided parts box, solder spool)
 * - Floor-standing garage props: red rolling mechanic tool chest, 4-tier industrial shelving rack, chrome shop stool, metal trash bin
 */
export function buildWorkbenchEnvironment(initialTheme: WorkbenchThemeConfig): WorkbenchEnv {
  const group = new THREE.Group();
  const ownedTextures: THREE.Texture[] = [];

  const trackTex = (t: THREE.CanvasTexture) => {
    ownedTextures.push(t);
    return t;
  };

  // Shared PBR workshop materials
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2b3036,
    roughness: 0.54,
    metalness: 0.68,
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xc2cad0,
    roughness: 0.3,
    metalness: 0.84,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdce2e6,
    roughness: 0.18,
    metalness: 0.92,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8a24a,
    roughness: 0.32,
    metalness: 0.85,
  });
  const rubberBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1c1e21,
    roughness: 0.86,
    metalness: 0.05,
  });
  const redPaintMat = new THREE.MeshStandardMaterial({
    color: 0xb8382f,
    roughness: 0.38,
    metalness: 0.25,
  });
  const bluePaintMat = new THREE.MeshStandardMaterial({
    color: 0x2d5f91,
    roughness: 0.44,
    metalness: 0.22,
  });
  const yellowPaintMat = new THREE.MeshStandardMaterial({
    color: 0xdda22b,
    roughness: 0.48,
    metalness: 0.1,
  });
  const greenGripMat = new THREE.MeshStandardMaterial({
    color: 0x2f855a,
    roughness: 0.62,
    metalness: 0.05,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c432d,
    roughness: 0.78,
    metalness: 0.03,
  });
  const hickoryMat = new THREE.MeshStandardMaterial({
    color: 0xb88b58,
    roughness: 0.74,
    metalness: 0.02,
  });
  const cardboardMat = new THREE.MeshStandardMaterial({
    color: 0xb59164,
    roughness: 0.9,
    metalness: 0.0,
  });
  const corkMat = new THREE.MeshStandardMaterial({
    color: 0x9b744c,
    roughness: 0.94,
    metalness: 0.0,
  });

  // =========================================================================
  // 1. GARAGE ROOM ARCHITECTURE (Concrete Floor, Cinderblock Walls, Window, Ceiling Beams)
  // =========================================================================
  let floorTex = trackTex(
    createConcreteFloorTexture(initialTheme.floorBaseHex, initialTheme.floorJointHex)
  );
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.92,
    metalness: 0.04,
  });
  const garageFloor = new THREE.Mesh(new THREE.PlaneGeometry(110, 96), floorMat);
  garageFloor.rotation.x = -Math.PI / 2;
  garageFloor.position.set(0, FLOOR_Y, 12);
  garageFloor.receiveShadow = true;
  group.add(garageFloor);

  let wallTex = trackTex(
    createGarageWallTexture(
      initialTheme.wallHex,
      initialTheme.wallMortarHex,
      initialTheme.wallDadoHex
    )
  );
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.93,
    metalness: 0.02,
  });

  // Back wall (z = -13.2)
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(76, 38), wallMat);
  backWall.position.set(0, FLOOR_Y + 19, -13.2);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Left & right garage walls
  const sideWallGeo = new THREE.PlaneGeometry(66, 38);
  const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
  leftWall.position.set(-34, FLOOR_Y + 19, 18);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
  rightWall.position.set(34, FLOOR_Y + 19, 18);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.receiveShadow = true;
  group.add(leftWall, rightWall);

  // Concrete baseboard molding along back & side walls
  const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.85 });
  const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(68, 0.9, 0.3), baseboardMat);
  backBaseboard.position.set(0, FLOOR_Y + 0.45, -13.05);
  group.add(backBaseboard);

  // Subtle garage timber rafters / ceiling beams far overhead
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x45484d, roughness: 0.95 });
  const ceilingPlane = new THREE.Mesh(new THREE.PlaneGeometry(76, 68), ceilingMat);
  ceilingPlane.rotation.x = Math.PI / 2;
  ceilingPlane.position.set(0, 23.2, 18);
  group.add(ceilingPlane);

  [-8, 6, 20].forEach((rz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(68, 0.9, 0.8), darkWoodMat);
    beam.position.set(0, 22.6, rz);
    group.add(beam);
  });

  // Frosted Industrial Multi-Pane Garage Window on the Left Wall
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-33.7, 6.2, -1.5);
  windowGroup.rotation.y = Math.PI / 2;
  const winGlassMat = new THREE.MeshStandardMaterial({
    color: initialTheme.windowGlassHex,
    emissive: initialTheme.windowEmissiveHex,
    emissiveIntensity: initialTheme.windowEmissiveIntensity,
    roughness: 0.35,
  });
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 7.6), winGlassMat);
  windowGroup.add(winGlass);
  // Outer steel casement frame + 3x2 mullions
  const wfTop = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.45, 0.45), darkSteelMat);
  wfTop.position.set(0, 3.95, 0.15);
  const wfBot = wfTop.clone();
  wfBot.position.y = -3.95;
  const wfL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 8.3, 0.45), darkSteelMat);
  wfL.position.set(-6.75, 0, 0.15);
  const wfR = wfL.clone();
  wfR.position.x = 6.75;
  const mHoriz = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.22, 0.32), darkSteelMat);
  mHoriz.position.set(0, 0, 0.15);
  const mV1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 7.8, 0.32), darkSteelMat);
  mV1.position.set(-2.25, 0, 0.15);
  const mV2 = mV1.clone();
  mV2.position.x = 2.25;
  windowGroup.add(wfTop, wfBot, wfL, wfR, mHoriz, mV1, mV2);
  group.add(windowGroup);

  // =========================================================================
  // 2. HEAVY-DUTY 4-LEG GARAGE WORKBENCH + DRAWER + LOWER STORAGE SHELF + BENCH VISE
  // =========================================================================
  let woodTex = trackTex(createWoodTexture(initialTheme.deskBaseHex, initialTheme.deskGrainHex));
  const deskMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.72,
    metalness: 0.04,
  });
  // Butcher-block wooden slab (40 wide x 1.25 thick x 24.4 deep; top at y = -0.15, bottom at y = -1.40)
  const deskSlab = new THREE.Mesh(new RoundedBoxGeometry(40, 1.25, 24.4, 2, 0.12), deskMat);
  deskSlab.position.set(0, -0.775, -0.5);
  deskSlab.receiveShadow = true;
  deskSlab.castShadow = true;
  group.add(deskSlab);

  // Heavy steel perimeter apron / skirt directly under the tabletop
  const apronF = new THREE.Mesh(new THREE.BoxGeometry(37.4, 1.15, 0.42), darkSteelMat);
  apronF.position.set(0, -1.96, 10.4);
  apronF.castShadow = true;
  const apronB = apronF.clone();
  apronB.position.z = -11.4;
  const apronL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 22.0), darkSteelMat);
  apronL.position.set(-18.5, -1.96, -0.5);
  const apronR = apronL.clone();
  apronR.position.x = 18.5;
  group.add(apronF, apronB, apronL, apronR);

  // ALL 4 Heavy-Duty Square Steel Legs descending solidly to the garage floor (y = -14.5)
  const legHeight = Math.abs(FLOOR_Y - -1.4) - 0.35; // leaves 0.35 for leveling rubber foot
  const legCenterY = FLOOR_Y + 0.35 + legHeight / 2;
  const legCoords: [number, number][] = [
    [-18.3, 10.2], // Front-Left
    [18.3, 10.2], // Front-Right
    [-18.3, -11.2], // Back-Left
    [18.3, -11.2], // Back-Right
  ];
  legCoords.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.15, legHeight, 1.15), darkSteelMat);
    leg.position.set(lx, legCenterY, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    group.add(leg);

    // Gusset corner plate near top of leg
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.35, 1.42), darkSteelMat);
    plate.position.set(lx, -1.55, lz);
    group.add(plate);

    // Rubber leveling foot sitting cleanly on FLOOR_Y
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.35, 16), rubberBlackMat);
    foot.position.set(lx, FLOOR_Y + 0.175, lz);
    foot.receiveShadow = true;
    group.add(foot);
  });

  // Lower structural steel stretchers & full-width wooden storage shelf at y = -10.8
  const shelfY = -10.8;
  const sideRailL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 21.6), darkSteelMat);
  sideRailL.position.set(-18.3, shelfY, -0.5);
  const sideRailR = sideRailL.clone();
  sideRailR.position.x = 18.3;
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(36.8, 0.65, 0.55), darkSteelMat);
  backRail.position.set(0, shelfY, -11.2);
  const frontRail = backRail.clone();
  frontRail.position.z = 10.2;
  group.add(sideRailL, sideRailR, backRail, frontRail);

  const lowerShelf = new THREE.Mesh(new RoundedBoxGeometry(35.6, 0.45, 20.6, 1, 0.05), deskMat);
  lowerShelf.position.set(0, shelfY + 0.32, -0.5);
  lowerShelf.receiveShadow = true;
  lowerShelf.castShadow = true;
  group.add(lowerShelf);

  // Under-desk pull-out steel tool drawer (front-left)
  const drawerBody = new THREE.Mesh(new RoundedBoxGeometry(13.5, 2.0, 12.0, 1, 0.06), darkSteelMat);
  drawerBody.position.set(-9.4, -3.15, 4.4);
  drawerBody.castShadow = true;
  const drawerFace = new THREE.Mesh(new RoundedBoxGeometry(13.9, 2.25, 0.32, 2, 0.06), redPaintMat);
  drawerFace.position.set(-9.4, -3.15, 10.55);
  drawerFace.castShadow = true;
  const drawerPull = new THREE.Mesh(new RoundedBoxGeometry(5.2, 0.28, 0.46, 1, 0.06), chromeMat);
  drawerPull.position.set(-9.4, -3.05, 10.9);
  group.add(drawerBody, drawerFace, drawerPull);

  // Items stored on the lower workbench shelf (y = shelfY + 0.55 = -10.25)
  const shelfTopY = shelfY + 0.55;
  // 1) Classic red metal portable toolbox
  const tbox = new THREE.Group();
  tbox.position.set(-10.5, shelfTopY, 3.2);
  tbox.rotation.y = 0.14;
  const tbBase = new THREE.Mesh(new RoundedBoxGeometry(7.2, 2.8, 3.6, 2, 0.08), redPaintMat);
  tbBase.position.y = 1.4;
  tbBase.castShadow = true;
  const tbLid = new THREE.Mesh(new RoundedBoxGeometry(7.35, 1.0, 3.7, 2, 0.12), redPaintMat);
  tbLid.position.y = 3.2;
  const tbHandle = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 8, 18, Math.PI), chromeMat);
  tbHandle.position.set(0, 3.7, 0);
  const tbClasp1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.2), chromeMat);
  tbClasp1.position.set(-2.1, 2.75, 1.88);
  const tbClasp2 = tbClasp1.clone();
  tbClasp2.position.x = 2.1;
  tbox.add(tbBase, tbLid, tbHandle, tbClasp1, tbClasp2);
  group.add(tbox);

  // 2) Two stacked plastic storage crates + cardboard shipping box
  const crate1 = new THREE.Mesh(new RoundedBoxGeometry(6.8, 3.6, 5.4, 2, 0.12), bluePaintMat);
  crate1.position.set(0.8, shelfTopY + 1.8, 2.0);
  crate1.castShadow = true;
  const crateLid = new THREE.Mesh(new RoundedBoxGeometry(7.1, 0.45, 5.7, 1, 0.06), darkSteelMat);
  crateLid.position.set(0.8, shelfTopY + 3.72, 2.0);
  const cardBox = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.4, 5.6), cardboardMat);
  cardBox.position.set(10.5, shelfTopY + 2.2, 1.2);
  cardBox.rotation.y = -0.18;
  cardBox.castShadow = true;
  const cardTape = new THREE.Mesh(
    new THREE.BoxGeometry(6.44, 0.65, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x8f6b43, roughness: 0.5 })
  );
  cardTape.position.set(10.5, shelfTopY + 4.15, 1.2);
  cardTape.rotation.y = -0.18;
  group.add(crate1, crateLid, cardBox, cardTape);

  // 3) Coiled orange extension cord on lower shelf
  const cordMat = new THREE.MeshStandardMaterial({ color: 0xd95f18, roughness: 0.65 });
  for (let i = 0; i < 3; i += 1) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(2.1 - i * 0.14, 0.22, 10, 28), cordMat);
    loop.rotation.x = Math.PI / 2;
    loop.position.set(-11.2, shelfTopY + 0.22 + i * 0.34, -4.5);
    group.add(loop);
  }

  // Heavy Cast-Iron Blue Mini Bench Vise clamped to the front-right edge of the workbench!
  const vise = new THREE.Group();
  vise.position.set(13.6, DESK_TOP_Y, 10.1);
  vise.rotation.y = -0.18;
  const viseBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.35, 18), bluePaintMat);
  viseBase.position.set(0, 0.175, -0.35);
  viseBase.castShadow = true;
  const viseBody = new THREE.Mesh(new RoundedBoxGeometry(1.75, 1.55, 2.25, 2, 0.12), bluePaintMat);
  viseBody.position.set(0, 1.0, -0.35);
  viseBody.castShadow = true;
  const viseSlide = new THREE.Mesh(new RoundedBoxGeometry(1.65, 1.48, 0.95, 2, 0.1), bluePaintMat);
  viseSlide.position.set(0, 1.0, 1.25);
  viseSlide.castShadow = true;
  const viseRail = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 1.5), brushedSteelMat);
  viseRail.position.set(0, 0.78, 0.65);
  // Steel serrated jaw plates
  const jaw1 = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.48, 0.16), brushedSteelMat);
  jaw1.position.set(0, 1.52, 0.68);
  const jaw2 = jaw1.clone();
  jaw2.position.z = 0.92;
  // Leadscrew & chrome T-bar handle hanging over front edge
  const screwBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.7, 14), chromeMat);
  screwBoss.rotation.x = Math.PI / 2;
  screwBoss.position.set(0, 0.85, 1.95);
  const tBar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.65, 10), chromeMat);
  tBar.rotation.z = Math.PI / 2;
  tBar.rotation.y = 0.25;
  tBar.position.set(0, 0.85, 2.18);
  const capL = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), chromeMat);
  capL.position.set(-1.3, 0.85, 2.5);
  const capR = capL.clone();
  capR.position.set(1.3, 0.85, 1.86);
  vise.add(viseBase, viseBody, viseSlide, viseRail, jaw1, jaw2, screwBoss, tBar, capL, capR);
  group.add(vise);

  // =========================================================================
  // 3. BEVELED SELF-HEALING CUTTING MAT (Playable drag surface at y = 0)
  // =========================================================================
  let matTex = trackTex(
    createMatRulerTexture(
      initialTheme.matBaseHex,
      initialTheme.matGridHex,
      initialTheme.matMajorHex,
      initialTheme.matBorderHex,
      initialTheme.matTextHex
    )
  );
  const matTopMat = new THREE.MeshStandardMaterial({
    map: matTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const matEdgeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialTheme.matBaseHex).multiplyScalar(0.78),
    roughness: 0.9,
  });
  const cuttingMat = new THREE.Mesh(
    new THREE.BoxGeometry(MAT_BOUNDS.width, 0.15, MAT_BOUNDS.depth),
    [matEdgeMat, matEdgeMat, matTopMat, matEdgeMat, matEdgeMat, matEdgeMat]
  );
  cuttingMat.position.set(0, -0.075, 0);
  cuttingMat.receiveShadow = true;
  group.add(cuttingMat);

  // =========================================================================
  // 4. ARTICULATED ARCHITECT DESK LAMP (Vector-Joined Arms, Cleanly Framed!)
  // =========================================================================
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-16.5, DESK_TOP_Y, -7.8);

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0x24282e,
    roughness: 0.42,
    metalness: 0.65,
  });

  // Heavy stepped weighted circular base + red rocker switch
  const lampBaseBot = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.72, 0.28, 28), lampMat);
  lampBaseBot.position.y = 0.14;
  lampBaseBot.castShadow = true;
  lampBaseBot.receiveShadow = true;
  const lampBaseTop = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.48, 0.26, 28), lampMat);
  lampBaseTop.position.y = 0.4;
  lampBaseTop.castShadow = true;
  const switchBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.46), redPaintMat);
  switchBox.position.set(0.85, 0.34, 0.55);
  switchBox.rotation.y = 0.5;
  const pivotStem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.52, 16), lampMat);
  pivotStem.position.y = 0.68;
  lampGroup.add(lampBaseBot, lampBaseTop, switchBox, pivotStem);

  // Exact kinematic joint coordinates in local lampGroup space (stays comfortably inside viewport!)
  const p0 = new THREE.Vector3(0, 0.88, 0);
  const p1 = new THREE.Vector3(0.45, 4.15, -0.55);
  const p2 = new THREE.Vector3(3.35, 5.5, 1.15);

  // Lower parallel double-truss bars + chrome tension spring
  const offA = new THREE.Vector3(0.14, 0, -0.14);
  const offB = new THREE.Vector3(-0.14, 0, 0.14);
  lampGroup.add(
    makeStrut(p0.clone().add(offA), p1.clone().add(offA), 0.075, lampMat),
    makeStrut(p0.clone().add(offB), p1.clone().add(offB), 0.075, lampMat),
    makeStrut(
      p0.clone().add(new THREE.Vector3(-0.24, 0.5, -0.12)),
      p1.clone().add(new THREE.Vector3(-0.24, -0.55, -0.12)),
      0.045,
      chromeMat
    )
  );

  // Elbow hinge barrel + brass tightening wing-nut right at p1
  const elbowBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.48, 16), lampMat);
  elbowBarrel.position.copy(p1);
  elbowBarrel.rotation.x = Math.PI / 2;
  elbowBarrel.rotation.z = -0.5;
  const elbowKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.58, 12), brassMat);
  elbowKnob.position.copy(p1);
  elbowKnob.rotation.x = Math.PI / 2;
  elbowKnob.rotation.z = -0.5;
  lampGroup.add(elbowBarrel, elbowKnob);

  // Upper double-truss arm from p1 -> p2
  const upOff = new THREE.Vector3(0, 0.13, 0);
  lampGroup.add(
    makeStrut(p1.clone().add(upOff), p2.clone().add(upOff), 0.068, lampMat),
    makeStrut(p1.clone().sub(upOff), p2.clone().sub(upOff), 0.068, lampMat)
  );

  // Head swivel knuckle right at p2
  const headKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), brassMat);
  headKnuckle.position.copy(p2);
  lampGroup.add(headKnuckle);

  // Lamp Shade Assembly aimed accurately downward & inward toward the cutting mat
  const shadeGroup = new THREE.Group();
  shadeGroup.position.copy(p2);
  const localAimTarget = new THREE.Vector3(8.6, -1.2, 4.2); // aims cleanly down onto cutting mat
  const aimDir = localAimTarget.clone().sub(p2).normalize();
  // Cone tip points along +Y, open mouth along -Y, so align -Y with aimDir
  shadeGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), aimDir);

  // Vented top cylinder cap
  const shadeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.72, 22), lampMat);
  shadeCap.position.y = 0.62;
  shadeCap.castShadow = true;
  // Wide flared matte-black enamel dome shade
  const shadeOuter = new THREE.Mesh(
    new THREE.ConeGeometry(1.42, 1.65, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x24282e,
      roughness: 0.38,
      metalness: 0.55,
      side: THREE.FrontSide,
    })
  );
  shadeOuter.position.y = -0.32;
  shadeOuter.castShadow = true;
  // White reflective inner cone
  const shadeInner = new THREE.Mesh(
    new THREE.ConeGeometry(1.37, 1.6, 26, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xf7f2e4,
      emissive: 0xffd28a,
      emissiveIntensity: 0.18,
      roughness: 0.35,
      side: THREE.BackSide,
    })
  );
  shadeInner.position.y = -0.32;
  // Rolled rim ring on bottom edge of shade
  const shadeRim = new THREE.Mesh(new THREE.TorusGeometry(1.41, 0.045, 10, 32), lampMat);
  shadeRim.rotation.x = Math.PI / 2;
  shadeRim.position.y = -1.14;

  // Warm frosted tungsten bulb nested inside shade
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffc873,
    emissiveIntensity: initialTheme.lampBulbEmissive,
    roughness: 0.15,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 14), lampBulbMat);
  bulb.position.y = -0.45;
  shadeGroup.add(shadeCap, shadeOuter, shadeInner, shadeRim, bulb);
  lampGroup.add(shadeGroup);
  group.add(lampGroup);

  // Lamp braided black power cord trailing from back of lamp base to back-wall AC outlet
  const lampCordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-17.4, DESK_TOP_Y + 0.12, -8.8),
    new THREE.Vector3(-18.2, DESK_TOP_Y + 0.1, -11.4),
    new THREE.Vector3(-17.8, 0.6, -12.75),
    new THREE.Vector3(-16.6, 1.75, -12.82),
  ]);
  const lampCord = new THREE.Mesh(
    new THREE.TubeGeometry(lampCordCurve, 24, 0.085, 8, false),
    rubberBlackMat
  );
  group.add(lampCord);

  // World position of the bulb for the real SpotLight in Scene3DBlueprint
  group.updateMatrixWorld(true);
  const lampBulbPos = new THREE.Vector3();
  bulb.getWorldPosition(lampBulbPos);
  const lampTargetPos = new THREE.Vector3(-0.8, 0, 0.2);

  // =========================================================================
  // 5. BACK WALL PEGBOARD, SCULPTED 3D TOOLS, & GARAGE WALL DECOR
  // =========================================================================
  let pegTex = trackTex(createPegboardTexture(initialTheme.pegHex, initialTheme.pegHoleHex));
  const pegMat = new THREE.MeshStandardMaterial({
    map: pegTex,
    roughness: 0.84,
  });
  const pegCenterX = -0.6;
  const pegW = 24.4;
  const pegH = 8.4;
  const pegY = 5.4;
  const pegZ = -12.92;

  const pegBoard = new THREE.Mesh(new RoundedBoxGeometry(pegW, pegH, 0.24, 2, 0.05), pegMat);
  pegBoard.position.set(pegCenterX, pegY, pegZ);
  pegBoard.receiveShadow = true;
  pegBoard.castShadow = true;
  group.add(pegBoard);

  // Complete 4-sided mitered wood + dark steel border frame around pegboard
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(pegW + 0.6, 0.36, 0.42), darkWoodMat);
  fTop.position.set(pegCenterX, pegY + pegH / 2 + 0.16, pegZ + 0.04);
  const fBot = fTop.clone();
  fBot.position.y = pegY - pegH / 2 - 0.16;
  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.36, pegH + 0.68, 0.42), darkWoodMat);
  fLeft.position.set(pegCenterX - pegW / 2 - 0.16, pegY, pegZ + 0.04);
  const fRight = fLeft.clone();
  fRight.position.x = pegCenterX + pegW / 2 + 0.16;
  group.add(fTop, fBot, fLeft, fRight);

  // Helper for silver pegboard hook pins
  const addHook = (x: number, y: number) => {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 8), chromeMat);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(x, y, pegZ + 0.26);
    group.add(pin);
  };

  // --- Tool 1: Realistic Claw Hammer (left section of pegboard) ---
  const hammer = new THREE.Group();
  hammer.position.set(-10.4, 6.2, pegZ + 0.34);
  addHook(-10.8, 7.6);
  addHook(-10.0, 7.6);
  const hamHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 3.6, 12), hickoryMat);
  hamHandle.position.y = -0.35;
  hamHandle.castShadow = true;
  const hamGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 1.35, 12), rubberBlackMat);
  hamGrip.position.y = -1.45;
  const hamHead = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.56, 0.46, 2, 0.08), darkSteelMat);
  hamHead.position.set(0.12, 1.45, 0);
  hamHead.castShadow = true;
  const hamFace = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.48, 14), brushedSteelMat);
  hamFace.rotation.z = Math.PI / 2;
  hamFace.position.set(0.95, 1.45, 0);
  const hamClaw = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.42), darkSteelMat);
  hamClaw.position.set(-0.78, 1.28, 0);
  hamClaw.rotation.z = 0.52;
  hammer.add(hamHandle, hamGrip, hamHead, hamFace, hamClaw);
  group.add(hammer);

  // --- Tool 2: Sculpted Combination Pliers & Needle-Nose Pliers ---
  [
    { x: -8.1, grip: redPaintMat, noseLen: 0.95 },
    { x: -6.5, grip: yellowPaintMat, noseLen: 1.25 },
  ].forEach((pl) => {
    const pg = new THREE.Group();
    pg.position.set(pl.x, 6.4, pegZ + 0.32);
    addHook(pl.x - 0.32, 6.85);
    addHook(pl.x + 0.32, 6.85);
    // Dipped ergonomic rubber grips curving apart
    [-1, 1].forEach((side) => {
      const h = new THREE.Mesh(new RoundedBoxGeometry(0.22, 1.85, 0.18, 2, 0.08), pl.grip);
      h.position.set(side * 0.28, -0.78, 0);
      h.rotation.z = side * 0.16;
      h.castShadow = true;
      pg.add(h);
    });
    // Forged steel pivot joint + jaws
    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 14), brushedSteelMat);
    pivot.rotation.x = Math.PI / 2;
    pivot.position.set(0, 0.22, 0);
    const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.18, pl.noseLen, 0.16), brushedSteelMat);
    jawL.position.set(-0.09, 0.25 + pl.noseLen / 2, 0);
    jawL.rotation.z = -0.06;
    const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.18, pl.noseLen, 0.16), brushedSteelMat);
    jawR.position.set(0.09, 0.25 + pl.noseLen / 2, 0);
    jawR.rotation.z = 0.06;
    pg.add(pivot, jawL, jawR);
    group.add(pg);
  });

  // --- Tool 3: 4 Ergonomic Fluted Screwdrivers on a Horizontal Pegboard Holder Bar ---
  const sdRack = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.18, 0.56), darkSteelMat);
  sdRack.position.set(-2.6, 7.15, pegZ + 0.38);
  group.add(sdRack);
  [
    { x: -4.2, mat: redPaintMat, shaft: 2.0 },
    { x: -3.15, mat: yellowPaintMat, shaft: 1.75 },
    { x: -2.1, mat: bluePaintMat, shaft: 1.55 },
    { x: -1.05, mat: greenGripMat, shaft: 1.35 },
  ].forEach((sd) => {
    const sg = new THREE.Group();
    sg.position.set(sd.x, 7.25, pegZ + 0.44);
    const gripMain = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.19, 1.35, 10), sd.mat);
    gripMain.position.y = 0.72;
    gripMain.castShadow = true;
    const gripCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), rubberBlackMat);
    gripCap.position.y = 1.38;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 10), rubberBlackMat);
    collar.position.y = 0.05;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, sd.shaft, 8), chromeMat);
    shaft.position.y = -sd.shaft / 2;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.04), darkSteelMat);
    tip.position.y = -sd.shaft - 0.06;
    sg.add(gripMain, gripCap, collar, shaft, tip);
    group.add(sg);
  });

  // --- Tool 4: Wall Shelf on Steel L-Brackets holding Open-Front Parts Bins, Spray Cans & Bolt Jar ---
  const shelfX = -1.2;
  const wallShelfY = 3.25;
  const wallShelfW = 10.6;
  const wallShelf = new THREE.Mesh(
    new RoundedBoxGeometry(wallShelfW, 0.28, 2.2, 1, 0.04),
    darkWoodMat
  );
  wallShelf.position.set(shelfX, wallShelfY, pegZ + 1.15);
  wallShelf.castShadow = true;
  wallShelf.receiveShadow = true;
  group.add(wallShelf);

  // 2 Black steel L-brackets supporting the wall shelf
  [-3.8, 3.8].forEach((bx) => {
    const vArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.55, 0.18), darkSteelMat);
    vArm.position.set(shelfX + bx, wallShelfY - 0.9, pegZ + 0.22);
    const hArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 1.8), darkSteelMat);
    hArm.position.set(shelfX + bx, wallShelfY - 0.22, pegZ + 1.0);
    const diag = makeStrut(
      new THREE.Vector3(shelfX + bx, wallShelfY - 1.45, pegZ + 0.28),
      new THREE.Vector3(shelfX + bx, wallShelfY - 0.26, pegZ + 1.65),
      0.06,
      darkSteelMat
    );
    group.add(vArm, hArm, diag);
  });

  // 3 Sculpted Open-Front Workshop Parts Bins with white label cards
  const binColors = [bluePaintMat, redPaintMat, yellowPaintMat];
  binColors.forEach((bMat, idx) => {
    const bx = shelfX - 3.6 + idx * 1.95;
    const bg = new THREE.Group();
    bg.position.set(bx, wallShelfY + 0.14, pegZ + 1.25);
    const backBox = new THREE.Mesh(new RoundedBoxGeometry(1.62, 1.12, 1.15, 1, 0.05), bMat);
    backBox.position.set(0, 0.56, -0.2);
    backBox.castShadow = true;
    const frontScoop = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.62, 0.6, 1, 0.04), bMat);
    frontScoop.position.set(0, 0.31, 0.56);
    frontScoop.castShadow = true;
    const labelCard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.32),
      new THREE.MeshBasicMaterial({ color: 0xf4f1e6 })
    );
    labelCard.position.set(0, 0.34, 0.87);
    bg.add(backBox, frontScoop, labelCard);
    group.add(bg);
  });

  // 2 Realistic Aerosol Spray Cans (WD-40 + Contact Cleaner)
  const wd40Tex = trackTex(createAerosolLabelTexture('#1d4f91', '#e8b624', 'WD-40', 'MULTI-USE'));
  const cleanTex = trackTex(createAerosolLabelTexture('#c43b31', '#f3efe6', 'FLUX', 'CLEANER'));
  [
    { x: shelfX + 2.35, tex: wd40Tex, capMat: redPaintMat, h: 1.85 },
    { x: shelfX + 3.45, tex: cleanTex, capMat: bluePaintMat, h: 1.65 },
  ].forEach((can) => {
    const cg = new THREE.Group();
    cg.position.set(can.x, wallShelfY + 0.14, pegZ + 1.15);
    const canMat = new THREE.MeshStandardMaterial({ map: can.tex, roughness: 0.35, metalness: 0.25 });
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, can.h, 20),
      [canMat, brushedSteelMat, brushedSteelMat]
    );
    body.position.y = can.h / 2;
    body.castShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), brushedSteelMat);
    dome.position.y = can.h;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.36, 16), can.capMat);
    cap.position.y = can.h + 0.34;
    cg.add(body, dome, cap);
    group.add(cg);
  });

  // Translucent Glass Mason Jar with Brass Bolts
  const jarGroup = new THREE.Group();
  jarGroup.position.set(shelfX + 4.55, wallShelfY + 0.14, pegZ + 1.2);
  const jarGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 1.18, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xdff2ec,
      roughness: 0.15,
      transmission: 0.55,
      transparent: true,
      opacity: 0.65,
    })
  );
  jarGlass.position.y = 0.59;
  const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 18), brassMat);
  jarLid.position.y = 1.24;
  const boltHeap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.36, 0.52, 14), brassMat);
  boltHeap.position.y = 0.3;
  jarGroup.add(jarGlass, jarLid, boltHeap);
  group.add(jarGroup);

  // --- Tool 5: 4 Graduated Combination Wrenches (Open Jaw + Ring End) ---
  [0, 1, 2, 3].forEach((i) => {
    const wx = 3.2 + i * 1.1;
    const len = 3.1 - i * 0.38;
    const wy = 6.9 - i * 0.22;
    addHook(wx, wy + len / 2 + 0.25);
    const wg = new THREE.Group();
    wg.position.set(wx, wy, pegZ + 0.32);
    const shaft = new THREE.Mesh(new RoundedBoxGeometry(0.24 - i * 0.02, len, 0.1, 1, 0.03), brushedSteelMat);
    shaft.castShadow = true;
    // Open-end U-jaw at top
    const jaw = new THREE.Mesh(
      new THREE.TorusGeometry(0.32 - i * 0.03, 0.11, 8, 16, Math.PI * 1.48),
      brushedSteelMat
    );
    jaw.rotation.z = Math.PI * 0.76;
    jaw.position.y = len / 2 + 0.18;
    // Closed box-end ring at bottom
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.24 - i * 0.025, 0.09, 8, 16),
      brushedSteelMat
    );
    ring.position.y = -len / 2 - 0.14;
    wg.add(shaft, jaw, ring);
    group.add(wg);
  });

  // --- Tool 6: Yellow/Black Tape Measure + Coiled Ethernet Cable on Far-Right of Pegboard ---
  const tapeMeasure = new THREE.Group();
  tapeMeasure.position.set(8.6, 7.1, pegZ + 0.42);
  addHook(8.6, 7.85);
  const tmCase = new THREE.Mesh(new RoundedBoxGeometry(1.22, 1.18, 0.58, 2, 0.22), yellowPaintMat);
  tmCase.castShadow = true;
  const tmBumper = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.82, 0.64, 2, 0.14), rubberBlackMat);
  const tmHook = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.12), chromeMat);
  tmHook.position.set(-0.68, -0.42, 0);
  tapeMeasure.add(tmCase, tmBumper, tmHook);
  group.add(tapeMeasure);

  // Coiled dark-blue workshop test cable hanging neatly
  addHook(8.6, 4.95);
  for (let k = 0; k < 4; k += 1) {
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.085, 8, 24),
      bluePaintMat
    );
    coil.scale.set(0.75, 1.25, 1);
    coil.position.set(8.6, 3.85, pegZ + 0.28 + k * 0.1);
    group.add(coil);
  }

  // --- Wall Decor Left of Pegboard: Framed Blueprint Poster + Electrical Conduit & AC Outlet ---
  const posterTex = trackTex(createBlueprintPosterTexture());
  const posterFrame = new THREE.Mesh(new THREE.BoxGeometry(4.0, 4.8, 0.22), darkWoodMat);
  posterFrame.position.set(-15.7, 5.45, -13.06);
  posterFrame.castShadow = true;
  const posterArt = new THREE.Mesh(
    new THREE.PlaneGeometry(3.64, 4.44),
    new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.62 })
  );
  posterArt.position.set(-15.7, 5.45, -12.94);
  group.add(posterFrame, posterArt);

  // Galvanized steel electrical conduit pipe + double AC outlet box behind lamp
  const conduitPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 24, 10), brushedSteelMat);
  conduitPipe.position.set(-16.6, -2.2, -13.0);
  const outletBox = new THREE.Mesh(new RoundedBoxGeometry(1.15, 1.55, 0.44, 1, 0.05), brushedSteelMat);
  outletBox.position.set(-16.6, 1.9, -12.92);
  const outletFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 1.26),
    new THREE.MeshStandardMaterial({ color: 0xebe8df, roughness: 0.6 })
  );
  outletFace.position.set(-16.6, 1.9, -12.69);
  const plugBody = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.34, 0.36, 1, 0.06), rubberBlackMat);
  plugBody.position.set(-16.6, 1.72, -12.56);
  group.add(conduitPipe, outletBox, outletFace, plugBody);

  // --- Wall Decor Right of Pegboard: Classic Round Garage Wall Clock + Safety Sign ---
  const clockTex = trackTex(createClockFaceTexture());
  const clockGroup = new THREE.Group();
  clockGroup.position.set(14.8, 6.0, -13.02);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.2, 12, 36), darkSteelMat);
  clockRim.castShadow = true;
  const clockCase = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.4, 32), darkSteelMat);
  clockCase.rotation.x = Math.PI / 2;
  clockCase.position.z = -0.18;
  const clockDial = new THREE.Mesh(
    new THREE.CircleGeometry(1.74, 32),
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.45 })
  );
  clockDial.position.z = 0.06;
  clockGroup.add(clockCase, clockRim, clockDial);
  group.add(clockGroup);

  // Yellow/Black Garage Workshop Safety Sign below the clock
  const signTex = trackTex(createWarningSignTexture());
  const signPlate = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.05, 0.14),
    [
      darkSteelMat,
      darkSteelMat,
      darkSteelMat,
      darkSteelMat,
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45, metalness: 0.2 }),
      darkSteelMat,
    ]
  );
  signPlate.position.set(14.8, 2.35, -13.08);
  signPlate.castShadow = true;
  group.add(signPlate);

  // =========================================================================
  // 6. DETAILED TABLETOP PROPS (Strictly Outside the Cutting Mat!)
  // =========================================================================

  // --- Left Margin: Digital Multimeter (x: -15.4, z: -2.0) ---
  const meterTex = trackTex(createMultimeterTexture());
  const multimeter = new THREE.Group();
  multimeter.position.set(-15.4, DESK_TOP_Y + 0.26, -2.0);
  multimeter.rotation.y = 0.26;
  // Protective yellow rubber holster + dark face
  const mmHolster = new THREE.Mesh(new RoundedBoxGeometry(2.25, 0.52, 3.65, 2, 0.14), yellowPaintMat);
  mmHolster.castShadow = true;
  mmHolster.receiveShadow = true;
  const mmFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 3.3),
    new THREE.MeshStandardMaterial({ map: meterTex, roughness: 0.42 })
  );
  mmFace.rotation.x = -Math.PI / 2;
  mmFace.position.y = 0.265;
  // Raised rotary selector dial knob
  const mmDial = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.18, 20), rubberBlackMat);
  mmDial.position.set(0, 0.34, 0.28);
  const mmDialBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.86), darkSteelMat);
  mmDialBar.position.set(0, 0.44, 0.28);
  mmDialBar.rotation.y = -0.55;
  multimeter.add(mmHolster, mmFace, mmDial, mmDialBar);
  group.add(multimeter);

  // --- Left Margin: Open Engineering Spiral Notebook + Mechanical Pencil (x: -15.5, z: +2.35) ---
  const nbTex = trackTex(createNotebookTexture());
  const notebook = new THREE.Group();
  notebook.position.set(-15.5, DESK_TOP_Y + 0.11, 2.35);
  notebook.rotation.y = 0.14;
  const nbCover = new THREE.Mesh(new RoundedBoxGeometry(3.75, 0.14, 2.85, 1, 0.03), darkSteelMat);
  nbCover.castShadow = true;
  const nbPages = new THREE.Mesh(
    new THREE.BoxGeometry(3.58, 0.12, 2.68),
    [
      new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ map: nbTex, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.9 }),
    ]
  );
  nbPages.position.y = 0.1;
  // Metallic spiral rings along spine
  for (let r = 0; r < 8; r += 1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 12), chromeMat);
    ring.position.set(0, 0.16, -1.1 + r * 0.31);
    notebook.add(ring);
  }
  notebook.add(nbCover, nbPages);
  group.add(notebook);

  // Wooden hexagonal pencil with brass ferrule & pink eraser
  const pencil = new THREE.Group();
  pencil.position.set(-15.0, DESK_TOP_Y + 0.25, 4.15);
  pencil.rotation.y = 0.34;
  const pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.75, 6), yellowPaintMat);
  pShaft.rotation.z = Math.PI / 2;
  pShaft.castShadow = true;
  const pTipWood = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), hickoryMat);
  pTipWood.rotation.z = -Math.PI / 2;
  pTipWood.position.x = 1.54;
  const pLead = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), rubberBlackMat);
  pLead.rotation.z = -Math.PI / 2;
  pLead.position.x = 1.72;
  const pFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 10), brassMat);
  pFerrule.rotation.z = Math.PI / 2;
  pFerrule.position.x = -1.48;
  const pEraser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10),
    new THREE.MeshStandardMaterial({ color: 0xd98486, roughness: 0.85 })
  );
  pEraser.rotation.z = Math.PI / 2;
  pEraser.position.x = -1.68;
  pencil.add(pShaft, pTipWood, pLead, pFerrule, pEraser);
  group.add(pencil);

  // --- Left Margin: Sticky Notes Stack + Hollow Masking Tape Roll (z: +6.1..+7.5) ---
  const stickyTex = trackTex(createStickyNoteTexture());
  const notePad = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.26, 2.05),
    new THREE.MeshStandardMaterial({ map: stickyTex, roughness: 0.85 })
  );
  notePad.position.set(-14.8, DESK_TOP_Y + 0.13, 6.15);
  notePad.rotation.y = -0.14;
  notePad.castShadow = true;
  group.add(notePad);

  // True hollow masking tape roll (outer cream tape + inner cardboard ring)
  const tapeRoll = new THREE.Group();
  tapeRoll.position.set(-15.2, DESK_TOP_Y + 0.34, 8.75);
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xe6d5a3, roughness: 0.84 });
  const tapeOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.68, 28, 1, true), tapeMat);
  tapeOuter.castShadow = true;
  const tapeInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 0.68, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x9c7650, roughness: 0.9, side: THREE.BackSide })
  );
  const tapeTopRing = new THREE.Mesh(new THREE.RingGeometry(0.76, 1.12, 28), tapeMat);
  tapeTopRing.rotation.x = -Math.PI / 2;
  tapeTopRing.position.y = 0.34;
  tapeRoll.add(tapeOuter, tapeInner, tapeTopRing);
  group.add(tapeRoll);

  // Front-left margin: Precision screwdriver resting parallel to cutting mat
  const deskDriver = new THREE.Group();
  deskDriver.position.set(-10.6, DESK_TOP_Y + 0.16, 10.1);
  deskDriver.rotation.y = 0.08;
  const ddGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 1.45, 10), redPaintMat);
  ddGrip.rotation.z = Math.PI / 2;
  ddGrip.castShadow = true;
  const ddShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 2.1, 8), chromeMat);
  ddShaft.rotation.z = Math.PI / 2;
  ddShaft.position.x = 1.75;
  deskDriver.add(ddGrip, ddShaft);
  group.add(deskDriver);

  // --- Right Margin: Stoneware Coffee Mug on Cork Coaster (x: +15.3, z: -5.2) ---
  const mugTex = trackTex(createMugLabelTexture());
  const mugGroup = new THREE.Group();
  mugGroup.position.set(15.3, DESK_TOP_Y, -5.2);
  mugGroup.rotation.y = -0.7;
  // Round cork coaster
  const coaster = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.2, 0.1, 24), corkMat);
  coaster.position.y = 0.05;
  coaster.receiveShadow = true;
  const mugWallMat = new THREE.MeshStandardMaterial({
    map: mugTex,
    roughness: 0.34,
    metalness: 0.04,
  });
  const mugDarkRim = new THREE.MeshStandardMaterial({ color: 0x384b47, roughness: 0.32 });
  const mugOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.8, 1.65, 28, 1, true),
    mugWallMat
  );
  mugOuter.position.y = 0.92;
  mugOuter.castShadow = true;
  const mugInnerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.74, 1.55, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.3, side: THREE.BackSide })
  );
  mugInnerWall.position.y = 0.94;
  const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.055, 10, 28), mugDarkRim);
  mugRim.rotation.x = Math.PI / 2;
  mugRim.position.y = 1.74;
  const coffeeSurf = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 22),
    new THREE.MeshStandardMaterial({ color: 0x382012, roughness: 0.16, metalness: 0.08 })
  );
  coffeeSurf.rotation.x = -Math.PI / 2;
  coffeeSurf.position.y = 1.48;
  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.11, 10, 20, Math.PI * 1.25),
    new THREE.MeshStandardMaterial({ color: 0xd9d0c1, roughness: 0.34 })
  );
  mugHandle.rotation.z = -Math.PI * 0.62;
  mugHandle.position.set(0.86, 0.92, 0);
  mugGroup.add(coaster, mugOuter, mugInnerWall, mugRim, coffeeSurf, mugHandle);
  group.add(mugGroup);

  // --- Right Margin: Engraved Stainless Steel Ruler (cleanly inside viewport!) ---
  const rulerTex = trackTex(createSteelRulerTexture());
  const rulerMat = new THREE.MeshStandardMaterial({
    map: rulerTex,
    roughness: 0.28,
    metalness: 0.78,
  });
  const ruler = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.055, 6.2),
    [brushedSteelMat, brushedSteelMat, rulerMat, brushedSteelMat, brushedSteelMat, brushedSteelMat]
  );
  ruler.position.set(14.9, DESK_TOP_Y + 0.03, -0.4);
  ruler.rotation.y = -0.09;
  ruler.castShadow = true;
  ruler.receiveShadow = true;
  group.add(ruler);

  // --- Right Margin: Divided Plastic Parts Organizer Box (x: +15.1, z: +4.2) ---
  const organizer = new THREE.Group();
  organizer.position.set(15.1, DESK_TOP_Y, 4.2);
  organizer.rotation.y = 0.12;
  const orgCaseMat = new THREE.MeshStandardMaterial({ color: 0x2c4b6e, roughness: 0.52 });
  const orgBase = new THREE.Mesh(new RoundedBoxGeometry(2.7, 0.18, 3.6, 1, 0.04), orgCaseMat);
  orgBase.position.y = 0.09;
  orgBase.castShadow = true;
  // Outer walls + internal compartment dividers
  const owL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 3.55), orgCaseMat);
  owL.position.set(-1.28, 0.34, 0);
  const owR = owL.clone();
  owR.position.x = 1.28;
  const owF = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.56, 0.14), orgCaseMat);
  owF.position.set(0, 0.34, 1.72);
  const owB = owF.clone();
  owB.position.z = -1.72;
  const divMidV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 3.45), orgCaseMat);
  divMidV.position.set(0, 0.3, 0);
  const divH1 = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.46, 0.1), orgCaseMat);
  divH1.position.set(0, 0.3, -0.58);
  const divH2 = divH1.clone();
  divH2.position.z = 0.58;
  organizer.add(owL, owR, owF, owB, divMidV, divH1, divH2, orgBase);

  // Tiny colorful electronic parts inside the 6 compartments (brass nuts, red/green caps, chrome screws)
  const partMats = [brassMat, chromeMat, redPaintMat, yellowPaintMat, greenGripMat, brushedSteelMat];
  [-0.64, 0.64].forEach((cx, ci) => {
    [-1.14, 0, 1.14].forEach((cz, ri) => {
      const pm = partMats[(ci * 3 + ri) % partMats.length];
      for (let p = 0; p < 4; p += 1) {
        const piece = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 8), pm);
        piece.position.set(cx + (p % 2 - 0.5) * 0.42, 0.26, cz + (Math.floor(p / 2) - 0.5) * 0.38);
        organizer.add(piece);
      }
    });
  });
  group.add(organizer);

  // --- Front-Right Margin: Solder Wire Spool + Brass Tip Cleaner Cup ---
  const spool = new THREE.Group();
  spool.position.set(8.6, DESK_TOP_Y, 10.1);
  const botFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.14, 24), bluePaintMat);
  botFlange.position.y = 0.07;
  const topFlange = botFlange.clone();
  topFlange.position.y = 1.04;
  const solderCore = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.86, 24), brushedSteelMat);
  solderCore.position.y = 0.56;
  const spoolHole = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.16, 16), rubberBlackMat);
  spoolHole.position.y = 0.56;
  spool.add(botFlange, topFlange, solderCore, spoolHole);
  spool.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  group.add(spool);

  // Brass soldering tip-cleaner dome cup beside spool
  const cleanerCup = new THREE.Group();
  cleanerCup.position.set(6.0, DESK_TOP_Y, 10.2);
  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.54, 18), darkSteelMat);
  cupBody.position.y = 0.27;
  cupBody.castShadow = true;
  const brassSponge = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 10), brassMat);
  brassSponge.scale.y = 0.45;
  brassSponge.position.y = 0.52;
  cleanerCup.add(cupBody, brassSponge);
  group.add(cleanerCup);

  // =========================================================================
  // 7. FLOOR-STANDING GARAGE FURNITURE (Rolling Tool Chest, Shelving Rack, Shop Stool, Trash Bin)
  // =========================================================================

  // --- A. Red Rolling Mechanic Tool Chest (Left side of garage on concrete floor) ---
  const chest = new THREE.Group();
  chest.position.set(-25.4, FLOOR_Y, -7.8);
  chest.rotation.y = 0.18;
  const chestBody = new THREE.Mesh(new RoundedBoxGeometry(7.2, 12.2, 5.2, 2, 0.14), redPaintMat);
  chestBody.position.y = 6.9;
  chestBody.castShadow = true;
  chestBody.receiveShadow = true;
  chest.add(chestBody);
  // Rubber top work mat
  const chestTopMat = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 4.8), rubberBlackMat);
  chestTopMat.position.y = 13.07;
  chest.add(chestTopMat);
  // 5 Stacked Drawers with brushed aluminum pull bars
  for (let d = 0; d < 5; d += 1) {
    const dy = 2.4 + d * 2.15;
    const face = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.72, 0.16), redPaintMat);
    face.position.set(0, dy, 2.62);
    const pull = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.24, 0.28), chromeMat);
    pull.position.set(0, dy + 0.58, 2.74);
    chest.add(face, pull);
  }
  // 4 Swivel Caster Wheels on concrete floor
  [
    [-2.7, -1.8],
    [2.7, -1.8],
    [-2.7, 1.8],
    [2.7, 1.8],
  ].forEach(([cx, cz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 14), rubberBlackMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(cx, 0.42, cz);
    chest.add(wheel);
  });
  // Side push handle
  const pushHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.0, 10), chromeMat);
  pushHandle.rotation.x = Math.PI / 2;
  pushHandle.position.set(4.1, 11.6, 0);
  chest.add(pushHandle);
  group.add(chest);

  // --- B. Heavy-Duty 4-Tier Industrial Metal Shelving Rack (Right side of garage) ---
  const rack = new THREE.Group();
  rack.position.set(26.6, FLOOR_Y, -8.0);
  rack.rotation.y = -0.14;
  const rackH = 21.5;
  [
    [-3.6, -2.4],
    [3.6, -2.4],
    [-3.6, 2.4],
    [3.6, 2.4],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, rackH, 0.35), darkSteelMat);
    post.position.set(px, rackH / 2, pz);
    post.castShadow = true;
    rack.add(post);
  });
  [2.2, 8.2, 14.2, 20.2].forEach((sy, idx) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.34, 4.9), hickoryMat);
    plank.position.set(0, sy, 0);
    plank.receiveShadow = true;
    plank.castShadow = true;
    rack.add(plank);

    // Populate shelves with garage storage totes, cardboard boxes & paint cans
    if (idx === 0) {
      const tote = new THREE.Mesh(new RoundedBoxGeometry(4.4, 3.2, 3.6, 1, 0.1), bluePaintMat);
      tote.position.set(-1.1, sy + 1.75, 0);
      rack.add(tote);
    } else if (idx === 1) {
      const boxA = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 3.4), cardboardMat);
      boxA.position.set(-1.6, sy + 1.55, 0.1);
      const boxB = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 3.0), cardboardMat);
      boxB.position.set(1.7, sy + 1.35, -0.1);
      rack.add(boxA, boxB);
    } else if (idx === 2) {
      // Paint cans & yellow parts crate
      const crate = new THREE.Mesh(new RoundedBoxGeometry(3.2, 2.1, 3.2, 1, 0.08), yellowPaintMat);
      crate.position.set(-1.5, sy + 1.2, 0);
      const pCan1 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 16), brushedSteelMat);
      pCan1.position.set(1.5, sy + 1.25, 0.6);
      const pCan2 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.9, 16), redPaintMat);
      pCan2.position.set(2.2, sy + 1.1, -0.9);
      rack.add(crate, pCan1, pCan2);
    }
  });
  group.add(rack);

  // --- C. Chrome & Red Vinyl Garage Shop Stool (Front-right on garage floor) ---
  const stool = new THREE.Group();
  stool.position.set(22.2, FLOOR_Y, 6.2);
  const seatH = 10.2;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const topP = new THREE.Vector3(Math.cos(a) * 1.4, seatH - 0.3, Math.sin(a) * 1.4);
    const botP = new THREE.Vector3(Math.cos(a) * 2.25, 0.1, Math.sin(a) * 2.25);
    stool.add(makeStrut(topP, botP, 0.14, chromeMat));
  }
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.12, 10, 28), chromeMat);
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = 3.6;
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.05, 1.05, 24), redPaintMat);
  cushion.position.y = seatH;
  cushion.castShadow = true;
  const cushionTrim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.12, 8, 28), chromeMat);
  cushionTrim.rotation.x = Math.PI / 2;
  cushionTrim.position.y = seatH - 0.45;
  stool.add(footRing, cushion, cushionTrim);
  group.add(stool);

  // --- D. Galvanized Metal Workshop Trash Bin (Front-left on garage floor) ---
  const bin = new THREE.Group();
  bin.position.set(-22.8, FLOOR_Y, 5.2);
  const binBody = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 1.65, 5.0, 20, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x7a838a,
      roughness: 0.48,
      metalness: 0.65,
      side: THREE.DoubleSide,
    })
  );
  binBody.position.y = 2.5;
  binBody.castShadow = true;
  const binRim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.1, 8, 24), brushedSteelMat);
  binRim.rotation.x = Math.PI / 2;
  binRim.position.y = 5.0;
  bin.add(binBody, binRim);
  group.add(bin);

  // =========================================================================
  // 8. LIVE THEME SWITCHING & RESOURCE DISPOSAL
  // =========================================================================
  const applyTheme = (theme: WorkbenchThemeConfig) => {
    matEdgeMat.color.set(theme.matBaseHex).multiplyScalar(0.78);
    lampBulbMat.emissiveIntensity = theme.lampBulbEmissive;
    winGlassMat.color.setHex(theme.windowGlassHex);
    winGlassMat.emissive.setHex(theme.windowEmissiveHex);
    winGlassMat.emissiveIntensity = theme.windowEmissiveIntensity;

    const nextWall = createGarageWallTexture(theme.wallHex, theme.wallMortarHex, theme.wallDadoHex);
    wallMat.map = nextWall;
    wallMat.needsUpdate = true;
    wallTex.dispose();
    wallTex = nextWall;

    const nextFloor = createConcreteFloorTexture(theme.floorBaseHex, theme.floorJointHex);
    floorMat.map = nextFloor;
    floorMat.needsUpdate = true;
    floorTex.dispose();
    floorTex = nextFloor;

    const nextWood = createWoodTexture(theme.deskBaseHex, theme.deskGrainHex);
    deskMat.map = nextWood;
    deskMat.needsUpdate = true;
    woodTex.dispose();
    woodTex = nextWood;

    const nextMat = createMatRulerTexture(
      theme.matBaseHex,
      theme.matGridHex,
      theme.matMajorHex,
      theme.matBorderHex,
      theme.matTextHex
    );
    matTopMat.map = nextMat;
    matTopMat.needsUpdate = true;
    matTex.dispose();
    matTex = nextMat;

    const nextPeg = createPegboardTexture(theme.pegHex, theme.pegHoleHex);
    pegMat.map = nextPeg;
    pegMat.needsUpdate = true;
    pegTex.dispose();
    pegTex = nextPeg;
  };

  const disposeTextures = () => {
    wallTex.dispose();
    floorTex.dispose();
    woodTex.dispose();
    matTex.dispose();
    pegTex.dispose();
    ownedTextures.forEach((t) => t.dispose());
  };

  return { group, lampBulbMat, lampBulbPos, lampTargetPos, applyTheme, disposeTextures };
}
