import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Header,
  ModeratorRequests,
  AuditList,
  AdminTabs,
  GlobalSettingsForm,
  CategorySettingsForm,
} from "@/components";

const ADMIN_TABS = [
  { id: "moderators", label: "Модераторы" },
  { id: "global", label: "Глобальные настройки" },
  { id: "categories", label: "Категории" },
];

const ADMIN_TAB_STORAGE_KEY = "admin_page_active_tab";
const ADMIN_CATEGORY_FILTER_STORAGE_KEY = "admin_categories_status_filter";

function loadStoredValue(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export default function AdminPage({ state, actions }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(() => loadStoredValue(ADMIN_TAB_STORAGE_KEY, "moderators"));
  const [categoryStatusFilter, setCategoryStatusFilter] = useState(() =>
    loadStoredValue(ADMIN_CATEGORY_FILTER_STORAGE_KEY, "all"),
  );
  const previousTabRef = useRef(activeTab);
  const hasLoadedCategoriesRef = useRef(false);

  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("main_admin");
    navigate("/admin-authorization");
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_TAB_STORAGE_KEY, activeTab);
    } catch {
      // ignore storage errors
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_CATEGORY_FILTER_STORAGE_KEY, categoryStatusFilter);
    } catch {
      // ignore storage errors
    }
  }, [categoryStatusFilter]);

  useEffect(() => {
    const isCategoriesTab = activeTab === "categories";
    const isFirstCategoriesLoad = isCategoriesTab && !hasLoadedCategoriesRef.current;
    const isReturningToCategories = isCategoriesTab && previousTabRef.current !== "categories";

    if (isFirstCategoriesLoad || isReturningToCategories) {
      hasLoadedCategoriesRef.current = true;
      actions.loadCategories({ status: categoryStatusFilter });
    }

    previousTabRef.current = activeTab;
  }, [actions, activeTab, categoryStatusFilter]);

  const renderTabContent = () => {
    switch (activeTab) {
      case "global":
        return (
          <div className="panel">
            <div className="panel-title">
              <h3>Глобальные настройки кэшбэка</h3>
            </div>
            <GlobalSettingsForm state={state} actions={actions} />
          </div>
        );

      case "categories":
        return (
          <div className="panel">
            <div className="panel-title">
              <h3>Настройки категорий</h3>
              <span className="badge">{state.categoriesTotalCount} категорий</span>
            </div>
            {state.categoriesError && <p className="moderator-requests-error">{state.categoriesError}</p>}
            <CategorySettingsForm
              categories={state.categories}
              totalCount={state.categoriesTotalCount}
              onUpdateCategory={actions.updateCategory}
              onAddCategory={actions.addCategory}
              onReloadCategories={actions.loadCategories}
              onApplyCategoryAction={actions.applyCategoryAction}
              isLoading={state.categoriesLoading}
              initialStatusFilter={categoryStatusFilter}
              onStatusFilterChange={setCategoryStatusFilter}
            />
          </div>
        );

      case "moderators":
        return <ModeratorRequests />;

      case "audit":
        return (
          <div className="admin-grid admin-grid--centered">
            <div className="panel">
              <div className="panel-title">
                <h3>Лог изменений</h3>
              </div>
              <AuditList categories={state.categories} />
            </div>
          </div>
        );

      default:
        return null;
    }
  };
  return (
    <div className="shell admin-noscroll">
      <Header
        centerContent={<span className="header-mode">Главный админ</span>}
        rightContent={
          <div className="header-admin-right">
            <button className="header-button header-button--logout" onClick={handleLogout}>
              Выход
            </button>
            <Link to="/" className="header-button">
              На главную
            </Link>
          </div>
        }
      />

      <AdminTabs activeTab={activeTab} onTabChange={setActiveTab} tabs={ADMIN_TABS} />

      <div className="admin-content">{renderTabContent()}</div>
    </div>
  );
}
