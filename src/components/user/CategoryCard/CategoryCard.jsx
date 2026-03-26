import { formatMoney, getStatusLabel, percentSpent, remaining } from "@/utils/format";
import "./CategoryCard.css";

export default function CategoryCard({ item }) {
  const warn = percentSpent(item) > 88 || item.status !== "active";

  return (
    <article className={`category-card ${warn ? "warning" : ""}`}>
      <div className="category-head">
        <div className="row-between">
          <div className="icon-chip">
            {item.iconSymbol ? (
              <span className="material-symbols-outlined icon-chip-symbol">{item.iconSymbol}</span>
            ) : item.iconPath ? (
              <img src={item.iconPath} alt="" className="icon-chip-image" />
            ) : (
              item.icon
            )}
          </div>
          <div>
            <h4>{item.name}</h4>
            <p className="subcopy">{item.subtitle}</p>
          </div>
        </div>
        <span className={`status-pill ${item.status === "active" ? "success" : "danger"}`}>
          {getStatusLabel(item.status)}
        </span>
      </div>
      <div className="row-between meta">
        <span>
          Ставка: {item.rateMin}% - {item.rateMax}%
        </span>
        <span>Аудитория: {item.audience}</span>
      </div>
      <div className="bar">
        <span style={{ width: `${percentSpent(item)}%` }} />
      </div>
      <div className="row-between meta">
        <span>Бюджет: {formatMoney(item.budget)}</span>
        <span>Остаток: {formatMoney(remaining(item))}</span>
      </div>
      <p className="helper">История: {item.history}</p>
    </article>
  );
}
