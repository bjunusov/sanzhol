// Lesson content: the learning path (grades → topics → skills) and the exercise registry.
// Today both are static JSON files next to the app. Later they can come from a backend
// API by changing only this file (and js/registry.js's loaders); screens never fetch.
window.SanzholContent = (() => {
  let learningPath = null;

  async function load(config) {
    if (learningPath) return learningPath;
    const [res] = await Promise.all([
      fetch(config.learningPathUrl),
      window.SanzholRegistry.load(config.exerciseRegistryUrl),
    ]);
    if (!res.ok) throw new Error(`${config.learningPathUrl}: ${res.status}`);
    learningPath = await res.json();
    return learningPath;
  }

  return { load };
})();
