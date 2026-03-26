export const signals = [
  { label: "Прогноз оборота", value: "+18%", note: "На основе прошлых чеков и сезонности." },
  { label: "Склонность к категории", value: "0.92", note: "Рестораны и travel выше медианы." },
  { label: "Ожидаемый cost", value: "6.4%", note: "Ограничен бюджетом и max rate категории." },
  { label: "Риск overspend", value: "низкий", note: "Оффер собран в доступных лимитах." },
];

export const userScreens = [
  { id: "offer", label: "Персональное предложение" },
  { id: "mechanic", label: "Механика выбора" },
  { id: "confirm", label: "Подтверждение" },
  { id: "progress", label: "Прогресс" },
];
