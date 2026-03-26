import { useEffect, useState } from "react";
import { adminApi } from "@/api";
import { useAdminToast } from "@/context/AdminToastContext";
import "./ModeratorRequests.css";

export default function ModeratorRequests() {
  const { showToast } = useAdminToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [decisionById, setDecisionById] = useState({});

  async function loadPendingRequests() {
    setLoading(true);
    setError("");

    try {
      const data = await adminApi.getPending();
      setItems(Array.isArray(data?.items) ? data.items : []);
    } catch (requestError) {
      setError(requestError.message || "Не удалось загрузить список заявок модераторов.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPendingRequests();
  }, []);

  async function handleApprove(adminId) {
    try {
      await adminApi.approve(adminId);
      setDecisionById((current) => ({ ...current, [adminId]: "approved" }));
      setItems((current) => current.filter((item) => item.admin_id !== adminId));
      showToast("success", "Модератор одобрен.");
    } catch (requestError) {
      showToast("error", requestError.message || "Не удалось одобрить администратора.");
    }
  }

  async function handleReject(adminId) {
    try {
      await adminApi.decline(adminId);
      setDecisionById((current) => ({ ...current, [adminId]: "rejected" }));
      setItems((current) => current.filter((item) => item.admin_id !== adminId));
      showToast("success", "Заявка отклонена.");
    } catch (requestError) {
      showToast("error", requestError.message || "Не удалось отклонить заявку администратора.");
    }
  }

  return (
    <div className="panel moderator-panel">
      <div className="panel-title">
        <h2>Заявки модераторов</h2>
        <button
          className="ghost-button compact-button"
          onClick={loadPendingRequests}
          disabled={loading}
        >
          {loading ? "Идет загрузка..." : "Обновить список"}
        </button>
      </div>

      {error && <p className="moderator-requests-error">{error}</p>}

      {loading && <p className="subcopy" style={{ marginBottom: 14 }}>Загружаем модераторов...</p>}

      {!loading && !error && items.length === 0 && (
        <p className="subcopy">Новых заявок на модерацию сейчас нет.</p>
      )}

      <div className="moderator-requests-list">
        {items.map((item) => {
          const decision = decisionById[item.admin_id];

          return (
            <article key={item.admin_id} className="moderator-request-item">
              <div className="moderator-request-head">
                <div>
                  <h4>{item.login}</h4>
                  <p className="subcopy">ID заявки: {item.admin_id}</p>
                </div>
                <span className={`moderator-status-pill ${decision || "pending"}`}>
                  {decision === "approved"
                    ? "Одобрено"
                    : decision === "rejected"
                      ? "Отклонено"
                      : "Ожидает решения"}
                </span>
              </div>

              <div className="moderator-request-actions">
                <button
                  className="action-btn save"
                  onClick={() => handleApprove(item.admin_id)}
                  disabled={decision === "approved"}
                >
                  Одобрить
                </button>
                <button
                  className="action-btn cancel"
                  onClick={() => handleReject(item.admin_id)}
                  disabled={decision === "rejected"}
                >
                  Отклонить
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
