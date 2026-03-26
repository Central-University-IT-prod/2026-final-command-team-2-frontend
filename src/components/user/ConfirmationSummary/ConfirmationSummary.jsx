import "./ConfirmationSummary.css";

export default function ConfirmationSummary({ selectedItems, confirmed }) {
  return (
    <div className="summary-box">
      {selectedItems.map((item) => (
        <div key={item.id} className="summary-row">
          <span>
            {item.icon} {item.name}
          </span>
          <b>{item.expectedRate}% cashback</b>
        </div>
      ))}
      <div className="summary-row">
        <span>Резерв на остальные траты</span>
        <b>1%</b>
      </div>
      <div className="summary-row">
        <span>Ожидаемая ценность оффера</span>
        <b>до {selectedItems.reduce((sum, item) => sum + item.expectedRate, 0)}%</b>
      </div>
      <div className="summary-row">
        <span>Статус</span>
        <b>{confirmed ? "Подтверждено" : "Ожидает подтверждения"}</b>
      </div>
    </div>
  );
}
