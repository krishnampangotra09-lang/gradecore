export const LETTER_GRADES = Object.freeze([
  { min: 90, letter: 'A' }, { min: 80, letter: 'B' },
  { min: 70, letter: 'C' }, { min: 60, letter: 'D' }, { min: 0, letter: 'F' },
]);
export function calculateAverage(grades = {}) {
  const scores = Object.values(grades).map(Number);
  return scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0;
}
export function calculateLetterGrade(score) {
  return LETTER_GRADES.find(({ min }) => Number(score) >= min).letter;
}
