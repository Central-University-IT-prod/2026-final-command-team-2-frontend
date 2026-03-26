import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { LocationToast } from "@/components/common";
import { adminApi } from "@/api";
import { AdminToastProvider } from "@/context/AdminToastContext";
import { resolveIconUrl, resolveMaterialSymbolName } from "@/utils/icon";
import AdminPage from "@/pages/AdminPage";
import AdminAuthorization from "@/pages/AdminAuthorization/AdminAuthorization";
import LandingPage from "@/pages/LandingPage/LandingPage";
import ModeratorPage from "@/pages/ModeratorPage";
import UserAuthorization from "@/pages/UserAuthorization/UserAuthorization";
import UserPage from "@/pages/UserPage/UserPage";
import TWordPage from "@/pages/TWordPage/TWordPage";

const SERVER_STATUS_MAP = { running: "running", paused: "paused", archived: "archived" };
const CLIENT_STATUS_MAP = { active: "running", running: "running", paused: "paused", archived: "archived" };

function HealthErrorPage() {
  return (
    <main className="health-screen health-screen--error">
      <div className="health-screen__backdrop" />
      <section className="health-screen__panel">
        <div className="health-screen__status">Сервис временно недоступен</div>
        <h1 className="health-screen__title">Технические неполадки</h1>
        <p className="health-screen__text">
          Подождите, уже занимаемся этим вопросом.
        </p>
        <p className="health-screen__hint">
          Попробуйте перезагрузить страницу.
        </p>
      </section>
    </main>
  );
}

function HealthCheckLoader() {
  return (
    <main className="health-screen health-screen--loading">
      <div className="health-screen__backdrop" />
      <section className="health-screen__panel">
        <div className="health-screen__spinner" aria-hidden="true" />
        <div className="health-screen__status">Проверка подключения</div>
        <h1 className="health-screen__title">Проверяем доступность сервиса</h1>
        <p className="health-screen__text">
          Это займет пару секунд. Если сервис недоступен, мы покажем отдельную страницу с уведомлением.
        </p>
      </section>
    </main>
  );
}

function inferCategoryStatus(budget, spent, serverStatus) {
  if (serverStatus && SERVER_STATUS_MAP[serverStatus]) return SERVER_STATUS_MAP[serverStatus];
  if (budget <= 0 || spent >= budget) return "fallback";
  if (budget > 0 && spent / budget >= 0.9) return "limited";
  return "running";
}

export { CLIENT_STATUS_MAP };

function normalizeCategory(item) {
  const budget = Number(item?.budget?.amount ?? item?.budget_amount ?? 0);
  const spent = Number(item?.spent?.amount ?? item?.spent_amount ?? 0);
  const rateMin = Number(item?.rate?.min ?? item?.rate_min ?? 0);
  const rateMax = Number(item?.rate?.max ?? item?.rate_max ?? rateMin);
  const normalizedRule = item?.rule
    ? {
        gender: item.rule.gender ?? null,
        rule_id: item.rule.rule_id || item?.rule_id || "",
        min_age: item.rule.min_age ?? null,
        income: item.rule.income ?? null,
        max_age: item.rule.max_age ?? null,
      }
    : item?.rule_id
      ? {
          gender: item?.gender ?? null,
          rule_id: item.rule_id,
          min_age: item?.min_age ?? null,
          income: item?.income ?? null,
          max_age: item?.max_age ?? null,
        }
      : null;

  return {
    id: item?.id || item?.category_id || `category-${Date.now()}`,
    icon: item?.icon || "✨",
    iconRaw: item?.icon_url || item?.iconPath || "",
    iconSymbol: resolveMaterialSymbolName(item?.icon_url || item?.iconPath || ""),
    name: item?.name || "Новая категория",
    subtitle: item?.subtitle || "Описание категории не указано",
    budget,
    spent,
    rateMin,
    rateMax,
    audience: Array.isArray(item?.audience_segments)
      ? item.audience_segments.join(", ")
      : item?.audience || "Manual segment",
    status: inferCategoryStatus(budget, spent, item?.status),
    history: item?.history || [],
    score: Number(item?.score ?? 0.5),
    cost: Number(item?.cost ?? 0.2),
    expectedRate: Number(item?.expectedRate ?? rateMax ?? 0),
    iconPath: resolveIconUrl(item?.icon_url || item?.iconPath || ""),
    ruleId: normalizedRule?.rule_id || "default-rule",
    rule: normalizedRule,
  };
}

function buildRulePayload(source = {}) {
  const payload = {
    rule_id: source.ruleId?.trim() || undefined,
    min_age: source.minAge !== "" && source.minAge !== undefined ? Number(source.minAge) : undefined,
    max_age: source.maxAge !== "" && source.maxAge !== undefined ? Number(source.maxAge) : undefined,
    gender: source.gender || undefined,
    income: source.income !== "" && source.income !== undefined ? Number(source.income) : undefined,
  };

  Object.keys(payload).forEach((key) => {
    if (payload[key] === undefined || Number.isNaN(payload[key])) {
      delete payload[key];
    }
  });

  return payload;
}

export default function App() {
  const location = useLocation();

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const [healthStatus, setHealthStatus] = React.useState("checking");
  const [categories, setCategories] = React.useState([]);
  const [audit, setAudit] = React.useState([]);
  const [events, setEvents] = React.useState([]);
  const [selectedIds, setSelectedIds] = React.useState([]);
  const [maxSelectionCount, setMaxSelectionCount] = React.useState(5);
  const [globalBudget, setGlobalBudget] = React.useState(1900000);
  const [globalSpent, setGlobalSpent] = React.useState(1402000);
  const [budgetReduced, setBudgetReduced] = React.useState(false);
  const [confirmed, setConfirmed] = React.useState(false);
  const [globalCashbackRate, setGlobalCashbackRate] = React.useState(1);
  const [userMonthlyLimit, setUserMonthlyLimit] = React.useState(10000);
  const [transactionLimit, setTransactionLimit] = React.useState(3000);
  const [categoriesLoading, setCategoriesLoading] = React.useState(false);
  const [categoriesError, setCategoriesError] = React.useState("");
  const [categoriesTotalCount, setCategoriesTotalCount] = React.useState(0);

  React.useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, 2000);

    async function checkHealth() {
      try {
        const response = await fetch("/health", {
          method: "GET",
          signal: controller.signal,
        });

        if (!isMounted) {
          return;
        }

        setHealthStatus(response.status === 200 ? "ready" : "error");
      } catch (error) {
        if (isMounted) {
          setHealthStatus("error");
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    checkHealth();

    return () => {
      isMounted = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  function handleConfirmSelection() {
    setConfirmed(true);
  }

  function updateGlobalSettings(settings) {
    if (settings.max_selection_count !== undefined) {
      setMaxSelectionCount(Number(settings.max_selection_count));
    }
    if (settings.globalCashbackRate !== undefined) {
      setGlobalCashbackRate(settings.globalCashbackRate);
    }
    if (settings.globalBudget !== undefined) {
      setGlobalBudget(settings.globalBudget);
    }
    if (settings.userMonthlyLimit !== undefined) {
      setUserMonthlyLimit(settings.userMonthlyLimit);
    }
    if (settings.transactionLimit !== undefined) {
      setTransactionLimit(settings.transactionLimit);
    }
  }

  async function updateCategory(categoryId, updates) {
    const category = categories.find((c) => c.id === categoryId);
    if (!category) {
      return { ok: false, message: "Категория не найдена." };
    }

    try {
      const rulePayload = buildRulePayload(updates);
      const payload = {
        name: updates.name?.trim(),
        subtitle: updates.subtitle?.trim(),
        icon_url: updates.iconPath?.trim() || undefined,
        budget_amount: updates.budget !== undefined ? Number(updates.budget) : undefined,
        rate_min: updates.rateMin !== undefined ? Number(updates.rateMin) : undefined,
        rate_max: updates.rateMax !== undefined ? Number(updates.rateMax) : undefined,
        rule_id: rulePayload.rule_id,
      };

      Object.keys(payload).forEach((key) => {
        if (payload[key] === undefined || payload[key] === "") {
          delete payload[key];
        }
      });

      const responseData = await adminApi.updateCategory(categoryId, payload);
      let nextRule = responseData?.rule || category.rule || null;

      if (Object.keys(rulePayload).length > 0) {
        nextRule = await adminApi.createRule(categoryId, rulePayload);
      }

      const syncedCategory = responseData
        ? { ...category, ...normalizeCategory(responseData), rule: nextRule, ruleId: nextRule?.rule_id || responseData?.rule?.rule_id || category.ruleId }
        : { ...category, ...updates, rule: nextRule, ruleId: nextRule?.rule_id || updates.ruleId || category.ruleId };

      setCategories((current) =>
        current.map((cat) => (cat.id === categoryId ? syncedCategory : cat)),
      );
      return { ok: true, message: `Категория "${syncedCategory?.name || category.name}" обновлена.` };
    } catch (error) {
      return { ok: false, message: error.message || "Не удалось обновить категорию." };
    }
  }

  async function applyCategoryAction(categoryId, actionType) {
    const token = localStorage.getItem("admin_token");

    if (!token) {
      return { ok: false, message: "Токен администратора не найден. Выполните вход заново." };
    }

    const category = categories.find((item) => item.id === categoryId);

    if (!category) {
      return { ok: false, message: "Категория не найдена." };
    }

    const actionConfig = {
      run: {
        method: "POST",
        path: `/api/v1/admin/categories/${encodeURIComponent(categoryId)}/run`,
        nextStatus: "running",
        auditText: `Категория "${category.name}" запущена.`,
      },
      pause: {
        method: "POST",
        path: `/api/v1/admin/categories/${encodeURIComponent(categoryId)}/pause`,
        nextStatus: "paused",
        auditText: `Категория "${category.name}" поставлена на паузу.`,
      },
      archive: {
        method: "DELETE",
        path: `/api/v1/admin/categories/${encodeURIComponent(categoryId)}/archive`,
        nextStatus: "archived",
        auditText: `Категория "${category.name}" отправлена в архив.`,
      },
    }[actionType];

    if (!actionConfig) {
      return { ok: false, message: "Неизвестное действие над категорией." };
    }

    try {
      const response = await fetch(actionConfig.path, {
        method: actionConfig.method,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Не удалось обновить состояние категории.");
      }

      setCategories((current) =>
        current.map((item) =>
          item.id === categoryId ? { ...item, status: actionConfig.nextStatus } : item,
        ),
      );

      return { ok: true, message: "Состояние категории обновлено." };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  }

  async function loadCategories(filters = {}) {
    const token = localStorage.getItem("admin_token");

    if (!token) {
      const message = "Токен администратора не найден. Выполните вход заново.";
      setCategoriesError(message);
      return { ok: false, message };
    }

    setCategoriesLoading(true);
    setCategoriesError("");

    try {
      const requestLimit = Number(filters.limit ?? 100);
      const requestedStatus = filters.status ?? "running";
      const statusesToLoad =
        requestedStatus === "all" ? ["running", "paused", "archived"] : [requestedStatus];
      const allItems = [];

      for (const status of statusesToLoad) {
        let offset = Number(filters.offset ?? 0);
        let totalForStatus = 0;

        while (true) {
          const data = await adminApi.getCategories(offset, requestLimit, status);
          const pageItems = Array.isArray(data?.items) ? data.items : [];

          allItems.push(...pageItems);
          totalForStatus = Number(data?.total ?? allItems.length);
          offset += pageItems.length;

          if (pageItems.length === 0 || offset >= totalForStatus) {
            break;
          }
        }
      }

      const deduplicatedItems = Array.from(
        new Map(allItems.map((item) => [String(item?.id || item?.category_id), item])).values(),
      );
      const normalizedItems = deduplicatedItems.map(normalizeCategory);
      setCategories(normalizedItems);
      setCategoriesTotalCount(normalizedItems.length);

      return { ok: true, message: "Категории обновлены." };
    } catch (error) {
      const message = error.message || "Не удалось загрузить категории с бэкенда.";
      setCategoriesError(message);
      return { ok: false, message };
    } finally {
      setCategoriesLoading(false);
    }
  }

  async function addCategory(categoryDraft) {
    const token = localStorage.getItem("admin_token");

    if (!token) {
      return { ok: false, message: "Токен администратора не найден. Выполните вход заново." };
    }

    const nextIdBase = categoryDraft.name
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9а-я-]/gi, "");
    const nextId = nextIdBase || `category-${Date.now()}`;
    const rulePayload = buildRulePayload(categoryDraft);

    const newCategory = {
      id: categories.some((item) => item.id === nextId) ? `${nextId}-${Date.now()}` : nextId,
      icon: "✨",
      iconRaw: categoryDraft.iconPath?.trim() || "",
      iconPath: categoryDraft.iconPath?.trim() || "",
      name: categoryDraft.name,
      subtitle: categoryDraft.subtitle,
      budget: Number(categoryDraft.budget),
      spent: 0,
      rateMin: Number(categoryDraft.rateMin),
      rateMax: Number(categoryDraft.rateMax),
      audience: "Manual segment",
      status: "running",
      history: "Категория создана администратором.",
      score: 0.5,
      cost: 0.2,
      expectedRate: Number(categoryDraft.rateMax),
      ruleId: rulePayload.rule_id || "default-rule",
      rule: Object.keys(rulePayload).length ? rulePayload : null,
    };

    try {
      const responseData = await adminApi.createCategory({
        name: categoryDraft.name.trim(),
        subtitle: categoryDraft.subtitle.trim(),
        icon_url: categoryDraft.iconPath?.trim() || undefined,
        budget_amount: Number(categoryDraft.budget),
        rate_min: Number(categoryDraft.rateMin),
        rate_max: Number(categoryDraft.rateMax),
      });

      let syncedCategory = responseData ? normalizeCategory(responseData) : newCategory;

      if (Object.keys(rulePayload).length > 0) {
        const createdRule = await adminApi.createRule(syncedCategory.id, rulePayload);
        syncedCategory = {
          ...syncedCategory,
          rule: createdRule,
          ruleId: createdRule?.rule_id || syncedCategory.ruleId,
        };
      }

      setCategories((current) => [syncedCategory, ...current]);

      return { ok: true, message: "Категория добавлена." };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  }

  const sharedState = {
    categories,
    audit,
    events,
    selectedIds,
    maxSelectionCount,
    globalBudget,
    globalSpent,
    budgetReduced,
    confirmed,
    globalCashbackRate,
    userMonthlyLimit,
    transactionLimit,
    categoriesLoading,
    categoriesError,
    categoriesTotalCount,
  };

  const sharedActions = {
    setSelectedIds,
    handleConfirmSelection,
    updateGlobalSettings,
    updateCategory,
    applyCategoryAction,
    addCategory,
    loadCategories,
  };

  if (healthStatus === "checking") {
    return <HealthCheckLoader />;
  }

  if (healthStatus === "error") {
    return <HealthErrorPage />;
  }

  return (
    <>
    <LocationToast />
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/admin-authorization"
        element={<AdminAuthorization />}
      />
      <Route
        path="/admin"
        element={<AdminToastProvider><AdminPage state={sharedState} actions={sharedActions} /></AdminToastProvider>}
      />
      <Route
        path="/moderator"
        element={<AdminToastProvider><ModeratorPage state={sharedState} actions={sharedActions} /></AdminToastProvider>}
      />
      <Route
        path="/user-authorization"
        element={<UserAuthorization />}
      />
      <Route
        path="/user"
        element={<UserPage state={sharedState} actions={sharedActions} />}
      />
      <Route path="/tword" element={<TWordPage />} />
    </Routes>
    </>
  );
}
