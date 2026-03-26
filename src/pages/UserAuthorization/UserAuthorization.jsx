import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components";
import { userApi } from "@/api";
import "./UserAuthorization.css";

function clearStoredUserData() {
  const keysToRemove = ["user_id", "tword_game_id"];

  keysToRemove.forEach((key) => localStorage.removeItem(key));

  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith("user_progress_state:")) {
      localStorage.removeItem(key);
    }
  });
}

export default function UserAuthorization() {
  const navigate = useNavigate();
  const [userId, setUserId] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [success, setSuccess] = React.useState("");

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  function handleUserIdChange(event) {
    const nextUserId = event.target.value;
    const trimmedNextUserId = nextUserId.trim();
    const storedUserId = (localStorage.getItem("user_id") || "").trim();

    if (trimmedNextUserId && storedUserId && trimmedNextUserId !== storedUserId) {
      clearStoredUserData();
    }

    setUserId(nextUserId);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const trimmedUserId = userId.trim();

      if (!trimmedUserId) {
        throw new Error("Введите ID пользователя.");
      }

      if (!/^\d+$/.test(trimmedUserId)) {
        throw new Error("ID пользователя должен состоять только из цифр.");
      }

      const data = await userApi.auth(trimmedUserId);

      if (!data?.token) {
        throw new Error("Что-то пошло не так. Попробуйте ещё раз чуть позже.");
      }

      localStorage.setItem("user_id", String(data.user_id));
      localStorage.setItem("user_token", data.token);
      setSuccess("Пользователь найден. Открываем клиентский путь.");
      navigate("/user");
    } catch (requestError) {
      if (requestError.status === 404) {
        setError("Пользователь с таким ID не найден.");
      } else if (requestError.status >= 500) {
        setError("Сервис проверки пользователя временно недоступен. Попробуйте ещё раз чуть позже.");
      } else {
        setError(requestError.message || "Не удалось проверить пользователя.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="shell user-auth-shell">
      <Header
        variant="page"
        centerContent={<span className="header-mode">Вход пользователя</span>}
        rightContent={
          <Link to="/" className="header-button header-button--ghost">
            На главную
          </Link>
        }
      />

      <section className="user-auth-layout">
        <form className="user-auth-card" onSubmit={handleSubmit}>
          <div className="user-auth-card-head">
            <h2>Проверка пользователя</h2>
            <span className="user-auth-badge">T-Cash</span>
          </div>

          <div className="user-auth-card-intro">
            <p>Введите ID, чтобы быстро открыть персональный пакет кэшбэка.</p>
          </div>

          <label className="user-auth-field">
            <span>User ID</span>
            <input
              type="text"
              value={userId}
              onChange={handleUserIdChange}
              placeholder="Введите числовой ID"
              inputMode="numeric"
            />
          </label>

          {error && <p className="user-auth-message user-auth-message--error">{error}</p>}
          {success && <p className="user-auth-message user-auth-message--success">{success}</p>}

          <button type="submit" className="user-auth-submit" disabled={isSubmitting}>
            {isSubmitting ? "Проверяем..." : "Продолжить"}
          </button>
        </form>
      </section>
    </div>
  );
}
