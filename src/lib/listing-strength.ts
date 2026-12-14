/*
  How complete a listing is, out of 100, with the next things to fix.
  Photos matter most: homes with good photos get far more enquiries.
*/
export type StrengthInput = { photos: number; description: string; features: string[]; isLand?: boolean };

export function listingStrength({ photos, description, features, isLand = false }: StrengthInput) {
  const tips: string[] = [];
  const targetPhotos = isLand ? 3 : 6;

  // Core details are required by the form, so they always count.
  let score = 20;

  const photoScore = Math.round((Math.min(photos, targetPhotos) / targetPhotos) * 45);
  score += photoScore;
  if (photos < targetPhotos) {
    const missing = targetPhotos - photos;
    tips.push(`Add ${missing} more ${missing === 1 ? "photo" : "photos"}${photos === 0 ? ", starting with the front of the property" : ""}.`);
  }

  const length = description.trim().length;
  if (length >= 200) score += 25;
  else if (length > 0) {
    score += 10;
    tips.push("Write a longer description: the street, the rooms, what makes it special.");
  } else tips.push("Add a description so buyers know what makes this home special.");

  const featureScore = Math.min(features.length, 4) * 2.5;
  score += featureScore;
  if (features.length < 4) tips.push(`List ${4 - features.length} more features, like BQ, borehole or 24 hour power.`);

  return { score: Math.min(100, Math.round(score)), tips };
}
