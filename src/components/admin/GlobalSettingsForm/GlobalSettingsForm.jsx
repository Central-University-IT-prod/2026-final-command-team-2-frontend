import { useEffect, useState } from "react";
import { adminApi, ApiError } from "@/api";
import { useAdminToast } from "@/context/AdminToastContext";
import "./GlobalSettingsForm.css";

const FIELD_LABELS = {
  max_selection_count: "Количество категорий",
  all_categories: "Количество отображаемых категорий",
};

function parseApiError(error) {
  if (!(error instanceof ApiError)) return error.message || "Не удалось связаться с сервером.";

  if (error.status === 401) return "Сессия истекла. Войдите заново.";
  if (error.status === 403) return "У вас нет прав для этого действия.";
  if (error.status === 404) return "Настройки не найдены.";

  if (error.status === 422 && error.fieldErrors?.length) {
    return error.fieldErrors
      .map((fe) => `${FIELD_LABELS[fe.field] || fe.field}: ${fe.issue}`)
      .join(". ");
  }

  if (error.status === 409) return "Конфликт данных. Настройки были изменены другим администратором.";

  return error.message || "Произошла ошибка. Попробуйте позже.";
}

export default function GlobalSettingsForm({ state, actions }) {
  const { showToast } = useAdminToast();
  const [maxSelectionCount, setMaxSelectionCount] = useState(state?.maxSelectionCount ?? 5);
  const [visibleCategoryCount, setVisibleCategoryCount] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadSettings() {
      const token = localStorage.getItem("admin_token");
      if (!token) {
        return;
      }

      setIsLoading(true);

      try {
        const data = await adminApi.getSettings();
        if (!isMounted || !data) {
          return;
        }

        const nextSettings = {
          max_selection_count: Number(data.max_selection_count ?? state?.maxSelectionCount ?? 5),
          all_categories: Number(data.all_categories ?? 5),
        };

        setMaxSelectionCount(nextSettings.max_selection_count);
        setVisibleCategoryCount(nextSettings.all_categories);
        actions?.updateGlobalSettings?.(nextSettings);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          return;
        }

        if (isMounted) {
          showToast("error", parseApiError(err));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      isMounted = false;
    };
  }, [actions, showToast, state?.maxSelectionCount]);

  const handleSave = async () => {
    const token = localStorage.getItem("admin_token");
    if (!token) {
      showToast("error", "Токен администратора не найден. Войдите заново.");
      return;
    }

    const normalizedMaxSelectionCount = Number(maxSelectionCount);
    const normalizedVisibleCategoryCount = Number(visibleCategoryCount);

    if (normalizedMaxSelectionCount < 1 || normalizedVisibleCategoryCount < 1) {
      showToast("error", "Оба значения должны быть больше нуля.");
      return;
    }

    if (normalizedVisibleCategoryCount < normalizedMaxSelectionCount) {
      showToast("error", "Показываемых категорий не может быть меньше, чем доступно для выбора.");
      return;
    }

    setIsSaving(true);

    try {
      const data = await adminApi.updateSettings({
        max_selection_count: normalizedMaxSelectionCount,
        all_categories: normalizedVisibleCategoryCount,
      });

      const nextSettings = {
        max_selection_count: data?.max_selection_count ?? normalizedMaxSelectionCount,
        all_categories: data?.all_categories ?? normalizedVisibleCategoryCount,
      };

      setMaxSelectionCount(nextSettings.max_selection_count);
      setVisibleCategoryCount(nextSettings.all_categories);
      actions?.updateGlobalSettings?.(nextSettings);

      showToast("success", "Настройки сохранены.");
    } catch (err) {
      showToast("error", parseApiError(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-form">
      <div className="settings-section">
        <div className="form-field">
          <label>Максимум категорий для выбора</label>
          <div className="input-with-suffix">
            <input
              type="number"
              min="1"
              value={maxSelectionCount}
              onChange={(e) => setMaxSelectionCount(Number(e.target.value))}
            />
            <span className="suffix">шт.</span>
          </div>
          <p className="helper">
            Сколько категорий кэшбэка пользователь может выбрать за период
          </p>
        </div>

        <div className="form-field">
          <label>Сколько категорий показывать пользователю</label>
          <div className="input-with-suffix">
            <input
              type="number"
              min="1"
              value={visibleCategoryCount}
              onChange={(e) => setVisibleCategoryCount(Number(e.target.value))}
            />
            <span className="suffix">шт.</span>
          </div>
          <p className="helper">
            Сколько категорий попадёт в список доступных предложений на пользовательском экране
          </p>
        </div>
      </div>

      <button className="primary-button" onClick={handleSave} disabled={isSaving || isLoading}>
        {isLoading ? "Загружаем..." : isSaving ? "Сохраняем..." : "Сохранить настройки"}
      </button>
    </div>
  );
}
