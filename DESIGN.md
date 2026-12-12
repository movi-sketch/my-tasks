---
version: "alpha"
name: "Мои задачи — Dark Studio"
description: "Тёмный компактный интерфейс личного трекера: матовые поверхности, один тёплый акцент, круглые чекбоксы."

colors:
  primary: "#F2552C"
  on-primary: "#121212"
  primary-hover: "#E04A21"
  primary-soft: "#F2A48F"
  primary-soft-hover: "#EC9782"
  on-primary-soft: "#121212"
  background: "#232323"
  surface: "#2C2C2C"
  surface-raised: "#353535"
  surface-overlay: "#1E1E1E"
  border: "#3D3D3D"
  border-strong: "#4B4B4B"
  text-primary: "#E8E8E6"
  text-secondary: "#A0A09C"
  text-muted: "#96968F"
  danger: "#E4574C"
  on-danger: "#121212"
  priority-high: "#E4574C"
  priority-normal: "#8C8C88"
  priority-low: "#6FBF73"
  priority-high-surface: "#3A2422"
  priority-normal-surface: "#2C2C2B"
  priority-low-surface: "#22302A"
  badge-surface: "#3A3128"
  badge-text: "#E9C48F"
  overlay: "#00000066"

typography:
  display-lg:
    fontFamily: Inter
    fontSize: 34px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.02em
  title-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
  body-strong:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 500
    lineHeight: 22px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.02em
  caption-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  button-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px

rounded:
  sm: 6px
  md: 10px
  lg: 14px
  xl: 20px
  full: 999px

spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px

components:
  button-primary:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.on-primary-soft}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 8px
    height: 36px
  button-primary-hover:
    backgroundColor: "{colors.primary-soft-hover}"
    textColor: "{colors.on-primary-soft}"
  button-accent:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 8px
    height: 36px
  button-accent-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 8px
    height: 36px
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.sm}"
    size: 32px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-danger}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 8px
    height: 36px
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 8px
    height: 36px
  textarea:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 10px
  checkbox:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 18px
  tab-active:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 6px
  tab-inactive:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 6px
  menu:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 6px
  dialog:
    backgroundColor: "{colors.surface-overlay}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.lg}"
    padding: 24px
    width: 520px
  toast:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  badge:
    backgroundColor: "{colors.badge-surface}"
    textColor: "{colors.badge-text}"
    typography: "{typography.caption-sm}"
    rounded: "{rounded.full}"
    padding: 2px
  task-high:
    backgroundColor: "{colors.priority-high-surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  task-normal:
    backgroundColor: "{colors.priority-normal-surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  task-low:
    backgroundColor: "{colors.priority-low-surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  trash:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.full}"
    size: 56px
  trash-active:
    backgroundColor: "#4A2A26"
    rounded: "{rounded.full}"
    size: 56px
  empty-state:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 24px
  divider:
    backgroundColor: "{colors.border}"
    height: 1px
    width: 100%
  divider-strong:
    backgroundColor: "{colors.border-strong}"
    height: 1px
    width: 100%
  task-created:
    textColor: "{colors.text-muted}"
    typography: "{typography.caption-sm}"
  priority-bar-high:
    backgroundColor: "{colors.priority-high}"
    width: 4px
  priority-bar-normal:
    backgroundColor: "{colors.priority-normal}"
    width: 4px
  priority-bar-low:
    backgroundColor: "{colors.priority-low}"
    width: 4px
  dialog-overlay:
    backgroundColor: "{colors.overlay}"
    width: 100%
    height: 100%
---

## История версий

| Версия | Дата | Статус | Что изменилось |
|---|---|---|---|
| 1.0 «Dark Studio» | 2026-11-10 | реализована в коде | тёмная тема, коралловый акцент, Inter, плашки по приоритету |
| 2.0 «Paper Journal» | 2026-11-21 | реализована в коде | светлая бумажная тема, Cormorant Garamond + Inter, оранжевый акцент, пастельные плашки, полоса геймификации |
| 2.1 «Заметки за неделю» | 2026-12-11 | реализована в коде | нижняя навигация, экран заметок, панель форматирования и пастельные хайлайты |
| 2.2 «Aweek» | 2026-12-12 | реализована в коде | логотип Aweek: монограмма и wordmark в шапке и на входе |

Ниже сначала сохранён исходный вариант 1.0, затем добавлен целевой вариант 2.0 — история
доработок остаётся видимой.

## Overview

Тихий тёмный интерфейс, который не спорит с содержимым: матовые поверхности, волосяные
границы, один тёплый акцент. Ощущение — рабочий стол дизайнера: плотно, спокойно, без
декоративных градиентов, иллюстраций и тяжёлых теней.

Компоновка остаётся прежней: одна колонка 720px, шапка, панель вкладок, список плашек,
страница задачи, три диалога, корзина в левом нижнем углу. Из образца берём только
визуальный язык — цвет, типографику, плотность и форму чекбоксов.

**Статус:** согласован 2026-11-10. Применяется в итерации 3 вместе с переходом на shadcn/ui
([PLAN-03.md](./PLAN-03.md)); на момент сохранения код проекта не изменён. Текст на акцентной
кнопке — #121212 (5.45:1, WCAG AA); белый на коралле отклонён.

## Colors

Основа — нейтральная тёмная шкала без чистого чёрного.

- **Primary (#F2552C):** яркий акцент — активный чекбокс, фокус, кнопки действий в тостах.
  Текст на акценте — почти чёрный **#121212** (5.45:1); белый даёт 3.44:1 и не проходит WCAG AA.
- **Primary-soft (#F2A48F):** главная кнопка «+ Добавить задачу» — пастельная, не перетягивает
  внимание; текст #121212 (9.2:1), при наведении #EC9782.
- **Background (#232323)** — фон страницы; **Surface (#2C2C2C)** — панели, меню, плашка
  корзины; **Surface-raised (#353535)** — поля ввода, вкладки, тосты; **Surface-overlay
  (#1E1E1E)** — диалоги.
- **Text:** #E8E8E6 для заголовков и названий, #A0A09C для вторичного текста, #96968F
  для подписей и служебных отметок (4.69:1 на surface).
- **Priority:** красный #E4574C, серый #8C8C88, зелёный #6FBF73 используются только
  как полоса 4px слева и приглушённый фон плашки (#3A2422 / #2C2C2B / #22302A);
  насыщенные цвета заливкой не используются.
- **Danger (#E4574C):** только деструктивные действия; текст на нём #121212 (5.14:1).

## Typography

Inter во всех ролях, без курсивов и декоративных начертаний.

- **display-lg:** 34px / 400 / −0.02em — заголовок «Мои задачи» и название задачи.
- **title-md:** 20px / 500 — заголовки диалогов.
- **body-md:** 15px / 400 — названия и текст задач.
- **body-strong:** 15px / 500 — важные акценты в тексте.
- **label-sm:** 12px / 500 / +0.02em — подписи полей и вкладки.
- **caption-sm:** 12px / 400 — «Создано: …», счётчики, подсказки.

## Layout

Одна колонка максимум 720px, боковые поля 20px, вертикальный ритм 8/12/16/24/32px.
Порядок блоков: заголовок с счётчиком, кнопка «+ Добавить задачу» на всю ширину колонки,
панель вкладок на всю ширину, «бургер» сортировки на всю ширину под вкладками, список плашек.
Отступы между уровнями 10–20px.

Плотность: плашка задачи 12px по вертикали и 14px по горизонтали, промежуток между
плашками 8px, строка вкладок 32px. Модальные окна — ширина 520px, поля 24px, футер
с кнопками в один ряд справа.

Анимации — только функциональные: 150ms ease на фон, границу и цвет; без «пружин»
и параллакса.

## Elevation & Depth

Глубина создаётся разницей фонов и границей 1px (#3D3D3D), а не тенями.
Единственная допустимая тень — у диалогов и тостов: 0 24px 48px rgba(0, 0, 0, 0.45).
Оверлей диалога — #00000066.

## Shapes

Скругления: 6px — кнопки и поля, 10px — плашки задач, меню, тосты, 14px — диалоги,
круг 999px — чекбоксы, бейдж «Пример», корзина.

Чекбокс круглый: обводка 1.5px цветом #8C8C88, при наведении — #A0A09C, при отметке —
заливка #F2552C и галочка #121212 (тёмная, по правилу «не белый на коралле»). Квадратных чекбоксов нет.

## Components

**Кнопки.** Главная — пастельная primary-soft (#F2A48F) с тёмным текстом, на всю ширину колонки,
высота 36px, радиус 6px. Яркий коралл primary — только для акцентных действий (кнопка в тосте,
активный чекбокс), не для большой кнопки. Вторичная — surface-raised. Иконочная — прозрачный фон,
32×32px, цвет text-secondary, при наведении surface-raised. Деструктивная — заливка danger,
только в диалогах удаления.

**Бургер сортировки.** Кнопка на всю ширину колонки, высота 36px, surface, иконка ☰ слева,
подпись режима, шеврон справа; меню — surface-raised, радиус 10px.

**Поля.** Фон surface-raised, без тени, граница 1px transparent, при фокусе — обводка
primary 1px и свечение 0 0 0 3px rgba(242, 85, 44, 0.18). Ошибка — обводка danger и текст
12px цветом danger. Нативный date-input сохраняет своё оформление.

**Вкладки.** Контейнер — прозрачный, растянут на всю ширину колонки; три вкладки равной ширины,
активная — surface-raised, радиус 6px, счётчик — 12px (`caption-sm`) на surface.

**Меню сортировки.** surface-raised, радиус 10px, пункт 32px, активный — primary-текст
и галочка, разделителей нет.

**Диалоги.** Surface-overlay, радиус 14px, заголовок title-md, тело body-md, футер справа.
Тот же диалог используется и для подтверждения, и для формы новой задачи.

**Плашка задачи.** Фон по приоритету (task-high / task-normal / task-low), полоса 4px
слева цветом priority-*, радиус 10px, название 15px text-primary, метаданные 12px
text-secondary, «Создано: …» 12px text-muted, выполненные — зачёркивание и text-muted.

**Тост.** Снизу по центру, surface-raised, радиус 10px, текст body-md, кнопка действия
primary 14px/500.

**Баннер хранилища.** Фон #3A3128, текст #E9C48F, радиус 10px, иконка предупреждения.

**Корзина.** Круг 56px, surface, иконка text-secondary. При перетаскивании: заливка #4A2A26,
обводка danger 1px, свечение 0 0 0 4px rgba(228, 87, 76, 0.20), иконка #FF7A6B, увеличение до 1.12.

**Пустое состояние.** Surface, пунктирная граница 1px #3D3D3D, радиус 10px, заголовок
body-strong, подсказка caption-sm.

## Do's and Don'ts

**Do**

- Держать один яркий акцент — коралл: чекбокс, фокус, действие в тосте. Главная кнопка —
  пастельная, чтобы не перетягивать внимание.
- Главные действия и переключатели — полноширинные блоки в колонке, один под другим.
- Использовать границы и разницу фонов вместо теней.
- Сохранять контраст текста к фону не ниже 4.5:1.
- Держать ритм 8/12/16/24/32 и одинаковую высоту кнопок и полей (36px).
- Оставлять круглые чекбоксы и тонкую полосу приоритета слева.
- На акцентной и деструктивной кнопках использовать текст #121212, не белый.

**Don't**

- Не использовать чистый чёрный (#000000) и чистый белый (#FFFFFF) как фоны.
- Не добавлять градиенты, иллюстрации и hero-баннеры в интерфейс.
- Не использовать больше одной тени на экран.
- Не заливать плашки насыщенным цветом приоритета — только приглушённый фон.
- Не красить большую кнопку в насыщенный коралл — только пастель primary-soft.
- Не переносить из образца сайдбар, проекты, теги, календарь, счётчики All/Inbox, док и
  окно macOS.
- Не менять компоновку, тексты и сценарий; не добавлять функции.
- Не вводить иконки помимо lucide и эмодзи в интерфейсе.

---

# Версия 2.0 — «Paper Journal» (2026-11-21)

Реализованная версия: светлая бумажная тема, Cormorant Garamond + Inter, оранжевый акцент
и полоса геймификации. Согласована и внедрена в код 2026-11-21; раздел версии 1.0 сохранён
выше как история без изменений. Полный текст v2 — ниже.

## Токены v2

```yaml
version: "2.0"
name: "Мои задачи — Paper Journal"
description: "Светлый редакционный интерфейс личного трекера: тёплая бумага, чернильная антиква, оранжевый акцент и пастельные плашки приоритета."

colors:
  background: "#EDEAE3"
  surface: "#FFFDF8"
  surface-muted: "#F4F0E8"
  text-primary: "#141210"
  text-secondary: "#5F5B54"
  text-muted: "#6B665E"
  border: "#DDD8CF"
  border-strong: "#C9C2B6"
  primary: "#DF5B34"
  primary-hover: "#C94A27"
  primary-text: "#B8431F"
  primary-soft: "#F7C6B0"
  on-primary: "#141210"
  danger: "#CD2C54"
  danger-text: "#C2264A"
  on-danger: "#FFFDF8"
  priority-high: "#CD2C54"
  priority-high-surface: "#F7DEE2"
  priority-high-border: "#E8BEC7"
  priority-normal: "#5167F4"
  priority-normal-surface: "#E4E7FA"
  priority-normal-border: "#C9CFF1"
  priority-low: "#2DDF9B"
  priority-low-surface: "#D9F4E8"
  priority-low-border: "#B9E6D2"
  badge-surface: "#F1E5CB"
  badge-text: "#5F4B22"
  overlay: "#14121066"
  toast-surface: "#1B1917"
  toast-text: "#F5F2EC"

typography:
  display-xl:
    fontFamily: "Cormorant Garamond"
    fontSize: 44px
    fontWeight: 400
    lineHeight: 46px
    letterSpacing: -0.02em
  display-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 44px
    letterSpacing: -0.02em
  display-number:
    fontFamily: "Cormorant Garamond"
    fontSize: 44px
    fontWeight: 500
    lineHeight: 44px
    letterSpacing: -0.02em
  title-md:
    fontFamily: "Cormorant Garamond"
    fontSize: 26px
    fontWeight: 500
    lineHeight: 30px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
  body-strong:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 500
    lineHeight: 22px
  task-title:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 500
    lineHeight: 22px
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.08em
  caption-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  button-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  tab-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px

rounded:
  xs: 4px
  sm: 6px
  md: 10px
  lg: 14px
  xl: 20px
  full: 999px

spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px

components:
  button-primary:
    backgroundColor: "{colors.text-primary}"
    textColor: "{colors.surface}"
    typography: "{typography.button-md}"
    rounded: "{rounded.full}"
    padding: 12px
    height: 44px
  button-primary-hover:
    backgroundColor: "#2A2723"
    textColor: "{colors.surface}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 8px
    height: 40px
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.sm}"
    size: 36px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-danger}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 8px
    height: 40px
  input:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 10px
    height: 40px
  textarea:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 10px
  checkbox:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 18px
  tab-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.tab-md}"
    rounded: "{rounded.sm}"
    padding: 6px
    height: 40px
  tab-inactive:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    typography: "{typography.tab-md}"
    rounded: "{rounded.sm}"
    padding: 6px
    height: 40px
  menu:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 6px
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.lg}"
    padding: 24px
    width: 520px
  toast:
    backgroundColor: "{colors.toast-surface}"
    textColor: "{colors.toast-text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  badge:
    backgroundColor: "{colors.badge-surface}"
    textColor: "{colors.badge-text}"
    typography: "{typography.caption-sm}"
    rounded: "{rounded.full}"
    padding: 2px
  task-high:
    backgroundColor: "{colors.priority-high-surface}"
    borderColor: "{colors.priority-high-border}"
    barColor: "{colors.priority-high}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  task-normal:
    backgroundColor: "{colors.priority-normal-surface}"
    borderColor: "{colors.priority-normal-border}"
    barColor: "{colors.priority-normal}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  task-low:
    backgroundColor: "{colors.priority-low-surface}"
    borderColor: "{colors.priority-low-border}"
    barColor: "{colors.priority-low}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 12px
  priority-bar-high:
    backgroundColor: "{colors.priority-high}"
    width: 4px
  priority-bar-normal:
    backgroundColor: "{colors.priority-normal}"
    width: 4px
  priority-bar-low:
    backgroundColor: "{colors.priority-low}"
    width: 4px
  trash:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.full}"
    size: 56px
  trash-active:
    backgroundColor: "{colors.priority-high-surface}"
    textColor: "{colors.danger}"
    rounded: "{rounded.full}"
    size: 56px
  empty-state:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 24px
  progress-track:
    backgroundColor: "{colors.border}"
    height: 6px
    rounded: "{rounded.full}"
  progress-fill:
    backgroundColor: "{colors.primary}"
    height: 6px
    rounded: "{rounded.full}"
  xp-progress-track:
    backgroundColor: "{colors.border}"
    height: 2px
    rounded: "{rounded.full}"
  xp-progress-fill:
    backgroundColor: "{colors.text-primary}"
    height: 2px
    rounded: "{rounded.full}"
  divider:
    backgroundColor: "{colors.border}"
    height: 1px
    width: 100%
  divider-strong:
    backgroundColor: "{colors.border-strong}"
    height: 1px
    width: 100%
  task-created:
    textColor: "{colors.text-muted}"
    typography: "{typography.caption-sm}"
  dialog-overlay:
    backgroundColor: "{colors.overlay}"
    width: 100%
    height: 100%
```

## Overview

Тихий бумажный ежедневник, а не дашборд. Основа — тёплый кремовый фон, белые листы,
почти чёрные чернила и один оранжевый акцент. Крупная антиква задаёт литературный
характер, Inter держит интерфейс собранным. Плотность выше, чем в референсе чтения,
но воздух остаётся: тонкие линии, крупные поля, никаких декоративных иллюстраций.

Компоновка не меняется: одна колонка 720px, шапка с заголовком и счётчиком, новая
компактная полоса геймификации, кнопка добавления, вкладки, сортировка, список плашек,
корзина в левом нижнем углу. Страница задачи и три диалога остаются прежними.

**Статус:** реализован 2026-11-21. Заменяет тёмную тему «Dark Studio»; геймификация
описана в [PRD.md](./PRD.md), раздел 12.

## Colors

Основа — тёплая бумажная шкала без холодных серых и без чистого чёрного.

- **Background (#EDEAE3)** — фон страницы, «бумага». **Surface (#FFFDF8)** — белые
  листы: карточки, поля, меню, диалоги, корзина. **Surface-muted (#F4F0E8)** — поля
  ввода и неактивные подложки.
- **Text:** #141210 для заголовков и названий, #5F5B54 для описаний и метаданных,
  #6B665E для подписей и служебных отметок (4.7:1 на бумаге).
- **Primary (#DF5B34):** единственный яркий акцент — дневная шкала, огонёк серии,
  активный чекбокс, фокус. Для мелкого текста на бумаге используем **primary-text
  (#B8431F)** — 4.5:1; сам #DF5B34 даёт 3.1:1 и годится только для графики и крупных
  элементов.
- **Primary-soft (#F7C6B0):** действие в тёмном тосте и мягкая подсветка; текст на
  нём — #141210 (12.2:1).
- **Danger (#CD2C54):** только удаление и просроченный срок; текст на заливке —
  #FFFDF8 (5.1:1). Для мелкого текста на пастельных плашках — **danger-text (#C2264A)**,
  4.5:1 на розовом фоне.
- **Priority:** высокий — малиновый #CD2C54, обычный — синий #5167F4, низкий —
  мятный #2DDF9B. Насыщенный цвет живёт только в полосе 4px; фон плашки — пастельный
  (#F7DEE2 / #E4E7FA / #D9F4E8). Текст на всех трёх фонах — #141210.
- **Badge:** горчичная бумага #F1E5CB с текстом #5F4B22 — только метка «Пример» и
  баннер хранилища.
- **Toast:** почти чёрный #1B1917 с тёплым текстом #F5F2EC; это единственная тёмная
  поверхность в интерфейсе.

Розовый #F05C9B из второго референса не используем: он стал бы вторым равноправным
акцентом. Горчичный остаётся только в бейдже и баннере.

**Контраст:** #141210 на бумаге — 15.6:1; #5F5B54 — 5.6:1; #6B665E — 4.7:1;
#B8431F — 4.5:1; #141210 на primary — 5.1:1; #FFFDF8 на danger — 5.1:1;
#141210 на мятном — 10.8:1. Белый текст на синем #5167F4 не используем (4.49:1).

## Typography

Cormorant Garamond — для крупных заголовков, названий экранов и цифр. Inter — для
всего интерфейса, текста задач, кнопок и подписей.

- **display-xl:** 44px / 46px / 400 / −0.02em — «Мои задачи» на списке.
- **display-lg:** 40px / 44px / 400 / −0.02em — название задачи на `/task/:id`.
- **display-number:** 44px / 44px / 500 / −0.02em — крупный процент дня.
- **title-md:** 26px / 30px / 500 / −0.01em — заголовки диалогов, пустые состояния.
- **body-md:** 15px / 22px / 400 — описания и текст.
- **body-strong:** 15px / 22px / 500 — число серии, важные акценты.
- **task-title:** 15px / 22px / 500 — название в плашке.
- **label-sm:** 11px / 16px / 500 / +0.08em, uppercase — «УРОВЕНЬ 2», подписи полей.
- **caption-sm:** 12px / 16px / 400 — «Создано: …», счётчики, XP, подсказки.
- **button-md:** 14px / 20px / 500 — кнопки.
- **tab-md:** 13px / 18px / 500 — вкладки и сортировка.

Правила: Cormorant — только 24px и выше, ниже — всегда Inter. Никакого курсива,
декоративных начертаний и serif в мелком тексте. Заголовки обычного веса, не жирные:
иерархия держится размером и воздухом. Uppercase — только для коротких микроподписей.
На узком экране display-xl → 32/36, display-lg → 30/34, display-number → 36/38.

## Layout

Одна колонка максимум 720px, боковые поля 20px, верх 40px, низ 96px. Шкала отступов:
4 / 8 / 12 / 16 / 24 / 32 / 48px.

Порядок блоков: заголовок «Мои задачи» и счётчик, полоса геймификации, кнопка
«+ Добавить задачу» на всю ширину, панель вкладок, «бургер» сортировки, список плашек.
Отступы: заголовок → счётчик 6px, счётчик → геймификация 20px, геймификация → кнопка
16px, кнопка → вкладки 12px, вкладки → сортировка 10px, сортировка → список 20px,
между плашками 8px.

Плотность: плашка 12px по вертикали и 14px по горизонтали; зазор между чекбоксом и
текстом 12px. Высота обычных кнопок и полей 40px, главной кнопки 44px, иконочной 36px,
вкладки 40px, чекбокса 18px, корзины 56px. Дневная шкала 6px, XP-шкала 2px. Диалоги —
520px, поля 24px, футер справа, кнопки 40px.

Анимации — только функциональные: 150ms ease на фон, границу и цвет; 240ms ease-out
на ширину шкал. `prefers-reduced-motion` отключает анимации шкал и масштабирование
корзины.

## Elevation & Depth

Глубина создаётся разницей фонов и границей 1px, а не тенями. Единственная допустимая
тень — у диалогов и тостов: `0 24px 48px rgba(20, 18, 16, 0.18)`. Оверлей диалога —
`#14121066`. Фокус — обводка primary 1px и свечение `0 0 0 3px rgba(223, 91, 52, 0.18)`.

## Shapes

Скругления: 4px — микробейджи; 6px — кнопки, поля, вкладки, меню; 10px — плашки
задач, меню, тосты, баннеры, пустые состояния; 14px — диалоги; 20px — крупные панели
(в v1 не используются); 999px — главная кнопка, чекбоксы, бейдж «Пример», корзина.

Чекбокс круглый: обводка 1.5px цветом #8C887E, при наведении — #A09B90, при отметке —
заливка #DF5B34 и тёмная галочка #141210. Квадратных чекбоксов нет.

## Components

### Buttons

- **Главная «+ Добавить задачу»:** тёмная заливка #141210, тёплый текст #FFFDF8,
  высота 44px, радиус 999px, на всю ширину колонки, 14/500. При наведении — #2A2723.
  Текст и плюс — как в PRD, без отдельной иконки.
- **Вторичная:** прозрачная или surface, граница border, высота 40px, радиус 6px.
- **Иконочная:** 36×36px, прозрачный фон, цвет text-secondary; при наведении —
  surface-muted.
- **Деструктивная:** заливка danger с текстом #FFFDF8, только в диалогах удаления.
- Оранжевую заливку для больших кнопок не используем: primary принадлежит шкале,
  огоньку, фокусу и чекбоксу.

### Page header

H1 «Мои задачи» — Cormorant 44/46, цвет text-primary. Подзаголовок «Активных: N из M» —
Inter 12, text-muted. Текст и порядок не меняются. Ниже идёт полоса геймификации, не
карточка.

### Gamification strip

```
УРОВЕНЬ 2   ▬▬▬ 20 / 100 XP                    [Flame] 4 дня
60%                                  Сегодня · 3 из 5
████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
```

- Верхняя строка: слева label `УРОВЕНЬ N` (label-sm, uppercase), мини-шкала XP 2px ×
  60px и «20 / 100 XP» (caption-sm); справа иконка `Flame` 20px и «4 дня» (14/500).
- Вторая строка: крупный процент display-number слева, подпись «Сегодня · 3 из 5»
  (caption-sm, text-muted) справа по базовой линии.
- Дневная шкала: 6px, трек border, заливка primary, радиус 999px; ширина меняется
  240ms ease-out.
- XP-шкала: 2px, заливка text-primary, трек border.
- Низ полосы — волосяная линия border; отступ до кнопки 16px.
- Огонёк: при серии 0 — контур text-muted; при 1+ — заливка primary. Число склоняется:
  «1 день», «2 дня», «5 дней».
- Процент 0% — шкала пустая; 100% — заполнена, процент окрашен primary-text.

### Tabs

Контейнер на всю ширину, прозрачный, граница 1px border, радиус 10px, внутренний отступ
3px. Три равные вкладки высотой 40px, tab-md; активная — surface с границей border и
радиусом 6px; неактивная — прозрачная, text-secondary. Счётчик — 12px text-muted,
у активной — text-primary.

### Sort menu

Кнопка на всю ширину, 40px, surface, граница border, радиус 10px: слева `Menu` 16px,
по центру режим (tab-md), справа `ChevronDown` 16px. Меню — surface, граница border,
радиус 10px, без тени. Пункт 36px; активный — primary-text и галочка.

### Task card

Фон по приоритету, граница 1px соответствующего priority-*-border, левая полоса 4px
насыщенного цвета, радиус 10px. Внутри: круглый чекбокс 18px, название task-title
text-primary, метаданные 12px text-secondary, «Создано: …» caption-sm text-muted внизу.

Выполненная: название зачёркнуто и text-muted, чекбокс с оранжевой заливкой.
Просроченный срок — danger, 500. Бейдж «Пример» — badge-surface / badge-text, радиус
999px, 11/500, отступ 2px 8px. Hover: граница border-strong, фон чуть светлее.
Перетаскивание: opacity 0.45 и пунктирная граница.

Приоритет не дублируется цветной пилюлей: только пастельный фон и полоса. Для
доступности приоритет озвучивается через `aria-label`/`title`.

### Checkbox

Круг 18px, обводка 1.5px #8C887E, при наведении — #A09B90. Отмечен: заливка primary,
галочка text-primary, без белой галочки. Фокус — оранжевое свечение.

### Empty state

Surface, пунктирная граница border, радиус 10px, поля 48px 24px, по центру. Заголовок
Cormorant 26/30, подсказка Inter 12 text-secondary. Кнопка внутри — вторичная или
тёмная pill. Тексты — строго из PRD.

### Trash

Круг 56px, surface, граница border, иконка text-secondary, opacity 0.55. При
перетаскивании: opacity 1, scale 1.08. При наведении задачи: фон priority-high-surface,
граница danger, свечение `0 0 0 4px rgba(205, 44, 84, 0.18)`, иконка danger.

### Dialogs

Surface, радиус 14px, внутренние отступы 24px, тень из раздела Elevation, оверлей.
Заголовок Cormorant 26/30, тело Inter 15/22, футер справа. Поля ввода: высота 40px, фон
surface-muted, граница 1px transparent, радиус 6px; фокус — primary и свечение; ошибка —
danger 12px. Кнопки диалога 40px, радиус 6px; деструктивная — danger с тёплым текстом.

### Toasts

Снизу по центру, toast-surface, текст toast-text, радиус 10px, поля 12px 16px, тень.
Действие «Отменить» — primary-soft, 14/500, без заливки. Тост уровня: «Новый уровень: N».

### Storage banner

badge-surface, текст badge-text, граница #E2CFA8, радиус 10px, иконка `TriangleAlert`.

### Task page

Хлебные крошки «← К списку задач» — 13px text-secondary. Заголовок — Cormorant 40/44,
подзаголовок — 12px text-muted. Переключатель «Выполнено» — белая pill с границей и
круглым чекбоксом. Форма — белая карточка surface, радиус 10px, поля 24px.
«Сохранить» — тёмная кнопка; «Отмена» — вторичная; «Удалить» — контурная danger, но
удаление только через диалог.

### Account

**Диалог регистрации/входа.** Та же поверхность, радиус 14px и тень, что у остальных диалогов;
ширина 420px, поля 24px. Заголовок — Cormorant 30/34, описание — Inter 13/20 text-secondary.
Поля email/пароль — 40px, `surface-muted`; основная кнопка — тёмная, на всю ширину; переключатель
«Войти / Зарегистрироваться» — 13px, `text-muted`, при наведении — `foreground`. Ошибка — danger 12px.
Закрытия по фону нет: пока сессии нет, диалог обязателен.

**Переключатель режима (уточнение 2026-12-11, реализовано).** По запросу пользователя цвет по
умолчанию — `text-muted` (бледно-серый), при наведении — `foreground` (чёрный); ранее был
`primary-text`. Контраст `text-muted` на `surface` — 5,60:1, требование 4.5:1 выполняется.
Тексты и поведение не менялись.

**Строка профиля.** Над заголовком, ширина колонки 720px, выравнивание вправо, 12px text-muted:
email с обрезкой по многоточию и кнопка «Выйти» с иконкой `LogOut`, цвет text-secondary.
На мобильной ширине — поля 14px, тот же правый край.

**Состояния диалога (уточнение 2026-11-22, к реализации в следующей итерации).** Полная таблица
состояний — [PRD.md](./PRD.md), §18. Новых токенов, иконок и теней не вводится.

- Ошибка проверки — текст 12px danger под соответствующим полем; ошибка сервера — под формой, над
  кнопкой. Обводка поля не окрашивается: остаётся только существующий фокус.
- Отправка: кнопка «Подождите…», кнопка и поля недоступны, размеры диалога не меняются, спиннер
  не добавляется.
- «Сессия истекла» — тот же диалог 420px и заголовок Cormorant 30/34; email предзаполнен, кнопка
  «Войти», переключателя режима и закрытия нет; под модалкой остаётся список задач.
- 409 при регистрации — текст ошибки и текстовая ссылка «Войти» 13px `primary-text` (действие
  в ошибке, не переключатель режима).
- Выход — сразу модалка «Вход» с предзаполненным email, без диалога подтверждения.

**Демо-вход (2026-11-22, реализовано).** Внизу обычной формы — разделитель «или» (12px `text-muted`,
линии `border`), вторичная кнопка «Войти в демо-режиме» 40px на всю ширину и подпись 12px
`text-secondary` с фиктивными данными. В демо-режиме над полями — заметка на `surface-muted` с
границей `border`, радиус 10px, 12px `text-secondary`: предупреждение «это не защита данных» и
ссылка «Обычный вход» 13px `primary-text`. В строке профиля — бейдж «Демо» на `badge-surface` /
`badge-text`, 11/500, как метка «Пример». Новых токенов, иконок и теней нет; демо нигде не
описывается как защита или настоящая авторизация.

**Восстановление пароля (2026-12-11, реализовано).** В режиме «Вход» — ссылка «Забыли пароль?»
12px `text-secondary`, при наведении `foreground`, выровнена вправо. Форма сброса — только email,
кнопка «Отправить ссылку»; после отправки — сообщение 13px `text-secondary` и вторичная кнопка
«Назад ко входу». Страница `/reset-password` — карточка `surface` с двумя полями 40px и тёмной
кнопкой «Сохранить пароль»; ошибка — danger 12px. Новых токенов, иконок и теней нет.

### Focus and motion

Видимый фокус обязателен: 2px primary с отступом 2px или свечение. Переходы цвета,
фона и границы — 150ms ease; шкалы — 240ms ease-out. Никаких «пружин», параллакса и
появления элементов без функциональной причины.

## Gamification states

| Состояние | Вид |
|---|---|
| Нет задач | 0%, шкала пустая, подпись «Пока нет задач», огонёк контурный, «0 дней» |
| Активные есть, сегодня ничего не закрыто | 0%, подпись «Сегодня · 0 из N» |
| Часть закрыта | процент и длина шкалы растут, XP и уровень обновляются |
| 100% дня | шкала заполнена, процент primary-text, подпись «Сегодня · N из N» |
| Все задачи закрыты ранее | 100%, «Все задачи закрыты», шкала заполнена |
| Серия 0 | контурный огонёк, «0 дней», tooltip «Серия начнётся с первой задачи» |
| Серия 1+ | оранжевый огонёк, «N дней» |
| Повышение уровня | тост «Новый уровень: N», XP-шкала начинается с остатка |

## 2.1 — «Заметки за неделю» (2026-12-11)

Дополнение к 2.0, согласовано с пользователем. Версия 2.0 остаётся действующей основой;
исключения ниже касаются только нижней навигации и содержимого заметки.

### Нижняя навигация

- Фиксированная панель высотой 64px: `surface`, верхняя граница `border`, внутренняя
  ширина 720px, две вкладки «Задачи» и «Заметки», иконки lucide 20px, подпись 11/16.
- Активная вкладка — `primary-text`, неактивная — `text-secondary`; фокус — `ring`.
- Панель видна только на `/` и `/notes`. На `/task/:id`, `/reset-password` и в демо-режиме
  скрыта.
- Нижний отступ страницы — 160px; корзина и тосты подняты над панелью (`bottom: 88px`).

### Экран заметок

- Одна колонка 720px. Заголовок «Заметки» — 44/46 Cormorant по центру. Под ним крупная
  дата недели — 30/34 Cormorant 500, цвет `--note-week #8A6A4F`; стрелки перелистывания
  36×36 стоят слева и справа от даты.
- Карточка заметки: `surface`, рамка 1px, радиус 10px. Панель форматирования — sticky,
  высота кнопок 32px; редактор — поля 24px, минимум 420px, фон в точку: радиальные точки
  `border` 1px с шагом 20px (bullet journal).
- Типографика содержимого: H1 — Cormorant 32/36, 500; H2 — Cormorant 26/30, 500;
  H3 — Inter 20/26, 600; основной текст — 15/22. Списки, цитата и разделитель — как в
  бумажном ежедневнике.
- Панель: B, I, H1–H3, кегль (13/15/18/24), 4 цвета текста (`#141210`, `#5F5B54`,
  `#B8431F`, `#C2264A`), 5 пастельных хайлайтов (`#F7DEE2`, `#E4E7FA`, `#D9F4E8`,
  `#F1E5CB`, `#F7C6B0`), очистка, undo/redo.
- На мобильной ширине панель прокручивается по горизонтали, редактор — поля 16px.

### Исключения из правил 2.0

- Полужирный и курсив разрешены **только внутри заметки**; интерфейс по-прежнему без
  курсива, заголовки UI — обычного веса.
- Цвет текста и хайлайт разрешены **только внутри заметки** и только из фиксированной
  палитры выше; произвольный color picker и новые яркие акценты не добавляются.
- Курсив и H3 (Inter) — осознанные исключения из правил «никакого курсива» и «serif не
  мельче 24px»: H3 набран Inter, а не Cormorant.

## 2.2 — «Aweek» (2026-12-12)

Aweek — имя приложения. «Мои задачи» остаётся заголовком экрана списка задач, «Заметки» —
экрана недели; логотип не заменяет эти заголовки.

- **Логотип:** монограмма `a` в круглой рамке 28×28 (40×40 на входе), Cormorant Garamond,
  ink; справа-снизу оранжевая точка 6px (8px на входе) с бумажной обводкой.
- **Wordmark:** «Aweek» Cormorant Garamond 24/26, 500, −0.02em в шапке; 40/42 на экране
  входа. Монограмма и wordmark — единый логотип, не два отдельных элемента.
- **Шапка:** логотип слева, email/«Демо»/«Выйти» справа. На мобильной ширине email
  обрезается, логотип не сжимается.
- **Favicon:** тёмная плашка, антиквенная `A`, оранжевая точка. `<title>` — «Aweek — задачи
  и заметки».
- Монограмма — логотип, а не текстовый заголовок, поэтому правило «Cormorant не мельче
  24px» к ней не применяется; wordmark не мельче 24px.

## Do's and Don'ts

**Do**

- Держать бумажную основу, белые листы и тонкие линии.
- Использовать Cormorant только для крупных заголовков и цифр.
- Оставлять оранжевый единственным ярким акцентом: шкала, огонёк, фокус, чекбокс.
- Кодировать приоритет пастельным фоном и полосой 4px.
- Сохранять ритм 4/8/12/16/24/32/48 и высоту элементов 40px.
- Проверять контраст текста не ниже 4.5:1.
- Оставлять крупные поля и воздух между блоками.
- Сохранять тексты, сценарий и состав экранов PRD.

**Don't**

- Не возвращать тёмную тему, кроме тоста и оверлея.
- Не использовать чистый чёрный #000000 и холодные серые.
- Не добавлять градиенты, тени карточек, иллюстрации, обложки, арки, эмодзи.
- Не заливать плашки насыщенным цветом приоритета.
- Не добавлять цветные пилюли приоритета: только фон и полоса.
- Не использовать serif мельче 24px и капс в длинном тексте.
- Не вводить второй яркий акцент, розовый, фиолетовый, неон.
- Не менять тексты, сценарий и состав экранов PRD. Исключение — согласованный PRD §26
  «Заметки за неделю».
- Не добавлять новые экраны, лидерборды, достижения, историю и статистику. Исключение —
  экран `/notes` по PRD §26.
- Не использовать больше одной тени на смысловой слой.
- Не менять компоновку: одна колонка 720px, корзина слева внизу. Исключения — полоса
  геймификации по PRD §12 и нижняя навигация по PRD §26.
- Не использовать иконки помимо lucide; эмодзи в интерфейсе запрещены.

## What we don't transfer from the references

- Из трекера чтения: библиотеку, обложки, цитаты, сессии, статистику чтения, нижнюю
  навигацию, арочные рамки, книжные иллюстрации.
- Из недельного планера: недельную сетку, номера недель, аватары, временные слоты,
  колонки дней, плавающую карточку с тенью.
- Из обоих: готовые экраны и функции. Берём только визуальный язык.

