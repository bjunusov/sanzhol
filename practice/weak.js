// Санжол: when is a skill "weak"? One rule for every page (reports, homework, plans, parents, the 10-minute practice).
// A report row is [skill, points, mastered, last day, box, answers, wrong answers]. Points start at 0 and grow by 10 for a right answer, so few points alone may only mean "just started".
//   early: not mastered, but there is no sign of trouble: fewer than 2 wrong answers, or under 30% of the answers were wrong
//   weak : not mastered, under 60 points and not early. Rows without the two counts (older reports, demo data) are judged by the points alone, as before.
const SZWeak = (() => {
  const early = (y) => !y[2] && y[5] > 0 && (y[6] < 2 || y[6] / y[5] < 0.3);
  const is = (y) => !y[2] && (y[1] || 0) < 60 && !early(y);
  return { is, early };
})();
if (typeof module !== "undefined") module.exports = SZWeak; else window.SZWeak = SZWeak;
