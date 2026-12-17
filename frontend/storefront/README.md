# Tropical Modern Storefront

صفحه اصلی فروشگاه میوه‌آرایی Tropical Modern.

## امکانات

- طراحی فارسی و RTL
- طراحی واکنش‌گرا
- انیمیشن‌های CSS
- دریافت اطلاعات فروشگاه از API
- دریافت قیمت‌ها از API
- پیگیری وضعیت سفارش
- ورود به طراح میوه‌آرایی

## API

- `GET /s/:slug/api/state`
- `GET /s/:slug/api/status?c=ORDER_CODE`

## نصب

این بخش برای پروژه Next.js در نظر گرفته شده است. فایل‌های Storefront.tsx و CSS آن در مسیر `frontend/storefront` قرار می‌گیرند.

## نکته

مسیر ورود به طراح در حال حاضر `/s/:slug/design` است و باید با مسیر نهایی صفحه fruit-designer هماهنگ شود.
