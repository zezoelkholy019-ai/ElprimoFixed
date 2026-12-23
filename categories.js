"use strict";

/**
 * منطق صفحة الأقسام (categories.html)
 */

document.addEventListener("DOMContentLoaded", () => {
    const grid = document.getElementById("allCategoriesGrid");
    if (!grid) return;

    const categories = window.ElPrimoData.getCategories();
    const productsList = window.ElPrimoData.getProductsLinkedList();
    const { escapeHtml } = window.ElPrimoUI;

    grid.innerHTML = categories.map(cat => {
        const count = productsList.filter(p => p.category === cat.id).length;
        return `
            <a href="products.html?category=${encodeURIComponent(cat.id)}" class="category-card">
                <div class="category-image">
                    <img src="${escapeHtml(cat.image)}" alt="${escapeHtml(cat.name)}" loading="lazy">
                </div>
                <div class="category-info">
                    <h3>${escapeHtml(cat.name)}</h3>
                    <p style="font-size:12px;color:#666;margin-bottom:12px;line-height:1.6;">
                        ${escapeHtml(cat.description)}
                    </p>
                    <span>تصفح القسم (${count}) <i class="fa-solid fa-arrow-left"></i></span>
                </div>
            </a>
        `;
    }).join("");
});
