const MOBILE_NAV_QUERY = "(max-width: 860px)";
const COPY_FEEDBACK_MS = 1800;

document.documentElement.classList.add("js");

function setupHeaderShadow() {
    const header = document.querySelector(".site-header");
    if (!header) return;

    const update = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
}

function setupMobileNav() {
    const toggle = document.querySelector(".nav-toggle");
    const menu = document.getElementById("nav-menu");
    if (!toggle || !menu) return;

    const setOpen = (isOpen) => {
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
        menu.classList.toggle("is-open", isOpen);
    };

    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", (event) => {
        if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") setOpen(false);
    });
    window.matchMedia(MOBILE_NAV_QUERY).addEventListener("change", () => setOpen(false));
}

function setupActiveNavLink() {
    const links = [...document.querySelectorAll(".nav-links a")];
    const sections = links
        .map((link) => document.querySelector(link.getAttribute("href")))
        .filter(Boolean);
    if (!("IntersectionObserver" in window) || sections.length === 0) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                links.forEach((link) => {
                    link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
                });
            });
        },
        { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((section) => observer.observe(section));
}

function setupReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
        items.forEach((item) => item.classList.add("is-visible"));
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            });
        },
        { rootMargin: "0px 0px -8% 0px" }
    );
    items.forEach((item) => observer.observe(item));
}

function setupCopyButtons() {
    document.querySelectorAll("[data-copy]").forEach((button) => {
        const defaultLabel = button.textContent;

        button.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(button.dataset.copy);
                button.textContent = "Copied";
                button.classList.add("is-done");
            } catch {
                button.textContent = "Press Ctrl+C";
            }
            setTimeout(() => {
                button.textContent = defaultLabel;
                button.classList.remove("is-done");
            }, COPY_FEEDBACK_MS);
        });
    });
}

const TRACE_STEP_DELAY_MS = 650;
const TRACE_ROTATE_DELAY_MS = 4200;

const TRACE_SCENARIOS = {
    routine: {
        subject: "Where is my invoice for November?",
        steps: [
            { agent: "classifier", detail: "billing question → Finance" },
            { agent: "reasoner", detail: "searched Finance knowledge base · 2 sources" },
            { agent: "criticality", detail: "0.12 · low" },
            { agent: "writer", detail: "reply drafted, sources attached" },
            { agent: "mode", detail: "automatic · reply sent ✓", status: "ok" },
        ],
    },
    sensitive: {
        subject: "Formal complaint about a wrong charge",
        steps: [
            { agent: "classifier", detail: "complaint → Finance" },
            { agent: "reasoner", detail: "searched Finance knowledge base · 1 source" },
            { agent: "criticality", detail: "0.86 · high" },
            { agent: "writer", detail: "draft prepared for review" },
            { agent: "mode", detail: "held for a person ⏸", status: "held" },
        ],
    },
};

function createTraceStep({ agent, detail, status }) {
    const item = document.createElement("li");
    item.className = status ? `trace-step is-${status}` : "trace-step";

    const agentLabel = document.createElement("span");
    agentLabel.className = "trace-agent";
    agentLabel.textContent = agent;

    const detailText = document.createElement("span");
    detailText.className = "trace-detail";
    detailText.textContent = detail;

    item.append(agentLabel, detailText);
    return item;
}

function setupAgentTrace() {
    const list = document.getElementById("trace-steps");
    const subject = document.getElementById("trace-subject");
    const tabs = [...document.querySelectorAll("[data-scenario]")];
    if (!list || !subject || tabs.length === 0) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scenarioNames = tabs.map((tab) => tab.dataset.scenario);
    let timers = [];
    let autoRotate = !prefersReducedMotion;

    const clearTimers = () => {
        timers.forEach(clearTimeout);
        timers = [];
    };

    const nextScenarioName = (name) => scenarioNames[(scenarioNames.indexOf(name) + 1) % scenarioNames.length];

    const play = (name) => {
        const scenario = TRACE_SCENARIOS[name];
        if (!scenario) return;

        clearTimers();
        tabs.forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.scenario === name)));
        subject.textContent = scenario.subject;
        list.replaceChildren();

        if (prefersReducedMotion) {
            list.append(...scenario.steps.map(createTraceStep));
            return;
        }

        scenario.steps.forEach((step, index) => {
            timers.push(setTimeout(() => list.append(createTraceStep(step)), (index + 1) * TRACE_STEP_DELAY_MS));
        });

        if (!autoRotate) return;
        const finishedAt = (scenario.steps.length + 1) * TRACE_STEP_DELAY_MS;
        timers.push(setTimeout(() => play(nextScenarioName(name)), finishedAt + TRACE_ROTATE_DELAY_MS));
    };

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            autoRotate = false;
            play(tab.dataset.scenario);
        });
    });

    play(scenarioNames[0]);
}

function setFooterYear() {
    const year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());
}

setupHeaderShadow();
setupMobileNav();
setupActiveNavLink();
setupReveal();
setupCopyButtons();
setupAgentTrace();
setFooterYear();
