import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  buildWunderdaisy,
  BuiltWunderdaisy,
  SpecimenMetrics,
  WunderdaisyPhenotype,
} from '../plant';

export type CameraPreset =
  | 'studio-34'
  | 'capitulum'
  | 'involucre'
  | 'top-down'
  | 'profile';

export interface BotanicalStudioOptions {
  /**
   * Directional key-light shadow map resolution.
   * Defaults to `2048` for single-specimen Explorer/Codex views;
   * use `1024` when running 3 concurrent Breeding Workbench viewports.
   */
  shadowMapSize?: 1024 | 2048;
}

interface CameraGoal {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/**
 * Generates a neutral botanical-studio softbox environment map procedurally via PMREM.
 * Gives waxy leaf cuticles and velvety ray florets lifelike specular studio wrap lighting
 * without external HDR files.
 */
function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#dddcd4');

  // Overhead warm-white main softbox
  const topBox = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fffdf6').multiplyScalar(1.9), side: THREE.DoubleSide })
  );
  topBox.position.set(0, 8, 0);
  topBox.rotation.x = Math.PI / 2;
  envScene.add(topBox);

  // Key softbox (front-right-upper)
  const keyBox = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 7),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff7e8').multiplyScalar(2.3), side: THREE.DoubleSide })
  );
  keyBox.position.set(6.5, 4.2, 5.5);
  keyBox.lookAt(0, 1.5, 0);
  envScene.add(keyBox);

  // Cool archival fill card (left)
  const fillBox = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#e6eef7').multiplyScalar(1.25), side: THREE.DoubleSide })
  );
  fillBox.position.set(-7.5, 3.0, 2.0);
  fillBox.lookAt(0, 1.5, 0);
  envScene.add(fillBox);

  // Crisp botanical rim/back diffuser
  const rimBox = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff5e4').multiplyScalar(1.75), side: THREE.DoubleSide })
  );
  rimBox.position.set(-2.5, 5.2, -7.2);
  rimBox.lookAt(0, 1.8, 0);
  envScene.add(rimBox);

  // Neutral studio floor bounce card
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#cbc7bc'), side: THREE.DoubleSide })
  );
  floorBounce.position.set(0, -4.5, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const rt = pmrem.fromScene(envScene, 0.04);

  // Clean up temporary environment scene meshes
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (obj.material instanceof THREE.Material) {
        obj.material.dispose();
      }
    }
  });
  pmrem.dispose();

  return rt.texture;
}

/**
 * Builds a smooth neutral archival studio cyclorama gradient texture for the scene background.
 */
function createStudioBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Soft warm-neutral botanical photography studio gradient
  const grad = ctx.createRadialGradient(256, 200, 30, 256, 256, 360);
  grad.addColorStop(0.0, '#f4f3ec');
  grad.addColorStop(0.58, '#e8e6dc');
  grad.addColorStop(1.0, '#d6d4c8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Reusable Three.js botanical studio specimen viewer.
 * Self-contained and framework-agnostic so multiple instances can later power
 * side-by-side parent/offspring breeding comparisons.
 */
export class BotanicalStudioScene {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly envTexture: THREE.Texture;
  private readonly backdropTexture: THREE.CanvasTexture;
  private readonly shadowPlane: THREE.Mesh;
  private readonly resizeObserver: ResizeObserver;

  private currentSpecimen: BuiltWunderdaisy | null = null;
  private cameraGoal: CameraGoal | null = null;
  private animFrameId: number | null = null;
  private lastWidth = 0;
  private lastHeight = 0;
  private disposed = false;

  constructor(container: HTMLElement, options: BotanicalStudioOptions = {}) {
    this.container = container;
    const shadowMapSize = options.shadowMapSize ?? 2048;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.lastWidth = width;
    this.lastHeight = height;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.backdropTexture = createStudioBackdropTexture();
    this.scene.background = this.backdropTexture;

    this.envTexture = createStudioEnvironment(this.renderer);
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.48;

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.08, 60);
    this.camera.position.set(4.8, 3.6, 6.4);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.enablePan = true;
    this.controls.panSpeed = 0.75;
    this.controls.rotateSpeed = 0.85;
    this.controls.zoomSpeed = 0.95;
    this.controls.minDistance = 0.75;
    this.controls.maxDistance = 15.0;
    // Allow low upward angle so the user can inspect the involucral bracts beneath flower heads!
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.minPolarAngle = 0.05;
    this.controls.target.set(0, 2.25, 0);
    this.controls.update();

    // Cancel smooth camera animation immediately if user drags or zooms manually
    this.controls.addEventListener('start', () => {
      this.cameraGoal = null;
    });

    // --- 3-Point Botanical Photography Studio Lighting ---
    const hemiLight = new THREE.HemisphereLight('#f2f6fb', '#c8c3b4', 0.84);
    this.scene.add(hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff7e8', 2.05);
    this.keyLight.position.set(5.2, 8.6, 5.4);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 22.0;
    const sBound = 4.2;
    this.keyLight.shadow.camera.left = -sBound;
    this.keyLight.shadow.camera.right = sBound;
    this.keyLight.shadow.camera.top = sBound + 1.4;
    this.keyLight.shadow.camera.bottom = -sBound + 0.6;
    this.keyLight.shadow.bias = -0.00035;
    this.keyLight.shadow.normalBias = 0.018;
    this.keyLight.shadow.radius = 2.6;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);
    this.keyLight.target.position.set(0, 1.8, 0);

    // Cool soft side fill
    const fillLight = new THREE.DirectionalLight('#e3eefc', 0.56);
    fillLight.position.set(-5.8, 4.0, 2.8);
    this.scene.add(fillLight);

    // Subtle botanical rim/back light to kiss petal margins, bracts & leaf contours
    const rimLight = new THREE.DirectionalLight('#fff2da', 0.84);
    rimLight.position.set(-2.4, 5.8, -6.2);
    this.scene.add(rimLight);

    // --- Seamless Neutral Studio Soft Shadow Catcher (zero floor seam or circle edge!) ---
    const shadowGeo = new THREE.PlaneGeometry(18, 18);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.ShadowMaterial({
      color: new THREE.Color('#2c2d26'),
      opacity: 0.21,
    });
    this.shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowPlane.position.y = 0.0;
    this.shadowPlane.receiveShadow = true;
    this.scene.add(this.shadowPlane);

    // Responsive sizing
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.animate();
  }

  /**
   * Rebuilds and displays the procedural Wunderdaisy specimen for the given phenotype.
   * Keeps the user's current camera angle stable so trait differences (height, size, shape, color)
   * are immediately comparable without jarring camera jumps.
   */
  public setPhenotype(phenotype: WunderdaisyPhenotype, seed?: number): SpecimenMetrics {
    if (this.currentSpecimen) {
      this.scene.remove(this.currentSpecimen.group);
      this.currentSpecimen.dispose();
      this.currentSpecimen = null;
    }

    const built = buildWunderdaisy(phenotype, seed !== undefined ? { seed } : undefined);
    this.currentSpecimen = built;
    this.scene.add(built.group);

    // Keep shadow frustum snug around specimen for crisp soft shadows on both tall and compact forms
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    built.bounds.getCenter(center);
    built.bounds.getSize(size);
    const maxSpan = Math.max(size.x, size.y, size.z, 2.8) * 0.72;
    this.keyLight.target.position.copy(center);
    this.keyLight.target.updateMatrixWorld();
    this.keyLight.shadow.camera.left = -maxSpan;
    this.keyLight.shadow.camera.right = maxSpan;
    this.keyLight.shadow.camera.top = maxSpan;
    this.keyLight.shadow.camera.bottom = -maxSpan;
    this.keyLight.shadow.camera.updateProjectionMatrix();

    return built.metrics;
  }

  /**
   * Smoothly transitions the camera to a standard botanical inspection angle.
   */
  public setCameraPreset(preset: CameraPreset, immediate = false): void {
    const spec = this.currentSpecimen;
    const goal = this.computePresetGoal(preset, spec);

    if (immediate) {
      this.cameraGoal = null;
      this.camera.position.copy(goal.position);
      this.controls.target.copy(goal.target);
      this.controls.update();
    } else {
      this.cameraGoal = goal;
    }
  }

  private computePresetGoal(preset: CameraPreset, spec: BuiltWunderdaisy | null): CameraGoal {
    const center = new THREE.Vector3(0, 2.0, 0);
    const size = new THREE.Vector3(2.8, 4.4, 2.8);
    if (spec) {
      spec.bounds.getCenter(center);
      spec.bounds.getSize(size);
    }

    const fitWidth = Math.max(size.x, size.z, 2.6);

    switch (preset) {
      case 'studio-34': {
        // Generous museum studio framing with clean headroom at both top and bottom
        const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
        const distForHeight = (Math.max(size.y, 2.8) * 0.64) / Math.tan(vFovRad * 0.5);
        const dist = Math.max(distForHeight, fitWidth * 1.95, 6.2);
        const targetY = Math.max(1.2, center.y * 1.02);
        return {
          target: new THREE.Vector3(0, targetY, 0),
          position: new THREE.Vector3(dist * 0.56, targetY + dist * 0.25, dist * 0.78),
        };
      }
      case 'capitulum': {
        if (!spec) {
          return {
            target: new THREE.Vector3(0, 3.5, 0),
            position: new THREE.Vector3(1.2, 4.6, 1.4),
          };
        }
        const r = Math.max(0.38, spec.heroHeadRadius);
        const dist = r * 3.1;
        const up = spec.heroHeadUp.clone().normalize();
        const side = new THREE.Vector3(0.68, 0, 0.73).normalize();
        const camOffset = up.clone().multiplyScalar(dist * 0.82).addScaledVector(side, dist * 0.58);
        return {
          target: spec.heroHeadCenter.clone(),
          position: spec.heroHeadCenter.clone().add(camOffset),
        };
      }
      case 'involucre': {
        // Clean unobstructed side-underside inspection of the topmost hero head's receptacle & phyllaries
        if (!spec) {
          return {
            target: new THREE.Vector3(0, 3.2, 0),
            position: new THREE.Vector3(1.5, 2.7, 1.5),
          };
        }
        const r = Math.max(0.38, spec.heroHeadRadius);
        const dist = r * 2.95;
        const target = spec.heroHeadCenter.clone().add(new THREE.Vector3(0, -r * 0.16, 0));
        // View from an elevated-lateral underside angle away from lower neighbor heads
        return {
          target,
          position: target.clone().add(new THREE.Vector3(-dist * 0.42, -r * 0.44, dist * 0.90)),
        };
      }
      case 'top-down': {
        const dist = Math.max(5.8, Math.max(size.x, size.z) * 2.2 + size.y * 0.72);
        return {
          target: new THREE.Vector3(0, center.y * 0.82, 0),
          position: new THREE.Vector3(0.01, size.y + dist * 0.75, 0.55),
        };
      }
      case 'profile': {
        const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
        const distForHeight = (Math.max(size.y, 2.8) * 0.64) / Math.tan(vFovRad * 0.5);
        const dist = Math.max(distForHeight, fitWidth * 2.0, 6.0);
        const targetY = Math.max(1.2, center.y * 1.0);
        return {
          target: new THREE.Vector3(0, targetY, 0),
          position: new THREE.Vector3(dist, targetY + 0.15, 0.15),
        };
      }
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const rawWidth = this.container.clientWidth;
    const rawHeight = this.container.clientHeight;
    if (rawWidth <= 0 || rawHeight <= 0) return;

    const width = Math.round(rawWidth);
    const height = Math.round(rawHeight);
    if (width === this.lastWidth && height === this.lastHeight) return;

    this.lastWidth = width;
    this.lastHeight = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.animFrameId = requestAnimationFrame(this.animate);

    if (this.cameraGoal) {
      const alpha = 0.11;
      this.camera.position.lerp(this.cameraGoal.position, alpha);
      this.controls.target.lerp(this.cameraGoal.target, alpha);
      if (
        this.camera.position.distanceTo(this.cameraGoal.position) < 0.015 &&
        this.controls.target.distanceTo(this.cameraGoal.target) < 0.015
      ) {
        this.camera.position.copy(this.cameraGoal.position);
        this.controls.target.copy(this.cameraGoal.target);
        this.cameraGoal = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    this.resizeObserver.disconnect();
    this.controls.dispose();

    if (this.currentSpecimen) {
      this.scene.remove(this.currentSpecimen.group);
      this.currentSpecimen.dispose();
      this.currentSpecimen = null;
    }

    this.shadowPlane.geometry.dispose();
    if (this.shadowPlane.material instanceof THREE.Material) {
      this.shadowPlane.material.dispose();
    }

    this.envTexture.dispose();
    this.backdropTexture.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
