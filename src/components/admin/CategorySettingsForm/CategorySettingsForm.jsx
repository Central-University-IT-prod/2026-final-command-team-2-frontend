import { useEffect, useState } from "react";
import { formatMoney, getStatusLabel } from "@/utils/format";
import { useAdminToast } from "@/context/AdminToastContext";
import { adminApi, ApiError } from "@/api";
import "./CategorySettingsForm.css";

const FIELD_LABELS = {
  name: "Название",
  subtitle: "Описание",
  budget_amount: "Бюджет",
  rate_min: "Кэшбэк от",
  rate_max: "Кэшбэк до",
  min_age: "Минимальный возраст",
  max_age: "Максимальный возраст",
  gender: "Пол",
  income: "Доход",
};

const GENDER_OPTIONS = [
  { value: "", label: "Любой" },
  { value: "male", label: "Мужской" },
  { value: "female", label: "Женский" },
  { value: "other", label: "Другой" },
];

function parseApiError(error) {
  if (!(error instanceof ApiError)) return error.message || "Не удалось связаться с сервером.";

  if (error.status === 401) return "Сессия истекла. Войдите заново.";
  if (error.status === 403) return "У вас нет прав для этого действия.";
  if (error.status === 404) return "Категория не найдена.";

  if (error.status === 422 && error.fieldErrors?.length) {
    return error.fieldErrors
      .map((fe) => `${FIELD_LABELS[fe.field] || fe.field}: ${fe.issue}`)
      .join(". ");
  }

  if (error.status === 409) return "Конфликт данных. Возможно, категория уже изменена другим администратором.";

  return error.message || "Произошла ошибка. Попробуйте позже.";
}

function formatAuditDate(dateStr) {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    return d.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

function formatDetailValue(value) {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function formatAuditStatus(status) {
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

function getAuditSummary(item, fallbackCategoryName, fallbackCategoryId) {
  const oldStatus = item?.details?.status?.old;
  const newStatus = item?.details?.status?.new;
  const oldName = item?.details?.changes?.name?.old;
  const newName = item?.details?.changes?.name?.new;

  if (oldStatus || newStatus) {
    return `${formatAuditStatus(oldStatus)} -> ${formatAuditStatus(newStatus)}`;
  }

  if (oldName || newName) {
    return `${oldName || "—"} -> ${newName || "—"}`;
  }

  return `Категория: ${fallbackCategoryName || item.entity_id || fallbackCategoryId}`;
}

export default function CategorySettingsForm({
  categories,
  onUpdateCategory,
  onAddCategory,
  onReloadCategories,
  onApplyCategoryAction,
  isLoading,
  initialStatusFilter = "all",
  onStatusFilterChange,
}) {
  const { showToast } = useAdminToast();
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editError, setEditError] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    subtitle: "",
    iconPath: "",
    minAge: "",
    maxAge: "",
    gender: "",
    income: "",
    rateMin: 1,
    rateMax: 5,
    budget: 100000,
  });
  const [pendingActionById, setPendingActionById] = useState({});
  const [pendingEditId, setPendingEditId] = useState(null);
  const [auditCategory, setAuditCategory] = useState(null);
  const [auditItems, setAuditItems] = useState([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const filteredCategories = categories;
  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / pageSize));

  useEffect(() => {
    setCurrentPage((prevPage) => Math.min(prevPage, totalPages));
  }, [totalPages]);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const handleStatusFilterClick = (nextStatus) => {
    setStatusFilter(nextStatus);
    setCurrentPage(1);
    onStatusFilterChange?.(nextStatus);
    onReloadCategories?.({ status: nextStatus });
  };

  const startEdit = (category) => {
    setEditingId(category.id);
    setEditError("");
    setEditForm({
      name: category.name,
      subtitle: category.subtitle,
      iconPath: category.iconRaw || category.iconPath || "",
      minAge: category.rule?.min_age ?? "",
      maxAge: category.rule?.max_age ?? "",
      gender: category.rule?.gender ?? "",
      income: category.rule?.income ?? "",
      rateMin: category.rateMin,
      rateMax: category.rateMax,
      budget: category.budget,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
    setEditError("");
  };

  const saveEdit = async (categoryId) => {
    setPendingEditId(categoryId);

    const { ruleId, ...payload } = editForm;
    const result = await onUpdateCategory(categoryId, payload);
    showToast(result.ok ? "success" : "error", result.message);

    if (result.ok) {
      setEditingId(null);
      setEditForm({});
    }

    setPendingEditId(null);
  };

  const handleFieldChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreateFieldChange = (field, value) => {
    setCreateForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreateCategory = async () => {
    if (!createForm.name.trim() || !createForm.subtitle.trim()) {
      showToast("error", "Заполните название и описание категории.");
      return;
    }

    if (createForm.rateMin > createForm.rateMax) {
      showToast("error", "Минимальный кэшбэк не должен быть больше максимального.");
      return;
    }

    const { ruleId, ...payload } = createForm;
    const result = await onAddCategory(payload);
    showToast(result.ok ? "success" : "error", result.message);

    if (result.ok) {
      setCreateForm({
        name: "",
        subtitle: "",
        iconPath: "",
        minAge: "",
        maxAge: "",
        gender: "",
        income: "",
        rateMin: 1,
        rateMax: 5,
        budget: 100000,
      });
      setIsCreateModalOpen(false);
    }
  };

  const handleCategoryAction = async (categoryId, actionType) => {
    if (!onApplyCategoryAction) return;

    setPendingActionById((prev) => ({ ...prev, [categoryId]: actionType }));

    const result = await onApplyCategoryAction(categoryId, actionType);
    showToast(result.ok ? "success" : "error", result.message);

    setPendingActionById((prev) => {
      const next = { ...prev };
      delete next[categoryId];
      return next;
    });
  };

  const openAudit = async (category) => {
    setAuditCategory(category);
    setAuditItems([]);
    setAuditTotal(0);
    setAuditError("");
    setAuditLoading(true);

    try {
      const data = await adminApi.getCategoryAudit(category.id, 50);
      setAuditItems(Array.isArray(data?.items) ? data.items : []);
      setAuditTotal(data?.total ?? data?.items?.length ?? 0);
    } catch (error) {
      setAuditError(error.message || "Не удалось загрузить аудит категории.");
    } finally {
      setAuditLoading(false);
    }
  };
  return (
    <div className="category-settings">
      <div className="category-settings-topline">
        <div className="category-settings-toolbar">
          <button className="action-btn save" onClick={() => setIsCreateModalOpen(true)}>
            Добавить категорию
          </button>
          <button
            className="action-btn edit"
            onClick={() => onReloadCategories?.({ status: statusFilter })}
            disabled={isLoading}
          >
            {isLoading ? "Загружаем..." : "Обновить список"}
          </button>
        </div>

        <div className="status-filter-bar">
          {[
            { key: "all", label: "Все" },
            { key: "running", label: "Запущенные" },
            { key: "paused", label: "На паузе" },
            { key: "archived", label: "В архиве" },
          ].map((f) => (
            <button
              key={f.key}
              className={`status-filter-btn${statusFilter === f.key ? " active" : ""}`}
              onClick={() => handleStatusFilterClick(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {auditCategory && (
        <div className="category-modal-backdrop" onClick={() => setAuditCategory(null)}>
          <div className="category-create-card category-create-modal" onClick={(event) => event.stopPropagation()}>
            <div className="category-create-head">
              <div>
                <h4>Аудит категории</h4>
                <p>
                  Журнал изменений для категории «{auditCategory.name}».
                </p>
              </div>
              <div className="category-create-topbar">
                <button
                  type="button"
                  className="category-modal-close"
                  onClick={() => setAuditCategory(null)}
                  aria-label="Закрыть окно"
                >
                  ×
                </button>
              </div>
            </div>

            {auditLoading && <p className="subcopy">Загружаем аудит...</p>}
            {auditError && <p className="audit-error">{auditError}</p>}
            {!auditLoading && !auditError && <p className="audit-total">Всего: {auditTotal} событий</p>}
            {!auditLoading && !auditError && auditItems.length === 0 && (
              <p className="subcopy">Для этой категории пока нет событий аудита.</p>
            )}

            {!auditLoading && !auditError && auditItems.length > 0 && (
              <div className="audit-list">
                {auditItems.map((item, index) => (
                  <div key={item.id || `${item.created_at}-${index}`} className="audit-item">
                    <div className="row-between">
                      <strong>{formatAuditDate(item.created_at)}</strong>
                    </div>
                    <p className="subcopy">{getAuditSummary(item, auditCategory.name, auditCategory.id)}</p>
                    <p className="tiny">Автор: {item.actor || "system"}</p>
                    {item.details && typeof item.details === "object" && (
                      <div className="audit-details">
                        <p className="audit-details-title">Детали изменения</p>
                        {Object.entries(item.details).map(([key, value]) => (
                          <div key={key} className="audit-detail-row">
                            <span className="audit-detail-key">{key}</span>
                            <span className="audit-detail-value">{formatDetailValue(value)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {isCreateModalOpen && (
        <div className="category-modal-backdrop" onClick={() => setIsCreateModalOpen(false)}>
          <div className="category-create-card category-create-modal" onClick={(event) => event.stopPropagation()}>
            <div className="category-create-head">
              <div>
                <h4>Добавить категорию</h4>
                <p>Создайте новую категорию и сразу синхронизируйте её с панелью модератора.</p>
              </div>
              <div className="category-create-topbar">
                <button
                  type="button"
                  className="category-modal-close"
                  onClick={() => setIsCreateModalOpen(false)}
                  aria-label="Закрыть окно"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="category-create-grid">
              <label className="create-field create-field-wide">
                <span>Название</span>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(event) => handleCreateFieldChange("name", event.target.value)}
                />
              </label>
              <label className="create-field create-field-wide">
                <span>Описание</span>
                <input
                  type="text"
                  value={createForm.subtitle}
                  onChange={(event) => handleCreateFieldChange("subtitle", event.target.value)}
                />
              </label>
              <label className="create-field create-field-wide">
                <span>URL иконки</span>
                <input
                  type="url"
                  value={createForm.iconPath}
                  onChange={(event) => handleCreateFieldChange("iconPath", event.target.value)}
                />
              </label>
              <label className="create-field">
                <span>Кэшбэк от</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={createForm.rateMin}
                  onChange={(event) => handleCreateFieldChange("rateMin", Number(event.target.value))}
                />
              </label>
              <label className="create-field">
                <span>Кэшбэк до</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={createForm.rateMax}
                  onChange={(event) => handleCreateFieldChange("rateMax", Number(event.target.value))}
                />
              </label>
              <label className="create-field">
                <span>Бюджет</span>
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={createForm.budget}
                  onChange={(event) => handleCreateFieldChange("budget", Number(event.target.value))}
                />
              </label>
              <label className="create-field create-field-stack">
                <span>Мин. возраст</span>
                <input
                  type="number"
                  min="0"
                  value={createForm.minAge}
                  onChange={(event) => handleCreateFieldChange("minAge", event.target.value)}
                />
              </label>
              <label className="create-field create-field-stack">
                <span>Макс. возраст</span>
                <input
                  type="number"
                  min="0"
                  value={createForm.maxAge}
                  onChange={(event) => handleCreateFieldChange("maxAge", event.target.value)}
                />
              </label>
              <label className="create-field">
                <span>Пол</span>
                <select
                  value={createForm.gender}
                  onChange={(event) => handleCreateFieldChange("gender", event.target.value)}
                >
                  {GENDER_OPTIONS.map((option) => (
                    <option key={option.value || "any"} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="create-field">
                <span>Доход</span>
                <input
                  type="number"
                  min="0"
                  value={createForm.income}
                  onChange={(event) => handleCreateFieldChange("income", event.target.value)}
                />
              </label>
            </div>

            <div className="category-create-actions">
              <button className="action-btn save" onClick={handleCreateCategory}>
                Создать категорию
              </button>
              <button className="action-btn cancel" onClick={() => setIsCreateModalOpen(false)}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {editingId && (
        <div className="category-modal-backdrop" onClick={cancelEdit}>
          <div className="category-create-card category-create-modal" onClick={(event) => event.stopPropagation()}>
            <div className="category-create-head">
              <div>
                <h4>Редактировать категорию</h4>
              </div>
              <div className="category-create-topbar">
                <button
                  type="button"
                  className="category-modal-close"
                  onClick={cancelEdit}
                  aria-label="Закрыть окно"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="category-create-grid">
              <label className="create-field create-field-wide">
                <span>Название</span>
                <input
                  type="text"
                  value={editForm.name || ""}
                  onChange={(event) => handleFieldChange("name", event.target.value)}
                />
              </label>
              <label className="create-field create-field-wide">
                <span>Описание</span>
                <input
                  type="text"
                  value={editForm.subtitle || ""}
                  onChange={(event) => handleFieldChange("subtitle", event.target.value)}
                />
              </label>
              <label className="create-field">
                <span>Кэшбэк от</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={editForm.rateMin ?? 0}
                  onChange={(event) => handleFieldChange("rateMin", Number(event.target.value))}
                />
              </label>
              <label className="create-field">
                <span>Кэшбэк до</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={editForm.rateMax ?? 0}
                  onChange={(event) => handleFieldChange("rateMax", Number(event.target.value))}
                />
              </label>
              <label className="create-field">
                <span>Бюджет</span>
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={editForm.budget ?? 0}
                  onChange={(event) => handleFieldChange("budget", Number(event.target.value))}
                />
              </label>
              <label className="create-field create-field-wide">
                <span>URL иконки</span>
                <input
                  type="url"
                  value={editForm.iconPath || ""}
                  onChange={(event) => handleFieldChange("iconPath", event.target.value)}
                />
              </label>
              <label className="create-field create-field-stack">
                <span>Мин. возраст</span>
                <input
                  type="number"
                  min="0"
                  value={editForm.minAge ?? ""}
                  onChange={(event) => handleFieldChange("minAge", event.target.value)}
                />
              </label>
              <label className="create-field create-field-stack">
                <span>Макс. возраст</span>
                <input
                  type="number"
                  min="0"
                  value={editForm.maxAge ?? ""}
                  onChange={(event) => handleFieldChange("maxAge", event.target.value)}
                />
              </label>
              <label className="create-field">
                <span>Пол</span>
                <select
                  value={editForm.gender || ""}
                  onChange={(event) => handleFieldChange("gender", event.target.value)}
                >
                  {GENDER_OPTIONS.map((option) => (
                    <option key={option.value || "any"} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="create-field">
                <span>Доход</span>
                <input
                  type="number"
                  min="0"
                  value={editForm.income ?? ""}
                  onChange={(event) => handleFieldChange("income", event.target.value)}
                />
              </label>
            </div>

            <div className="category-create-actions">
              <button
                className="action-btn save"
                onClick={() => saveEdit(editingId)}
                disabled={pendingEditId === editingId}
              >
                {pendingEditId === editingId ? "Сохраняем..." : "Сохранить"}
              </button>
              <button className="action-btn cancel" onClick={cancelEdit}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="category-settings-header">
        <div className="col-icon"></div>
        <div className="col-name">Категория</div>
        <div className="col-rate">Ставка</div>
        <div className="col-budget">Бюджет</div>
        <div className="col-status">Статус</div>
        <div className="col-actions"></div>
      </div>

      {(() => {
        const startIdx = (currentPage - 1) * pageSize;
        const paginated = filteredCategories.slice(startIdx, startIdx + pageSize);

        const getPageNumbers = () => {
          const maxVisible = Math.min(7, totalPages);
          let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
          let end = start + maxVisible - 1;
          if (end > totalPages) {
            end = totalPages;
            start = Math.max(1, end - maxVisible + 1);
          }
          const pages = [];
          for (let i = start; i <= end; i++) pages.push(i);
          return pages;
        };

        return (
          <>
      {paginated.map((cat) => (
        <div key={cat.id} className="category-row">
          <div className="col-icon">
            <span className="icon-chip">
              {cat.iconSymbol ? (
                <span className="material-symbols-outlined icon-chip-symbol">{cat.iconSymbol}</span>
              ) : cat.iconPath ? (
                <img src={cat.iconPath} alt="" className="icon-chip-image" />
              ) : (
                cat.icon
              )}
            </span>
          </div>

          <div className="col-name">
            <strong>{cat.name}</strong>
            <span className="subcopy">{cat.subtitle}</span>
          </div>

          <div className="col-rate">
            {cat.rateMin}% - {cat.rateMax}%
          </div>

          <div className="col-budget">
            <div className="budget-text">
              <span className="budget-value">{formatMoney(cat.budget)}</span>
            </div>
          </div>

          <div className="col-status">
            <span className={`status-pill ${cat.status}`}>
              {getStatusLabel(cat.status)}
            </span>
          </div>

          <div className="col-actions">
            <div className="category-action-stack">
              <button className="action-btn icon-btn audit" onClick={() => openAudit(cat)} data-tooltip="Аудит" aria-label="Аудит">
                <span className="material-symbols-outlined">policy</span>
              </button>
              <button
                className="action-btn icon-btn run"
                onClick={() => handleCategoryAction(cat.id, "run")}
                disabled={
                  pendingActionById[cat.id] === "run" ||
                  cat.status === "active" ||
                  cat.status === "running" ||
                  cat.status === "archived"
                }
                data-tooltip="Запустить"
                aria-label="Запустить"
              >
                <span className="material-symbols-outlined">play_arrow</span>
              </button>
              <button
                className="action-btn icon-btn pause"
                onClick={() => handleCategoryAction(cat.id, "pause")}
                disabled={pendingActionById[cat.id] === "pause" || cat.status === "paused" || cat.status === "archived"}
                data-tooltip="Пауза"
                aria-label="Пауза"
              >
                <span className="material-symbols-outlined">pause</span>
              </button>
              <button
                className="action-btn icon-btn archive"
                onClick={() => handleCategoryAction(cat.id, "archive")}
                disabled={pendingActionById[cat.id] === "archive" || cat.status === "archived"}
                data-tooltip="В архив"
                aria-label="В архив"
              >
                <span className="material-symbols-outlined">inventory_2</span>
              </button>
            </div>
            <button className="action-btn edit action-btn-edit-inline" onClick={() => startEdit(cat)} disabled={cat.status === "archived"}>
              Редактировать
            </button>
          </div>
        </div>
      ))}

      {paginated.length === 0 && (
        <div className="category-row category-row-empty">
          <div className="col-icon"></div>
          <div className="col-name">
            <strong>Пока здесь ничего нет</strong>
          </div>
          <div className="col-rate"></div>
          <div className="col-budget"></div>
          <div className="col-status"></div>
          <div className="col-actions"></div>
        </div>
      )}

      {filteredCategories.length > 0 && (
        <div className="pagination-bar">
          <div className="pagination-size">
            <span className="pagination-size-label">На странице:</span>
            {[5, 10, 20].map((size) => (
              <button
                key={size}
                className={`pagination-btn${pageSize === size ? " active" : ""}`}
                onClick={() => { setPageSize(size); setCurrentPage(1); }}
              >
                {size}
              </button>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn pagination-arrow"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                &lsaquo;
              </button>
              {getPageNumbers().map((p) => (
                <button
                  key={p}
                  className={`pagination-btn${currentPage === p ? " active" : ""}`}
                  onClick={() => setCurrentPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className="pagination-btn pagination-arrow"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                &rsaquo;
              </button>
            </div>
          )}
        </div>
      )}
          </>
        );
      })()}
    </div>
  );
}
