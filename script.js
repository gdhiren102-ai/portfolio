"use strict";

const get = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const menu = get(".menu");
const nav = get("#links");

function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}

menu.addEventListener("click", () => {
  const opening = !nav.classList.contains("open");
  toggleMenu(opening);
  if (opening) nav.querySelector("a").focus({preventScroll:true});
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("focusin", event => {
  if (!event.target.closest(".nav")) toggleMenu(false);
});
window.matchMedia("(max-width: 760px)").addEventListener("change", () => toggleMenu(false));

const sections = all("main > section");
const links = all("#links a, .talk");
const header = get(".masthead");
let activeId;
let ticking = false;

function updateNavigation() {
  ticking = false;
  const threshold = header.offsetHeight + innerHeight * .22;
  const current = sections.filter(section => section.getBoundingClientRect().top <= threshold).pop();
  const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const id = atBottom ? "contact" : current?.id;
  if (id === activeId) return;
  activeId = id;
  links.forEach(link => {
    if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function scheduleNavigation() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(updateNavigation);
}
window.addEventListener("scroll", scheduleNavigation, {passive:true});
window.addEventListener("resize", scheduleNavigation);
window.addEventListener("load", scheduleNavigation);

function selectButton(group, selected) {
  group.forEach(button => button.setAttribute("aria-pressed", String(button === selected)));
}

const views = all(".switch button");
views.forEach(button => button.addEventListener("click", () => {
  selectButton(views, button);
  get(".stage").classList.toggle("wired", button.dataset.view === "wire");
}));

// Leave the original images linked even when scripting is unavailable.
const projects = all(".project");
const filters = all(".filters button");
const more = get("#more");
const previewSize = 6;
let filtered = projects;

function showProjects(expanded) {
  const preview = filtered === projects && !expanded;
  const visible = preview ? projects.slice(0, previewSize) : filtered;
  projects.forEach(project => project.hidden = !visible.includes(project));
  more.parentElement.hidden = filtered.length <= previewSize;
  more.setAttribute("aria-expanded", String(expanded));
  get("#more span").textContent = expanded ? "Show fewer projects" : "Show all " + projects.length + " projects";
  get("#filter-status").textContent = "Showing " + visible.length + " of " + projects.length + " projects";
  scheduleNavigation();
}
filters.forEach(button => button.addEventListener("click", () => {
  const category = button.textContent.trim();
  selectButton(filters, button);
  filtered = category === "All" ? projects : projects.filter(project => project.dataset.category === category);
  showProjects(category === "All");
}));
more.addEventListener("click", () => {
  const expand = more.getAttribute("aria-expanded") !== "true";
  showProjects(expand);
  if (expand) {
    projects[previewSize].querySelector("a").focus({preventScroll:true});
    projects[previewSize].scrollIntoView({block:"nearest"});
  } else {
    filters[0].focus({preventScroll:true});
    get("#engineering-work").scrollIntoView();
  }
});

const viewer = get("#viewer");
let index = 0;
function showStudy(number) {
  index = (number + filtered.length) % filtered.length;
  const project = filtered[index];
  const source = project.querySelector("a");
  const study = get("#study");
  const isOriginal = Boolean(project.dataset.alt);
  get("#position").textContent = "Project " + (index + 1) + " / " + filtered.length;
  get("#viewer .category").textContent = project.querySelector(".category").textContent;
  get("#viewer-title").textContent = source.textContent.trim();
  get("#description").textContent = project.dataset.description;
  study.src = source.href;
  study.alt = project.dataset.alt || source.textContent.trim() + " concept illustration";
  study.classList.toggle("report", isOriginal);
  get("#caption").textContent = isOriginal ? "Original project screenshot" : "Concept illustration";
  get("#original").href = source.href;
  get(".viewer-nav").hidden = filtered.length < 2;
  viewer.scrollTop = 0;
}
projects.forEach(project => {
  const link = project.querySelector("a");
  if (!viewer.showModal) return;
  link.setAttribute("aria-haspopup", "dialog");
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showStudy(filtered.indexOf(project));
    viewer.showModal();
    document.documentElement.classList.add("viewing");
  });
});
viewer.addEventListener("close", () => document.documentElement.classList.remove("viewing"));
get(".close").addEventListener("click", () => viewer.close());
get("#previous").addEventListener("click", () => showStudy(index - 1));
get("#following").addEventListener("click", () => showStudy(index + 1));
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") showStudy(index - 1);
  if (event.key === "ArrowRight") showStudy(index + 1);
});
viewer.addEventListener("click", event => {
  if (event.target !== viewer) return;
  const bounds = viewer.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
});

const copy = get("button.copy");
const feedback = get("#copy-status");
let reset;
copy.addEventListener("click", async () => {
  const address = get(".reach a").textContent.trim();
  clearTimeout(reset);
  try {
    await navigator.clipboard.writeText(address);
    feedback.textContent = "Email copied";
    copy.classList.add("copied");
  } catch {
    const range = document.createRange();
    range.selectNodeContents(get(".reach a").firstChild);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = "Email selected. Use your device’s copy command.";
  }
  reset = setTimeout(() => {
    feedback.textContent = "";
    copy.classList.remove("copied");
  }, 3200);
});

document.documentElement.classList.add("js");
showProjects(false);
