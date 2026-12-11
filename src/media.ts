// The media in public/media, made by scripts/build-media.sh (strobe: scripts/strobe/).
// No clip shows a recognizable face.

export interface Clip {
  id: string;
  src: string;
  poster: string;
  width: number;
  height: number;
  seconds: number;
  /** Accessible label. */
  label: string;
}

export interface Still {
  src: string;
  jpg: string;
  width: number;
  height: number;
  alt: string;
}

const clip = (id: string, width: number, height: number, seconds: number, label: string): Clip => ({
  id,
  src: `/media/${id}.mp4`,
  poster: `/media/${id}.webp`,
  width,
  height,
  seconds,
  label,
});

const still = (id: string, width: number, height: number, alt: string): Still => ({
  src: `/media/${id}.webp`,
  jpg: `/media/${id}.jpg`,
  width,
  height,
  alt,
});

export const clips = {
  beamsRoom: clip('beams-room', 1280, 720, 8.1, 'Bundels van de moving head in de rook'),
  silhouettes: clip('silhouettes', 720, 1280, 12, 'Silhouetten op de dansvloer in tegenlicht'),
  dancefloor: clip('dancefloor', 720, 1280, 6.5, 'Dansvloer in tegenlicht'),
  greenLaser: clip('green-laser', 1280, 480, 11, 'Groene laserwaaiers onder de ballonnen'),
  /** Flashes many times per second: never autoplay (see StrobeClip). */
  strobe: clip('strobe', 720, 1280, 9.7, 'Strobo’s in de rook, gezichten vervaagd'),
};

export const stills = {
  laserFan: still('laser-fan', 1600, 1200, 'Groene laserwaaier uit een van de kleine lasers, in de rook'),
  controllerTop: still(
    'controller-top',
    900,
    1035,
    'Het zelfgebouwde controllerkastje, wit 3D-geprint, met Schuwe Lichtoplossingen in het deksel',
  ),
  controllerXlr: still('controller-xlr', 900, 810, 'De XLR-aansluiting van de controller, waar de DMX-kabel naar de laser in gaat'),
};

/** Screenshot of the controller's phone page. */
export const controllerScreen = {
  src: '/media/controller-presets.webp',
  width: 1688,
  height: 780,
  alt: 'De presets op de telefoon: tegels met de vormen die de laser tekent, en een grote rode UIT-knop',
};
