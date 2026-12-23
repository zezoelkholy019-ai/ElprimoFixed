"use strict";

/**
 * ============================================================================
 * EL PRIMO (البريمو) - هياكل البيانات (Data Structures)
 * ============================================================================
 * يحتوي هذا الملف على 4 هياكل بيانات حقيقية تُستخدم فعلياً داخل المتجر:
 *
 * 1) DoublyLinkedList (القائمة المترابطة المزدوجة)
 *    - الاستخدام: Hero Slider في الصفحة الرئيسية (التنقل بين الشرائح Next / Previous)
 *    - سبب الاختيار: كل شريحة ترتبط بالتي قبلها (prev) والتي بعدها (next)
 *      مما يجعل التنقل للأمام والخلف O(1) بشكل مباشر وسلس.
 *
 * 2) LinkedList (القائمة المترابطة الأحادية)
 *    - الاستخدام: إدارة قائمة المنتجات في صفحة المنتجات ولوحة التحكم
 *    - سبب الاختيار: تسهيل إضافة وحذف واجتياز المنتجات والبحث والتصفية
 *      كقائمة ديناميكية من العُقد (Nodes).
 *
 * 3) Stack (المكدس - LIFO: Last In, First Out)
 *    - الاستخدام: خاصية التراجع (Undo) في سلة المشتريات لاسترجاع آخر منتج محذوف
 *    - سبب الاختيار: آخر عنصر تم حذفه هو أول عنصر نريد استرجاعه عند الضغط على "تراجع".
 *
 * 4) Queue (الطابور - FIFO: First In, First Out)
 *    - الاستخدام: تنظيم الطلبات حسب أسبقية وصولها في إتمام الطلب ولوحة التحكم
 *    - سبب الاختيار: أول عميل يرسل طلباً يجب أن يُعالج طلبه أولاً بعدالة وترتيب.
 * ============================================================================
 */

/* ----------------------------------------------------------------------------
 * 1) Doubly Linked List - القائمة المترابطة المزدوجة (Hero Slider)
 * ---------------------------------------------------------------------------- */

/**
 * عقدة خاصة بالقائمة المترابطة المزدوجة.
 * تحتوي على: البيانات (data) + مؤشر للعقدة التالية (next) + مؤشر للسابقة (prev).
 */
class DoublyNode {
    constructor(data) {
        this.data = data;
        this.next = null;
        this.prev = null;
    }
}

class DoublyLinkedList {
    constructor() {
        this.head = null;    // أول شريحة
        this.tail = null;    // آخر شريحة
        this.current = null; // الشريحة المعروضة حالياً
        this.length = 0;     // عدد الشرائح
    }

    /** إضافة شريحة جديدة في نهاية القائمة - O(1) */
    add(data) {
        const newNode = new DoublyNode(data);

        if (this.head === null) {
            this.head = newNode;
            this.tail = newNode;
            this.current = newNode;
        } else {
            newNode.prev = this.tail;
            this.tail.next = newNode;
            this.tail = newNode;
        }

        this.length++;
        return newNode;
    }

    /** الانتقال للشريحة التالية (وعند النهاية العودة للبداية) - O(1) */
    next() {
        if (!this.head) return null;

        if (this.current && this.current.next) {
            this.current = this.current.next;
        } else {
            this.current = this.head;
        }

        return this.current.data;
    }

    /** الرجوع للشريحة السابقة (وعند البداية الانتقال للنهاية) - O(1) */
    previous() {
        if (!this.head) return null;

        if (this.current && this.current.prev) {
            this.current = this.current.prev;
        } else {
            this.current = this.tail;
        }

        return this.current.data;
    }

    /** الانتقال المباشر إلى شريحة برقم فهرس محدد - O(n) */
    goTo(index) {
        if (index < 0 || index >= this.length) return null;

        let temp = this.head;
        for (let i = 0; i < index; i++) {
            temp = temp.next;
        }

        this.current = temp;
        return this.current.data;
    }

    /** إرجاع فهرس الشريحة الحالية */
    getCurrentIndex() {
        let index = 0;
        let temp = this.head;
        while (temp) {
            if (temp === this.current) return index;
            temp = temp.next;
            index++;
        }
        return -1;
    }

    /** تحويل القائمة إلى مصفوفة عند الحاجة للعرض أو الفحص */
    toArray() {
        const result = [];
        let temp = this.head;
        while (temp) {
            result.push(temp.data);
            temp = temp.next;
        }
        return result;
    }
}

/* ----------------------------------------------------------------------------
 * 2) Singly Linked List - القائمة المترابطة الأحادية (إدارة المنتجات)
 * ---------------------------------------------------------------------------- */

/**
 * عقدة خاصة بالقائمة المترابطة الأحادية.
 * تحتوي على: بيانات المنتج (data) + مؤشر للعقدة التالية (next).
 */
class ListNode {
    constructor(data) {
        this.data = data;
        this.next = null;
    }
}

class LinkedList {
    constructor() {
        this.head = null;
        this.tail = null;
        this.length = 0;
    }

    /** إضافة عنصر جديد في نهاية القائمة - O(1) بفضل مؤشر tail */
    append(data) {
        const newNode = new ListNode(data);

        if (this.head === null) {
            this.head = newNode;
            this.tail = newNode;
        } else {
            this.tail.next = newNode;
            this.tail = newNode;
        }

        this.length++;
        return newNode;
    }

    /** إضافة عنصر في بداية القائمة - O(1) */
    prepend(data) {
        const newNode = new ListNode(data);

        if (this.head === null) {
            this.head = newNode;
            this.tail = newNode;
        } else {
            newNode.next = this.head;
            this.head = newNode;
        }

        this.length++;
        return newNode;
    }

    /** البحث عن أول عنصر يطابق شرطاً معيناً (مثل البحث بمعرّف المنتج) - O(n) */
    find(predicate) {
        let current = this.head;
        while (current) {
            if (predicate(current.data)) {
                return current.data;
            }
            current = current.next;
        }
        return null;
    }

    /** تحديث عنصر يطابق الشرط داخل القائمة - O(n) */
    updateBy(predicate, updater) {
        let current = this.head;
        while (current) {
            if (predicate(current.data)) {
                current.data = updater(current.data);
                return current.data;
            }
            current = current.next;
        }
        return null;
    }

    /** حذف أول عنصر يطابق الشرط من القائمة - O(n) */
    removeBy(predicate) {
        if (!this.head) return null;

        // إذا كان العنصر المطلوب حذفه هو الرأس (head)
        if (predicate(this.head.data)) {
            const removed = this.head.data;
            this.head = this.head.next;
            if (!this.head) {
                this.tail = null;
            }
            this.length--;
            return removed;
        }

        let previous = this.head;
        let current = this.head.next;

        while (current) {
            if (predicate(current.data)) {
                previous.next = current.next;
                if (current === this.tail) {
                    this.tail = previous;
                }
                this.length--;
                return current.data;
            }
            previous = current;
            current = current.next;
        }

        return null;
    }

    /** تصفية العناصر وإرجاع قائمة مترابطة جديدة - O(n) */
    filter(predicate) {
        const filteredList = new LinkedList();
        let current = this.head;

        while (current) {
            if (predicate(current.data)) {
                filteredList.append(current.data);
            }
            current = current.next;
        }

        return filteredList;
    }

    /** اجتياز جميع العُقد وتنفيذ دالة على كل عنصر */
    forEach(callback) {
        let current = this.head;
        let index = 0;

        while (current) {
            callback(current.data, index);
            current = current.next;
            index++;
        }
    }

    /** تحويل القائمة المترابطة إلى مصفوفة JavaScript (مثل الترتيب أو التخزين) */
    toArray() {
        const items = [];
        let current = this.head;

        while (current) {
            items.push(current.data);
            current = current.next;
        }

        return items;
    }

    /** إنشاء LinkedList مباشرة من مصفوفة */
    static fromArray(array) {
        const list = new LinkedList();
        if (Array.isArray(array)) {
            array.forEach(item => list.append(item));
        }
        return list;
    }

    /** تفريغ القائمة بالكامل */
    clear() {
        this.head = null;
        this.tail = null;
        this.length = 0;
    }
}

/* ----------------------------------------------------------------------------
 * 3) Stack - المكدس LIFO (خاصية Undo في سلة المشتريات)
 * ---------------------------------------------------------------------------- */

/**
 * يعمل المكدس بمبدأ: آخر عنصر يدخل هو أول عنصر يخرج (Last In, First Out).
 * عندما يحذف العميل منتجاً من السلة يتم دفعه (push) إلى المكدس،
 * وعند الضغط على "تراجع" يتم سحب (pop) آخر منتج محذوف وإعادته للسلة فوراً.
 */
class Stack {
    constructor(initialItems = []) {
        this.items = Array.isArray(initialItems) ? [...initialItems] : [];
    }

    /** إضافة عنصر إلى قمة المكدس - O(1) */
    push(item) {
        this.items.push(item);
        return this.items.length;
    }

    /** إخراج وإرجاع العنصر الموجود في قمة المكدس - O(1) */
    pop() {
        if (this.isEmpty()) return null;
        return this.items.pop();
    }

    /** معاينة آخر عنصر أُضيف بدون حذفه - O(1) */
    peek() {
        if (this.isEmpty()) return null;
        return this.items[this.items.length - 1];
    }

    /** التحقق هل المكدس فارغ */
    isEmpty() {
        return this.items.length === 0;
    }

    /** عدد العناصر داخل المكدس */
    size() {
        return this.items.length;
    }

    /** مسح جميع العناصر */
    clear() {
        this.items = [];
    }

    /** إرجاع نسخة من العناصر (الأحدث في النهاية) للحفظ أو العرض */
    toArray() {
        return [...this.items];
    }
}

/* ----------------------------------------------------------------------------
 * 4) Queue - الطابور FIFO (تنظيم الطلبات حسب أسبقية الوصول)
 * ---------------------------------------------------------------------------- */

/**
 * يعمل الطابور بمبدأ: أول عنصر يدخل هو أول عنصر يخرج (First In, First Out).
 * عند إتمام طلب جديد يُضاف إلى نهاية الطابور (enqueue)،
 * وفي لوحة تحكم الإدارة يتم استلام ومعالجة أقدم طلب أولاً (dequeue).
 */
class Queue {
    constructor(initialItems = []) {
        this.items = Array.isArray(initialItems) ? [...initialItems] : [];
    }

    /** إضافة طلب جديد إلى نهاية الطابور - O(1) */
    enqueue(item) {
        this.items.push(item);
        return this.items.length;
    }

    /** إخراج وإرجاع أقدم طلب من بداية الطابور - O(n) للمصفوفة */
    dequeue() {
        if (this.isEmpty()) return null;
        return this.items.shift();
    }

    /** معاينة الطلب التالي في الدور دون إخراجه - O(1) */
    front() {
        if (this.isEmpty()) return null;
        return this.items[0];
    }

    /** معاينة آخر طلب دخل إلى الطابور - O(1) */
    rear() {
        if (this.isEmpty()) return null;
        return this.items[this.items.length - 1];
    }

    /** التحقق هل الطابور فارغ */
    isEmpty() {
        return this.items.length === 0;
    }

    /** عدد الطلبات المنتظرة في الطابور */
    size() {
        return this.items.length;
    }

    /** تفريغ الطابور */
    clear() {
        this.items = [];
    }

    /** إرجاع نسخة من جميع العناصر بترتيب أسبقية الوصول */
    toArray() {
        return [...this.items];
    }
}

// إتاحة الفئات على النطاق العام للمتصفح
window.ElPrimoDS = {
    DoublyNode,
    DoublyLinkedList,
    ListNode,
    LinkedList,
    Stack,
    Queue
};
