# إعداد Alabbadi Social Hub

تم إعداد قاعدة بيانات Supabase على المشروع:
- URL: https://yktrixgpmikivunciysy.supabase.co
- المفتاح داخل app/.env.example هو Publishable Key فقط (مسموح استخدامه في تطبيق العميل مع RLS).

## ما تم تنفيذه
- استعادة مشروع Supabase حتى ACTIVE_HEALTHY.
- إنشاء جدولي posts و post_targets وفهارسهما.
- تفعيل RLS وسياسات عزل بيانات كل مستخدم.
- إنشاء bucket باسم media وسياسات الرفع والقراءة والحذف.
- تجهيز ملف متغيرات التطبيق برابط المشروع ومفتاح النشر.

## ما لا يزال يحتاج إعداداً يدوياً
1. إنشاء مستخدم تسجيل دخول من Supabase Authentication > Users.
2. نشر server على استضافة HTTPS دائمة التشغيل.
3. ضبط أسرار الخادم: SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY و ALLOWED_USER_ID و TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_IDS.
   لا تضع service role key داخل التطبيق أو ترسله في المحادثة.
4. بعد نشر الخادم، ضع رابط HTTPS الخاص به مكان YOUR-BACKEND-HOST في app/.env.
5. إعداد GitHub Actions أو Expo EAS ثم تنفيذ بناء Android.

تنبيه: bucket media عام حالياً لأن كود التطبيق الحالي يستخدم روابط عامة للوسائط. لا ترفع ملفات خاصة أو حساسة إليه.
لم يتم بناء APK في هذه الحزمة، ولم يتم اختبار النشر الحقيقي إلى Telegram.
