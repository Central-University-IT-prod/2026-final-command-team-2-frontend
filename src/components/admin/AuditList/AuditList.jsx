import { useState, useEffect, useCallback } from "react";
import { adminApi } from "@/api";
import "./AuditList.css";

function formatDateTime(iso) {
  return new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function actionLabel(action) {
  const map = { create: "Создание", update: "Изменение", delete: "Удаление", selection: "Выбор" };
  return map[action] || action;
}

function entityTypeLabel(type) {
  const map = { category: "Категория", rule: "Правило", admin: "Администратор", client: "Клиент" };
  return map[type] || type;
}

function statusLabel(status) {
  const map = {
    active: "Активно",
    running: "Активно",
    paused: "Пауза",
    archived: "Архив",
    limited: "Ограничено",
    fallback: "Резерв",
  };
  return map[status] || status || "—";
}

function getAuditSummary(event, categories) {
  const oldStatus = event?.details?.status?.old;
  const newStatus = event?.details?.status?.new;
  const oldName = event?.details?.changes?.name?.old;
  const newName = event?.details?.changes?.name?.new;

  if (oldStatus || newStatus) {
    return `${statusLabel(oldStatus)} -> ${statusLabel(newStatus)}`;
  }

  if (oldName || newName) {
    return `${oldName || "—"} -> ${newName || "—"}`;
  }

  const matchedCategory = categories.find((category) => category.id === event?.entity_id);
  const entityLabel = matchedCategory?.name || event?.entity_id;

  return `${entityTypeLabel(event.entity_type)}: ${entityLabel}`;
}

export default function AuditList({ categories = [] }) {
  const [auditItems, setAuditItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");

  const loadAudit = useCallback(async () => {
    if (!selectedCategoryId) {
      setAuditItems([]);
      setTotal(0);
      setError("");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await adminApi.getCategoryAudit(selectedCategoryId, 50);
      setAuditItems(data.items || []);
      setTotal(data.total ?? data.items?.length ?? 0);
    } catch (requestError) {
      setAuditItems([]);
      setTotal(0);
      setError(requestError.message || "Не удалось загрузить аудит категории.");
    } finally {
      setLoading(false);
    }
  }, [selectedCategoryId]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  return (
    <div className="audit-list">
      <div className="audit-filters">
        <select
          className="audit-filter-select"
          value={selectedCategoryId}
          onChange={(e) => setSelectedCategoryId(e.target.value)}
        >
          <option value="">Выберите категорию</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <button className="action-btn edit" onClick={loadAudit} disabled={loading || !selectedCategoryId}>
          {loading ? "Загрузка..." : "Обновить"}
        </button>
      </div>

      {!selectedCategoryId && (
        <p className="subcopy">Выберите категорию для просмотра журнала аудита.</p>
      )}

      {selectedCategoryId && <p className="audit-total">Всего: {total} событий</p>}

      {error && <p className="audit-error">{error}</p>}

      {selectedCategoryId && !loading && auditItems.length === 0 && (
        <p className="subcopy">Нет событий по выбранной категории.</p>
      )}

      {auditItems.map((event) => (
        <div key={event.id} className="audit-item">
          <div className="row-between">
            <strong>{formatDateTime(event.created_at)}</strong>
          </div>
          <p className="subcopy">{getAuditSummary(event, categories)}</p>
          <p className="tiny">Автор: {event.actor}</p>
        </div>
      ))}
    </div>
  );
}
