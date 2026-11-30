# FinTrack Mobile — Guía de Diseño Oficial

Sistema visual unificado entre **FinTrack Web** (`frontend/src/app/globals.css`) y **FinTrack Mobile** (`mobile/constants/theme.ts`), diseñado bajo una dirección **elegante, moderna y minimalista** con foco en legibilidad contable.

---

## 1. Principios de Marca
- **Claridad contable:** los números mandan; cada pantalla muestra el dato principal sin ruido visual.
- **Contraste sobrio:** botones principales en alto contraste monocromático (`#F8FAFC` sobre oscuro, `#0F172A` sobre claro) y color reservado exclusivamente para significado financiero.
- **Superficies con profundidad sutil:** fondo con degradado ambiental muy suave (zafiro profundo en oscuro, azul pizarra claro en modo claro) + tarjetas limpias con bordes finos.

---

## 2. Paleta de Colores Oficial

### Modo Oscuro (Predeterminado — *FinTrack Obsidian*)
| Token | Hex / Valor | Uso |
| :--- | :--- | :--- |
| `background` | `#090D16` | Fondo base de la aplicación |
| `backgroundGradient` | `#101B33` → `#090D16` → `#070B13` | Degradado ambiental sutil |
| `card` | `#0F172A` | Tarjetas de KPIs, listas y modales |
| `cardElevated` | `#162038` | Elementos elevados y avatares |
| `inputBg` | `#1E293B` | Campos de texto, selectores y botones secundarios |
| `border` | `rgba(255, 255, 255, 0.08)` | Bordes de tarjetas e inputs |
| `hairline` | `rgba(255, 255, 255, 0.06)` | Separadores internos en listas |
| `text` | `#F8FAFC` | Títulos y contenido principal |
| `textMuted` | `#94A3B8` | Etiquetas, fechas y metadatos |
| `primary` / `primaryText` | `#3B82F6` / `#FFFFFF` | Indicadores activos, filtros, pestañas y botones principales |
| `accentBar` | `#3B82F6` | Barras de progreso, acentos de marca y enfoque |
| `income` | `#10B981` | Ingresos, tasa de ahorro positiva y metas |
| `expense` | `#FB7185` | Gastos, salidas de dinero y acciones destructivas |
| `warning` | `#F59E0B` | Vencimientos cercanos, alertas y favoritos |
| `tabBar` | `#0B1120` | Barra de navegación inferior |

### Modo Claro (*FinTrack Paper Slate*)
| Token | Hex / Valor | Uso |
| :--- | :--- | :--- |
| `background` | `#E8EDF5` | Fondo base de la aplicación |
| `backgroundGradient` | `#E2EAF6` → `#E8EDF5` → `#EFF3F9` | Degradado ambiental claro |
| `card` | `#FFFFFF` | Tarjetas y modales |
| `cardElevated` | `#F1F5F9` | Elementos elevados |
| `inputBg` | `#DDE4ED` | Inputs y controles secundarios |
| `border` | `#D4DDE8` | Bordes de tarjetas e inputs |
| `hairline` | `#E2E8F0` | Separadores internos en listas |
| `text` | `#0F172A` | Títulos y contenido principal |
| `textMuted` | `#64748B` | Etiquetas y metadatos (WCAG AA) |
| `primary` / `primaryText` | `#2563EB` / `#FFFFFF` | Indicadores activos, filtros, pestañas y botones principales |
| `accentBar` | `#2563EB` | Barras de progreso y acentos de marca |
| `income` | `#10B981` | Ingresos y metas |
| `expense` | `#F43F5E` | Gastos y acciones destructivas |
| `warning` | `#F59E0B` | Alertas y vencimientos |
| `tabBar` | `#FFFFFF` | Barra de navegación inferior |

### Paleta de Categorías
| Color | Hex | Categorías por defecto |
| :--- | :--- | :--- |
| Emerald | `#10B981` | Alimentación, Salario |
| Blue | `#3B82F6` | Transporte, Freelance |
| Amber | `#F59E0B` | Servicios |
| Purple | `#8B5CF6` | Entretenimiento, Inversiones |
| Rose | `#F43F5E` | Salud |
| Cyan | `#06B6D4` | Metas |
| Pink | `#EC4899` | Regalo |
| Slate | `#64748B` | Otros |

---

## 3. Tipografía y Números
- **Fuente:** Sans-serif nativa del sistema (`Roboto` en Android) para máxima legibilidad y densidad limpia.
- **Cifras monetarias:** siempre con `fontVariant: ["tabular-nums"]`, comas para miles y punto para decimales (`₡1,485,200.00`), con `letterSpacing` negativo en totales (`-0.8` a `-1.1`).
- **Escala:**
  - Balance Hero: `36px`, `800`
  - Título de pantalla: `24px`, `700–800`
  - Montos KPI: `20px`, `800`
  - Títulos de sección: `16px`, `600`
  - Filas de movimientos: `14px`, `600`
  - Etiquetas en mayúsculas: `11px`, `700`, `letterSpacing: 0.7–1.2`

---

## 4. Geometría, Espaciado y Componentes
- **Radios:**
  - Tarjetas: `16px`
  - Modales / Bottom Sheets: `24px` (con barra superior táctil `38×4px`)
  - Botones primarios, píldoras de filtro y toasts: `999px` (pill completo)
  - Inputs y desplegables: `12px`
- **Ergonomía móvil:** área táctil mínima de `44px` de alto en botones, filas seleccionables y controles de cabecera.
- **Sin elementos nativos genéricos:** todos los confirmadores, toasts, calendarios (`DatePickerField`) y selectores desplegables (`SelectField`) consumen exclusivamente los tokens de `mobile/constants/theme.ts`.
