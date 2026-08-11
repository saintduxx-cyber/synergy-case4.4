// ==========================================================
// Кейс-задача №4. Книжный магазин: интерфейс покупателя и администратора,
// покупка/аренда книг, автоматические напоминания об истечении аренды.
// Данные хранятся в localStorage браузера (демо-режим без сервера).
// ==========================================================

const STORAGE_KEY = "bookShopData";
const ADMIN_PASSWORD = "admin123";

function seedBooks() {
  return [
    { id: "b1", title: "Война и мир", author: "Лев Толстой", category: "Классика", year: 1869, price: 890, status: "available", rentedBy: null, rentUntil: null },
    { id: "b2", title: "Мастер и Маргарита", author: "Михаил Булгаков", category: "Классика", year: 1967, price: 650, status: "available", rentedBy: null, rentUntil: null },
    { id: "b3", title: "1984", author: "Джордж Оруэлл", category: "Антиутопия", year: 1949, price: 540, status: "available", rentedBy: null, rentUntil: null },
    { id: "b4", title: "Гарри Поттер и философский камень", author: "Джоан Роулинг", category: "Фэнтези", year: 1997, price: 720, status: "available", rentedBy: null, rentUntil: null },
    { id: "b5", title: "Три товарища", author: "Эрих Мария Ремарк", category: "Классика", year: 1936, price: 480, status: "available", rentedBy: null, rentUntil: null },
    { id: "b6", title: "Игра престолов", author: "Джордж Мартин", category: "Фэнтези", year: 1996, price: 810, status: "available", rentedBy: null, rentUntil: null },
    { id: "b7", title: "Атлант расправил плечи", author: "Айн Рэнд", category: "Философия", year: 1957, price: 990, status: "available", rentedBy: null, rentUntil: null },
    { id: "b8", title: "Дюна", author: "Фрэнк Герберт", category: "Фантастика", year: 1965, price: 700, status: "available", rentedBy: null, rentUntil: null }
  ];
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw);
  return { books: seedBooks() };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let state = loadState();
let currentUser = null; // { name, role }

function uid() {
  return "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

// ---------- Аренда / покупка ----------

const RENT_PERIODS = {
  "2w": { label: "2 недели", days: 14 },
  "1m": { label: "1 месяц", days: 30 },
  "3m": { label: "3 месяца", days: 90 }
};

function buyBook(id) {
  const book = state.books.find((b) => b.id === id);
  if (!book || book.status !== "available") return;
  book.status = "sold";
  book.owner = currentUser.name;
  saveState();
  renderAll();
}

function rentBook(id, periodKey) {
  const book = state.books.find((b) => b.id === id);
  if (!book || book.status !== "available") return;
  const period = RENT_PERIODS[periodKey];
  const until = new Date();
  until.setDate(until.getDate() + period.days);
  book.status = "rented";
  book.rentedBy = currentUser.name;
  book.rentUntil = until.toISOString();
  saveState();
  renderAll();
}

function returnBook(id) {
  const book = state.books.find((b) => b.id === id);
  if (!book) return;
  book.status = "available";
  book.rentedBy = null;
  book.rentUntil = null;
  saveState();
  renderAll();
}

function daysLeft(dateIso) {
  const diff = new Date(dateIso) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// ---------- Админ: CRUD ----------

function addBook(data) {
  state.books.push({
    id: uid(),
    title: data.title,
    author: data.author,
    category: data.category,
    year: Number(data.year),
    price: Number(data.price),
    status: "available",
    rentedBy: null,
    rentUntil: null
  });
  saveState();
}

function updateBook(id, data) {
  const book = state.books.find((b) => b.id === id);
  if (!book) return;
  Object.assign(book, {
    title: data.title,
    author: data.author,
    category: data.category,
    year: Number(data.year),
    price: Number(data.price)
  });
  saveState();
}

function deleteBook(id) {
  if (!confirm("Удалить эту книгу из каталога?")) return;
  state.books = state.books.filter((b) => b.id !== id);
  saveState();
  renderAll();
}

// ---------- Рендер: каталог пользователя ----------

function getFilteredSortedBooks() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const sortBy = document.getElementById("sortSelect").value;

  let books = state.books.filter((b) => b.title.toLowerCase().includes(search));
  if (category) books = books.filter((b) => b.category === category);

  books = [...books].sort((a, b) => {
    if (sortBy === "category") return a.category.localeCompare(b.category);
    if (sortBy === "author") return a.author.localeCompare(b.author);
    if (sortBy === "year") return a.year - b.year;
    return 0;
  });
  return books;
}

function renderCategoryFilter() {
  const select = document.getElementById("categoryFilter");
  const current = select.value;
  const categories = [...new Set(state.books.map((b) => b.category))].sort();
  select.innerHTML = '<option value="">Все категории</option>' +
    categories.map((c) => `<option value="${c}">${c}</option>`).join("");
  select.value = current;
}

function statusLabel(book) {
  if (book.status === "available") return `<span class="status-badge">В наличии</span>`;
  if (book.status === "rented") return `<span class="status-badge rented">В аренде</span>`;
  return `<span class="status-badge sold">Продана</span>`;
}

function bookCardHTML(book) {
  const isMine = (book.owner === currentUser.name) || (book.rentedBy === currentUser.name);
  let actions = "";

  if (book.status === "available") {
    const periodOptions = Object.entries(RENT_PERIODS)
      .map(([key, p]) => `<option value="${key}">${p.label}</option>`).join("");
    actions = `
      <div class="book-actions">
        <button onclick="buyBook('${book.id}')">Купить</button>
        <select class="rent-select" id="rentPeriod-${book.id}">${periodOptions}</select>
        <button class="secondary" onclick="rentBook('${book.id}', document.getElementById('rentPeriod-${book.id}').value)">Взять в аренду</button>
      </div>`;
  } else if (book.status === "rented" && book.rentedBy === currentUser.name) {
    const left = daysLeft(book.rentUntil);
    actions = `
      <div class="rented-info ${left <= 3 ? "warning" : ""}">
        Аренда до ${new Date(book.rentUntil).toLocaleDateString("ru-RU")} (осталось дней: ${left})
      </div>
      <div class="book-actions"><button class="secondary" onclick="returnBook('${book.id}')">Вернуть книгу</button></div>`;
  } else if (book.status === "sold" && book.owner === currentUser.name) {
    actions = `<div class="rented-info">Эта книга куплена вами</div>`;
  }

  return `
    <div class="book-card">
      <h3>${book.title}</h3>
      <p class="book-meta">${book.author} · ${book.category} · ${book.year}</p>
      <p class="book-price">${book.price} ₽</p>
      ${statusLabel(book)}
      ${actions}
    </div>`;
}

function renderCatalog() {
  const books = getFilteredSortedBooks();
  document.getElementById("catalogGrid").innerHTML =
    books.map(bookCardHTML).join("") || "<p>По вашему запросу книг не найдено.</p>";
}

function renderMyBooks() {
  const mine = state.books.filter((b) => b.owner === currentUser.name || b.rentedBy === currentUser.name);
  document.getElementById("myBooksGrid").innerHTML =
    mine.map(bookCardHTML).join("") || "<p>У вас пока нет купленных или взятых в аренду книг.</p>";

  const expiring = mine.filter((b) => b.status === "rented" && daysLeft(b.rentUntil) <= 3);
  document.getElementById("reminderBanner").innerHTML = expiring.length
    ? expiring.map((b) => `<div class="banner">⏰ Напоминание: аренда книги «${b.title}» истекает через ${daysLeft(b.rentUntil)} дн. Не забудьте продлить или вернуть книгу.</div>`).join("")
    : "";
}

// ---------- Рендер: админ-панель ----------

function renderAdminTable() {
  document.getElementById("adminTableBody").innerHTML = state.books.map((b) => `
    <tr>
      <td><input value="${b.title}" id="title-${b.id}"></td>
      <td><input value="${b.author}" id="author-${b.id}"></td>
      <td><input value="${b.category}" id="category-${b.id}"></td>
      <td><input type="number" value="${b.year}" id="year-${b.id}" style="width:70px"></td>
      <td><input type="number" value="${b.price}" id="price-${b.id}" style="width:80px"></td>
      <td>
        ${statusLabel(b)}
        ${b.status !== "available" ? `<div style="font-size:11px;color:#7a8794">${b.status === "rented" ? "у " + b.rentedBy + ", до " + new Date(b.rentUntil).toLocaleDateString("ru-RU") : "владелец: " + b.owner}</div>` : ""}
      </td>
      <td>
        <button class="save" onclick="saveAdminRow('${b.id}')">Сохранить</button>
        <button class="delete" onclick="deleteBook('${b.id}')">Удалить</button>
        ${b.status !== "available" ? `<button onclick="returnBook('${b.id}')">Сделать доступной</button>` : ""}
      </td>
    </tr>
  `).join("");
}

function saveAdminRow(id) {
  updateBook(id, {
    title: document.getElementById(`title-${id}`).value,
    author: document.getElementById(`author-${id}`).value,
    category: document.getElementById(`category-${id}`).value,
    year: document.getElementById(`year-${id}`).value,
    price: document.getElementById(`price-${id}`).value
  });
  renderAll();
}

function renderAdminReminders() {
  const expiring = state.books.filter((b) => b.status === "rented" && daysLeft(b.rentUntil) <= 3);
  document.getElementById("adminReminders").innerHTML = expiring.length
    ? expiring.map((b) => `<div class="banner">⏰ У книги «${b.title}» (арендатор: ${b.rentedBy}) через ${daysLeft(b.rentUntil)} дн. истекает срок аренды — система автоматически напомнит пользователю.</div>`).join("")
    : "<p style='color:#7a8794'>Нет аренд, срок которых истекает в ближайшие 3 дня.</p>";
}

// ---------- Общий рендер ----------

function renderUserBox() {
  document.getElementById("userBox").innerHTML = currentUser
    ? `<span>${currentUser.role === "admin" ? "Администратор" : "Покупатель"}: <b>${currentUser.name}</b></span><button onclick="logout()">Выйти</button>`
    : "";
}

function renderAll() {
  renderUserBox();
  renderCategoryFilter();

  if (!currentUser) {
    document.getElementById("loginScreen").classList.remove("hidden");
    document.getElementById("userScreen").classList.add("hidden");
    document.getElementById("adminScreen").classList.add("hidden");
    return;
  }

  document.getElementById("loginScreen").classList.add("hidden");

  if (currentUser.role === "admin") {
    document.getElementById("userScreen").classList.add("hidden");
    document.getElementById("adminScreen").classList.remove("hidden");
    renderAdminReminders();
    renderAdminTable();
  } else {
    document.getElementById("adminScreen").classList.add("hidden");
    document.getElementById("userScreen").classList.remove("hidden");
    renderCatalog();
    renderMyBooks();
  }
}

function logout() {
  currentUser = null;
  renderAll();
}

// ---------- Обработчики ----------

document.querySelectorAll(".role-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".role-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("adminPassword").classList.toggle("hidden", btn.dataset.role !== "admin");
  });
});

document.getElementById("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const role = document.querySelector(".role-btn.active").dataset.role;
  const name = document.getElementById("loginName").value.trim();
  const errEl = document.getElementById("loginError");

  if (role === "admin") {
    const pass = document.getElementById("adminPassword").value;
    if (pass !== ADMIN_PASSWORD) {
      errEl.textContent = "Неверный пароль администратора";
      return;
    }
  }
  errEl.textContent = "";
  currentUser = { name, role };
  renderAll();
});

document.querySelectorAll("#userScreen .nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#userScreen .nav-btn").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll("#userScreen .view").forEach((v) => v.classList.add("hidden"));
    document.getElementById(`view-${btn.dataset.view}`).classList.remove("hidden");
    renderAll();
  });
});

["searchInput", "categoryFilter", "sortSelect"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderCatalog);
});

document.getElementById("addBookForm").addEventListener("submit", (e) => {
  e.preventDefault();
  addBook({
    title: document.getElementById("newTitle").value,
    author: document.getElementById("newAuthor").value,
    category: document.getElementById("newCategory").value,
    year: document.getElementById("newYear").value,
    price: document.getElementById("newPrice").value
  });
  e.target.reset();
  renderAll();
});

// ---------- Старт ----------
renderAll();
