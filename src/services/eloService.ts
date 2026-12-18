export interface EloResult {
  newRatingA: number;
  newRatingB: number;
  deltaA: number;
  deltaB: number;
}

/**
 * Standard ELO update for a decisive 1v1 match (`winnerIndex` is 0 for A, 1 for B).
 */
export function calculateElo(
  ratingA: number,
  ratingB: number,
  winnerIndex: 0 | 1,
  kFactor = 32
): EloResult {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  const expectedB = 1 - expectedA;

  const scoreA = winnerIndex === 0 ? 1 : 0;
  const scoreB = winnerIndex === 1 ? 1 : 0;

  const deltaA = Math.round(kFactor * (scoreA - expectedA));
  const deltaB = Math.round(kFactor * (scoreB - expectedB));

  return {
    newRatingA: Math.max(100, ratingA + deltaA),
    newRatingB: Math.max(100, ratingB + deltaB),
    deltaA,
    deltaB,
  };
}
