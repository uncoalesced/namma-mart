// Engineered by uncoalesced
import * as THREE from 'three';
import {
  GameState,
  ITEM_DEFINITIONS,
  PALETTE_THREE,
  QualityMode,
} from '../types/contracts';

const MAX_WALKIN_AVATARS = 4;
const WALKIN_BASE_X = -4.5;
const WALKIN_BASE_Z = -3.8;
const WALKIN_SPACING_Z = 1.15;
const PARKED_SCOOTER_X = 0;
const PARKED_SCOOTER_Z = 1.8;
const PATIENCE_BAR_WIDTH = 0.72;

interface WalkInSlot {
  group: THREE.Group;
  fillMesh: THREE.Mesh;
  fillMaterial: THREE.MeshBasicMaterial;
}

export class Entities3D {
  public readonly group: THREE.Group;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly shadowCasters: THREE.Mesh[] = [];
  private readonly shadowReceivers: THREE.Mesh[] = [];

  private readonly ownerGroup: THREE.Group;
  private readonly ownerLeftLeg: THREE.Mesh;
  private readonly ownerRightLeg: THREE.Mesh;
  private readonly carriedCrateMesh: THREE.Mesh;
  private readonly carriedCrateMat: THREE.MeshLambertMaterial;
  private readonly carriedBagMesh: THREE.Mesh;

  private readonly scooterGroup: THREE.Group;
  private readonly riderGroup: THREE.Group;
  private readonly frontWheel: THREE.Mesh;
  private readonly rearWheel: THREE.Mesh;
  private readonly headlightCone: THREE.Mesh;

  private readonly walkInSlots: WalkInSlot[] = [];

  private qualityMode: QualityMode = 'gpu';
  private walkAnimPhase = 0;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'Entities3D';

    const ownerParts = this.buildOwnerAvatar();
    this.ownerGroup = ownerParts.group;
    this.ownerLeftLeg = ownerParts.leftLeg;
    this.ownerRightLeg = ownerParts.rightLeg;
    this.carriedCrateMesh = ownerParts.carriedCrate;
    this.carriedCrateMat = ownerParts.carriedCrateMat;
    this.carriedBagMesh = ownerParts.carriedBag;
    this.group.add(this.ownerGroup);

    const scooterParts = this.buildScooterAndRider();
    this.scooterGroup = scooterParts.group;
    this.riderGroup = scooterParts.riderGroup;
    this.frontWheel = scooterParts.frontWheel;
    this.rearWheel = scooterParts.rearWheel;
    this.headlightCone = scooterParts.headlightCone;
    this.group.add(this.scooterGroup);

    this.buildWalkInQueue();
    this.setQualityMode('gpu');
  }

  public update(state: GameState, dtSec: number, steerRoll = 0): void {
    const dt = Math.min(Math.max(dtSec, 0), 0.1);
    const inStore = state.player.zone === 'store';

    this.ownerGroup.visible = inStore;
    if (inStore) {
      this.ownerGroup.position.set(state.player.x, 0, state.player.z);
      this.ownerGroup.rotation.y = state.player.yaw;

      if (state.player.speed > 0.2) {
        this.walkAnimPhase += dt * state.player.speed * 1.9;
        const swing = Math.sin(this.walkAnimPhase) * 0.42;
        this.ownerLeftLeg.rotation.x = swing;
        this.ownerRightLeg.rotation.x = -swing;
      } else {
        this.ownerLeftLeg.rotation.x = 0;
        this.ownerRightLeg.rotation.x = 0;
      }

      if (state.player.carryingItem !== null) {
        this.carriedCrateMesh.visible = true;
        this.carriedCrateMat.color.setHex(
          ITEM_DEFINITIONS[state.player.carryingItem].accentThree
        );
      } else {
        this.carriedCrateMesh.visible = false;
      }

      this.carriedBagMesh.visible = state.player.carryingOrderId !== null;
    }

    if (inStore) {
      this.scooterGroup.position.set(PARKED_SCOOTER_X, 0, PARKED_SCOOTER_Z);
      this.scooterGroup.rotation.set(0, 0, 0);
      this.riderGroup.visible = false;
    } else {
      this.scooterGroup.position.set(state.player.x, 0, state.player.z);
      this.scooterGroup.rotation.set(0, state.player.yaw, steerRoll);
      this.riderGroup.visible = true;

      const wheelSpin = state.player.speed * dt * 2.2;
      this.frontWheel.rotation.x += wheelSpin;
      this.rearWheel.rotation.x += wheelSpin;
    }

    this.headlightCone.visible = this.qualityMode === 'gpu';

    for (let idx = 0; idx < MAX_WALKIN_AVATARS; idx += 1) {
      const slot = this.walkInSlots[idx];
      if (idx < state.walkInQueue.length) {
        const customer = state.walkInQueue[idx];
        slot.group.visible = true;
        const ratio =
          customer.maxPatienceSec > 0
            ? Math.max(0, Math.min(1, customer.patienceSec / customer.maxPatienceSec))
            : 0;
        if (ratio <= 0.001) {
          slot.fillMesh.visible = false;
        } else {
          slot.fillMesh.visible = true;
          slot.fillMesh.scale.x = ratio;
          slot.fillMesh.position.x = -PATIENCE_BAR_WIDTH * 0.5 * (1 - ratio);
          slot.fillMaterial.color.setHex(
            ratio > 0.4 ? PALETTE_THREE.forest : PALETTE_THREE.oxblood
          );
        }
      } else {
        slot.group.visible = false;
      }
    }
  }

  public setQualityMode(mode: QualityMode): void {
    this.qualityMode = mode;
    const enableShadows = mode === 'gpu';
    this.headlightCone.visible = enableShadows;

    for (let i = 0; i < this.shadowCasters.length; i += 1) {
      this.shadowCasters[i].castShadow = enableShadows;
    }
    for (let i = 0; i < this.shadowReceivers.length; i += 1) {
      this.shadowReceivers[i].receiveShadow = enableShadows;
    }
  }

  public dispose(): void {
    for (let i = 0; i < this.geometries.length; i += 1) {
      this.geometries[i].dispose();
    }
    for (let i = 0; i < this.materials.length; i += 1) {
      this.materials[i].dispose();
    }
    this.geometries.length = 0;
    this.materials.length = 0;
    this.shadowCasters.length = 0;
    this.shadowReceivers.length = 0;
    this.group.clear();
  }

  private trackGeometry<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  private trackMaterial<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  private makeBox(
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh {
    const geo = this.trackGeometry(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    if (castShadow) {
      this.shadowCasters.push(mesh);
    }
    if (receiveShadow) {
      this.shadowReceivers.push(mesh);
    }
    return mesh;
  }

  private buildOwnerAvatar(): {
    group: THREE.Group;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    carriedCrate: THREE.Mesh;
    carriedCrateMat: THREE.MeshLambertMaterial;
    carriedBag: THREE.Mesh;
  } {
    const ownerGroup = new THREE.Group();

    const parchmentMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.parchment })
    );
    const midnightMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.midnight })
    );
    const terracottaMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.terracotta })
    );
    const forestMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.forest })
    );
    const carriedCrateMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.parchment })
    );

    const legGeo = this.trackGeometry(new THREE.BoxGeometry(0.18, 0.72, 0.2));
    legGeo.translate(0, -0.36, 0);

    const leftLeg = new THREE.Mesh(legGeo, midnightMat);
    leftLeg.position.set(-0.12, 0.72, 0);
    this.shadowCasters.push(leftLeg);
    this.shadowReceivers.push(leftLeg);
    ownerGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, midnightMat);
    rightLeg.position.set(0.12, 0.72, 0);
    this.shadowCasters.push(rightLeg);
    this.shadowReceivers.push(rightLeg);
    ownerGroup.add(rightLeg);

    const torso = this.makeBox(0.5, 0.72, 0.28, parchmentMat);
    torso.position.set(0, 1.08, 0);
    ownerGroup.add(torso);

    const leftArm = this.makeBox(0.14, 0.56, 0.16, parchmentMat);
    leftArm.position.set(-0.34, 1.04, 0);
    ownerGroup.add(leftArm);

    const rightArm = this.makeBox(0.14, 0.56, 0.16, parchmentMat);
    rightArm.position.set(0.34, 1.04, 0);
    ownerGroup.add(rightArm);

    const apron = this.makeBox(0.46, 0.6, 0.05, terracottaMat);
    apron.position.set(0, 0.96, 0.16);
    ownerGroup.add(apron);

    const head = this.makeBox(0.32, 0.32, 0.32, parchmentMat);
    head.position.set(0, 1.64, 0);
    ownerGroup.add(head);

    const hair = this.makeBox(0.34, 0.1, 0.34, midnightMat);
    hair.position.set(0, 1.82, 0);
    ownerGroup.add(hair);

    const carriedCrate = this.makeBox(0.36, 0.28, 0.36, carriedCrateMat);
    carriedCrate.position.set(0, 1.08, 0.38);
    carriedCrate.visible = false;
    ownerGroup.add(carriedCrate);

    const carriedBag = this.makeBox(0.3, 0.34, 0.24, forestMat);
    carriedBag.position.set(0.24, 0.9, 0.32);
    carriedBag.visible = false;
    ownerGroup.add(carriedBag);

    return {
      group: ownerGroup,
      leftLeg,
      rightLeg,
      carriedCrate,
      carriedCrateMat,
      carriedBag,
    };
  }

  private buildScooterAndRider(): {
    group: THREE.Group;
    riderGroup: THREE.Group;
    frontWheel: THREE.Mesh;
    rearWheel: THREE.Mesh;
    headlightCone: THREE.Mesh;
  } {
    const scooterGroup = new THREE.Group();

    const terracottaMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.terracotta })
    );
    const forestMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.forest })
    );
    const midnightMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.midnight })
    );
    const parchmentMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.parchment })
    );
    const beamMat = this.trackMaterial(
      new THREE.MeshBasicMaterial({
        color: PALETTE_THREE.parchment,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );

    const deck = this.makeBox(0.54, 0.2, 1.38, terracottaMat);
    deck.position.set(0, 0.34, 0);
    scooterGroup.add(deck);

    const frontShield = this.makeBox(0.48, 0.72, 0.16, terracottaMat);
    frontShield.position.set(0, 0.72, 0.54);
    scooterGroup.add(frontShield);

    const handlebar = this.makeBox(0.74, 0.08, 0.08, midnightMat);
    handlebar.position.set(0, 1.1, 0.52);
    scooterGroup.add(handlebar);

    const seat = this.makeBox(0.42, 0.14, 0.64, midnightMat);
    seat.position.set(0, 0.66, -0.08);
    scooterGroup.add(seat);

    const deliveryBox = this.makeBox(0.56, 0.48, 0.52, forestMat);
    deliveryBox.position.set(0, 0.9, -0.58);
    scooterGroup.add(deliveryBox);

    const boxBand = this.makeBox(0.58, 0.08, 0.54, parchmentMat, false, true);
    boxBand.position.set(0, 0.96, -0.58);
    scooterGroup.add(boxBand);

    const wheelGeo = this.trackGeometry(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12));
    wheelGeo.rotateZ(Math.PI * 0.5);

    const frontWheel = new THREE.Mesh(wheelGeo, midnightMat);
    frontWheel.position.set(0, 0.24, 0.56);
    this.shadowCasters.push(frontWheel);
    scooterGroup.add(frontWheel);

    const rearWheel = new THREE.Mesh(wheelGeo, midnightMat);
    rearWheel.position.set(0, 0.24, -0.56);
    this.shadowCasters.push(rearWheel);
    scooterGroup.add(rearWheel);

    const headlightLens = this.makeBox(0.16, 0.12, 0.06, parchmentMat, false, false);
    headlightLens.position.set(0, 0.88, 0.63);
    scooterGroup.add(headlightLens);

    const coneGeo = this.trackGeometry(new THREE.ConeGeometry(1.15, 4.4, 14, 1, true));
    coneGeo.rotateX(-Math.PI * 0.5);
    const headlightCone = new THREE.Mesh(coneGeo, beamMat);
    headlightCone.position.set(0, 0.72, 2.85);
    scooterGroup.add(headlightCone);

    // Rider group (visible only while riding in street zone)
    const riderGroup = new THREE.Group();
    const riderTrousers = this.makeBox(0.4, 0.48, 0.34, midnightMat);
    riderTrousers.position.set(0, 0.88, -0.02);
    riderGroup.add(riderTrousers);

    const riderTorso = this.makeBox(0.46, 0.62, 0.26, parchmentMat);
    riderTorso.position.set(0, 1.32, -0.06);
    riderTorso.rotation.x = 0.18;
    riderGroup.add(riderTorso);

    const riderApron = this.makeBox(0.42, 0.44, 0.06, terracottaMat);
    riderApron.position.set(0, 1.24, 0.08);
    riderApron.rotation.x = 0.18;
    riderGroup.add(riderApron);

    const riderHelmet = this.makeBox(0.32, 0.32, 0.32, terracottaMat);
    riderHelmet.position.set(0, 1.78, 0.02);
    riderGroup.add(riderHelmet);

    scooterGroup.add(riderGroup);

    return {
      group: scooterGroup,
      riderGroup,
      frontWheel,
      rearWheel,
      headlightCone,
    };
  }

  private buildWalkInQueue(): void {
    const shirtPalette = [
      PALETTE_THREE.forest,
      PALETTE_THREE.terracotta,
      PALETTE_THREE.surface,
      PALETTE_THREE.muted,
    ];

    const parchmentMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.parchment })
    );
    const midnightMat = this.trackMaterial(
      new THREE.MeshLambertMaterial({ color: PALETTE_THREE.midnight })
    );
    const trackBgMat = this.trackMaterial(
      new THREE.MeshBasicMaterial({ color: PALETTE_THREE.midnight })
    );

    const trackBgGeo = this.trackGeometry(new THREE.BoxGeometry(PATIENCE_BAR_WIDTH + 0.08, 0.12, 0.04));
    const fillGeo = this.trackGeometry(new THREE.BoxGeometry(PATIENCE_BAR_WIDTH, 0.08, 0.05));

    for (let idx = 0; idx < MAX_WALKIN_AVATARS; idx += 1) {
      const customerGroup = new THREE.Group();
      customerGroup.position.set(WALKIN_BASE_X, 0, WALKIN_BASE_Z - idx * WALKIN_SPACING_Z);
      customerGroup.visible = false;

      const shirtMat = this.trackMaterial(
        new THREE.MeshLambertMaterial({
          color: shirtPalette[idx % shirtPalette.length],
        })
      );

      const legs = this.makeBox(0.36, 0.7, 0.22, midnightMat);
      legs.position.set(0, 0.35, 0);
      customerGroup.add(legs);

      const torso = this.makeBox(0.46, 0.68, 0.26, shirtMat);
      torso.position.set(0, 1.04, 0);
      customerGroup.add(torso);

      const head = this.makeBox(0.3, 0.3, 0.3, parchmentMat);
      head.position.set(0, 1.56, 0);
      customerGroup.add(head);

      const barBg = new THREE.Mesh(trackBgGeo, trackBgMat);
      barBg.position.set(0, 2.08, 0);
      customerGroup.add(barBg);

      const fillMaterial = this.trackMaterial(
        new THREE.MeshBasicMaterial({ color: PALETTE_THREE.forest })
      );
      const fillMesh = new THREE.Mesh(fillGeo, fillMaterial);
      fillMesh.position.set(0, 2.08, 0.01);
      customerGroup.add(fillMesh);

      this.group.add(customerGroup);
      this.walkInSlots.push({
        group: customerGroup,
        fillMesh,
        fillMaterial,
      });
    }
  }
}
