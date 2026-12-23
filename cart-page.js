"use strict";

/**
 * منطق صفحة سلة المشتريات (cart.html) مع خاصية Undo المبنية على Stack (LIFO)
 */

document.addEventListener("DOMContentLoaded", () => {
    const cartItemsContainer = document.getElementById("cartItemsContainer");
    const cartSummaryCard = document.getElementById("cartSummaryCard");
    const undoBar = document.getElementById("undoBar");
    const undoText = document.getElementById("undoText");
    const undoBtn = document.getElementById("undoBtn");
    const clearCartBtn = document.getElementById("clearCartBtn");
    const stackInfo = document.getElementById("stackInfo");

    const cart = window.ElPrimoCart;
    const { escapeHtml, showToast, syncCartBadges } = window.ElPrimoUI;

    function renderCart() {
        const items = cart.getCartItems();
        const totals = cart.getCartTotals();
        const undoStack = cart.getUndoStack();

        // تحديث شريط التراجع (Stack Undo)
        if (undoBar && undoText) {
            if (!undoStack.isEmpty()) {
                const topItem = undoStack.peek();
                undoBar.hidden = false;
                undoText.textContent = `تم حذف "${topItem.name}" — عناصر محفوظة في مكدس التراجع (Stack): ${undoStack.size()}`;
            } else {
                undoBar.hidden = true;
            }
        }

        if (stackInfo) {
            stackInfo.textContent = `حجم Undo Stack الحالي: ${undoStack.size()} عنصر${undoStack.size() > 0 ? ` | آخر عنصر محذوف (Top): ${undoStack.peek().name}` : ""}`;
        }

        if (!cartItemsContainer) return;

        if (items.length === 0) {
            cartItemsContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-cart-shopping"></i>
                    <h3>سلة المشتريات فارغة</h3>
                    <p>ابدأ بإضافة أجود البقوليات من متجر البريمو.</p>
                    <a href="products.html" class="main-btn" style="margin-top:16px;">تصفح المنتجات</a>
                </div>
            `;
        } else {
            cartItemsContainer.innerHTML = items.map(item => `
                <div class="cart-item" data-id="${item.productId}">
                    <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
                    <div class="cart-item-info">
                        <h3><a href="product.html?id=${item.productId}">${escapeHtml(item.name)}</a></h3>
                        <p>${escapeHtml(item.weight)} — سعر العبوة: ${Number(item.price).toFixed(2)} ج.م</p>
                    </div>
                    <div class="qty-control">
                        <button type="button" class="qty-dec" data-id="${item.productId}" aria-label="تقليل الكمية">-</button>
                        <input type="text" value="${item.qty}" readonly aria-label="الكمية">
                        <button type="button" class="qty-inc" data-id="${item.productId}" aria-label="زيادة الكمية">+</button>
                    </div>
                    <div class="cart-item-subtotal">${(Number(item.price) * Number(item.qty)).toFixed(2)} ج.م</div>
                    <button type="button" class="icon-danger-btn remove-item-btn" data-id="${item.productId}" title="حذف من السلة">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `).join("");
        }

        if (cartSummaryCard) {
            const freeMsg = totals.remainingForFreeShipping > 0 && items.length > 0
                ? `<div class="alert-box alert-info" style="margin-top:14px;">
                       <i class="fa-solid fa-truck-fast"></i>
                       <span>أضف منتجات بقيمة <strong>${totals.remainingForFreeShipping.toFixed(2)} ج.م</strong> للحصول على شحن مجاني!</span>
                   </div>`
                : (items.length > 0
                    ? `<div class="alert-box alert-success" style="margin-top:14px;">
                           <i class="fa-solid fa-circle-check"></i>
                           <span>مبروك! طلبك مؤهل للشحن المجاني.</span>
                       </div>`
                    : "");

            cartSummaryCard.innerHTML = `
                <h2 class="panel-title"><i class="fa-solid fa-receipt"></i> ملخص الطلب</h2>
                <div class="summary-row"><span>عدد القطع</span><strong>${totals.itemsCount}</strong></div>
                <div class="summary-row"><span>المجموع الفرعي</span><strong>${totals.subtotal.toFixed(2)} ج.م</strong></div>
                <div class="summary-row"><span>رسوم التوصيل</span><strong>${totals.shipping === 0 ? "مجاني" : `${totals.shipping.toFixed(2)} ج.م`}</strong></div>
                <div class="summary-row total"><span>الإجمالي النهائي</span><span>${totals.total.toFixed(2)} ج.م</span></div>
                ${freeMsg}
                ${items.length > 0
                    ? `<a href="checkout.html" class="submit-btn green" style="margin-top:16px;">
                           <i class="fa-solid fa-bag-shopping"></i> إتمام الطلب
                       </a>`
                    : `<a href="products.html" class="submit-btn green" style="margin-top:16px;">
                           <i class="fa-solid fa-store"></i> متابعة التسوق
                       </a>`
                }
                <div class="ds-note-box">
                    <strong><i class="fa-solid fa-layer-group"></i> Data Structure (Stack - LIFO):</strong><br>
                    عند حذف أي منتج من السلة يتم دفعه <code>push()</code> إلى مكدس التراجع، وعند الضغط على زر "تراجع" يُسترجع آخر عنصر محذوف باستخدام <code>pop()</code>.
                </div>
            `;
        }

        if (clearCartBtn) {
            clearCartBtn.hidden = items.length === 0;
        }

        syncCartBadges();
    }

    if (cartItemsContainer) {
        cartItemsContainer.addEventListener("click", event => {
            const incBtn = event.target.closest(".qty-inc");
            const decBtn = event.target.closest(".qty-dec");
            const removeBtn = event.target.closest(".remove-item-btn");

            if (incBtn) {
                const id = Number(incBtn.dataset.id);
                const item = cart.getCartItems().find(i => Number(i.productId) === id);
                if (item) cart.updateCartQuantity(id, item.qty + 1);
                renderCart();
            } else if (decBtn) {
                const id = Number(decBtn.dataset.id);
                const item = cart.getCartItems().find(i => Number(i.productId) === id);
                if (item) {
                    const res = cart.updateCartQuantity(id, item.qty - 1);
                    if (res.removed) showToast(`تم حذف "${res.removed.name}" (يمكنك التراجع)`, "info");
                }
                renderCart();
            } else if (removeBtn) {
                const id = Number(removeBtn.dataset.id);
                const res = cart.removeFromCart(id);
                if (res.ok) {
                    showToast(`تم حذف "${res.removed.name}" — اضغط تراجع للاسترجاع`, "info");
                }
                renderCart();
            }
        });
    }

    if (undoBtn) {
        undoBtn.addEventListener("click", () => {
            const res = cart.undoLastRemoval();
            if (res.ok) {
                showToast(`تم استرجاع "${res.restored.name}" إلى السلة`);
            } else {
                showToast(res.error, "warning");
            }
            renderCart();
        });
    }

    if (clearCartBtn) {
        clearCartBtn.addEventListener("click", () => {
            cart.clearCart(true);
            showToast("تم تفريغ السلة مع حفظ العناصر في مكدس التراجع", "info");
            renderCart();
        });
    }

    renderCart();
});
