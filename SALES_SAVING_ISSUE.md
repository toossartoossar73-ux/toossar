# مشكلة عدم حفظ المبيعات في قاعدة البيانات

## المشكلة:
عند إضافة منتج في نظام نقاط البيع، لا يتم حفظه في قاعدة البيانات `pgamine4`.

## الأسباب المحتملة:

### 1. **الخادم الخلفي لا يعمل**
- الخادم الخلفي يجب أن يعمل على المنفذ 5001
- التطبيق الأمامي يعمل على المنفذ 5173

### 2. **مشاكل في الاتصال بين التطبيق الأمامي والخادم الخلفي**
- مشاكل CORS
- مشاكل في عنوان URL
- مشاكل في الشبكة

## الحلول:

### 1. **تأكد من أن الخادم الخلفي يعمل:**
```bash
cd backend
npm run dev
# أو
node src/index.js
```

### 2. **تحقق من حالة الخادم:**
```bash
# اختبار صحة الخادم
powershell -Command "Invoke-WebRequest -Uri 'http://localhost:5001/health' -UseBasicParsing"

# اختبار نقطة نهاية المبيعات
powershell -Command "Invoke-WebRequest -Uri 'http://localhost:5001/sales' -UseBasicParsing"
```

### 3. **تأكد من أن التطبيق الأمامي يعمل:**
```bash
npm run dev
```

### 4. **تحقق من الاتصال في المتصفح:**
افتح Developer Tools (F12) في المتصفح وانتقل إلى:
- **Console**: للتحقق من الأخطاء
- **Network**: للتحقق من طلبات API

### 5. **اختبار الاتصال:**
افتح المتصفح واذهب إلى:
```
http://localhost:5001/health
http://localhost:5001/sales
```

## خطوات التشخيص:

### الخطوة 1: تحقق من الخادم الخلفي
```bash
cd backend
node src/index.js
```
يجب أن ترى: `Backend running on http://localhost:5001`

### الخطوة 2: تحقق من قاعدة البيانات
```bash
cd backend
node test-connection.js
```
يجب أن ترى: `✅ Connection successful!`

### الخطوة 3: اختبار نقطة نهاية المبيعات
```bash
cd backend
node -e "
import fetch from 'node-fetch';

const testSale = async () => {
  try {
    const response = await fetch('http://localhost:5001/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            product_id: 'PROD-MCDRH0',
            product_name: 'chmis blanc',
            quantity: 1,
            unit_price: 5000
          }
        ],
        total: 5000,
        paid: 5000,
        status: 'paid'
      })
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Sale created successfully:', result);
    } else {
      const error = await response.text();
      console.error('❌ Failed to create sale:', response.status, error);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
};

testSale();
"
```

## حالة النظام الحالية:
- ✅ الخادم الخلفي يعمل على المنفذ 5001
- ✅ قاعدة البيانات متصلة وتعمل
- ✅ نقطة نهاية المبيعات تعمل
- ✅ التطبيق الأمامي يعمل على المنفذ 5173

## إذا استمرت المشكلة:

### 1. **تحقق من سجلات الخادم:**
انظر إلى terminal الخادم الخلفي للأخطاء

### 2. **تحقق من سجلات المتصفح:**
افتح Developer Tools > Console للتحقق من أخطاء JavaScript

### 3. **تحقق من طلبات الشبكة:**
افتح Developer Tools > Network للتحقق من طلبات API

### 4. **إعادة تشغيل الخادم:**
```bash
# أوقف الخادم (Ctrl+C)
# ثم أعد تشغيله
cd backend
npm run dev
```

## ملاحظات مهمة:
- تأكد من أن كلا الخادمين يعملان في نفس الوقت
- تأكد من أن قاعدة البيانات PostgreSQL تعمل
- تأكد من أن جميع الجداول المطلوبة موجودة
- تأكد من أن الأعمدة المطلوبة موجودة في جدول `sale_items`
