"use strict";

/* =========================================================
   EL PRIMO - CATALOG MANAGER
   إدارة المنتجات والأقسام: إضافة / تعديل / حذف / تغيير الصور

   - لازم يتحمّل بعد data.js
   - كل الدوال بترمي Error برسالة عربي لو فيه مشكلة (بيانات ناقصة،
     مساحة ممتلئة...) فاستخدم try/catch وأظهر err.message للمستخدم.
   - بعد أي تغيير بيتبعت حدث على window اسمه "elprimo:catalog-changed"
     تقدر تسمعله وتعيد رسم الجدول:
         window.addEventListener("elprimo:catalog-changed", renderAdmin);

   الاستخدام:
       ElPrimoCatalog.addProduct({...})
       ElPrimoCatalog.updateProduct(5, { price: 90 })
       ElPrimoCatalog.deleteProduct(5)
       ElPrimoCatalog.setProductImage(5, fileInput.files[0])   // async

       ElPrimoCatalog.addCategory({ name: "الأرز" })
       ElPrimoCatalog.updateCategory("rice", { name: "الأرز المصري" })
       ElPrimoCatalog.deleteCategory("rice", { products: "move", moveTo: "foul" })
       ElPrimoCatalog.setCategoryImage("rice", file)           // async
   ========================================================= */

(function () {

    const Data = window.ElPrimoData;

    if (!Data) {
        throw new Error("catalog-manager.js لازم يتحمّل بعد data.js");
    }

    const KEYS = Data.STORAGE_KEYS;

    const PRODUCT_FIELDS = [
        "category", "name", "weight", "price", "oldPrice", "stock",
        "origin", "image", "featured", "isOffer", "onRequest", "description"
    ];

    const CATEGORY_FIELDS = ["name", "description", "image"];

    const FULL_STORAGE_MESSAGE = "المساحة المخصصة للحفظ ممتلئة. احذف بعض الصور أو استخدم صورة أصغر.";


    /* =========================================================
       أدوات داخلية
       ========================================================= */

    function fail(message) {
        throw new Error(message);
    }

    function notify(type, detail) {
        try {
            window.dispatchEvent(new CustomEvent("elprimo:catalog-changed", {
                detail: Object.assign({ type: type }, detail || {})
            }));
        } catch (error) {
            /* مش مهم لو الحدث ما اتبعتش */
        }
    }

    function cleanText(value) {
        return value === undefined || value === null ? "" : String(value).trim();
    }

    /* "" / null / undefined => null ، غير كده رقم أو خطأ */
    function toNumberOrNull(value, label) {
        if (value === "" || value === null || value === undefined) return null;

        const num = Number(value);
        if (!Number.isFinite(num)) fail("قيمة " + label + " غير صالحة.");

        return num;
    }

    function pick(source, allowed) {
        const result = {};
        allowed.forEach(function (key) {
            if (source && source[key] !== undefined) result[key] = source[key];
        });
        return result;
    }

    function readList(key) {
        const list = Data.readStorage(key, []);
        return Array.isArray(list) ? list : [];
    }

    function addToList(key, values) {
        const list = readList(key);
        let changed = false;

        values.forEach(function (value) {
            if (list.indexOf(value) === -1) {
                list.push(value);
                changed = true;
            }
        });

        if (changed) Data.writeStorage(key, list);
    }


    /* =========================================================
       المنتجات - بناء والتحقق
       ========================================================= */

    /* يبني منتج كامل من (المنتج القديم + التعديلات) ويتحقق منه */
    function buildProduct(base, updates) {

        const input = pick(updates, PRODUCT_FIELDS);
        const merged = Object.assign({}, base, input);

        // تنظيف النصوص
        merged.name = cleanText(merged.name);
        merged.weight = cleanText(merged.weight) || "1 كجم";
        merged.origin = cleanText(merged.origin) || "مصر - الطباخ إيجيبت";
        merged.description = cleanText(merged.description) ||
            "منتج مختار بعناية من البريمو - الطباخ إيجيبت.";

        // الأعلام
        merged.featured = Boolean(merged.featured);
        merged.isOffer = Boolean(merged.isOffer);
        merged.onRequest = Boolean(merged.onRequest);

        // الأرقام
        merged.price = toNumberOrNull(merged.price, "السعر");
        merged.oldPrice = toNumberOrNull(merged.oldPrice, "السعر القديم");

        const stock = toNumberOrNull(merged.stock, "الكمية");
        merged.stock = stock === null ? 0 : Math.floor(stock);

        // لو السعر عند الطلب نلغي السعر
        if (merged.onRequest) {
            merged.price = null;
            merged.oldPrice = null;
        }

        // التحقق
        if (!merged.name) fail("اسم المنتج مطلوب.");

        if (!merged.category || !Data.getCategoryById(merged.category)) {
            fail("القسم المختار غير موجود.");
        }

        if (!merged.onRequest && (merged.price === null || merged.price <= 0)) {
            fail("أدخل سعراً صحيحاً أو فعّل خيار \"السعر عند الطلب\".");
        }

        if (merged.oldPrice !== null && merged.oldPrice < 0) {
            fail("السعر القديم غير صالح.");
        }

        if (merged.stock < 0) fail("الكمية لا يمكن أن تكون سالبة.");

        if (!merged.image) {
            const category = Data.getCategoryById(merged.category);
            merged.image = (category && category.image) || Data.PLACEHOLDER_IMAGE;
        }

        return merged;
    }

    /*
       رقم المنتج الجديد: أكبر رقم موجود أو اتحذف أو افتراضي + 1
       (عشان منتج جديد ما ياخدش رقم منتج افتراضي محذوف، وإلا الترحيل
        ممكن يبدّل صورته بصورة المنتج الافتراضي)
    */
    function nextProductId(list) {
        let maxId = 0;

        list.forEach(function (product) {
            maxId = Math.max(maxId, Number(product.id) || 0);
        });

        readList(KEYS.deletedProducts).forEach(function (id) {
            maxId = Math.max(maxId, Number(id) || 0);
        });

        Data.DEFAULT_PRODUCTS.forEach(function (product) {
            maxId = Math.max(maxId, Number(product.id) || 0);
        });

        return maxId + 1;
    }

    function saveProductsOrFail(list) {
        if (!Data.saveProductsList(list)) fail(FULL_STORAGE_MESSAGE);
    }

    /* لما منتجات تتحذف: نسجّلها ونشيلها من العروض */
    function forgetProducts(ids) {
        if (!ids.length) return;

        addToList(KEYS.deletedProducts, ids);

        const offers = Data.getOffers();
        let changed = false;

        offers.forEach(function (offer) {
            if (!Array.isArray(offer.productIds)) return;

            const kept = offer.productIds.filter(function (id) {
                return ids.indexOf(Number(id)) === -1;
            });

            if (kept.length !== offer.productIds.length) {
                offer.productIds = kept;
                changed = true;
            }
        });

        if (changed) Data.saveOffers(offers);
    }


    /* =========================================================
       المنتجات - القراءة
       ========================================================= */

    /*
       filters (كلها اختيارية):
       { category: "foul", search: "فول", featured: true, onlyOffers: true }
    */
    function getProducts(filters) {
        const f = filters || {};
        let products = Data.getProductsArray().slice();

        if (f.category) {
            products = products.filter(function (p) { return p.category === f.category; });
        }
        if (f.featured === true) {
            products = products.filter(function (p) { return p.featured; });
        }
        if (f.onlyOffers === true) {
            products = products.filter(function (p) { return p.isOffer; });
        }
        if (f.search) {
            const term = cleanText(f.search).toLowerCase();
            products = products.filter(function (p) {
                return (p.name + " " + p.description).toLowerCase().indexOf(term) !== -1;
            });
        }
        return products;
    }

    function getProductsByCategory(categoryId) {
        return getProducts({ category: categoryId });
    }


    /* =========================================================
       المنتجات - إضافة / تعديل / حذف
       ========================================================= */

    function addProduct(productData) {
        const data = productData || {};
        const list = Data.getProductsLinkedList();

        const product = buildProduct({}, data);
        product.id = nextProductId(list);

        list.append(product);
        saveProductsOrFail(list);

        notify("product-added", { id: product.id });
        return product;
    }

    /* إضافة منتج مع ملف صورة (من input type=file) */
    async function addProductWithImage(productData, imageFile) {
        const data = Object.assign({}, productData);

        if (imageFile) {
            data.image = await Data.fileToCompressedDataUrl(imageFile, Data.IMAGE_LIMITS.product);
        }
        return addProduct(data);
    }

    function updateProduct(productId, updates) {
        const id = Number(productId);
        const list = Data.getProductsLinkedList();

        const found = list.updateBy(
            function (product) { return Number(product.id) === id; },
            function (product) {
                const result = buildProduct(product, updates || {});
                result.id = product.id; // الرقم ثابت
                return result;
            }
        );

        if (!found) fail("المنتج غير موجود.");

        saveProductsOrFail(list);

        notify("product-updated", { id: id });
        return Data.getProductById(id);
    }

    /* يرجّع المنتج اللي اتحذف (عشان تعرض اسمه)، أو null لو مش موجود */
    function deleteProduct(productId) {
        const id = Number(productId);
        const existing = Data.getProductById(id);

        if (!existing) return null;

        const list = Data.getProductsLinkedList();

        list.removeBy(function (product) {
            return Number(product.id) === id;
        });

        saveProductsOrFail(list);
        forgetProducts([id]);

        notify("product-deleted", { id: id });
        return existing;
    }

    async function setProductImage(productId, imageFile) {
        const dataUrl = await Data.fileToCompressedDataUrl(imageFile, Data.IMAGE_LIMITS.product);
        return updateProduct(productId, { image: dataUrl });
    }

    /* يرجّع صورة المنتج للصورة الافتراضية (من الكود أو من القسم) */
    function resetProductImage(productId) {
        const product = Data.getProductById(productId);
        if (!product) fail("المنتج غير موجود.");

        const def = Data.DEFAULT_PRODUCTS.find(function (d) { return d.id === Number(productId); });
        const category = Data.getCategoryById(product.category);
        const image = (def && def.image) || (category && category.image) || Data.PLACEHOLDER_IMAGE;

        return updateProduct(productId, { image: image });
    }


    /* =========================================================
       الأقسام - بناء والتحقق
       ========================================================= */

    function slugify(text) {
        return cleanText(text)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
    }

    function generateCategoryId(name, categories) {
        const existing = new Set(categories.map(function (c) { return c.id; }));
        const deleted = new Set(readList(KEYS.deletedCategories));

        // الأسماء العربي ما بتتحولش لحروف إنجليزي، فنستخدم رقم مميز
        const base = slugify(name) || ("cat-" + Date.now().toString(36));

        let id = base;
        let counter = 2;

        while (existing.has(id) || deleted.has(id)) {
            id = base + "-" + counter;
            counter++;
        }
        return id;
    }

    function assertUniqueCategoryName(name, categories, ignoreId) {
        const exists = categories.some(function (c) {
            return c.id !== ignoreId && cleanText(c.name) === name;
        });
        if (exists) fail("يوجد قسم بنفس الاسم بالفعل.");
    }

    function saveCategoriesOrFail(categories) {
        if (!Data.saveCategories(categories)) fail(FULL_STORAGE_MESSAGE);
    }


    /* =========================================================
       الأقسام - القراءة
       ========================================================= */

    function countProductsInCategory(categoryId) {
        return getProductsByCategory(categoryId).length;
    }

    /* الأقسام ومعاها عدد المنتجات في كل قسم (للعرض في لوحة الإدارة) */
    function getCategoriesWithCounts() {
        const products = Data.getProductsArray();

        return Data.getCategories().map(function (category) {
            const count = products.filter(function (p) {
                return p.category === category.id;
            }).length;

            return Object.assign({}, category, { productsCount: count });
        });
    }


    /* =========================================================
       الأقسام - إضافة / تعديل / حذف
       ========================================================= */

    function addCategory(categoryData) {
        const data = categoryData || {};
        const categories = Data.getCategories().slice();

        const name = cleanText(data.name);
        if (!name) fail("اسم القسم مطلوب.");

        assertUniqueCategoryName(name, categories, null);

        let id = cleanText(data.id);

        if (id) {
            if (!/^[a-z0-9-]+$/.test(id)) {
                fail("رقم القسم يجب أن يكون حروف إنجليزية صغيرة وأرقام وشرطة فقط.");
            }
            if (categories.some(function (c) { return c.id === id; })) {
                fail("رقم القسم مستخدم بالفعل.");
            }
        } else {
            id = generateCategoryId(name, categories);
        }

        const category = {
            id: id,
            name: name,
            image: cleanText(data.image) || Data.PLACEHOLDER_IMAGE,
            description: cleanText(data.description) || "قسم من أقسام البريمو - الطباخ إيجيبت."
        };

        categories.push(category);
        saveCategoriesOrFail(categories);

        notify("category-added", { id: id });
        return category;
    }

    async function addCategoryWithImage(categoryData, imageFile) {
        const data = Object.assign({}, categoryData);

        if (imageFile) {
            data.image = await Data.fileToCompressedDataUrl(imageFile, Data.IMAGE_LIMITS.category);
        }
        return addCategory(data);
    }

    function updateCategory(categoryId, updates) {
        const categories = Data.getCategories().slice();
        const index = categories.findIndex(function (c) { return c.id === categoryId; });

        if (index === -1) fail("القسم غير موجود.");

        const input = pick(updates, CATEGORY_FIELDS);
        const merged = Object.assign({}, categories[index], input);

        merged.name = cleanText(merged.name);
        merged.description = cleanText(merged.description) ||
            "قسم من أقسام البريمو - الطباخ إيجيبت.";
        merged.image = cleanText(merged.image) || categories[index].image;
        merged.id = categories[index].id; // الرقم ثابت

        if (!merged.name) fail("اسم القسم مطلوب.");
        assertUniqueCategoryName(merged.name, categories, merged.id);

        categories[index] = merged;
        saveCategoriesOrFail(categories);

        notify("category-updated", { id: merged.id });
        return merged;
    }

    async function setCategoryImage(categoryId, imageFile) {
        const dataUrl = await Data.fileToCompressedDataUrl(imageFile, Data.IMAGE_LIMITS.category);
        return updateCategory(categoryId, { image: dataUrl });
    }

    /*
       حذف قسم. options.products بيحدد إيه يحصل لمنتجات القسم:
         "block"  (الافتراضي) : يرفض الحذف لو فيه منتجات
         "move"   : ينقلها لقسم تاني (options.moveTo = رقم القسم)
         "delete" : يحذفها معاه

       يرجّع: { category, moved, deleted }
    */
    function deleteCategory(categoryId, options) {
        const opts = options || {};
        const action = opts.products || "block";

        const categories = Data.getCategories();
        const category = categories.find(function (c) { return c.id === categoryId; });

        if (!category) fail("القسم غير موجود.");

        const products = Data.getProductsArray();
        const inCategory = products.filter(function (p) { return p.category === categoryId; });

        let newProducts = products;
        let moved = 0;
        let deleted = 0;
        let deletedIds = [];

        if (inCategory.length > 0) {

            if (action === "block") {
                fail("القسم يحتوي على " + inCategory.length +
                    " منتج. انقل المنتجات أو احذفها أولاً.");
            }

            if (action === "move") {
                const target = categories.find(function (c) { return c.id === opts.moveTo; });

                if (!target || target.id === categoryId) {
                    fail("اختر قسماً آخر لنقل المنتجات إليه.");
                }

                newProducts = products.map(function (p) {
                    return p.category === categoryId ? Object.assign({}, p, { category: target.id }) : p;
                });
                moved = inCategory.length;

            } else if (action === "delete") {

                deletedIds = inCategory.map(function (p) { return Number(p.id); });
                newProducts = products.filter(function (p) { return p.category !== categoryId; });
                deleted = inCategory.length;

            } else {
                fail("خيار حذف المنتجات غير معروف.");
            }
        }

        const newCategories = categories.filter(function (c) { return c.id !== categoryId; });

        // نحفظ المنتجات الأول، ولو حفظ الأقسام فشل نرجّع المنتجات زي ما كانت
        if (newProducts !== products && !Data.writeStorage(KEYS.products, newProducts)) {
            fail(FULL_STORAGE_MESSAGE);
        }

        if (!Data.saveCategories(newCategories)) {
            if (newProducts !== products) Data.writeStorage(KEYS.products, products);
            fail(FULL_STORAGE_MESSAGE);
        }

        addToList(KEYS.deletedCategories, [categoryId]);
        forgetProducts(deletedIds);

        notify("category-deleted", { id: categoryId });
        return { category: category, moved: moved, deleted: deleted };
    }


    /* =========================================================
       إعادة الضبط
       ========================================================= */

    /* يرجّع المنتجات والأقسام والعروض للبيانات الافتراضية (يمسح تعديلاتك) */
    function resetCatalog() {
        const ok =
            Data.writeStorage(KEYS.products, Data.DEFAULT_PRODUCTS) &&
            Data.writeStorage(KEYS.categories, Data.DEFAULT_CATEGORIES) &&
            Data.writeStorage(KEYS.offers, Data.DEFAULT_OFFERS);

        if (!ok) fail("تعذر إعادة الضبط.");

        Data.writeStorage(KEYS.deletedProducts, []);
        Data.writeStorage(KEYS.deletedCategories, []);
        Data.writeStorage(KEYS.dataVersion, Data.DATA_VERSION);

        notify("catalog-reset");
        return true;
    }


    /* =========================================================
       التصدير
       ========================================================= */

    const api = {
        // منتجات
        getProducts,
        getProductsByCategory,
        addProduct,
        addProductWithImage,
        updateProduct,
        deleteProduct,
        setProductImage,
        resetProductImage,

        // أقسام
        getCategoriesWithCounts,
        countProductsInCategory,
        addCategory,
        addCategoryWithImage,
        updateCategory,
        deleteCategory,
        setCategoryImage,

        // عام
        resetCatalog
    };

    window.ElPrimoCatalog = api;

    // توافق مع الكود القديم اللي بينادي ElPrimoData.addProduct ... إلخ
    Object.assign(Data, {
        addProduct: addProduct,
        updateProduct: updateProduct,
        deleteProduct: deleteProduct,
        resetDemoProducts: function () {
            resetCatalog();
            return Data.getProductsArray();
        },
        addCategory: addCategory,
        updateCategory: updateCategory,
        deleteCategory: deleteCategory
    });

})();
