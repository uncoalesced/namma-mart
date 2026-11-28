// Engineered by uncoalesced
import * as THREE from 'three';
import { GameState, PALETTE_THREE, QualityMode } from '../types/contracts';

const LANE_XS = [-3.0, 0, 3.0] as const;
type LaneIndex = 0 | 1 | 2;

const STREET_LENGTH = 195;
const ROAD_WIDTH = 9.6;
const TRAFFIC_MIN_Z = 14;
const TRAFFIC_MAX_Z = 190;
const TRAFFIC_SPAN_Z = TRAFFIC_MAX_Z - TRAFFIC_MIN_Z;

const MAX_RAIN_STREAKS = 320;
const LOW_SPEC_RAIN_STREAKS = 96;

interface AutoRickshawEntity {
  mesh: THREE.Group;
  laneIndex: LaneIndex;
  speed: number;
}

interface BarricadeEntity {
  mesh: THREE.Group;
  x: number;
  z: number;
}

export class BangaloreStreet {
  public readonly group: THREE.Group;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly shadowMeshes: THREE.Object3D[] = [];

  private readonly autos: AutoRickshawEntity[] = [];
  private readonly barricades: BarricadeEntity[] = [];

  private readonly beaconGroup: THREE.Group;
  private readonly beaconMarker: THREE.Mesh;

  private readonly rainLines: THREE.LineSegments;
  private readonly rainGeometry: THREE.BufferGeometry;
  private readonly rainPositions: Float32Array;
  private readonly rainPosAttr: THREE.BufferAttribute;
  private readonly rainStreakState: Float32Array;

  private qualityMode: QualityMode = 'gpu';
  private beaconPulsePhase = 0;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'BangaloreStreet';

    this.buildRoadAndCurbs();
    this.buildRoadsideProps();
    this.buildAutos();
    this.buildBarricades();

    const beacon = this.buildDropoffBeacon();
    this.beaconGroup = beacon.group;
    this.beaconMarker = beacon.marker;
    this.beaconGroup.visible = false;
    this.group.add(this.beaconGroup);

    const rain = this.buildRainSystem();
    this.rainLines = rain.lines;
    this.rainGeometry = rain.geometry;
    this.rainPositions = rain.positions;
    this.rainPosAttr = rain.posAttr;
    this.rainStreakState = rain.streakState;
    this.rainLines.visible = false;
    this.group.add(this.rainLines);

    this.setQualityMode('gpu');
  }

  public update(state: GameState, dtSec: number): void {
    const dt = Math.min(Math.max(dtSec, 0), 0.1);
    const speedMultiplier = state.activeEvent === 'SILK_BOARD_RUSH' ? 1.5 : 1.0;

    for (let i = 0; i < this.autos.length; i += 1) {
      const auto = this.autos[i];
      auto.mesh.position.z += auto.speed * speedMultiplier * dt;
      if (auto.mesh.position.z > TRAFFIC_MAX_Z) {
        auto.mesh.position.z -= TRAFFIC_SPAN_Z;
      }

      const targetX = LANE_XS[auto.laneIndex];
      const dx = targetX - auto.mesh.position.x;
      if (Math.abs(dx) > 0.005) {
        const blend = 1 - Math.exp(-10 * dt);
        auto.mesh.position.x += dx * blend;
      } else {
        auto.mesh.position.x = targetX;
      }
    }

    const activeOrder = state.deliveryTickets.find(
      (o) => o.id === state.activeOrderId && o.status === 'en_route',
    );
    if (activeOrder) {
      const targetZ = Math.min(185, Math.max(25, activeOrder.dropoffDistanceM));
      this.beaconGroup.visible = true;
      this.beaconGroup.position.set(3.0, 0, targetZ);
      this.beaconPulsePhase += dt * 3.2;
      this.beaconMarker.position.y = 6.9 + Math.sin(this.beaconPulsePhase) * 0.28;
      this.beaconMarker.rotation.y += dt * 1.8;
    } else {
      this.beaconGroup.visible = false;
    }

    const isRaining = state.activeEvent === 'RAIN_SURGE';
    this.rainLines.visible = isRaining;
    if (isRaining) {
      this.rainLines.position.set(0, 0, state.player.z);
      const activeCount =
        this.qualityMode === 'low-spec' ? LOW_SPEC_RAIN_STREAKS : MAX_RAIN_STREAKS;
      this.updateRainStreaks(activeCount, dt);
    }
  }

  public setQualityMode(mode: QualityMode): void {
    this.qualityMode = mode;
    const activeCount = mode === 'low-spec' ? LOW_SPEC_RAIN_STREAKS : MAX_RAIN_STREAKS;
    this.rainGeometry.setDrawRange(0, activeCount * 2);

    const enableShadows = mode === 'gpu';
    for (let i = 0; i < this.shadowMeshes.length; i += 1) {
      const obj = this.shadowMeshes[i];
      obj.castShadow = enableShadows;
      obj.receiveShadow = enableShadows;
    }
  }

  public checkObstacleHit(playerX: number, playerZ: number): boolean {
    for (let i = 0; i < this.autos.length; i += 1) {
      const pos = this.autos[i].mesh.position;
      if (Math.abs(playerX - pos.x) < 1.1 && Math.abs(playerZ - pos.z) < 1.6) {
        return true;
      }
    }

    for (let i = 0; i < this.barricades.length; i += 1) {
      const bar = this.barricades[i];
      if (Math.abs(playerX - bar.x) < 1.1 && Math.abs(playerZ - bar.z) < 1.6) {
        return true;
      }
    }

    return false;
  }

  public nudgeNearbyTraffic(playerX: number, playerZ: number): void {
    for (let i = 0; i < this.autos.length; i += 1) {
      const auto = this.autos[i];
      const obsX = auto.mesh.position.x;
      const obsZ = auto.mesh.position.z;
      if (obsZ > playerZ && obsZ - playerZ < 25 && Math.abs(obsX - playerX) < 1.5) {
        auto.laneIndex = this.pickAdjacentLane(auto.laneIndex, obsZ, i);
      }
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
  }

  private trackGeometry<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  private trackMaterial<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  private pickAdjacentLane(current: LaneIndex, obsZ: number, seedIndex: number): LaneIndex {
    if (current === 0) return 1;
    if (current === 2) return 1;

    const leftBlocked = this.hasNearbyBarricade(LANE_XS[0], obsZ);
    const rightBlocked = this.hasNearbyBarricade(LANE_XS[2], obsZ);
    if (leftBlocked && !rightBlocked) return 2;
    if (rightBlocked && !leftBlocked) return 0;
    return seedIndex % 2 === 0 ? 0 : 2;
  }

  private hasNearbyBarricade(laneX: number, z: number): boolean {
    for (let i = 0; i < this.barricades.length; i += 1) {
      const bar = this.barricades[i];
      if (Math.abs(bar.x - laneX) < 0.5 && Math.abs(bar.z - z) < 8) {
        return true;
      }
    }
    return false;
  }

  private buildRoadAndCurbs(): void {
    const roadGeo = this.trackGeometry(new THREE.BoxGeometry(ROAD_WIDTH, 0.1, STREET_LENGTH));
    const roadMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.surface,
        roughness: 0.92,
        metalness: 0.04,
      }),
    );
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.set(0, -0.05, STREET_LENGTH * 0.5);
    road.receiveShadow = true;
    this.shadowMeshes.push(road);
    this.group.add(road);

    const curbGeo = this.trackGeometry(new THREE.BoxGeometry(1.4, 0.18, STREET_LENGTH));
    const curbMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.border,
        roughness: 0.88,
        metalness: 0.05,
      }),
    );

    const leftCurb = new THREE.Mesh(curbGeo, curbMat);
    leftCurb.position.set(-5.5, 0.09, STREET_LENGTH * 0.5);
    this.shadowMeshes.push(leftCurb);
    this.group.add(leftCurb);

    const rightCurb = new THREE.Mesh(curbGeo, curbMat);
    rightCurb.position.set(5.5, 0.09, STREET_LENGTH * 0.5);
    this.shadowMeshes.push(rightCurb);
    this.group.add(rightCurb);

    const dashGeo = this.trackGeometry(new THREE.BoxGeometry(0.14, 0.02, 2.8));
    const dashMat = this.trackMaterial(
      new THREE.MeshBasicMaterial({ color: PALETTE_THREE.muted }),
    );
    const dashZStart = 3;
    const dashStep = 6;
    const dashesPerLine = Math.floor((STREET_LENGTH - 4) / dashStep);
    const dashInstanced = new THREE.InstancedMesh(dashGeo, dashMat, dashesPerLine * 2);

    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < dashesPerLine; i += 1) {
      const z = dashZStart + i * dashStep;
      dummy.position.set(-1.5, 0.01, z);
      dummy.updateMatrix();
      dashInstanced.setMatrixAt(idx, dummy.matrix);
      idx += 1;

      dummy.position.set(1.5, 0.01, z);
      dummy.updateMatrix();
      dashInstanced.setMatrixAt(idx, dummy.matrix);
      idx += 1;
    }
    dashInstanced.instanceMatrix.needsUpdate = true;
    this.group.add(dashInstanced);
  }

  private buildRoadsideProps(): void {
    const treeZs = [10, 26, 42, 58, 74, 90, 106, 122, 138, 154, 170, 186];
    const treeCount = treeZs.length * 2;

    const trunkGeo = this.trackGeometry(new THREE.CylinderGeometry(0.16, 0.24, 2.6, 6));
    const trunkMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.oxblood,
        roughness: 0.9,
        metalness: 0.02,
      }),
    );
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);

    const canopyGeo = this.trackGeometry(new THREE.DodecahedronGeometry(1.45, 0));
    const canopyMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.forest,
        roughness: 0.85,
        metalness: 0.02,
        flatShading: true,
      }),
    );
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);

    const dummy = new THREE.Object3D();
    let treeIdx = 0;
    for (let i = 0; i < treeZs.length; i += 1) {
      const z = treeZs[i];
      for (const side of [-1, 1] as const) {
        const x = side * 6.0;
        const scale = 0.9 + ((i + (side > 0 ? 1 : 0)) % 3) * 0.14;

        dummy.position.set(x, 1.3 * scale, z);
        dummy.scale.set(scale, scale, scale);
        dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
        dummy.updateMatrix();
        trunks.setMatrixAt(treeIdx, dummy.matrix);

        dummy.position.set(x, 3.1 * scale, z);
        dummy.scale.set(scale * 1.15, scale * 0.85, scale * 1.15);
        dummy.rotation.set(0, (i * 1.1) % Math.PI, 0);
        dummy.updateMatrix();
        canopies.setMatrixAt(treeIdx, dummy.matrix);

        treeIdx += 1;
      }
    }
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    this.shadowMeshes.push(trunks, canopies);
    this.group.add(trunks, canopies);

    const buildingZs = [18, 34, 50, 66, 82, 98, 114, 130, 146, 162, 178];
    const unitBoxGeo = this.trackGeometry(new THREE.BoxGeometry(1, 1, 1));
    const midnightMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.midnight,
        roughness: 0.86,
        metalness: 0.08,
      }),
    );
    const surfaceMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.surface,
        roughness: 0.86,
        metalness: 0.08,
      }),
    );

    const midnightCount = buildingZs.length;
    const surfaceCount = buildingZs.length;
    const midnightBuildings = new THREE.InstancedMesh(unitBoxGeo, midnightMat, midnightCount);
    const surfaceBuildings = new THREE.InstancedMesh(unitBoxGeo, surfaceMat, surfaceCount);

    interface WindowSlot {
      x: number;
      y: number;
      z: number;
      rotY: number;
    }
    const windows: WindowSlot[] = [];

    let mIdx = 0;
    let sIdx = 0;

    for (let i = 0; i < buildingZs.length; i += 1) {
      const z = buildingZs[i];
      for (const side of [-1, 1] as const) {
        const isLeft = side < 0;
        const height = 8.0 + ((i * 3 + (isLeft ? 1 : 2)) % 4) * 1.8;
        const width = 3.6;
        const depth = 9.5;
        const x = side * 8.5;

        dummy.position.set(x, height * 0.5, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(width, height, depth);
        dummy.updateMatrix();

        const useMidnight = (i + (isLeft ? 0 : 1)) % 2 === 0;
        if (useMidnight) {
          midnightBuildings.setMatrixAt(mIdx, dummy.matrix);
          mIdx += 1;
        } else {
          surfaceBuildings.setMatrixAt(sIdx, dummy.matrix);
          sIdx += 1;
        }

        const wallX = isLeft ? x + width * 0.5 + 0.03 : x - width * 0.5 - 0.03;
        const rotY = isLeft ? Math.PI * 0.5 : -Math.PI * 0.5;
        const floors = Math.floor((height - 2.0) / 2.2);
        for (let f = 0; f < floors; f += 1) {
          const wy = 2.0 + f * 2.2;
          for (let col = -1; col <= 1; col += 1) {
            if ((i + f + col) % 4 === 0) continue;
            windows.push({
              x: wallX,
              y: wy,
              z: z + col * 2.3,
              rotY,
            });
          }
        }
      }
    }

    midnightBuildings.instanceMatrix.needsUpdate = true;
    surfaceBuildings.instanceMatrix.needsUpdate = true;
    this.shadowMeshes.push(midnightBuildings, surfaceBuildings);
    this.group.add(midnightBuildings, surfaceBuildings);

    if (windows.length > 0) {
      const winGeo = this.trackGeometry(new THREE.PlaneGeometry(0.75, 0.9));
      const winMat = this.trackMaterial(
        new THREE.MeshBasicMaterial({ color: PALETTE_THREE.parchment }),
      );
      const winInstanced = new THREE.InstancedMesh(winGeo, winMat, windows.length);
      for (let i = 0; i < windows.length; i += 1) {
        const w = windows[i];
        dummy.position.set(w.x, w.y, w.z);
        dummy.rotation.set(0, w.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        winInstanced.setMatrixAt(i, dummy.matrix);
      }
      winInstanced.instanceMatrix.needsUpdate = true;
      this.group.add(winInstanced);
    }
  }

  private buildAutos(): void {
    const bodyGeo = this.trackGeometry(new THREE.BoxGeometry(1.3, 0.72, 2.2));
    const cowlGeo = this.trackGeometry(new THREE.BoxGeometry(0.95, 0.55, 0.45));
    const canopyGeo = this.trackGeometry(new THREE.BoxGeometry(1.26, 0.68, 1.85));
    const wheelGeo = this.trackGeometry(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10));

    const bodyMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.terracotta,
        roughness: 0.65,
        metalness: 0.12,
      }),
    );
    const canopyMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.forest,
        roughness: 0.78,
        metalness: 0.05,
      }),
    );
    const wheelMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.midnight,
        roughness: 0.9,
        metalness: 0.1,
      }),
    );

    const initialLanes: LaneIndex[] = [0, 1, 2, 0, 2, 1, 0, 2, 1, 2];
    const speeds = [6.8, 8.2, 7.4, 9.0, 6.5, 8.6, 7.2, 9.4, 7.8, 8.4];

    for (let i = 0; i < 10; i += 1) {
      const autoGroup = new THREE.Group();

      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.set(0, 0.54, 0);
      this.shadowMeshes.push(body);

      const cowl = new THREE.Mesh(cowlGeo, bodyMat);
      cowl.position.set(0, 0.48, 1.15);
      this.shadowMeshes.push(cowl);

      const canopy = new THREE.Mesh(canopyGeo, canopyMat);
      canopy.position.set(0, 1.24, -0.1);
      this.shadowMeshes.push(canopy);

      const frontWheel = new THREE.Mesh(wheelGeo, wheelMat);
      frontWheel.rotation.z = Math.PI * 0.5;
      frontWheel.position.set(0, 0.24, 1.05);

      const rearLeftWheel = new THREE.Mesh(wheelGeo, wheelMat);
      rearLeftWheel.rotation.z = Math.PI * 0.5;
      rearLeftWheel.position.set(-0.62, 0.24, -0.78);

      const rearRightWheel = new THREE.Mesh(wheelGeo, wheelMat);
      rearRightWheel.rotation.z = Math.PI * 0.5;
      rearRightWheel.position.set(0.62, 0.24, -0.78);

      autoGroup.add(body, cowl, canopy, frontWheel, rearLeftWheel, rearRightWheel);

      const laneIndex = initialLanes[i];
      const startZ = TRAFFIC_MIN_Z + i * 17.5;
      autoGroup.position.set(LANE_XS[laneIndex], 0, startZ);
      this.group.add(autoGroup);

      this.autos.push({
        mesh: autoGroup,
        laneIndex,
        speed: speeds[i],
      });
    }
  }

  private buildBarricades(): void {
    const barGeo = this.trackGeometry(new THREE.BoxGeometry(1.9, 0.46, 0.36));
    const legGeo = this.trackGeometry(new THREE.BoxGeometry(0.18, 0.65, 0.38));
    const stripeGeo = this.trackGeometry(new THREE.BoxGeometry(1.7, 0.1, 0.38));

    const oxbloodMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.oxblood,
        roughness: 0.78,
        metalness: 0.08,
      }),
    );
    const stripeMat = this.trackMaterial(
      new THREE.MeshBasicMaterial({ color: PALETTE_THREE.parchment }),
    );

    const zPositions = [32, 50, 68, 87, 106, 125, 144, 163];
    const laneIndices: LaneIndex[] = [0, 2, 1, 0, 2, 1, 2, 0];

    for (let i = 0; i < 8; i += 1) {
      const barGroup = new THREE.Group();

      const beam = new THREE.Mesh(barGeo, oxbloodMat);
      beam.position.set(0, 0.72, 0);
      this.shadowMeshes.push(beam);

      const leftLeg = new THREE.Mesh(legGeo, oxbloodMat);
      leftLeg.position.set(-0.72, 0.325, 0);
      this.shadowMeshes.push(leftLeg);

      const rightLeg = new THREE.Mesh(legGeo, oxbloodMat);
      rightLeg.position.set(0.72, 0.325, 0);
      this.shadowMeshes.push(rightLeg);

      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.set(0, 0.72, 0);

      barGroup.add(beam, leftLeg, rightLeg, stripe);

      const x = LANE_XS[laneIndices[i]];
      const z = zPositions[i];
      barGroup.position.set(x, 0, z);
      this.group.add(barGroup);

      this.barricades.push({ mesh: barGroup, x, z });
    }
  }

  private buildDropoffBeacon(): { group: THREE.Group; marker: THREE.Mesh } {
    const beaconGroup = new THREE.Group();

    const ringGeo = this.trackGeometry(new THREE.TorusGeometry(1.35, 0.1, 8, 28));
    const ringMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.forest,
        emissive: PALETTE_THREE.forest,
        emissiveIntensity: 0.35,
        roughness: 0.6,
      }),
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.06;

    const pillarGeo = this.trackGeometry(new THREE.CylinderGeometry(0.16, 0.24, 6.4, 12));
    const pillarMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.parchment,
        emissive: PALETTE_THREE.parchment,
        emissiveIntensity: 0.45,
        roughness: 0.4,
      }),
    );
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 3.2;

    const markerGeo = this.trackGeometry(new THREE.OctahedronGeometry(0.45, 0));
    const markerMat = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: PALETTE_THREE.terracotta,
        emissive: PALETTE_THREE.terracotta,
        emissiveIntensity: 0.4,
        roughness: 0.5,
      }),
    );
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.position.y = 6.9;

    beaconGroup.add(ring, pillar, marker);
    return { group: beaconGroup, marker };
  }

  private buildRainSystem(): {
    lines: THREE.LineSegments;
    geometry: THREE.BufferGeometry;
    positions: Float32Array;
    posAttr: THREE.BufferAttribute;
    streakState: Float32Array;
  } {
    const positions = new Float32Array(MAX_RAIN_STREAKS * 2 * 3);
    const streakState = new Float32Array(MAX_RAIN_STREAKS * 4);

    for (let i = 0; i < MAX_RAIN_STREAKS; i += 1) {
      const rx = (((i * 73) % 200) / 200 - 0.5) * 18;
      const ry = ((i * 41) % 140) / 10;
      const rz = (((i * 97) % 560) / 10) - 24;
      const rSpeed = 16 + (i % 7) * 1.4;

      const sIdx = i * 4;
      streakState[sIdx] = rx;
      streakState[sIdx + 1] = ry;
      streakState[sIdx + 2] = rz;
      streakState[sIdx + 3] = rSpeed;
    }

    const geometry = this.trackGeometry(new THREE.BufferGeometry());
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', posAttr);

    const material = this.trackMaterial(
      new THREE.LineBasicMaterial({
        color: PALETTE_THREE.parchment,
        transparent: true,
        opacity: 0.65,
      }),
    );

    const lines = new THREE.LineSegments(geometry, material);
    lines.frustumCulled = false;

    return { lines, geometry, positions, posAttr, streakState };
  }

  private updateRainStreaks(activeCount: number, dt: number): void {
    const streakLen = 1.15;
    const dxSlope = -0.28;
    const dzSlope = -0.18;

    for (let i = 0; i < activeCount; i += 1) {
      const sIdx = i * 4;
      let x = this.rainStreakState[sIdx];
      let y = this.rainStreakState[sIdx + 1];
      let z = this.rainStreakState[sIdx + 2];
      const speed = this.rainStreakState[sIdx + 3];

      y -= speed * dt;
      x += dxSlope * speed * dt;
      z += dzSlope * speed * dt;

      if (y < 0) {
        y += 14;
        x = (((i * 73) % 200) / 200 - 0.5) * 18;
        z = (((i * 97) % 560) / 10) - 24;
      }

      this.rainStreakState[sIdx] = x;
      this.rainStreakState[sIdx + 1] = y;
      this.rainStreakState[sIdx + 2] = z;

      const pIdx = i * 6;
      this.rainPositions[pIdx] = x;
      this.rainPositions[pIdx + 1] = y;
      this.rainPositions[pIdx + 2] = z;
      this.rainPositions[pIdx + 3] = x - dxSlope * streakLen;
      this.rainPositions[pIdx + 4] = y + streakLen;
      this.rainPositions[pIdx + 5] = z - dzSlope * streakLen;
    }

    this.rainPosAttr.needsUpdate = true;
  }
}
