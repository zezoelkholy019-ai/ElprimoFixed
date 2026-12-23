"use strict";

/**
 * منطق صفحة العروض (offers.html)
 */

document.addEventListener("DOMContentLoaded", () => {
    const bundlesGrid = document.getElementById("offersBundlesGrid");
    const discountedGrid = document.getElementById("discountedProductsGrid");

    const { getOffers, getProductsLinkedList, getProductById } = window.ElPrimoData;
    const { escapeHtml, showToast, syncCartBadges, renderProductCardHtml } = window.ElPrimoUI;

    if (bundlesGrid) {
        const offers = getOffers();
        bundlesGrid.innerHTML = offers.map(offer => {
            const items = offer.productIds.map(id => getProductById(id)).filter(Boolean);
            const rawTotal = items.reduce((sum, p) => sum + Number(p.price || 0), 0);
            const discounted = rawTotal * (1 - Number(offer.discountPercent || 0) / 100);

            return `
                <article class="offer-card">
                    <div class="offer-card-img">
                        <span class="product-badge">${escapeHtml(offer.badge)}</span>
                        <img src="${escapeHtml(offer.image)}" alt="${escapeHtml(offer.title)}">
                    </div>
                    <div class="offer-card-body">
                        <h3>${escapeHtml(offer.title)}</h3>
                        <p>${escapeHtml(offer.description)}</p>
                        <div class="product-price-wrap" style="margin-bottom:14px;">
                            <span class="product-price">${discounted.toFixed(2)} ج.م</span>
                            <span class="product-old-price">${rawTotal.toFixed(2)} ج.م</span>
                        </div>
                        <button type="button" class="order-btn add-bundle-btn" data-ids="${offer.productIds.join(",")}" data-title="${escapeHtml(offer.title)}">
                            <i class="fa-solid fa-cart-plus"></i> أضف الباقة للسلة
                        </button>
                    </div>
                </article>
            `;
        }).join("");

        bundlesGrid.addEventListener("click", event => {
            const btn = event.target.closest(".add-bundle-btn");
            if (!btn) return;
            const ids = btn.dataset.ids.split(",").map(Number);
            let added = 0;
            ids.forEach(id => {
                const res = window.ElPrimoCart.addToCart(id, 1);
                if (res.ok) added++;
            });
            syncCartBadges();
            showToast(`تمت إضافة ${added} منتجات من "${btn.dataset.title}" إلى السلة`);
        });
    }

    if (discountedGrid) {
        const list = getProductsLinkedList();
        const discounted = list.filter(p => p.isOffer || (p.oldPrice && Number(p.oldPrice) > Number(p.price))).toArray();
        discountedGrid.innerHTML = discounted.map(renderProductCardHtml).join("");
    }
});
