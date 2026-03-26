import "./AdminTabs.css";

const DEFAULT_TABS = [
  { id: "global", label: "Глобальные настройки" },
  { id: "categories", label: "Категории" },
  { id: "moderators", label: "Модераторы" },
  { id: "audit", label: "Аудит" },
];

export default function AdminTabs({ activeTab, onTabChange, tabs = DEFAULT_TABS }) {
  return (
    <nav className="admin-tabs">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          className={`admin-tab ${activeTab === tab.id ? "active" : ""}`}
          onClick={() => onTabChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
