export const formatEdiDate = (dateStr) => {
  if (!dateStr) return "";

  let year, month, day;

  // Handle both 6-digit (YYMMDD) and 8-digit (YYYYMMDD) formats
  if (dateStr.length === 6) {
    year = parseInt(dateStr.slice(0, 2), 10);
    // Convert to full year (EDI standard: 00-49 → 2000s, 50-99 → 1900s)
    year = year < 50 ? 2000 + year : 1900 + year;
    month = parseInt(dateStr.slice(2, 4), 10) - 1;
    day = parseInt(dateStr.slice(4, 6), 10);
  } else if (dateStr.length === 8) {
    year = parseInt(dateStr.slice(0, 4), 10);
    month = parseInt(dateStr.slice(4, 6), 10) - 1;
    day = parseInt(dateStr.slice(6, 8), 10);
  } else {
    return dateStr; // if not a valid date string
  }

  const date = new Date(year, month, day);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};
