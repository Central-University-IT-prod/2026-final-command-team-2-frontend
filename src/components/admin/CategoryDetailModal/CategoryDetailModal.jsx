import { useState, useEffect } from "react";
import { formatMoney, getStatusLabel } from "@/utils/format";
import { adminApi } from "@/api";
import "./CategoryDetailModal.css";

const GENDER_LABELS = { male: "Мужской", female: "Женский", other: "Другой" };

function formatDateTime(iso) {
  return new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function fieldLabel(field) {
  const map = {
    name: "Название",
    subtitle: "Описание",
    budget_amount: "Бюджет",
    rate_min: "Кэшбэк мин.",
    rate_max: "Кэшбэк макс.",
    rule_id: "Правило",
  };
  return map[field] || field;
}

function formatValue(val) {
  if (val === null || val === undefined) return "—";
  return String(val);
}

export default function CategoryDetailModal({ category, onClose, onStartEdit, onStatusChange }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [ruleFormOpen, setRuleFormOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({ minAge: "", maxAge: "", gender: "", income: "" });
  const [ruleLoading, setRuleLoading] = useState(false);
  const [ruleMessage, setRuleMessage] = useState("");
  const [ruleMessageType, setRuleMessageType] = useState("");
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusMessageType, setStatusMessageType] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadDetail() {
      const token = localStorage.getItem("admin_token");
      if (!token) {
        setDetail(category);
        setLoading(false);
        return;
      }

      try {
        const data = await adminApi.getCategory(category.id);
        if (!cancelled) {
          setDetail({
            ...category,
            rule: data.rule || category.rule,
            history: data.history || category.history,
            budget: data.budget?.amount ?? category.budget,
            rateMin: data.rate?.min ?? category.rateMin,
            rateMax: data.rate?.max ?? category.rateMax,
            name: data.name || category.name,
            subtitle: data.subtitle || category.subtitle,
            status: data.status || category.status,
          });
        }
      } catch {
        if (!cancelled) setDetail(category);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadDetail();
    return () => { cancelled = true; };
  }, [category]);

  const handleCreateRule = async () => {
    setRuleLoading(true);
    setRuleMessage("");

    const body = {};
    if (ruleForm.minAge !== "") body.min_age = Number(ruleForm.minAge);
    if (ruleForm.maxAge !== "") body.max_age = Number(ruleForm.maxAge);
    if (ruleForm.gender) body.gender = ruleForm.gender;
    if (ruleForm.income !== "") body.income = Number(ruleForm.income);

    try {
      const data = await adminApi.createRule(category.id, body);
      setDetail((prev) => ({
        ...prev,
        rule: data,
      }));
      setRuleMessage(`Правило ${data.rule_id} создано и привязано.`);
      setRuleMessageType("success");
      setRuleFormOpen(false);
    } catch (err) {
      setRuleMessage(err.message || "Не удалось связаться с сервером.");
      setRuleMessageType("error");
    } finally {
      setRuleLoading(false);
    }
  };

  const handleStatusChange = async (action) => {
    if (action === "archive" && !window.confirm("Вы уверены, что хотите архивировать категорию?")) {
      return;
    }

    setStatusLoading(true);
    setStatusMessage("");

    try {
      let data;
      if (action === "run") {
        data = await adminApi.runCategory(category.id);
      } else if (action === "pause") {
        data = await adminApi.pauseCategory(category.id);
      } else if (action === "archive") {
        data = await adminApi.archiveCategory(category.id);
      }

      const newStatus = data?.status || action === "run" ? "running" : action === "pause" ? "paused" : "archived";
      setDetail((prev) => ({ ...prev, status: newStatus }));
      setStatusMessage(action === "run" ? "Категория запущена." : action === "pause" ? "Категория на паузе." : "Категория в архиве.");
      setStatusMessageType("success");

      if (onStatusChange) {
        onStatusChange(category.id, newStatus);
      }
    } catch (err) {
      setStatusMessage(err.message || "Не удалось изменить статус.");
      setStatusMessageType("error");
    } finally {
      setStatusLoading(false);
    }
  };

  const d = detail || category;
  const rule = d.rule;
  const history = Array.isArray(d.history) ? d.history : [];

  return (
    <div className="category-modal-backdrop" onClick={onClose}>
      <div className="detail-modal category-create-modal" onClick={(e) => e.stopPropagation()}>
        {loading ? (
          <div className="detail-loading">Загрузка...</div>
        ) : (
          <>
            <div className="detail-head">
              <div className="detail-head-info">
                <span className="icon-chip detail-icon">{d.icon}</span>
                <div>
                  <h3 className="detail-title">{d.name}</h3>
                  <p className="detail-subtitle">{d.subtitle}</p>
                </div>
              </div>
              <div className="detail-head-actions">
                <span className={`status-pill ${d.status}`}>{getStatusLabel(d.status)}</span>
                <button
                  type="button"
                  className="category-modal-close"
                  onClick={onClose}
                  aria-label="Закрыть"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="detail-section">
              <h4>Бюджет и ставки</h4>
              <div className="detail-grid">
                <div className="detail-field">
                  <span className="detail-label">Бюджет</span>
                  <span className="detail-value">{formatMoney(d.budget)}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-label">Израсходовано</span>
                  <span className="detail-value">{formatMoney(d.spent)}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-label">Кэшбэк</span>
                  <span className="detail-value">{d.rateMin}% – {d.rateMax}%</span>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <h4>Правило отбора</h4>
              {rule ? (
                <div className="detail-grid">
                  <div className="detail-field">
                    <span className="detail-label">ID правила</span>
                    <span className="detail-value detail-mono">{rule.rule_id}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-label">Возраст</span>
                    <span className="detail-value">
                      {rule.min_age != null || rule.max_age != null
                        ? `${rule.min_age ?? "—"} – ${rule.max_age ?? "—"} лет`
                        : "Без ограничений"}
                    </span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-label">Пол</span>
                    <span className="detail-value">
                      {rule.gender ? GENDER_LABELS[rule.gender] || rule.gender : "Любой"}
                    </span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-label">Доход</span>
                    <span className="detail-value">
                      {rule.income != null ? `от ${rule.income.toLocaleString("ru-RU")} ₽` : "Без ограничений"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="subcopy">Правило не привязано.</p>
              )}

              <button
                className="action-btn edit detail-rule-toggle"
                onClick={() => setRuleFormOpen((v) => !v)}
              >
                {ruleFormOpen ? "Скрыть" : "Создать новое правило"}
              </button>

              {ruleFormOpen && (
                <div className="detail-rule-form">
                  <div className="detail-grid">
                    <label className="create-field">
                      <span>Возраст от</span>
                      <input
                        type="number"
                        min="0"
                        value={ruleForm.minAge}
                        onChange={(e) => setRuleForm((f) => ({ ...f, minAge: e.target.value }))}
                        placeholder="—"
                      />
                    </label>
                    <label className="create-field">
                      <span>Возраст до</span>
                      <input
                        type="number"
                        min="0"
                        value={ruleForm.maxAge}
                        onChange={(e) => setRuleForm((f) => ({ ...f, maxAge: e.target.value }))}
                        placeholder="—"
                      />
                    </label>
                    <label className="create-field">
                      <span>Пол</span>
                      <select
                        value={ruleForm.gender}
                        onChange={(e) => setRuleForm((f) => ({ ...f, gender: e.target.value }))}
                      >
                        <option value="">Не указан</option>
                        <option value="male">Мужской</option>
                        <option value="female">Женский</option>
                        <option value="other">Другой</option>
                      </select>
                    </label>
                    <label className="create-field">
                      <span>Доход от, ₽</span>
                      <input
                        type="number"
                        min="0"
                        step="5000"
                        value={ruleForm.income}
                        onChange={(e) => setRuleForm((f) => ({ ...f, income: e.target.value }))}
                        placeholder="—"
                      />
                    </label>
                  </div>
                  <div className="detail-rule-actions">
                    <button
                      className="action-btn save"
                      onClick={handleCreateRule}
                      disabled={ruleLoading}
                    >
                      {ruleLoading ? "Создаём..." : "Создать и привязать"}
                    </button>
                  </div>
                </div>
              )}

              {ruleMessage && (
                <p className={`settings-message settings-message--${ruleMessageType}`}>
                  {ruleMessage}
                </p>
              )}
            </div>

            <div className="detail-section">
              <button
                className="detail-history-toggle"
                onClick={() => setHistoryOpen((v) => !v)}
              >
                <h4>История изменений</h4>
                <span className="detail-toggle-arrow">{historyOpen ? "▴" : "▾"}</span>
                <span className="detail-history-count">{history.length}</span>
              </button>

              {historyOpen && (
                <div className="detail-history-list">
                  {history.length === 0 ? (
                    <p className="subcopy">Нет записей об изменениях.</p>
                  ) : (
                    history.map((item, idx) => (
                      <div key={idx} className="detail-history-item">
                        <div className="row-between">
                          <strong>{fieldLabel(item.field)}</strong>
                          <span className="tiny">{formatDateTime(item.changed_at)}</span>
                        </div>
                        <p className="subcopy">
                          {formatValue(item.old_value)} → {formatValue(item.new_value)}
                        </p>
                        <p className="tiny">Автор: {item.changed_by}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="detail-section">
              <h4>Управление статусом</h4>
              <div className="detail-status-actions">
                {d.status !== "running" && d.status !== "active" && (
                  <button
                    className="action-btn save"
                    onClick={() => handleStatusChange("run")}
                    disabled={statusLoading}
                  >
                    {statusLoading ? "..." : "Запустить"}
                  </button>
                )}
                {d.status !== "paused" && d.status !== "limited" && d.status !== "archived" && d.status !== "fallback" && (
                  <button
                    className="action-btn edit"
                    onClick={() => handleStatusChange("pause")}
                    disabled={statusLoading}
                  >
                    {statusLoading ? "..." : "На паузу"}
                  </button>
                )}
                {d.status !== "archived" && d.status !== "fallback" && (
                  <button
                    className="action-btn cancel"
                    onClick={() => handleStatusChange("archive")}
                    disabled={statusLoading}
                  >
                    {statusLoading ? "..." : "В архив"}
                  </button>
                )}
              </div>
              {statusMessage && (
                <p className={`settings-message settings-message--${statusMessageType}`}>
                  {statusMessage}
                </p>
              )}
            </div>

            <div className="detail-footer">
              {onStartEdit && (
                <button
                  className="action-btn save"
                  onClick={() => {
                    onStartEdit(d);
                    onClose();
                  }}
                >
                  Редактировать
                </button>
              )}
              <button className="action-btn cancel" onClick={onClose}>
                Закрыть
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
