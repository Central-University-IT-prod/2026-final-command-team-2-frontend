import React from "react";

const iconUrl = {
  accountBalance: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/account_balance/default/24px.svg",
  localOffer: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/local_offer/default/24px.svg",
  balance: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/balance/default/24px.svg",
  sync: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/sync/default/24px.svg",
  lock: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/lock/default/24px.svg",
  barChart: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/bar_chart/default/24px.svg",
  group: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/group/default/24px.svg",
  history: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/history/default/24px.svg",
  shield: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/shield/default/24px.svg",
  priceCheck: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/price_check/default/24px.svg",
  lightbulb: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/lightbulb/default/24px.svg",
  flashOn: "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/flash_on/default/24px.svg",
};

function MaterialIcon({ className, src, alt }) {
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      width="24"
      height="24"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
    />
  );
}

export function BankIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.accountBalance} alt="Общий бюджет" />
  );
}

export function TagIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.localOffer} alt="Бюджет категории" />
  );
}

export function ScaleIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.balance} alt="Формальный контроль" />
  );
}

export function RefreshIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.sync} alt="Адаптация в реальном времени" />
  );
}

export function LockIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.lock} alt="Идемпотентность" />
  );
}

export function BarChartIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.barChart} alt="Диапазоны ставок" />
  );
}

export function GroupIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.group} alt="Аудитории и статусы" />
  );
}

export function HistoryIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.history} alt="История изменений" />
  );
}

export function ShieldIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.shield} alt="Резервный сценарий" />
  );
}

export function PriceCheckIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.priceCheck} alt="Оценка стоимости" />
  );
}

export function LightbulbIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.lightbulb} alt="Объяснимость" />
  );
}

export function FlashOnIcon({ className }) {
  return (
    <MaterialIcon className={className} src={iconUrl.flashOn} alt="Динамические ставки" />
  );
}
