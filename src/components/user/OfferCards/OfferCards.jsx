import "./OfferCards.css";

export default function OfferCards({ offers }) {
  return (
    <div className="offer-cards">
      {offers.map((item) => (
        <article key={item.id} className="offer-card">
          <div className="offer-head">
            <div>
              <h4>
                {item.icon} {item.name}
              </h4>
              <p className="subcopy">{item.subtitle}</p>
            </div>
            <span className="rate-pill">{item.cashback}%</span>
          </div>
          <div className="row-between meta">
            <span>Propensity: {item.score.toFixed(2)}</span>
            <span>Cost index: {item.cost.toFixed(2)}</span>
          </div>
          <p className="helper">
            {item.status === "fallback"
              ? "Бюджет исчерпан, клиенту честно показывается резерв 1%."
              : `Ставка назначена в пределах ${item.rateMin}-${item.rateMax}% с учётом cost.`}
          </p>
        </article>
      ))}
    </div>
  );
}
