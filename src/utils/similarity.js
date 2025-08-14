// Function to calculate string similarity (simple edit distance)
export const calculateSimilarity = (str1, str2) => {
  if (!str1 || !str2) return 0;

  const s1 = str1.toLowerCase().replace(/[^a-z0-9]/g, "");
  const s2 = str2.toLowerCase().replace(/[^a-z0-9]/g, "");

  if (s1 === s2) return 1;

  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;

  if (longer.length === 0) return 1;

  // Simple similarity based on common characters
  let common = 0;
  for (let i = 0; i < shorter.length; i++) {
    if (longer.includes(shorter[i])) {
      common++;
    }
  }

  return common / longer.length;
};

// Function to check if addresses are similar
export const areAddressesSimilar = (addr1, addr2, threshold = 0.7) => {
  if (!addr1 || !addr2) return false;

  const similarity = calculateSimilarity(addr1, addr2);
  return similarity >= threshold;
};

// Function to prefer non-empty fields
export const preferNonEmpty = (value1, value2) => {
  if (!value1 && value2) return value2;
  if (value1 && !value2) return value1;
  if (!value1 && !value2) return value1;
  return value1; // If both have values, prefer the first
};
