# Celestial-Body Textures

![Preview of the ten equirectangular celestial-body textures](preview.jpg)

This folder contains the visual asset pack used by the AstroLab School
planetarium: ten color textures of the Sun, the Moon, and the eight planets of
the Solar System, plus a supporting transparency map for Saturn's rings.

## What is included

All ten source textures are **2048 × 1024 px RGB JPEG** images. Their 2:1
proportions are intended for equirectangular (latitude–longitude) mapping onto
a sphere. They are flat texture maps, not perspective photographs and not 3D
mesh files.

| File | Body | Texture | Notes |
|---|---|---|---|
| [`sun.jpg`](sun.jpg) | Sun | Star / photosphere | Bright solar disk color map |
| [`mercury.jpg`](mercury.jpg) | Mercury | Rocky surface | Global color map |
| [`venus.jpg`](venus.jpg) | Venus | Atmosphere | Cloud-deck appearance; not the radar-derived solid surface |
| [`earth.jpg`](earth.jpg) | Earth | Day-side surface | Oceans, land, and ice; no separate clouds or night lights |
| [`mars.jpg`](mars.jpg) | Mars | Surface | Global color map |
| [`jupiter.jpg`](jupiter.jpg) | Jupiter | Atmosphere | Bands and storms, including the Great Red Spot |
| [`saturn.jpg`](saturn.jpg) | Saturn | Atmosphere | Cloud tops; the ring system uses [`saturn-ring.png`](saturn-ring.png) |
| [`uranus.jpg`](uranus.jpg) | Uranus | Atmosphere | Pale cyan appearance |
| [`neptune.jpg`](neptune.jpg) | Neptune | Atmosphere | Deep blue appearance |
| [`moon.jpg`](moon.jpg) | Moon | Rocky surface | Earth's natural satellite |

The textures are supplied as visual color maps for teaching and visualization.
They are not calibrated scientific datasets, and the source notes that colors
can vary with lighting, exposure, and processing.

Supporting texture: [`saturn-ring.png`](saturn-ring.png) is a **2048 × 125 px
RGBA PNG** radial strip for Saturn's ring system. Its horizontal axis runs from
the inner ring edge to the outer edge; its alpha channel carries the gaps and
transparency. The current app maps it radially around Saturn's tilted ring
geometry.

Not included in this pack: alternative Earth layers
(night lights, clouds, normals, or specular maps), a radar surface map of
Venus, other moons, the asteroid belt, background stars, 3D models, or video.

## Using the textures

For a basic planetarium sphere, use each image as an sRGB color/albedo map with
equirectangular UV coordinates. The seam should meet on the back of a sphere
when the UVs are aligned with the texture. Lighting and atmosphere effects
belong to the rendering layer and can be added separately.

The preview image is a labeled contact sheet created for this repository. It
is useful for browsing the set but is not meant to be rendered on a sphere.

## Integrity

The ten body textures and the Saturn-ring map are unmodified copies of the
downloaded originals, renamed for clarity. Their SHA-256 hashes and the preview
hash are recorded in [`SHA256SUMS`](SHA256SUMS). From this folder:

```sh
shasum -a 256 -c SHA256SUMS   # macOS
sha256sum -c SHA256SUMS       # Linux
```

## Source and license

The textures come from
[Solar System Scope — Solar Textures](https://www.solarsystemscope.com/textures/)
and are licensed under
[Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

See [`ATTRIBUTION.md`](ATTRIBUTION.md) for the required credit, the original
file names, and the source page. Keep that attribution with the textures when
reusing or redistributing them.
