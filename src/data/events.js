export const initialAudit = [
  { time: "09:00", text: "Создано правило budget_guard_v4 для общего лимита." },
  { time: "10:30", text: "Путешествия подняты до 420 000 ₽, статус active." },
  { time: "12:10", text: "Маркетплейсы переведены в fallback 1%." },
];

export const initialEvents = [
  {
    title: "Маркетплейсы недоступны для драфта",
    text: "Категория исчерпала лимит и автоматически заменена на резервный сценарий 1%.",
    warning: true,
  },
  {
    title: "Аптеки доступны с ограничением",
    text: "Можно выбрать только до исчерпания остатка; сервер перепроверит лимит на подтверждении.",
    warning: false,
  },
];

export const initialAuditEvents = [
  { id: "evt-001", entity_type: "category", entity_id: "restaurants", action: "create", actor: "admin", created_at: "2026-02-15T09:00:00Z" },
  { id: "evt-002", entity_type: "category", entity_id: "travel", action: "create", actor: "admin", created_at: "2026-02-15T09:05:00Z" },
  { id: "evt-003", entity_type: "category", entity_id: "pharmacy", action: "create", actor: "admin", created_at: "2026-02-15T09:10:00Z" },
  { id: "evt-004", entity_type: "rule", entity_id: "a1b2c3d4-1111-4aaa-bbbb-000000000001", action: "create", actor: "admin", created_at: "2026-02-16T10:00:00Z" },
  { id: "evt-005", entity_type: "rule", entity_id: "a1b2c3d4-2222-4aaa-bbbb-000000000002", action: "create", actor: "admin", created_at: "2026-02-16T10:05:00Z" },
  { id: "evt-006", entity_type: "admin", entity_id: "moderator_1", action: "create", actor: "admin", created_at: "2026-02-18T14:00:00Z" },
  { id: "evt-007", entity_type: "admin", entity_id: "moderator_2", action: "create", actor: "admin", created_at: "2026-02-20T11:30:00Z" },
  { id: "evt-008", entity_type: "category", entity_id: "restaurants", action: "update", actor: "admin", created_at: "2026-02-20T11:00:00Z" },
  { id: "evt-009", entity_type: "category", entity_id: "travel", action: "update", actor: "moderator_1", created_at: "2026-03-01T10:00:00Z" },
  { id: "evt-010", entity_type: "category", entity_id: "beauty", action: "update", actor: "moderator_2", created_at: "2026-03-02T16:30:00Z" },
  { id: "evt-011", entity_type: "category", entity_id: "grocery", action: "update", actor: "admin", created_at: "2026-03-04T10:45:00Z" },
  { id: "evt-012", entity_type: "category", entity_id: "restaurants", action: "update", actor: "moderator_1", created_at: "2026-03-05T14:30:00Z" },
  { id: "evt-013", entity_type: "rule", entity_id: "a1b2c3d4-7777-4aaa-bbbb-000000000007", action: "create", actor: "admin", created_at: "2026-03-06T09:00:00Z" },
  { id: "evt-014", entity_type: "category", entity_id: "fuel", action: "update", actor: "moderator_1", created_at: "2026-03-09T11:00:00Z" },
  { id: "evt-015", entity_type: "category", entity_id: "restaurants", action: "update", actor: "admin", created_at: "2026-03-10T09:15:00Z" },
  { id: "evt-016", entity_type: "category", entity_id: "marketplace", action: "update", actor: "admin", created_at: "2026-03-12T17:00:00Z" },
  { id: "evt-017", entity_type: "category", entity_id: "pharmacy", action: "update", actor: "admin", created_at: "2026-03-12T08:20:00Z" },
  { id: "evt-018", entity_type: "category", entity_id: "marketplace", action: "update", actor: "admin", created_at: "2026-03-14T08:00:00Z" },
  { id: "evt-019", entity_type: "client", entity_id: "1001", action: "selection", actor: "system", created_at: "2026-03-14T12:30:00Z" },
  { id: "evt-020", entity_type: "client", entity_id: "1042", action: "selection", actor: "system", created_at: "2026-03-14T13:15:00Z" },
];
