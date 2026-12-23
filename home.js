"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const data = window.ElPrimoData;
    const ui = window.ElPrimoUI;
    if (!data || !ui) return;

    // عرض الأقسام من بيانات الموقع المحفوظة.
    const categoriesGrid = document.getElementById("categoriesGrid");
    if (categoriesGrid) {
        const categories = data.getCategories();
        categoriesGrid.innerHTML = categories.map(category => `
            <a class="category-card" href="products.html?category=${encodeURIComponent(category.id)}">
                <div class="category-image">
                    <img src="${ui.escapeHtml(category.image)}" alt="${ui.escapeHtml(category.name)}" loading="lazy"
                         onerror="this.src='${ui.escapeHtml(data.PLACEHOLDER_IMAGE)}'">
                </div>
                <div class="category-info">
                    <h3>${ui.escapeHtml(category.name)}</h3>
                    <p>${ui.escapeHtml(category.description || "")}</p>
                    <strong>تصفح القسم ←</strong>
                </div>
            </a>
        `).join("");
    }

    // عرض المنتجات المميزة، مع إظهار أول المنتجات إذا لم يتم تمييز أي منتج.
    const featuredGrid = document.getElementById("featuredProductsGrid");
    if (featuredGrid) {
        const allProducts = data.getProductsArray();
        const featured = allProducts.filter(product => product.featured);
        const productsToShow = (featured.length ? featured : allProducts).slice(0, 8);
        featuredGrid.innerHTML = productsToShow.length
            ? productsToShow.map(ui.renderProductCardHtml).join("")
            : '<p class="empty-state">لا توجد منتجات متاحة حاليًا.</p>';
    }

    // البانر الرئيسي: صور من hero-posters.js + النصوص، والتنقل بـ Doubly Linked List.
    initHeroSlider();
});

function initHeroSlider() {
    const hero = document.getElementById("heroSlides");
    const List = window.ElPrimoDS?.DoublyLinkedList;
    if (!hero || !List) return;

    const AUTOPLAY_MS = 4000;
    const texts = [
        { badge: "الطباخ إيجيبت تقدم لكم", title: "البريمو", subtitle: "عنوان الجودة والثقة في الأرز والبقوليات", description: "جودة تُرى ... وثقة تدوم" },
        { badge: "اختيار بعناية", title: "منتجات نقية", subtitle: "بقوليات مختارة بعناية فائقة", description: "جودة في الاختيار وتعبئة تحافظ على المنتج" },
        { badge: "EL PRIMO", title: "من الطباخ إيجيبت", subtitle: "خبرة وثقة في منتجاتنا", description: "من قلب مصر إلى موائد العالم" }
    ];
    const textElements = {
        badge: document.getElementById("heroBadge"),
        title: document.getElementById("heroTitle"),
        subtitle: document.getElementById("heroSubtitle"),
        description: document.getElementById("heroDescription")
    };

    // نحمّل الصور أولًا، وأي صورة غير موجودة يتم تجاهلها بدل ظهور مساحة فارغة.
    const loadPoster = poster => new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve({ ...poster, img });
        img.onerror = () => {
            console.warn(`Hero poster not found: ${poster.src}`);
            resolve(null);
        };
        img.src = poster.src;
    });

    Promise.all((window.ElPrimoHeroPosters || []).map(loadPoster)).then(results => {
        const posters = results.filter(Boolean);
        const slides = new List();
        const track = document.createElement("div");
        track.className = "hero-track";

        posters.forEach(poster => {
            const element = document.createElement("div");
            element.className = `hero-slide fit-${poster.fit === "cover" ? "cover" : "contain"}`;

            // خلفية مموهة من نفس الصورة تملأ الفراغ حول الصور ذات الأبعاد المختلفة.
            const backdrop = document.createElement("div");
            backdrop.className = "hero-backdrop";
            backdrop.style.backgroundImage = `url("${encodeURI(poster.src)}")`;

            poster.img.className = "hero-poster";
            poster.img.alt = poster.alt || "";

            element.append(backdrop, poster.img);
            track.appendChild(element);
            slides.add({ ...poster, element });
        });
        hero.prepend(track);

        // عدّاد مستقل للنصوص حتى تظهر كلها ولو كان عدد الصور أقل منها.
        let step = 0;
        let timer = null;
        const dots = [];

        function render(animate = true) {
            const current = slides.current?.data;
            track.querySelectorAll(".hero-slide").forEach(element => {
                const active = element === current?.element;
                element.classList.toggle("active", active);
                element.setAttribute("aria-hidden", String(!active));
            });

            const text = texts[((step % texts.length) + texts.length) % texts.length];
            Object.entries(textElements).forEach(([key, element]) => {
                if (!element) return;
                element.textContent = text[key];
                if (animate) element.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease" });
            });

            dots.forEach((dot, index) => {
                const active = index === slides.getCurrentIndex();
                dot.classList.toggle("active", active);
                dot.setAttribute("aria-current", String(active));
            });
        }

        const showNext = () => { slides.next(); step++; render(); };
        const showPrevious = () => { slides.previous(); step--; render(); };

        // يُعاد ضبط المؤقت بعد كل تنقل يدوي حتى تأخذ الشريحة 4 ثوانٍ كاملة.
        function restartAutoplay() {
            window.clearInterval(timer);
            timer = window.setInterval(showNext, AUTOPLAY_MS);
        }

        const dotsContainer = document.getElementById("sliderDots");
        if (dotsContainer) {
            dotsContainer.innerHTML = "";
            for (let i = 0; i < slides.length && slides.length > 1; i++) {
                const dot = document.createElement("button");
                dot.type = "button";
                dot.setAttribute("aria-label", `الانتقال إلى الشريحة ${i + 1}`);
                dot.addEventListener("click", () => {
                    slides.goTo(i);
                    step = i;
                    render();
                    restartAutoplay();
                });
                dotsContainer.appendChild(dot);
                dots.push(dot);
            }
        }

        document.getElementById("nextSlide")?.addEventListener("click", () => { showNext(); restartAutoplay(); });
        document.getElementById("prevSlide")?.addEventListener("click", () => { showPrevious(); restartAutoplay(); });

        render(false);
        restartAutoplay(); // النصوص تتبدل حتى لو توجد صورة واحدة فقط.
    });
}
