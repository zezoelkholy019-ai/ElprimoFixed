"use strict";

/**
 * ============================================================================
 * EL PRIMO (البريمو) - أدوات واجهة المستخدم المشتركة (Shared UI Helpers)
 * ============================================================================
 * مسؤول عن:
 * - إشعارات Toast.
 * - مزامنة عداد السلة في كل الصفحات.
 * - مزامنة حالة حساب المستخدم (تسجيل الدخول / الاسم / تسجيل الخروج / Admin).
 * - تفعيل شريط البحث العلوي للانتقال مباشرة إلى صفحة المنتجات مع نص البحث.
 * - حماية النصوص من حقن HTML (escapeHtml).
 * ============================================================================
 */

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
}

function showToast(message, type = "success") {
    let toast = document.getElementById("toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.className = "toast";
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.remove("toast-error", "toast-warning", "toast-info");
    if (type === "error") toast.classList.add("toast-error");
    if (type === "warning") toast.classList.add("toast-warning");
    if (type === "info") toast.classList.add("toast-info");

    toast.classList.add("show");
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

/** تحديث عداد سلة المشتريات في كل الأماكن */
function syncCartBadges() {
    const count = window.ElPrimoCart ? window.ElPrimoCart.getCartCount() : (Number(localStorage.getItem("cartCount")) || 0);
    document.querySelectorAll("#cartCount, .cart-badge").forEach(badge => {
        badge.textContent = String(count);
    });
}

/** مزامنة شريط المستخدم العلوي ورابط "حسابي" في Header */
function syncAuthUI() {
    if (!window.ElPrimoAuth) return;
    const user = window.ElPrimoAuth.getCurrentUser();

    const topAuthArea = document.getElementById("topAuthArea");
    if (topAuthArea) {
        if (user) {
            const firstName = escapeHtml(user.fullName.split(" ")[0]);
            const adminLink = user.role === "admin"
                ? `<a href="admin.html"><i class="fa-solid fa-gauge-high"></i> لوحة التحكم</a>`
                : "";
            topAuthArea.innerHTML = `
                <span class="top-welcome"><i class="fa-solid fa-circle-user"></i> مرحباً، ${firstName}</span>
                ${adminLink}
                <button type="button" class="top-logout-btn" id="globalLogoutBtn">تسجيل الخروج</button>
            `;
            const logoutBtn = document.getElementById("globalLogoutBtn");
            if (logoutBtn) {
                logoutBtn.addEventListener("click", () => {
                    window.ElPrimoAuth.logout();
                    showToast("تم تسجيل الخروج بنجاح");
                    syncAuthUI();
                    setTimeout(() => {
                        if (window.location.pathname.includes("profile.html") || window.location.pathname.includes("admin.html")) {
                            window.location.href = "index.html";
                        }
                    }, 600);
                });
            }
        } else {
            topAuthArea.innerHTML = `
                <a href="login.html"><i class="fa-solid fa-right-to-bracket"></i> تسجيل الدخول</a>
                <a href="register.html"><i class="fa-solid fa-user-plus"></i> إنشاء حساب</a>
            `;
        }
    }

    const accountLink = document.getElementById("headerAccountLink") || document.querySelector(".header-actions .account-link");
    if (accountLink) {
        if (user) {
            const firstName = escapeHtml(user.fullName.split(" ")[0]);
            accountLink.href = user.role === "admin" ? "admin.html" : "profile.html";
            accountLink.innerHTML = `<i class="fa-solid fa-user-check"></i> ${firstName}`;
        } else {
            accountLink.href = "login.html";
            accountLink.innerHTML = `<i class="fa-solid fa-user"></i> حسابي`;
        }
    }
}

/** تفعيل البحث العام في الصفحات الفرعية للانتقال لصفحة المنتجات */
function bindGlobalHeaderSearch() {
    // إذا كانت الصفحة تملك منطق بحث خاص بها (مثل index.html و products.html) نترك لها التحكم
    if (document.body.dataset.customSearch === "true") return;

    const searchInput = document.getElementById("searchInput");
    const searchBtn = document.getElementById("searchBtn");
    if (!searchInput || !searchBtn) return;

    const runSearch = () => {
        const value = searchInput.value.trim();
        if (!value) {
            showToast("اكتب اسم المنتج للبحث", "warning");
            return;
        }
        window.location.href = `products.html?search=${encodeURIComponent(value)}`;
    };

    searchBtn.addEventListener("click", runSearch);
    searchInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            runSearch();
        }
    });
}

function formatDateAr(isoString) {
    if (!isoString) return "—";
    try {
        return new Date(isoString).toLocaleString("ar-EG", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    } catch {
        return isoString;
    }
}

/** توليد كود HTML مشترك لبطاقة منتج (مستعمل في الرئيسية، المنتجات، العروض، والتفاصيل) */
function renderProductCardHtml(product) {
    const category = window.ElPrimoData.getCategoryById(product.category);
    const catName = category ? category.name : "بقوليات البريمو";
    const isOnRequest = product.onRequest || product.price === null;
    const priceText = window.ElPrimoData.formatPrice(product.price, isOnRequest);
    const hasDiscount = !isOnRequest && product.oldPrice && Number(product.oldPrice) > Number(product.price);
    const discountPercent = hasDiscount
        ? Math.round(((Number(product.oldPrice) - Number(product.price)) / Number(product.oldPrice)) * 100)
        : 0;

    const waMessage = `مرحباً، أريد الاستفسار عن منتج ${product.name} (${product.weight}) من البريمو.`;
    const waLink = window.ElPrimoData.getWhatsAppOrderUrl(waMessage);

    return `
        <article class="product-card" data-product-id="${product.id}">
            <a href="product.html?id=${product.id}" class="product-image">
                ${hasDiscount ? `<span class="product-badge">خصم ${discountPercent}%</span>` : ""}
                <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
            </a>
            <div class="product-info">
                <div class="product-meta">
                    <span class="product-category-label">${escapeHtml(catName)}</span>
                    <span class="weight">${escapeHtml(product.weight)}</span>
                </div>
                <h3>
                    <a href="product.html?id=${product.id}">${escapeHtml(product.name)}</a>
                </h3>
                <div class="product-price-wrap">
                    <div class="product-price ${isOnRequest ? "on-request" : ""}">${priceText}</div>
                    ${hasDiscount ? `<span class="product-old-price">${Number(product.oldPrice).toFixed(2)} ج.م</span>` : ""}
                </div>
                <div class="product-actions-row">
                    ${isOnRequest
                        ? `<a class="order-btn whatsapp-btn" href="${waLink}" target="_blank" rel="noopener noreferrer">
                               <i class="fa-brands fa-whatsapp"></i> اطلب عرض سعر
                           </a>`
                        : `<button type="button" class="order-btn add-to-cart-btn" data-id="${product.id}">
                               <i class="fa-solid fa-cart-plus"></i> أضف للسلة
                           </button>`
                    }
                    <a href="product.html?id=${product.id}" class="details-btn" title="عرض التفاصيل" aria-label="عرض تفاصيل ${escapeHtml(product.name)}">
                        <i class="fa-solid fa-eye"></i>
                    </a>
                </div>
            </div>
        </article>
    `;
}

/** تفعيل أزرار "أضف للسلة" على مستوى الصفحة بنمط Event Delegation */
function bindAddToCartButtons() {
    document.addEventListener("click", event => {
        const btn = event.target.closest(".add-to-cart-btn");
        if (!btn) return;
        const productId = btn.dataset.id;
        const result = window.ElPrimoCart.addToCart(productId, 1);
        if (result.ok) {
            showToast(`تمت إضافة "${result.product.name}" إلى سلة المشتريات`);
            syncCartBadges();
        } else {
            showToast(result.error || "تعذرت الإضافة إلى السلة", "warning");
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    syncCartBadges();
    syncAuthUI();
    bindGlobalHeaderSearch();
    bindAddToCartButtons();
});

window.addEventListener("elprimo:cart-updated", syncCartBadges);

window.ElPrimoUI = {
    escapeHtml,
    showToast,
    syncCartBadges,
    syncAuthUI,
    formatDateAr,
    renderProductCardHtml
};
