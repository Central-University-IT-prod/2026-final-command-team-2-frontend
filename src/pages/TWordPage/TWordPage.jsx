import { Link } from "react-router-dom";
import { Header, TWordGame } from "@/components";
import "./TWordPage.css";

export default function TWordPage() {
  const token = localStorage.getItem("user_token");

  return (
    <div className="shell tword-page">
      <Header
        centerContent={<span className="tword-header-title">T-Слова</span>}
        rightContent={
          <Link to="/" className="header-button">
            На главную
          </Link>
        }
      />

      <div className="tword-page-grid">
        <div className="tword-page-card">
          <h2>T-Слова</h2>
          {token ? (
            <TWordGame />
          ) : (
            <div className="tword-auth-prompt">
              <p>Авторизуйтесь, чтобы сыграть и получить бонусную категорию</p>
              <Link to="/user-authorization">Войти</Link>
            </div>
          )}
        </div>

        <div className="tword-page-card">
          <h2>Правила игры</h2>
          <ul className="tword-rules-list">
            <li>
              <span className="tword-rule-icon tword-rule-icon--try">?</span>
              <span>Угадайте слово из 5 букв. У вас 6 попыток — вводите слово и отправляйте</span>
            </li>
            <li>
              <span className="tword-rule-icon tword-rule-icon--correct">А</span>
              <span><b>Зелёный</b> — буква на правильном месте</span>
            </li>
            <li>
              <span className="tword-rule-icon tword-rule-icon--present">Б</span>
              <span><b>Жёлтый</b> — буква есть в слове, но стоит не там</span>
            </li>
            <li>
              <span className="tword-rule-icon tword-rule-icon--absent">В</span>
              <span><b>Серый</b> — этой буквы нет в слове</span>
            </li>
            <li>
              <span className="tword-rule-icon tword-rule-icon--star">★</span>
              <span>Угадайте слово и получите бонусную категорию кэшбэка</span>
            </li>
          </ul>

          <h2>Управление</h2>
          <ul className="tword-rules-list">
            <li>
              <span className="tword-rule-icon tword-rule-icon--try">→</span>
              <span>Введите букву — курсор автоматически перейдёт в следующую ячейку</span>
            </li>
            <li>
              <span className="tword-rule-icon tword-rule-icon--try">←</span>
              <span><b>Backspace</b> — удаляет букву и возвращает курсор на предыдущую ячейку</span>
            </li>
            <li>
              <span className="tword-rule-icon tword-rule-icon--try">↵</span>
              <span><b>Enter</b> или кнопка «Ввести» — отправляет слово. Курсор встанет в начало следующей строки</span>
            </li>
            <li>
              <span className="tword-rule-icon tword-rule-icon--try">А</span>
              <span>Допускаются только русские буквы (кириллица)</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
