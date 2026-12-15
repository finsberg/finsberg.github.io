// Old (Jekyll) URLs → new URLs. Keys ending in .html are written as real files after the build
// (see astro.config.mjs) so GitHub Pages serves them at exactly that path.
const teaching = ['/teaching', ...[2019, 2020, 2021, 2022, 2023].map((y) => `/teaching/${y}-in1910`)];

export const redirects = {
  '/about.html': '/about/',
  '/resume': '/cv/',
  '/md': '/supervision/',
  '/nmp': '/supervision/',
  '/nmp.html': '/supervision/',
  '/supervision.html': '/supervision/',
  ...Object.fromEntries(teaching.map((u) => [u, '/supervision/#teaching'])),
  '/softwares': '/software/',
  '/softwares/ap_features': '/software/ap_features/',
  '/softwares/fenics_beat': '/software/fenics_beat/',
  '/softwares/mps': '/software/mps/',
  '/softwares/mps_motion': '/software/mps-motion/',
  '/softwares/simcardems': '/software/simcardems/',
  '/projects/cardiac_trauma': '/projects/micor-isi/',
  '/projects/brain_fluid': '/projects/kg-jebsen-brain-fluid/',
  // The old site listed the FEniCS 2024 book twice; OpenAlex has it once.
  '/publication/the-fenics-project:-the': '/publication/the-fenics/',
};
