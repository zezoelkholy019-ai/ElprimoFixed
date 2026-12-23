"use strict";

/**
 * ============================================================================
 * EL PRIMO (البريمو) - صفحة المنتجات (products.html)
 * ============================================================================
 * - تم إصلاح خطأ Syntax السابق في السطر (? .name -> ?.name).
 * - تم استبدال الإيموجي المكسورة داخل <img src="..."> بصور حقيقية احترافية.
 * - تستخدم هذه الصفحة LinkedList حقيقية لإدارة وتصفية واجتياز المنتجات.
 * ============================================================================
 */

document.addEventListener("DOMContentLoaded", () => {
    const { getCategories, getProductsLinkedList } = window.ElPrimoData;
    const { escapeHtml, renderProductCardHtml } = window.ElPrimoUI;

    const categoryList = document.getElementById("categoryList");
    const productsGrid = document.getElementById("productsGrid");
    const categoryTitle = document.getElementById("categoryTitle");
    const productsCount = document.getElementById("productsCount");
    const emptyMessage = document.getElementById("emptyMessage");
    const searchInput = document.getElementById("searchInput");
    const searchBtn = document.getElementById("searchBtn");
    const sortProducts = document.getElementById("sortProducts");
    const gridView = document.getElementById("gridView");
    const listView = document.getElementById("listView");
    const dsStatsText = document.getElementById("dsStatsText");

    const categories = getCategories();
    const params = new URLSearchParams(window.location.search);

    let currentCategory = params.get("category") || "all";
    if (currentCategory !== "all" && !categories.some(item => item.id === currentCategory)) {
        currentCategory = "all";
    }

    if (searchInput && params.get("search")) {
        searchInput.value = params.get("search");
    }

    // ------------------------------------------------------------------------
    // عرض قائمة الأقسام الـ 11 في الشريط الجانبي بصور مصغّرة حقيقية
    // ------------------------------------------------------------------------
    function displayCategories() {
        if (!categoryList) return;
        categoryList.innerHTML = "";

        const allBtn = document.createElement("button");
        allBtn.type = "button";
        allBtn.className = "category-item";
        allBtn.dataset.id = "all";
        allBtn.innerHTML = `
            <span class="category-item-label">
                <span class="category-thumb-icon"><i class="fa-solid fa-layer-group"></i></span>
                جميع المنتجات
            </span>
            <i class="fa-solid fa-chevron-left"></i>
        `;
        allBtn.addEventListener("click", () => selectCategory("all"));
        categoryList.appendChild(allBtn);

        categories.forEach(category => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "category-item";
            button.dataset.id = category.id;
            button.innerHTML = `
                <span class="category-item-label">
                    <img class="category-thumb" src="${escapeHtml(category.image)}" alt="${escapeHtml(category.name)}" loading="lazy">
                    ${escapeHtml(category.name)}
                </span>
                <i class="fa-solid fa-chevron-left"></i>
            `;
            button.addEventListener("click", () => selectCategory(category.id));
            categoryList.appendChild(button);
        });
    }

    function updateActiveCategory() {
        if (!categoryList) return;
        categoryList.querySelectorAll(".category-item").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.id === currentCategory);
        });
    }

    function updateUrlParams(categoryId, searchValue) {
        const url = new URL(window.location.href);
        if (categoryId === "all") {
            url.searchParams.delete("category");
        } else {
            url.searchParams.set("category", categoryId);
        }

        if (searchValue) {
            url.searchParams.set("search", searchValue);
        } else {
            url.searchParams.delete("search");
        }

        window.history.pushState({ category: categoryId, search: searchValue }, "", url);
    }

    function selectCategory(categoryId) {
        currentCategory = categoryId;
        if (searchInput) searchInput.value = "";
        updateUrlParams(categoryId, "");
        updateTitle();
        displayProducts();
        updateActiveCategory();
    }

    function updateTitle() {
        if (!categoryTitle) return;
        if (currentCategory === "all") {
            categoryTitle.textContent = "جميع المنتجات";
        } else {
            const found = categories.find(item => item.id === currentCategory);
            categoryTitle.textContent = found?.name || "جميع المنتجات";
        }
    }

    // ------------------------------------------------------------------------
    // تصفية وترتيب المنتجات باستخدام LinkedList حقيقية
    // ------------------------------------------------------------------------
    function displayProducts() {
        if (!productsGrid) return;

        // 1. جلب كل المنتجات في بنية LinkedList
        const allProductsList = getProductsLinkedList();
        const searchTerm = (searchInput?.value || "").trim().toLowerCase();

        // 2. استخدام دالة filter الخاصة بـ LinkedList لتوليد قائمة مترابطة جديدة
        const filteredList = allProductsList.filter(product => {
            const categoryMatch = currentCategory === "all" || product.category === currentCategory;
            const nameMatch = (product.name || "").toLowerCase().includes(searchTerm);
            const descMatch = (product.description || "").toLowerCase().includes(searchTerm);
            const catName = (categories.find(c => c.id === product.category)?.name || "").toLowerCase();
            const catSearchMatch = catName.includes(searchTerm);
            return categoryMatch && (!searchTerm || nameMatch || descMatch || catSearchMatch);
        });

        // 3. تحويل القائمة المصفاة إلى مصفوفة فقط لأغراض الترتيب
        const result = filteredList.toArray();
        const sortValue = sortProducts?.value || "default";

        if (sortValue === "name") {
            result.sort((a, b) => a.name.localeCompare(b.name, "ar"));
        } else if (sortValue === "low") {
            result.sort((a, b) => {
                if (a.price === null) return 1;
                if (b.price === null) return -1;
                return Number(a.price) - Number(b.price);
            });
        } else if (sortValue === "high") {
            result.sort((a, b) => {
                if (a.price === null) return 1;
                if (b.price === null) return -1;
                return Number(b.price) - Number(a.price);
            });
        }

        if (productsCount) {
            productsCount.textContent = `عدد المنتجات المعروضة: ${result.length}`;
        }

        if (dsStatsText) {
            dsStatsText.textContent = `يتم إدارة المنتجات عبر Linked List: إجمالي العُقد ${allProductsList.length}، بعد التصفية ${filteredList.length}.`;
        }

        if (result.length === 0) {
            productsGrid.innerHTML = "";
            if (emptyMessage) emptyMessage.hidden = false;
            return;
        }

        if (emptyMessage) emptyMessage.hidden = true;
        productsGrid.innerHTML = result.map(renderProductCardHtml).join("");
    }

    // ------------------------------------------------------------------------
    // ربط الأحداث
    // ------------------------------------------------------------------------
    if (searchBtn) {
        searchBtn.addEventListener("click", () => {
            updateUrlParams(currentCategory, (searchInput?.value || "").trim());
            displayProducts();
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", displayProducts);
        searchInput.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                event.preventDefault();
                updateUrlParams(currentCategory, searchInput.value.trim());
                displayProducts();
            }
        });
    }

    if (sortProducts) sortProducts.addEventListener("change", displayProducts);

    if (gridView && listView && productsGrid) {
        gridView.addEventListener("click", () => {
            productsGrid.classList.remove("list-view");
            gridView.classList.add("active");
            listView.classList.remove("active");
        });

        listView.addEventListener("click", () => {
            productsGrid.classList.add("list-view");
            listView.classList.add("active");
            gridView.classList.remove("active");
        });
    }

    window.addEventListener("popstate", () => {
        const nextParams = new URLSearchParams(window.location.search);
        currentCategory = nextParams.get("category") || "all";
        if (searchInput) searchInput.value = nextParams.get("search") || "";
        updateTitle();
        displayProducts();
        updateActiveCategory();
    });

    displayCategories();
    updateTitle();
    displayProducts();
    updateActiveCategory();
});
