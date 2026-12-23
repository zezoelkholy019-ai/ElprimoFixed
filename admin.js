"use strict";

/**
 * ============================================================================
 * EL PRIMO (البريمو) - لوحة تحكم الإدارة (admin.html)
 * ============================================================================
 * تستخدم:
 * - LinkedList: لإدارة المنتجات (إضافة، تعديل، حذف، عرض).
 * - Queue (FIFO): لمعالجة الطلبات المنتظرة بالترتيب (أقدم طلب أولاً عبر dequeue).
 * - ElPrimoCatalog (catalog-manager.js): عمليات المنتجات والأقسام والصور.
 * ============================================================================
 */

document.addEventListener("DOMContentLoaded", () => {
    const auth = window.ElPrimoAuth;
    const data = window.ElPrimoData;
    const catalog = window.ElPrimoCatalog;
    const cart = window.ElPrimoCart;
    const { escapeHtml, showToast, formatDateAr } = window.ElPrimoUI;

    const adminGuard = document.getElementById("adminGuard");
    const adminDashboard = document.getElementById("adminDashboard");

    // التحقق من صلاحية الأدمن في النسخة التجريبية
    // (ملاحظة: في الإنتاج يجب فرض التحقق من الصلاحيات داخل Node.js Backend)
    if (!auth.isAdmin()) {
        if (adminGuard) adminGuard.hidden = false;
        if (adminDashboard) adminDashboard.hidden = true;
        return;
    }

    if (adminGuard) adminGuard.hidden = true;
    if (adminDashboard) adminDashboard.hidden = false;

    if (!catalog) {
        showToast("ملف catalog-manager.js غير محمّل في admin.html", "error");
        return;
    }

    /* ---------- أدوات صغيرة ---------- */

    function errorMessage(err) {
        return err && err.message ? err.message : String(err);
    }

    function openDialog(dialog) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
    }

    function closeDialog(dialog) {
        if (typeof dialog.close === "function") dialog.close();
        else dialog.removeAttribute("open");
    }

    // معاينة الصورة المختارة قبل الحفظ
    function bindImagePreview(input, img) {
        let objectUrl = null;

        function clear() {
            if (objectUrl) URL.revokeObjectURL(objectUrl);
            objectUrl = null;
        }

        input.addEventListener("change", () => {
            clear();
            const file = input.files && input.files[0];
            if (file) {
                objectUrl = URL.createObjectURL(file);
                img.src = objectUrl;
                img.hidden = false;
            } else {
                img.hidden = true;
            }
        });

        return {
            show(src) { clear(); img.src = src; img.hidden = false; },
            hide() { clear(); img.removeAttribute("src"); img.hidden = true; }
        };
    }

    /* =========================================================
       التبويبات
       ========================================================= */

    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
            document.querySelectorAll(".tab-panel").forEach(p => { p.hidden = true; });
            btn.classList.add("active");
            const target = document.getElementById(btn.dataset.tab);
            if (target) target.hidden = false;
        });
    });

    /* =========================================================
       الإحصائيات
       ========================================================= */

    function renderStats() {
        const { waiting, processed } = cart.getAllOrders();
        const messages = data.getContactMessages();

        const elProducts = document.getElementById("statProducts");
        const elWaiting = document.getElementById("statWaitingOrders");
        const elProcessed = document.getElementById("statProcessedOrders");
        const elMessages = document.getElementById("statMessages");
        const elStorage = document.getElementById("storageUsage");

        if (elProducts) elProducts.textContent = String(data.getProductsArray().length);
        if (elWaiting) elWaiting.textContent = String(waiting.length);
        if (elProcessed) elProcessed.textContent = String(processed.length);
        if (elMessages) elMessages.textContent = String(messages.length);
        if (elStorage) elStorage.textContent = String(data.getStorageUsageKB());
    }

    /* =========================================================
       المنتجات
       ========================================================= */

    const productsTableBody = document.getElementById("adminProductsBody");
    const productForm = document.getElementById("adminProductForm");
    const prodEditId = document.getElementById("prodEditId");
    const prodName = document.getElementById("prodName");
    const prodCategory = document.getElementById("prodCategory");
    const prodWeight = document.getElementById("prodWeight");
    const prodPrice = document.getElementById("prodPrice");
    const prodOldPrice = document.getElementById("prodOldPrice");
    const prodStock = document.getElementById("prodStock");
    const prodOrigin = document.getElementById("prodOrigin");
    const prodDesc = document.getElementById("prodDesc");
    const prodImage = document.getElementById("prodImage");
    const prodOnRequest = document.getElementById("prodOnRequest");
    const prodIsOffer = document.getElementById("prodIsOffer");
    const prodFeatured = document.getElementById("prodFeatured");
    const prodSubmitBtn = document.getElementById("prodSubmitBtn");
    const prodCancelEdit = document.getElementById("prodCancelEdit");

    const prodPreview = bindImagePreview(prodImage, document.getElementById("prodImagePreview"));

    // تعبئة قائمة الأقسام في نموذج المنتج (بتتحدّث لما الأقسام تتغيّر)
    function renderCategoryOptions() {
        if (!prodCategory) return;

        const previous = prodCategory.value;
        prodCategory.innerHTML = data.getCategories()
            .map(cat => `<option value="${escapeHtml(cat.id)}">${escapeHtml(cat.name)}</option>`)
            .join("");

        if (previous && data.getCategoryById(previous)) {
            prodCategory.value = previous;
        }
    }

    function renderProductsTable() {
        if (!productsTableBody) return;

        const categories = data.getCategories();
        const list = data.getProductsLinkedList();
        const rows = [];

        // اجتياز العُقد باستخدام forEach الخاصة بـ LinkedList
        list.forEach(p => {
            const cat = categories.find(c => c.id === p.category);
            rows.push(`
                <tr>
                    <td><img class="table-thumb" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" onerror="ElPrimoData.imageOnError(this)"></td>
                    <td><strong>${escapeHtml(p.name)}</strong><br><small style="color:#777;">${escapeHtml(p.weight)}</small></td>
                    <td>${escapeHtml(cat?.name || p.category)}</td>
                    <td>${data.formatPrice(p.price, p.onRequest)}</td>
                    <td>${p.stock}</td>
                    <td>
                        ${p.featured ? `<span class="badge-pill badge-gold">مميز</span>` : ""}
                        ${p.isOffer ? `<span class="badge-pill badge-red">عرض</span>` : ""}
                    </td>
                    <td>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button type="button" class="btn-sm btn-edit edit-prod-btn" data-id="${p.id}">
                                <i class="fa-solid fa-pen"></i> تعديل
                            </button>
                            <button type="button" class="btn-sm btn-delete del-prod-btn" data-id="${p.id}">
                                <i class="fa-solid fa-trash"></i> حذف
                            </button>
                        </div>
                    </td>
                </tr>
            `);
        });

        productsTableBody.innerHTML = rows.join("");
        renderStats();
    }

    function resetProductForm() {
        if (productForm) productForm.reset();
        if (prodEditId) prodEditId.value = "";
        if (prodSubmitBtn) prodSubmitBtn.innerHTML = `<i class="fa-solid fa-plus"></i> إضافة المنتج`;
        if (prodCancelEdit) prodCancelEdit.hidden = true;
        if (prodPrice) prodPrice.disabled = false;
        prodPreview.hide();
    }

    if (prodOnRequest && prodPrice) {
        prodOnRequest.addEventListener("change", () => {
            prodPrice.disabled = prodOnRequest.checked;
            if (prodOnRequest.checked) prodPrice.value = "";
        });
    }

    if (prodCancelEdit) {
        prodCancelEdit.addEventListener("click", resetProductForm);
    }

    if (productForm) {
        productForm.addEventListener("submit", async event => {
            event.preventDefault();

            const isReq = prodOnRequest.checked;

            // ملاحظة: مفيش image هنا عن قصد. لو المستخدم ما اختارش صورة جديدة
            // أثناء التعديل لازم الصورة الحالية تفضل زي ما هي.
            const payload = {
                name: prodName.value,
                category: prodCategory.value,
                weight: prodWeight.value,
                price: isReq ? null : prodPrice.value,
                oldPrice: prodOldPrice.value || null,
                stock: prodStock.value,
                origin: prodOrigin.value,
                description: prodDesc.value,
                onRequest: isReq,
                isOffer: prodIsOffer.checked,
                featured: prodFeatured.checked
            };

            const file = prodImage.files && prodImage.files[0] ? prodImage.files[0] : null;
            const editingId = prodEditId.value;

            prodSubmitBtn.disabled = true;

            try {
                if (editingId) {
                    if (file) {
                        payload.image = await data.fileToCompressedDataUrl(file, data.IMAGE_LIMITS.product);
                    }
                    catalog.updateProduct(editingId, payload);
                    showToast("تم تحديث بيانات المنتج بنجاح");
                } else {
                    await catalog.addProductWithImage(payload, file);
                    showToast("تمت إضافة المنتج إلى Linked List بنجاح");
                }

                resetProductForm();
            } catch (err) {
                showToast(errorMessage(err), "error");
            } finally {
                prodSubmitBtn.disabled = false;
            }
        });
    }

    if (productsTableBody) {
        productsTableBody.addEventListener("click", event => {
            const editBtn = event.target.closest(".edit-prod-btn");
            const delBtn = event.target.closest(".del-prod-btn");

            if (editBtn) {
                const p = data.getProductById(editBtn.dataset.id);
                if (!p) return;

                prodEditId.value = String(p.id);
                prodName.value = p.name;
                prodCategory.value = p.category;
                prodWeight.value = p.weight;
                prodPrice.value = p.price ?? "";
                prodOldPrice.value = p.oldPrice ?? "";
                prodStock.value = p.stock ?? 0;
                prodOrigin.value = p.origin || "";
                prodDesc.value = p.description || "";
                prodOnRequest.checked = Boolean(p.onRequest || p.price === null);
                prodPrice.disabled = prodOnRequest.checked;
                prodIsOffer.checked = Boolean(p.isOffer);
                prodFeatured.checked = Boolean(p.featured);

                prodImage.value = "";
                prodPreview.show(p.image);

                prodSubmitBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> حفظ التعديلات`;
                prodCancelEdit.hidden = false;
                productForm.scrollIntoView({ behavior: "smooth", block: "start" });

            } else if (delBtn) {
                const p = data.getProductById(delBtn.dataset.id);
                if (!p) return;

                if (!window.confirm(`هل تريد حذف "${p.name}" نهائياً؟`)) return;

                try {
                    const removed = catalog.deleteProduct(delBtn.dataset.id);
                    if (removed) {
                        showToast(`تم حذف "${removed.name}" من القائمة`, "info");
                        // لو كان بيتعدّل، نلغي وضع التعديل
                        if (prodEditId.value === String(removed.id)) resetProductForm();
                    }
                } catch (err) {
                    showToast(errorMessage(err), "error");
                }
            }
        });
    }

    const resetDemoBtn = document.getElementById("resetDemoProductsBtn");
    if (resetDemoBtn) {
        resetDemoBtn.addEventListener("click", () => {
            if (!window.confirm("سيتم مسح كل تعديلاتك على المنتجات والأقسام والعودة للبيانات الافتراضية. هل أنت متأكد؟")) return;

            try {
                data.resetDemoProducts();
                resetProductForm();
                resetCategoryForm();
                showToast("تمت استعادة البيانات الافتراضية", "info");
            } catch (err) {
                showToast(errorMessage(err), "error");
            }
        });
    }

    /* =========================================================
       الأقسام
       ========================================================= */

    const categoriesTableBody = document.getElementById("adminCategoriesBody");
    const categoryForm = document.getElementById("adminCategoryForm");
    const catEditId = document.getElementById("catEditId");
    const catName = document.getElementById("catName");
    const catDesc = document.getElementById("catDesc");
    const catImage = document.getElementById("catImage");
    const catSubmitBtn = document.getElementById("catSubmitBtn");
    const catCancelEdit = document.getElementById("catCancelEdit");

    const catPreview = bindImagePreview(catImage, document.getElementById("catImagePreview"));

    function renderCategoriesTable() {
        if (!categoriesTableBody) return;

        categoriesTableBody.innerHTML = catalog.getCategoriesWithCounts().map(cat => `
            <tr>
                <td><img class="table-thumb" src="${escapeHtml(cat.image)}" alt="${escapeHtml(cat.name)}" onerror="ElPrimoData.imageOnError(this)"></td>
                <td><strong>${escapeHtml(cat.name)}</strong><br><small style="color:#777;">${escapeHtml(cat.description || "")}</small></td>
                <td>${cat.productsCount}</td>
                <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn-sm btn-edit edit-cat-btn" data-id="${escapeHtml(cat.id)}">
                            <i class="fa-solid fa-pen"></i> تعديل
                        </button>
                        <button type="button" class="btn-sm btn-delete del-cat-btn" data-id="${escapeHtml(cat.id)}">
                            <i class="fa-solid fa-trash"></i> حذف
                        </button>
                    </div>
                </td>
            </tr>
        `).join("");
    }

    function resetCategoryForm() {
        if (categoryForm) categoryForm.reset();
        if (catEditId) catEditId.value = "";
        if (catSubmitBtn) catSubmitBtn.innerHTML = `<i class="fa-solid fa-plus"></i> إضافة القسم`;
        if (catCancelEdit) catCancelEdit.hidden = true;
        catPreview.hide();
    }

    if (catCancelEdit) {
        catCancelEdit.addEventListener("click", resetCategoryForm);
    }

    if (categoryForm) {
        categoryForm.addEventListener("submit", async event => {
            event.preventDefault();

            const payload = {
                name: catName.value,
                description: catDesc.value
            };

            const file = catImage.files && catImage.files[0] ? catImage.files[0] : null;
            const editingId = catEditId.value;

            catSubmitBtn.disabled = true;

            try {
                if (editingId) {
                    if (file) {
                        payload.image = await data.fileToCompressedDataUrl(file, data.IMAGE_LIMITS.category);
                    }
                    catalog.updateCategory(editingId, payload);
                    showToast("تم تحديث القسم بنجاح");
                } else {
                    await catalog.addCategoryWithImage(payload, file);
                    showToast("تمت إضافة القسم بنجاح");
                }

                resetCategoryForm();
            } catch (err) {
                showToast(errorMessage(err), "error");
            } finally {
                catSubmitBtn.disabled = false;
            }
        });
    }

    /* ---------- نافذة حذف القسم ---------- */

    const deleteDialog = document.getElementById("deleteCategoryDialog");
    const deleteCatName = document.getElementById("deleteCatName");
    const deleteCatInfo = document.getElementById("deleteCatInfo");
    const deleteCatOptions = document.getElementById("deleteCatOptions");
    const deleteCatMoveTo = document.getElementById("deleteCatMoveTo");
    const deleteCatConfirm = document.getElementById("deleteCatConfirm");
    const deleteCatCancel = document.getElementById("deleteCatCancel");

    let pendingDelete = null; // { id, count }

    function openDeleteCategoryDialog(categoryId) {
        const cat = data.getCategoryById(categoryId);
        if (!cat || !deleteDialog) return;

        const count = catalog.countProductsInCategory(categoryId);
        const others = data.getCategories().filter(c => c.id !== categoryId);

        pendingDelete = { id: categoryId, count: count };
        deleteCatName.textContent = cat.name;

        if (count === 0) {
            deleteCatInfo.textContent = "القسم فارغ ولا يحتوي على منتجات، سيتم حذفه مباشرة.";
            deleteCatOptions.hidden = true;
        } else {
            deleteCatInfo.textContent = `هذا القسم يحتوي على ${count} منتج. اختر ما يحدث لها:`;
            deleteCatOptions.hidden = false;

            deleteCatMoveTo.innerHTML = others
                .map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
                .join("");

            const moveRadio = deleteDialog.querySelector('input[name="deleteCatAction"][value="move"]');
            const deleteRadio = deleteDialog.querySelector('input[name="deleteCatAction"][value="delete"]');

            // لو مفيش قسم تاني ننقل له، الحذف هو الخيار الوحيد
            moveRadio.disabled = others.length === 0;
            deleteCatMoveTo.disabled = others.length === 0;
            (others.length === 0 ? deleteRadio : moveRadio).checked = true;
        }

        openDialog(deleteDialog);
    }

    if (deleteCatCancel) {
        deleteCatCancel.addEventListener("click", () => {
            pendingDelete = null;
            closeDialog(deleteDialog);
        });
    }

    if (deleteCatConfirm) {
        deleteCatConfirm.addEventListener("click", () => {
            if (!pendingDelete) return;

            const options = {};
            if (pendingDelete.count > 0) {
                const action = deleteDialog.querySelector('input[name="deleteCatAction"]:checked');
                options.products = action ? action.value : "move";
                options.moveTo = deleteCatMoveTo.value;
            }

            try {
                const res = catalog.deleteCategory(pendingDelete.id, options);

                let msg = `تم حذف القسم "${res.category.name}"`;
                if (res.moved) msg += ` ونقل ${res.moved} منتج`;
                if (res.deleted) msg += ` وحذف ${res.deleted} منتج`;
                showToast(msg, "info");

                // لو كان بيتعدّل نفس القسم نلغي وضع التعديل
                if (catEditId.value === pendingDelete.id) resetCategoryForm();

                pendingDelete = null;
                closeDialog(deleteDialog);
            } catch (err) {
                showToast(errorMessage(err), "error");
            }
        });
    }

    if (categoriesTableBody) {
        categoriesTableBody.addEventListener("click", event => {
            const editBtn = event.target.closest(".edit-cat-btn");
            const delBtn = event.target.closest(".del-cat-btn");

            if (editBtn) {
                const cat = data.getCategoryById(editBtn.dataset.id);
                if (!cat) return;

                catEditId.value = cat.id;
                catName.value = cat.name;
                catDesc.value = cat.description || "";
                catImage.value = "";
                catPreview.show(cat.image);

                catSubmitBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> حفظ التعديلات`;
                catCancelEdit.hidden = false;
                categoryForm.scrollIntoView({ behavior: "smooth", block: "start" });

            } else if (delBtn) {
                openDeleteCategoryDialog(delBtn.dataset.id);
            }
        });
    }

    /* =========================================================
       تحديث الشاشة تلقائياً بعد أي تغيير في المنتجات أو الأقسام
       ========================================================= */

    window.addEventListener("elprimo:catalog-changed", () => {
        renderCategoryOptions();
        renderProductsTable();
        renderCategoriesTable();
    });

    /* =========================================================
       طابور الطلبات (Queue FIFO)
       ========================================================= */

    const waitingOrdersContainer = document.getElementById("waitingOrdersContainer");
    const processedOrdersContainer = document.getElementById("processedOrdersContainer");
    const processNextBtn = document.getElementById("processNextOrderBtn");

    function renderOrdersQueue() {
        const { waiting, processed } = cart.getAllOrders();

        if (waitingOrdersContainer) {
            if (waiting.length === 0) {
                waitingOrdersContainer.innerHTML = `<div class="empty-state" style="padding:26px;"><i class="fa-solid fa-check-double"></i><p>طابور الطلبات فارغ حالياً.</p></div>`;
            } else {
                waitingOrdersContainer.innerHTML = waiting.map((order, idx) => `
                    <div class="order-card" style="${idx === 0 ? "border:2px solid var(--green);background:#edf7ee;" : ""}">
                        <div class="order-card-head">
                            <div>
                                <span class="badge-pill ${idx === 0 ? "badge-green" : "badge-gold"}">${idx === 0 ? "المقدمة (Front) - التالي" : `دور #${idx + 1}`}</span>
                                <strong style="color:var(--red);margin-right:8px;">${escapeHtml(order.id)}</strong>
                            </div>
                            <span style="font-size:12px;color:#666;">${formatDateAr(order.createdAt)}</span>
                        </div>
                        <div class="order-items-mini">
                            <strong>العميل:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(order.phone)}) — ${escapeHtml(order.governorate)} - ${escapeHtml(order.address)}<br>
                            <strong>المنتجات:</strong> ${order.items.map(i => `${escapeHtml(i.name)} × ${i.qty}`).join(" • ")}<br>
                            <strong>الإجمالي:</strong> ${Number(order.total).toFixed(2)} ج.م
                        </div>
                    </div>
                `).join("");
            }
        }

        if (processedOrdersContainer) {
            if (processed.length === 0) {
                processedOrdersContainer.innerHTML = `<p style="color:#777;font-size:14px;">لم تتم معالجة أي طلب بعد.</p>`;
            } else {
                processedOrdersContainer.innerHTML = processed.map(order => `
                    <div class="order-card">
                        <div class="order-card-head">
                            <strong>${escapeHtml(order.id)} — ${escapeHtml(order.customerName)}</strong>
                            <span class="badge-pill badge-green">تم التجهيز</span>
                        </div>
                        <div class="order-items-mini">
                            ${order.items.map(i => `${escapeHtml(i.name)} × ${i.qty}`).join(" • ")} — <strong>${Number(order.total).toFixed(2)} ج.م</strong><br>
                            <small style="color:#777;">تاريخ المعالجة: ${formatDateAr(order.processedAt)}</small>
                        </div>
                    </div>
                `).join("");
            }
        }

        if (processNextBtn) {
            processNextBtn.disabled = waiting.length === 0;
        }
        renderStats();
    }

    if (processNextBtn) {
        processNextBtn.addEventListener("click", () => {
            const res = cart.processNextOrder();
            if (!res.ok) {
                showToast(res.error, "warning");
                return;
            }
            showToast(`تم تجهيز أقدم طلب في الطابور: ${res.order.id} (dequeue)`);
            renderOrdersQueue();
        });
    }

    /* =========================================================
       رسائل التواصل
       ========================================================= */

    const messagesContainer = document.getElementById("adminMessagesContainer");
    function renderMessages() {
        if (!messagesContainer) return;
        const msgs = data.getContactMessages();
        if (msgs.length === 0) {
            messagesContainer.innerHTML = `<div class="empty-state" style="padding:26px;"><i class="fa-solid fa-envelope-open"></i><p>لا توجد رسائل عملاء حالياً.</p></div>`;
            return;
        }
        messagesContainer.innerHTML = msgs.map(m => `
            <div class="order-card">
                <div class="order-card-head">
                    <strong>${escapeHtml(m.name)} — ${escapeHtml(m.subject || "استفسار عام")}</strong>
                    <span style="font-size:12px;color:#777;">${formatDateAr(m.createdAt)}</span>
                </div>
                <div class="order-items-mini">
                    <strong>الهاتف:</strong> ${escapeHtml(m.phone)} | <strong>البريد:</strong> ${escapeHtml(m.email)}<br>
                    <p style="margin-top:6px;">${escapeHtml(m.message)}</p>
                </div>
            </div>
        `).join("");
    }

    /* =========================================================
       أول رسم للصفحة
       ========================================================= */

    renderCategoryOptions();
    renderProductsTable();
    renderCategoriesTable();
    renderOrdersQueue();
    renderMessages();
});
