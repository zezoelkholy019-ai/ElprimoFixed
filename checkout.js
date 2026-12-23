"use strict";

/**
 * منطق صفحة إتمام الطلب (checkout.html) مع إضافة الطلب إلى Queue (FIFO)
 */

document.addEventListener("DOMContentLoaded", () => {
    const checkoutForm = document.getElementById("checkoutForm");
    const checkoutSummary = document.getElementById("checkoutSummary");
    const checkoutLayout = document.getElementById("checkoutLayout");
    const checkoutSuccess = document.getElementById("checkoutSuccess");
    const checkoutAlert = document.getElementById("checkoutAlert");

    const cart = window.ElPrimoCart;
    const auth = window.ElPrimoAuth;
    const { escapeHtml, showToast, syncCartBadges } = window.ElPrimoUI;

    const items = cart.getCartItems();
    const totals = cart.getCartTotals();

    if (items.length === 0) {
        if (checkoutLayout) {
            checkoutLayout.innerHTML = `
                <div class="panel-card empty-state" style="grid-column:1 / -1;">
                    <i class="fa-solid fa-basket-shopping"></i>
                    <h3>سلة المشتريات فارغة</h3>
                    <p>لا يمكنك إتمام الطلب قبل إضافة منتجات إلى السلة.</p>
                    <a href="products.html" class="main-btn" style="margin-top:16px;">تصفح المنتجات</a>
                </div>
            `;
        }
        return;
    }

    // تعبئة بيانات المستخدم الحالي تلقائياً إذا كان مسجل دخوله
    const user = auth.getCurrentUser();
    if (user) {
        const nameInput = document.getElementById("coName");
        const emailInput = document.getElementById("coEmail");
        const phoneInput = document.getElementById("coPhone");
        if (nameInput && !nameInput.value) nameInput.value = user.fullName || "";
        if (emailInput && !emailInput.value) emailInput.value = user.email || "";
        if (phoneInput && !phoneInput.value) phoneInput.value = user.phone || "";
    }

    if (checkoutSummary) {
        checkoutSummary.innerHTML = `
            <h2 class="panel-title"><i class="fa-solid fa-file-invoice"></i> مراجعة الطلب</h2>
            <div style="margin-bottom:14px;">
                ${items.map(item => `
                    <div class="summary-row">
                        <span>${escapeHtml(item.name)} × ${item.qty}</span>
                        <strong>${(Number(item.price) * Number(item.qty)).toFixed(2)} ج.م</strong>
                    </div>
                `).join("")}
            </div>
            <div class="summary-row"><span>المجموع الفرعي</span><strong>${totals.subtotal.toFixed(2)} ج.م</strong></div>
            <div class="summary-row"><span>رسوم الشحن</span><strong>${totals.shipping === 0 ? "مجاني" : `${totals.shipping.toFixed(2)} ج.م`}</strong></div>
            <div class="summary-row total"><span>الإجمالي المطلوب</span><span>${totals.total.toFixed(2)} ج.م</span></div>
            <div class="ds-note-box">
                <strong><i class="fa-solid fa-list-ol"></i> Data Structure (Queue - FIFO):</strong><br>
                عند تأكيد الطلب يتم إدراجه في نهاية طابور الطلبات عبر <code>enqueue()</code>، ليُعالج في لوحة التحكم بالترتيب العادل (الأقدم وصولاً أولاً).
            </div>
        `;
    }

    if (checkoutForm) {
        checkoutForm.addEventListener("submit", event => {
            event.preventDefault();
            if (checkoutAlert) checkoutAlert.hidden = true;

            const fullName = document.getElementById("coName").value.trim();
            const email = document.getElementById("coEmail").value.trim();
            const phone = document.getElementById("coPhone").value.trim();
            const governorate = document.getElementById("coGov").value.trim();
            const address = document.getElementById("coAddress").value.trim();
            const notes = document.getElementById("coNotes").value.trim();
            const paymentMethod = document.getElementById("coPayment").value;

            const showErr = msg => {
                if (!checkoutAlert) return;
                checkoutAlert.hidden = false;
                checkoutAlert.className = "alert-box alert-error";
                checkoutAlert.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i><span>${msg}</span>`;
            };

            if (fullName.length < 3) return showErr("يرجى إدخال الاسم بالكامل.");
            if (!auth.isValidPhone(phone)) return showErr("يرجى إدخال رقم هاتف مصري صحيح.");
            if (address.length < 8) return showErr("يرجى إدخال عنوان توصيل واضح ومفصل.");

            const res = cart.placeOrder({
                fullName,
                email,
                phone,
                governorate,
                address,
                notes,
                paymentMethod
            });

            if (!res.ok) return showErr(res.error);

            syncCartBadges();
            showToast(`تم تسجيل طلبك رقم ${res.order.id} بنجاح!`);

            if (checkoutLayout) checkoutLayout.hidden = true;
            if (checkoutSuccess) {
                const waUrl = window.ElPrimoData.getWhatsAppOrderUrl(
                    `مرحباً البريمو، قمت بإرسال طلب رقم ${res.order.id} باسم ${res.order.customerName} بإجمالي ${res.order.total.toFixed(2)} ج.م.`
                );
                checkoutSuccess.hidden = false;
                checkoutSuccess.innerHTML = `
                    <div class="panel-card" style="max-width:650px;margin:0 auto;text-align:center;">
                        <i class="fa-solid fa-circle-check" style="font-size:64px;color:var(--green);margin-bottom:14px;"></i>
                        <h2 style="color:var(--dark-green);margin-bottom:10px;">تم استلام طلبك بنجاح!</h2>
                        <p style="font-size:15px;color:#555;margin-bottom:18px;">
                            رقم الطلب: <strong style="color:var(--red);">${escapeHtml(res.order.id)}</strong><br>
                            ترتيبك في طابور المعالجة (Queue Position): <strong>#${res.queuePosition}</strong><br>
                            الإجمالي: <strong>${res.order.total.toFixed(2)} ج.م</strong>
                        </p>
                        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
                            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="main-btn" style="background:#128c7e;border-color:#128c7e;">
                                <i class="fa-brands fa-whatsapp"></i> تأكيد عبر واتساب
                            </a>
                            <a href="profile.html" class="secondary-btn">مراجعة طلباتي</a>
                            <a href="index.html" class="secondary-btn">العودة للرئيسية</a>
                        </div>
                    </div>
                `;
            }
        });
    }
});
