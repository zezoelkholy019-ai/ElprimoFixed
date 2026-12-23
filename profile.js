"use strict";

/**
 * منطق صفحة حساب المستخدم (profile.html) ومراجعة الطلبات السابقة
 */

document.addEventListener("DOMContentLoaded", () => {
    const profileGuest = document.getElementById("profileGuest");
    const profileContent = document.getElementById("profileContent");
    const profileForm = document.getElementById("profileForm");
    const profileAlert = document.getElementById("profileAlert");
    const userOrdersList = document.getElementById("userOrdersList");
    const logoutBtn = document.getElementById("profileLogoutBtn");
    const adminShortcut = document.getElementById("profileAdminShortcut");

    const auth = window.ElPrimoAuth;
    const cart = window.ElPrimoCart;
    const { escapeHtml, showToast, syncAuthUI, formatDateAr } = window.ElPrimoUI;

    const user = auth.getCurrentUser();
    if (!user) {
        if (profileGuest) profileGuest.hidden = false;
        if (profileContent) profileContent.hidden = true;
        return;
    }

    if (profileGuest) profileGuest.hidden = true;
    if (profileContent) profileContent.hidden = false;
    if (adminShortcut) adminShortcut.hidden = user.role !== "admin";

    const nameEl = document.getElementById("profName");
    const emailEl = document.getElementById("profEmail");
    const phoneEl = document.getElementById("profPhone");
    const welcomeEl = document.getElementById("profileWelcomeTitle");
    const roleBadge = document.getElementById("profileRoleBadge");

    if (welcomeEl) welcomeEl.textContent = `مرحباً، ${user.fullName}`;
    if (roleBadge) roleBadge.textContent = user.role === "admin" ? "مدير النظام (Admin)" : "عميل البريمو";
    if (nameEl) nameEl.value = user.fullName || "";
    if (emailEl) emailEl.value = user.email || "";
    if (phoneEl) phoneEl.value = user.phone || "";

    if (profileForm) {
        profileForm.addEventListener("submit", event => {
            event.preventDefault();
            const res = auth.updateProfile({
                fullName: nameEl.value,
                phone: phoneEl.value
            });

            if (profileAlert) {
                profileAlert.hidden = false;
                profileAlert.className = `alert-box ${res.ok ? "alert-success" : "alert-error"}`;
                profileAlert.innerHTML = `<i class="fa-solid ${res.ok ? "fa-circle-check" : "fa-circle-exclamation"}"></i><span>${res.ok ? "تم تحديث بيانات حسابك بنجاح." : res.error}</span>`;
            }

            if (res.ok) {
                if (welcomeEl) welcomeEl.textContent = `مرحباً، ${res.user.fullName}`;
                syncAuthUI();
                showToast("تم حفظ التعديلات");
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            auth.logout();
            showToast("تم تسجيل الخروج");
            setTimeout(() => { window.location.href = "index.html"; }, 500);
        });
    }

    // عرض الطلبات السابقة للمستخدم
    if (userOrdersList) {
        const orders = cart.getUserOrders(user);
        if (orders.length === 0) {
            userOrdersList.innerHTML = `
                <div class="empty-state" style="padding:30px 10px;">
                    <i class="fa-solid fa-box-open" style="font-size:42px;"></i>
                    <h3>لا توجد طلبات سابقة حتى الآن</h3>
                    <p>ابدأ التسوق وأرسل أول طلب لك من البريمو.</p>
                    <a href="products.html" class="main-btn" style="margin-top:14px;">تصفح المنتجات</a>
                </div>
            `;
        } else {
            userOrdersList.innerHTML = orders.map(order => `
                <div class="order-card">
                    <div class="order-card-head">
                        <div>
                            <strong style="color:var(--red);">${escapeHtml(order.id)}</strong>
                            <span style="font-size:12px;color:#777;margin-right:10px;">${formatDateAr(order.createdAt)}</span>
                        </div>
                        <span class="badge-pill ${order.status === "تم التجهيز" ? "badge-green" : "badge-gold"}">${escapeHtml(order.status)}</span>
                    </div>
                    <div class="order-items-mini">
                        ${order.items.map(i => `${escapeHtml(i.name)} (×${i.qty})`).join(" • ")}
                    </div>
                    <div style="margin-top:10px;font-size:14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                        <span><i class="fa-solid fa-location-dot" style="color:var(--green);"></i> ${escapeHtml(order.governorate)} - ${escapeHtml(order.address)}</span>
                        <strong style="color:var(--dark-green);">الإجمالي: ${Number(order.total).toFixed(2)} ج.م</strong>
                    </div>
                </div>
            `).join("");
        }
    }
});
