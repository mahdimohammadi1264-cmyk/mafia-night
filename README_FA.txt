راهنمای راه‌اندازی Mafia Night Online

این بسته نسخه آزمایشی آنلاینِ اتاق و لابی را آماده می‌کند:
- ساخت اتاق با کد ۶ رقمی
- ورود با کد از دستگاه دیگر
- نمایش هم‌زمان بازیکنان تا سقف ۱۰ نفر
- تشخیص میزبان و خروج از اتاق

نکته: این نسخه هنوز نقش‌ها، شب/روز، رأی‌گیری و راوی را پیاده‌سازی نمی‌کند.
برای آنلاین شدن، یک پروژه Supabase لازم است.

۱) در Supabase یک پروژه جدید بساز.
۲) از بخش SQL Editor فایل supabase_setup.sql را کامل اجرا کن.
۳) در تنظیمات پروژه، Authentication > Sign In / Providers، گزینه Anonymous Sign-Ins را فعال کن.
   این نسخه برای هر دستگاه یک نشست مهمان می‌سازد؛ ایمیل یا رمز عبور لازم نیست.
۴) از Project Settings > API، مقدار Project URL و anon/public key را بردار.
۵) در app.js این دو مقدار را جایگزین کن:
   YOUR_SUPABASE_PROJECT_URL
   YOUR_SUPABASE_ANON_KEY
۶) هر چهار فایل را در مخزن GitHub به‌جای فایل‌های قبلی قرار بده:
   index.html
   style.css
   app.js
   supabase_setup.sql
۷) پس از Deploy شدن GitHub Pages، لینک سایت را در دو گوشی باز کن.
   در گوشی اول اتاق بساز؛ کد را در گوشی دوم وارد کن.

اگر پروژه Supabase یا Anonymous Sign-In تنظیم نشده باشد، بازی عمداً دکمه‌ها را غیرفعال نگه می‌دارد.
کلید anon/public برای مرورگر طراحی شده است؛ هرگز service_role key را در app.js قرار نده.
