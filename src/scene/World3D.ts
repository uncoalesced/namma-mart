// Engineered by uncoalesced
import * as THREE from 'three';
import {
  type GameState,
  type INammaMartScene3D,
  PALETTE_THREE,
  type QualityMode,
  type SceneCallbacks,
} from '../types/contracts';
import { KiranaInterior } from './KiranaInterior';
import { BangaloreStreet } from './BangaloreStreet';
import { Entities3D } from './Entities3D';
import { InputController } from './InputController';

export class World3D implements INammaMartScene3D {
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly kirana: KiranaInterior;
  private readonly street: BangaloreStreet;
  private readonly entities: Entities3D;
  private readonly input: InputController;

  private renderer: THREE.WebGLRenderer | null = null;
  private container: HTMLElement | null = null;
  private qualityMode: QualityMode = 'gpu';

  private readonly camPosTarget = new THREE.Vector3(10, 9.5, 8);
  private readonly camLookAtCurrent = new THREE.Vector3(0, 0.8, -4.5);
  private readonly camLookAtTarget = new THREE.Vector3(0, 0.8, -4.5);

  private readonly handleResize = (): void => {
    if (!this.renderer || !this.container) return;
    const width = this.container.clientWidth || window.innerWidth || 1;
    const height = this.container.clientHeight || window.innerHeight || 1;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  constructor(callbacks: SceneCallbacks) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE_THREE.midnight);
    this.scene.fog = new THREE.FogExp2(PALETTE_THREE.midnight, 0.008);

    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 260);
    this.camera.position.copy(this.camPosTarget);
    this.camera.lookAt(this.camLookAtCurrent);

    const hemiLight = new THREE.HemisphereLight(
      PALETTE_THREE.parchment,
      PALETTE_THREE.midnight,
      0.85,
    );
    this.scene.add(hemiLight);

    this.dirLight = new THREE.DirectionalLight(PALETTE_THREE.parchment, 1.15);
    this.dirLight.position.set(12, 24, 10);
    this.dirLight.castShadow = this.qualityMode === 'gpu';
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 80;
    this.dirLight.shadow.camera.left = -24;
    this.dirLight.shadow.camera.right = 24;
    this.dirLight.shadow.camera.top = 24;
    this.dirLight.shadow.camera.bottom = -24;
    this.scene.add(this.dirLight);

    this.kirana = new KiranaInterior();
    this.street = new BangaloreStreet();
    this.entities = new Entities3D();
    this.input = new InputController(callbacks, this.street);

    this.scene.add(this.kirana.group, this.street.group, this.entities.group);
  }

  public mount(container: HTMLElement): void {
    this.container = container;

    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: this.qualityMode === 'gpu',
        powerPreference: this.qualityMode === 'gpu' ? 'high-performance' : 'low-power',
      });
      this.renderer = renderer;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', this.handleResize);
      }
      this.handleResize();
      this.setQualityMode(this.qualityMode);
    } catch {
      this.renderer = null;
    }

    this.input.attach();
  }

  public update(state: GameState, dtSec: number): void {
    if (state.qualityMode !== this.qualityMode) {
      this.setQualityMode(state.qualityMode);
    }

    const { steerRoll } = this.input.update(state, dtSec);
    this.kirana.update(state, dtSec);
    this.street.update(state, dtSec);
    this.entities.update(state, dtSec, steerRoll);

    const alpha = 1 - Math.exp(-6 * Math.min(Math.max(dtSec, 0), 0.1));
    if (state.phase === 'lobby') {
      this.camPosTarget.set(10, 9.5, 8);
      this.camLookAtTarget.set(0, 0.8, -4.5);
    } else if (state.phase === 'ended') {
      this.camPosTarget.set(0, 12.5, 12.0);
      this.camLookAtTarget.set(0, 1.0, -3.0);
    } else if (state.player.zone === 'street') {
      this.camPosTarget.set(state.player.x * 0.6, 5.2, state.player.z - 9.0);
      this.camLookAtTarget.set(state.player.x * 0.4, 1.3, state.player.z + 12.0);
    } else {
      this.camPosTarget.set(state.player.x * 0.65, 11.5, state.player.z + 9.2);
      this.camLookAtTarget.set(state.player.x * 0.5, 0.8, state.player.z - 2.0);
    }

    this.camera.position.lerp(this.camPosTarget, alpha);
    this.camLookAtCurrent.lerp(this.camLookAtTarget, alpha);
    this.camera.lookAt(this.camLookAtCurrent);

    this.renderer?.render(this.scene, this.camera);
  }

  public setQualityMode(mode: QualityMode): void {
    this.qualityMode = mode;
    this.dirLight.castShadow = mode === 'gpu';

    if (this.renderer) {
      const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      this.renderer.setPixelRatio(mode === 'gpu' ? Math.min(dpr, 2) : 1);
      this.renderer.shadowMap.enabled = mode === 'gpu';
    }

    this.kirana.setQualityMode(mode);
    this.street.setQualityMode(mode);
    this.entities.setQualityMode(mode);
  }

  public dispose(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.handleResize);
    }
    this.input.dispose();
    this.kirana.dispose();
    this.street.dispose();
    this.entities.dispose();

    if (this.renderer) {
      if (this.renderer.domElement.parentElement) {
        this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
      }
      this.renderer.dispose();
      this.renderer = null;
    }

    this.container = null;
  }
}

export function createNammaMartScene(callbacks: SceneCallbacks): INammaMartScene3D {
  return new World3D(callbacks);
}
