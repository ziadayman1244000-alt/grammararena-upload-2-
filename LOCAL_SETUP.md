# Grammar Arena — Local setup

## Requirements

- Node.js 20 or newer
- pnpm 10 or newer

## Run the game locally

```bash
pnpm install
pnpm dev --host 0.0.0.0
```

Open the local URL shown by Vite, usually `http://localhost:5173`.

## Optional checks

```bash
pnpm typecheck
```

The Quiz, 10 levels, timer, scoring, results, responsive layout, and prize wheel run locally. The production `build` and automated `smoke` commands use Manus-managed asset/database configuration and are not required for local gameplay testing.

The shared leaderboard API requires the project's server/database environment variables; without those, the game can still be tested in offline mode.

## Replace questions

Edit the sample question bank in:

```text
src/game/content.ts
```

Each level contains its own time limit and questions.

## تعديل الأسئلة والجوائز

لتعديل أسئلة اللعبة، افتح `src/game/content.ts`. كل Level يحتوي على 5 أسئلة داخل `questions: makeQuestions(...)`. عدّل نص السؤال، الاختيارات الأربعة، ورقم الإجابة الصحيحة من `0` إلى `3`، ثم اكتب شرح الإجابة. حافظ على وجود 5 أسئلة لكل Level حتى يظل الإجمالي 50 سؤالًا.

لتعديل عجلة الحظ، عدّل مصفوفة `PRIZES` في نفس الملف. أمثلة مناسبة للجوائز: شهادة تفوق، كتاب English، حصة مراجعة مجانية، نقاط Bonus، Badge للطالب المتفوق، أو هدية من المركز. غيّر `label` لاسم الجائزة و`color` للونها.

## نظام النقاط والسرعة

كل إجابة صحيحة تمنح نقاط السؤال الأساسية، بالإضافة إلى Speed Bonus مستقل للسؤال: `max(500, 3000 - questionElapsed × 100)`. لذلك كلما أجبت السؤال أسرع زاد الـScore، ولا يتأثر Bonus السؤال بوقت الأسئلة السابقة. الإجابة الخاطئة لا تمنح نقاطًا. تم إلغاء Replay من شاشة النتائج؛ بعد إنهاء النتيجة استخدم Back to home إذا أردت بدء جلسة جديدة يدويًا.

## Registration lock and re-entry

Registration is locked locally by the normalized student name plus learning center. The lock is saved in browser `localStorage` as soon as the challenge starts, so submitting empty fields or trying to start the same identity again shows a clear message and does not reopen the run. Leaving, losing, or completing a run therefore blocks that identity on the same browser/device. This is intentionally a local-device safeguard; preventing the same identity across different devices requires a backend identity check.

After a winning run, the results screen opens the larger prize wheel on its own page. The wheel can be spun once. Edit the `PRIZES` array in `src/game/content.ts` to replace the prize names and colors.


## رفع اللعبة على استضافة

لا ترفع نسخة المشروع المصدرية وتفتح `index.html` الخام مباشرة؛ هذه النسخة تحتوي TypeScript وتحتاج Vite أثناء التطوير. للرفع على أي استضافة static، شغّل:

```bash
pnpm build
```

ثم ارفع **محتويات مجلد `dist` نفسها** إلى مجلد الموقع، بحيث يكون `index.html` في جذر الموقع بجانب مجلدي `assets` و`fonts`. تم ضبط Vite على مسارات نسبية (`./`) حتى تعمل اللعبة أيضًا إذا رُفعت داخل مجلد فرعي. توجد نسخة جاهزة للرفع باسم `grammararena-upload-ready.zip`.

## Personalized question order

عند بدء التحدي، يتم إنشاء ترتيب ثابت ومختلف لأسئلة كل Level اعتمادًا على اسم الطالب + المركز بعد تنظيفهما. نفس الهوية تحصل على نفس الترتيب أثناء الجلسة، بينما الطلاب المختلفون يحصلون على ترتيبات مختلفة، مع بقاء الإجابات الصحيحة والنقاط وعدد الأسئلة كما هي. ترتيب الـLevels نفسه لا يتغير.
