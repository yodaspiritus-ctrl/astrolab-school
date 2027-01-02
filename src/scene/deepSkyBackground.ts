import * as THREE from 'three';
import { createStarField, type StarField } from './starfield';

/**
 * The shared sky is intentionally calm: 15 fps is plenty for slow twinkle,
 * drift, and distant meteors, and keeps a second WebGL context light.
 */
const FRAME_INTERVAL_SECONDS = 1 / 15;
/** Software rasterizers (SwiftShader, llvmpipe) get a lighter, calmer sky. */
const SOFTWARE_FRAME_INTERVAL_SECONDS = 1 / 10;

export interface DeepSkyBackgroundState {
  readonly active: boolean;
  readonly running: boolean;
  readonly timeSeconds: number;
  readonly width: number;
  readonly height: number;
}

export interface DeepSkyBackground {
  setActive(active: boolean): void;
  setRunning(running: boolean): void;
  debugState(): DeepSkyBackgroundState;
  dispose(): void;
}

/**
 * The same procedural star field that surrounds the Solar System in the
 * Planetarium, rendered as a full-window background for the other tabs. It
 * keeps the layered stars, slow rotation, twinkle, galactic glow, and rare
 * distant meteors, so Orbit lab, Moon phases, Eclipses, and Lessons share the
 * main screen's living sky while keeping their own diagrams readable.
 *
 * Returns null when WebGL is unavailable; the labs then fall back to their
 * Canvas 2D backdrop.
 */
export function createDeepSkyBackground(
  container: HTMLElement,
  options: { readonly reducedMotion: boolean },
): DeepSkyBackground | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      // The star shader draws its own soft glow; skipping MSAA keeps this
      // full-window second context cheap on integrated graphics.
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const gl = renderer.getContext();
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = debugInfo
    ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
    : String(gl.getParameter(gl.RENDERER));
  const softwareRenderer = /swiftshader|llvmpipe|software/i.test(rendererName);
  const frameInterval = softwareRenderer
    ? SOFTWARE_FRAME_INTERVAL_SECONDS
    : FRAME_INTERVAL_SECONDS;
  const pixelRatio = softwareRenderer
    ? Math.min(window.devicePixelRatio || 1, 1) * 0.5
    : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.className = 'deep-sky-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#02040c');
  const camera = new THREE.PerspectiveCamera(45, 1, 0.08, 450);
  camera.position.set(0, 0, 0);
  camera.lookAt(0, 0, -1);
  const starField: StarField = createStarField(pixelRatio);
  scene.add(starField.group);

  let active = false;
  let running = !options.reducedMotion;
  let rafId: number | null = null;
  let lastFrameTime: number | null = null;
  let accumulator = 0;
  let width = 1;
  let height = 1;
  let resizeObserver: ResizeObserver | null = null;

  function resize(): void {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderOnce();
  }

  function renderOnce(): void {
    if (!active) return;
    starField.update(0, camera);
    renderer.render(scene, camera);
  }

  function startLoop(): void {
    if (rafId !== null || !active || !running) return;
    lastFrameTime = null;
    accumulator = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function tick(now: number): void {
    rafId = null;
    if (!active || !running) return;
    const delta =
      lastFrameTime === null
        ? 0
        : Math.min((now - lastFrameTime) / 1000, 0.1);
    lastFrameTime = now;
    accumulator += delta;
    if (accumulator >= frameInterval) {
      starField.update(accumulator, camera);
      renderer.render(scene, camera);
      accumulator = 0;
    }
    rafId = requestAnimationFrame(tick);
  }

  const onResize = () => resize();
  window.addEventListener('resize', onResize);
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
  }

  renderer.domElement.hidden = true;

  return {
    setActive(nextActive: boolean): void {
      if (active === nextActive) return;
      active = nextActive;
      renderer.domElement.hidden = !active;
      if (active) {
        resize();
        if (running) startLoop();
      } else {
        stopLoop();
      }
    },
    setRunning(nextRunning: boolean): void {
      if (running === nextRunning) return;
      running = nextRunning;
      if (running) {
        if (active) startLoop();
      } else {
        stopLoop();
        renderOnce();
      }
    },
    debugState(): DeepSkyBackgroundState {
      return {
        active,
        running,
        timeSeconds: starField.debugState().timeSeconds,
        width,
        height,
      };
    },
    dispose(): void {
      stopLoop();
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      scene.traverse((object) => {
        const withGeometry = object as THREE.Object3D & {
          geometry?: THREE.BufferGeometry;
        };
        withGeometry.geometry?.dispose();
        const withMaterial = object as THREE.Object3D & {
          material?: THREE.Material | THREE.Material[];
        };
        if (Array.isArray(withMaterial.material)) {
          withMaterial.material.forEach((material) => material.dispose());
        } else {
          withMaterial.material?.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
