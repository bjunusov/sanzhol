// Student progress: total XP, lessons finished, and results per exercise set and per
// Atomic Skill (keyed by IDs, never titles). Saved through SanzholStorage, so it moves to a
// backend without changes here or in the screens.
//
// Screens call:
//   await SanzholProgress.load()            once at start-up
//   SanzholProgress.profile() / skill(id) / set(id)   to draw (from memory, instant)
//   await SanzholProgress.recordLesson(meta, result)  when a lesson ends
window.SanzholProgress = (() => {
  const KEY = "sanzhol.progress.v1";
  const MASTERY_ACCURACY = 80; // a lesson at or above this accuracy counts toward mastery
  const MAX_MASTERY = 3;

  let state = { xp: 0, lessonsDone: 0, sets: {}, skills: {} };

  async function load() {
    const saved = (await window.SanzholStorage.get(KEY, null)) || {};
    state = { sets: {}, skills: {}, ...saved };
    // Earlier versions kept XP and lesson count under their own keys: carry them over once.
    if (typeof state.xp !== "number") state.xp = await window.SanzholStorage.get("sanzhol.xp", 0);
    if (typeof state.lessonsDone !== "number") state.lessonsDone = await window.SanzholStorage.get("sanzhol.lessonsDone", 0);
    return profile();
  }

  // result: { accuracy (0-100), mistakes, xp }
  async function recordLesson(meta, result) {
    const now = new Date().toISOString();
    state.xp += result.xp;
    state.lessonsDone += 1;
    if (meta && meta.setId) {
      const set = state.sets[meta.setId] || { completions: 0, bestAccuracy: 0 };
      set.completions += 1;
      set.bestAccuracy = Math.max(set.bestAccuracy, result.accuracy);
      set.lastPlayed = now;
      state.sets[meta.setId] = set;
      for (const id of meta.skillIds || []) {
        const skill = state.skills[id] || { completions: 0, mastery: 0 };
        skill.completions += 1;
        if (result.accuracy >= MASTERY_ACCURACY) skill.mastery = Math.min(MAX_MASTERY, skill.mastery + 1);
        skill.lastPracticed = now;
        state.skills[id] = skill;
      }
    }
    await window.SanzholStorage.set(KEY, state);
    return profile();
  }

  const profile = () => ({ xp: state.xp, lessonsDone: state.lessonsDone });
  const skill = (id) => state.skills[id] || { completions: 0, mastery: 0 };
  const set = (id) => state.sets[id] || { completions: 0, bestAccuracy: 0 };

  return { load, recordLesson, profile, skill, set, MAX_MASTERY, MASTERY_ACCURACY };
})();
