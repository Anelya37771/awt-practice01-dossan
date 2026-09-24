// ===== Settings =====
const API_URL = "https://api.github.com";
const STORAGE_KEY = "lastGithubUsername";
const MAIN_LANGUAGES = ["JavaScript", "Python", "Java"];

// Colors for the small language dot on each card
const LANGUAGE_COLORS = {
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Java: "#b07219",
  TypeScript: "#3178c6",
  HTML: "#e34c26",
  CSS: "#563d7c",
  C: "#555555",
  "C++": "#f34b7d",
  Go: "#00ADD8",
  Ruby: "#701516",
};

// ===== DOM elements =====
const form = document.getElementById("search-form");
const input = document.getElementById("username");
const searchBtn = document.getElementById("search-btn");
const formMessage = document.getElementById("form-message");
const statusBox = document.getElementById("status");
const userInfo = document.getElementById("user-info");
const controls = document.getElementById("controls");
const filterButtons = document.querySelectorAll(".filter-btn");
const sortSelect = document.getElementById("sort-select");
const resultCount = document.getElementById("result-count");
const repoGrid = document.getElementById("repo-grid");
const navLinks = document.querySelectorAll(".nav-link");

// ===== App state =====
let allRepos = [];          // repositories from the last successful request
let currentLanguage = "All";
let currentSort = "name-asc";

// ===== Form validation =====
// The rules (required, maxlength, pattern) are written in the HTML.
// JavaScript reads input.validity and shows a clear message.
function validateUsername() {
  input.value = input.value.trim();

  let message = "";
  if (input.validity.valueMissing) {
    message = "Please enter a GitHub username.";
  } else if (input.validity.tooLong) {
    message = "A GitHub username can have at most 39 characters.";
  } else if (input.validity.patternMismatch) {
    message = "Use only letters, numbers and single hyphens (not at the start or end).";
  }

  formMessage.textContent = message;
  input.setAttribute("aria-invalid", message ? "true" : "false");
  return message === "";
}

// ===== Status messages =====
function showLoading() {
  statusBox.className = "status loading";
  statusBox.innerHTML = "";
  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.textContent = "Loading repositories...";
  statusBox.append(spinner, text);
}

function showMessage(text, type = "error") {
  statusBox.className = `status ${type}`;
  statusBox.textContent = text;
}

function clearStatus() {
  statusBox.className = "status";
  statusBox.textContent = "";
}

function clearResults() {
  allRepos = [];
  repoGrid.innerHTML = "";
  userInfo.hidden = true;
  userInfo.innerHTML = "";
  controls.hidden = true;
  resultCount.hidden = true;
}

// ===== REST API (fetch + async/await) =====
async function fetchJSON(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/vnd.github+json" },
  });

  if (!response.ok) {
    const error = new Error(`Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return response.json(); 
}

async function searchUser(username) {
  clearResults();
  showLoading();
  searchBtn.disabled = true;

  try {
    const encoded = encodeURIComponent(username);

   
    const [user, repos] = await Promise.all([
      fetchJSON(`${API_URL}/users/${encoded}`),
      fetchJSON(`${API_URL}/users/${encoded}/repos?per_page=100&sort=updated`),
    ]);

    // Save only usernames that really exist
    saveUsername(user.login);

    renderUserInfo(user);

    if (repos.length === 0) {
      showMessage(`${user.login} has no public repositories.`, "info");
      return;
    }

    // Keep only the fields we need from the JSON
    allRepos = repos.map((repo) => ({
      name: repo.name,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      url: repo.html_url,
    }));

    clearStatus();
    controls.hidden = false;
    updateView();
  } catch (error) {
    handleError(error);
  } finally {
    // Runs after success or error — the loading message is always removed
    searchBtn.disabled = false;
    if (statusBox.classList.contains("loading")) clearStatus();
  }
}

function handleError(error) {
  if (error.status === 404) {
    showMessage("User not found. Check the spelling and try again.");
  } else if (error.status === 403 || error.status === 429) {
    showMessage("GitHub request limit reached. Please wait a few minutes and try again.");
  } else if (error instanceof TypeError) {
    // fetch() throws TypeError when there is no network connection
    showMessage("Could not connect to GitHub. Check your internet connection.");
  } else {
    showMessage("Something went wrong while loading repositories. Please try again later.");
  }
  console.error(error);
}

// ===== Filtering and sorting =====
function matchesLanguage(repo) {
  if (currentLanguage === "All") return true;
  if (currentLanguage === "Other") return !MAIN_LANGUAGES.includes(repo.language);
  return repo.language === currentLanguage;
}

function sortRepos(repos) {
  const sorted = [...repos]; // copy, so the original order is not changed

  switch (currentSort) {
    case "name-asc":
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "name-desc":
      sorted.sort((a, b) => b.name.localeCompare(a.name));
      break;
    case "stars-desc":
      sorted.sort((a, b) => b.stars - a.stars);
      break;
    case "stars-asc":
      sorted.sort((a, b) => a.stars - b.stars);
      break;
  }

  return sorted;
}

function updateView() {
  const visible = sortRepos(allRepos.filter(matchesLanguage));

  resultCount.hidden = false;
  resultCount.textContent = `Showing ${visible.length} of ${allRepos.length} repositories`;

  if (visible.length === 0) {
    repoGrid.innerHTML = "";
    showMessage(`No ${currentLanguage} repositories found for this user.`, "info");
    return;
  }

  clearStatus();
  renderRepos(visible);
}

// ===== Dynamic rendering =====
function renderUserInfo(user) {
  userInfo.innerHTML = "";

  const avatar = document.createElement("img");
  avatar.src = user.avatar_url;
  avatar.alt = `${user.login} avatar`;

  const textBox = document.createElement("div");
  const name = document.createElement("h3");
  name.textContent = user.name || user.login;
  const details = document.createElement("p");
  details.textContent = `@${user.login} · ${user.public_repos} public repositories`;
  textBox.append(name, details);

  userInfo.append(avatar, textBox);
  userInfo.hidden = false;
}

function createRepoCard(repo) {
  const card = document.createElement("article");
  card.className = "repo-card";

  // Name (links to GitHub)
  const title = document.createElement("h3");
  const titleLink = document.createElement("a");
  titleLink.href = repo.url;
  titleLink.target = "_blank";
  titleLink.rel = "noopener";
  titleLink.textContent = repo.name;
  title.append(titleLink);

  // Description
  const description = document.createElement("p");
  description.className = "repo-description";
  description.textContent = repo.description || "No description provided.";

  // Language + stars
  const meta = document.createElement("div");
  meta.className = "repo-meta";

  const language = document.createElement("span");
  language.className = "repo-language";
  const dot = document.createElement("span");
  dot.className = "language-dot";
  if (LANGUAGE_COLORS[repo.language]) {
    dot.style.background = LANGUAGE_COLORS[repo.language];
  }
  const languageName = document.createElement("span");
  languageName.textContent = repo.language || "Not specified";
  language.append(dot, languageName);

  const stars = document.createElement("span");
  stars.className = "repo-stars";
  stars.textContent = `★ ${repo.stars}`;
  stars.setAttribute("aria-label", `${repo.stars} stars`);

  meta.append(language, stars);

  // Link button
  const link = document.createElement("a");
  link.className = "repo-link";
  link.href = repo.url;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "View on GitHub";

  card.append(title, description, meta, link);
  return card;
}

function renderRepos(repos) {
  repoGrid.innerHTML = "";
  const fragment = document.createDocumentFragment();
  repos.forEach((repo) => fragment.append(createRepoCard(repo)));
  repoGrid.append(fragment);
}

// ===== localStorage =====
function saveUsername(username) {
  try {
    localStorage.setItem(STORAGE_KEY, username);
  } catch (e) {
    // localStorage can be unavailable (e.g. private mode) — the app still works
  }
}

function loadUsername() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    return null;
  }
}

// ===== Navigation: highlight the section on screen =====
function setActiveLink(id) {
  navLinks.forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
  });
}

const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActiveLink(entry.target.id);
    });
  },
  { rootMargin: "-40% 0px -55% 0px" }
);

document.querySelectorAll("main section[id]").forEach((section) => {
  sectionObserver.observe(section);
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    setActiveLink(link.getAttribute("href").slice(1));
  });
});

// ===== Events =====
form.addEventListener("submit", (event) => {
  event.preventDefault(); // don't reload the page

  if (!validateUsername()) {
    clearStatus();
    input.focus();
    return; // no API request if the input is invalid
  }

  searchUser(input.value);
});

// Remove the error message while the user is typing
input.addEventListener("input", () => {
  if (formMessage.textContent) {
    formMessage.textContent = "";
    input.setAttribute("aria-invalid", "false");
  }
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentLanguage = button.dataset.language;
    filterButtons.forEach((b) => b.classList.toggle("active", b === button));
    updateView();
  });
});

sortSelect.addEventListener("change", () => {
  currentSort = sortSelect.value;
  updateView();
});

// ===== Start: restore the last username and search automatically =====
const savedUsername = loadUsername();
if (savedUsername) {
  input.value = savedUsername;
  searchUser(savedUsername);
}
