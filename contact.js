"use strict";

/**
 * منطق صفحة تواصل معنا (contact.html)
 */

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("contactForm");
    const alertBox = document.getElementById("contactAlert");
    if (!form) return;

    const { saveContactMessage } = window.ElPrimoData;
    const { isValidEmail, isValidPhone } = window.ElPrimoAuth;
    const { showToast } = window.ElPrimoUI;

    form.addEventListener("submit", event => {
        event.preventDefault();
        if (alertBox) alertBox.hidden = true;

        const name = document.getElementById("cName").value.trim();
        const email = document.getElementById("cEmail").value.trim();
        const phone = document.getElementById("cPhone").value.trim();
        const subject = document.getElementById("cSubject").value.trim();
        const message = document.getElementById("cMessage").value.trim();

        const showErr = msg => {
            if (!alertBox) return;
            alertBox.hidden = false;
            alertBox.className = "alert-box alert-error";
            alertBox.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i><span>${msg}</span>`;
        };

        if (name.length < 3) return showErr("يرجى إدخال الاسم بالكامل.");
        if (!isValidEmail(email)) return showErr("صيغة البريد الإلكتروني غير صحيحة.");
        if (!isValidPhone(phone)) return showErr("يرجى إدخال رقم هاتف مصري صحيح.");
        if (message.length < 10) return showErr("يرجى كتابة رسالة أوضح (10 أحرف على الأقل).");

        saveContactMessage({ name, email, phone, subject, message });

        if (alertBox) {
            alertBox.hidden = false;
            alertBox.className = "alert-box alert-success";
            alertBox.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>تم استلام رسالتك بنجاح! سيتواصل معك فريق الطباخ إيجيبت قريباً.</span>`;
        }
        showToast("تم إرسال رسالتك بنجاح");
        form.reset();
    });
});
