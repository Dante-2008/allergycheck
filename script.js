const STORAGE_KEY = "allergycheck_db_v1";
const SAMPLE_LABEL_TEXT = "Ingredientes: Avena, aceite vegetal (palma, girasol), almendra, cacahuate, lecitina de soja (E322), carragenina, sulfato de calcio, gluten de trigo.";
const PASSWORD_REGEX = /^[A-Za-z0-9_]{8,16}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10}$/;

const NUTRITIONAL_KEYWORDS = [
  "ingrediente", "ingredientes", "contiene", "puede contener", "trazas",
  "azucar", "azucares", "harina", "aceite", "sal", "lecitina", "proteina",
  "energia", "sodio", "kcal", "carbohidratos", "grasa", "grasas", "aditivo",
  "gluten", "soya", "soja", "almendra", "cacahuate", "mani", "avena",
  "leche", "huevo", "trigo", "carragenina", "sulfato", "alergeno",
  "nutrimental", "nutricional", "porcion", "envase", "e322", "e407", "e516", "agua", "purificada", "manantial", "mineral", "potable", "bebida"
];

class Ingrediente {
  constructor(data) { Object.assign(this, data); }
}
class Filtro {
  constructor(data) { Object.assign(this, data); }
}
class Dieta {
  constructor(data) { Object.assign(this, data); }
  consultarFiltros() { return this.filtroIds; }
}
class Producto {
  constructor(data) { Object.assign(this, data); }
  consultarIngredientes() {
    return this.ingredientIds.map(id => INGREDIENTS.find(i => i.id === id)).filter(Boolean);
  }
  consultarInformacionNutrimental() {
    const factor = (this.gramosEnvase || 100) / 100;
    return {
      por100g: { energy: this.energy, protein: this.protein, carbohydrates: this.carbohydrates, totalFat: this.totalFat, sugars: this.sugars },
      porEnvase: {
        tamanoEnvase: this.tamanoEnvase,
        energy: Math.round(this.energy * factor),
        protein: +(this.protein * factor).toFixed(1),
        carbohydrates: +(this.carbohydrates * factor).toFixed(1),
        totalFat: +(this.totalFat * factor).toFixed(1),
        sugars: +(this.sugars * factor).toFixed(1)
      }
    };
  }
}
class Escaneo {
  constructor({ idEscaneo, fecha, textoDetectado, capturaValida, ingredientesDetectados, conflictos }) {
    this.idEscaneo = idEscaneo || Date.now();
    this.fecha = fecha || new Date().toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
    this.textoDetectado = textoDetectado || "";
    this.capturaValida = Boolean(capturaValida);
    this.ingredientesDetectados = ingredientesDetectados || [];
    this.conflictos = conflictos || 0;
  }
  generarResultado() {
    return {
      idEscaneo: this.idEscaneo, fecha: this.fecha, textoDetectado: this.textoDetectado,
      capturaValida: this.capturaValida, ingredientesDetectados: this.ingredientesDetectados, conflictos: this.conflictos
    };
  }
}
class Usuario {
  constructor(data) {
    this.idUsuario = data.idUsuario || Date.now();
    this.nombreUsuario = data.nombreUsuario;
    this.contrasenaHash = data.contrasenaHash;
    this.correo = data.correo || "";
    this.telefono = data.telefono || "";
    this.correoVerificado = Boolean(data.correoVerificado);
    this.telefonoVerificado = Boolean(data.telefonoVerificado);
    this.verificacionDosPasos = Boolean(data.verificacionDosPasos);
    this.filtros = Array.isArray(data.filtros) ? data.filtros : [];
    this.dietaActiva = data.dietaActiva || "";
  }
  actualizarFiltros(filtrosArray, dietaId = "") {
    this.filtros = [...new Set(filtrosArray)];
    this.dietaActiva = dietaId;
  }
}

const INGREDIENTS = [
  new Ingrediente({ id: "01", name: "Lecitina de soya", code: "E322", secondaryName: "Lecitina de soja", aliases: ["lecitina de soja", "lecitina de soya", "lecitina", "e322"], description: "Emulsionante obtenido de la soya.", classifications: ["allergen", "regulatory"], tags: ["soya"], nivelRiesgo: "Alto", esAlergeno: true, riskNote: "Evitar en alergia a la soya.", fuenteNombre: "EFSA / NOM-051", fuenteUrl: "https://www.efsa.europa.eu/en/topics/topic/food-additives" }),
  new Ingrediente({ id: "02", name: "Almendra", code: "", secondaryName: "Tree nut", aliases: ["almendra", "almendras", "tree nut"], description: "Fruto seco con grasas saludables y fibra.", classifications: ["allergen"], tags: ["fruto-seco", "almendra"], nivelRiesgo: "Alto", esAlergeno: true, riskNote: "Alérgeno frecuente (frutos secos).", fuenteNombre: "FDA Allergens", fuenteUrl: "https://www.fda.gov/food/food-labeling-nutrition/food-allergies" }),
  new Ingrediente({ id: "03", name: "Avena", code: "", secondaryName: "Avena sativa", aliases: ["avena", "avena sativa", "hojuelas de avena"], description: "Cereal con fibra soluble.", classifications: ["compatible"], tags: ["avena"], nivelRiesgo: "Bajo", esAlergeno: false, riskNote: "Puede tener trazas de gluten.", fuenteNombre: "Codex Alimentarius", fuenteUrl: "https://www.fao.org/fao-who-codexalimentarius/es/" }),
  new Ingrediente({ id: "04", name: "Carragenina", code: "E407", secondaryName: "", aliases: ["carragenina", "carragenano", "e407"], description: "Espesante extraído de algas rojas.", classifications: ["caution"], tags: ["aditivo"], nivelRiesgo: "Medio", esAlergeno: false, riskNote: "Sensibilidad digestiva en algunas personas.", fuenteNombre: "EFSA E407", fuenteUrl: "https://www.efsa.europa.eu/en/efsajournal/pub/5238" }),
  new Ingrediente({ id: "05", name: "Aceite de palma", code: "", secondaryName: "Grasa de palma", aliases: ["aceite de palma", "grasa de palma", "palm oil", "palma"], description: "Grasa vegetal usada en panificados y botanas.", classifications: ["caution"], tags: ["grasa-saturada"], nivelRiesgo: "Medio", esAlergeno: false, riskNote: "Alto en grasa saturada.", fuenteNombre: "OMS Nutrición", fuenteUrl: "https://www.who.int/es/news-room/fact-sheets/detail/healthy-diet" }),
  new Ingrediente({ id: "06", name: "Sulfato de calcio", code: "E516", secondaryName: "Yeso alimentario", aliases: ["sulfato de calcio", "yeso alimentario", "e516"], description: "Aditivo estabilizante y fuente de calcio.", classifications: ["regulatory"], tags: ["aditivo"], nivelRiesgo: "Bajo", esAlergeno: false, riskNote: "Aditivo autorizado con límites normativos.", fuenteNombre: "Codex E516", fuenteUrl: "https://www.fao.org/gsfaonline/additives/details.html?id=181" }),
  new Ingrediente({ id: "07", name: "Cacahuate", code: "", secondaryName: "Maní", aliases: ["cacahuate", "cacahuates", "cacahuete", "mani"], description: "Leguminosa alta en proteína y grasa.", classifications: ["allergen"], tags: ["cacahuate", "leguminosa", "alto-en-proteina"], nivelRiesgo: "Alto", esAlergeno: true, riskNote: "Alérgeno prioritario.", fuenteNombre: "FDA Allergens", fuenteUrl: "https://www.fda.gov/food/food-labeling-nutrition/food-allergies" }),
  new Ingrediente({ id: "08", name: "Gluten de trigo", code: "", secondaryName: "Proteína de trigo", aliases: ["gluten de trigo", "gluten", "proteina de trigo", "trigo"], description: "Proteína presente en trigo y derivados.", classifications: ["allergen"], tags: ["gluten", "trigo"], nivelRiesgo: "Alto", esAlergeno: true, riskNote: "No apto para celiaquía.", fuenteNombre: "Celiac Foundation", fuenteUrl: "https://celiac.org/gluten-free-living/what-is-gluten/" })
];

const QUICK_FILTERS = [
  new Filtro({ id: "sin-gluten", label: "Sin gluten", excludes: ["gluten", "trigo"] }),
  new Filtro({ id: "sin-cacahuate", label: "Sin cacahuate", excludes: ["cacahuate"] }),
  new Filtro({ id: "sin-soya", label: "Sin soya", excludes: ["soya"] }),
  new Filtro({ id: "sin-frutos-secos", label: "Sin frutos secos", excludes: ["fruto-seco"] }),
  new Filtro({ id: "sin-aditivos", label: "Sin aditivos", excludes: ["aditivo"] }),
  new Filtro({ id: "sin-grasa-saturada", label: "Sin aceite de palma", excludes: ["grasa-saturada"] })
];

const PRESET_DIETS = [
  new Dieta({ idDieta: "celiaco", nombre: "Celíaco / Sin gluten", filtroIds: ["sin-gluten"] }),
  new Dieta({ idDieta: "alergia-nueces", nombre: "Libre de nueces y maní", filtroIds: ["sin-cacahuate", "sin-frutos-secos"] }),
  new Dieta({ idDieta: "sin-alergenos-top", nombre: "Sin alérgenos principales", filtroIds: ["sin-gluten", "sin-cacahuate", "sin-soya", "sin-frutos-secos"] }),
  new Dieta({ idDieta: "limpio-natural", nombre: "Bajo en aditivos y palma", filtroIds: ["sin-aditivos", "sin-grasa-saturada"] })
];

const PRODUCTS = [
  new Producto({ id: 1, name: "Yogur griego natural", brand: "Lácteos del Valle", category: "Refrigerados", tamanoEnvase: "150 g", gramosEnvase: 150, score: 84, hue: 70, energy: 97, protein: 9.5, carbohydrates: 4.0, totalFat: 5.0, sugars: 3.6, ingredientIds: ["04"] }),
  new Producto({ id: 2, name: "Granola almendra y cacao", brand: "Raíz Viva", category: "Cereales", tamanoEnvase: "400 g", gramosEnvase: 400, score: 71, hue: 35, energy: 428, protein: 10.2, carbohydrates: 61.4, totalFat: 16.7, sugars: 12.1, ingredientIds: ["03", "02", "05", "01", "06"] }),
  new Producto({ id: 3, name: "Bebida de avena", brand: "Norte Botánico", category: "Bebidas", tamanoEnvase: "1000 ml", gramosEnvase: 1000, score: 89, hue: 200, energy: 46, protein: 1.0, carbohydrates: 7.0, totalFat: 1.5, sugars: 2.8, ingredientIds: ["03", "04", "06"] }),
  new Producto({ id: 4, name: "Crema de cacahuate", brand: "Puro Campo", category: "Untables", tamanoEnvase: "340 g", gramosEnvase: 340, score: 78, hue: 290, energy: 588, protein: 25.0, carbohydrates: 20.0, totalFat: 50.0, sugars: 6.0, ingredientIds: ["07", "05"] }),
  new Producto({ id: 5, name: "Galletas integrales", brand: "Trigal", category: "Botanas", tamanoEnvase: "220 g", gramosEnvase: 220, score: 66, hue: 350, energy: 432, protein: 8.5, carbohydrates: 68.0, totalFat: 12.0, sugars: 14.0, ingredientIds: ["08", "05", "01"] }),
  new Producto({ id: 6, name: "Barra de almendra sin azúcar", brand: "Campo Claro", category: "Botanas", tamanoEnvase: "45 g", gramosEnvase: 45, score: 74, hue: 120, energy: 390, protein: 14.0, carbohydrates: 30.0, totalFat: 24.0, sugars: 2.5, ingredientIds: ["02", "03", "01"] }),
  new Producto({ id: 7, name: "Pan de caja integral", brand: "Molino Dorado", category: "Panadería", tamanoEnvase: "680 g", gramosEnvase: 680, score: 61, hue: 25, energy: 249, protein: 11.0, carbohydrates: 43.0, totalFat: 4.0, sugars: 5.0, ingredientIds: ["08", "01", "06"] }),
  new Producto({ id: 8, name: "Leche de soya sin azúcar", brand: "Soya Verde", category: "Bebidas", tamanoEnvase: "946 ml", gramosEnvase: 946, score: 80, hue: 160, energy: 39, protein: 3.3, carbohydrates: 1.5, totalFat: 1.8, sugars: 0.5, ingredientIds: ["01", "06"] })
];

const PRODUCT_CHIPS = [
  { id: "proteina", label: "alto en proteína", test: p => p.protein >= 10 },
  { id: "sin-azucar", label: "sin azúcar", test: p => p.sugars <= 3 },
  { id: "avena", label: "avena", test: p => p.ingredientIds.includes("03") }
];

const CLASS_LABELS = { allergen: "Alérgeno", caution: "Precaución", compatible: "Compatible", regulatory: "Normativa" };
const CLASS_PRIORITY = ["allergen", "caution", "regulatory", "compatible"];
const TAG_LABELS = { "alto-en-proteina": "Alto en proteína", "grasa-saturada": "Grasa saturada" };
const CAUTION_NOTE = "Información de referencia. Revisa siempre la etiqueta física del producto.";

const state = {
  users: [], currentUser: null, guestMode: false, filters: new Set(), activeDiet: "",
  alertsEnabled: true, lastList: null, scanHistory: [],
  productQuery: "", productChips: new Set(), ingredientQuery: "",
  letter: "", recentMode: false, expandedId: null, recent: [],
  panels: [], nutritionMode: "100g"
};

async function sha256(message) {
  const data = new TextEncoder().encode(String(message));
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function initStorage() {
  const demoHash = await sha256("Demo_1234");
  const demoUser = new Usuario({
    idUsuario: 1001, nombreUsuario: "usuario_demo", contrasenaHash: demoHash,
    correo: "demo@allergycheck.mx", telefono: "3312345678",
    correoVerificado: true, telefonoVerificado: true, filtros: ["sin-cacahuate"]
  });
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state.users = (parsed.users || []).map(u => new Usuario(u));
      if (!state.users.some(u => u.nombreUsuario === "usuario_demo")) state.users.unshift(demoUser);
      state.scanHistory = parsed.scanHistory || [];
      state.recent = parsed.recent || [];
      state.alertsEnabled = parsed.alertsEnabled !== false;
      const active = parsed.currentUsername ? state.users.find(u => u.nombreUsuario === parsed.currentUsername) : null;
      if (active) { state.currentUser = active; state.filters = new Set(active.filtros); state.activeDiet = active.dietaActiva || ""; }
      else { state.currentUser = null; state.filters = new Set(); state.activeDiet = ""; }
      return;
    }
  } catch (e) {}
  state.users = [demoUser];
  state.currentUser = null;
  state.filters = new Set();
  state.activeDiet = "";
  saveStorage();
}

function saveStorage() {
  try {
    if (state.currentUser) state.currentUser.actualizarFiltros([...state.filters], state.activeDiet);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      users: state.users,
      currentUsername: state.currentUser ? state.currentUser.nombreUsuario : null,
      guestFilters: state.currentUser ? [] : [...state.filters],
      guestDiet: state.currentUser ? "" : state.activeDiet,
      scanHistory: state.scanHistory.slice(0, 15),
      recent: state.recent.slice(0, 8),
      alertsEnabled: state.alertsEnabled
    }));
  } catch (e) {}
}

const ICONS = {
  leaf: '<path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l7-7"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>',
  box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>'
};

function iconSvg(name) { return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`; }
function injectIcons() {
  document.querySelectorAll("[data-icon]").forEach(el => {
    if (!el.querySelector("svg")) el.insertAdjacentHTML("afterbegin", iconSvg(el.dataset.icon));
  });
}
function renderGuestLimitations() {
  const box = document.getElementById("guest-limitations-box");
  if (!box) return;
  box.replaceChildren();
  if (state.currentUser) return;
  addAlert(
    box,
    "amber",
    "Limitaciones del modo invitado (sin cuenta)",
    "No se guarda un perfil de usuario permanente ni se sincronizan datos entre sesiones; no puedes vincular correo/teléfono ni activar 2FA; tus filtros, dieta o historial en modo invitado son temporales o locales sin respaldo de cuenta. Inicia sesión o crea una cuenta para conservar tu perfil."
  );
}
function syncAuthGate() {
  const hasAccess = Boolean(state.currentUser || state.guestMode);
  const nav = document.querySelector(".bottom-nav");
  if (nav) nav.hidden = !hasAccess;
  renderGuestLimitations();
}
function showSection(name) {
  const hasAccess = Boolean(state.currentUser || state.guestMode);
  const targetName = hasAccess ? name : "profile";
  document.querySelectorAll(".view").forEach(v => { v.hidden = v.id !== "view-" + targetName; });
  document.querySelectorAll(".bottom-nav button").forEach(b => {
    if (b.dataset.goto === targetName) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  syncAuthGate();
  window.scrollTo(0, 0);
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const toggle = document.getElementById("toggle-theme");
  if (toggle) toggle.checked = theme === "dark";
}
function toggleTheme() { applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); }
function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = text;
  return el;
}
function normalize(text) {
  return String(text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.*:;!?¡¿"'`]/g, "").replace(/\s+/g, " ").trim();
}
function levenshtein(a, b) {
  const s = normalize(a), t = normalize(b);
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  const m = Array.from({ length: s.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= t.length; j++) m[0][j] = j;
  for (let i = 1; i <= s.length; i++) {
    for (let j = 1; j <= t.length; j++) {
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
    }
  }
  return m[s.length][t.length];
}
function findIngredient(token) {
  const key = normalize(token);
  if (!key || key.length < 2) return null;
  const exact = INGREDIENTS.find(i => [i.name, i.code, i.secondaryName, ...i.aliases].some(a => a && normalize(a) === key));
  if (exact) return exact;
  const contained = INGREDIENTS.find(i => [i.name, ...i.aliases].some(a => {
    const na = normalize(a);
    return na.length >= 4 && (key.includes(na) || (key.length >= 5 && na.includes(key)));
  }));
  if (contained) return contained;
  let best = null, bestSim = 0;
  for (const ing of INGREDIENTS) {
    for (const cand of [ing.name, ing.code, ...ing.aliases].filter(Boolean)) {
      const nc = normalize(cand);
      if (nc.length < 4) continue;
      const dist = levenshtein(key, nc);
      const sim = 1 - dist / Math.max(key.length, nc.length);
      if (dist <= 2 && sim >= 0.78 && sim > bestSim) { bestSim = sim; best = ing; }
    }
  }
  return best;
}
function primaryClass(ing) { return CLASS_PRIORITY.find(c => ing.classifications.includes(c)); }

function renderDiets() {
  const box = document.getElementById("profile-diets");
  if (!box) return;
  box.replaceChildren();
  PRESET_DIETS.forEach(diet => {
    const btn = createEl("button", "chip", diet.nombre);
    btn.type = "button";
    btn.setAttribute("aria-pressed", state.activeDiet === diet.idDieta);
    btn.addEventListener("click", () => {
      if (state.activeDiet === diet.idDieta) state.activeDiet = "";
      else { state.activeDiet = diet.idDieta; state.filters = new Set(diet.consultarFiltros()); }
      saveStorage(); renderDiets(); renderFilters();
      if (state.lastList) compareWithFilters(state.lastList);
    });
    box.append(btn);
  });
}
function renderFilters() {
  ["scan-filters", "profile-filters"].forEach(id => {
    const box = document.getElementById(id);
    if (!box) return;
    box.replaceChildren();
    QUICK_FILTERS.forEach(f => {
      const btn = createEl("button", "chip", f.label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", state.filters.has(f.id));
      btn.addEventListener("click", () => {
        if (state.filters.has(f.id)) state.filters.delete(f.id); else state.filters.add(f.id);
        state.activeDiet = "";
        saveStorage(); renderDiets(); renderFilters();
        if (state.lastList) compareWithFilters(state.lastList);
      });
      box.append(btn);
    });
  });
}
async function prepareImageForOcr(file, maxDimension = 1400) {
  if (!file || !file.type || !file.type.startsWith("image/")) return file;
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const largest = Math.max(w, h);
        if (!w || !h || largest <= maxDimension) {
          URL.revokeObjectURL(url);
          resolve(file);
          return;
        }
        const scale = maxDimension / largest;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => {
          URL.revokeObjectURL(url);
          resolve(blob || file);
        }, "image/jpeg", 0.85);
      } catch (e) {
        URL.revokeObjectURL(url);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}
async function recognizeText(file, onProgress) {
  if (!window.Tesseract) throw new Error("Tesseract.js no cargó.");
  const target = await prepareImageForOcr(file, 1400);
  const res = await window.Tesseract.recognize(target, "spa+eng", {
    logger: m => { if (m.status === "recognizing text" && onProgress) onProgress(m.progress || 0); }
  });
  return res && res.data ? res.data.text : "";
}
function validateNutritionalText(raw) {
const clean = normalize(raw);
if (!clean) return false;
if (NUTRITIONAL_KEYWORDS.some(k => clean.includes(k)) || parseIngredients(raw).length > 0) {
return true;
}
const tokens = clean.split(/\s+/).filter(t => /[a-z0-9]{2,}/.test(t));
const lettersOnly = clean.replace(/[^a-z]/g, "");
return lettersOnly.length >= 4 && tokens.length >= 1;
}
function splitTopLevel(text) {
  const parts = []; let depth = 0, cur = "";
  for (const ch of text) {
    if (ch === "(" || ch === "[") depth++;
    if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    if ((ch === "," || ch === ";" || ch === "\n") && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
  }
  parts.push(cur);
  return parts;
}
function parseIngredients(text) {
  if (!text) return [];
  const clean = text.replace(/^\s*ingredientes?\s*:?/i, "").replace(/\.\s*$/, "");
  const found = [];
  splitTopLevel(clean).forEach(part => {
    const m = part.match(/^([^(\[]*)[(\[]([\s\S]*)[)\]]/);
    (m ? [m[1], ...splitTopLevel(m[2])] : [part]).forEach(tok => {
      const ing = findIngredient(tok);
      if (ing && !found.includes(ing.name)) found.push(ing.name);
    });
  });
  return found;
}
function renderIdentifiedIngredients(list) {
  const box = document.getElementById("ocr-chips");
  box.replaceChildren();
  if (!list.length) { box.append(createEl("p", "empty", "No se reconoció ningún ingrediente del catálogo.")); return; }
  list.map(findIngredient).filter(Boolean).forEach(ing => {
    const chip = createEl("button", "chip chip-" + primaryClass(ing), ing.name);
    chip.type = "button";
    if (ing.code) chip.append(createEl("small", "", ing.code));
    chip.addEventListener("click", () => openPanel("ingredient", ing.id));
    box.append(chip);
  });
}
function addAlert(box, kind, title, detail, linkUrl, linkText) {
  const el = createEl("div", "alert alert-" + kind);
  const body = createEl("div");
  body.append(createEl("strong", "", title));
  if (detail) body.append(createEl("small", "", detail));
  if (linkUrl) {
    const a = createEl("a", "source-link", linkText || "Fuente oficial");
    a.href = linkUrl; a.target = "_blank"; a.rel = "noopener noreferrer";
    body.append(a);
  }
  el.append(body); box.append(el);
}
function evaluateFilterConflicts(list, filterSet) {
  const items = list.map(findIngredient).filter(Boolean);
  const active = QUICK_FILTERS.filter(f => filterSet.has(f.id));
  const matches = [];
  active.forEach(f => items.forEach(ing => {
    if (ing.tags.some(t => f.excludes.includes(t))) matches.push({ filter: f, ing });
  }));
  return matches;
}
function compareWithFilters(list) {
  state.lastList = list;
  const box = document.getElementById("ocr-warnings");
  box.replaceChildren();
  const items = list.map(findIngredient).filter(Boolean);
  const active = QUICK_FILTERS.filter(f => state.filters.has(f.id));
  const conflicts = evaluateFilterConflicts(list, state.filters);
  conflicts.forEach(({ filter, ing }) => addAlert(box, "red", `¡Alerta! ${ing.name} coincide con “${filter.label}”`, ing.riskNote, ing.fuenteUrl, `Fuente: ${ing.fuenteNombre}`));
  if (state.alertsEnabled) {
    items.filter(i => i.classifications.includes("caution") || i.classifications.includes("allergen")).forEach(ing => {
      if (!conflicts.some(c => c.ing.id === ing.id)) addAlert(box, "amber", `Precaución (${ing.nivelRiesgo}): ${ing.name}`, ing.riskNote, ing.fuenteUrl, `Fuente: ${ing.fuenteNombre}`);
    });
  }
  if (!active.length && !conflicts.length) addAlert(box, "green", "Sin filtros activos.", "Activa filtros en Perfil para comparar restricciones.");
  else if (!conflicts.length) addAlert(box, "green", "Sin conflictos con tus filtros activos.", "");
  return conflicts.length;
}
function renderScanHistory() {
  const box = document.getElementById("scan-history-list");
  if (!box) return;
  box.replaceChildren();
  if (!state.scanHistory.length) { box.append(createEl("p", "muted small-note", "Sin escaneos guardados.")); return; }
  state.scanHistory.forEach(item => {
    const row = createEl("button", "card product-card"); row.type = "button";
    const badge = createEl("span", "badge", item.conflictos > 0 ? "!" : "OK");
    const info = createEl("span", "product-info");
    info.append(createEl("strong", "", `Escaneo · ${item.fecha}`), createEl("small", "", `${item.ingredientesDetectados.join(", ") || "Sin coincidencia"} · ${item.conflictos} conflicto(s)`));
    row.append(badge, info);
    row.addEventListener("click", () => { showResults(item.textoDetectado, false); showSection("scan"); });
    box.append(row);
  });
}
function showPreview(file) {
  const img = document.getElementById("scan-preview");
  if (img.src) URL.revokeObjectURL(img.src);
  img.src = URL.createObjectURL(file); img.hidden = false;
  document.getElementById("viewport-hint").hidden = true;
}
function setProgress(fraction, text) {
  const pct = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  document.getElementById("ocr-bar").style.width = pct + "%";
  document.querySelector("#ocr-progress .bar").setAttribute("aria-valuenow", pct);
  if (text) document.getElementById("ocr-status").textContent = text;
}
function setProcessing(busy) {
  document.getElementById("ocr-progress").hidden = !busy;
  if (busy) setProgress(0.05, "Leyendo etiqueta con OCR…");
}
function showValidationRejection(msg, raw = "") {
  document.getElementById("ocr-empty").hidden = true;
  const alertBox = document.getElementById("ocr-validation-alert");
  alertBox.hidden = false; alertBox.replaceChildren();
  addAlert(alertBox, "red", "Captura rechazada: etiqueta ilegible o sin datos nutricionales", msg);
  document.getElementById("ocr-content").hidden = false;
  document.getElementById("ocr-text").value = raw;
  document.getElementById("ocr-chips").replaceChildren();
  document.getElementById("ocr-warnings").replaceChildren();
}
function analyzeText(text, recordHistory = false) {
  const list = parseIngredients(text);
  renderIdentifiedIngredients(list);
  const conflicts = compareWithFilters(list);
  if (recordHistory && text && text.trim()) {
    state.scanHistory.unshift(new Escaneo({ textoDetectado: text.trim(), capturaValida: true, ingredientesDetectados: list, conflicts: conflicts }).generarResultado());
    saveStorage(); renderScanHistory();
  }
}
function showResults(text, recordHistory = true) {
  document.getElementById("ocr-empty").hidden = true;
  document.getElementById("ocr-validation-alert").hidden = true;
  document.getElementById("ocr-content").hidden = false;
  document.getElementById("ocr-text").value = text;
  analyzeText(text, recordHistory);
}
async function processImage(file) {
  if (!file) return;
  showPreview(file); setProcessing(true);
  try {
    const text = await recognizeText(file, p => setProgress(p, `Analizando etiqueta… ${Math.round(p * 100)}%`));
    if (!text || !text.trim() || !validateNutritionalText(text)) {
      showValidationRejection("No se detectaron ingredientes ni palabras nutricionales legibles. Intenta con mayor nitidez.", text || "");
      return;
    }
    showResults(text.trim(), true);
  } catch (err) {
    showValidationRejection(err.message || "Error al procesar la imagen.");
  } finally { setProcessing(false); }
}

function scoreBand(s) { return s >= 75 ? "high" : s >= 70 ? "mid" : "low"; }
function pluralize(n, one, many) { return `${n} ${n === 1 ? one : many}`; }
function getVisibleProducts() {
  const q = normalize(state.productQuery);
  const chips = PRODUCT_CHIPS.filter(c => state.productChips.has(c.id));
  return PRODUCTS.filter(p => (normalize(p.name).includes(q) || normalize(p.brand).includes(q) || normalize(p.category).includes(q)) && chips.every(c => c.test(p)));
}
function createScoreTile(score) { return createEl("span", "score score-" + scoreBand(score), String(score)); }
function createProductCard(p) {
  const card = createEl("button", "card product-card"); card.type = "button";
  const badge = createEl("span", "badge", p.name.slice(0, 2).toUpperCase());
  badge.style.background = `hsl(${p.hue} 75% 75%)`;
  const info = createEl("span", "product-info");
  info.append(createEl("strong", "", p.name), createEl("small", "", `${p.brand} · ${p.tamanoEnvase} · ${p.category}`));
  card.append(badge, info, createScoreTile(p.score));
  card.addEventListener("click", () => openPanel("product", p.id));
  return card;
}
function renderProductChips() {
  const box = document.getElementById("product-chips"); box.replaceChildren();
  PRODUCT_CHIPS.forEach(c => {
    const btn = createEl("button", "chip", "+ " + c.label); btn.type = "button";
    btn.setAttribute("aria-pressed", state.productChips.has(c.id));
    btn.addEventListener("click", () => {
      if (state.productChips.has(c.id)) state.productChips.delete(c.id); else state.productChips.add(c.id);
      renderProductChips(); renderProductList();
    });
    box.append(btn);
  });
}
function renderProductList() {
  const items = getVisibleProducts();
  document.getElementById("product-count").textContent = pluralize(items.length, "coincidencia", "coincidencias").toUpperCase();
  const list = document.getElementById("product-list"); list.replaceChildren();
  if (!items.length) list.append(createEl("p", "card empty-box", "Sin productos que coincidan."));
  items.forEach(p => list.append(createProductCard(p)));
}
function ingredientSubtitle(ing) { return [ing.code, ing.secondaryName, `Riesgo: ${ing.nivelRiesgo}`].filter(Boolean).join(" · "); }
function getIngredientTags(ing) {
  const tags = ing.classifications.map(c => ({ label: CLASS_LABELS[c], cls: c }));
  ing.tags.filter(t => TAG_LABELS[t]).forEach(t => tags.push({ label: TAG_LABELS[t], cls: "compatible" }));
  return tags;
}
function addRecent(id) { state.recent = [id, ...state.recent.filter(x => x !== id)].slice(0, 5); saveStorage(); }
function getVisibleIngredients() {
  const q = normalize(state.ingredientQuery);
  return INGREDIENTS
    .filter(i => !q || [i.name, i.code, i.secondaryName, ...i.aliases, ...i.tags].some(t => normalize(t).includes(q)) || (findIngredient(q) && findIngredient(q).id === i.id))
    .filter(i => !state.letter || normalize(i.name)[0] === state.letter.toLowerCase())
    .filter(i => !state.recentMode || state.recent.includes(i.id))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}
function renderAlphaIndex() {
  const box = document.getElementById("alpha-index"); box.replaceChildren();
  const used = INGREDIENTS.map(i => normalize(i.name)[0].toUpperCase());
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(letter => {
    const btn = createEl("button", "", letter); btn.type = "button";
    btn.disabled = !used.includes(letter);
    btn.setAttribute("aria-pressed", state.letter === letter);
    btn.addEventListener("click", () => { state.letter = state.letter === letter ? "" : letter; renderAlphaIndex(); renderIngredientList(); });
    box.append(btn);
  });
}
function createIngredientDetail(ing) {
  const box = createEl("div", "ing-detail");
  box.append(createEl("p", "", ing.description), createEl("h4", "", `RIESGO: ${ing.nivelRiesgo.toUpperCase()}`), createEl("p", "", ing.riskNote));
  if (ing.fuenteUrl) {
    const a = createEl("a", "source-link", `Fuente: ${ing.fuenteNombre}`);
    a.href = ing.fuenteUrl; a.target = "_blank"; a.rel = "noopener noreferrer";
    box.append(a);
  }
  const tags = createEl("div", "chips tags");
  getIngredientTags(ing).forEach(t => tags.append(createEl("span", "chip chip-" + t.cls, t.label)));
  box.append(tags, createEl("p", "alert alert-amber", CAUTION_NOTE));
  return box;
}
function createIngredientRow(ing, num) {
  const row = createEl("div", "ing-row");
  const isOpen = state.expandedId === ing.id;
  const head = createEl("button", "ing-head"); head.type = "button"; head.setAttribute("aria-expanded", isOpen);
  const text = createEl("div"); text.append(createEl("strong", "", ing.name), createEl("small", "", ingredientSubtitle(ing)));
  const chev = createEl("span"); chev.innerHTML = iconSvg("chevron");
  head.append(createEl("span", "meta", String(num).padStart(2, "0")), text, chev);
  head.addEventListener("click", () => { state.expandedId = state.expandedId === ing.id ? null : ing.id; if (state.expandedId) addRecent(ing.id); renderIngredientList(); });
  row.append(head);
  if (isOpen) row.append(createIngredientDetail(ing));
  return row;
}
function renderIngredientList() {
  const items = getVisibleIngredients();
  document.getElementById("ingredient-count").textContent = pluralize(items.length, "ingrediente", "ingredientes");
  const list = document.getElementById("ingredient-list"); list.replaceChildren();
  if (!items.length) list.append(createEl("p", "card empty-box", "Sin resultados."));
  items.forEach((ing, i) => list.append(createIngredientRow(ing, i + 1)));
}

function openPanel(type, id) { state.panels.push({ type, id }); renderPanel(); }
function closePanel() { state.panels.pop(); renderPanel(); }
function panelHeader(eyebrow, title, subtitle) {
  const head = createEl("div", "sheet-head"), text = createEl("div"), h2 = createEl("h2", "", title);
  h2.id = "sheet-title"; text.append(createEl("p", "meta", eyebrow), h2);
  if (subtitle) text.append(createEl("p", "muted", subtitle));
  const close = createEl("button", "icon-btn"); close.type = "button"; close.id = "sheet-close";
  close.setAttribute("aria-label", "Cerrar"); close.innerHTML = iconSvg("close");
  close.addEventListener("click", closePanel);
  head.append(text, close); return head;
}
function createFact(label, value) { const f = createEl("div", "fact"); f.append(createEl("small", "", label), createEl("strong", "", value)); return f; }
function buildProductPanel(sheet, id) {
  const p = PRODUCTS.find(x => x.id === id);
  const nutri = p.consultarInformacionNutrimental();
  sheet.append(panelHeader(`FICHA / PRD-${String(p.id).padStart(3, "0")}`, p.name, `${p.brand} · Envase: ${p.tamanoEnvase}`));
  const body = createEl("div", "sheet-body");
  const conflicts = evaluateFilterConflicts(p.consultarIngredientes().map(i => i.name), state.filters);
  if (conflicts.length) addAlert(body, "red", "Incompatible con tus filtros activos", conflicts.map(c => `${c.ing.name} (${c.filter.label})`).join(", "));
  const tabWrap = createEl("div", "tabs");
  const b1 = createEl("button", "tab-btn", "Por 100 g / ml"); b1.type = "button"; b1.setAttribute("aria-selected", state.nutritionMode === "100g");
  const b2 = createEl("button", "tab-btn", `Envase (${p.tamanoEnvase})`); b2.type = "button"; b2.setAttribute("aria-selected", state.nutritionMode === "envase");
  b1.addEventListener("click", () => { state.nutritionMode = "100g"; renderPanel(); });
  b2.addEventListener("click", () => { state.nutritionMode = "envase"; renderPanel(); });
  tabWrap.append(b1, b2);
  const isPkg = state.nutritionMode === "envase";
  const cur = isPkg ? nutri.porEnvase : nutri.por100g;
  const stats = createEl("div", "stats"), en = createEl("div", "stat"), ev = createEl("p");
  ev.append(createEl("strong", "", String(cur.energy)), " kcal");
  en.append(createEl("p", "meta", isPkg ? `ENERGÍA / ENVASE (${p.tamanoEnvase})` : "ENERGÍA / 100 G"), ev);
  const q = createEl("div", "stat"), qr = createEl("div", "stat-score");
  qr.append(createScoreTile(p.score), createEl("span", "muted", "de 100"));
  q.append(createEl("p", "meta", "CALIDAD"), qr);
  stats.append(en, q);
  const facts = createEl("div", "facts");
  facts.append(createFact("Proteína", cur.protein.toFixed(1) + " g"), createFact("Carbohidratos", cur.carbohydrates.toFixed(1) + " g"), createFact("Grasa total", cur.totalFat.toFixed(1) + " g"), createFact("Azúcares", cur.sugars.toFixed(1) + " g"));
  const cta = createEl("button", "cta"); cta.type = "button";
  const lbl = createEl("span"); lbl.append(createEl("strong", "", pluralize(p.ingredientIds.length, "ingrediente", "ingredientes")), createEl("small", "", "Ver composición"));
  const arr = createEl("span"); arr.innerHTML = iconSvg("arrow");
  cta.append(lbl, arr); cta.addEventListener("click", () => openPanel("composition", p.id));
  body.append(tabWrap, stats, facts, cta); sheet.append(body);
}
function buildCompositionPanel(sheet, id) {
  const p = PRODUCTS.find(x => x.id === id);
  sheet.append(panelHeader("COMPOSICIÓN", p.name, pluralize(p.ingredientIds.length, "ingrediente", "ingredientes")));
  const body = createEl("div", "sheet-body list");
  p.consultarIngredientes().forEach(ing => {
    const row = createEl("div", "ing-row"), btn = createEl("button", "ing-head"); btn.type = "button";
    const text = createEl("div"); text.append(createEl("strong", "", ing.name), createEl("small", "", ingredientSubtitle(ing)));
    const arr = createEl("span"); arr.innerHTML = iconSvg("arrow");
    btn.append(createEl("span", "chip chip-" + primaryClass(ing), CLASS_LABELS[primaryClass(ing)]), text, arr);
    btn.addEventListener("click", () => openPanel("ingredient", ing.id));
    row.append(btn); body.append(row);
  });
  sheet.append(body);
}
function buildIngredientPanel(sheet, id) {
  const ing = INGREDIENTS.find(i => i.id === id); addRecent(id);
  sheet.append(panelHeader("INGREDIENTE / " + ing.id, ing.name, ingredientSubtitle(ing)));
  const body = createEl("div", "sheet-body"); body.append(createIngredientDetail(ing)); sheet.append(body);
}
function renderPanel() {
  const overlay = document.getElementById("overlay"), sheet = document.getElementById("sheet");
  const cur = state.panels[state.panels.length - 1];
  sheet.replaceChildren(); overlay.hidden = !cur; document.body.style.overflow = cur ? "hidden" : "";
  if (!cur) return;
  ({ product: buildProductPanel, composition: buildCompositionPanel, ingredient: buildIngredientPanel })[cur.type](sheet, cur.id);
  document.getElementById("sheet-close").focus();
}

function showFeedback(boxId, kind, title, detail = "") {
  const box = document.getElementById(boxId); if (!box) return;
  box.hidden = false; box.replaceChildren(); addAlert(box, kind, title, detail);
}
function renderProfileUI() {
  const u = state.currentUser;
  const nameEl = document.getElementById("profile-username"), contactEl = document.getElementById("profile-contact");
  const authCard = document.getElementById("auth-card"), passCard = document.getElementById("password-card");
  const logoutBtn = document.getElementById("btn-logout"), t2fa = document.getElementById("toggle-2fa"), hint2fa = document.getElementById("twofa-hint");
  if (u) {
    nameEl.textContent = u.nombreUsuario;
    const parts = [];
    if (u.correo) parts.push(`${u.correo} (verificado)`);
    if (u.telefono) parts.push(`Tel: ${u.telefono} (verificado)`);
    contactEl.textContent = parts.length ? parts.join(" · ") : "Sin contacto vinculado";
    authCard.hidden = true; passCard.hidden = false; logoutBtn.hidden = false;
    document.getElementById("bind-email").value = u.correo || "";
    document.getElementById("bind-phone").value = u.telefono || "";
    const can = Boolean(u.correo || u.telefono);
    t2fa.disabled = !can; t2fa.checked = can && u.verificacionDosPasos;
    hint2fa.textContent = can ? (t2fa.checked ? "2FA activa." : "Disponible.") : "Vincula correo o teléfono para 2FA.";
  } else {
    nameEl.textContent = "Usuario invitado"; contactEl.textContent = "Inicia sesión para guardar perfil";
    authCard.hidden = false; passCard.hidden = true; logoutBtn.hidden = true;
    t2fa.checked = false; t2fa.disabled = true; hint2fa.textContent = "Inicia sesión primero.";
  }
  document.getElementById("toggle-alerts").checked = state.alertsEnabled;
}
function initProfileEvents() {
  ["login", "register", "recover"].forEach(name => {
    document.getElementById("tab-" + name).addEventListener("click", () => {
      ["login", "register", "recover"].forEach(t => {
        document.getElementById("tab-" + t).setAttribute("aria-selected", t === name);
        document.getElementById("form-" + t).hidden = t !== name;
      });
      document.getElementById("auth-feedback").hidden = true;
    });
  });
  document.getElementById("form-register").addEventListener("submit", async e => {
    e.preventDefault();
    const u = document.getElementById("reg-user").value.trim(), p = document.getElementById("reg-pass").value;
    const em = document.getElementById("reg-email").value.trim(), ph = document.getElementById("reg-phone").value.trim();
    if (u.length < 3 || state.users.some(x => x.nombreUsuario.toLowerCase() === u.toLowerCase())) return showFeedback("auth-feedback", "red", "Usuario inválido o ya existe");
    if (!PASSWORD_REGEX.test(p)) return showFeedback("auth-feedback", "red", "Contraseña inválida", "Usa 8–16 caracteres (A-Z, a-z, 0-9 o _).");
    if (em && !EMAIL_REGEX.test(em)) return showFeedback("auth-feedback", "red", "Correo inválido");
    if (ph && !PHONE_REGEX.test(ph)) return showFeedback("auth-feedback", "red", "Teléfono inválido (10 dígitos)");
    const nu = new Usuario({ nombreUsuario: u, contrasenaHash: await sha256(p), correo: em, telefono: ph, correoVerificado: Boolean(em), telefonoVerificado: Boolean(ph), filtros: [...state.filters], dietaActiva: state.activeDiet });
    state.users.push(nu); state.currentUser = nu; state.guestMode = false; saveStorage(); renderDiets(); renderFilters(); renderProfileUI(); e.target.reset(); showSection("home");
  });
  document.getElementById("form-login").addEventListener("submit", async e => {
    e.preventDefault();
    const u = document.getElementById("login-user").value.trim(), p = document.getElementById("login-pass").value;
    const found = state.users.find(x => x.nombreUsuario.toLowerCase() === u.toLowerCase());
    if (!found || (await sha256(p)) !== found.contrasenaHash) return showFeedback("auth-feedback", "red", "Credenciales incorrectas");
    state.currentUser = found; state.filters = new Set(found.filtros); state.activeDiet = found.dietaActiva || "";
    saveStorage(); renderDiets(); renderFilters(); renderProfileUI(); e.target.reset();
  });
  document.getElementById("form-recover").addEventListener("submit", async e => {
    e.preventDefault();
    const em = document.getElementById("rec-email").value.trim().toLowerCase(), np = document.getElementById("rec-new-pass").value;
    const found = state.users.find(x => x.correo && x.correo.toLowerCase() === em);
    if (!found || !PASSWORD_REGEX.test(np)) return showFeedback("auth-feedback", "red", "Verifica el correo o la nueva contraseña (8–16 caracteres)");
    found.contrasenaHash = await sha256(np); saveStorage();
    showFeedback("auth-feedback", "green", "Contraseña restablecida"); e.target.reset();
  });
  document.getElementById("btn-verify-email").addEventListener("click", () => {
    if (!state.currentUser) return showFeedback("contact-feedback", "amber", "Inicia sesión primero");
    const em = document.getElementById("bind-email").value.trim();
    if (!EMAIL_REGEX.test(em)) return showFeedback("contact-feedback", "red", "Correo inválido");
    state.currentUser.correo = em; state.currentUser.correoVerificado = true; saveStorage(); renderProfileUI();
    showFeedback("contact-feedback", "green", "Correo vinculado");
  });
  document.getElementById("btn-verify-phone").addEventListener("click", () => {
    if (!state.currentUser) return showFeedback("contact-feedback", "amber", "Inicia sesión primero");
    const ph = document.getElementById("bind-phone").value.trim();
    if (!PHONE_REGEX.test(ph)) return showFeedback("contact-feedback", "red", "Teléfono inválido (10 dígitos)");
    state.currentUser.telefono = ph; state.currentUser.telefonoVerificado = true; saveStorage(); renderProfileUI();
    showFeedback("contact-feedback", "green", "Teléfono vinculado");
  });
  document.getElementById("toggle-2fa").addEventListener("change", e => {
    if (!state.currentUser) return;
    state.currentUser.verificacionDosPasos = e.target.checked; saveStorage(); renderProfileUI();
  });
  document.getElementById("form-change-pass").addEventListener("submit", async e => {
    e.preventDefault();
    const cur = document.getElementById("cur-pass").value, next = document.getElementById("new-pass").value, rep = document.getElementById("rep-pass").value;
    if ((await sha256(cur)) !== state.currentUser.contrasenaHash) return showFeedback("pass-feedback", "red", "Contraseña actual incorrecta");
    if (!PASSWORD_REGEX.test(next) || next !== rep) return showFeedback("pass-feedback", "red", "Revisa formato (8–16 caracteres) y coincidencia");
    state.currentUser.contrasenaHash = await sha256(next); saveStorage();
    showFeedback("pass-feedback", "green", "Contraseña actualizada"); e.target.reset();
  });
  document.getElementById("toggle-alerts").addEventListener("change", e => {
    state.alertsEnabled = e.target.checked; saveStorage();
    if (state.lastList) compareWithFilters(state.lastList);
  });
  const guestBtn = document.getElementById("btn-guest-mode");
  if (guestBtn) {
    guestBtn.addEventListener("click", () => {
      state.currentUser = null;
      state.guestMode = true;
      renderDiets();
      renderFilters();
      renderProfileUI();
      showSection("home");
    });
  }
  document.getElementById("btn-logout").addEventListener("click", () => {
    state.currentUser = null; state.guestMode = false; state.filters = new Set(); state.activeDiet = "";
    saveStorage(); renderDiets(); renderFilters(); renderProfileUI(); showSection("profile");
  });
}

function initCatalog() {
  renderProductChips(); renderProductList(); renderAlphaIndex(); renderIngredientList();
  document.getElementById("product-search").addEventListener("input", e => { state.productQuery = e.target.value; renderProductList(); });
  document.getElementById("ingredient-search").addEventListener("input", e => { state.ingredientQuery = e.target.value; renderIngredientList(); });
  const rBtn = document.getElementById("btn-recent");
  rBtn.addEventListener("click", () => { state.recentMode = !state.recentMode; rBtn.setAttribute("aria-pressed", state.recentMode); renderIngredientList(); });
  const ov = document.getElementById("overlay");
  ov.addEventListener("click", e => { if (e.target === ov) closePanel(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && state.panels.length) closePanel(); });
}

async function init() {
  await initStorage(); injectIcons(); renderDiets(); renderFilters(); renderProfileUI(); renderScanHistory();
  initCatalog(); initProfileEvents();
  applyTheme(matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.addEventListener("click", e => { const t = e.target.closest("[data-goto]"); if (t) showSection(t.dataset.goto); });
  document.getElementById("btn-theme").addEventListener("click", toggleTheme);
  document.getElementById("toggle-theme").addEventListener("change", toggleTheme);
  const help = document.getElementById("help-dialog");
  document.getElementById("btn-help").addEventListener("click", () => help.showModal());
  document.getElementById("btn-help-close").addEventListener("click", () => help.close());
  const fl = document.getElementById("btn-flash");
  fl.addEventListener("click", () => fl.setAttribute("aria-pressed", fl.getAttribute("aria-pressed") !== "true"));
  document.getElementById("btn-capture").addEventListener("click", () => document.getElementById("input-camera").click());
  document.getElementById("btn-gallery").addEventListener("click", () => document.getElementById("input-gallery").click());
  document.getElementById("btn-sample-label").addEventListener("click", () => showResults(SAMPLE_LABEL_TEXT, true));
  document.getElementById("btn-clear-scans").addEventListener("click", () => { state.scanHistory = []; saveStorage(); renderScanHistory(); });
  ["input-camera", "input-gallery"].forEach(id => {
    document.getElementById(id).addEventListener("change", e => { processImage(e.target.files[0]); e.target.value = ""; });
  });
  document.getElementById("btn-reanalyze").addEventListener("click", () => {
    const txt = document.getElementById("ocr-text").value;
    if (!validateNutritionalText(txt)) return showValidationRejection("Texto sin palabras nutricionales ni ingredientes válidos.", txt);
    showResults(txt, true);
  });
  showSection("home");
}
document.addEventListener("DOMContentLoaded", init);
