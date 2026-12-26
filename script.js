// ----- Sample data -----
const img = id => `https://images.unsplash.com/photo-${id}?w=800&q=80`;
const makeEvent = (id, title, category, date, time, venue, seats, photo, short, full) =>
  ({ id, title, category, date, time, venue, seats, image: img(photo), short, full });

const EVENTS = [
  makeEvent("ai", "AI & Technology Summit", "Technology", "2027-01-18", "10:00", "Main Auditorium", 200, "1540575467063-178a50c2df87", "Explore where AI is heading.", "Talks, live demos and a Q&A on artificial intelligence, careers in tech and student research."),
  makeEvent("web", "Web Development Workshop", "Education", "2027-01-26", "14:00", "Computer Lab 2", 40, "1498050108023-c5249f4df085", "Build your first responsive page.", "A hands-on session covering HTML, CSS and JavaScript. Bring a laptop if you have one."),
  makeEvent("sports", "Annual Sports Gala", "Sports", "2027-02-08", "09:00", "University Sports Ground", 300, "1461896836934-ffe607ba8211", "A day of games and team spirit.", "Athletics, cricket, football and indoor games between departments, ending with a prize ceremony."),
  makeEvent("expo", "Entrepreneurship Expo", "Career", "2027-02-20", "11:00", "Business Block Hall", 150, "1556761175-5973dc0f32e7", "Meet founders and pitch ideas.", "Student startup stalls, founder conversations and an open pitching session with feedback."),
  makeEvent("culture", "Cultural Festival", "Cultural", "2027-03-05", "16:00", "Central Lawn", 500, "1492684223066-81342ee5ff30", "Music, food and performances.", "An evening celebrating regional cultures through performances, food stalls and art."),
  makeEvent("career", "Career Development Seminar", "Career", "2027-03-16", "10:30", "Seminar Hall B", 100, "1521737604893-d14cc237f11d", "Sharpen your CV and interviews.", "Practical advice on CVs, interviews, internships and building a professional profile.")
];

// ----- Storage (safe if localStorage is blocked or corrupted) -----
const load = key => {
  try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : []; }
  catch { return []; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
};

let registrations = load("cp_registrations");
let bookmarks = load("cp_bookmarks");
let activeCategory = "All Events";

const $ = selector => document.querySelector(selector);
const findEvent = id => EVENTS.find(e => e.id === id);
const startOf = e => new Date(`${e.date}T${e.time}`);
const isOpen = e => startOf(e) > new Date();
const formatWhen = e => startOf(e).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const picture = e => `<div class="media"><img src="${e.image}" alt="${e.title}"></div>`;
const registerButton = e => `<button class="btn" data-action="register" data-id="${e.id}" ${isOpen(e) ? "" : "disabled"}>Register Now</button>`;

// ----- Events: search, filter, count, bookmarks -----
function renderEvents() {
  const query = $("#search").value.trim().toLowerCase();
  const list = EVENTS.filter(e =>
    (activeCategory === "All Events" || e.category === activeCategory) &&
    e.title.toLowerCase().includes(query));

  $("#count").textContent = `Showing ${list.length} of ${EVENTS.length} events. Saved: ${bookmarks.length}`;
  $("#grid").innerHTML = list.map(e => {
    const saved = bookmarks.includes(e.id);
    return `<article class="card event">${picture(e)}<div class="body">
      <div class="row"><span class="badge">${e.category}</span>
        <button class="save" data-action="save" data-id="${e.id}" aria-pressed="${saved}" aria-label="Save ${e.title}">${saved ? "★" : "☆"}</button></div>
      <h3>${e.title}</h3><p class="meta">${formatWhen(e)}<br>${e.venue}</p><p>${e.short}</p>
      <div class="row"><button class="btn ghost" data-action="details" data-id="${e.id}">View Details</button>${registerButton(e)}</div>
    </div></article>`;
  }).join("") || `<p class="card empty">No events match. Try another name or category.</p>`;
}

function renderFilters() {
  const categories = ["All Events", "Technology", "Education", "Sports", "Cultural", "Career"];
  $("#filters").innerHTML = categories.map(c =>
    `<button data-category="${c}" class="${c === activeCategory ? "active" : ""}">${c}</button>`).join("");
}

function toggleBookmark(id) {
  bookmarks = bookmarks.includes(id) ? bookmarks.filter(b => b !== id) : [...bookmarks, id];
  save("cp_bookmarks", bookmarks);
  renderEvents();
}

// ----- Details modal (<dialog> closes on Escape by itself) -----
function openModal(id) {
  const e = findEvent(id);
  const left = e.seats - registrations.filter(r => r.eventId === id).length;
  $("#modal").innerHTML = `<button class="close" data-action="close" aria-label="Close">✕</button>${picture(e)}
    <div class="body"><span class="badge">${e.category}</span><h2>${e.title}</h2><p>${e.full}</p>
    <p class="meta">${formatWhen(e)}<br>${e.venue}<br>${isOpen(e) ? `Registration open: ${left} of ${e.seats} sample seats left` : "Registration closed"}</p>
    ${registerButton(e)}</div>`;
  $("#modal").showModal();
}

// ----- Registration -----
const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const showMessage = (form, text, ok) => {
  const box = form.querySelector(".msg");
  box.textContent = text;
  box.className = `msg ${ok ? "ok" : "error"}`;
};
// Returns trimmed form values, or null if any field is empty or the email is wrong
function readForm(form) {
  const data = Object.fromEntries(new FormData(form));
  Object.keys(data).forEach(k => data[k] = data[k].trim());
  if (Object.values(data).some(v => !v)) return showMessage(form, "Please fill in every field."), null;
  if (!validEmail(data.email)) return showMessage(form, "Enter a valid email address, like name@university.edu."), null;
  return data;
}

function registerStudent(event) {
  event.preventDefault(); // no page reload
  const form = event.target;
  const data = readForm(form);
  if (!data) return;
  const chosen = findEvent(data.event);
  const email = data.email.toLowerCase();
  if (!isOpen(chosen)) return showMessage(form, "Registration for this event has closed.");
  if (registrations.some(r => r.eventId === chosen.id && r.email === email))
    return showMessage(form, `This email is already registered for ${chosen.title}.`);

  const updated = [...registrations, { ...data, email, eventId: chosen.id }];
  if (!save("cp_registrations", updated)) return showMessage(form, "Your browser blocked storage, so the registration was not saved.");
  registrations = updated;
  form.reset();
  showMessage(form, `Registration confirmed for ${chosen.title}.`, true);
  renderRegistrations();
}

function renderRegistrations() {
  $("#myList").innerHTML = registrations.map((r, i) => {
    const e = findEvent(r.eventId);
    if (!e) return "";
    return `<article class="card"><h3>${e.title}</h3><p class="meta">${formatWhen(e)}<br>${e.venue}</p>
      <p><span class="badge">${isOpen(e) ? "Confirmed" : "Event passed"}</span></p><br>
      <button class="btn ghost" data-action="cancel" data-index="${i}">Cancel registration</button></article>`;
  }).join("") || `<div class="card empty"><h3>No registrations yet</h3><p>Pick an event and your spot will appear here.</p><br><a class="btn" href="#events">Explore Events</a></div>`;
}

function cancelRegistration(index) {
  registrations.splice(index, 1);
  save("cp_registrations", registrations);
  renderRegistrations();
}

// ----- Countdown to the next event -----
function updateCountdown() {
  const next = EVENTS.filter(isOpen).sort((a, b) => startOf(a) - startOf(b))[0];
  if (!next) { $("#nextName").textContent = "New events coming soon"; $("#timer").textContent = ""; return; }
  const s = Math.floor((startOf(next) - new Date()) / 1000);
  $("#nextName").textContent = `Next up: ${next.title}`;
  $("#timer").textContent = `${Math.floor(s / 86400)}d ${Math.floor(s / 3600) % 24}h ${Math.floor(s / 60) % 60}m ${s % 60}s`;
}

// ----- Event listeners -----
document.addEventListener("click", event => {
  const target = event.target.closest("[data-action], [data-category]");
  if (event.target === $("#modal")) $("#modal").close(); // click on backdrop
  if (!target) return;
  const { action, id, category, index } = target.dataset;

  if (category) { activeCategory = category; renderFilters(); renderEvents(); }
  if (action === "save") toggleBookmark(id);
  if (action === "details") openModal(id);
  if (action === "close") $("#modal").close();
  if (action === "register") {
    $("#modal").close();
    $("#eventSelect").value = id;
    $("#register").scrollIntoView();
  }
  if (action === "cancel") {
    if (target.dataset.confirm) cancelRegistration(Number(index));
    else { target.dataset.confirm = "yes"; target.textContent = "Click again to cancel"; }
  }
});

$("#search").addEventListener("input", renderEvents);
$("#regForm").addEventListener("submit", registerStudent);
$("#contactForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = event.target;
  if (!readForm(form)) return;
  form.reset();
  showMessage(form, "Demo only: your input is valid, but no message was sent.", true);
});

// Mobile menu
const setMenu = open => {
  $("#navLinks").classList.toggle("open", open);
  $("#menuBtn").setAttribute("aria-expanded", open);
};
$("#menuBtn").addEventListener("click", () => setMenu(!$("#navLinks").classList.contains("open")));
$("#navLinks").addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });

// ----- Start -----
$("#eventSelect").innerHTML = `<option value="">Choose an event</option>` +
  EVENTS.map(e => `<option value="${e.id}">${e.title}</option>`).join("");
$("#year").textContent = new Date().getFullYear();
renderFilters();
renderEvents();
renderRegistrations();
updateCountdown();
setInterval(updateCountdown, 1000);
