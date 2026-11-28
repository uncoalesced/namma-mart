// Engineered by uncoalesced
import * as THREE from 'three';
import {
  GameState,
  ITEM_DEFINITIONS,
  ItemId,
  PALETTE_THREE,
  QualityMode,
  SHIFT_CONFIG,
  StationId,
} from '../types/contracts';

export const STATION_POSITIONS: Record<StationId, { x: number; z: number }> = {
  stock: { x: -2.8, z: -7.6 },
  billing: { x: -4.5, z: -2.8 },
  packing: { x: 4.5, z: -2.8 },
  manager: { x: 0, z: -5.5 },
  scooter_dock: { x: 0, z: 1.8 },
};

const SHELF_ORDER: readonly ItemId[] = [
  'nandini_milk',
  'maggi_masala',
  'filter_coffee',
  'lays_magic',
  'tender_coconut',
];

const SHELF_X_POSITIONS: readonly number[] = [-5.6, -2.8, 0, 2.8, 5.6];
const SHELF_Z = -8.8;
const MAX_PARCEL_SLOTS = 4;
const STEAM_CUBE_COUNT = 6;

interface ShelfVisual {
  itemId: ItemId;
  packs: THREE.Group[];
  warningBar: THREE.Mesh;
  warningMaterial: THREE.MeshStandardMaterial;
}

interface ParcelSlotVisual {
  group: THREE.Group;
  bodyMaterial: THREE.MeshStandardMaterial;
}

export class KiranaInterior {
  public readonly group: THREE.Group;

  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly shadowCasters: THREE.Mesh[] = [];
  private readonly shadowReceivers: THREE.Mesh[] = [];

  private readonly shelfVisuals: ShelfVisual[] = [];
  private readonly qrMaterial: THREE.MeshStandardMaterial;
  private readonly parcelSlots: ParcelSlotVisual[] = [];
  private readonly routerIndicatorMaterial: THREE.MeshStandardMaterial;
  private readonly steamCubes: THREE.Mesh[] = [];
  private readonly spillGroup: THREE.Group;
  private readonly proximityRing: THREE.Mesh;

  private animTimeSec = 0;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'KiranaInterior';

    this.buildStoreShell();
    this.buildShelves();
    this.buildSupplyCrates();
    this.qrMaterial = this.buildBillingCounter();
    this.buildPackingTable();
    this.routerIndicatorMaterial = this.buildManagerDeskAndRouter();
    this.spillGroup = this.buildSpillPuddle();
    this.buildScooterBayOutline();
    this.proximityRing = this.buildProximityRing();

    this.setQualityMode('gpu');
  }

  public update(state: GameState, dtSec: number): void {
    this.animTimeSec += Math.max(0, dtSec);

    // 1. Update shelf stock packs and zero-stock warning bars
    const pulse = 0.5 + 0.5 * Math.sin(this.animTimeSec * 7);
    for (const shelf of this.shelfVisuals) {
      const count = state.shelfStock[shelf.itemId];
      for (let i = 0; i < shelf.packs.length; i++) {
        shelf.packs[i].visible = i < count;
      }
      const isEmpty = count === 0;
      shelf.warningBar.visible = isEmpty;
      if (isEmpty) {
        shelf.warningMaterial.emissiveIntensity = 0.35 + pulse * 0.95;
        shelf.warningBar.scale.set(1, 0.85 + pulse * 0.4, 1);
      }
    }

    // 2. Update billing QR standee status
    const upiFrozen = state.upiFrozenSec > 0;
    const qrColor = upiFrozen ? PALETTE_THREE.oxblood : PALETTE_THREE.forest;
    this.qrMaterial.color.setHex(qrColor);
    this.qrMaterial.emissive.setHex(qrColor);
    this.qrMaterial.emissiveIntensity = upiFrozen ? 0.45 + pulse * 0.65 : 0.2;

    // 3. Update packing table parcel bags
    const activeParcels = state.deliveryTickets.filter(
      (ticket) => ticket.status === 'packing' || ticket.status === 'ready_for_scooter',
    );
    for (let i = 0; i < this.parcelSlots.length; i++) {
      const slot = this.parcelSlots[i];
      if (i < activeParcels.length) {
        slot.group.visible = true;
        const isReady = activeParcels[i].status === 'ready_for_scooter';
        slot.bodyMaterial.color.setHex(
          isReady ? PALETTE_THREE.forest : PALETTE_THREE.terracotta,
        );
      } else {
        slot.group.visible = false;
      }
    }

    // 4. Update router LED indicator and manager coffee steam
    const routerDown = state.upiFrozenSec > 0 || state.activeEvent === 'UPI_DOWN';
    if (routerDown) {
      const blinkOn = Math.floor(this.animTimeSec * 6) % 2 === 0;
      this.routerIndicatorMaterial.color.setHex(
        blinkOn ? PALETTE_THREE.oxblood : PALETTE_THREE.midnight,
      );
      this.routerIndicatorMaterial.emissive.setHex(PALETTE_THREE.oxblood);
      this.routerIndicatorMaterial.emissiveIntensity = blinkOn ? 1.2 : 0.1;
    } else {
      this.routerIndicatorMaterial.color.setHex(PALETTE_THREE.forest);
      this.routerIndicatorMaterial.emissive.setHex(PALETTE_THREE.forest);
      this.routerIndicatorMaterial.emissiveIntensity = 0.45;
    }

    const coffeeActive = state.coffeeBoostSec > 0;
    for (let i = 0; i < this.steamCubes.length; i++) {
      const cube = this.steamCubes[i];
      cube.visible = coffeeActive;
      if (coffeeActive) {
        const phase = (this.animTimeSec * 0.9 + i / STEAM_CUBE_COUNT) % 1;
        cube.position.y = 1.02 + phase * 0.85;
        cube.position.x = -0.48 + Math.sin(this.animTimeSec * 3.5 + i * 1.1) * 0.07;
        cube.position.z = 0.12 + Math.cos(this.animTimeSec * 2.8 + i * 0.9) * 0.05;
        const scale = Math.max(0.2, 1 - phase * 0.7);
        cube.scale.setScalar(scale);
        cube.rotation.y = this.animTimeSec * 1.5 + i;
      }
    }

    // 5. Update floor spill visibility
    this.spillGroup.visible = state.spillActive;

    // 6. Update station proximity highlight ring
    const nearby = state.player.nearbyStation;
    if (nearby !== null) {
      const target = STATION_POSITIONS[nearby];
      this.proximityRing.visible = true;
      this.proximityRing.position.set(target.x, 0.025, target.z);
      const ringScale = 0.94 + 0.08 * Math.sin(this.animTimeSec * 5);
      this.proximityRing.scale.set(ringScale, ringScale, 1);
    } else {
      this.proximityRing.visible = false;
    }
  }

  public setQualityMode(mode: QualityMode): void {
    const enabled = mode === 'gpu';
    for (const mesh of this.shadowCasters) {
      mesh.castShadow = enabled;
    }
    for (const mesh of this.shadowReceivers) {
      mesh.receiveShadow = enabled;
    }
  }

  public dispose(): void {
    for (const geometry of this.geometries) {
      geometry.dispose();
    }
    for (const material of this.materials) {
      material.dispose();
    }
    this.geometries.clear();
    this.materials.clear();
    this.shadowCasters.length = 0;
    this.shadowReceivers.length = 0;
  }

  private trackGeometry<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometries.add(geometry);
    return geometry;
  }

  private trackMaterial<T extends THREE.Material>(material: T): T {
    this.materials.add(material);
    return material;
  }

  private createBoxMesh(
    width: number,
    height: number,
    depth: number,
    material: THREE.Material,
    castShadow: boolean,
    receiveShadow: boolean,
  ): THREE.Mesh {
    const geometry = this.trackGeometry(new THREE.BoxGeometry(width, height, depth));
    const mesh = new THREE.Mesh(geometry, material);
    if (castShadow) {
      this.shadowCasters.push(mesh);
    }
    if (receiveShadow) {
      this.shadowReceivers.push(mesh);
    }
    return mesh;
  }

  private buildStoreShell(): void {
    const floorMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.parchment,
        roughness: 0.9,
        metalness: 0.02,
      }),
    );
    const floor = this.createBoxMesh(16, 0.12, 12, floorMat, false, true);
    floor.position.set(0, -0.06, -6);
    this.group.add(floor);

    const gridMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.border,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );
    const xStripGeo = this.trackGeometry(new THREE.BoxGeometry(15.8, 0.008, 0.04));
    for (let z = -10; z <= -2; z += 2) {
      const strip = new THREE.Mesh(xStripGeo, gridMat);
      strip.position.set(0, 0.004, z);
      this.shadowReceivers.push(strip);
      this.group.add(strip);
    }
    const zStripGeo = this.trackGeometry(new THREE.BoxGeometry(0.04, 0.008, 11.8));
    for (let x = -6; x <= 6; x += 2) {
      const strip = new THREE.Mesh(zStripGeo, gridMat);
      strip.position.set(x, 0.004, -6);
      this.shadowReceivers.push(strip);
      this.group.add(strip);
    }

    const wallMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.surface,
        roughness: 0.85,
        metalness: 0.05,
      }),
    );

    const backWall = this.createBoxMesh(16.4, 2.2, 0.2, wallMat, true, true);
    backWall.position.set(0, 1.1, -12.1);
    this.group.add(backWall);

    const leftWall = this.createBoxMesh(0.2, 2.2, 12.2, wallMat, true, true);
    leftWall.position.set(-8.1, 1.1, -6);
    this.group.add(leftWall);

    const rightWall = this.createBoxMesh(0.2, 2.2, 12.2, wallMat, true, true);
    rightWall.position.set(8.1, 1.1, -6);
    this.group.add(rightWall);

    // Front wall sections leaving doorway x in [-2.2, 2.2] open
    const frontLeftWall = this.createBoxMesh(6.0, 2.2, 0.2, wallMat, true, true);
    frontLeftWall.position.set(-5.2, 1.1, 0);
    this.group.add(frontLeftWall);

    const frontRightWall = this.createBoxMesh(6.0, 2.2, 0.2, wallMat, true, true);
    frontRightWall.position.set(5.2, 1.1, 0);
    this.group.add(frontRightWall);

    // Storefront terracotta lintel at z = 0 spanning above doorway x in [-2.2, 2.2]
    const lintelMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.terracotta,
        roughness: 0.75,
        metalness: 0.05,
      }),
    );
    const lintelBeam = this.createBoxMesh(4.8, 0.32, 0.28, lintelMat, true, true);
    lintelBeam.position.set(0, 2.16, 0);
    this.group.add(lintelBeam);

    const leftJamb = this.createBoxMesh(0.14, 2.0, 0.24, lintelMat, true, true);
    leftJamb.position.set(-2.27, 1.0, 0);
    this.group.add(leftJamb);

    const rightJamb = this.createBoxMesh(0.14, 2.0, 0.24, lintelMat, true, true);
    rightJamb.position.set(2.27, 1.0, 0);
    this.group.add(rightJamb);
  }

  private buildShelves(): void {
    const rackMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.forest,
        roughness: 0.8,
        metalness: 0.05,
      }),
    );
    const trimMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.parchment,
        roughness: 0.75,
        metalness: 0.05,
      }),
    );

    const postGeo = this.trackGeometry(new THREE.BoxGeometry(0.1, 1.75, 0.1));
    const boardGeo = this.trackGeometry(new THREE.BoxGeometry(1.9, 0.07, 0.7));
    const packBodyGeo = this.trackGeometry(new THREE.BoxGeometry(0.26, 0.34, 0.28));
    const packTrimGeo = this.trackGeometry(new THREE.BoxGeometry(0.27, 0.08, 0.29));
    const warningGeo = this.trackGeometry(new THREE.BoxGeometry(1.72, 0.1, 0.08));

    for (let s = 0; s < SHELF_ORDER.length; s++) {
      const itemId = SHELF_ORDER[s];
      const rackGroup = new THREE.Group();
      rackGroup.position.set(SHELF_X_POSITIONS[s], 0, SHELF_Z);

      const postOffsets: Array<[number, number]> = [
        [-0.9, -0.3],
        [0.9, -0.3],
        [-0.9, 0.3],
        [0.9, 0.3],
      ];
      for (const [px, pz] of postOffsets) {
        const post = new THREE.Mesh(postGeo, rackMat);
        post.position.set(px, 0.875, pz);
        this.shadowCasters.push(post);
        this.shadowReceivers.push(post);
        rackGroup.add(post);
      }

      const boardHeights = [0.22, 0.92, 1.68];
      for (const by of boardHeights) {
        const board = new THREE.Mesh(boardGeo, rackMat);
        board.position.set(0, by, 0);
        this.shadowCasters.push(board);
        this.shadowReceivers.push(board);
        rackGroup.add(board);
      }

      const packMat = this.trackMaterial(
        new THREE.MeshStandardMaterial({
          color: ITEM_DEFINITIONS[itemId].accentThree,
          roughness: 0.65,
          metalness: 0.05,
        }),
      );

      const packs: THREE.Group[] = [];
      for (let i = 0; i < SHIFT_CONFIG.MAX_SHELF_STOCK; i++) {
        const packGroup = new THREE.Group();
        packGroup.position.set((i - 2) * 0.34, 1.13, 0.04);

        const body = new THREE.Mesh(packBodyGeo, packMat);
        this.shadowCasters.push(body);
        this.shadowReceivers.push(body);
        packGroup.add(body);

        const trim = new THREE.Mesh(packTrimGeo, trimMat);
        trim.position.set(0, 0.06, 0);
        this.shadowCasters.push(trim);
        packGroup.add(trim);

        rackGroup.add(packGroup);
        packs.push(packGroup);
      }

      const warningMaterial = this.trackMaterial(
        new THREE.MeshStandardMaterial({
          color: PALETTE_THREE.oxblood,
          emissive: PALETTE_THREE.oxblood,
          emissiveIntensity: 0.6,
          roughness: 0.4,
          metalness: 0.1,
        }),
      );
      const warningBar = new THREE.Mesh(warningGeo, warningMaterial);
      warningBar.position.set(0, 1.8, 0.31);
      warningBar.visible = false;
      rackGroup.add(warningBar);

      this.group.add(rackGroup);
      this.shelfVisuals.push({
        itemId,
        packs,
        warningBar,
        warningMaterial,
      });
    }
  }

  private buildSupplyCrates(): void {
    const cratesGroup = new THREE.Group();
    cratesGroup.position.set(-6.2, 0, -10.2);

    const terracottaMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.terracotta,
        roughness: 0.85,
        metalness: 0.05,
      }),
    );
    const mutedMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.muted,
        roughness: 0.85,
        metalness: 0.05,
      }),
    );
    const strapMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.border,
        roughness: 0.7,
        metalness: 0.15,
      }),
    );

    const crateA = this.createBoxMesh(0.7, 0.56, 0.7, terracottaMat, true, true);
    crateA.position.set(0, 0.28, 0);
    cratesGroup.add(crateA);

    const strapA = this.createBoxMesh(0.72, 0.08, 0.72, strapMat, false, true);
    strapA.position.set(0, 0.28, 0);
    cratesGroup.add(strapA);

    const crateB = this.createBoxMesh(0.58, 0.48, 0.58, mutedMat, true, true);
    crateB.position.set(0.72, 0.24, -0.1);
    cratesGroup.add(crateB);

    const crateC = this.createBoxMesh(0.52, 0.44, 0.52, terracottaMat, true, true);
    crateC.position.set(0.1, 0.78, -0.05);
    cratesGroup.add(crateC);

    this.group.add(cratesGroup);
  }

  private buildBillingCounter(): THREE.MeshStandardMaterial {
    const pos = STATION_POSITIONS.billing;
    const counterGroup = new THREE.Group();
    counterGroup.position.set(pos.x, 0, pos.z);

    const bodyMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.surface,
        roughness: 0.8,
        metalness: 0.08,
      }),
    );
    const topMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.parchment,
        roughness: 0.7,
        metalness: 0.04,
      }),
    );
    const jarMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.terracotta,
        roughness: 0.5,
        metalness: 0.08,
      }),
    );
    const standBaseMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.border,
        roughness: 0.7,
        metalness: 0.15,
      }),
    );
    const qrMaterial = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.forest,
        emissive: PALETTE_THREE.forest,
        emissiveIntensity: 0.2,
        roughness: 0.45,
        metalness: 0.1,
      }),
    );

    const body = this.createBoxMesh(1.9, 0.95, 0.85, bodyMat, true, true);
    body.position.set(0, 0.475, 0);
    counterGroup.add(body);

    const top = this.createBoxMesh(2.0, 0.08, 0.95, topMat, true, true);
    top.position.set(0, 0.99, 0);
    counterGroup.add(top);

    // Eclairs jar
    const jarGeo = this.trackGeometry(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 12));
    const jar = new THREE.Mesh(jarGeo, jarMat);
    jar.position.set(-0.55, 1.17, 0.15);
    this.shadowCasters.push(jar);
    this.shadowReceivers.push(jar);
    counterGroup.add(jar);

    const lidGeo = this.trackGeometry(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 12));
    const lid = new THREE.Mesh(lidGeo, topMat);
    lid.position.set(-0.55, 1.33, 0.15);
    this.shadowCasters.push(lid);
    counterGroup.add(lid);

    // QR standee
    const standBase = this.createBoxMesh(0.24, 0.04, 0.14, standBaseMat, true, true);
    standBase.position.set(0.5, 1.05, 0.16);
    counterGroup.add(standBase);

    const qrBacking = this.createBoxMesh(0.24, 0.3, 0.03, topMat, true, true);
    qrBacking.position.set(0.5, 1.21, 0.15);
    counterGroup.add(qrBacking);

    const qrCard = this.createBoxMesh(0.18, 0.22, 0.04, qrMaterial, false, false);
    qrCard.position.set(0.5, 1.21, 0.16);
    counterGroup.add(qrCard);

    this.group.add(counterGroup);
    return qrMaterial;
  }

  private buildPackingTable(): void {
    const pos = STATION_POSITIONS.packing;
    const tableGroup = new THREE.Group();
    tableGroup.position.set(pos.x, 0, pos.z);

    const baseMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.forest,
        roughness: 0.8,
        metalness: 0.05,
      }),
    );
    const topMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.parchment,
        roughness: 0.72,
        metalness: 0.04,
      }),
    );

    const legGeo = this.trackGeometry(new THREE.BoxGeometry(0.14, 0.84, 0.14));
    const legOffsets: Array<[number, number]> = [
      [-0.86, -0.38],
      [0.86, -0.38],
      [-0.86, 0.38],
      [0.86, 0.38],
    ];
    for (const [lx, lz] of legOffsets) {
      const leg = new THREE.Mesh(legGeo, baseMat);
      leg.position.set(lx, 0.42, lz);
      this.shadowCasters.push(leg);
      this.shadowReceivers.push(leg);
      tableGroup.add(leg);
    }

    const frame = this.createBoxMesh(1.86, 0.18, 0.88, baseMat, true, true);
    frame.position.set(0, 0.75, 0);
    tableGroup.add(frame);

    const top = this.createBoxMesh(2.0, 0.08, 1.0, topMat, true, true);
    top.position.set(0, 0.88, 0);
    tableGroup.add(top);

    const bagGeo = this.trackGeometry(new THREE.BoxGeometry(0.3, 0.36, 0.24));
    const sealGeo = this.trackGeometry(new THREE.BoxGeometry(0.31, 0.06, 0.25));
    const slotOffsets: Array<[number, number]> = [
      [-0.6, 0.16],
      [-0.2, -0.16],
      [0.2, 0.16],
      [0.6, -0.16],
    ];

    for (let i = 0; i < MAX_PARCEL_SLOTS; i++) {
      const [sx, sz] = slotOffsets[i];
      const parcelGroup = new THREE.Group();
      parcelGroup.position.set(sx, 1.1, sz);
      parcelGroup.visible = false;

      const bodyMaterial = this.trackMaterial(
        new THREE.MeshStandardMaterial({
          color: PALETTE_THREE.terracotta,
          roughness: 0.7,
          metalness: 0.05,
        }),
      );
      const bagMesh = new THREE.Mesh(bagGeo, bodyMaterial);
      this.shadowCasters.push(bagMesh);
      this.shadowReceivers.push(bagMesh);
      parcelGroup.add(bagMesh);

      const sealMesh = new THREE.Mesh(sealGeo, topMat);
      sealMesh.position.set(0, 0.12, 0);
      this.shadowCasters.push(sealMesh);
      parcelGroup.add(sealMesh);

      tableGroup.add(parcelGroup);
      this.parcelSlots.push({
        group: parcelGroup,
        bodyMaterial,
      });
    }

    this.group.add(tableGroup);
  }

  private buildManagerDeskAndRouter(): THREE.MeshStandardMaterial {
    const pos = STATION_POSITIONS.manager;
    const managerGroup = new THREE.Group();
    managerGroup.position.set(pos.x, 0, pos.z);

    const deskBodyMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.surface,
        roughness: 0.82,
        metalness: 0.08,
      }),
    );
    const deskTopMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.parchment,
        roughness: 0.72,
        metalness: 0.04,
      }),
    );
    const pillarMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.midnight,
        roughness: 0.65,
        metalness: 0.15,
      }),
    );
    const collarMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.border,
        roughness: 0.7,
        metalness: 0.12,
      }),
    );
    const mugMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.terracotta,
        roughness: 0.6,
        metalness: 0.05,
      }),
    );
    const routerIndicatorMaterial = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.forest,
        emissive: PALETTE_THREE.forest,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.1,
      }),
    );

    const deskBody = this.createBoxMesh(1.5, 0.78, 0.8, deskBodyMat, true, true);
    deskBody.position.set(-0.15, 0.39, 0);
    managerGroup.add(deskBody);

    const deskTop = this.createBoxMesh(1.65, 0.08, 0.9, deskTopMat, true, true);
    deskTop.position.set(-0.15, 0.82, 0);
    managerGroup.add(deskTop);

    // Router pillar
    const pillar = this.createBoxMesh(0.24, 1.35, 0.24, pillarMat, true, true);
    pillar.position.set(0.75, 0.675, -0.18);
    managerGroup.add(pillar);

    const collar = this.createBoxMesh(0.28, 0.1, 0.28, collarMat, true, true);
    collar.position.set(0.75, 1.28, -0.18);
    managerGroup.add(collar);

    const indicator = this.createBoxMesh(
      0.18,
      0.14,
      0.18,
      routerIndicatorMaterial,
      false,
      false,
    );
    indicator.position.set(0.75, 1.42, -0.18);
    managerGroup.add(indicator);

    // Coffee mug + pre-allocated steam cubes
    const mugGeo = this.trackGeometry(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 10));
    const mug = new THREE.Mesh(mugGeo, mugMat);
    mug.position.set(-0.48, 0.94, 0.12);
    this.shadowCasters.push(mug);
    managerGroup.add(mug);

    const steamGeo = this.trackGeometry(new THREE.BoxGeometry(0.08, 0.08, 0.08));
    for (let i = 0; i < STEAM_CUBE_COUNT; i++) {
      const cube = new THREE.Mesh(steamGeo, deskTopMat);
      cube.position.set(-0.48, 1.05 + i * 0.12, 0.12);
      cube.visible = false;
      managerGroup.add(cube);
      this.steamCubes.push(cube);
    }

    this.group.add(managerGroup);
    return routerIndicatorMaterial;
  }

  private buildSpillPuddle(): THREE.Group {
    const spill = new THREE.Group();
    spill.position.set(1.6, 0, -4.2);
    spill.visible = false;

    const puddleMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.oxblood,
        roughness: 0.25,
        metalness: 0.15,
      }),
    );
    const sheenMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.parchment,
        roughness: 0.2,
        metalness: 0.25,
      }),
    );

    const puddleGeo = this.trackGeometry(new THREE.CylinderGeometry(0.68, 0.74, 0.02, 16));
    const puddleMesh = new THREE.Mesh(puddleGeo, puddleMat);
    puddleMesh.position.set(0, 0.012, 0);
    this.shadowReceivers.push(puddleMesh);
    spill.add(puddleMesh);

    const sheenGeo = this.trackGeometry(new THREE.CylinderGeometry(0.32, 0.38, 0.024, 12));
    const sheenMesh = new THREE.Mesh(sheenGeo, sheenMat);
    sheenMesh.position.set(0.14, 0.014, 0.1);
    this.shadowReceivers.push(sheenMesh);
    spill.add(sheenMesh);

    this.group.add(spill);
    return spill;
  }

  private buildScooterBayOutline(): void {
    const pos = STATION_POSITIONS.scooter_dock;
    const bayGroup = new THREE.Group();
    bayGroup.position.set(pos.x, 0.01, pos.z);

    const outlineMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.parchment,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );
    const hashMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.border,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );

    const topBar = this.createBoxMesh(2.4, 0.014, 0.08, outlineMat, false, true);
    topBar.position.set(0, 0, -0.8);
    bayGroup.add(topBar);

    const bottomBar = this.createBoxMesh(2.4, 0.014, 0.08, outlineMat, false, true);
    bottomBar.position.set(0, 0, 0.8);
    bayGroup.add(bottomBar);

    const leftBar = this.createBoxMesh(0.08, 0.014, 1.68, outlineMat, false, true);
    leftBar.position.set(-1.2, 0, 0);
    bayGroup.add(leftBar);

    const rightBar = this.createBoxMesh(0.08, 0.014, 1.68, outlineMat, false, true);
    rightBar.position.set(1.2, 0, 0);
    bayGroup.add(rightBar);

    const centerStrip = this.createBoxMesh(1.8, 0.012, 0.06, hashMat, false, true);
    centerStrip.position.set(0, 0, 0);
    bayGroup.add(centerStrip);

    this.group.add(bayGroup);
  }

  private buildProximityRing(): THREE.Mesh {
    const ringGeo = this.trackGeometry(new THREE.RingGeometry(0.78, 0.96, 24));
    const ringMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.terracotta,
        emissive: PALETTE_THREE.terracotta,
        emissiveIntensity: 0.55,
        roughness: 0.5,
        metalness: 0.05,
        side: THREE.DoubleSide,
      }),
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.025, 0);
    ring.visible = false;
    this.group.add(ring);
    return ring;
  }
}
