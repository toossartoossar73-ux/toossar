# دليل حل المشاكل - نظام Gecometo

## مشكلة: فشل في حفظ البيع (Failed to create sale)

### الأعراض:
- خطأ 404 عند محاولة الوصول إلى `/sales`
- خطأ 500 عند محاولة إنشاء مبيعة
- رسالة "Failed to create sale" في التطبيق

### الأسباب المحتملة:
1. **الخادم الخلفي لا يعمل**
2. **مشاكل في قاعدة البيانات**
3. **أعمدة مفقودة في الجداول**

### الحلول:

#### 1. تشغيل الخادم الخلفي:
```bash
cd backend
npm run dev
# أو
node src/index.js
```

#### 2. التحقق من حالة الخادم:
```bash
# اختبار صحة الخادم
curl http://localhost:5001/health
# أو
powershell -Command "Invoke-WebRequest -Uri 'http://localhost:5001/health' -UseBasicParsing"
```

#### 3. إصلاح قاعدة البيانات:
إذا كانت المشكلة في أعمدة مفقودة، قم بتشغيل:

```bash
cd backend
node -e "
import pkg from 'pg';
const { Pool } = pkg;
import 'dotenv/config';

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT) || 5432,
  database: process.env.PGDATABASE || 'pgamine4',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'toossar',
});

async function fixDatabase() {
  const client = await pool.connect();
  try {
    console.log('🔧 Fixing sale_items table...');
    
    // إضافة عمود variant_name إذا لم يكن موجوداً
    const variantNameExists = await client.query(\`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name='sale_items' AND column_name='variant_name'
    \`);
    
    if (variantNameExists.rowCount === 0) {
      await client.query('ALTER TABLE sale_items ADD COLUMN variant_name TEXT');
      console.log('✅ Added variant_name column');
    }
    
    // إضافة عمود variant_barcode إذا لم يكن موجوداً
    const variantBarcodeExists = await client.query(\`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name='sale_items' AND column_name='variant_barcode'
    \`);
    
    if (variantBarcodeExists.rowCount === 0) {
      await client.query('ALTER TABLE sale_items ADD COLUMN variant_barcode TEXT');
      console.log('✅ Added variant_barcode column');
    }
    
    console.log('🎉 Database fixed successfully!');
    
  } catch (error) {
    console.error('❌ Error fixing database:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

fixDatabase();
"
```

#### 4. اختبار نقطة نهاية المبيعات:
```bash
# اختبار إنشاء مبيعة
curl -X POST http://localhost:5001/sales \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "product_id": "PROD-MCDRH0",
        "product_name": "chmis blanc",
        "quantity": 1,
        "unit_price": 5000
      }
    ],
    "total": 5000,
    "paid": 5000,
    "status": "paid"
  }'
```

### نصائح إضافية:

1. **تأكد من أن قاعدة البيانات PostgreSQL تعمل**
2. **تحقق من متغيرات البيئة (.env)**
3. **تأكد من أن جميع الجداول المطلوبة موجودة**
4. **تحقق من سجلات الخادم للأخطاء**

### حالة النظام:
- ✅ الخادم الخلفي يعمل على المنفذ 5001
- ✅ قاعدة البيانات متصلة وتعمل
- ✅ جميع الجداول المطلوبة موجودة
- ✅ نقطة نهاية المبيعات تعمل بشكل صحيح
