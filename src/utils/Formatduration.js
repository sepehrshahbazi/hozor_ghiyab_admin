// تبدیل ثانیه به فرمت ساعت:دقیقه، مثلا 5400 => "1:30"
export const formatDuration = (totalSeconds) => {
  if (totalSeconds === undefined || totalSeconds === null || isNaN(totalSeconds)) return "—";
  const sign = totalSeconds < 0 ? "-" : "";
  const abs = Math.abs(totalSeconds);
  const hours = Math.floor(abs / 3600);
  const minutes = Math.round((abs % 3600) / 60);
  return `${sign}${hours}:${String(minutes).padStart(2, "0")}`;
};

// تبدیل ساعت اعشاری (مثلا 1.5) به فرمت ساعت:دقیقه ("1:30")
export const formatHoursDuration = (hoursDecimal) => {
  if (hoursDecimal === undefined || hoursDecimal === null || isNaN(hoursDecimal)) return "—";
  return formatDuration(hoursDecimal * 3600);
};