"use strict";

/**
 * ============================================================================
 * EL PRIMO (البريمو) - إدارة السلة (Stack Undo) وطابور الطلبات (Queue FIFO)
 * ============================================================================
 * يستخدم هذا الملف هياكل بيانات حقيقية من data-structures.js:
 * - Stack (المكدس LIFO): لحفظ آخر المنتجات المحذوفة من السلة لاسترجاعها بزر "تراجع".
 * - Queue (الطابور FIFO): لتنظيم الطلبات المرسلة بحيث يُعالج أقدم طلب أولاً.
 * ============================================================================
 */

const CART_STORAGE_KEYS = {
    cart: "elprimo_cart_items_v1",
    undoStack: "elprimo_cart_undo_stack_v1",
    ordersQueue: "elprimo_orders_queue_v1",
    processedOrders: "elprimo_processed_orders_v1"
};

/* ----------------------------------------------------------------------------
 * 1) سلة المشتريات + Undo Stack
 * ---------------------------------------------------------------------------- */

function getCartItems() {
    return window.ElPrimoData.readStorage(CART_STORAGE_KEYS.cart, []);
}

function saveCartItems(items) {
    window.ElPrimoData.writeStorage(CART_STORAGE_KEYS.cart, items);
    // مزامنة cartCount القديم المستخدم سابقاً في index.html
    const totalQty = items.reduce((sum, item) => sum + Number(item.qty || 0), 0);
    localStorage.setItem("cartCount", String(totalQty));
    window.dispatchEvent(new CustomEvent("elprimo:cart-updated", { detail: { items, totalQty } }));
}

function getUndoStack() {
    const saved = window.ElPrimoData.readStorage(CART_STORAGE_KEYS.undoStack, []);
    return new window.ElPrimoDS.Stack(saved);
}

function saveUndoStack(stack) {
    window.ElPrimoData.writeStorage(CART_STORAGE_KEYS.undoStack, stack.toArray());
}

/** عدد القطع الإجمالي في السلة */
function getCartCount() {
    return getCartItems().reduce((sum, item) => sum + Number(item.qty || 0), 0);
}

/** إضافة منتج إلى السلة */
function addToCart(productId, quantity = 1) {
    const product = window.ElPrimoData.getProductById(productId);
    if (!product) {
        return { ok: false, error: "المنتج غير موجود." };
    }
    if (product.onRequest || product.price === null) {
        return { ok: false, error: "هذا المنتج يُطلب بالتسعير المباشر عبر واتساب.", onRequest: true, product };
    }

    const qtyToAdd = Math.max(1, Math.floor(Number(quantity) || 1));
    const items = getCartItems();
    const existing = items.find(item => Number(item.productId) === Number(product.id));

    if (existing) {
        existing.qty += qtyToAdd;
        existing.price = Number(product.price);
    } else {
        items.push({
            productId: Number(product.id),
            name: product.name,
            weight: product.weight,
            price: Number(product.price),
            image: product.image,
            category: product.category,
            qty: qtyToAdd
        });
    }

    saveCartItems(items);
    return { ok: true, count: getCartCount(), product };
}

/** تعديل كمية منتج داخل السلة */
function updateCartQuantity(productId, newQty) {
    const id = Number(productId);
    const qty = Math.floor(Number(newQty));

    if (qty <= 0) {
        return removeFromCart(id);
    }

    const items = getCartItems();
    const target = items.find(item => Number(item.productId) === id);
    if (!target) return { ok: false, error: "المنتج غير موجود في السلة." };

    target.qty = qty;
    saveCartItems(items);
    return { ok: true, items, totals: getCartTotals() };
}

/**
 * حذف منتج من السلة مع دفعه (push) إلى مكدس التراجع Undo Stack.
 */
function removeFromCart(productId) {
    const id = Number(productId);
    const items = getCartItems();
    const index = items.findIndex(item => Number(item.productId) === id);

    if (index === -1) return { ok: false, error: "المنتج غير موجود في السلة." };

    const [removedItem] = items.splice(index, 1);

    // دفع العنصر المحذوف إلى قمة الـ Stack لإمكانية استرجاعه لاحقاً (LIFO)
    const undoStack = getUndoStack();
    undoStack.push({
        ...removedItem,
        removedAt: new Date().toISOString()
    });
    saveUndoStack(undoStack);

    saveCartItems(items);
    return { ok: true, removed: removedItem, undoCount: undoStack.size(), totals: getCartTotals() };
}

/**
 * استرجاع آخر منتج محذوف من السلة عبر سحبه (pop) من قمة Undo Stack.
 */
function undoLastRemoval() {
    const undoStack = getUndoStack();
    if (undoStack.isEmpty()) {
        return { ok: false, error: "لا توجد عناصر محذوفة لاسترجاعها." };
    }

    const lastRemoved = undoStack.pop();
    saveUndoStack(undoStack);

    const items = getCartItems();
    const existing = items.find(item => Number(item.productId) === Number(lastRemoved.productId));

    if (existing) {
        existing.qty += Number(lastRemoved.qty || 1);
    } else {
        items.push({
            productId: lastRemoved.productId,
            name: lastRemoved.name,
            weight: lastRemoved.weight,
            price: Number(lastRemoved.price),
            image: lastRemoved.image,
            category: lastRemoved.category,
            qty: Number(lastRemoved.qty || 1)
        });
    }

    saveCartItems(items);
    return { ok: true, restored: lastRemoved, undoCount: undoStack.size(), totals: getCartTotals() };
}

function clearCart(saveToUndo = false) {
    const items = getCartItems();
    if (saveToUndo && items.length > 0) {
        const undoStack = getUndoStack();
        items.forEach(item => undoStack.push({ ...item, removedAt: new Date().toISOString() }));
        saveUndoStack(undoStack);
    }
    saveCartItems([]);
}

/** حساب الإجمالي الفرعي وتكلفة الشحن والإجمالي النهائي تلقائياً */
function getCartTotals() {
    const items = getCartItems();
    const subtotal = items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);
    const { shippingFee, freeShippingThreshold } = window.ElPrimoData.COMPANY_INFO;
    const shipping = items.length === 0 ? 0 : (subtotal >= freeShippingThreshold ? 0 : shippingFee);
    const total = subtotal + shipping;
    const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

    return {
        itemsCount: items.reduce((sum, item) => sum + Number(item.qty), 0),
        subtotal,
        shipping,
        total,
        freeShippingThreshold,
        remainingForFreeShipping
    };
}

/* ----------------------------------------------------------------------------
 * 2) طابور الطلبات (Queue - FIFO)
 * ---------------------------------------------------------------------------- */

function getOrderQueue() {
    const raw = window.ElPrimoData.readStorage(CART_STORAGE_KEYS.ordersQueue, []);
    return new window.ElPrimoDS.Queue(raw);
}

function saveOrderQueue(queue) {
    window.ElPrimoData.writeStorage(CART_STORAGE_KEYS.ordersQueue, queue.toArray());
}

function getProcessedOrders() {
    return window.ElPrimoData.readStorage(CART_STORAGE_KEYS.processedOrders, []);
}

function saveProcessedOrders(orders) {
    window.ElPrimoData.writeStorage(CART_STORAGE_KEYS.processedOrders, orders);
}

/**
 * إنشاء طلب جديد وإضافته إلى نهاية الطابور (enqueue).
 * يحافظ الطابور على ترتيب وصول الطلبات (FIFO: الأول وصولاً يُعالج أولاً).
 */
function placeOrder(customerInfo) {
    const items = getCartItems();
    if (items.length === 0) {
        return { ok: false, error: "سلة المشتريات فارغة." };
    }

    const totals = getCartTotals();
    const currentUser = window.ElPrimoAuth.getCurrentUser();
    const orderNumber = "EP-" + String(Date.now()).slice(-6);

    const order = {
        id: orderNumber,
        userId: currentUser ? currentUser.id : null,
        customerName: customerInfo.fullName.trim(),
        email: (customerInfo.email || currentUser?.email || "").trim(),
        phone: customerInfo.phone.trim(),
        governorate: customerInfo.governorate.trim(),
        address: customerInfo.address.trim(),
        notes: (customerInfo.notes || "").trim(),
        paymentMethod: customerInfo.paymentMethod || "cod",
        items: items.map(item => ({ ...item })),
        subtotal: totals.subtotal,
        shipping: totals.shipping,
        total: totals.total,
        status: "قيد الانتظار",
        createdAt: new Date().toISOString()
    };

    const queue = getOrderQueue();
    queue.enqueue(order);
    saveOrderQueue(queue);

    // تفريغ السلة ومكدس التراجع بعد تأكيد الطلب
    saveCartItems([]);
    const undoStack = getUndoStack();
    undoStack.clear();
    saveUndoStack(undoStack);

    return { ok: true, order, queuePosition: queue.size() };
}

/**
 * معالجة أقدم طلب في مقدمة الطابور (dequeue) - تُستخدم في لوحة تحكم Admin.
 */
function processNextOrder() {
    const queue = getOrderQueue();
    if (queue.isEmpty()) {
        return { ok: false, error: "لا توجد طلبات منتظرة في الطابور حالياً." };
    }

    const nextOrder = queue.dequeue();
    saveOrderQueue(queue);

    const processedOrder = {
        ...nextOrder,
        status: "تم التجهيز",
        processedAt: new Date().toISOString()
    };

    const processed = getProcessedOrders();
    processed.unshift(processedOrder);
    saveProcessedOrders(processed);

    return { ok: true, order: processedOrder, remaining: queue.size() };
}

/** جميع الطلبات (المنتظرة أولاً حسب الطابور + التي تمت معالجتها) */
function getAllOrders() {
    const waiting = getOrderQueue().toArray();
    const processed = getProcessedOrders();
    return { waiting, processed, all: [...waiting, ...processed] };
}

/** جلب طلبات مستخدم محدد لصفحة حساب المستخدم */
function getUserOrders(user) {
    if (!user) return [];
    const { all } = getAllOrders();
    return all.filter(order =>
        (order.userId && order.userId === user.id) ||
        (order.email && user.email && order.email.toLowerCase() === user.email.toLowerCase())
    );
}

window.ElPrimoCart = {
    CART_STORAGE_KEYS,
    getCartItems,
    getCartCount,
    getUndoStack,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    undoLastRemoval,
    clearCart,
    getCartTotals,
    getOrderQueue,
    getProcessedOrders,
    placeOrder,
    processNextOrder,
    getAllOrders,
    getUserOrders
};
