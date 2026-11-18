// Санжол settings.
// mode "review":  the product owner's private preview. Shows every catalog skill, labelled
//                 «Жоба» (under review) or «Бекітілді» (approved, awaiting a permanent ID),
//                 plus teacher/developer details. Exercise sets awaiting review are playable.
// mode "student": shows a skill only once it has a permanent SNJ-M ID AND approved exercises.
window.SANZHOL_CONFIG = {
  mode: "review",
  learningPathUrl: "data/learning-path.json",
  exerciseRegistryUrl: "data/exercise-registry.json",
};
