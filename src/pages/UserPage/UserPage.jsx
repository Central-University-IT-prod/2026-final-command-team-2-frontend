import React from "react";
import { Link } from "react-router-dom";
import "./userpage.css";
import { Header } from "@/components";
import DraftSelector from "../../components/user/DraftSelector/DraftSelector";
import ProgressCards from "../../components/user/ProgressCards/ProgressCards";
import SlotRow from "../../components/user/SlotRow/SlotRow";
import { formatMoney } from "../../utils/format";
import { resolveIconUrl, resolveMaterialSymbolName, syncIconLinks } from "../../utils/icon";

const ITEMS_REASONS = {
  "У клиента уже была недавняя активность в этой категории за последние 3 месяца": "Проверенный выбор",
  "Категория находится среди лидеров по внутреннему offer score для этого клиента": "Топ категория",
  "Категория исторически сильнее работает в сегменте пола и возраста клиента": "Отличный матч",
  "Категория занимает заметную долю в недавнем обороте клиента": "Частые траты",
  "Для части признаков использован последний доступный исторический срез по клиенту": "Новый взгляд",
  "Категория выбрана по совокупности исторических паттернов клиента и глобального спроса": "Сильный спрос",
  RecentCategoryActivity_3M: "Проверенный выбор",
  HighOfferScoreCategory: "Топ категория",
  CustomerAboveCategoryAvg: "Отличный матч",
  StrongInDemographicSegment: "Частые траты",
  HighShareInRecentTurnover: "Новый взгляд",
  SelectedByPatternsAndDemand: "Сильный спрос",
  ReserveModeEnabled: "Резерв",
  FromPopularFallbackCatalog: "Популярный выбор",
};

function clampPercent(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

function parsePercentLike(value, fallback = 0) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fallback;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.replace(",", ".").replace("%", "").trim());
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return fallback;
}

function parseMoneyLike(value, fallback = 0) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fallback;
  }

  if (typeof value === "string") {
    const normalized = value.replace(/\s+/g, "").replace(",", ".").replace(/[^\d.-]/g, "");
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return fallback;
}

function resolveReasonBadge(item) {
  const reasonFromList = Array.isArray(item?.reasons)
    ? item.reasons.find((value) => typeof value === "string" && value.trim())
    : "";
  const rawReason =
    reasonFromList ||
    item?.reason_code ||
    item?.selection_reason_code ||
    item?.offer_reason_code ||
    item?.reason ||
    item?.availability_reason ||
    item?.selection_reason ||
    item?.offer_reason ||
    "";

  if (!rawReason) {
    return "";
  }

  return ITEMS_REASONS[rawReason] || rawReason;
}

function normalizeClientCategory(item) {
  const cashback = parsePercentLike(
    item?.cashback ?? item?.expectedRate ?? item?.expected_rate ?? item?.rate?.max ?? item?.rate_max ?? 0,
    0,
  );
  const rateMin = parsePercentLike(item?.rate?.min ?? item?.rate_min ?? cashback, cashback);
  const rateMax = parsePercentLike(item?.rate?.max ?? item?.rate_max ?? cashback, cashback);
  const spendPotentialPercent = clampPercent(
    parsePercentLike(
      item?.estimated_spend ??
        item?.spend_potential_percent ??
        item?.predicted_spend_percent ??
        item?.predicted_expense_percent ??
        item?.expense_share_percent ??
        item?.predicted_share ??
        item?.share_percent ??
        Math.max(cashback + 24, 44 + cashback * 3),
      Math.max(cashback + 24, 44 + cashback * 3),
    ),
  );
  const estimatedSpend = parseMoneyLike(
    item?.estimated_spend ??
      item?.monthly_spend_forecast ??
      item?.forecast_amount ??
      item?.predicted_spend_amount ??
      item?.predicted_amount ??
      0,
    0,
  );

  return {
    id: String(item?.category_id || item?.id || item?.name || `client-category-${Date.now()}`),
    icon: item?.icon || "✨",
    iconRaw: item?.icon_url || item?.iconPath || "",
    iconSymbol: resolveMaterialSymbolName(item?.icon_url || item?.iconPath || ""),
    iconPath: resolveIconUrl(item?.icon_url || item?.iconPath || ""),
    name: item?.name || "Категория",
    subtitle: item?.subtitle || "Описание категории не указано",
    cashback,
    expectedRate: cashback,
    rateMin,
    rateMax,
    spendPotentialPercent,
    estimatedSpend,
    reasonBadge: resolveReasonBadge(item),
    status: item?.status || "active",
  };
}

async function readJsonSafely(response) {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
}

function getUserProgressStorageKey() {
  const userId = localStorage.getItem("user_id") || "guest";
  return `user_progress_state:${userId}`;
}

function resolveSelectionLimit(data, fallbackLimit) {
  const candidate = Number(
    data?.max_selection_count ??
      data?.maxSelectionCount ??
      data?.selection_limit ??
      data?.selectionLimit ??
      data?.slots_count ??
      data?.slot_count ??
      data?.available_slots,
  );

  if (Number.isFinite(candidate) && candidate >= 0) {
    return candidate;
  }

  if (Array.isArray(data?.category_ids) && data.category_ids.length > 0) {
    return data.category_ids.length;
  }

  return fallbackLimit;
}

function resolveVisibleCategoriesCount(data, fallbackCount) {
  const rawCandidate =
    data?.all_categories ??
    data?.allCategories ??
    data?.visible_categories_count ??
    data?.visibleCategoriesCount ??
    data?.categories_limit ??
    data?.categoriesLimit;
  const candidate = Number(rawCandidate);

  if (Number.isFinite(candidate) && candidate >= 0) {
    if (candidate === 1) {
      return Number.POSITIVE_INFINITY;
    }

    if (candidate === 0) {
      return fallbackCount;
    }

    return candidate;
  }

  return fallbackCount;
}

function clampSelectedIds(ids, items, limit) {
  const allowedIds = new Set(items.map((item) => item.id));
  const normalizedLimit = Number.isFinite(limit) && limit >= 0 ? limit : ids.length;

  return ids
    .map(String)
    .filter((id, index, source) => allowedIds.has(id) && source.indexOf(id) === index)
    .slice(0, normalizedLimit);
}

function applyBonusLimits(settings, hasBonus) {
  if (!hasBonus) {
    return settings;
  }

  return {
    selectionLimit: settings.selectionLimit,
    visibleCategoriesLimit: Number.isFinite(settings.visibleCategoriesLimit)
      ? settings.visibleCategoriesLimit + 1
      : settings.visibleCategoriesLimit,
  };
}

export default function UserPage({ state, actions }) {
  const fallbackMaxCategories = Number(
    state?.maxSelectionCount ?? 5,
  );
  const [activeScreen, setActiveScreen] = React.useState("mechanic");
  const [clientCategories, setClientCategories] = React.useState([]);
  const [selectionItems, setSelectionItems] = React.useState([]);
  const [selectionLimit, setSelectionLimit] = React.useState(fallbackMaxCategories);
  const [visibleCategoriesLimit, setVisibleCategoriesLimit] = React.useState(fallbackMaxCategories);
  const [categoriesLoading, setCategoriesLoading] = React.useState(true);
  const [selectionError, setSelectionError] = React.useState("");
  const [isSavingSelection, setIsSavingSelection] = React.useState(false);
  const restoredStateRef = React.useRef(null);
  const steps = [
    {
      id: "mechanic",
      number: "1",
      title: "Выберите категории и соберите пакет на месяц",
    },
    {
      id: "progress",
      number: "2",
      title: "Следите за начислениями и изменениями по лимитам",
    },
  ];

  const availableDraftCategories = clientCategories
    .filter((item) => item.status !== "fallback")
    .slice(0, Math.max(visibleCategoriesLimit, selectionLimit));
  const effectiveMax =
    availableDraftCategories.length > 0
      ? Math.min(selectionLimit, availableDraftCategories.length)
      : selectionLimit;
  const selectedItems = state.selectedIds
    .map((id) => clientCategories.find((item) => item.id === id))
    .filter(Boolean);
  const progressItems = selectionItems.length ? selectionItems : selectedItems;
  const completion =
    effectiveMax === 0
      ? 0
      : Math.round((selectedItems.length / effectiveMax) * 100);
  const selectedRate =
    selectedItems.length > 0
      ? Math.round(
          selectedItems.reduce((sum, item) => sum + item.expectedRate, 0) /
            selectedItems.length,
        )
      : 0;
  const totalSaved = progressItems.reduce((sum, item) => {
    const estimatedSpend = Number(item.estimatedSpend) || 0;
    const cashback = Number(item.cashback) || 0;
    return sum + Math.floor(estimatedSpend * (cashback / 100));
  }, 0);
  const canProceed = selectedItems.length === effectiveMax;

  async function fetchProgressCategories(
    userToken,
    fallbackSelectedIds = state.selectedIds,
    settingsOverrides = null,
  ) {
    const response = await fetch(`/api/v1/offers/run`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
    });

    if (!response.ok) {
      throw new Error("Не удалось загрузить актуальный прогресс пользователя.");
    }

    const data = await readJsonSafely(response);

    if (!data) {
      throw new Error("Сервис категорий временно недоступен.");
    }

    const items = Array.isArray(data?.items)
      ? data.items.map(normalizeClientCategory)
      : Array.isArray(data?.categories)
        ? data.categories.map(normalizeClientCategory)
        : [];
    const rawSelectedIds = Array.isArray(data?.category_ids)
      ? data.category_ids.map(String)
      : fallbackSelectedIds.map(String);
    const hasSavedSelection = data?.already_selected_categories === true;
    const nextSelectionLimit =
      settingsOverrides?.selectionLimit ?? resolveSelectionLimit(data, fallbackMaxCategories);
    const nextVisibleCategoriesLimit =
      settingsOverrides?.visibleCategoriesLimit ?? resolveVisibleCategoriesCount(data, nextSelectionLimit);
    const selectedIdsFromResponse = clampSelectedIds(rawSelectedIds, items, nextSelectionLimit);

    setSelectionLimit(nextSelectionLimit);
    setVisibleCategoriesLimit(nextVisibleCategoriesLimit);
    setClientCategories(items);
    setSelectionItems(
      selectedIdsFromResponse
        .map((id) => items.find((item) => item.id === id))
        .filter(Boolean),
    );
    actions.setSelectedIds(selectedIdsFromResponse);

    if (hasSavedSelection && selectedIdsFromResponse.length >= nextSelectionLimit) {
      actions.handleConfirmSelection();
      setActiveScreen("progress");
    } else {
      setActiveScreen("mechanic");
    }

    return { hasSavedSelection };
  }

  async function fetchClientCategorySettings(userToken) {
    const response = await fetch(`/api/v1/client/categories/settings`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${userToken}`,
      },
    });

    if (!response.ok) {
      throw new Error("Не удалось загрузить настройки выбора категорий.");
    }

    const data = await readJsonSafely(response);

    if (!data) {
      throw new Error("Сервис настроек категорий временно недоступен.");
    }

    return {
      selectionLimit: resolveSelectionLimit(data, fallbackMaxCategories),
      visibleCategoriesLimit: resolveVisibleCategoriesCount(data, fallbackMaxCategories),
    };
  }

  async function fetchWordlyBonusStatus(userToken) {
    const response = await fetch(`/api/v1/wordly/user-status`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${userToken}`,
      },
    });

    if (!response.ok) {
      return { hasBonus: false };
    }

    const data = await readJsonSafely(response);

    return {
      hasBonus: data?.winners === true,
    };
  }

  function toggleSelection(id) {
    actions.setSelectedIds((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }
      if (current.length >= effectiveMax) {
        return current;
      }
      return [...current, id];
    });
  }

  async function proceedToProgress() {
    const userToken = localStorage.getItem("user_token");

    if (!userToken) {
      setSelectionError("Не найден токен пользователя. Выполните вход заново.");
      return;
    }

    setIsSavingSelection(true);
    setSelectionError("");

    try {
      const response = await fetch(`/api/v1/client/selection`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          category_ids: state.selectedIds,
        }),
      });

      if (!response.ok) {
        throw new Error("Не удалось сохранить выбор пользователя.");
      }

      const data = await readJsonSafely(response);

      if (data === null) {
        throw new Error("Не удалось подтвердить выбор. Попробуйте ещё раз чуть позже.");
      }

      const selectedIdsFromResponse = Array.isArray(data?.category_ids)
        ? data.category_ids.map(String)
        : state.selectedIds;

      actions.setSelectedIds(selectedIdsFromResponse);
      const [settingsResponse, bonusStatus] = await Promise.all([
        fetchClientCategorySettings(userToken),
        fetchWordlyBonusStatus(userToken),
      ]);
      const settings = applyBonusLimits(settingsResponse, bonusStatus.hasBonus);
      await fetchProgressCategories(userToken, selectedIdsFromResponse, settings);
      actions.handleConfirmSelection();
      setActiveScreen("progress");
    } catch (requestError) {
      setSelectionError(requestError.message);
    } finally {
      setIsSavingSelection(false);
    }
  }

  React.useEffect(() => {
    return syncIconLinks(
      clientCategories.map((item) => item.iconRaw || item.iconPath || ""),
      "user-category-icon",
    );
  }, [clientCategories]);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(getUserProgressStorageKey());

      if (!raw) {
        return;
      }

      const parsed = JSON.parse(raw);
      restoredStateRef.current = parsed;

      if (Array.isArray(parsed?.selectedIds)) {
        actions.setSelectedIds(parsed.selectedIds.map(String));
      }

      if (parsed?.activeScreen === "progress" || parsed?.activeScreen === "mechanic") {
        setActiveScreen(parsed.activeScreen);
      }
    } catch {
      restoredStateRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    if (state.budgetReduced) {
      setActiveScreen("progress");
    }
  }, [state.budgetReduced]);

  React.useEffect(() => {
    const payload = {
      activeScreen,
      selectedIds: state.selectedIds,
    };

    localStorage.setItem(getUserProgressStorageKey(), JSON.stringify(payload));
  }, [activeScreen, state.selectedIds]);

  React.useEffect(() => {
    if (activeScreen === "progress") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [activeScreen]);

  React.useEffect(() => {
    let isMounted = true;

    async function loadClientCategories() {
      const userToken = localStorage.getItem("user_token");

      if (!userToken) {
        if (isMounted) {
          setSelectionLimit(fallbackMaxCategories);
          setVisibleCategoriesLimit(fallbackMaxCategories);
          setClientCategories([]);
          setSelectionItems([]);
          setCategoriesLoading(false);
          setSelectionError("Не найден токен пользователя. Выполните вход заново.");
        }
        return;
      }

      setCategoriesLoading(true);

      try {
        const restoredSelectedIds = Array.isArray(restoredStateRef.current?.selectedIds)
          ? restoredStateRef.current.selectedIds.map(String)
          : [];

        if (isMounted) {
          const [settingsResponse, bonusStatus] = await Promise.all([
            fetchClientCategorySettings(userToken),
            fetchWordlyBonusStatus(userToken),
          ]);
          const settings = applyBonusLimits(settingsResponse, bonusStatus.hasBonus);
          setSelectionLimit(settings.selectionLimit);
          setVisibleCategoriesLimit(settings.visibleCategoriesLimit);
          setSelectionItems([]);
          await fetchProgressCategories(userToken, restoredSelectedIds, settings);
        }
      } catch (requestError) {
        if (isMounted) {
          setSelectionLimit(fallbackMaxCategories);
          setVisibleCategoriesLimit(fallbackMaxCategories);
          setClientCategories([]);
          setSelectionItems([]);
          actions.setSelectedIds(
            Array.isArray(restoredStateRef.current?.selectedIds)
              ? restoredStateRef.current.selectedIds.map(String)
              : [],
          );
          setSelectionError(requestError.message || "Не удалось загрузить категории пользователя.");
        }
      } finally {
        if (isMounted) {
          setCategoriesLoading(false);
        }
      }
    }

    loadClientCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  const screenTitles = {
    mechanic: "Выбор категорий",
    progress: "Прогресс",
  };

  return (
    <div className="shell user-shell">
      <Header
        variant="page"
        centerContent={
          <>
            <span className="header-mode">{screenTitles[activeScreen]}</span>
          </>
        }
        rightContent={
          <Link to="/" className="header-button">
            На главную
          </Link>
        }
      />

      {activeScreen === "mechanic" && (
        <section className="screen active user-section">
          <div className="step-stage-card">
            <div className="center-lead compact-lead user-section-intro">
              <h2>Начните получать выгоду уже сегодня</h2>
            </div>

            <section className="steps-overview" aria-label="Этапы оформления">
              {steps.map((step) => (
                <article key={step.id} className="step-overview-card">
                  <span className="step-overview-badge">{step.number}</span>
                  <span className="step-overview-text">{step.title}</span>
                </article>
              ))}
            </section>

            <div className="section-head">
              <div>
                <p className="section-kicker">Шаг 1</p>
                <h2>Соберите свой пакет</h2>
              </div>
              <div className="inline-note">До {effectiveMax} категорий на март</div>
            </div>

            <div className="bonus-category-cta">
              <div className="bonus-category-cta__copy">
                <p className="section-kicker">Бонус</p>
                <h3>Получите дополнительную категорию кэшбэка, сыграв в игру</h3>
                <p className="subcopy">
                  Перейдите в T-Слова, угадайте слово и откройте ещё одну бонусную категорию.
                </p>
              </div>
              <Link to="/tword" className="bonus-category-cta__button">
                Играть в T-Слова
              </Link>
            </div>

            <div className="simple-selection-layout">
              <div className="panel simple-summary-panel service-panel">
                <div className="progress-head">
                  <span>Готовность выбора</span>
                  <b>{completion}%</b>
                </div>
                <div className="form-progress">
                  <span style={{ width: `${completion}%` }} />
                </div>

                <SlotRow selectedItems={selectedItems} maxSlots={effectiveMax} />
                <div className="mini-summary-row">
                  <span>Ожидаемая выгода</span>
                  <b>до +{selectedRate}%</b>
                </div>
                <div className="next-step-button-wrap">
                  <button
                    className="next-step-button"
                    onClick={proceedToProgress}
                    disabled={!canProceed || categoriesLoading || isSavingSelection}
                  >
                    {isSavingSelection ? "Сохраняем..." : "Следующий шаг"}
                  </button>
                </div>
              </div>

              <div className="panel selection-options-panel service-panel">
                <div className="panel-title">
                  <h3>Доступные категории</h3>
                </div>
                {categoriesLoading && <p className="subcopy">Загружаем категории пользователя...</p>}
                {!categoriesLoading && (
                  <DraftSelector
                    categories={availableDraftCategories}
                    selectedIds={state.selectedIds}
                    onToggle={toggleSelection}
                    maxSelections={effectiveMax}
                  />
                )}
              </div>
            </div>
            {selectionError && <p className="admin-auth-message admin-auth-message--error">{selectionError}</p>}
          </div>
        </section>
      )}

      {activeScreen === "progress" && (
        <section className="screen active user-section">
          <div className="step-stage-card">
            <div className="section-head">
              <div>
                <p className="section-kicker">Шаг 2</p>
                <h2>Персональный прогресс по выбранным категориям</h2>
              </div>
            </div>

            <div className="progress-step-layout">
              <div className="panel service-panel progress-main-panel">
                <div className="total-saved-banner">
                  <span className="tiny">Всего вы сэкономили</span>
                  <strong>{formatMoney(totalSaved)}</strong>
                </div>
                <div className="panel-title progress-main-title">
                  <div>
                    <h3>Как выглядит выгода по каждой категории</h3>
                    <p className="subcopy">
                      Шкала показывает прогноз доли трат по категории, а заполнение отражает ваш текущий кэшбэк.
                    </p>
                  </div>
                </div>
                <ProgressCards selectedItems={progressItems} />
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
