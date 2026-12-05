export interface RankableLawyer {
  id: string;
  ratingAvg: number;
  reviewsCount: number;
  specialization: string[];
  specializationKk?: string[];
  wonCasesByCategory: Record<string, number>;
  reviewTexts: Array<{text: string; caseCategory: string}>;
}

export function computeLawyerRecommendationScore(
  lawyer: RankableLawyer,
  situationCategory?: string,
  situationText?: string
): number {
  const ratingWeight = lawyer.ratingAvg * 20;
  let categoryWeight = 0;
  let reviewWeight = 0;

  const normalizedCategory = (situationCategory || '').toLowerCase().trim();
  const normalizedQuery = (situationText || '').toLowerCase().trim();
  const keywords = normalizedQuery
    .split(/[\s,.;:!?]+/)
    .filter((w) => w.length >= 4);

  if (normalizedCategory) {
    const allSpecs = [...lawyer.specialization, ...(lawyer.specializationKk || [])];
    const hasSpec = allSpecs.some(
      (s) => s.toLowerCase().includes(normalizedCategory) || normalizedCategory.includes(s.toLowerCase())
    );
    if (hasSpec) categoryWeight += 25;

    for (const [cat, wins] of Object.entries(lawyer.wonCasesByCategory)) {
      if (cat.toLowerCase().includes(normalizedCategory) || normalizedCategory.includes(cat.toLowerCase())) {
        categoryWeight += Math.min(wins * 8, 24);
      }
    }
  }

  for (const rev of lawyer.reviewTexts) {
    const revCat = rev.caseCategory.toLowerCase();
    const revTxt = rev.text.toLowerCase();
    if (normalizedCategory && (revCat.includes(normalizedCategory) || revTxt.includes(normalizedCategory))) {
      reviewWeight += 10;
    }
    for (const kw of keywords) {
      if (revTxt.includes(kw) || revCat.includes(kw)) {
        reviewWeight += 4;
      }
    }
  }

  // Cap review boost so rating and verified category competence remain balanced
  const cappedReviewWeight = Math.min(reviewWeight, 25);
  const reviewsVolumeBonus = Math.min(lawyer.reviewsCount * 1.5, 10);

  return Math.round((ratingWeight + categoryWeight + cappedReviewWeight + reviewsVolumeBonus) * 10) / 10;
}

export function rankLawyers<T extends RankableLawyer>(
  lawyers: T[],
  situationCategory?: string,
  situationText?: string
): Array<T & {recommendationScore: number}> {
  return lawyers
    .map((lawyer) => ({
      ...lawyer,
      recommendationScore: computeLawyerRecommendationScore(lawyer, situationCategory, situationText),
    }))
    .sort((a, b) => b.recommendationScore - a.recommendationScore);
}
