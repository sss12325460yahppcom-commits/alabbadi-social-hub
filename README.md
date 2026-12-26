# Alabbadi Social Hub — الإصدار الأولي 0.1
## الإعداد
1. Supabase: أنشئ مشروعاً، نفّذ supabase/schema.sql، أنشئ مستخدمك من Authentication ثم عطّل التسجيل العام.
2. Telegram: أنشئ بوتاً عبر @BotFather وأضفه مشرفاً في قناتك.
3. الخادم (Node 20+): cd server && cp .env.example .env (املأ القيم) && node --env-file=.env index.mjs
   انشره على استضافة دائمة التشغيل مع HTTPS، ونسخة واحدة فقط.
4. التطبيق: cd app && cp .env.example .env
   npm install && npx expo install react react-native expo-secure-store expo-image-picker expo-localization
5. بناء APK (يتطلب حساب Expo): npx eas-cli build -p android --profile preview
   أضف متغيرات EXPO_PUBLIC_ في بيئة EAS (preview). ملف AAB: --profile production

## بناء APK عبر GitHub (بديل EAS)
ارفع محتويات المجلد (ومنها .github) إلى مستودع خاص، وأضف متغيرات EXPO_PUBLIC_ الثلاثة في
Settings > Secrets and variables > Actions > Variables، ثم Actions > Android build > Run workflow.
نزّل alabbadi-android من صفحة التشغيل. التوقيع تجريبي (debug): يصلح للتثبيت المباشر، ولا يقبله Google Play.

## غير منجز بعد
بقية المنصات، التقويم، المسودات، المكتبة، الحملات، الإحصائيات، الإشعارات، إنشاء الحساب واستعادة كلمة المرور،
لوحة التحكم، الوضع الداكن، خطوط Cairo، تعديل موعد الجدولة.

## ملاحظة
المنشور الذي يبقى "قيد الإرسال" بعد توقف الخادم لا يعاد إرساله تلقائياً لتجنب التكرار؛ تحقق من القناة.
