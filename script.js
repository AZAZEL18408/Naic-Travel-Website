
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Image paths */
const IMG = {
  a: "images/town.jpg",
  b: "images/sunset.jpg",
  c: "images/sands_beach.jpg",

  boats: "images/boats_on_the_shore.jpg",
  village: "images/village.webp",

  /* Accommodation images */
  villas: "images/villas.png",
  beach_front: "images/beach_front.png",

  /* Gallery images */
  facade: "images/facade.png",
  deck: "images/deck.png",
  plaza: "images/plaza.jpg",

  /* Foods and Restaurants images */
  kakanin: "images/kakanin.png",
  seafood: "images/seafood.png",
  pancitluglug: "images/pancitluglug.png",
};

/* Gallery: [image key, crop position, crop size, caption, category] */
const G = [
  ["b", "center", "cover", "Sunset over the bay", "Coastal scenery"],
  ["boats", "15% 40%", "200%", "Boats on the shore", "Beaches"],

  ["facade", "center", "cover", "Heritage facade", "Historical landmarks"],

  ["deck", "center", "cover", "Seaside deck", "Local surroundings"],
  ["village", "80% 20%", "200%", "Village lanes", "Local surroundings"],
  ["b", "80% 30%", "200%", "Golden hour hills", "Coastal scenery"],
  ["plaza", "center", "cover", "Group on the plaza", "Group travel activities"],
  ["beach_front", "center", "cover", "Beach front", "Beaches"],
  ["villas", "center", "cover", "Private Pool Villas", "Accommodation"],
];

/* Apply background image */
function paint(el) {
  $$(".bg", el).forEach((n) => n.remove());

  const imagePath = IMG[el.dataset.img];

  if (!imagePath) {
    console.warn("Image not found:", el.dataset.img);
    return;
  }

  const i = document.createElement("i");
  i.className = "bg";
  i.style.backgroundImage = `url("${imagePath}")`;
  i.style.backgroundPosition = el.dataset.p || "center";
  i.style.backgroundSize = el.dataset.s || "cover";

  el.prepend(i);
}

/* Generate gallery */
$("#grid").innerHTML = G.map(
  (g, k) =>
    `<button class="ph g px"
      data-img="${g[0]}"
      data-p="${g[1]}"
      data-s="${g[2]}"
      data-k="${k}"
      aria-label="Open photo: ${g[3]}">
      <span>${g[3]}</span>
    </button>`,
).join("");

$$("[data-img]").forEach(paint);

/* Lightbox */
const lb = $("#lb");
let cur = 0;

function show(k) {
  cur = (k + G.length) % G.length;

  const g = G[cur];
  const d = $("#lbi");

  d.dataset.img = g[0];
  d.dataset.p = g[1];
  d.dataset.s = g[2];

  paint(d);

  $("#lc").textContent =
    `${g[3]} (${g[4]}) ${cur + 1}/${G.length}`;

  lb.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeLb() {
  lb.hidden = true;
  document.body.style.overflow = "";
}

/* Gallery click events */
$$(".g").forEach((b) =>
  b.addEventListener("click", () => show(+b.dataset.k)),
);

/* Lightbox controls */
$("#lx").onclick = closeLb;
$("#lp").onclick = () => show(cur - 1);
$("#ln").onclick = () => show(cur + 1);

lb.addEventListener("click", (e) => {
  if (e.target === lb) closeLb();
});

/* Keyboard controls */
addEventListener("keydown", (e) => {
  if (lb.hidden) return;

  if (e.key === "Escape") closeLb();
  if (e.key === "ArrowLeft") show(cur - 1);
  if (e.key === "ArrowRight") show(cur + 1);
});

/* Adventure tracker: active nav, section reveal, HUD level */
const secs = $$("main > section");
const links = $$("#menu a");
const dots = $("#dots");

dots.innerHTML = secs.map(() => "<i></i>").join("");

const seen = new Set([0]);

const io = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (!e.isIntersecting) return;

      const i = secs.indexOf(e.target);

      e.target.classList.add("in");
      seen.add(i);

      links.forEach((l) =>
        l.classList.toggle("on", l.hash === "#" + e.target.id),
      );

      $("#lv").textContent =
        `LV ${i + 1}/${secs.length} ${e.target.dataset.n || ""}`;

      $$("i", dots).forEach((d, j) =>
        d.classList.toggle("on", seen.has(j)),
      );
    }),
  { rootMargin: "-40% 0px -55% 0px" },
);

secs.forEach((s) => io.observe(s));

$$("i", dots)[0].classList.add("on");
$("#home").classList.add("in");

/* Scroll progress bar */
const bar = $("#prog i");

function progress() {
  const h = document.documentElement;

  bar.style.width =
    (100 * h.scrollTop) /
    (h.scrollHeight - h.clientHeight || 1) +
    "%";
}

addEventListener("scroll", progress, { passive: true });
progress();

/* Mobile menu */
const burger = $("#burger");
const menu = $("#menu");

burger.onclick = () =>
  burger.setAttribute("aria-expanded", menu.classList.toggle("open"));

links.forEach((l) =>
  l.addEventListener("click", () => {
    menu.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
  }),
);

/* Loader */
const hideLoader = () => $("#loader").classList.add("done");

addEventListener("load", () => setTimeout(hideLoader, 1300));
setTimeout(hideLoader, 4000);

/* Inquiry buttons prefill the subject */
$$("[data-subject]").forEach((a) =>
  a.addEventListener("click", () => {
    $("#subj").value = a.dataset.subject;
  }),
);

/* Contact form (demo: no backend) */
$("#form").addEventListener("submit", (e) => {
  e.preventDefault();

  const f = e.target;
  const m = $("#fm");

  if (!f.checkValidity()) {
    m.style.color = "#b8400f";
    m.textContent =
      "Fill in your name, a valid email, a subject and a message.";
    return;
  }

  m.style.color = "#0b6e5b";
  m.textContent =
    "Message ready! This demo form has no server yet. See the README to connect it.";

  f.reset();
});
