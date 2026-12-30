import * as THREE from 'three';

/**
 * A soft additive halo made at runtime so no extra image download is needed.
 * The texture is deliberately simple and warm: white core, amber falloff.
 */
export function createSunGlow(): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('2D canvas is not available for the Sun glow');
  }

  const gradient = context.createRadialGradient(256, 256, 0, 256, 256, 256);
  gradient.addColorStop(0, 'rgba(255, 250, 232, 1)');
  gradient.addColorStop(0.14, 'rgba(255, 226, 160, 0.95)');
  gradient.addColorStop(0.28, 'rgba(255, 173, 74, 0.48)');
  gradient.addColorStop(0.5, 'rgba(255, 129, 43, 0.17)');
  gradient.addColorStop(0.78, 'rgba(255, 100, 35, 0.045)');
  gradient.addColorStop(1, 'rgba(255, 90, 30, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    color: 0xffcf8a,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  const sprite = new THREE.Sprite(material);
  sprite.name = 'Sun glow';
  sprite.scale.setScalar(11.5);
  return sprite;
}
