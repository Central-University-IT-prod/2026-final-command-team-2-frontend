import "./SlotRow.css";

export default function SlotRow({ selectedItems, maxSlots = 5 }) {
  return (
    <div className="slot-row">
      {Array.from({ length: maxSlots }, (_, index) => {
        const item = selectedItems[index];
        return item ? (
          <div key={item.id} className="slot">
            <span className="slot-label">Слот {index + 1}</span>
            <div className="slot-content">
              <h4>{item.name}</h4>
              <p>{item.subtitle}</p>
            </div>
            <strong>{item.expectedRate}%</strong>
          </div>
        ) : (
          <div key={`empty-${index}`} className="slot empty">
            <span className="slot-label">Слот {index + 1}</span>
            <h4>Свободный слот</h4>
            <p>Добавьте категорию в пакет</p>
          </div>
        );
      })}
    </div>
  );
}
