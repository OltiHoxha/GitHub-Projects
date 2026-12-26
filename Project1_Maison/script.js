const menuData = {
    dinner: [
        ["Charred Carrots", "Whipped goat cheese, hazelnut, brown butter", "$18"],
        ["Dungeness Crab", "Fennel, grapefruit, preserved lemon", "$24"],
        ["Roasted Beets", "Black currant, chèvre, sunflower", "$17"],
        ["Dayboat Scallops", "Celery root, apple, cider beurre blanc", "$32"],
        ["Heritage Chicken", "Sunchoke, sage, natural jus", "$38"],
        ["Dry-Aged Duck", "Plum, endive, duck liver jus", "$42"],
        ["Wild Mushroom Risotto", "Truffle, pecorino, thyme", "$29"],
        ["Pacific Halibut", "Leek, mussel, saffron broth", "$41"]
    ],
    dessert: [
        ["Olive Oil Cake", "Blood orange, crème fraîche, rosemary", "$15"],
        ["Dark Chocolate", "Malted milk, cocoa nib, sea salt", "$16"],
        ["Pear Tart", "Almond, bay leaf, vanilla cream", "$15"],
        ["Cheese Selection", "Three artisan cheeses, seasonal preserves", "$20"]
    ],
    drinks: [
        ["Maison Spritz", "Aperol, elderflower, sparkling wine", "$16"],
        ["Garden Martini", "Gin, cucumber, basil, dry vermouth", "$17"],
        ["Smoked Old Fashioned", "Bourbon, maple, bitters", "$18"],
        ["Non-Alcoholic", "Pear, chamomile, lemon, tonic", "$12"]
    ]
};

const menuItems = document.querySelector("#menu-items");
const tabs = document.querySelectorAll(".menu-tab");

function renderMenu(category) {
    menuItems.innerHTML = menuData[category].map(([name, description, price]) => `
        <article class="menu-item">
            <div class="menu-item-top">
                <h3>${name}</h3>
                <span class="price">${price}</span>
            </div>
            <p>${description}</p>
        </article>
    `).join("");
}

tabs.forEach(tab => {
    tab.addEventListener("click", () => {
        tabs.forEach(item => {
            item.classList.remove("active");
            item.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        renderMenu(tab.dataset.category);
    });
});

renderMenu("dinner");

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");

function closeMenu() {
    menuToggle.classList.remove("open");
    mainNav.classList.remove("open");
    document.body.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
}

menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.classList.toggle("open", isOpen);
    document.body.classList.toggle("menu-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
});

mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));

const dateInput = document.querySelector("#date");
const today = new Date();
const tomorrow = new Date(today);
tomorrow.setDate(today.getDate() + 1);
dateInput.min = tomorrow.toISOString().split("T")[0];

document.querySelector("#booking-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const status = document.querySelector("#form-status");
    const date = new Date(`${form.date.value}T12:00:00`);
    const formattedDate = date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
    });
    status.textContent = `Thank you — we’re checking availability for ${formattedDate} at ${form.time.value} for ${form.guests.value} guest${form.guests.value === "1" ? "" : "s"}.`;
});

const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
