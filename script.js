// ======== STORAGE KEYS ========
const AUTH_KEY = "study_app_auth";
const NOTES_KEY = "study_notes_app_v2";
const BOOKS_KEY = "study_books_app_v1";

// ======== STATE ========
let currentUser = null;
let notes = [];
let books = [];
let editNoteId = null;
let currentSection = "dashboard";

// ======== INITIALIZATION ========
window.addEventListener("DOMContentLoaded", () => {
  checkAuth();
  setupEventListeners();
});

function checkAuth() {
  const user = localStorage.getItem(AUTH_KEY);
  if (user) {
    currentUser = JSON.parse(user);
    showMainApp();
  } else {
    showLoginPage();
  }
}

function setupEventListeners() {
  // Login form
  document
    .getElementById("login-form")
    ?.addEventListener("submit", handleLogin);

  // Book form
  document
    .getElementById("book-form")
    ?.addEventListener("submit", handleAddBook);
  document
    .getElementById("clear-book-btn")
    ?.addEventListener("click", resetBookForm);

  // Note form
  document
    .getElementById("note-form")
    ?.addEventListener("submit", handleAddNote);
  document
    .getElementById("clear-btn")
    ?.addEventListener("click", resetNoteForm);
  document
    .getElementById("search-input")
    ?.addEventListener("input", () =>
      renderNotes(document.getElementById("search-input").value),
    );
}

// ======== LOGIN SYSTEM ========
function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  if (username === "admin" && password === "1234") {
    currentUser = { username, loginTime: Date.now() };
    localStorage.setItem(AUTH_KEY, JSON.stringify(currentUser));
    showMainApp();
  } else {
    alert("Tên đăng nhập hoặc mật khẩu không chính xác!");
  }
}

function logout() {
  if (confirm("Bạn có chắc muốn đăng xuất?")) {
    currentUser = null;
    localStorage.removeItem(AUTH_KEY);
    showLoginPage();
  }
}

function showLoginPage() {
  document.getElementById("login-modal").classList.add("active");
  document.getElementById("header").style.display = "none";
  document.getElementById("main-content").style.display = "none";
  document.getElementById("footer").style.display = "none";
}

function showMainApp() {
  document.getElementById("login-modal").classList.remove("active");
  document.getElementById("header").style.display = "block";
  document.getElementById("main-content").style.display = "block";
  document.getElementById("footer").style.display = "block";
  document.getElementById("user-display").textContent =
    `👤 ${currentUser.username}`;

  loadBooks();
  loadNotes();
  updateBookSelect();
  updateDashboard();
  showSection("dashboard");
}

// ======== SECTION NAVIGATION ========
function showSection(sectionName) {
  currentSection = sectionName;

  document
    .querySelectorAll(".section")
    .forEach((s) => s.classList.add("hidden"));

  const sectionMap = {
    dashboard: "dashboard-section",
    books: "books-section",
    notes: "notes-section",
  };

  const targetSection = document.getElementById(sectionMap[sectionName]);
  if (targetSection) {
    targetSection.classList.remove("hidden");
  }

  if (sectionName === "notes") {
    renderNotes("");
  } else if (sectionName === "books") {
    renderBooks();
  } else if (sectionName === "dashboard") {
    updateDashboard();
  }
}

// ======== BOOK MANAGEMENT ========
function loadBooks() {
  const saved = localStorage.getItem(BOOKS_KEY);
  books = saved ? JSON.parse(saved) : [];
}

function saveBooks() {
  localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
}

function handleAddBook(e) {
  e.preventDefault();
  const title = document.getElementById("book-title").value.trim();
  const author = document.getElementById("book-author").value.trim();
  const description = document.getElementById("book-description").value.trim();

  if (!title) {
    alert("Vui lòng nhập tên sách!");
    return;
  }

  books.unshift({
    id: crypto.randomUUID(),
    title,
    author,
    description,
    createdAt: Date.now(),
  });

  saveBooks();
  resetBookForm();
  renderBooks();
  updateBookSelect();
  updateDashboard();
}

function resetBookForm() {
  document.getElementById("book-title").value = "";
  document.getElementById("book-author").value = "";
  document.getElementById("book-description").value = "";
}

function deleteBook(bookId) {
  if (!confirm("Xóa sách này sẽ xóa tất cả ghi chú liên quan. Bạn chắc chứ?"))
    return;

  books = books.filter((b) => b.id !== bookId);
  notes = notes.filter((n) => n.bookId !== bookId);

  saveBooks();
  saveNotes();
  renderBooks();
  updateBookSelect();
  renderNotes("");
  updateDashboard();
}

function renderBooks() {
  const container = document.getElementById("books-list");

  if (books.length === 0) {
    container.innerHTML =
      '<p class="empty">Chưa có sách nào. Thêm sách mới!</p>';
    return;
  }

  container.innerHTML = books
    .map((book) => {
      const bookNotes = notes.filter((n) => n.bookId === book.id);
      return `
      <div class="book-card">
        <div class="book-header">
          <h3>📖 ${escapeHtml(book.title)}</h3>
          <span class="book-notes-count">${bookNotes.length} ghi chú</span>
        </div>
        ${book.author ? `<p class="book-author">Tác giả: ${escapeHtml(book.author)}</p>` : ""}
        ${book.description ? `<p class="book-description">${escapeHtml(book.description)}</p>` : ""}
        <div class="book-meta">
          <span>${formatDate(book.createdAt)}</span>
          <button type="button" class="delete" onclick="deleteBook('${book.id}')">Xóa</button>
        </div>
      </div>
    `;
    })
    .join("");
}

function updateBookSelect() {
  const select = document.getElementById("note-book");
  select.innerHTML = '<option value="">-- Chọn sách --</option>';
  books.forEach((book) => {
    const option = document.createElement("option");
    option.value = book.id;
    option.textContent = book.title;
    select.appendChild(option);
  });
}

// ======== NOTE MANAGEMENT ========
function loadNotes() {
  const saved = localStorage.getItem(NOTES_KEY);
  notes = saved ? JSON.parse(saved) : [];
}

function saveNotes() {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

function handleAddNote(e) {
  e.preventDefault();
  const bookId = document.getElementById("note-book").value.trim();
  const location = document.getElementById("note-location").value.trim();
  const title = document.getElementById("note-title").value.trim();
  const content = document.getElementById("note-content").value.trim();

  if (!title && !content) {
    alert("Vui lòng nhập tiêu đề hoặc nội dung ghi chú!");
    return;
  }

  if (!bookId) {
    alert("Vui lòng chọn sách!");
    return;
  }

  if (editNoteId) {
    notes = notes.map((note) =>
      note.id === editNoteId
        ? { ...note, bookId, location, title, content, updatedAt: Date.now() }
        : note,
    );
  } else {
    notes.unshift({
      id: crypto.randomUUID(),
      bookId,
      location,
      title,
      content,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  saveNotes();
  renderNotes("");
  resetNoteForm();
  updateDashboard();
}

function resetNoteForm() {
  editNoteId = null;
  document.getElementById("note-book").value = "";
  document.getElementById("note-location").value = "";
  document.getElementById("note-title").value = "";
  document.getElementById("note-content").value = "";
  document.getElementById("note-form").querySelector(".save").textContent =
    "Lưu ghi chú";
}

function editNote(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;

  document.getElementById("note-book").value = note.bookId;
  document.getElementById("note-location").value = note.location;
  document.getElementById("note-title").value = note.title;
  document.getElementById("note-content").value = note.content;
  editNoteId = id;
  document.getElementById("note-form").querySelector(".save").textContent =
    "Cập nhật";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteNote(id) {
  if (!confirm("Bạn có chắc muốn xóa ghi chú này?")) return;
  notes = notes.filter((n) => n.id !== id);
  saveNotes();
  renderNotes("");
  updateDashboard();
}

function renderNotes(filter = "") {
  const query = filter.trim().toLowerCase();
  const filtered = notes.filter((note) => {
    return (
      note.title.toLowerCase().includes(query) ||
      note.content.toLowerCase().includes(query) ||
      (books.find((b) => b.id === note.bookId)?.title || "")
        .toLowerCase()
        .includes(query)
    );
  });

  const container = document.getElementById("notes-container");
  if (filtered.length === 0) {
    container.innerHTML =
      '<p class="empty">Chưa có ghi chú nào. Tạo ghi chú mới!</p>';
    return;
  }

  container.innerHTML = filtered
    .map((note) => {
      const book = books.find((b) => b.id === note.bookId);
      return `
      <article class="note-card">
        <div class="note-card-header">
          <h3>${escapeHtml(note.title || "Ghi chú không tiêu đề")}</h3>
          <span class="note-book-tag">📖 ${escapeHtml(book?.title || "Sách không xác định")}</span>
        </div>
        ${note.location ? `<p class="note-location">📍 Vị trí: ${escapeHtml(note.location)}</p>` : ""}
        <p>${escapeHtml(note.content)}</p>
        <div class="note-meta">
          <span>${formatDate(note.updatedAt)}</span>
          <div class="note-actions">
            <button type="button" onclick="editNote('${note.id}')">Sửa</button>
            <button type="button" class="delete" onclick="deleteNote('${note.id}')">Xóa</button>
          </div>
        </div>
      </article>
    `;
    })
    .join("");
}

// ======== DASHBOARD ========
function updateDashboard() {
  document.getElementById("total-books").textContent = books.length;
  document.getElementById("total-notes").textContent = notes.length;

  const booksWithNotes = books.filter((book) =>
    notes.some((note) => note.bookId === book.id),
  ).length;
  document.getElementById("books-with-notes").textContent = booksWithNotes;
}

// ======== UTILITY FUNCTIONS ========
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// ======== GLOBAL EXPORTS ========
window.editNote = editNote;
window.deleteNote = deleteNote;
window.deleteBook = deleteBook;
window.logout = logout;
window.showSection = showSection;
