"use strict";

/**
 * منطق صفحة تفاصيل المنتج (product.html)
 */

document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("productDetailContainer");
    const relatedGrid = document.getElementById("relatedProductsGrid");
    const breadcrumbName = document.getElementById("breadcrumbProductName");
    if (!container) return;

    const { getProductById, getCategoryById, getProductsLinkedList, formatPrice, getWhatsAppOrderUrl } = window.ElPrimoData;
    const { escapeHtml, showToast, syncCartBadges, renderProductCardHtml } = window.ElPrimoUI;

    const productId = new URLSearchParams(window.location.search).get("id");
    const product = getProductById(productId);

    if (!product) {
        container.innerHTML = `
            <div class="panel-card empty-state">
                <i class="fa-solid fa-box-open"></i>
                <h3>المنتج غير موجود</h3>
                <p>قد يكون تم حذف المنتج أو الرابط غير صحيح.</p>
                <a href="products.html" class="main-btn" style="margin-top:16px;">العودة إلى المنتجات</a>
            </div>
        `;
        return;
    }

    const category = getCategoryById(product.category);
    const isOnRequest = product.onRequest || product.price === null;
    const hasDiscount = !isOnRequest && product.oldPrice && Number(product.oldPrice) > Number(product.price);
    const waLink = getWhatsAppOrderUrl(`مرحباً، أريد الاستفسار عن ${product.name} (${product.weight}) من البريمو.`);

    document.title = `${product.name} | البريمو EL PRIMO`;
    if (breadcrumbName) breadcrumbName.textContent = product.name;

    container.innerHTML = `
        <div class="panel-card product-detail-layout">
            <div class="product-detail-image">
                <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
            </div>
            <div>
                <div class="detail-badges">
                    <span class="badge-pill badge-green"><i class="fa-solid fa-layer-group"></i> ${escapeHtml(category?.name || "بقوليات")}</span>
                    ${hasDiscount ? `<span class="badge-pill badge-red"><i class="fa-solid fa-tags"></i> عرض خاص</span>` : ""}
                    <span class="badge-pill badge-gold"><i class="fa-solid fa-check-circle"></i> ${product.stock > 0 ? "متوفر في المخزن" : "حسب الطلب"}</span>
                </div>

                <h1 class="detail-title">${escapeHtml(product.name)}</h1>

                <div class="detail-price-box">
                    <span class="detail-price">${formatPrice(product.price, isOnRequest)}</span>
                    ${hasDiscount ? `<span class="detail-old-price">${Number(product.oldPrice).toFixed(2)} ج.م</span>` : ""}
                </div>

                <p class="detail-description">${escapeHtml(product.description)}</p>

                <table class="detail-specs">
                    <tr><th>الوزن / التعبئة</th><td>${escapeHtml(product.weight)}</td></tr>
                    <tr><th>القسم</th><td>${escapeHtml(category?.name || "—")}</td></tr>
                    <tr><th>المنشأ / التعبئة</th><td>${escapeHtml(product.origin || "مصر - الطباخ إيجيبت")}</td></tr>
                    <tr><th>الكمية المتوفرة</th><td>${product.stock > 0 ? `${product.stock} عبوة` : "عند الطلب"}</td></tr>
                </table>

                ${isOnRequest ? `
                    <div class="detail-actions">
                        <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="main-btn" style="background:#128c7e;border-color:#128c7e;">
                            <i class="fa-brands fa-whatsapp"></i> اطلب عرض سعر عبر واتساب
                        </a>
                        <a href="products.html?category=${encodeURIComponent(product.category)}" class="secondary-btn">عرض منتجات القسم</a>
                    </div>
                ` : `
                    <div class="detail-actions">
                        <div class="qty-control">
                            <button type="button" id="qtyMinus" aria-label="تقليل الكمية">-</button>
                            <input type="number" id="qtyInput" value="1" min="1" max="${Math.max(1, product.stock)}">
                            <button type="button" id="qtyPlus" aria-label="زيادة الكمية">+</button>
                        </div>
                        <button type="button" id="detailAddToCart" class="main-btn">
                            <i class="fa-solid fa-cart-plus"></i> أضف إلى السلة
                        </button>
                        <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="secondary-btn">
                            <i class="fa-brands fa-whatsapp"></i> استفسر عبر واتساب
                        </a>
                    </div>
                `}
            </div>
        </div>
    `;

    const qtyInput = document.getElementById("qtyInput");
    const qtyMinus = document.getElementById("qtyMinus");
    const qtyPlus = document.getElementById("qtyPlus");
    const addBtn = document.getElementById("detailAddToCart");

    if (qtyMinus && qtyInput) {
        qtyMinus.addEventListener("click", () => {
            qtyInput.value = String(Math.max(1, Number(qtyInput.value) - 1));
        });
    }
    if (qtyPlus && qtyInput) {
        qtyPlus.addEventListener("click", () => {
            const max = Number(qtyInput.max) || 99;
            qtyInput.value = String(Math.min(max, Number(qtyInput.value) + 1));
        });
    }
    if (addBtn && qtyInput) {
        addBtn.addEventListener("click", () => {
            const res = window.ElPrimoCart.addToCart(product.id, Number(qtyInput.value));
            if (res.ok) {
                syncCartBadges();
                showToast(`تمت إضافة ${qtyInput.value} × "${product.name}" إلى السلة`);
            } else {
                showToast(res.error, "warning");
            }
        });
    }

    if (relatedGrid) {
        const list = getProductsLinkedList();
        const related = list.filter(p => Number(p.id) !== Number(product.id)).toArray().slice(0, 4);
        relatedGrid.innerHTML = related.map(renderProductCardHtml).join("");
    }
});
