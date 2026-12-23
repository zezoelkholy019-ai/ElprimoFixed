"use strict";

/* =========================================================
   EL PRIMO - DATA LAYER  (v2)
   طبقة البيانات: التخزين + البيانات الافتراضية + الترحيل + النسخ الاحتياطي

   ملاحظة: عمليات إضافة/تعديل/حذف المنتجات والأقسام
   موجودة الآن في الملف:  catalog-manager.js
   (لازم يتحمّل بعد data.js)

   الفهرس:
   1. الإعدادات والمفاتيح
   2. بيانات الشركة
   3. البيانات الافتراضية (أقسام / منتجات / عروض)
   4. التخزين (قراءة / كتابة)
   5. الصور (placeholder / ضغط / رفع)
   6. ترحيل البيانات القديمة (Migration)
   7. القراءة: الأقسام / المنتجات / العروض / الرسائل
   8. أدوات مساعدة (سعر / واتساب)
   9. النسخ الاحتياطي
   10. التصدير إلى window
   ========================================================= */


/* =========================================================
   1. الإعدادات والمفاتيح
   ========================================================= */

const STORAGE_KEYS = {
    products: "elprimo_products_v1",
    categories: "elprimo_categories_v1",
    offers: "elprimo_offers_v1",
    orders: "elprimo_orders_v1",
    messages: "elprimo_contact_messages_v1",

    // جديد
    dataVersion: "elprimo_data_version",
    deletedProducts: "elprimo_deleted_default_products",
    deletedCategories: "elprimo_deleted_default_categories"
};

/*
   زوّد الرقم ده كل ما تغيّر DEFAULT_PRODUCTS / DEFAULT_CATEGORIES
   (مسار صورة، منتج جديد...) وهتتحدّث عند كل الزوار تلقائياً
   من غير ما تضيع تعديلاتك أو الصور اللي رفعتها.
*/
const DATA_VERSION = 2;

const IMAGE_LIMITS = {
    maxFileBytes: 8 * 1024 * 1024, // أقصى حجم للملف قبل الضغط
    product: { maxSize: 800, quality: 0.8 },
    category: { maxSize: 600, quality: 0.8 }
};


/* =========================================================
   2. بيانات الشركة
   ========================================================= */

const COMPANY_INFO = {
    nameAr: "البريمو",
    nameEn: "EL PRIMO",
    companyAr: "الطباخ إيجيبت",
    tagline: "جودة تُرى ... وثقة تدوم",
    phones: ["01110600769", "01114449092"],
    whatsappNumber: "201110600769",
    email: "info@elprimo-egypt.com", // ايميل افتراضي
    address: "البحيرة - دمنهور - ك 56 طريق القاهرة الإسكندرية الزراعي - بجوار مجمع الكليات",
    workingHours: "يومياً من 9 صباحاً حتى 9 مساءً (ما عدا الجمعة)",
    shippingFee: 35,
    freeShippingThreshold: 500
};


/* =========================================================
   3. البيانات الافتراضية
   ========================================================= */

const DEFAULT_CATEGORIES = [
    { id: "foul", name: "الفول البلدي", image: "foul.jpg", description: "فول بلدي مصري فاخر حبة عريضة، مفروز بعناية فائقة وسريع التسوية." },
    { id: "lentils", name: "العدس", image: "عدس.jpeg", description: "عدس أصفر وأحمر نقي عالي الجودة، مثالي للشوربة والأطباق اليومية." },
    { id: "chickpeas", name: "الحمص", image: "chickpeas.jpg", description: "حمص ذهبي حبة كبيرة ونظيفة، مناسب للطهي والسلطات والمقبلات." },
    { id: "beans", name: "الفاصوليا", image: "فاصوليا.jpeg", description: "فاصوليا بيضاء مختارة بعناية، لون ناصع وطعم طبيعي غني." },
    { id: "black-eyed-peas", name: "اللوبيا", image: "lobia.jpg", description: "لوبيا بلدي ممتازة مفروزة ونظيفة بنسبة نقاء عالية." },
    { id: "peas", name: "البسلة", image: "peas.jpg", description: "بسلة مجففة خضراء طازجة اللون ومحفوظة بمعايير تعبئة صحية." },
    { id: "lupin", name: "الترمس", image: "lupin.jpg", description: "ترمس بلدي ذهبي فاخر، نظيف وجاهز للنقع والتحضير." },
    { id: "fenugreek", name: "الحلبة", image: "fenugreek.jpg", description: "حلبة بلدي عطرية نقية، غنية بالقيمة الغذائية وخالية من الشوائب." },
    { id: "mung", name: "الماش", image: "mung.jpg", description: "حبوب الماش الخضراء المختارة، مصدر ممتاز للبروتين النباتي." },
    { id: "peanuts", name: "الفول السوداني", image: "peanuts.jpg", description: "فول سوداني مصري عالي الجودة، حبات ممتلئة ومذاق غني." },
    { id: "soybeans", name: "فول الصويا", image: "soybeans.jpg", description: "فول صويا مفروز بعناية للاستخدام الغذائي والتصنيع المنزلي." }
];

const DEFAULT_PRODUCTS = [
    {
        id: 1, category: "foul", name: "فول بلدي فاخر - البريمو", weight: "1 كجم",
        price: 58, oldPrice: 65, stock: 120, origin: "مصر - البحيرة",
        image: "foul.jpg", featured: true, isOffer: true, onRequest: false,
        description: "فول بلدي عريض الحبة مفروز إلكترونياً ونظيف بنسبة عالية، يتميز بقشرة رقيقة وسرعة في التدميس وطعم أصيل."
    },
    {
        id: 2, category: "foul", name: "فول بلدي - عبوة عائلية", weight: "5 كجم",
        price: 275, oldPrice: 300, stock: 45, origin: "مصر - البحيرة",
        image: "foul.jpg", featured: false, isOffer: true, onRequest: false,
        description: "عبوة التوفير العائلية من الفول البلدي الفاخر، محكمة الغلق للحفاظ على النضارة والطعم."
    },
    {
        id: 3, category: "lentils", name: "عدس أصفر مجروش - البريمو", weight: "1 كجم",
        price: 68, oldPrice: null, stock: 150, origin: "مستورد ومفروز في مصر",
        image: "lentils.jpg", featured: true, isOffer: false, onRequest: false,
        description: "عدس أصفر نقي خالٍ من الشوائب والأتربة، سريع الطهي ومثالي لشوربة العدس والأكلات الشتوية."
    },
    {
        id: 4, category: "lentils", name: "عدس بجبة (بني) فاخر", weight: "1 كجم",
        price: 62, oldPrice: 70, stock: 95, origin: "مختار بعناية - الطباخ إيجيبت",
        image: "lentils.jpg", featured: false, isOffer: true, onRequest: false,
        description: "عدس بجبة نقي متناسق الحجم، مناسب للكشري المصري والأطباق الصحية الغنية بالحديد والبروتين."
    },
    {
        id: 5, category: "chickpeas", name: "حمص شام ذهبي فاخر", weight: "1 كجم",
        price: 84, oldPrice: 92, stock: 80, origin: "مفروز ومُعبأ بمعايير عالية",
        image: "chickpeas.jpg", featured: true, isOffer: true, onRequest: false,
        description: "حمص ذهبي حبة كبيرة ممتلئة، مثالي لتحضير الحمص بالطحينة، الفتة، وحمص الشام."
    },
    {
        id: 6, category: "beans", name: "فاصوليا بيضاء فاخرة", weight: "1 كجم",
        price: 88, oldPrice: null, stock: 110, origin: "مصر",
        image: "beans.jpg", featured: true, isOffer: false, onRequest: false,
        description: "فاصوليا بيضاء ناصعة اللون ونظيفة تماماً، سهلة التسوية وتحتفظ بقوامها عند الطهي."
    },
    {
        id: 7, category: "beans", name: "فاصوليا بيضاء - جملة وتجار", weight: "شيكارة 25 كجم",
        price: null, oldPrice: null, stock: 30, origin: "الطباخ إيجيبت - دمنهور",
        image: "beans.jpg", featured: false, isOffer: false, onRequest: true,
        description: "تعبئة خاصة لتجار الجملة والمطاعم والفنادق. تواصل معنا للحصول على أفضل عرض سعر للكميات."
    },
    {
        id: 8, category: "black-eyed-peas", name: "لوبيا بلدي ممتازة", weight: "1 كجم",
        price: 92, oldPrice: null, stock: 75, origin: "مصر",
        image: "lobia.jpg", featured: false, isOffer: false, onRequest: false,
        description: "لوبيا بلدي منتقاة بعناية، طعم غني وقوام متماسك بعد الطهي."
    },
    {
        id: 9, category: "peas", name: "بسلة خضراء مجففة", weight: "1 كجم",
        price: 52, oldPrice: null, stock: 90, origin: "مصر",
        image: "البسلة.jpeg", featured: false, isOffer: false, onRequest: false,
        description: "بسلة مجففة بلونها الأخضر الطبيعي، نظيفة ومُعبأة في أكياس محكمة الغلق لحفظ الجودة."
    },
    {
        id: 10, category: "lupin", name: "ترمس بلدي فاخر", weight: "1 كجم",
        price: 64, oldPrice: 72, stock: 100, origin: "مصر",
        image: "lupin.jpg", featured: false, isOffer: true, onRequest: false,
        description: "ترمس حبة عريضة ذهبية، خالٍ من الكسر والشوائب، مثالي للمناسبات والوجبات الخفيفة."
    },
    {
        id: 11, category: "fenugreek", name: "حلبة بلدي نقية", weight: "500 جم",
        price: 38, oldPrice: null, stock: 140, origin: "مصر - صعيد مصر",
        image: "fenugreek.jpg", featured: false, isOffer: false, onRequest: false,
        description: "حلبة بلدي طبيعية برائحتها المميزة، نظيفة ومفروزة للاستخدام كمشروب صحي أو في الأطعمة."
    },
    {
        id: 12, category: "mung", name: "ماش أخضر مختار", weight: "1 كجم",
        price: 76, oldPrice: null, stock: 60, origin: "مختار بعناية - الطباخ إيجيبت",
        image: "mung.jpg", featured: false, isOffer: false, onRequest: false,
        description: "حبوب ماش خضراء كاملة غنية بالألياف والبروتين النباتي، سريعة التحضير ومناسبة للأنظمة الصحية."
    },
    {
        id: 13, category: "peanuts", name: "فول سوداني مقشر فاخر", weight: "1 كجم",
        price: 115, oldPrice: 128, stock: 85, origin: "مصر - الإسماعيلية",
        image: "peanuts.jpg", featured: true, isOffer: true, onRequest: false,
        description: "فول سوداني حبة كبيرة ممتلئة، مناسب للتحميص وصناعة زبدة الفول السوداني والحلويات."
    },
    {
        id: 14, category: "soybeans", name: "فول صويا نقي", weight: "1 كجم",
        price: 49, oldPrice: null, stock: 110, origin: "الطباخ إيجيبت",
        image: "soybeans.jpg", featured: false, isOffer: false, onRequest: false,
        description: "فول صويا أصفر مفروز بنسبة نقاء عالية، غني بالبروتين النباتي ومتعدد الاستخدامات الغذائية."
    }
];

const DEFAULT_OFFERS = [
    {
        id: "offer-1", title: "باقة المطبخ المصري", badge: "وفر 12%",
        description: "1 كجم فول بلدي + 1 كجم عدس أصفر + 1 كجم حمص شام + 1 كجم فاصوليا بيضاء.",
        productIds: [1, 3, 5, 6], discountPercent: 12, image: "poster1.jpeg"
    },
    {
        id: "offer-2", title: "عرض التوفير العائلي", badge: "الأكثر طلباً",
        description: "عبوة فول بلدي 5 كجم + عدس بجبة + ترمس بلدي بسعر مميز.",
        productIds: [2, 4, 10], discountPercent: 10, image: "foul.jpg"
    },
    {
        id: "offer-3", title: "باقة البروتين النباتي", badge: "خصم خاص",
        description: "ماش أخضر + فول سوداني مقشر + فول صويا نقي + حمص شام.",
        productIds: [12, 13, 14, 5], discountPercent: 8, image: "peanuts.jpg"
    }
];

function cloneList(list) {
    return list.map(function (item) { return { ...item }; });
}


/* =========================================================
   4. التخزين
   ========================================================= */

function readStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallback;

        const data = JSON.parse(raw);
        if (data === null || data === undefined) return fallback;

        return data;
    } catch (error) {
        console.error("خطأ أثناء قراءة البيانات:", key, error);
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        // غالباً المساحة خلصت (حد localStorage حوالي 5MB)
        console.error("خطأ أثناء حفظ البيانات:", key, error);
        return false;
    }
}

/* حجم البيانات المحفوظة تقريباً (بالـ KB) - مفيد لعرضه في لوحة الإدارة */
function getStorageUsageKB() {
    let chars = 0;
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            chars += key.length + (localStorage.getItem(key) || "").length;
        }
    } catch (error) {
        return 0;
    }
    return Math.round((chars * 2) / 1024); // كل حرف = 2 بايت في UTF-16
}


/* =========================================================
   5. الصور
   ========================================================= */

// صورة بديلة تظهر لو الملف مش موجود (SVG جوه الكود، مفيش ملف خارجي)
const PLACEHOLDER_IMAGE = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'>" +
    "<rect width='400' height='300' fill='#f1f1f1'/>" +
    "<text x='200' y='155' font-family='Arial' font-size='22' fill='#999' text-anchor='middle'>EL PRIMO</text>" +
    "</svg>"
);

function isCustomImage(src) {
    return String(src || "").indexOf("data:") === 0;
}

/*
   استخدمها في الـ HTML:
   <img src="..." onerror="ElPrimoData.imageOnError(this)">
*/
function imageOnError(img) {
    if (!img || img.dataset.fallbackDone === "1") return;
    img.dataset.fallbackDone = "1";
    img.src = PLACEHOLDER_IMAGE;
}

/* يقرأ ملف صورة ويصغّره ويضغطه ويرجّع Data URL جاهز للحفظ */
function fileToCompressedDataUrl(file, options) {
    const opts = options || IMAGE_LIMITS.product;
    const maxSize = opts.maxSize || 800;
    const quality = opts.quality || 0.8;

    return new Promise(function (resolve, reject) {
        if (!file || !file.type || file.type.indexOf("image/") !== 0) {
            reject(new Error("الملف المختار ليس صورة."));
            return;
        }
        if (file.size > IMAGE_LIMITS.maxFileBytes) {
            reject(new Error("حجم الصورة كبير جداً (الحد الأقصى 8 ميجا)."));
            return;
        }

        const reader = new FileReader();
        reader.onerror = function () { reject(new Error("تعذر قراءة الصورة.")); };

        reader.onload = function (event) {
            const img = new Image();
            img.onerror = function () { reject(new Error("الصورة تالفة أو غير مدعومة.")); };

            img.onload = function () {
                const ratio = Math.min(1, maxSize / Math.max(img.width, img.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(img.width * ratio));
                canvas.height = Math.max(1, Math.round(img.height * ratio));

                const ctx = canvas.getContext("2d");
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                resolve(canvas.toDataURL("image/jpeg", quality));
            };

            img.src = event.target.result;
        };

        reader.readAsDataURL(file);
    });
}


/* =========================================================
   6. ترحيل البيانات القديمة (Migration)
   =========================================================
   المشكلة: أول مرة بتحفظ DEFAULT_* في localStorage، وبعدها أي تعديل
   في الكود مش بيظهر. الحل: نقارن نسخة البيانات المحفوظة بـ DATA_VERSION
   ولو أقدم نعمل دمج ذكي:
   - الصور الافتراضية تتحدّث من الكود
   - الصور اللي رفعتها بنفسك (data:) ما بتتلمسش
   - تعديلاتك على الأسعار والأسماء تفضل زي ما هي
   - المنتجات/الأقسام الجديدة في الكود تتضاف (إلا اللي حذفتها بإيدك)
*/

// المتصفحات التي زارت الموقع قبل نقل الصور تحتفظ بالمسار القديم في localStorage
function stripOldImageFolder() {
    const keys = [
        STORAGE_KEYS.products, STORAGE_KEYS.categories, STORAGE_KEYS.offers, STORAGE_KEYS.orders,
        "elprimo_cart_items_v1", "elprimo_cart_undo_stack_v1",
        "elprimo_orders_queue_v1", "elprimo_processed_orders_v1"
    ];
    try {
        keys.forEach(function (key) {
            const raw = localStorage.getItem(key);
            if (!raw) return;
            const fixed = raw.replace(/("image"\s*:\s*")(?:\.\/)?images\//g, "$1");
            if (fixed !== raw) localStorage.setItem(key, fixed);
        });
    } catch (error) {
        console.error("تعذر تحديث مسارات الصور المحفوظة:", error);
    }
}

function migrateData() {
    stripOldImageFolder();

    const current = Number(readStorage(STORAGE_KEYS.dataVersion, 0)) || 0;
    if (current >= DATA_VERSION) return false;

    const deletedProducts = readStorage(STORAGE_KEYS.deletedProducts, []);
    const deletedCategories = readStorage(STORAGE_KEYS.deletedCategories, []);

    // قبل النسخة 1 ما كناش بنسجّل المحذوفات، فمينفعش نرجّع منتجات ناقصة
    // (ممكن تكون اتحذفت قصداً)
    const canAddMissing = current >= 1;

    /* ---------- الأقسام ---------- */
    const storedCats = readStorage(STORAGE_KEYS.categories, null);
    if (Array.isArray(storedCats)) {
        const catIds = new Set(storedCats.map(function (c) { return c.id; }));

        const mergedCats = storedCats.map(function (cat) {
            const def = DEFAULT_CATEGORIES.find(function (d) { return d.id === cat.id; });
            if (def && !isCustomImage(cat.image)) {
                return { ...cat, image: def.image };
            }
            return cat;
        });

        if (canAddMissing) {
            DEFAULT_CATEGORIES.forEach(function (def) {
                if (!catIds.has(def.id) && deletedCategories.indexOf(def.id) === -1) {
                    mergedCats.push({ ...def });
                }
            });
        }

        writeStorage(STORAGE_KEYS.categories, mergedCats);
    }

    /* ---------- المنتجات ---------- */
    const storedProducts = readStorage(STORAGE_KEYS.products, null);
    if (Array.isArray(storedProducts)) {
        const finalCats = readStorage(STORAGE_KEYS.categories, DEFAULT_CATEGORIES);
        const catIds = new Set(finalCats.map(function (c) { return c.id; }));
        const prodIds = new Set(storedProducts.map(function (p) { return Number(p.id); }));

        const mergedProducts = storedProducts.map(function (product) {
            const def = DEFAULT_PRODUCTS.find(function (d) { return d.id === Number(product.id); });
            if (def && !isCustomImage(product.image)) {
                return { ...product, image: def.image };
            }
            return product;
        });

        if (canAddMissing) {
            DEFAULT_PRODUCTS.forEach(function (def) {
                const notDeleted = deletedProducts.indexOf(def.id) === -1;
                if (!prodIds.has(def.id) && notDeleted && catIds.has(def.category)) {
                    mergedProducts.push({ ...def });
                }
            });
        }

        writeStorage(STORAGE_KEYS.products, mergedProducts);
    }

    writeStorage(STORAGE_KEYS.dataVersion, DATA_VERSION);
    return true;
}

// يتنفذ تلقائياً أول ما الملف يتحمّل
migrateData();


/* =========================================================
   7. القراءة
   ========================================================= */

/* ---------- الأقسام ---------- */

function getCategories() {
    const stored = readStorage(STORAGE_KEYS.categories, null);

    if (!Array.isArray(stored)) {
        writeStorage(STORAGE_KEYS.categories, DEFAULT_CATEGORIES);
        writeStorage(STORAGE_KEYS.dataVersion, DATA_VERSION);
        return cloneList(DEFAULT_CATEGORIES);
    }
    return stored;
}

function saveCategories(categories) {
    return writeStorage(STORAGE_KEYS.categories, categories);
}

function getCategoryById(categoryId) {
    return getCategories().find(function (category) {
        return category.id === categoryId;
    }) || null;
}

/* ---------- المنتجات ---------- */

function getProductsArray() {
    const stored = readStorage(STORAGE_KEYS.products, null);

    if (!Array.isArray(stored)) {
        writeStorage(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
        writeStorage(STORAGE_KEYS.dataVersion, DATA_VERSION);
        return cloneList(DEFAULT_PRODUCTS);
    }
    // حتى لو المصفوفة فاضية ما نرجّعش الافتراضي (المستخدم ممكن يكون حذف كل شيء)
    return stored;
}

/*
   القائمة المتصلة (LinkedList) من ملف data-structures.js.
   لو الملف مش متحمّل بنرجع نسخة بسيطة بنفس الدوال عشان الموقع ما يقفش.
*/
function createFallbackList(items) {
    const arr = items.slice();
    return {
        get length() { return arr.length; },
        append: function (item) { arr.push(item); },
        forEach: function (fn) { arr.forEach(fn); },
        find: function (fn) { return arr.find(fn); },
        updateBy: function (match, update) {
            const index = arr.findIndex(match);
            if (index === -1) return null;
            arr[index] = update(arr[index]);
            return arr[index];
        },
        removeBy: function (match) {
            const index = arr.findIndex(match);
            if (index === -1) return null;
            return arr.splice(index, 1)[0];
        },
        toArray: function () { return arr.slice(); }
    };
}

function getProductsLinkedList() {
    const items = getProductsArray();

    if (window.ElPrimoDS && window.ElPrimoDS.LinkedList) {
        return window.ElPrimoDS.LinkedList.fromArray(items);
    }
    return createFallbackList(items);
}

function saveProductsList(linkedListOrArray) {
    const arr = Array.isArray(linkedListOrArray)
        ? linkedListOrArray
        : linkedListOrArray.toArray();

    const saved = writeStorage(STORAGE_KEYS.products, arr);
    if (!saved) console.error("لم يتم حفظ المنتجات.");

    return saved ? arr : null;
}

function getProductById(productId) {
    const id = Number(productId);
    return getProductsLinkedList().find(function (product) {
        return Number(product.id) === id;
    }) || null;
}

/* ---------- العروض ---------- */

function getOffers() {
    const stored = readStorage(STORAGE_KEYS.offers, null);

    if (!Array.isArray(stored)) {
        writeStorage(STORAGE_KEYS.offers, DEFAULT_OFFERS);
        return cloneList(DEFAULT_OFFERS);
    }
    return stored;
}

function saveOffers(offers) {
    return writeStorage(STORAGE_KEYS.offers, offers);
}

/* ---------- رسائل التواصل ---------- */

function getContactMessages() {
    return readStorage(STORAGE_KEYS.messages, []);
}

function saveContactMessage(messageObj) {
    const messages = getContactMessages();

    const newMessage = {
        id: "MSG-" + Date.now(),
        createdAt: new Date().toISOString(),
        ...messageObj
    };

    messages.unshift(newMessage);
    writeStorage(STORAGE_KEYS.messages, messages);

    return newMessage;
}


/* =========================================================
   8. أدوات مساعدة
   ========================================================= */

function formatPrice(price, onRequest) {
    if (
        onRequest === true ||
        price === null ||
        price === undefined ||
        Number.isNaN(Number(price))
    ) {
        return "السعر عند الطلب";
    }
    return Number(price).toFixed(2) + " ج.م";
}

function getWhatsAppOrderUrl(text) {
    return "https://wa.me/" +
        COMPANY_INFO.whatsappNumber +
        "?text=" +
        encodeURIComponent(text);
}


/* =========================================================
   9. النسخ الاحتياطي
   ========================================================= */

function exportBackup() {
    const backup = {
        dataVersion: DATA_VERSION,
        products: getProductsArray(),
        categories: getCategories(),
        offers: getOffers(),
        messages: getContactMessages(),
        deletedProducts: readStorage(STORAGE_KEYS.deletedProducts, []),
        deletedCategories: readStorage(STORAGE_KEYS.deletedCategories, []),
        createdAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(backup, null, 4)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "el-primo-backup.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function importBackup(file) {
    return new Promise(function (resolve, reject) {
        if (!file) {
            reject("لم يتم اختيار ملف.");
            return;
        }

        const reader = new FileReader();

        reader.onload = function (event) {
            try {
                const backup = JSON.parse(event.target.result);

                if (
                    !backup ||
                    !Array.isArray(backup.products) ||
                    !Array.isArray(backup.categories) ||
                    !Array.isArray(backup.offers)
                ) {
                    reject("ملف النسخة الاحتياطية غير صالح.");
                    return;
                }

                const ok =
                    writeStorage(STORAGE_KEYS.products, backup.products) &&
                    writeStorage(STORAGE_KEYS.categories, backup.categories) &&
                    writeStorage(STORAGE_KEYS.offers, backup.offers);

                if (!ok) {
                    reject("حدث خطأ أثناء استعادة البيانات (ربما المساحة ممتلئة).");
                    return;
                }

                if (Array.isArray(backup.messages)) {
                    writeStorage(STORAGE_KEYS.messages, backup.messages);
                }
                writeStorage(STORAGE_KEYS.deletedProducts, Array.isArray(backup.deletedProducts) ? backup.deletedProducts : []);
                writeStorage(STORAGE_KEYS.deletedCategories, Array.isArray(backup.deletedCategories) ? backup.deletedCategories : []);

                // لو النسخة قديمة نخلي الترحيل يطبّق عليها
                writeStorage(STORAGE_KEYS.dataVersion, Number(backup.dataVersion) || 0);
                migrateData();

                resolve(true);
            } catch (error) {
                reject("تعذر قراءة ملف النسخة الاحتياطية.");
            }
        };

        reader.onerror = function () { reject("حدث خطأ أثناء قراءة الملف."); };
        reader.readAsText(file);
    });
}


/* =========================================================
   10. التصدير إلى window
   (عمليات الإضافة والتعديل والحذف بتتضاف هنا تلقائياً
    من catalog-manager.js)
   ========================================================= */

window.ElPrimoData = {
    STORAGE_KEYS,
    DATA_VERSION,
    IMAGE_LIMITS,
    COMPANY_INFO,
    DEFAULT_CATEGORIES,
    DEFAULT_PRODUCTS,
    DEFAULT_OFFERS,
    PLACEHOLDER_IMAGE,

    readStorage,
    writeStorage,
    getStorageUsageKB,
    migrateData,

    getCategories,
    saveCategories,
    getCategoryById,

    getProductsArray,
    getProductsLinkedList,
    saveProductsList,
    getProductById,

    getOffers,
    saveOffers,

    getContactMessages,
    saveContactMessage,

    isCustomImage,
    imageOnError,
    fileToCompressedDataUrl,

    formatPrice,
    getWhatsAppOrderUrl,

    exportBackup,
    importBackup
};

/* =========================================================
   END OF EL PRIMO DATA LAYER
   ========================================================= */
