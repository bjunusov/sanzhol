// Exercise registry: which exercise sets belong to which Atomic Skill, and how to load them.
// The learning path asks this module "what can this skill practise?" and never reads exercise
// content itself. New formats (e.g. React/JSX) plug in with registerFormat(), without touching
// the path or the catalog.
window.SanzholRegistry = (() => {
  let sets = [];
  const loaders = {};

  async function load(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    sets = (await res.json()).exercise_sets || [];
  }

  function registerFormat(format, loader) {
    loaders[format] = loader;
  }

  function setsForSkill(skillId) {
    return sets.filter((s) => s.skill_ids.includes(skillId));
  }

  function allSets() {
    return sets.slice();
  }

  function getSet(setId) {
    return sets.find((s) => s.set_id === setId);
  }

  function canLoad(set) {
    return Boolean(loaders[set.format]);
  }

  // Resolves to an array of question objects the engine can render.
  async function loadQuestions(set) {
    const loader = loaders[set.format];
    if (!loader) throw new Error(`No loader for exercise format "${set.format}"`);
    return loader(set);
  }

  registerFormat("builtin", (set) => window.SanzholEngine.builtinSets[set.source.split("#")[1]]);
  registerFormat("json", async (set) => {
    const res = await fetch(set.source);
    if (!res.ok) throw new Error(`${set.source}: ${res.status}`);
    return (await res.json()).questions;
  });

  return { load, registerFormat, setsForSkill, allSets, getSet, canLoad, loadQuestions };
})();
