const API_URL = "https://dummyjson.com/products?limit=100";
const FAVORITES_KEY = "smartshop_favorites_v1";
const CART_KEY = "smartshop_cart_v1";
const THEME_KEY = "smartshop_theme_v1";

const productList = document.getElementById("productList");
const searchInput = document.getElementById("searchInput");
const categorySelect = document.getElementById("categorySelect");
const sortSelect = document.getElementById("sortSelect");
const favFilterBtn = document.getElementById("favFilterBtn");
const favCountEl = document.getElementById("favCount");
const cartToggleBtn = document.getElementById("cartToggleBtn");
const cartCountEl = document.getElementById("cartCount");
const cartPanel = document.getElementById("cartPanel");
const cartItemsEl = document.getElementById("cartItems");
const cartTotalEl = document.getElementById("cartTotal");
const clearCartBtn = document.getElementById("clearCartBtn");
const closeCartBtn = document.getElementById("closeCartBtn");
const themeBtn = document.getElementById("themeBtn");
const message = document.getElementById("message");
const refreshBtn = document.getElementById("refreshBtn");
const controlsEl = document.querySelector(".controls");
const detailView = document.getElementById("detailView");
const productDetail = document.getElementById("productDetail");
const backBtn = document.getElementById("backBtn");
const connectionStatus = document.getElementById("connectionStatus");
const installBtn = document.getElementById("installBtn");

let products = [];
let favorites = loadStorageArray(FAVORITES_KEY);
let cart = loadStorageArray(CART_KEY);
let onlyFavorites = false;
let activeDetailId = null;
let deferredPrompt = null;

function loadStorageArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveFavorites() {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  favCountEl.textContent = String(favorites.length);
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  renderCart();
}

function openCartAndScroll() {
  if (activeDetailId !== null) {
    showListView();
  }
  cartPanel.hidden = false;
  cartToggleBtn.setAttribute("aria-expanded", "true");
  cartPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function addToCart(productId, goToCart = false) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: Number(product.price),
      qty: 1
    });
  }

  saveCart();
  message.hidden = false;
  message.textContent = `"${product.title}" sepete eklendi.`;

  if (goToCart) {
    openCartAndScroll();
  }
}

function changeCartQty(productId, delta) {
  const target = cart.find((item) => item.id === productId);
  if (!target) return;

  target.qty += delta;
  if (target.qty <= 0) {
    cart = cart.filter((item) => item.id !== productId);
  }
  saveCart();
}

function removeFromCart(productId) {
  cart = cart.filter((item) => item.id !== productId);
  saveCart();
}

function renderCart() {
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  cartCountEl.textContent = String(totalQty);
  cartTotalEl.textContent = `$${totalPrice.toFixed(2)}`;
  cartItemsEl.replaceChildren();

  if (cart.length === 0) {
    const empty = document.createElement("p");
    empty.className = "cart-empty";
    empty.textContent = "Sepetiniz şu an boş.";
    cartItemsEl.appendChild(empty);
    return;
  }

  cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "cart-row";

    const info = document.createElement("div");
    info.className = "cart-item-info";

    const title = document.createElement("span");
    title.className = "cart-item-title";
    title.textContent = item.title;

    const sub = document.createElement("span");
    sub.className = "cart-item-sub";
    sub.textContent = `$${item.price.toFixed(2)} × ${item.qty} = $${(item.price * item.qty).toFixed(2)}`;

    info.append(title, sub);

    const qtyBox = document.createElement("div");
    qtyBox.className = "cart-qty-controls";

    const minusBtn = document.createElement("button");
    minusBtn.type = "button";
    minusBtn.className = "qty-btn";
    minusBtn.textContent = "−";
    minusBtn.addEventListener("click", () => changeCartQty(item.id, -1));

    const qtyLabel = document.createElement("span");
    qtyLabel.className = "qty-val";
    qtyLabel.textContent = String(item.qty);

    const plusBtn = document.createElement("button");
    plusBtn.type = "button";
    plusBtn.className = "qty-btn";
    plusBtn.textContent = "+";
    plusBtn.addEventListener("click", () => changeCartQty(item.id, 1));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "remove-btn";
    delBtn.textContent = "Sil";
    delBtn.addEventListener("click", () => removeFromCart(item.id));

    qtyBox.append(minusBtn, qtyLabel, plusBtn, delBtn);
    row.append(info, qtyBox);
    cartItemsEl.appendChild(row);
  });
}

function toggleFavorite(productId) {
  const exists = favorites.includes(productId);
  favorites = exists
    ? favorites.filter((id) => id !== productId)
    : [...favorites, productId];
  saveFavorites();
  applyFiltersAndRender();
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-theme", isDark);
  themeBtn.textContent = isDark ? "Açık Tema" : "Koyu Tema";
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(savedTheme);
}

function populateCategories(items) {
  const currentValue = categorySelect.value;
  const counts = items.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});

  const categories = Object.keys(counts).sort((a, b) => a.localeCompare(b, "tr"));

  categorySelect.replaceChildren();
  const defaultOption = document.createElement("option");
  defaultOption.value = "all";
  defaultOption.textContent = `Tümü (${items.length})`;
  categorySelect.appendChild(defaultOption);

  categories.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = `${cat} (${counts[cat]})`;
    categorySelect.appendChild(opt);
  });

  if (categories.includes(currentValue)) {
    categorySelect.value = currentValue;
  }
}

function getFilteredAndSortedProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase("tr-TR");
  const selectedCategory = categorySelect.value;
  const sortMode = sortSelect.value;

  const filtered = products.filter((item) => {
    const matchesSearch = item.title.toLocaleLowerCase("tr-TR").includes(query);
    const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
    const matchesFav = !onlyFavorites || favorites.includes(item.id);
    return matchesSearch && matchesCategory && matchesFav;
  });

  if (sortMode === "price-asc") {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (sortMode === "price-desc") {
    return [...filtered].sort((a, b) => b.price - a.price);
  }
  if (sortMode === "rating-desc") {
    return [...filtered].sort((a, b) => b.rating - a.rating);
  }
  return filtered;
}

function applyFiltersAndRender() {
  const list = getFilteredAndSortedProducts();
  renderProducts(list);
  message.textContent = list.length === 0
    ? "Filtrelere uygun ürün bulunamadı."
    : `${list.length} ürün gösteriliyor.`;
}

async function fetchProducts() {
  message.hidden = false;
  message.textContent = "Ürünler yükleniyor...";
  refreshBtn.disabled = true;

  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error("API bağlantı hatası");
    }
    const data = await response.json();
    products = Array.isArray(data.products) ? data.products : [];
    populateCategories(products);
    showListView();
    applyFiltersAndRender();
  } catch (error) {
    console.error(error);
    message.textContent = "Ürünler yüklenemedi. Bağlantını veya önbelleği kontrol et.";
  } finally {
    refreshBtn.disabled = false;
  }
}

function renderProducts(productArray) {
  productList.replaceChildren();

  productArray.forEach((product) => {
    const isFav = favorites.includes(product.id);

    const card = document.createElement("article");
    card.className = "product-card";

    const topRow = document.createElement("div");
    topRow.className = "card-top";

    const category = document.createElement("span");
    category.className = "category";
    category.textContent = product.category;

    const favBtn = document.createElement("button");
    favBtn.type = "button";
    favBtn.className = `fav-toggle${isFav ? " is-fav" : ""}`;
    favBtn.textContent = isFav ? "♥ Favori" : "♡ Favori";
    favBtn.setAttribute("aria-pressed", String(isFav));
    favBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavorite(product.id);
    });

    topRow.append(category, favBtn);

    const image = document.createElement("img");
    image.src = product.thumbnail;
    image.alt = product.title;
    image.loading = "lazy";

    const title = document.createElement("h3");
    title.textContent = product.title;

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = `$${Number(product.price).toFixed(2)}`;

    const rating = document.createElement("p");
    rating.className = "rating";
    rating.textContent = `★ ${product.rating} / 5`;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const detailBtn = document.createElement("button");
    detailBtn.type = "button";
    detailBtn.textContent = "İncele";
    detailBtn.addEventListener("click", () => showProductDetail(product.id));

    const addCartBtn = document.createElement("button");
    addCartBtn.type = "button";
    addCartBtn.textContent = "+ Sepete Ekle";
    addCartBtn.addEventListener("click", () => addToCart(product.id, false));

    actions.append(detailBtn, addCartBtn);
    card.append(topRow, image, title, price, rating, actions);
    productList.appendChild(card);
  });
}

function showProductDetail(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;

  activeDetailId = product.id;
  detailView.hidden = false;
  productList.hidden = true;
  if (controlsEl) controlsEl.hidden = true;
  message.hidden = true;

  productDetail.replaceChildren();

  const content = document.createElement("div");
  content.className = "detail-content";

  const image = document.createElement("img");
  image.src = product.thumbnail;
  image.alt = product.title;

  const title = document.createElement("h2");
  title.textContent = product.title;

  const price = document.createElement("p");
  price.className = "price";
  price.textContent = `$${Number(product.price).toFixed(2)}`;

  const description = document.createElement("p");
  description.textContent = product.description;

  const detailActions = document.createElement("div");
  detailActions.className = "detail-actions";

  const detailAddBtn = document.createElement("button");
  detailAddBtn.type = "button";
  detailAddBtn.textContent = "+ Sepete Ekle";
  detailAddBtn.addEventListener("click", () => addToCart(product.id, false));

  const goCartBtn = document.createElement("button");
  goCartBtn.type = "button";
  goCartBtn.className = "secondary-btn";
  goCartBtn.textContent = "Sepete Git →";
  goCartBtn.addEventListener("click", openCartAndScroll);

  detailActions.append(detailAddBtn, goCartBtn);

  const meta = document.createElement("div");
  meta.className = "detail-meta";

  const metaItems = [
    `Kategori: ${product.category}`,
    `Puan: ${product.rating} / 5`,
    `Stok: ${product.stock}`,
    `Marka: ${product.brand || "Belirtilmemiş"}`
  ];

  metaItems.forEach((text) => {
    const box = document.createElement("div");
    box.textContent = text;
    meta.appendChild(box);
  });

  content.append(image, title, price, description, detailActions, meta);
  productDetail.appendChild(content);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showListView() {
  activeDetailId = null;
  detailView.hidden = true;
  productList.hidden = false;
  if (controlsEl) controlsEl.hidden = false;
  message.hidden = false;
}

backBtn.addEventListener("click", (event) => {
  event.preventDefault();
  showListView();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && activeDetailId !== null) {
    showListView();
  }
});

cartToggleBtn.addEventListener("click", () => {
  const willOpen = cartPanel.hidden;
  cartPanel.hidden = !willOpen;
  cartToggleBtn.setAttribute("aria-expanded", String(willOpen));
});

closeCartBtn.addEventListener("click", () => {
  cartPanel.hidden = true;
  cartToggleBtn.setAttribute("aria-expanded", "false");
});

clearCartBtn.addEventListener("click", () => {
  cart = [];
  saveCart();
});

searchInput.addEventListener("input", applyFiltersAndRender);
categorySelect.addEventListener("change", applyFiltersAndRender);
sortSelect.addEventListener("change", applyFiltersAndRender);

favFilterBtn.addEventListener("click", () => {
  onlyFavorites = !onlyFavorites;
  favFilterBtn.classList.toggle("active", onlyFavorites);
  favFilterBtn.setAttribute("aria-pressed", String(onlyFavorites));
  applyFiltersAndRender();
});

refreshBtn.addEventListener("click", () => {
  searchInput.value = "";
  categorySelect.value = "all";
  sortSelect.value = "default";
  onlyFavorites = false;
  favFilterBtn.classList.remove("active");
  favFilterBtn.setAttribute("aria-pressed", "false");
  fetchProducts();
});

themeBtn.addEventListener("click", () => {
  const isDark = document.body.classList.contains("dark-theme");
  applyTheme(isDark ? "light" : "dark");
});

function updateConnectionStatus() {
  if (navigator.onLine) {
    connectionStatus.textContent = "● Çevrim içi";
    connectionStatus.className = "status online";
  } else {
    connectionStatus.textContent = "● Çevrim dışı — Önbellekteki veriler gösteriliyor";
    connectionStatus.className = "status offline";
  }
}

window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);
updateConnectionStatus();

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredPrompt = event;
  installBtn.hidden = false;
});

installBtn.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  await deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.hidden = true;
});

window.addEventListener("appinstalled", () => {
  installBtn.hidden = true;
  deferredPrompt = null;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("./sw.js");
      console.log("Service Worker kaydedildi:", registration.scope);
    } catch (error) {
      console.error("Service Worker kayıt hatası:", error);
    }
  });
}

initTheme();
saveFavorites();
renderCart();
fetchProducts();