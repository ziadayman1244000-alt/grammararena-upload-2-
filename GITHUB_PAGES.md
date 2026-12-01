# نشر Grammar Arena على GitHub Pages

1. ارفع ملفات المشروع إلى repository على GitHub، خصوصًا مجلد `.github/workflows/deploy-pages.yml`.
2. ادخل إلى **Settings → Pages**.
3. في **Build and deployment** اختر **Source: GitHub Actions**.
4. اعمل Push إلى فرع `main` أو شغّل workflow يدويًا من **Actions → Deploy Grammar Arena to GitHub Pages → Run workflow**.
5. بعد نجاح الـworkflow افتح الرابط الذي يظهر في صفحة الـDeployment.

الـworkflow يبني المشروع تلقائيًا وينشر مجلد `dist`، ويضبط مسارات JavaScript وCSS والصور والخطوط لتعمل مع repository pages مثل:
`https://USERNAME.github.io/REPOSITORY/`

لا ترفع مجلد `dist` يدويًا إلى فرع `main` ولا تختار `Deploy from a branch`؛ استخدم **GitHub Actions** كمصدر النشر.
