// Санжол settings.
// mode "development": shows every catalog skill, including drafts (labelled «Жоба»),
//                     plus teacher/developer details (IDs, sources, confidence).
// mode "student":     shows only skills a human has approved. Drafts are never shown.
window.SANZHOL_CONFIG = {
  mode: "development",
  learningPathUrl: "data/learning-path.json",
  exerciseRegistryUrl: "data/exercise-registry.json",
};
