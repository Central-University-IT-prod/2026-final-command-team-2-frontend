# Docker и Docker Compose - Руководство

## Оглавление
- [Быстрый старт](#быстрый-старт)
- [Режимы работы](#режимы-работы)
- [CI/CD Pipeline](#cicd-pipeline)
- [Настройка деплоя](#настройка-деплоя)

## Быстрый старт

### Предварительные требования
- Docker >= 20.10
- Docker Compose >= 2.0 (v2 входит в Docker Desktop)

**Windows:** установите [Docker Desktop](https://www.docker.com/products/docker-desktop/) и **запустите его**. Перед любыми командами `docker-compose` или `docker` убедитесь, что Docker Desktop запущен и в трее отображается как работающий (иконка без ошибки). Иначе возникнет ошибка вида: `open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`.

### Разработка (Development)

Запуск в режиме разработки с hot reload:

```bash
docker-compose --profile dev up
```

Приложение будет доступно по адресу: http://localhost:5173

### Production (локально)

Запуск production-версии локально:

```bash
docker-compose --profile prod up --build
```

Приложение будет доступно по адресу: http://localhost:80

### Preview

Тестирование production сборки с Vite preview:

```bash
docker-compose --profile preview up
```

Приложение будет доступно по адресу: http://localhost:4173

## Режимы работы

### Development режим

**Особенности:**
- Hot Module Replacement (HMR)
- Volume mounting для мгновенного отражения изменений
- Не требует пересборки при изменении кода

**Команды:**
```bash
# Запуск
docker-compose --profile dev up

# Остановка
docker-compose --profile dev down

# Перезапуск
docker-compose --profile dev restart
```

### Production режим

**Особенности:**
- Multi-stage build для оптимизации размера образа
- Nginx для раздачи статических файлов
- Gzip сжатие
- Кэширование статических ресурсов
- Security headers

**Команды:**
```bash
# Сборка и запуск
docker-compose --profile prod up --build

# Запуск в фоновом режиме
docker-compose --profile prod up -d

# Просмотр логов
docker-compose --profile prod logs -f

# Остановка
docker-compose --profile prod down
```

### Ручная сборка Docker образа

```bash
# Сборка образа
docker build -t cashback-demo:latest .

# Запуск контейнера
docker run -d -p 80:80 --name cashback-demo cashback-demo:latest

# Просмотр логов
docker logs -f cashback-demo

# Остановка и удаление
docker stop cashback-demo
docker rm cashback-demo
```

## CI/CD Pipeline

### Этапы пайплайна

1. **Build** - Сборка приложения с помощью Vite
2. **Test** - Запуск тестов (настраивается)
3. **Docker Build** - Сборка и публикация Docker образа в GitLab Container Registry
4. **Deploy** - Деплой на production сервер (требует ручного запуска)

### Переменные окружения для GitLab CI

Настройте следующие переменные в `Settings > CI/CD > Variables`:

| Переменная | Описание | Обязательная |
|------------|----------|--------------|
| `CI_REGISTRY` | Адрес Docker registry (auto) | ✅ |
| `CI_REGISTRY_USER` | Пользователь registry (auto) | ✅ |
| `CI_REGISTRY_PASSWORD` | Пароль registry (auto) | ✅ |
| `CI_REGISTRY_IMAGE` | Имя образа (auto) | ✅ |
| `SSH_PRIVATE_KEY` | SSH ключ для деплоя | ❌ |
| `DEPLOY_SERVER` | IP/домен сервера | ❌ |
| `DEPLOY_USER` | Пользователь на сервере | ❌ |

### Автоматический деплой

**На каких ветках срабатывает:**
- `master` - автоматическая сборка и публикация Docker образа
- `dev` - только сборка и тесты
- `merge_requests` - только сборка и тесты

**Деплой на production:**
- Запускается вручную через GitLab UI
- Только из ветки `master`

## Настройка деплоя

### Шаг 1: Подготовка сервера

На production сервере установите Docker:

```bash
# Ubuntu/Debian
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
```

### Шаг 2: SSH доступ

Сгенерируйте SSH ключ для GitLab CI:

```bash
ssh-keygen -t ed25519 -C "gitlab-ci" -f gitlab-ci-key
```

Добавьте публичный ключ на сервер:

```bash
ssh-copy-id -i gitlab-ci-key.pub user@your-server.com
```

Добавьте приватный ключ в GitLab Variables:
- Переменная: `SSH_PRIVATE_KEY`
- Значение: содержимое файла `gitlab-ci-key`

### Шаг 3: Настройка переменных GitLab

В `Settings > CI/CD > Variables` добавьте:

1. `SSH_PRIVATE_KEY` - приватный SSH ключ
2. `DEPLOY_SERVER` - IP или домен сервера (например, `example.com`)
3. `DEPLOY_USER` - пользователь на сервере (например, `deploy`)

### Шаг 4: Ручной запуск деплоя

1. Перейдите в `CI/CD > Pipelines`
2. Выберите нужный pipeline из ветки `master`
3. Нажмите на кнопку play (▶️) рядом с `deploy:production`

## Структура файлов

```
.
├── Dockerfile              # Multi-stage build для production
├── docker-compose.yml      # Конфигурация для dev/prod/preview
├── .dockerignore          # Исключения для Docker сборки
├── nginx.conf             # Конфигурация Nginx для production
├── .gitlab-ci.yml         # CI/CD pipeline
└── vite.config.js         # Настроен для работы в Docker
```

## Полезные команды

### Docker

```bash
# Просмотр запущенных контейнеров
docker ps

# Просмотр всех контейнеров
docker ps -a

# Просмотр образов
docker images

# Удаление неиспользуемых образов и контейнеров
docker system prune -a

# Вход в контейнер
docker exec -it cashback-demo-dev sh
```

### Docker Compose

```bash
# Просмотр статуса сервисов
docker-compose ps

# Просмотр логов всех сервисов
docker-compose logs

# Остановка всех сервисов
docker-compose down

# Удаление volumes
docker-compose down -v

# Пересборка без кэша
docker-compose build --no-cache
```

## Troubleshooting

### Ошибка: "The system cannot find the file specified" / dockerDesktopLinuxEngine (Windows)

**Причина:** Docker daemon не запущен — Docker Desktop не установлен, не запущен или ещё не готов.

**Решение:**
1. Установите [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/).
2. Запустите Docker Desktop из меню Пуск и дождитесь полной загрузки (в трее иконка без предупреждений).
3. В терминале выполните `docker info` — если команда выполняется без ошибок, можно запускать `docker-compose --profile dev up`.

### Hot reload не работает в Docker

Проблема решена в `vite.config.js`:
```javascript
watch: {
  usePolling: true, // Необходимо для Docker
}
```

### Порт уже занят

Измените порт в `docker-compose.yml`:
```yaml
ports:
  - "8080:5173"  # вместо 5173:5173
```

### Ошибка при сборке Docker образа

Убедитесь, что `.dockerignore` настроен правильно и очистите Docker cache:
```bash
docker builder prune
```

### Предупреждение "the attribute version is obsolete"

В современных версиях Docker Compose атрибут `version` в `docker-compose.yml` не используется и игнорируется. В этом проекте он удалён — предупреждение не появится.

## Оптимизация

### Размер образа

Текущая многоэтапная сборка использует:
- **Builder stage**: `node:20-alpine` (~170MB)
- **Production stage**: `nginx:alpine` (~40MB)

Финальный образ: ~40-50MB

### Кэширование слоев

Docker кэширует слои. Порядок в Dockerfile оптимизирован:
1. Копирование `package*.json`
2. Установка зависимостей
3. Копирование исходного кода
4. Сборка приложения

Это позволяет не переустанавливать зависимости при изменении кода.

## Безопасность

### Nginx конфигурация

В `nginx.conf` настроены security headers:
- `X-Frame-Options`: защита от clickjacking
- `X-Content-Type-Options`: защита от MIME sniffing
- `X-XSS-Protection`: защита от XSS атак

### Переменные окружения

Никогда не храните секреты в коде. Используйте:
- GitLab CI/CD Variables для CI/CD
- Docker secrets для production
- `.env` файлы (добавлены в `.dockerignore`)

## Поддержка

При возникновении проблем:
1. Проверьте логи: `docker-compose logs`
2. Проверьте статус: `docker-compose ps`
3. Пересоберите образы: `docker-compose build --no-cache`
