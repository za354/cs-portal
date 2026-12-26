// Ordered courses by subject name. A subject listed here gets the three tabs: book, course, my files.
export type Unit = { title: string; lessons: string; video: string; chapters: [string, string][]; lectures: number[] };
// links: [label, url, true when it is a full playlist]
export type Course = { by?: string; playlist?: string; bookName?: string; book?: string; more?: [string, string][]; units?: Unit[]; links?: [string, string, boolean][] };

const H = 'https://harmash.com/tutorials/cplusplus/';
const LIST = 'PLDoPjvoNmBAwy-rS6WKudwVeb_x63EzgS';
const unit = (title: string, lessons: string, id: string, chapters: [string, string][], lectures: number[] = []): Unit =>
  ({ title, lessons, video: `https://www.youtube.com/watch?v=${id}&list=${LIST}`, chapters: chapters.map(([n, p]) => [n, H + p]), lectures });

export const COURSES: Record<string, Course> = {
  'Programming I (C++)': {
    by: 'Elzero Web School', playlist: `https://www.youtube.com/playlist?list=${LIST}`,
    bookName: 'مرجع C++ بالعربي - موقع هرمش', book: H + 'overview',
    more: [['LearnCpp (إنكليزي)', 'https://www.learncpp.com/'], ['W3Schools C++ (إنكليزي)', 'https://www.w3schools.com/cpp/'], ['Exercism - تمارين', 'https://exercism.org/tracks/cpp']],
    units: [
      unit('مقدمة وأول برنامج', '1 - 8', 'XDuWyYxksXU', [['تجهيز البرنامج', 'environment-setup'], ['كتابة أول كود', 'basic-syntax'], ['الطباعة cout', 'cout']], [1]),
      unit('المتغيرات والثوابت', '9 - 15', 'R2zqj_52WwU', [['المتغيرات', 'variables'], ['الثوابت', 'constants'], ['الإدخال من المستخدم', 'user-inputs']], [2]),
      unit('أنواع البيانات', '16 - 23', 'BibCqAo5ZsQ', [['أنواع البيانات', 'data-types'], ['الأرقام', 'numbers']]),
      unit('العمليات', '24 - 29', 'AQyni1r43T0', [['العمليات', 'operators']]),
      unit('الشروط if و switch', '30 - 37', 'QmUR0ZIrXQA', [['الشروط', 'conditions']], [3]),
      unit('المصفوفات والنصوص', '38 - 46', 'NWP1cTeDFVY', [['المصفوفات', 'arrays'], ['النصوص', 'strings']]),
      unit('الحلقات', '47 - 54', '_eYTdzypBIY', [['الحلقات', 'loops']], [4, 5]),
      unit('الدوال', '55 - 66', 'Gkg8NmfUCjg', [['الدوال', 'functions']], [6]),
      unit('المتجهات Vector', '67 - 74', '55MRxgVOkMo', [['المكتبة القياسية STL', 'stl']]),
      unit('المؤشرات والمراجع', '75 - 78', 's6sb23dglxs', [['المراجع', 'references'], ['المؤشرات', 'pointers']]),
    ],
  },
  "Computer Organization Techniques": { links: [["كيف يعمل الكمبيوتر", "https://www.youtube.com/playlist?list=PLL2zWZTDFZziX_xS2bbGfLAOHVmlzURhF", true], ["أساسيات الكمبيوتر", "https://www.youtube.com/playlist?list=PLvGNfY-tFUN8D7uAQzkBfMkJ7XAFWSsIv", true]] },
  "English I": { links: [["الإنكليزي من الصفر", "https://www.youtube.com/playlist?list=PLH_VAcx8r2cvX6PJCwjENRtbx9MBB_7ca", true], ["كورس ثاني للمبتدئين", "https://www.youtube.com/playlist?list=PL80mCHG0zNNo6lEVgSkiAuSsBxIGrN0mC", true]] },
  "English II": { links: [["كورس كامل للمبتدئين", "https://www.youtube.com/playlist?list=PLDFaVVnQKqII1dzI6goAU3Nsiz7axZe7D", true]] },
  "Human Rights": { links: [["المحاضرة 1 (جامعية)", "https://www.youtube.com/watch?v=HxNSGaQByXo", false], ["مفهوم ونشأة حقوق الإنسان", "https://www.youtube.com/watch?v=ScLMw4z7eCs", false], ["حقوق الإنسان في الحضارات القديمة", "https://www.youtube.com/watch?v=rMPtvn-DYbg", false]] },
  "Logic Design I": { links: [["كورس التصميم المنطقي", "https://www.youtube.com/playlist?list=PL2X6rACQoPYMhUU8M2ifczuDWz89GAZnr", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PL5Tp7iTffRrdVbTOHDFird46CNAgqkHwo", true]] },
  "Logic Design II": { links: [["كورس التصميم المنطقي", "https://www.youtube.com/playlist?list=PL2X6rACQoPYMhUU8M2ifczuDWz89GAZnr", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PL5Tp7iTffRrdVbTOHDFird46CNAgqkHwo", true]] },
  "Mathematics I": { links: [["تفاضل وتكامل 1", "https://www.youtube.com/playlist?list=PL2r675ejq5l6ckHCYvzDSpVJNFdtjh_me", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PL7nhsj3rJk8OjBJf0w6ge2C0rvp_eI3QT", true]] },
  "Mathematics II": { links: [["تفاضل وتكامل 2", "https://www.youtube.com/playlist?list=PLgCdlKQXBB7GeV7bidHONjDx_RrBFm62K", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PLMbEYA2uVLgc6ZQkmipNgCRThaE862NZi", true]] },
  "Programming II (C++)": { links: [["البرمجة الكائنية C++", "https://www.youtube.com/playlist?list=PLnzqK5HvcpwRUapI9yl1qwkdpS__UtqLd", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PL1DUmTEdeA6KLEvIO0NyrkT91BVle8BOU", true]] },
  "Microprocessors": { links: [["المعالج 8086 والأسمبلي", "https://www.youtube.com/playlist?list=PLi0-RQZxQ8Fmwopq43StX61igOvXbFMQv", true], ["لغة التجميع x86", "https://www.youtube.com/playlist?list=PLMm8EjqH1EFVodghdDWaAuHkHqj-nJ0bN", true]] },
  "Communication Skills": { links: [["كورس مهارات الاتصال (ساعة)", "https://www.youtube.com/watch?v=YI7kOlp2zEA", false], ["مهارات التواصل - الحلقة 1", "https://www.youtube.com/watch?v=9dLF71hOsg8", false]] },
  "Advanced Mathematics": { links: [["المعادلات التفاضلية العادية", "https://www.youtube.com/playlist?list=PLp1pnSnaaByKop5r1vuDkmHpzszdPomJQ", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PLJH4W-v2Ve4SeUkA8SCvQyIq9LjChXdIs", true]] },
  "Data Structures": { links: [["هياكل البيانات", "https://www.youtube.com/playlist?list=PLCInYL3l2AajqOUW_2SwjWeMwf4vL4RSp", true], ["هياكل البيانات C++", "https://www.youtube.com/playlist?list=PL1DUmTEdeA6JlommmGP5wicYLxX5PVCQt", true]] },
  "Database": { links: [["أساسيات قواعد البيانات", "https://www.youtube.com/playlist?list=PL37D52B7714788190", true], ["العملي SQL", "https://www.youtube.com/playlist?list=PL85D9FC9DFD6B9484", true]] },
  "Object-Oriented Programming I": { links: [["البرمجة الكائنية C++", "https://www.youtube.com/playlist?list=PLCInYL3l2Aaiq1oLvi9TlWtArJyAuCVow", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PLDQ11FgmbqQNq_cdsda-OLBZmS8F8vVVA", true]] },
  "Python": { links: [["Mastering Python - الزيرو", "https://www.youtube.com/playlist?list=PLDoPjvoNmBAyE_gei5d18qkfIe-Z8mocs", true]] },
  "Algorithms": { links: [["الخوارزميات كامل", "https://www.youtube.com/playlist?list=PLwCMLs3sjOY6KH-8c9F-lMWn-r02hyoV_", true], ["تصميم وتحليل الخوارزميات", "https://www.youtube.com/playlist?list=PLEBRPBUkZ4maAlTZw3eZFwfwIGXaln0in", true]] },
  "Numerical Analysis": { links: [["التحليل العددي", "https://www.youtube.com/playlist?list=PLR1008JE0ZLwreE8hj9H4fs5rJcfUqjdg", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PLjiyR6nPcbxyRhkr9CcTEhFZ9lgBlh5wL", true]] },
  "Object-Oriented Programming II": { links: [["OOP باستخدام C++", "https://www.youtube.com/playlist?list=PLMm8EjqH1EFXG_-EgmKb1gxW5S4XaQYaE", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PL0vtyWBHY2NVdm59YZTEEuXqVQZtUAgoD", true]] },
  "Theory of Computation": { links: [["نظرية الحوسبة - د. نذير غرايبة", "https://www.youtube.com/playlist?list=PLp-GLxmbWefBjGmepxK68eZex4ZE--PtV", true]] },
  "Compilers": { links: [["المترجمات - محاضرة", "https://www.youtube.com/watch?v=8rdpnMSpWKU", false], ["المترجمات - محاضرة ثانية", "https://www.youtube.com/watch?v=EoNMdjwKuB0", false], ["المترجمات - محاضرة ثالثة", "https://www.youtube.com/watch?v=h8UrcZOhpEE", false]] },
  "Computer Architecture": { links: [["تنظيم وبناء الحاسب", "https://www.youtube.com/playlist?list=PLMm8EjqH1EFVEVWSiBdCoBEJHffjHUScZ", true]] },
  "Computer Graphics": { links: [["مادة الرسم بالحاسوب", "https://www.youtube.com/playlist?list=PLIc-dINiSI4ALas1HZHQcikW72X7B8Slk", true], ["العملي بلغة C++", "https://www.youtube.com/playlist?list=PL-Zl29IOqurqBS5i5SxtrNIU59vYa7wm4", true]] },
  "Computer Networks": { links: [["كورس CCNA كامل", "https://www.youtube.com/playlist?list=PLZmPGUyBFvUrvoa-NYzcUWFpxoZR11id_", true], ["CCNA ببساطة", "https://www.youtube.com/playlist?list=PL8s4OGp06499sD76hhwURj6vKDPPMhxHD", true]] },
  "Mobile Applications Programming": { links: [["1. لغة Dart", "https://www.youtube.com/playlist?list=PLMDrOnfT8EAj6Yjdki9OCLSwqdBs4xhQz", true], ["2. Flutter", "https://www.youtube.com/playlist?list=PLMDrOnfT8EAhsiJwkzspHp_Ob6oRCHxv0", true]] },
  "Visual Programming": { links: [["كورس C# للمبتدئين", "https://www.youtube.com/playlist?list=PLX1bW_GeBRhCU9l7examhVrARmXHHRrLR", true]] },
  "Data Science": { links: [["علم البيانات", "https://www.youtube.com/playlist?list=PLYW0LRZ3ePo6IYDS2K5IhmuP5qY3dmI9e", true]] },
  "Game Programming": { links: [["Unity 2D", "https://www.youtube.com/playlist?list=PLltZRmsFXWnLp98IIM1CISQYWowq87YSp", true], ["Unity 3D", "https://www.youtube.com/playlist?list=PLltZRmsFXWnKk5F3_ltKWKq6lZLveotIF", true]] },
  "Multimedia": { links: [["الوسائط المتعددة", "https://www.youtube.com/playlist?list=PL60rTvwmJG00P-GMgwD5Xip9634fg6vc9", true]] },
  "Research Methodology": { links: [["مناهج البحث العلمي", "https://www.youtube.com/playlist?list=PL9fwy3NUQKwb0V06A2x-mfOo5xVzmvWu3", true], ["إعداد عناصر البحث", "https://www.youtube.com/playlist?list=PLC0PHBilpdSRLYV6zRgyfE-Bg3YEbAGkr", true]] },
  "Software Engineering": { links: [["هندسة البرمجيات", "https://www.youtube.com/playlist?list=PLSdxbt9aypHLpUEjVa96utjc_lcDndJ8K", true], ["أساسيات هندسة البرمجيات", "https://www.youtube.com/playlist?list=PLjOjILrTIBG3y3SXfYFLpGoQSzoLcCrmC", true]] },
  "Wireless Networks": { links: [["الاتصالات اللاسلكية", "https://www.youtube.com/playlist?list=PL3TPtpzrnSvu8KQ6ae3ZKSPlBGYgY7P2Y", true]] },
  "Artificial Intelligence": { links: [["مقدمة للذكاء الاصطناعي", "https://www.youtube.com/playlist?list=PLsnvpvHuTUbAZr0n65TgytBK6bHdT33A7", true]] },
  "Cyber Security": { links: [["أساسيات الأمن السيبراني", "https://www.youtube.com/playlist?list=PLX621demLUSYp7UfZmSi8VJDkkbp4Rv4v", true], ["دورة ثانية", "https://www.youtube.com/playlist?list=PLh2Jy0nKL_j1WZMzITHgUuzaadpSULlMm", true]] },
  "Digital Image Processing": { links: [["معالجة الصور", "https://www.youtube.com/playlist?list=PLPBnj6azlABbhxzgKfmwNFVXbq2UVEPtm", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PLdjSEWMJ0xJf1evGvm8YXF7whKdDQRsXw", true]] },
  "Internet of Things": { links: [["مقدمة إنترنت الأشياء", "https://www.youtube.com/watch?v=jzHfk3g_a0E", false], ["مقدمة ثانية", "https://www.youtube.com/watch?v=wWrfXaGDs9o", false], ["البرمجة في IoT", "https://www.youtube.com/watch?v=nvIM7oZ2S5g", false]] },
  "Operating Systems": { links: [["نظم التشغيل", "https://www.youtube.com/playlist?list=PLMm8EjqH1EFV-jECqtMxeVMDoVkV_kJDY", true], ["شرح ثاني", "https://www.youtube.com/playlist?list=PLxIvc-MGOs6ib0oK1z9C46DeKd9rRcSMY", true]] },
  "Cryptography": { links: [["التشفير", "https://www.youtube.com/playlist?list=PLwtm1V1kw2uD4LbO44JBTx0Z7D-L7dvtU", true], ["أمن المعلومات والتشفير", "https://www.youtube.com/playlist?list=PLd2pEan0ZG_Y1lTa4mXV1y0h-iJjINrqX", true]] },
  "Information Retrieval": { links: [["مقدمة لاسترجاع المعلومات", "https://www.youtube.com/watch?v=zNvSbYfn78E", false], ["المحاضرة 1", "https://www.youtube.com/watch?v=44XmuZgGgzI", false]] },
  "Machine Learning": { links: [["1. مقدمة تعلم الآلة", "https://www.youtube.com/playlist?list=PL6-3IRz2XF5Vf1RAHyBo4tRzT8lEavPhR", true], ["2. التوقع", "https://www.youtube.com/playlist?list=PL6-3IRz2XF5UJE2PbY7UU4SHi7UpV1mXo", true]] },
  "Web Development": { links: [["1. HTML5", "https://www.youtube.com/playlist?list=PLzCpl3aBwaY76fLdWZt7T8FfVHpvu0zOm", true], ["2. CSS3", "https://www.youtube.com/playlist?list=PLzCpl3aBwaY7e-LGHKT1LUrQOBZheSQLh", true]] },
  "Arabic Language I": { links: [] },
  "Arabic Language II": { links: [] },
  "Crimes of the Defunct Ba'ath Party": { links: [] },
};
