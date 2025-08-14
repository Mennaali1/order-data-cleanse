// Function to normalize orderId
export const normalizeOrderId = (orderId) => {
  // Trim whitespace from both ends
  let normalized = orderId.trim();

  // Convert to uppercase
  normalized = normalized.toUpperCase();

  // Strip non-alphanumeric characters from the beginning
  normalized = normalized.replace(/^[^A-Z0-9]+/, "");

  // Strip non-alphanumeric characters from the end
  normalized = normalized.replace(/[^A-Z0-9]+$/, "");

  // Handle common patterns - if it's just letters followed by numbers, add a dash
  // e.g., "ORD001" -> "ORD-001"
  if (/^[A-Z]+\d+$/.test(normalized)) {
    const letters = normalized.match(/^[A-Z]+/)[0];
    const numbers = normalized.match(/\d+$/)[0];
    normalized = `${letters}-${numbers}`;
  }

  return normalized;
};

// Function to coerce paymentType to COD or Prepaid
export const coercePaymentType = (paymentType) => {
  if (!paymentType) return paymentType;

  const normalized = paymentType.toString().toLowerCase().trim();

  if (normalized === "cod") return "COD";
  if (normalized === "prepaid") return "Prepaid";

  return paymentType; // Return original if not recognized
};

// Function to coerce productType to lowercase canonical
export const coerceProductType = (productType) => {
  if (!productType) return productType;

  const normalized = productType.toString().toLowerCase().trim();

  // Common product types
  if (normalized === "fragile") return "fragile";
  if (normalized === "standard") return "standard";
  if (normalized === "heavy") return "heavy";
  if (normalized === "express") return "express";

  return normalized; // Return lowercase version
};

// Function to coerce weight to number
export const coerceWeight = (weight) => {
  if (weight === null || weight === undefined || weight === "") return weight;

  const num = parseFloat(weight);
  return isNaN(num) ? weight : num;
};

// Function to coerce deadline to parsed datetime
export const coerceDeadline = (deadline) => {
  if (!deadline) return deadline;

  try {
    // Handle both YYYY-MM-DD HH:MM and YYYY/MM/DD HH:MM formats
    const normalized = deadline.toString().replace(/\//g, "-");
    const date = new Date(normalized);

    if (isNaN(date.getTime())) {
      return deadline; // Return original if parsing fails
    }

    // Return in local time format instead of UTC
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  } catch (error) {
    return deadline; // Return original if parsing fails
  }
};
