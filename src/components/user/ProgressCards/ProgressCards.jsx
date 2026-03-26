import "./ProgressCards.css";

function formatMoney(amount) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export default function ProgressCards({ selectedItems }) {
  return (
    <div className="progress-cards">
      {selectedItems.map((item) => {
        const maxPotential = Math.max(Number(item.spendPotentialPercent) || 0, Number(item.cashback) || 0, 1);
        const cashbackPercent = Math.max(0, Number(item.cashback) || 0);
        const fillWidth = Math.min((cashbackPercent / maxPotential) * 100, 100);
        const estimatedSpend = Number(item.estimatedSpend) || 0;
        const savedMoney = Math.floor(estimatedSpend * (cashbackPercent / 100));

        return (
          <article key={item.id} className="progress-card progress-category-card">
            <div className="progress-category-head">
              <div className="progress-category-rate">
                <strong>{cashbackPercent}%</strong>
              </div>
              <div className="progress-category-copy">
                <h4>{item.name}</h4>
                <p className="subcopy">{item.subtitle}</p>
              </div>
            </div>

            <div className="progress-forecast-panel">
              <div className="row-between meta">
                <span>Прогнозируемые траты</span>
                <span>{estimatedSpend ? formatMoney(estimatedSpend) : "По мере расчёта"}</span>
              </div>
              <div className="progress-forecast-bar" aria-label={`Прогресс категории ${item.name}`}>
                <span style={{ width: `${fillWidth}%` }} />
              </div>
              <div className="progress-forecast-foot">
                <span>Сэкономленные деньги: {estimatedSpend ? formatMoney(savedMoney) : "Скоро появятся"}</span>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
