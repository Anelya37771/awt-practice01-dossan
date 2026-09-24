# Advanced Web Technologies — Practice 01

- **Full name:** Anelya Dossan
- **Group:** IT3-2301
- **Practice number:** 01

## How to run

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

# GitHub Repository Explorer

Practical Task 1 — Advanced Web Technologies.

A responsive web app that searches for a GitHub user and shows their public repositories using the GitHub REST API.

## Features

- Semantic HTML5 layout: `header`, `nav`, `main`, `section`, `footer`; navigation (Home / Search / About) with the active section highlighted.
- Search form with HTML validation (`required`, `maxlength`, `pattern`) and JavaScript validation — no request is sent for an empty or invalid username.
- Data loaded with `fetch()` and `async/await`; the JSON response is turned into repository cards dynamically (name, description, language, stars, link).
- Loading message while waiting; clear messages for user not found, request limit, network errors and users with no repositories.
- Filter by language (All / JavaScript / Python / Java / Other) and sorting by name or stars (both directions).
- The last searched username is saved in `localStorage` and searched again automatically when the page is reopened.
- Responsive grid: 3 columns on desktop, 2 on tablet (`max-width: 900px`), 1 on mobile (`max-width: 600px`).

## How to run

Open `index.html` in a browser, or use the VS Code **Live Server** extension ("Go Live").
