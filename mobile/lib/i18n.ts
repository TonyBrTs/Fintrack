export type AppLanguage = "es" | "en";

const CATEGORY_EN_MAP: Record<string, string> = {
  "alimentación": "Food",
  "alimentacion": "Food",
  "transporte": "Transport",
  "servicios": "Utilities",
  "entretenimiento": "Entertainment",
  "salud": "Health",
  "metas": "Goals",
  "otros": "Other",
  "salario": "Salary",
  "freelance": "Freelance",
  "inversiones": "Investments",
  "regalo": "Gift",
  "hogar": "Home",
  "educación": "Education",
  "educacion": "Education",
  "compras": "Shopping",
  "viajes": "Travel",
  "mascotas": "Pets",
};

const PAYMENT_EN_MAP: Record<string, string> = {
  "efectivo": "Cash",
  "tarjeta de débito": "Debit Card",
  "tarjeta de debito": "Debit Card",
  "tarjeta de crédito": "Credit Card",
  "tarjeta de credito": "Credit Card",
  "transferencia": "Bank Transfer",
  "transferencia bancaria": "Bank Transfer",
  "sinpe móvil": "SINPE Móvil",
  "sinpe movil": "SINPE Móvil",
  "billetera digital": "Digital Wallet",
  "otro": "Other",
};

export function translateCategoryLabel(name: string, lang: AppLanguage): string {
  if (lang === "es" || !name) return name;
  return CATEGORY_EN_MAP[name.trim().toLowerCase()] ?? name;
}

export function translatePaymentLabel(method: string, lang: AppLanguage): string {
  if (lang === "es" || !method) return method;
  return PAYMENT_EN_MAP[method.trim().toLowerCase()] ?? method;
}

export const MONTHS_SHORT: Record<AppLanguage, string[]> = {
  es: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

export const MONTHS_FULL: Record<AppLanguage, string[]> = {
  es: [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

export const DAYS_SHORT: Record<AppLanguage, string[]> = {
  es: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

export const MESSAGES: Record<AppLanguage, Record<string, string>> = {
  es: {
    // Tabs
    "tab.summary": "Resumen",
    "tab.expenses": "Gastos",
    "tab.incomes": "Ingresos",
    "tab.goals": "Metas",
    "tab.more": "Más",

    // Common
    "common.cancel": "Cancelar",
    "common.save": "Guardar",
    "common.delete": "Eliminar",
    "common.edit": "Editar",
    "common.back": "Atrás",
    "common.next": "Siguiente",
    "common.skip": "Saltar",
    "common.close": "Cerrar",
    "common.all": "Todo",
    "common.today": "Hoy",
    "common.yesterday": "Ayer",
    "common.search": "Buscar...",
    "common.noResults": "Sin resultados",
    "common.loading": "Cargando...",
    "common.movement": "movimiento",
    "common.movements": "movimientos",
    "common.from": "DESDE",
    "common.to": "HASTA",

    // Time presets
    "period.this_month": "Este mes",
    "period.last_7_days": "7 días",
    "period.last_month": "Mes pasado",
    "period.this_year": "Este año",
    "period.all": "Todo",
    "period.custom": "Rango",
    "period.last7DaysTag": "ÚLTIMOS 7 DÍAS",
    "period.historyTag": "HISTORIAL",

    // Sync / Header
    "sync.syncing": "SINCRONIZANDO...",
    "sync.offline": "MODO SIN CONEXIÓN",
    "sync.pendingOne": "1 CAMBIO PENDIENTE",
    "sync.pendingMany": "{count} CAMBIOS PENDIENTES",

    // Summary
    "summary.title": "Resumen",
    "summary.balance": "Balance neto",
    "summary.savings": "Ahorro",
    "summary.incomes": "Ingresos",
    "summary.expenses": "Gastos",
    "summary.addExpense": "Gasto",
    "summary.addIncome": "Ingreso",
    "summary.reportsTitle": "Reportes y Estado de Cuenta",
    "summary.reportsSub": "Abrir PDF oficial o exportar CSV",
    "summary.recentTitle": "Actividad reciente",
    "summary.recentEmpty": "Aún no hay movimientos en este período.",
    "summary.breakdownTitle": "Distribución de gastos",
    "summary.breakdownEmpty": "Sin gastos registrados en este período.",
    "summary.insightsTitle": "Análisis rápido",

    // More / Account
    "more.title": "Más",
    "more.subtitle": "HERRAMIENTAS Y AJUSTES",
    "more.tapToEdit": "Toca para editar",
    "more.tools": "HERRAMIENTAS",
    "more.reportsTitle": "Reportes y Estados de Cuenta",
    "more.reportsSub": "Abrir en PDF o exportar a CSV para Excel",
    "more.categoriesTitle": "Categorías personalizadas",
    "more.categoriesSub": "Crear o eliminar categorías de gastos e ingresos",
    "more.paymentMethodsTitle": "Métodos de pago",
    "more.paymentMethodsSub": "Configura tus tarjetas, cuentas y billeteras",
    "more.vaultTitle": "Bóveda Financiera",
    "more.vaultSub": "Tarjetas protegidas con PIN y huella",
    "more.apiKeysTitle": "Claves de acceso",
    "more.apiKeysSub": "Administra claves para integraciones externas",
    "more.personalization": "PERSONALIZACIÓN",
    "more.currency": "Moneda principal",
    "more.currencySearch": "Buscar país o moneda...",
    "more.theme": "Tema",
    "more.themeDark": "Oscuro",
    "more.themeLight": "Claro",
    "more.themeSystem": "Sistema",
    "more.language": "Idioma",
    "more.helpAndApp": "AYUDA Y APLICACIÓN",
    "more.tutorialTitle": "Ver tutorial de la app",
    "more.tutorialSub": "Recorrido guiado por Resumen, Fijos, Metas y Reportes",
    "more.checkUpdate": "Buscar actualización",
    "more.checkingUpdate": "Buscando actualización...",
    "more.activePatch": "Parche activo",
    "more.offlineSection": "SINCRONIZACIÓN Y CACHÉ",
    "more.syncNow": "Sincronizar ahora",
    "more.clearCache": "Limpiar caché",
    "more.signOut": "Cerrar sesión",

    // Profile Modal
    "profile.title": "Perfil y Seguridad",
    "profile.googleBadge": "Conectado con Google",
    "profile.emailBadge": "Correo y contraseña",
    "profile.since": "Desde",
    "profile.nameLabel": "NOMBRE VISIBLE",
    "profile.nameHint": "Aparece en tu perfil y en el encabezado de tus Reportes PDF.",
    "profile.namePlaceholder": "Tu nombre completo",
    "profile.passwordLabel": "CONTRASEÑA",
    "profile.googlePasswordInfo":
      "Tu cuenta inicia sesión mediante Google. La contraseña y verificación en dos pasos se administran desde tu cuenta de Google.",
    "profile.changePassword": "Cambiar contraseña",
    "profile.newPassword": "Nueva contraseña (mín. 8 caracteres)",
    "profile.confirmPassword": "Confirmar nueva contraseña",
    "profile.updatePassword": "Actualizar contraseña",
    "profile.sessionsLabel": "SESIONES ACTIVAS",
    "profile.signOutAll": "Cerrar sesión en todos los dispositivos",

    // Transactions
    "tx.expensesTitle": "Gastos",
    "tx.expensesSubtitle": "CONTROL DE SALIDAS",
    "tx.incomesTitle": "Ingresos",
    "tx.incomesSubtitle": "CONTROL DE ENTRADAS",
    "tx.newExpense": "Nuevo gasto",
    "tx.newIncome": "Nuevo ingreso",
    "tx.newRecurring": "Nuevo fijo",
    "tx.tabMovements": "Movimientos",
    "tx.tabFixed": "Fijos",
    "tx.searchExpense": "Buscar gasto o categoría...",
    "tx.searchIncome": "Buscar ingreso o fuente...",
    "tx.emptyExpenses": "No hay gastos en este período.",
    "tx.emptyIncomes": "No hay ingresos en este período.",
    "tx.emptyFixed": "Aún no tienes movimientos fijos programados.",

    // Goals
    "goals.title": "Metas",
    "goals.subtitle": "OBJETIVOS DE AHORRO",
    "goals.newGoal": "Nueva meta",
    "goals.totalSaved": "TOTAL AHORRADO EN METAS",
    "goals.globalTarget": "Objetivo global",
    "goals.empty": "Aún no tienes metas de ahorro. Crea tu primera meta arriba.",
    "goals.contribute": "Aportar",
    "goals.completed": "Completada",

    // Categories
    "categories.title": "Categorías",
    "categories.new": "NUEVA CATEGORÍA",
    "categories.icon": "Ícono",
    "categories.system": "Categoría del sistema",
    "categories.custom": "Personalizada",
    "categories.empty": "No hay categorías registradas para este tipo.",

    // Reports
    "reports.title": "Reportes",
    "reports.exportPdf": "Abrir PDF",
    "reports.exportCsv": "Exportar CSV",
    "reports.filters": "Filtros",
    "reports.period": "Período",
    "reports.type": "Tipo",
    "reports.typeAll": "Todos",
    "reports.typeExpenses": "Solo gastos",
    "reports.typeIncomes": "Solo ingresos",
    "reports.empty": "No hay movimientos en el rango seleccionado.",

    // Vault
    "vault.title": "Bóveda",
    "vault.restricted": "Acceso restringido",
    "vault.restrictedSub": "La Bóveda financiera solo está disponible para cuentas autorizadas.",
    "vault.unlockTitle": "Desbloquear Bóveda",
    "vault.setupTitle": "Configurar PIN de Bóveda",
    "vault.unlockSub": "Ingresa tu PIN para desbloquear tus tarjetas.",
    "vault.setupSub": "Crea un PIN de 4 a 6 dígitos para proteger tus tarjetas.",
    "vault.unlockBtn": "Desbloquear",
    "vault.savePinBtn": "Guardar PIN",
    "vault.biometricBtn": "Desbloquear con huella",
    "vault.newCard": "Nueva",

    // API Keys
    "apikeys.title": "Claves de acceso",
    "apikeys.restricted": "No tienes permiso para administrar claves de acceso.",
    "apikeys.newLabel": "NUEVA CLAVE DE INTEGRACIÓN",

    // Auth / Login
    "auth.subtitle": "Tu control financiero personal",
    "auth.signIn": "Iniciar sesión",
    "auth.signUp": "Crear cuenta",
    "auth.continueGoogle": "Continuar con Google",
    "auth.email": "Correo electrónico",
    "auth.password": "Contraseña",
    "auth.fullName": "Nombre completo",
    "auth.forgot": "¿Olvidaste tu contraseña?",
  },
  en: {
    // Tabs
    "tab.summary": "Summary",
    "tab.expenses": "Expenses",
    "tab.incomes": "Income",
    "tab.goals": "Goals",
    "tab.more": "More",

    // Common
    "common.cancel": "Cancel",
    "common.save": "Save",
    "common.delete": "Delete",
    "common.edit": "Edit",
    "common.back": "Back",
    "common.next": "Next",
    "common.skip": "Skip",
    "common.close": "Close",
    "common.all": "All",
    "common.today": "Today",
    "common.yesterday": "Yesterday",
    "common.search": "Search...",
    "common.noResults": "No results",
    "common.loading": "Loading...",
    "common.movement": "transaction",
    "common.movements": "transactions",
    "common.from": "FROM",
    "common.to": "TO",

    // Time presets
    "period.this_month": "This month",
    "period.last_7_days": "7 days",
    "period.last_month": "Last month",
    "period.this_year": "This year",
    "period.all": "All",
    "period.custom": "Range",
    "period.last7DaysTag": "LAST 7 DAYS",
    "period.historyTag": "ALL TIME",

    // Sync / Header
    "sync.syncing": "SYNCING...",
    "sync.offline": "OFFLINE MODE",
    "sync.pendingOne": "1 PENDING CHANGE",
    "sync.pendingMany": "{count} PENDING CHANGES",

    // Summary
    "summary.title": "Summary",
    "summary.balance": "Net balance",
    "summary.savings": "Savings",
    "summary.incomes": "Income",
    "summary.expenses": "Expenses",
    "summary.addExpense": "Expense",
    "summary.addIncome": "Income",
    "summary.reportsTitle": "Reports & Account Statement",
    "summary.reportsSub": "Open official PDF or export CSV",
    "summary.recentTitle": "Recent activity",
    "summary.recentEmpty": "No transactions in this period yet.",
    "summary.breakdownTitle": "Expense breakdown",
    "summary.breakdownEmpty": "No expenses recorded in this period.",
    "summary.insightsTitle": "Quick insights",

    // More / Account
    "more.title": "More",
    "more.subtitle": "TOOLS & SETTINGS",
    "more.tapToEdit": "Tap to edit",
    "more.tools": "TOOLS",
    "more.reportsTitle": "Reports & Account Statements",
    "more.reportsSub": "Open in PDF or export CSV for Excel",
    "more.categoriesTitle": "Custom categories",
    "more.categoriesSub": "Create or remove expense and income categories",
    "more.paymentMethodsTitle": "Payment methods",
    "more.paymentMethodsSub": "Configure your cards, accounts & wallets",
    "more.vaultTitle": "Financial Vault",
    "more.vaultSub": "Cards protected with PIN & biometrics",
    "more.apiKeysTitle": "API Keys",
    "more.apiKeysSub": "Manage keys for external integrations",
    "more.personalization": "PERSONALIZATION",
    "more.currency": "Main currency",
    "more.currencySearch": "Search country or currency...",
    "more.theme": "Theme",
    "more.themeDark": "Dark",
    "more.themeLight": "Light",
    "more.themeSystem": "System",
    "more.language": "Language",
    "more.helpAndApp": "HELP & APP",
    "more.tutorialTitle": "View app walkthrough",
    "more.tutorialSub": "Guided tour of Summary, Recurring, Goals & Reports",
    "more.checkUpdate": "Check for updates",
    "more.checkingUpdate": "Checking for updates...",
    "more.activePatch": "Active patch",
    "more.offlineSection": "SYNC & CACHE",
    "more.syncNow": "Sync now",
    "more.clearCache": "Clear cache",
    "more.signOut": "Sign out",

    // Profile Modal
    "profile.title": "Profile & Security",
    "profile.googleBadge": "Connected with Google",
    "profile.emailBadge": "Email & password",
    "profile.since": "Member since",
    "profile.nameLabel": "DISPLAY NAME",
    "profile.nameHint": "Shown in your profile and on the header of your PDF Reports.",
    "profile.namePlaceholder": "Your full name",
    "profile.passwordLabel": "PASSWORD",
    "profile.googlePasswordInfo":
      "Your account signs in with Google. Password and 2-step verification are managed in your Google account.",
    "profile.changePassword": "Change password",
    "profile.newPassword": "New password (min. 8 characters)",
    "profile.confirmPassword": "Confirm new password",
    "profile.updatePassword": "Update password",
    "profile.sessionsLabel": "ACTIVE SESSIONS",
    "profile.signOutAll": "Sign out on all devices",

    // Transactions
    "tx.expensesTitle": "Expenses",
    "tx.expensesSubtitle": "OUTFLOW CONTROL",
    "tx.incomesTitle": "Income",
    "tx.incomesSubtitle": "INFLOW CONTROL",
    "tx.newExpense": "New expense",
    "tx.newIncome": "New income",
    "tx.newRecurring": "New fixed",
    "tx.tabMovements": "Transactions",
    "tx.tabFixed": "Fixed",
    "tx.searchExpense": "Search expense or category...",
    "tx.searchIncome": "Search income or source...",
    "tx.emptyExpenses": "No expenses in this period.",
    "tx.emptyIncomes": "No income in this period.",
    "tx.emptyFixed": "No recurring transactions scheduled yet.",

    // Goals
    "goals.title": "Goals",
    "goals.subtitle": "SAVINGS TARGETS",
    "goals.newGoal": "New goal",
    "goals.totalSaved": "TOTAL SAVED IN GOALS",
    "goals.globalTarget": "Global target",
    "goals.empty": "You have no savings goals yet. Create your first one above.",
    "goals.contribute": "Contribute",
    "goals.completed": "Completed",

    // Categories
    "categories.title": "Categories",
    "categories.new": "NEW CATEGORY",
    "categories.icon": "Icon",
    "categories.system": "System category",
    "categories.custom": "Custom",
    "categories.empty": "No categories found for this type.",

    // Reports
    "reports.title": "Reports",
    "reports.exportPdf": "Open PDF",
    "reports.exportCsv": "Export CSV",
    "reports.filters": "Filters",
    "reports.period": "Period",
    "reports.type": "Type",
    "reports.typeAll": "All",
    "reports.typeExpenses": "Expenses only",
    "reports.typeIncomes": "Income only",
    "reports.empty": "No transactions in the selected range.",

    // Vault
    "vault.title": "Vault",
    "vault.restricted": "Restricted access",
    "vault.restrictedSub": "Financial Vault is only available for authorized accounts.",
    "vault.unlockTitle": "Unlock Vault",
    "vault.setupTitle": "Set up Vault PIN",
    "vault.unlockSub": "Enter your PIN to unlock your cards.",
    "vault.setupSub": "Create a 4 to 6 digit PIN to protect your cards.",
    "vault.unlockBtn": "Unlock",
    "vault.savePinBtn": "Save PIN",
    "vault.biometricBtn": "Unlock with biometrics",
    "vault.newCard": "New",

    // API Keys
    "apikeys.title": "API Keys",
    "apikeys.restricted": "You do not have permission to manage API keys.",
    "apikeys.newLabel": "NEW INTEGRATION KEY",

    // Auth / Login
    "auth.subtitle": "Your personal finance tracker",
    "auth.signIn": "Sign in",
    "auth.signUp": "Create account",
    "auth.continueGoogle": "Continue with Google",
    "auth.email": "Email address",
    "auth.password": "Password",
    "auth.fullName": "Full name",
    "auth.forgot": "Forgot your password?",
  },
};

export function translate(
  lang: AppLanguage,
  key: string,
  params?: Record<string, string | number>
): string {
  const dict = MESSAGES[lang] ?? MESSAGES.es;
  let value = dict[key] ?? MESSAGES.es[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      value = value.replace(`{${k}}`, String(v));
    }
  }
  return value;
}
