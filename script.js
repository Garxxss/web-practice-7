"use strict";

// Массив книг заполняет запрос к data.json.
let books = [];

const bookList = document.getElementById("book-list");
const search = document.getElementById("book-search");
const favoritesOnly = document.getElementById("favorites-only");
const results = document.getElementById("results");
const showMore = document.getElementById("show-more");
const themeButton = document.getElementById("theme-toggle");
const themeKey = "practice7-book-theme";
const favoritesKey = "practice7-book-favorites";
const savedFavorites = readSetting(favoritesKey);
const favorites = new Set(Array.isArray(savedFavorites) ? savedFavorites : []);
let visibleCount = 4;

function readSetting(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function saveSetting(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Без доступа к хранилищу настройки действуют до перезагрузки.
  }
}

function setTheme(dark) {
  document.body.classList.toggle("dark-theme", dark);
  themeButton.setAttribute("aria-pressed", String(dark));
}

setTheme(readSetting(themeKey) === "dark");
themeButton.addEventListener("click", function () {
  const dark = !document.body.classList.contains("dark-theme");
  setTheme(dark);
  saveSetting(themeKey, dark ? "dark" : "light");
});

// Каждая карточка создаётся через DOM.
function createCard(book) {
  const card = document.createElement("article");
  const title = document.createElement("h3");
  const details = document.createElement("p");
  const heart = document.createElement("button");

  title.textContent = book.name;
  details.textContent = book.category + " · " + book.price + " ₽";
  heart.type = "button";
  heart.className = "favorite";
  heart.setAttribute("aria-label", "Избранное: " + book.name);

  function updateHeart() {
    const saved = favorites.has(book.name);
    heart.textContent = saved ? "♥" : "♡";
    heart.setAttribute("aria-pressed", String(saved));
  }

  updateHeart();
  heart.addEventListener("click", function () {
    if (favorites.has(book.name)) {
      favorites.delete(book.name);
    } else {
      favorites.add(book.name);
    }
    saveSetting(favoritesKey, [...favorites]);

    if (favoritesOnly.checked) {
      renderBooks();
      favoritesOnly.focus();
    } else {
      updateHeart();
    }
  });

  card.append(title, details, heart);
  return card;
}

function renderBooks() {
  const query = search.value.trim().toLowerCase();
  const matches = books.filter(function (book) {
    return book.name.toLowerCase().includes(query)
      && (!favoritesOnly.checked || favorites.has(book.name));
  });

  bookList.textContent = "";
  for (const book of matches.slice(0, visibleCount)) {
    bookList.append(createCard(book));
  }

  const shown = bookList.children.length;
  if (matches.length > 0) {
    results.textContent = "Показано " + shown + " из " + matches.length;
  } else {
    results.textContent = favoritesOnly.checked && !query
      ? "В избранном пока нет книг."
      : "Книги не найдены.";
  }
  showMore.hidden = shown === matches.length;
}

function resetList() {
  visibleCount = 4;
  renderBooks();
}

search.addEventListener("input", resetList);
favoritesOnly.addEventListener("change", resetList);
showMore.addEventListener("click", function () {
  const firstNewCard = bookList.children.length;
  visibleCount = books.length;
  renderBooks();
  bookList.children[firstNewCard]?.querySelector("button")?.focus();
});

// Проверяем форму на странице и показываем ошибки рядом с полями.
const form = document.getElementById("feedback-form");
const formStatus = document.getElementById("feedback-status");
const fields = [...form.querySelectorAll("[required]")];

function validateField(field) {
  let message = "";
  if (field.value.trim() === "") {
    message = field.dataset.required;
  } else if (field.validity.typeMismatch) {
    message = "Введите email в формате name@example.com.";
  }

  const error = document.getElementById(field.getAttribute("aria-describedby"));
  error.textContent = message;
  field.setAttribute("aria-invalid", String(message !== ""));
  return message === "";
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  const invalidFields = fields.filter(field => !validateField(field));
  formStatus.textContent = invalidFields.length ? "" : "Форма заполнена верно.";
  invalidFields[0]?.focus();
});

form.addEventListener("input", function (event) {
  formStatus.textContent = "";
  if (event.target.getAttribute("aria-invalid") === "true") {
    validateField(event.target);
  }
});


// Каталог и погода загружаются независимо друг от друга.
async function loadBooks() {
  results.textContent = "Загрузка…";

  try {
    const res = await fetch("./data.json");
    if (!res.ok) {
      throw new Error("HTTP " + res.status);
    }
    const data = await res.json();
    if (!Array.isArray(data) || data.some(book =>
      !book || typeof book.name !== "string"
      || typeof book.category !== "string" || !Number.isFinite(book.price)
    )) {
      throw new Error("Неверный формат каталога");
    }

    books = data;
    search.disabled = false;
    favoritesOnly.disabled = false;
    renderBooks();
  } catch {
    results.classList.add("error-state");
    results.textContent = "Ошибка: каталог не загрузился. Откройте страницу через локальный сервер.";
  }
}

async function loadWeather() {
  const status = document.getElementById("weather-status");
  const values = document.getElementById("weather-values");
  status.textContent = "Загрузка…";

  const url = "https://api.open-meteo.com/v1/forecast"
    + "?latitude=55.7558&longitude=37.6173"
    + "&current=temperature_2m,relative_humidity_2m,wind_speed_10m"
    + "&timezone=Europe%2FMoscow&forecast_days=1";

  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error("HTTP " + res.status);
    }
    const { current } = await res.json();
    if (!current || typeof current.time !== "string"
      || ![current.temperature_2m, current.relative_humidity_2m, current.wind_speed_10m].every(Number.isFinite)) {
      throw new Error("Неверный формат данных о погоде");
    }

    const number = new Intl.NumberFormat("ru-RU");
    document.getElementById("temperature").textContent = number.format(current.temperature_2m) + " °C";
    document.getElementById("humidity").textContent = number.format(current.relative_humidity_2m) + " %";
    document.getElementById("wind").textContent = number.format(current.wind_speed_10m) + " км/ч";
    values.hidden = false;
    status.textContent = "Данные на " + current.time.slice(11, 16) + " (МСК)";
  } catch {
    status.classList.add("error-state");
    status.textContent = "Ошибка: погоду не удалось получить. Проверьте подключение к интернету.";
  }
}

loadBooks();
loadWeather();
