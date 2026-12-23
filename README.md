# متجر البريمو | EL PRIMO (الطباخ إيجيبت)

متجر إلكتروني عربي (RTL) متجاوب لجميع الشاشات، مصمم بهوية شركة **الطباخ إيجيبت** لبيع البقوليات والأرز ضمن الأقسام الـ 11 المعتمدة فقط.

## الهوية البصرية
- **الأحمر:** `#c9000b`
- **الأخضر:** `#176b25`
- **الأبيض:** `#ffffff`
- **الخلفيات الفاتحة:** `#fffaf2`
- **الخطوط:** `Cairo` للنصوص العربية، و`Aref Ruqaa Ink` لكلمة **البريمو** في الشعار.

## الأقسام الـ 11 المعتمدة فقط
1. الفول البلدي (`foul`)
2. العدس (`lentils`)
3. الحمص (`chickpeas`)
4. الفاصوليا (`beans`)
5. اللوبيا (`black-eyed-peas`)
6. البسلة (`peas`)
7. الترمس (`lupin`)
8. الحلبة (`fenugreek`)
9. الماش (`mung`)
10. الفول السوداني (`peanuts`)
11. فول الصويا (`soybeans`)

## هياكل البيانات (Data Structures) المستخدمة فعلياً
جميع الهياكل موجودة داخل `data-structures.js` ومشروحة بالتفصيل في التعليقات العربية:
1. **Doubly Linked List** (`DoublyLinkedList`) — في **Hero Slider** (`script.js`) للتنقل السلس بين الشرائح باستخدام `next()` و `previous()` و `goTo()`.
2. **Linked List** (`LinkedList`) — في إدارة **المنتجات** (`data.js`, `products.js`, `catalog-manager.js`) للإضافة `append()`, البحث `find()`, التحديث `updateBy()`, الحذف `removeBy()`, التصفية `filter()`, والاجتياز `forEach()`.
3. **Stack (LIFO)** (`Stack`) — في خاصية **Undo** داخل سلة المشتريات (`cart.js`, `cart-page.js`): دفع العنصر المحذوف `push()` واسترجاع آخر محذوف `pop()`.
4. **Queue (FIFO)** (`Queue`) — في **طابور الطلبات** (`cart.js`, `checkout.js`, `admin.js`): إضافة الطلب الجديد `enqueue()` ومعالجة أقدم طلب أولاً `dequeue()`.

## بنية الملفات
- **HTML:** `index.html`, `categories.html`, `products.html`, `product.html`, `cart.html`, `checkout.html`, `offers.html`, `about.html`, `contact.html`, `login.html`, `register.html`, `profile.html`, `admin.html`
- **CSS:** `style.css` (الهوية المشتركة والرئيسية)، `products.css` (صفحة المنتجات)، `pages.css` (باقي الصفحات الداخلية ولوحة التحكم)
- **JavaScript:**
  - `data-structures.js` — هياكل البيانات الأربعة
  - `data.js` — البيانات الافتراضية والتخزين والترحيل والنسخ الاحتياطي\n  - `catalog-manager.js` — إضافة وتعديل وحذف المنتجات والأقسام وإدارة صورها
  - `auth.js` — نظام المصادقة التجريبي المؤقت
  - `cart.js` — السلة (Stack Undo) وطابور الطلبات (Queue FIFO)
  - `ui.js` — الأدوات المشتركة للواجهة ومزامنة الحساب والسلة
  - `home.js` — عرض أقسام ومنتجات الرئيسية وتشغيل شريط التعريف
  - `products.js` — صفحة المنتجات
  - `admin.js` — لوحة التحكم والطلبات والرسائل\n  - `*.js` — وحدات الصفحات الداخلية
- **الصور:**
  - صور الشركة: `icon.jpeg`, `poster1.jpeg`, `poster3.jpeg` (تم اعتماد poster3 بدلاً من poster2)
  - صور الأقسام الـ 11 في المجلد الرئيسي بجانب `index.html`

## الحساب التجريبي للعرض
- **Admin:** `admin@elprimo.com` / `Primo@2026`
- **تحذير أمني:** هذا النظام يعمل في وضع Frontend Demo فقط. لا تُخزّن كلمات المرور كنص عادي في LocalStorage؛ يتم تجزئتها مؤقتاً داخل `sessionStorage` للجلسة الحالية فقط.

## خطة الترقية المستقبلية إلى Node.js + SQL Server
1. إنشاء جداول SQL Server:
   - `Users (UserId, FullName, Email UNIQUE, Phone, PasswordHash, Role, CreatedAt)`
   - `Categories (CategoryId, NameAr, ImageUrl, Description)`
   - `Products (ProductId, CategoryId FK, NameAr, Weight, Price, OldPrice, Stock, Origin, ImageUrl, IsOffer, IsFeatured, OnRequest, Description)`
   - `Orders (OrderId, UserId FK, CustomerName, Phone, Governorate, Address, Notes, PaymentMethod, Subtotal, Shipping, Total, Status, CreatedAt, ProcessedAt)`
   - `OrderItems (OrderItemId, OrderId FK, ProductId FK, Quantity, UnitPrice)`
   - `ContactMessages (MessageId, Name, Email, Phone, Subject, Message, CreatedAt)`
2. استبدال `auth.js` بنقاط نهاية آمنة (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`) باستخدام `bcrypt` و`HttpOnly Secure Cookies`.
3. استبدال دوال `data.js` و`cart.js` باستدعاءات `fetch('/api/...')` مرتبطة بـ Express + `mssql`.
4. حماية مسارات `/api/admin/*` في الخادم بالتحقق من الصلاحيات (RBAC).

## بيانات التواصل
- **الهاتف:** `01110600769` | `01114449092`
- **العنوان:** البحيرة - دمنهور - ك 56 طريق القاهرة الإسكندرية الزراعي - بجوار مجمع الكليات


## تشغيل النسخة
1. فك ضغط المجلد بالكامل، وأبقِ جميع الملفات معاً في المجلد الرئيسي.
2. افتح المجلد في VS Code وشغّل الموقع باستخدام Live Server، أو أي خادم محلي.
3. افتح `index.html` من عنوان الخادم المحلي، وليس من معاينة ZIP.
4. افتح لوحة الإدارة وسجّل الدخول بالحساب التجريبي المذكور أعلاه.

## ملاحظات الإصلاح
- أضيفت البيانات الافتراضية المفقودة: 11 قسماً و14 منتجاً و3 عروض.
- تم إصلاح إنشاء Linked List للمنتجات حتى تعمل التصفية في صفحة المنتجات.
- تم توحيد لوحة الإدارة مع نفس نظام التخزين المستخدم في المتجر، وإضافة مدير الكتالوج.
- تم إصلاح صفحة الأقسام لتقرأ الأقسام من طبقة البيانات وتفتح صفحة المنتجات مع القسم المحدد.
- تم تفعيل عرض الأقسام والمنتجات المميزة في الصفحة الرئيسية وشريط التعريف.
- تم استبدال poster2 بـ poster3 في معرض البوسترات.
- تم التحقق من سلامة صياغة ملفات JavaScript ووجود مراجع الملفات المحلية.
