// Lessons by subject name. To add your lectures, copy one block and edit it.
export type Lesson = { title: string; idea: string; search: string; code: string[]; tip: string;
  steps: { line: number; vars: Record<string, string>; out: string; note: string }[]; // line starts at 1 = first line of code
  quiz: { q: string; options: string[]; a: number }[] };
export const LESSONS: Record<string, Lesson[]> = {
  'Programming I (C++)': [
 {
  "title": "المحاضرة 1: أول برنامج",
  "idea": "كل برنامج C++ يبدأ من الدالة main، و cout تطبع على الشاشة.",
  "search": "شرح C++ أول برنامج cout للمبتدئين",
  "code": [
   "#include <iostream>",
   "using namespace std;",
   "int main() {",
   "    cout << \"Hello \";",
   "    cout << \"World\" << endl;",
   "    return 0;",
   "}"
  ],
  "steps": [
   {
    "line": 3,
    "vars": {},
    "out": "",
    "note": "التنفيذ يبدأ دائماً من main"
   },
   {
    "line": 4,
    "vars": {},
    "out": "Hello ",
    "note": "cout تطبع النص كما هو، بدون سطر جديد"
   },
   {
    "line": 5,
    "vars": {},
    "out": "Hello World\n",
    "note": "endl تنزل إلى سطر جديد"
   },
   {
    "line": 6,
    "vars": {},
    "out": "Hello World\n",
    "note": "return 0 تعني أن البرنامج انتهى بنجاح"
   }
  ],
  "quiz": [
   {
    "q": "من أين يبدأ تنفيذ البرنامج؟",
    "options": [
     "من الدالة main",
     "من أول سطر include",
     "من آخر سطر بالملف"
    ],
    "a": 0
   },
   {
    "q": "ما وظيفة cout؟",
    "options": [
     "قراءة قيمة من المستخدم",
     "طباعة على الشاشة",
     "إنهاء البرنامج"
    ],
    "a": 1
   },
   {
    "q": "ماذا يفعل endl؟",
    "options": [
     "ينهي البرنامج",
     "ينزل إلى سطر جديد",
     "يمسح الشاشة"
    ],
    "a": 1
   },
   {
    "q": "بماذا تنتهي الجملة في C++؟",
    "options": [
     "بنقطة",
     "بفاصلة",
     "بفاصلة منقوطة ;"
    ],
    "a": 2
   }
  ],
  "tip": "اكتبي البرنامج بيدك ولا تنسخيه. الأخطاء الأولى جزء من التعلم."
 },
 {
  "title": "المحاضرة 2: المتغيرات والإدخال",
  "idea": "المتغير مكان في الذاكرة له نوع واسم، و cin تقرأ القيمة من المستخدم.",
  "search": "شرح المتغيرات وأنواع البيانات cin C++",
  "code": [
   "#include <iostream>",
   "using namespace std;",
   "int main() {",
   "    int a, b;",
   "    cin >> a >> b;",
   "    int sum = a + b;",
   "    cout << \"Sum = \" << sum;",
   "}"
  ],
  "steps": [
   {
    "line": 4,
    "vars": {
     "a": "?",
     "b": "?"
    },
    "out": "",
    "note": "حجزنا مكانين لعددين صحيحين، قيمتهما غير معروفة بعد"
   },
   {
    "line": 5,
    "vars": {
     "a": "7",
     "b": "5"
    },
    "out": "",
    "note": "المستخدم أدخل 7 ثم 5"
   },
   {
    "line": 6,
    "vars": {
     "a": "7",
     "b": "5",
     "sum": "12"
    },
    "out": "",
    "note": "نجمع ونخزن الناتج في sum"
   },
   {
    "line": 7,
    "vars": {
     "a": "7",
     "b": "5",
     "sum": "12"
    },
    "out": "Sum = 12",
    "note": "نطبع النص ثم قيمة المتغير"
   }
  ],
  "quiz": [
   {
    "q": "أي نوع يخزن عدداً صحيحاً؟",
    "options": [
     "int",
     "float",
     "char"
    ],
    "a": 0
   },
   {
    "q": "أي رمز يستخدم مع cin؟",
    "options": [
     "<<",
     ">>",
     "=="
    ],
    "a": 1
   },
   {
    "q": "ما ناتج 7 / 2 إذا كان العددان من نوع int؟",
    "options": [
     "3.5",
     "3",
     "4"
    ],
    "a": 1
   },
   {
    "q": "أي اسم متغير صحيح؟",
    "options": [
     "2total",
     "total mark",
     "total_mark"
    ],
    "a": 2
   }
  ],
  "tip": "أعطي المتغيرات أسماء مفهومة، مثل total بدل x."
 },
 {
  "title": "المحاضرة 3: الشروط if",
  "idea": "if تنفذ الكود فقط عندما يكون الشرط صحيحاً، وإلا تنفذ else.",
  "search": "شرح الجملة الشرطية if else C++",
  "code": [
   "#include <iostream>",
   "using namespace std;",
   "int main() {",
   "    int mark = 65;",
   "    if (mark >= 50)",
   "        cout << \"Pass\";",
   "    else",
   "        cout << \"Fail\";",
   "}"
  ],
  "steps": [
   {
    "line": 4,
    "vars": {
     "mark": "65"
    },
    "out": "",
    "note": "الدرجة 65"
   },
   {
    "line": 5,
    "vars": {
     "mark": "65"
    },
    "out": "",
    "note": "هل 65 أكبر من أو تساوي 50؟ نعم"
   },
   {
    "line": 6,
    "vars": {
     "mark": "65"
    },
    "out": "Pass",
    "note": "ننفذ الجملة التابعة لـ if ونتجاوز else"
   }
  ],
  "quiz": [
   {
    "q": "ما الفرق بين = و == ؟",
    "options": [
     "= إسناد و == مقارنة",
     "= مقارنة و == إسناد",
     "لا يوجد فرق"
    ],
    "a": 0
   },
   {
    "q": "متى تنفذ else؟",
    "options": [
     "دائماً",
     "عندما يكون الشرط خاطئاً",
     "عندما يكون الشرط صحيحاً"
    ],
    "a": 1
   },
   {
    "q": "ما معنى && ؟",
    "options": [
     "أو",
     "ليس",
     "و"
    ],
    "a": 2
   },
   {
    "q": "إذا mark = 50، ماذا يطبع البرنامج أعلاه؟",
    "options": [
     "Fail",
     "Pass",
     "لا يطبع شيئاً"
    ],
    "a": 1
   }
  ],
  "tip": "جرّبي دائماً القيمة الحدية، مثل 49 و 50."
 },
 {
  "title": "المحاضرة 4: الحلقات for",
  "idea": "الحلقة تكرر الكود: بداية، شرط استمرار، ثم زيادة.",
  "search": "شرح for loop C++ للمبتدئين",
  "code": [
   "#include <iostream>",
   "using namespace std;",
   "int main() {",
   "    int total = 0;",
   "    for (int i = 1; i <= 3; i++)",
   "        total += i;",
   "    cout << total;",
   "}"
  ],
  "steps": [
   {
    "line": 4,
    "vars": {
     "total": "0"
    },
    "out": "",
    "note": "نبدأ المجموع من صفر"
   },
   {
    "line": 5,
    "vars": {
     "total": "0",
     "i": "1"
    },
    "out": "",
    "note": "i = 1 والشرط 1 <= 3 صحيح"
   },
   {
    "line": 6,
    "vars": {
     "total": "1",
     "i": "1"
    },
    "out": "",
    "note": "total = 0 + 1"
   },
   {
    "line": 5,
    "vars": {
     "total": "1",
     "i": "2"
    },
    "out": "",
    "note": "نزيد i فتصير 2، والشرط صحيح"
   },
   {
    "line": 6,
    "vars": {
     "total": "3",
     "i": "2"
    },
    "out": "",
    "note": "total = 1 + 2"
   },
   {
    "line": 5,
    "vars": {
     "total": "3",
     "i": "3"
    },
    "out": "",
    "note": "i = 3 والشرط صحيح"
   },
   {
    "line": 6,
    "vars": {
     "total": "6",
     "i": "3"
    },
    "out": "",
    "note": "total = 3 + 3"
   },
   {
    "line": 5,
    "vars": {
     "total": "6",
     "i": "4"
    },
    "out": "",
    "note": "i = 4 والشرط 4 <= 3 خاطئ، نخرج من الحلقة"
   },
   {
    "line": 7,
    "vars": {
     "total": "6"
    },
    "out": "6",
    "note": "نطبع المجموع"
   }
  ],
  "quiz": [
   {
    "q": "كم مرة تتكرر for (int i = 0; i < 5; i++)؟",
    "options": [
     "4",
     "5",
     "6"
    ],
    "a": 1
   },
   {
    "q": "ماذا يعني i++ ؟",
    "options": [
     "زيادة i بمقدار 1",
     "ضرب i في 2",
     "طرح 1 من i"
    ],
    "a": 0
   },
   {
    "q": "أي حلقة تنفذ مرة واحدة على الأقل؟",
    "options": [
     "for",
     "while",
     "do while"
    ],
    "a": 2
   },
   {
    "q": "ماذا يحدث إذا بقي الشرط صحيحاً دائماً؟",
    "options": [
     "ينتهي البرنامج",
     "حلقة لا نهائية",
     "خطأ بالترجمة دائماً"
    ],
    "a": 1
   }
  ],
  "tip": "تتبعي الحلقة على الورقة: اكتبي قيمة i والمجموع بكل دورة."
 },
 {
  "title": "المحاضرة 5: المصفوفات",
  "idea": "المصفوفة تخزن عدة قيم من نفس النوع، والعد يبدأ من 0.",
  "search": "شرح المصفوفات arrays C++",
  "code": [
   "#include <iostream>",
   "using namespace std;",
   "int main() {",
   "    int a[3] = {4, 9, 2};",
   "    int big = a[0];",
   "    for (int i = 1; i < 3; i++)",
   "        if (a[i] > big) big = a[i];",
   "    cout << big;",
   "}"
  ],
  "steps": [
   {
    "line": 4,
    "vars": {
     "a": "[4, 9, 2]"
    },
    "out": "",
    "note": "ثلاث خانات: a[0] و a[1] و a[2]"
   },
   {
    "line": 5,
    "vars": {
     "a": "[4, 9, 2]",
     "big": "4"
    },
    "out": "",
    "note": "نفترض أن الأول هو الأكبر"
   },
   {
    "line": 7,
    "vars": {
     "a": "[4, 9, 2]",
     "big": "9",
     "i": "1"
    },
    "out": "",
    "note": "a[1] = 9 أكبر من 4، فنحدّث big"
   },
   {
    "line": 7,
    "vars": {
     "a": "[4, 9, 2]",
     "big": "9",
     "i": "2"
    },
    "out": "",
    "note": "a[2] = 2 ليست أكبر من 9"
   },
   {
    "line": 8,
    "vars": {
     "a": "[4, 9, 2]",
     "big": "9"
    },
    "out": "9",
    "note": "نطبع أكبر قيمة"
   }
  ],
  "quiz": [
   {
    "q": "ما فهرس أول عنصر في المصفوفة؟",
    "options": [
     "1",
     "0",
     "-1"
    ],
    "a": 1
   },
   {
    "q": "int a[5]; ما آخر فهرس صحيح؟",
    "options": [
     "5",
     "6",
     "4"
    ],
    "a": 2
   },
   {
    "q": "عناصر المصفوفة يجب أن تكون:",
    "options": [
     "من نفس النوع",
     "من أنواع مختلفة",
     "أعداداً فقط"
    ],
    "a": 0
   },
   {
    "q": "ماذا يحدث عند الوصول خارج حدود المصفوفة؟",
    "options": [
     "ترجع صفراً دائماً",
     "سلوك غير معرّف وخطير",
     "تكبر المصفوفة تلقائياً"
    ],
    "a": 1
   }
  ],
  "tip": "أكثر خطأ شائع هو استخدام <= بدل < مع حجم المصفوفة."
 },
 {
  "title": "المحاضرة 6: الدوال",
  "idea": "الدالة جزء من البرنامج له اسم، يأخذ معاملات ويرجع نتيجة، ونستدعيه متى نحتاج.",
  "search": "شرح الدوال functions C++",
  "code": [
   "#include <iostream>",
   "using namespace std;",
   "int square(int x) {",
   "    return x * x;",
   "}",
   "int main() {",
   "    int r = square(4);",
   "    cout << r;",
   "}"
  ],
  "steps": [
   {
    "line": 6,
    "vars": {},
    "out": "",
    "note": "التنفيذ يبدأ من main وليس من الدالة المكتوبة أولاً"
   },
   {
    "line": 7,
    "vars": {},
    "out": "",
    "note": "نستدعي square ونرسل القيمة 4"
   },
   {
    "line": 3,
    "vars": {
     "x": "4"
    },
    "out": "",
    "note": "المعامل x يأخذ القيمة 4"
   },
   {
    "line": 4,
    "vars": {
     "x": "4"
    },
    "out": "",
    "note": "نحسب 4 * 4 ونرجع 16"
   },
   {
    "line": 7,
    "vars": {
     "r": "16"
    },
    "out": "",
    "note": "نخزن الناتج في r"
   },
   {
    "line": 8,
    "vars": {
     "r": "16"
    },
    "out": "16",
    "note": "نطبع النتيجة"
   }
  ],
  "quiz": [
   {
    "q": "دالة لا ترجع قيمة نوعها:",
    "options": [
     "int",
     "void",
     "null"
    ],
    "a": 1
   },
   {
    "q": "ما وظيفة return؟",
    "options": [
     "ترجع قيمة وتنهي الدالة",
     "تطبع قيمة",
     "تكرر الدالة"
    ],
    "a": 0
   },
   {
    "q": "في square(4) العدد 4 يسمى:",
    "options": [
     "نوع الإرجاع",
     "اسم الدالة",
     "وسيط (argument)"
    ],
    "a": 2
   },
   {
    "q": "ماذا يطبع square(5)؟",
    "options": [
     "10",
     "25",
     "55"
    ],
    "a": 1
   }
  ],
  "tip": "إذا كررتي نفس الكود مرتين، حوّليه إلى دالة."
 }
],
};
