// Student progress, saved only in this browser for now (no accounts yet).
// Keyed by exercise set ID and Atomic Skill ID - never by titles - so it survives
// catalog renames and the later move to a real database.
window.SanzholProgress = (() => {
  const KEY = "sanzhol.progress.v1";
  const MASTERY_ACCURACY = 80; // a completion at or above this accuracy counts toward mastery
  const MAX_MASTERY = 3;

  function read() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || { sets: {}, skills: {} };
    } catch {
      return { sets: {}, skills: {} };
    }
  }

  function write(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage blocked: progress just isn't remembered */
    }
  }

  // Called by the engine when a lesson ends.
  function recordSet(meta, result) {
    if (!meta || !meta.setId) return;
    const data = read();
    const now = new Date().toISOString();
    const set = data.sets[meta.setId] || { completions: 0, bestAccuracy: 0 };
    set.completions += 1;
    set.bestAccuracy = Math.max(set.bestAccuracy, result.accuracy);
    set.lastPlayed = now;
    data.sets[meta.setId] = set;
    for (const id of meta.skillIds || []) {
      const skill = data.skills[id] || { completions: 0, mastery: 0 };
      skill.completions += 1;
      if (result.accuracy >= MASTERY_ACCURACY) skill.mastery = Math.min(MAX_MASTERY, skill.mastery + 1);
      skill.lastPracticed = now;
      data.skills[id] = skill;
    }
    write(data);
  }

  function skill(skillId) {
    return read().skills[skillId] || { completions: 0, mastery: 0 };
  }

  function set(setId) {
    return read().sets[setId] || { completions: 0, bestAccuracy: 0 };
  }

  return { recordSet, skill, set, MAX_MASTERY };
})();
