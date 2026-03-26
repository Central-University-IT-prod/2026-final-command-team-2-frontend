import "./DraftSelector.css";

export default function DraftSelector({ categories, selectedIds, onToggle, maxSelections = 5 }) {
  const featuredBadgeById = (() => {
    const result = {};
    const usedBadges = new Set();
    let featuredCount = 0;

    for (const item of categories) {
      if (!item.reasonBadge || featuredCount >= 3 || usedBadges.has(item.reasonBadge)) {
        continue;
      }

      result[item.id] = item.reasonBadge;
      usedBadges.add(item.reasonBadge);
      featuredCount += 1;
    }

    if (featuredCount < 3) {
      for (const item of categories) {
        if (!item.reasonBadge || featuredCount >= 3 || result[item.id]) {
          continue;
        }

        result[item.id] = item.reasonBadge;
        featuredCount += 1;
      }
    }

    return result;
  })();

  return (
    <div className="draft-grid">
      {categories.map((item) => {
        const selected = selectedIds.includes(item.id);
        const disabled = selectedIds.length >= maxSelections && !selected;
        const featuredBadge = featuredBadgeById[item.id];

        return (
          <article key={item.id} className={`draft-card ${selected ? "selected" : ""} ${disabled ? "disabled" : ""}`}>
            {featuredBadge && <span className="draft-corner-badge">{featuredBadge}</span>}
            <div className="draft-icon-chip" aria-hidden="true">
              {item.iconSymbol ? (
                <span className="material-symbols-outlined draft-icon-symbol">{item.iconSymbol}</span>
              ) : item.iconPath ? (
                <img src={item.iconPath} alt="" className="draft-icon-image" />
              ) : (
                item.icon || "✨"
              )}
            </div>
            <div className="draft-copy">
              <h4>{item.name}</h4>
              <p className="subcopy">{item.subtitle}</p>
            </div>

            <div className="draft-main-metrics single-metric">
              <strong>{item.expectedRate}%</strong>
            </div>

            <button
              type="button"
              className="draft-add-button"
              onClick={() => onToggle(item.id)}
              disabled={disabled}
            >
              {selected ? "Убрать" : "Добавить в пакет"}
            </button>
          </article>
        );
      })}
    </div>
  );
}
