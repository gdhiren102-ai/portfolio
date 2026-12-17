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

// Each image uses the same studio lighting and camera rig. Load both ends
// first, then fill the largest gaps so a slow connection still gets motion.
function setupEngine() {
  const hero = get("#hero");
  const scene = get(".scene");
  const stage = get(".stage");
  let motor = get("#motor");
  const slider = get("#assembly");
  const phase = get("#phase");
  const toggle = get("#toggle-engine");
  const cue = toggle.querySelector("span");
  const last = Number(slider.max);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const saving = navigator.connection?.saveData;
  const compact = matchMedia("(max-width: 760px)").matches || navigator.deviceMemory <= 2;
  const frames = new Map([[0, motor]]);
  let manual, start, distance, visible, requested, display = 0, goal = 0, position = 0;
  let jobs = [], running = 0;

  function paint() {
    const desired = Math.round(position);
    let nearest = desired;
    for (let i = 0; i <= last; i++) {
      if (frames.has(desired - i)) { nearest = desired - i; break; }
      if (frames.has(desired + i)) { nearest = desired + i; break; }
    }
    if (display === nearest) return;
    display = nearest;
    const t = display / last;
    // Reuse the decoded element. Changing src would cause some browsers to
    // revalidate the image when the visitor reverses the scroll direction.
    const next = frames.get(display);
    motor.replaceWith(next);
    motor = next;
    stage.style.setProperty("--t", t);
    const pass = Math.sin(t * Math.PI) ** 2;
    stage.style.setProperty("--pass", pass);
    stage.style.setProperty("--veil", Math.min(1, pass * 1.75));
    stage.style.setProperty("--details", Math.max(0, (t - .9) * 10));
  }

  function fill() {
    while (running < 4 && visible && jobs.length) {
      const index = jobs.shift();
      if (frames.has(index)) continue;
      running++;
      const image = new Image();
      image.decoding = "async";
      image.src = "assets/v12/" + String(index).padStart(2, "0") + ".webp";
      image.decode().then(() => {
        image.id = "motor";
        image.alt = motor.alt;
        frames.set(index, image);
        paint();
      }).catch(() => {
        // Keep the nearest successful frame available on spotty connections.
      }).finally(() => { running--; fill(); });
    }
  }

  function makeQueue() {
    jobs = [last];
    if (!manual) {
      for (const stride of [40,20,10,5,2,1]) {
        if (compact && (stride === 1 || stride === 5)) continue;
        for (let i = stride; i < last; i += stride) {
          if (!jobs.includes(i)) jobs.push(i);
        }
      }
    }
    fill();
  }
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) fill();
  });
  observer.observe(scene);

  let lastTick = 0;
  function animate(now) {
    const step = 1 - Math.exp(-Math.max(8, Math.min(50, now - lastTick)) / 72);
    lastTick = now;
    position += (goal - position) * step;
    if (Math.abs(goal - position) < .08) position = goal;
    paint();
    requested = position !== goal ? requestAnimationFrame(animate) : null;
  }
  function update(next, immediate = false) {
    goal = Math.max(0, Math.min(last, next));
    const value = Math.round(goal);
    if (slider.valueAsNumber !== value) slider.value = value;
    slider.style.setProperty("--fill", (goal / last * 100) + "%");
    const label = value === last ? "Exploded" : value === 0 ? "Assembled" : Math.round(value / last * 100) + "% open";
    if (phase.textContent !== label) {
      phase.textContent = label;
      slider.setAttribute("aria-valuetext", label);
    }
    const reverse = goal > last * .8;
    const action = reverse ? "Reassemble" : manual ? "Show exploded view" : "Scroll to disassemble";
    if (cue.textContent !== action) cue.textContent = action;
    toggle.classList.toggle("reverse", reverse);
    if (manual || immediate) {
      position = goal;
      paint();
    } else if (!requested && position !== goal) {
      requested = requestAnimationFrame(animate);
    }
  }
  function follow() {
    if (manual) return;
    const progress = Math.max(0, Math.min(1, (scrollY - start) / distance));
    if (progress * last !== goal) update(progress * last);
  }
  function measure() {
    // On a short screen the introduction can scroll away before pinning.
    const pin = Math.min(header.offsetHeight, innerHeight - scene.offsetHeight);
    scene.style.top = pin + "px";
    start = hero.offsetTop - pin;
    distance = Math.max(1, hero.offsetHeight - scene.offsetHeight);
    follow();
  }
  function configure() {
    manual = reduced.matches || saving;
    hero.classList.toggle("manual", Boolean(manual));
    slider.step = manual ? last : 1;
    update(0, true);
    measure();
    makeQueue();
  }
  function seek(index, instant) {
    if (!manual) {
      // Match the native scroll position when a visitor drags the control.
      const root = document.documentElement;
      if (instant) root.style.scrollBehavior = "auto";
      window.scrollTo({top: start + distance * index / last, behavior:instant ? "auto" : "smooth"});
      if (instant) root.style.removeProperty("scroll-behavior");
    }
    if (instant || manual) update(index, true);
  }
  slider.addEventListener("input", () => seek(slider.valueAsNumber, true));
  toggle.addEventListener("click", () => seek(goal > last * .8 ? 0 : last, false));
  window.addEventListener("scroll", follow, {passive:true});
  window.addEventListener("resize", measure);
  window.addEventListener("pageshow", measure);
  reduced.addEventListener("change", configure);
  new ResizeObserver(measure).observe(scene);
  configure();
}
setupEngine();
