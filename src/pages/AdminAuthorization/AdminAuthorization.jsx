import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components";
import { Notification } from "@/components/common";
import { adminApi, ApiError } from "@/api";
import "./AdminAuthorization.css";

const MIN_LENGTH = 4;
const MAX_LENGTH = 40;

function extractErrorMessage(error) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Неверный логин или пароль.";
    }
    if (error.fieldErrors?.length) {
      return "Проверьте правильность введённых данных.";
    }
    return error.message;
  }
  return error.message || "Что-то пошло не так. Попробуйте позже.";
}

function validateCredentials(login, password) {
  if (!login || !password) return "Заполните все поля.";
  if (login.length < MIN_LENGTH) return `Логин должен быть не менее ${MIN_LENGTH} символов.`;
  if (login.length > MAX_LENGTH) return `Логин должен быть не более ${MAX_LENGTH} символов.`;
  if (password.length < MIN_LENGTH) return `Пароль должен быть не менее ${MIN_LENGTH} символов.`;
  if (password.length > MAX_LENGTH) return `Пароль должен быть не более ${MAX_LENGTH} символов.`;
  return null;
}

export default function AdminAuthorization() {
  const navigate = useNavigate();

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [login, setLogin] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showModeratorForm, setShowModeratorForm] = React.useState(false);
  const [moderatorLogin, setModeratorLogin] = React.useState("");
  const [moderatorPassword, setModeratorPassword] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const [dismissing, setDismissing] = React.useState(false);

  function showToast(variant, message) {
    setDismissing(false);
    setToast({ variant, message });
  }

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  React.useEffect(() => {
    if (!toast || dismissing) return;
    const timer = setTimeout(() => setDismissing(true), 4000);
    return () => clearTimeout(timer);
  }, [toast, dismissing]);

  React.useEffect(() => {
    if (!dismissing) return;
    const timer = setTimeout(() => {
      setToast(null);
      setDismissing(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [dismissing]);

  function applyAuthResponse(token, isMainAdmin) {
    localStorage.setItem("admin_token", token);
    localStorage.setItem("main_admin", JSON.stringify(isMainAdmin));
    navigate(isMainAdmin ? "/admin" : "/moderator", {
      state: { toast: { variant: "success", message: "Вход выполнен успешно." } },
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const validationError = validateCredentials(login, password);
    if (validationError) {
      showToast("error", validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      const data = await adminApi.login(login, password);
      const token = data?.token ?? data?.access_token ?? data?.accessToken;
      const isMainAdmin = Boolean(data?.main_admin);
      if (!token) throw new Error("Бэкенд не вернул токен авторизации.");
      applyAuthResponse(token, isMainAdmin);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 403) {
        showToast("error", "Аккаунт ожидает одобрения главным администратором.");
      } else {
        showToast("error", extractErrorMessage(requestError));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRegisterRequest() {
    const validationError = validateCredentials(moderatorLogin, moderatorPassword);
    if (validationError) {
      showToast("error", validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      await adminApi.register(moderatorLogin, moderatorPassword);
      showToast("success", "Заявка на регистрацию модератора отправлена.");
      setModeratorLogin("");
      setModeratorPassword("");
      setShowModeratorForm(false);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 409) {
        showToast("error", "Пользователь с таким логином уже существует.");
      } else {
        showToast("error", extractErrorMessage(requestError));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="shell admin-auth-shell">
      <Header
        variant="page"
        centerContent={<span className="header-mode">Вход в админку</span>}
        rightContent={
          <Link to="/" className="header-button">
            На главную
          </Link>
        }
      />

      {toast && (
        <div className={`auth-toast${dismissing ? " dismissing" : ""}`}>
          <Notification variant={toast.variant}>{toast.message}</Notification>
        </div>
      )}

      <section className="admin-auth-layout">
        <form className="admin-auth-card" onSubmit={showModeratorForm ? (e) => e.preventDefault() : handleSubmit}>
          <div className="admin-auth-card-head">
            <h2>{showModeratorForm ? "Регистрация" : "Вход"}</h2>
            <span className="admin-auth-badge">
              {showModeratorForm ? "Новая заявка" : "T-Cash"}
            </span>
          </div>

          {showModeratorForm ? (
            <>
              <div className="admin-auth-field-group">
                <div className="admin-auth-field">
                  <input
                    type="text"
                    value={moderatorLogin}
                    onChange={(event) => setModeratorLogin(event.target.value)}
                    placeholder=" "
                    minLength={MIN_LENGTH}
                    maxLength={MAX_LENGTH}
                  />
                  <span>Логин модератора</span>
                </div>
              </div>

              <div className="admin-auth-field-group">
                <div className="admin-auth-field">
                  <input
                    type="password"
                    value={moderatorPassword}
                    onChange={(event) => setModeratorPassword(event.target.value)}
                    placeholder=" "
                    minLength={MIN_LENGTH}
                    maxLength={MAX_LENGTH}
                  />
                  <span>Пароль</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="admin-auth-field-group">
                <div className="admin-auth-field">
                  <input
                    type="text"
                    value={login}
                    onChange={(event) => setLogin(event.target.value)}
                    placeholder=" "
                    minLength={MIN_LENGTH}
                    maxLength={MAX_LENGTH}
                  />
                  <span>Логин</span>
                </div>
              </div>

              <div className="admin-auth-field-group">
                <div className="admin-auth-field">
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder=" "
                    minLength={MIN_LENGTH}
                    maxLength={MAX_LENGTH}
                  />
                  <span>Пароль</span>
                </div>
              </div>
            </>
          )}

          {showModeratorForm ? (
            <button
              type="button"
              className="admin-auth-submit"
              onClick={handleRegisterRequest}
              disabled={isSubmitting || !moderatorLogin || !moderatorPassword}
            >
              Отправить заявку
            </button>
          ) : (
            <button type="submit" className="admin-auth-submit" disabled={isSubmitting || !login || !password}>
              Войти
            </button>
          )}

          <button
            type="button"
            className="admin-auth-secondary"
            onClick={() => {
              setShowModeratorForm((current) => !current);
            }}
            disabled={isSubmitting}
          >
            {showModeratorForm ? "Войти в систему" : "Оставить заявку"}
          </button>
        </form>
      </section>
    </div>
  );
}
