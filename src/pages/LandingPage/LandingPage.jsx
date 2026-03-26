import React from "react";
import { Link } from "react-router-dom";
import "./LandingPage.css";
import { Header } from "@/components";
import heroImage from "@/assets/images/tinkoff_case_008.webp";
import flowImageOne from "@/assets/images/tinkoff_case_015.webp";
import flowImageTwo from "@/assets/images/tinkoff_case_016.webp";

const serviceCards = [
  {
    title: "Пакет из 5 категорий",
    description: "Пользователь собирает персональный пакет на месяц и сразу видит итоговый выбор.",
    href: "/user-authorization",
    cta: "Собрать пакет",
  },
  {
    title: "Управление лимитами",
    description: "Команда быстро обновляет бюджеты, следит за состоянием категорий и держит механику под контролем.",
    href: "/admin-authorization",
    cta: "Открыть панель",
  },
  {
    title: "Понятный сценарий",
    description: "На всех экранах остаётся только главное: процент, описание категории и следующий шаг.",
    href: "/user-authorization",
    cta: "Посмотреть путь",
  },
];

export default function LandingPage() {
  const userToken = localStorage.getItem("user_token");
  const adminToken = localStorage.getItem("admin_token");
  const isMainAdmin = (() => {
    try { return JSON.parse(localStorage.getItem("main_admin")); }
    catch { return false; }
  })();
  const adminReturnPath = adminToken ? (isMainAdmin ? "/admin" : "/moderator") : null;

  return (
    <div id="home" className="shell landing-shell">
      <Header
        centerContent={
          <nav className="header-nav">
            <a href="#services">Возможности</a>
            <a href="#flows">Как это работает</a>
            {userToken && <Link to="/tword">T-Слова</Link>}
          </nav>
        }
        rightContent={
          <a
            href="#home"
            className="header-button"
            onClick={(e) => { e.preventDefault(); document.getElementById("home")?.scrollIntoView({ behavior: "smooth" }); }}
          >
            Главная
          </a>
        }
      />

      <section id="hero" className="landing-hero">
        <div className="landing-hero-copy">
          <h1 className="landing-title">
            Кэшбэк сервис, который держит все под контролем
          </h1>
          <p className="landing-subtitle">
            Пользователь быстро выбирает категории кэшбэка, а команда управляет ими в одном
            интерфейсе.
          </p>
        </div>
      </section>

      <section id="admin" className="entry-panel">
        <div id="user-flow" className="entry-card user-entry">
          <span className="entry-badge">Для пользователя</span>
          <h3>Понятный выбор категорий и ожидаемая выгода</h3>
          <p>
            Клиент получает персональный оффер под свой профиль и историю: видит доступные
            категории, текущие ставки кэшбэка и ожидаемую выгоду. Доступность механики
            (драфт, аукцион, пакеты и т.д.) отображается честно, без скрытых условий.
            Подтверждение выбора прозрачно, повторный вход защищён, начисления и прогресс
            отображаются в реальном времени.
          </p>
          <Link to="/user-authorization" className="entry-link">
            Открыть клиентский путь
          </Link>
        </div>

        <div id="admin-flow" className="entry-card admin-entry">
          <span className="entry-badge">Для админа</span>
          <h3>Категории, бюджеты и правила под полным контролем</h3>
          <p>
            Бизнес управляет категориями, диапазонами ставок, аудиториями и бюджетами через
            админку. Любое изменение — лимит по категории, общий бюджет, статус (active/paused/limited) —
            сразу пересчитывается и отражается на витрине клиента. Аудит и история изменений
            дают полный контроль и предсказуемость экономики сервиса.
          </p>
          <Link to={adminReturnPath || "/admin-authorization"} className="entry-link dark-link">
            Открыть админку
          </Link>
        </div>
      </section>


      <section id="services" className="landing-section">
        <h2 className="landing-section-title">Возможности сервиса</h2>
        <div className="services-grid">
          {serviceCards.map((card) => (
            <article key={card.title} className="service-card">
              <h3>{card.title}</h3>
              <p>{card.description}</p>
              <Link to={card.href === "/admin-authorization" && adminReturnPath ? adminReturnPath : card.href}>
                {card.cta}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section id="flows" className="landing-section">
        <h2 className="landing-section-title">Как это работает</h2>
        <div className="flow-panel">
          <article
            className="flow-card flow-card--alt"
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.84) 38%, rgba(255,255,255,0.16) 100%), url(${flowImageOne})`,
            }}
          >
            <span className="flow-step">1</span>
            <h3>Персональные категории на каждый месяц</h3>
            <p>Подборка выглядит понятно: только название, описание категории и процент кэшбэка.</p>
          </article>
          <article
            className="flow-card flow-card--alt"
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.84) 38%, rgba(255,255,255,0.16) 100%), url(${flowImageTwo})`,
            }}
          >
            <span className="flow-step">2</span>
            <h3>Управление категориями и лимитами в одном месте</h3>
            <p>Команда быстро обновляет каталог, следит за бюджетами и держит настройки под контролем.</p>
          </article>
        </div>
      </section>

      <section id="support" className="landing-section">
        <div className="support-cta">
          <div className="support-cta-copy">
            <h2>Готовы увидеть, как это работает?</h2>
            <p>Откройте клиентский путь и посмотрите на прогресс начислений вживую.</p>
          </div>
          <Link to="/user-authorization" className="landing-button landing-button--primary">
            Открыть прогресс
          </Link>
        </div>
      </section>

      {adminReturnPath && (
        <Link to={adminReturnPath} className="admin-return-fab">
          Вернуться к админке
        </Link>
      )}
    </div>
  );
}
