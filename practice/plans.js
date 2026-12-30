// Shared intervention plans (db/024_intervention_plans.sql). Used by intervention.html and today.html.
// A cloud plan holds no student data: the "at the start" picture is worked out from the reports dated on or before the start day.
(() => {
  // a row of acct_plan_list -> the plan shape the pages use. snapshotFn = snapshot() of the page
  const fromCloud = (row, recs, snapshotFn) => ({ id: row.id, cloudRow: true, group: row.group, teacher: row.teacher || "", chapter: row.chapter, targets: row.targets, goal: row.goal, start: row.start, end: row.end, closed: row.closed || null, result: row.result || null, base: snapshotFn(recs.filter((r) => r.d <= row.start), row.group, row.targets) });
  // plans of this browser that are not in the cloud yet (an uploaded plan stays in the browser store, only hidden)
  const localOnly = (list) => (list || []).filter((p) => !p.cloudId);
  // the SQL script was not run yet
  const notInstalled = (e) => /could not find the function|does not exist|PGRST202|schema cache/i.test((e && e.message) || "");
  const api = { fromCloud, localOnly, notInstalled };
  if (typeof module !== "undefined") module.exports = api; else window.SZPlans = api;
})();
