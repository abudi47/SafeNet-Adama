/**
 * Demo portrait paths for wanted / missing persons (served from frontend/public/people).
 * Images are royalty-free portraits from Unsplash — demo data only, not real suspects.
 */

const WANTED_PHOTOS = [
  '/people/wanted-abebe.jpg',
  '/people/wanted-tesfaye.jpg',
  '/people/wanted-dawit.jpg',
  '/people/wanted-yonas.jpg',
  '/people/wanted-binyam.jpg',
];

const MISSING_PHOTOS = [
  '/people/missing-almaz.jpg',
  '/people/missing-hanna.jpg',
  '/people/missing-selam.jpg',
  '/people/missing-meseret.jpg',
  '/people/missing-rukia.jpg',
];

function photoForWanted(index = 0) {
  return WANTED_PHOTOS[index % WANTED_PHOTOS.length];
}

function photoForMissing(index = 0) {
  return MISSING_PHOTOS[index % MISSING_PHOTOS.length];
}

module.exports = {
  WANTED_PHOTOS,
  MISSING_PHOTOS,
  photoForWanted,
  photoForMissing,
};
