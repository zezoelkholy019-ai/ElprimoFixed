"use strict";

/**
 * ============================================================================
 * EL PRIMO (البريمو) - نظام المصادقة التجريبي (Demo Auth Service)
 * ============================================================================
 * تحذير أمني مهم (Production Security Note):
 * هذا الملف يعمل في مرحلة العرض والتجربة (Demo / Frontend-only).
 * - لا يتم حفظ كلمات المرور كنص عادي (Plain Text) أبداً؛ بل يتم توليد
 *   تجزئة مؤقتة (SHA-256 + Salt عشوائي) باستخدام Web Crypto API وتخزينها
 *   مؤقتاً في sessionStorage فقط للجلسة الحالية.
 * - قبل نشر الموقع للإنتاج الفعلي، يجب نقل التسجيل وتسجيل الدخول بالكامل
 *   إلى خادم Node.js + قاعدة بيانات SQL Server باستخدام:
 *     1. bcrypt أو Argon2 لتشفير كلمات المرور على السيرفر.
 *     2. HttpOnly + Secure Cookies أو JWT قصير العمر للجلسات.
 *     3. التحقق من الصلاحيات (RBAC) على السيرفر وليس المتصفح.
 * ============================================================================
 */

const AUTH_KEYS = {
    // بيانات حسابات تجريبية مؤقتة للجلسة الحالية (لا تُخزن كلمات المرور نصياً)
    users: "elprimo_demo_users_v1",
    // الجلسة الحالية في sessionStorage (تنتهي بإغلاق المتصفح)
    session: "elprimo_active_session_v1"
};

/**
 * تجزئة كلمة المرور مع ملح (Salt) عبر Web Crypto API.
 * ملاحظة: هذه الحماية مناسبة فقط لمنع التخزين النصي في النسخة التجريبية،
 * ولا تُغني عن التشفير الحقيقي في Backend.
 */
async function hashPasswordDemo(password, salt) {
    const encoder = new TextEncoder();
    const data = encoder.encode(`${salt}::${password}::elprimo_demo`);

    if (window.crypto && window.crypto.subtle) {
        const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
    }

    // بديل احتياطي بسيط في حال فتح الصفحة عبر بروتوكول قديم لا يدعم crypto.subtle
    let hash = 2166136261;
    const str = `${salt}::${password}`;
    for (let i = 0; i < str.length; i++) {
        hash ^= str.charCodeAt(i);
        hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    return "demo-" + (hash >>> 0).toString(16);
}

function generateSalt() {
    if (window.crypto && window.crypto.getRandomValues) {
        const bytes = new Uint8Array(12);
        window.crypto.getRandomValues(bytes);
        return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
    }
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * قراءة وحفظ قائمة الحسابات التجريبية في sessionStorage
 * حتى لا تبقى بيانات المستخدمين محفوظة بشكل دائم في LocalStorage.
 */
function readDemoUsers() {
    try {
        const raw = sessionStorage.getItem(AUTH_KEYS.users);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function writeDemoUsers(users) {
    try {
        sessionStorage.setItem(AUTH_KEYS.users, JSON.stringify(users));
    } catch (error) {
        console.warn("تعذر حفظ المستخدمين التجريبيين:", error);
    }
}

/** إنشاء حساب أدمن تجريبي مبدئي للعرض الدراسي */
async function ensureSeededAccounts() {
    const users = readDemoUsers();
    const adminExists = users.some(u => u.email === "admin@elprimo.com");

    if (!adminExists) {
        const salt = generateSalt();
        const passwordHash = await hashPasswordDemo("Primo@2026", salt);
        users.push({
            id: "USR-ADMIN",
            fullName: "إدارة البريمو",
            email: "admin@elprimo.com",
            phone: "01110600769",
            role: "admin",
            salt,
            passwordHash,
            createdAt: new Date().toISOString()
        });
        writeDemoUsers(users);
    }
}

/** التحقق من صحة البريد الإلكتروني */
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
}

/** التحقق من صحة رقم الهاتف المصري */
function isValidPhone(phone) {
    const cleaned = String(phone || "").replace(/\s|-/g, "");
    return /^(010|011|012|015)\d{8}$/.test(cleaned);
}

/** إرجاع نسخة آمنة من بيانات المستخدم بدون hash أو salt */
function sanitizeUser(user) {
    if (!user) return null;
    return {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role || "customer",
        createdAt: user.createdAt
    };
}

/** إنشاء حساب جديد */
async function register({ fullName, email, phone, password, confirmPassword }) {
    await ensureSeededAccounts();

    const cleanName = String(fullName || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPhone = String(phone || "").replace(/\s|-/g, "");

    if (cleanName.length < 3) {
        return { ok: false, error: "يرجى إدخال الاسم بالكامل (3 أحرف على الأقل)." };
    }
    if (!isValidEmail(cleanEmail)) {
        return { ok: false, error: "صيغة البريد الإلكتروني غير صحيحة." };
    }
    if (!isValidPhone(cleanPhone)) {
        return { ok: false, error: "يرجى إدخال رقم هاتف مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015." };
    }
    if (!password || password.length < 8) {
        return { ok: false, error: "كلمة المرور يجب ألا تقل عن 8 أحرف." };
    }
    if (password !== confirmPassword) {
        return { ok: false, error: "كلمة المرور وتأكيد كلمة المرور غير متطابقين." };
    }

    const users = readDemoUsers();
    const duplicate = users.some(u => u.email.toLowerCase() === cleanEmail);
    if (duplicate) {
        return { ok: false, error: "هذا البريد الإلكتروني مسجل بالفعل. يرجى تسجيل الدخول أو استخدام بريد آخر." };
    }

    const salt = generateSalt();
    const passwordHash = await hashPasswordDemo(password, salt);

    const newUser = {
        id: "USR-" + Date.now(),
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: "customer",
        salt,
        passwordHash,
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeDemoUsers(users);

    const safeUser = sanitizeUser(newUser);
    sessionStorage.setItem(AUTH_KEYS.session, JSON.stringify(safeUser));

    return { ok: true, user: safeUser };
}

/** تسجيل الدخول */
async function login({ email, password }) {
    await ensureSeededAccounts();

    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!isValidEmail(cleanEmail)) {
        return { ok: false, error: "يرجى إدخال بريد إلكتروني صحيح." };
    }
    if (!password) {
        return { ok: false, error: "يرجى إدخال كلمة المرور." };
    }

    const users = readDemoUsers();
    const found = users.find(u => u.email.toLowerCase() === cleanEmail);

    if (!found) {
        return { ok: false, error: "البريد الإلكتروني أو كلمة المرور غير صحيحة." };
    }

    const candidateHash = await hashPasswordDemo(password, found.salt);
    if (candidateHash !== found.passwordHash) {
        return { ok: false, error: "البريد الإلكتروني أو كلمة المرور غير صحيحة." };
    }

    const safeUser = sanitizeUser(found);
    sessionStorage.setItem(AUTH_KEYS.session, JSON.stringify(safeUser));

    return { ok: true, user: safeUser };
}

/** تسجيل الخروج */
function logout() {
    sessionStorage.removeItem(AUTH_KEYS.session);
}

/** جلب المستخدم الحالي المسجل دخوله */
function getCurrentUser() {
    try {
        const raw = sessionStorage.getItem(AUTH_KEYS.session);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

/** تحديث بيانات الحساب الشخصية (الاسم / الهاتف) */
function updateProfile({ fullName, phone }) {
    const current = getCurrentUser();
    if (!current) {
        return { ok: false, error: "يرجى تسجيل الدخول أولاً." };
    }

    const cleanName = String(fullName || "").trim();
    const cleanPhone = String(phone || "").replace(/\s|-/g, "");

    if (cleanName.length < 3) {
        return { ok: false, error: "الاسم يجب ألا يقل عن 3 أحرف." };
    }
    if (!isValidPhone(cleanPhone)) {
        return { ok: false, error: "رقم الهاتف المصري غير صحيح." };
    }

    const users = readDemoUsers();
    const idx = users.findIndex(u => u.id === current.id);
    if (idx !== -1) {
        users[idx].fullName = cleanName;
        users[idx].phone = cleanPhone;
        writeDemoUsers(users);
    }

    const updated = { ...current, fullName: cleanName, phone: cleanPhone };
    sessionStorage.setItem(AUTH_KEYS.session, JSON.stringify(updated));
    return { ok: true, user: updated };
}

function isAdmin() {
    const user = getCurrentUser();
    return Boolean(user && user.role === "admin");
}

function isLoggedIn() {
    return getCurrentUser() !== null;
}

// تهيئة الحساب التجريبي عند تحميل الملف
ensureSeededAccounts();

window.ElPrimoAuth = {
    register,
    login,
    logout,
    getCurrentUser,
    updateProfile,
    isAdmin,
    isLoggedIn,
    isValidEmail,
    isValidPhone
};
