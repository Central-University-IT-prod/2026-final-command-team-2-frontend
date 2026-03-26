import { formatNumber } from "@/utils/format";
import "./BudgetHero.css";

export default function BudgetHero({ globalBudget, globalSpent }) {
  return (
    <section className="hero">
      <p className="eyebrow">Cashback Control Platform</p>
      <div className="hero-title-row">
        <h1 className="hero-title">
          Прозрачный кэшбэк, который нравится клиенту и держит cost под контролем
        </h1>
        <div className="hero-side">
          <div className="score-card">
            <span>Общий бюджет месяца</span>
            <strong>{formatNumber(globalBudget)}</strong>
            <small>
              Использовано: <b>{formatNumber(globalSpent)}</b>
            </small>
          </div>
          <div className="score-card muted">
            <span>Резервный сценарий</span>
            <strong>1% на все покупки</strong>
            <small>Автоматически включается при исчерпании категории</small>
          </div>
        </div>
      </div>
      <p className="hero-copy">
        Демо показывает, как банк управляет категориями, считает персональные офферы,
        объясняет ограничения по бюджетам и даёт клиенту понятную выгоду.
      </p>
    </section>
  );
}
