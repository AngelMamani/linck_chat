export function getTheme() {
  return "dark";
}

export function applyTheme(_theme) {
  document.documentElement.classList.add("dark");
  document.documentElement.dataset.theme = "dark";
  localStorage.setItem("linkchat-theme", "dark");
  return "dark";
}

export function initializeTheme() {
  applyTheme("dark");
}
