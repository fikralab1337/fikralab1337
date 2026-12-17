<div dir="rtl" align="right">

# دليل التشغيل (بالعربية)

## 1) صاوب الريبو ديال البروفايل
- من GitHub: **New repository**.
- السمية خاصها تكون بالضبط: `fikralab1337` (نفس اسم الحساب).
- خليه **Public** وما تحطش فيه README ولا أي ملف.

## 2) حط المشروع فـ GitHub
الطريقة الأسهل: دوبل كليك على `deploy.bat` (ويندوز) أو شغل `./deploy.sh` (لينكس/ماك).
إلا بغيتي يدوي:

```
git init -b main
git add .
git commit -m "New profile README"
git remote add origin https://github.com/fikralab1337/fikralab1337.git
git push -u origin main
```

## 3) الأرقام الحقيقية (أوتوماتيكيا)
من بعد الـ push، GitHub Actions كيشغل `Profile cards` بوحدو: كيجيب الأرقام الحقيقية ديالك ويحدث الكاردات.
كيتعاود كل نهار بوحدو. إلا ما تشغلش: تبع **Actions ← Profile cards ← Run workflow**.

## 4) كيفاش تبدل المعلومات
بدل غير الملف `profile/config.json` (الاسم، الوصف، المشاريع، الروابط، الأدوات) وdير push. الكاردات كتتعاود بوحدها.
قبل أي تعديل جديد دير `git pull` لأن الـ Action كيزيد commits.

## 5) إلا ما بانوش الأرقام
- فعل **Private contributions** من إعدادات الـ contribution graph باش تحسب الخدمة الخاصة.
- GitHub كيحتفظ بالصور القديمة شي دقائق: دير refresh.

</div>
