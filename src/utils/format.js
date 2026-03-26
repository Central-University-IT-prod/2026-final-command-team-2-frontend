export function formatMoney(value) {
  return `${new Intl.NumberFormat("ru-RU").format(value)} ₽`;
}

export const formatNumber = formatMoney;

export function percentSpent(item) {
  return Math.min(100, Math.round((item.spent / item.budget) * 100));
}

export function remaining(item) {
  return Math.max(0, item.budget - item.spent);
}

export function getStatusLabel(status) {
  const labels = {
    fallback: "Исчерпано",
    archived: "В архиве",
    limited: "Лимит близко",
    paused: "На паузе",
    active: "Активно",
    running: "Активно",
  };
  return labels[status] || "Активно";
}
