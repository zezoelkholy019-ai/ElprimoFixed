"use strict";

/**
 * منطق صفحتي تسجيل الدخول (login.html) وإنشاء الحساب (register.html)
 */

document.addEventListener("DOMContentLoaded", () => {
    const auth = window.ElPrimoAuth;
    const { showToast, syncAuthUI } = window.ElPrimoUI;

    // أزرار إظهار وإخفاء كلمة المرور
    document.querySelectorAll(".toggle-password").forEach(button => {
        button.addEventListener("click", () => {
            const targetId = button.dataset.target;
            const input = document.getElementById(targetId);
            if (!input) return;

            const isPassword = input.type === "password";
            input.type = isPassword ? "text" : "password";
            button.innerHTML = isPassword
                ? `<i class="fa-solid fa-eye-slash"></i>`
                : `<i class="fa-solid fa-eye"></i>`;
            button.setAttribute("aria-label", isPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور");
        });
    });

    const showAlert = (element, message, type = "error") => {
        if (!element) return;
        element.hidden = false;
        element.className = `alert-box alert-${type}`;
        element.innerHTML = `<i class="fa-solid ${type === "success" ? "fa-circle-check" : "fa-circle-exclamation"}"></i><span>${message}</span>`;
    };

    const hideAlert = element => {
        if (element) element.hidden = true;
    };

    // --- نموذج تسجيل الدخول ---
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
        const loginAlert = document.getElementById("loginAlert");
        loginForm.addEventListener("submit", async event => {
            event.preventDefault();
            hideAlert(loginAlert);

            const email = document.getElementById("loginEmail").value;
            const password = document.getElementById("loginPassword").value;

            const result = await auth.login({ email, password });
            if (!result.ok) {
                showAlert(loginAlert, result.error, "error");
                return;
            }

            syncAuthUI();
            showAlert(loginAlert, `أهلاً بك يا ${result.user.fullName}! تم تسجيل الدخول بنجاح.`, "success");
            showToast("تم تسجيل الدخول بنجاح");

            const nextUrl = new URLSearchParams(window.location.search).get("redirect");
            setTimeout(() => {
                if (nextUrl && !nextUrl.startsWith("http")) {
                    window.location.href = nextUrl;
                } else if (result.user.role === "admin") {
                    window.location.href = "admin.html";
                } else {
                    window.location.href = "profile.html";
                }
            }, 900);
        });
    }

    // --- نموذج إنشاء الحساب ---
    const registerForm = document.getElementById("registerForm");
    if (registerForm) {
        const registerAlert = document.getElementById("registerAlert");
        registerForm.addEventListener("submit", async event => {
            event.preventDefault();
            hideAlert(registerAlert);

            const fullName = document.getElementById("regName").value;
            const email = document.getElementById("regEmail").value;
            const phone = document.getElementById("regPhone").value;
            const password = document.getElementById("regPassword").value;
            const confirmPassword = document.getElementById("regConfirmPassword").value;

            const result = await auth.register({
                fullName,
                email,
                phone,
                password,
                confirmPassword
            });

            if (!result.ok) {
                showAlert(registerAlert, result.error, "error");
                return;
            }

            syncAuthUI();
            showAlert(registerAlert, "تم إنشاء حسابك بنجاح! جاري تحويلك إلى صفحة حسابك...", "success");
            showToast("مرحباً بك في البريمو!");

            setTimeout(() => {
                window.location.href = "profile.html";
            }, 1000);
        });
    }
});
