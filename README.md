# Stylistic Devices Quiz

Одностраничный квиз по стилистическим устройствам английского языка. Приглашение от Adel, имя, режим и количество вопросов, квиз, результат, промахи и лидерборд. Тёмная тема, локальный шрифт Allo, иконки Lucide.

Стек: Vite + React 18 + TypeScript. Состояние квиза живёт в reducer/context, в URL только `/privacy`.

## Локально

```sh
npm install
npm run dev        # http://localhost:5173/stylistic-quiz/
```

Проверка сборки:

```sh
npm run build
python3 -m http.server 8899   # открыть http://localhost:8899/dist/
```

Сборка использует `base: '/stylistic-quiz/'`, поэтому при проверке из корня репозитория откройте `/dist/`. Для GitHub Pages путь `/stylistic-quiz/` совпадает с именем репозитория.

## API и офлайн-фолбэк

Бэкенд: `https://stylistic-quiz-api.adelzaripov.workers.dev/api/v1` (константа `API_BASE` в `src/api/client.ts`). Флоу: `POST /sessions`, `POST /sessions/{id}/answers` на каждый Check, `GET /leaderboard?mode=&session=` на Results.

Если сеть недоступна или сервер отвечает 5xx, прогон молча идёт по локальному банку из `src/data/questions.ts`, лидерборд берётся из `src/data/leaderboard.ts`, запросы к API прекращаются до конца прогона. Имя, отклонённое сервером (`422 name_rejected`), показывается текстом под полем.

## Деплой

### Cloudflare Pages

Проект уже подготовлен: `wrangler.toml` (`name = "stylistic-quiz"`, `pages_build_output_dir = "dist"`).

```sh
npm run build
npx wrangler pages deploy dist --project-name=stylistic-quiz
```

Адрес: https://stylistic-quiz.pages.dev

### GitHub Pages

Сборка кладётся в `dist`, пути в HTML относительные, `.nojekyll` уже в `public/`.

```sh
npm run build
git add -A
git commit -m "Build quiz"
git push origin main
```

В настройках репозитория: Settings → Pages → Source: Deploy from a branch, branch `main`, папка `/ (root)` не подойдёт, нужен каталог со сборкой. Вариант без ветки `gh-pages`:

```sh
npm run build
npx gh-pages -d dist
```

Адрес: https://adelechik.github.io/stylistic-quiz/

## Структура

```
src/main.tsx, src/App.tsx
src/state/quizReducer.ts, src/state/QuizContext.tsx
src/screens/ (Invitation, Name, Gateway, Quiz, Results, Missed, Privacy)
src/components/ (KindBadge, FeedbackPanel, Ring, LeaderboardRow, OniLogo)
src/data/questions.ts (226 вопросов, локальный грейд), src/data/leaderboard.ts (мок-лидерборд)
src/styles/tokens.css (дизайн-токены), src/styles/app.css
src/api/client.ts (API_BASE и три ручки), src/lib/ (storage, share, navigation)
src/assets/fonts/allo.woff2, src/assets/oni-logo.svg
public/.nojekyll
```

## Данные

`src/data/questions.ts` собран из `bank.json` (226 записей: 52 определения и 174 примера). Поля записи: `group`, `family`, `cat`, `answer`, `kind`, `prompt`, `text`, `explain`, плюс `options` и `correct_index` для офлайн-грейда. Варианты с сервера приходят уже перетасованными и повторно не шаффлятся.
