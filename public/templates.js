/* قالب‌های آماده‌ی سایت.
   هر قالب دو بخش دارد: «preset» (رنگ‌ها، گوشه‌ها، شیشه‌ای بودن و...) که با انتخاب قالب در فرم تنظیمات پر می‌شود،
   و «ساختار» (چیدمان لیست/شبکه/بنتو و ...) که با ویژگی data-template در templates.css اعمال می‌شود. */
(function () {
  var D = { theme: 'dark', primary: '#7c5cff', secondary: '#19b7a5', background: '#0b1020', surface: '#131b2e', text: '#f3f5fb', muted: '#a2acc2',
            radius: 20, blur: 16, glass: true, cardStyle: 'glass', shadow: 'medium', density: 'comfortable', motion: true };
  function P(o) { var r = {}, k; for (k in D) r[k] = D[k]; for (k in o) r[k] = o[k]; return r; }
  var LIST = [
    { key: 'classic', name: 'کلاسیک شیشه‌ای', emoji: '🔮', layout: 'grid', fx: 'glass', tags: 'تاریک · شیشه‌ای · شبکه‌ای',
      desc: 'همان ظاهر پیش‌فرض: کارت‌های شیشه‌ای با درخشش ملایم روی زمینه‌ی تیره.', preset: P({}) },
    { key: 'appstore', name: 'اپ‌استور', emoji: '🍎', layout: 'list', fx: 'flat', tags: 'روشن · لیستی · تمیز',
      desc: 'سبک فروشگاه‌های اپلیکیشن: لیست مرتب، آیکون گرد بزرگ و دکمه‌ی «دریافت» کپسولی.',
      preset: P({ theme: 'light', primary: '#0a84ff', secondary: '#34c759', background: '#f5f5f7', surface: '#ffffff', text: '#1d1d1f', muted: '#6e6e73', radius: 22, blur: 20, glass: false, cardStyle: 'solid', shadow: 'none' }) },
    { key: 'material', name: 'متریال (گوگل‌پلی)', emoji: '🟣', layout: 'grid', fx: 'elev', tags: 'روشن · کارت‌های برجسته',
      desc: 'کارت‌های گرد با سایه‌ی ملایم، رنگ‌های ملایم بنفش و دکمه‌های «تونال» به سبک Material.',
      preset: P({ theme: 'light', primary: '#6750a4', secondary: '#7d5260', background: '#fef7ff', surface: '#f3edf7', text: '#1d1b20', muted: '#49454f', radius: 28, blur: 16, glass: false, cardStyle: 'solid', shadow: 'soft' }) },
    { key: 'bento', name: 'بنتو', emoji: '🍱', layout: 'bento', fx: 'tiles', tags: 'تاریک · کاشی‌های نامتقارن',
      desc: 'چیدمان کاشی‌ای مدرن؛ اولین فایل بزرگ‌تر و برجسته نمایش داده می‌شود و بقیه در کاشی‌های رنگی.',
      preset: P({ theme: 'dark', primary: '#6c5ce7', secondary: '#00cec9', background: '#0d0f14', surface: '#171a22', text: '#f2f4f8', muted: '#9aa3b2', radius: 26, blur: 12, glass: false, cardStyle: 'solid', shadow: 'none' }) },
    { key: 'neon', name: 'نئون سایبر', emoji: '⚡', layout: 'grid', fx: 'neon', tags: 'خیلی تیره · درخشان',
      desc: 'زمینه‌ی تقریباً مشکی با خطوط شبکه، کادرهای نئونی درخشان و دکمه‌های توخالی.',
      preset: P({ theme: 'dark', primary: '#00f0ff', secondary: '#ff2bd6', background: '#05060f', surface: '#0b0d1c', text: '#e8f7ff', muted: '#7f8bb3', radius: 12, blur: 8, glass: false, cardStyle: 'outline', shadow: 'none' }) },
    { key: 'aurora', name: 'شفق قطبی', emoji: '🌌', layout: 'grid', fx: 'aurora', tags: 'تاریک · گرادیان متحرک · شیشه‌ای',
      desc: 'پس‌زمینه‌ی شفق رنگارنگ و متحرک پشت کارت‌های شیشه‌ای، با عنوان گرادیانی.',
      preset: P({ theme: 'dark', primary: '#8b5cf6', secondary: '#22d3ee', background: '#060816', surface: '#0e1230', text: '#f4f6ff', muted: '#a7b0d6', radius: 28, blur: 20, glass: true, cardStyle: 'glass', shadow: 'medium' }) },
    { key: 'minimal', name: 'مینیمال سفید', emoji: '▫️', layout: 'list', fx: 'line', tags: 'روشن · خطی · ساده',
      desc: 'سفید و سیاه با خطوط نازک و تایپوگرافی درشت؛ بدون سایه و گرادیان.',
      preset: P({ theme: 'light', primary: '#111111', secondary: '#6b7280', background: '#ffffff', surface: '#ffffff', text: '#111111', muted: '#6b7280', radius: 8, blur: 0, glass: false, cardStyle: 'outline', shadow: 'none' }) },
    { key: 'brutal', name: 'نئوبروتالیسم', emoji: '🟨', layout: 'grid', fx: 'brutal', tags: 'روشن · حاشیه‌ی ضخیم · رنگارنگ',
      desc: 'حاشیه‌های ضخیم مشکی، سایه‌ی سخت و رنگ‌های تخت و شاد؛ بازیگوش و متفاوت.',
      preset: P({ theme: 'light', primary: '#ff4d8d', secondary: '#ffd60a', background: '#fff8e1', surface: '#ffffff', text: '#111111', muted: '#4b4b4b', radius: 12, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'sabz', name: 'مارکت سبز', emoji: '🟢', layout: 'list', fx: 'flat', tags: 'روشن · لیستی',
      desc: 'لیست مرتب و خلوت با دکمه‌ی نصب سبز، به سبک مارکت‌های ایرانی.',
      preset: P({ theme: 'light', primary: '#0e9f6e', secondary: '#34d399', background: '#f6f8f7', surface: '#ffffff', text: '#17211d', muted: '#66756e', radius: 16, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) },
    { key: 'abi', name: 'مارکت آبی', emoji: '🔵', layout: 'grid', fx: 'elev', tags: 'روشن · کارت‌های فشرده',
      desc: 'کارت‌های سفید و جمع‌وجور وسط‌چین؛ مناسب وقتی فایل زیاد داری.',
      preset: P({ theme: 'light', primary: '#1769e0', secondary: '#12b5cb', background: '#eef3fa', surface: '#ffffff', text: '#15223a', muted: '#5f6d85', radius: 18, blur: 0, glass: false, cardStyle: 'solid', shadow: 'soft' }) },
    { key: 'firoozeh', name: 'فیروزه و طلا', emoji: '💠', layout: 'grid', fx: 'elev', tags: 'تاریک · شیک',
      desc: 'سرمه‌ای عمیق با فیروزه‌ای و خط طلایی، با حال‌وهوای کاشی ایرانی.',
      preset: P({ theme: 'dark', primary: '#14a7a0', secondary: '#d4ae62', background: '#071a2b', surface: '#0e263b', text: '#f4efe3', muted: '#9db0bd', radius: 22, blur: 0, glass: false, cardStyle: 'solid', shadow: 'medium' }) },
    { key: 'vitrin', name: 'ویترین ورقی', emoji: '🎞', layout: 'grid', fx: 'elev', tags: 'پوستری · ورق‌زدن افقی',
      desc: 'هر فایل یک پوستر بزرگ است و با کشیدن به چپ و راست ورق می‌خورد.',
      preset: P({ theme: 'dark', primary: '#ff5a36', secondary: '#ffc145', background: '#120b1f', surface: '#24173d', text: '#fff6ec', muted: '#b9a9cf', radius: 32, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'roznameh', name: 'روزنامه', emoji: '📰', layout: 'list', fx: 'line', tags: 'کاغذی · ستونی',
      desc: 'صفحه‌ی اول روزنامه: سرتیتر درشت، ستون‌ها و خط‌های جداکننده.',
      preset: P({ theme: 'light', primary: '#a3171d', secondary: '#1c1a17', background: '#f1ead8', surface: '#f1ead8', text: '#1c1a17', muted: '#5d574b', radius: 8, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'terminal', name: 'ترمینال', emoji: '💻', layout: 'list', fx: 'neon', tags: 'هکری · خط فرمان',
      desc: 'صفحه‌ی سیاه با متن سبز و فهرستی شبیه خط فرمان.',
      preset: P({ theme: 'dark', primary: '#39ff88', secondary: '#e5ff5c', background: '#030a05', surface: '#06130a', text: '#b8ffd0', muted: '#5fa878', radius: 8, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'gooshi', name: 'صفحه‌ی گوشی', emoji: '📱', layout: 'grid', fx: 'flat', tags: 'آیکونی · خیلی خلوت',
      desc: 'فایل‌ها مثل آیکون‌های صفحه‌ی اصلی گوشی کنار هم می‌نشینند.',
      preset: P({ theme: 'dark', primary: '#5b8cff', secondary: '#ff7ac8', background: '#1b2350', surface: '#263066', text: '#ffffff', muted: '#c3c9ee', radius: 22, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'timeline', name: 'خط زمان', emoji: '🧭', layout: 'list', fx: 'line', tags: 'تازه‌ها · عمودی',
      desc: 'فایل‌ها روی یک خط عمودی، چپ و راست هم چیده می‌شوند.',
      preset: P({ theme: 'light', primary: '#e2571e', secondary: '#1f7a8c', background: '#fbf7f2', surface: '#ffffff', text: '#22201d', muted: '#756d64', radius: 16, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'belit', name: 'بلیت سینما', emoji: '🎟', layout: 'list', fx: 'brutal', tags: 'بلیت · رنگ گرم',
      desc: 'هر فایل یک بلیت است با خط پرفراژ و دکمه در ته‌بلیت.',
      preset: P({ theme: 'dark', primary: '#e63946', secondary: '#ffd166', background: '#2b0a12', surface: '#fff1d6', text: '#2b0a12', muted: '#7a4a4a', radius: 16, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'dotikke', name: 'دو ستونه', emoji: '🪟', layout: 'grid', fx: 'flat', tags: 'ستون کناری · دسکتاپ',
      desc: 'عنوان و لوگو در یک ستون ثابت کنار صفحه و فایل‌ها در ستون دیگر.',
      preset: P({ theme: 'light', primary: '#4332d8', secondary: '#ff8a3d', background: '#eeecfb', surface: '#ffffff', text: '#191538', muted: '#5e5986', radius: 18, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'jadval', name: 'داشبورد ریلی', emoji: '🗂', layout: 'list', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: داشبورد ریلی.',
      preset: P({ theme: 'light', primary: '#2563eb', secondary: '#0ea5e9', background: '#eef1f6', surface: '#ffffff', text: '#0f172a', muted: '#64748b', radius: 8, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'sass', name: 'موج گرادیان', emoji: '🚀', layout: 'grid', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: موج گرادیان.',
      preset: P({ theme: 'light', primary: '#7c3aed', secondary: '#ec4899', background: '#fdf4ff', surface: '#ffffff', text: '#2e1065', muted: '#7e6a9c', radius: 14, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'vizhe', name: 'بلوک‌های رنگی', emoji: '⭐', layout: 'grid', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: بلوک‌های رنگی.',
      preset: P({ theme: 'light', primary: '#111111', secondary: '#ffde00', background: '#ffde00', surface: '#ffffff', text: '#111111', muted: '#333333', radius: 20, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'sherkat', name: 'نقشه‌ی مهندسی', emoji: '🏢', layout: 'grid', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: نقشه‌ی مهندسی.',
      preset: P({ theme: 'dark', primary: '#ffffff', secondary: '#7dd3fc', background: '#0b4a8f', surface: '#0b4a8f', text: '#ffffff', muted: '#bfdbfe', radius: 6, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'lux', name: 'گالری طاقی', emoji: '👑', layout: 'grid', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: گالری طاقی.',
      preset: P({ theme: 'dark', primary: '#d6b36a', secondary: '#f1e0b0', background: '#14100d', surface: '#1f1914', text: '#f5ead6', muted: '#a8987c', radius: 2, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'narm', name: 'حباب آب‌نباتی', emoji: '☁', layout: 'grid', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: حباب آب‌نباتی.',
      preset: P({ theme: 'light', primary: '#ff5c8a', secondary: '#38d6c4', background: '#fff0f5', surface: '#ffffff', text: '#4a1630', muted: '#94607a', radius: 30, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'swiss', name: 'سوئیسی قرمز', emoji: '🔢', layout: 'grid', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: سوئیسی قرمز.',
      preset: P({ theme: 'light', primary: '#e10600', secondary: '#111111', background: '#ffffff', surface: '#ffffff', text: '#111111', muted: '#555555', radius: 0, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'anbuh', name: 'دسکتاپ نوستالژی', emoji: '🧱', layout: 'grid', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: دسکتاپ نوستالژی.',
      preset: P({ theme: 'light', primary: '#000080', secondary: '#008080', background: '#008080', surface: '#c0c0c0', text: '#111111', muted: '#333333', radius: 10, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'navar', name: 'تخته‌ی یادداشت', emoji: '🎨', layout: 'grid', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: تخته‌ی یادداشت.',
      preset: P({ theme: 'light', primary: '#1d4ed8', secondary: '#dc2626', background: '#f6f1e4', surface: '#fff59d', text: '#1f2937', muted: '#57534e', radius: 18, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'majale', name: 'سینمای تاریک', emoji: '📖', layout: 'list', fx: 'elev', tags: 'حرفه‌ای',
      desc: 'طراحی مستقل: سینمای تاریک.',
      preset: P({ theme: 'dark', primary: '#e50914', secondary: '#f5c518', background: '#000000', surface: '#141414', text: '#ffffff', muted: '#a3a3a3', radius: 4, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'yakhi', name: 'شیشه‌ی یخی', emoji: '🧊', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'light', primary: '#0284c7', secondary: '#6366f1', background: '#e6f4fb', surface: '#ffffff', text: '#0c2a3d', muted: '#51707f', radius: 24, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ghoroob', name: 'غروب', emoji: '🌇', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'dark', primary: '#f97316', secondary: '#db2777', background: '#1c0f1f', surface: '#2b1830', text: '#fff3ea', muted: '#c8a8bd', radius: 22, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'jangal', name: 'جنگل', emoji: '🌿', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'dark', primary: '#34d399', secondary: '#a3e635', background: '#07140f', surface: '#0f231a', text: '#ecfdf3', muted: '#94b8a5', radius: 18, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'yas', name: 'یاس بنفش', emoji: '🪻', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'light', primary: '#7c3aed', secondary: '#c084fc', background: '#f6f2ff', surface: '#ffffff', text: '#261a45', muted: '#6f648c', radius: 26, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'sadaf', name: 'صدف کرم', emoji: '🐚', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'light', primary: '#b45309', secondary: '#d97706', background: '#faf6ef', surface: '#fffdf9', text: '#33261a', muted: '#7c6a58', radius: 14, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'oghianoos', name: 'اقیانوس', emoji: '🌊', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'dark', primary: '#06b6d4', secondary: '#3b82f6', background: '#041526', surface: '#0a2540', text: '#e6f6ff', muted: '#8fb3cc', radius: 20, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'anar', name: 'انار', emoji: '❤️', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'light', primary: '#be123c', secondary: '#f43f5e', background: '#fff5f5', surface: '#ffffff', text: '#3b0d18', muted: '#8a5a64', radius: 20, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'zoghal', name: 'زغالی مینیمال', emoji: '🖤', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'dark', primary: '#e5e7eb', secondary: '#9ca3af', background: '#111214', surface: '#1a1c1f', text: '#f9fafb', muted: '#9ca3af', radius: 10, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'nana', name: 'نعنایی', emoji: '🍃', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'light', primary: '#0d9488', secondary: '#14b8a6', background: '#effcf9', surface: '#ffffff', text: '#0f2e2a', muted: '#557a74', radius: 30, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'shab', name: 'شب پرستاره', emoji: '✨', layout: 'grid', fx: 'elev', tags: 'موبایل و دسکتاپ',
      desc: 'واکنش‌گرا و مرتب.',
      preset: P({ theme: 'dark', primary: '#818cf8', secondary: '#f0abfc', background: '#0a0a1f', surface: '#15153a', text: '#eef0ff', muted: '#9da1cf', radius: 22, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'br-grid', name: 'بروتال شبکه‌ای', emoji: '🟨', layout: 'grid', fx: 'elev', tags: 'بروتال · روشن',
      desc: 'سبک بروتال با چیدمان شبکه‌ای.',
      preset: P({ theme: 'light', primary: '#ff3d00', secondary: '#2962ff', background: '#fff8d6', surface: '#ffffff', text: '#111111', muted: '#444444', radius: 0, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'br-row', name: 'بروتال ردیفی', emoji: '🟨', layout: 'list', fx: 'elev', tags: 'بروتال · روشن',
      desc: 'سبک بروتال با چیدمان ردیفی.',
      preset: P({ theme: 'light', primary: '#ff3d00', secondary: '#2962ff', background: '#fff8d6', surface: '#ffffff', text: '#111111', muted: '#444444', radius: 0, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'br-slide', name: 'بروتال ورقی', emoji: '🟨', layout: 'grid', fx: 'elev', tags: 'بروتال · روشن',
      desc: 'سبک بروتال با چیدمان ورقی.',
      preset: P({ theme: 'light', primary: '#ff3d00', secondary: '#2962ff', background: '#fff8d6', surface: '#ffffff', text: '#111111', muted: '#444444', radius: 0, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'br-mason', name: 'بروتال آبشاری', emoji: '🟨', layout: 'grid', fx: 'elev', tags: 'بروتال · روشن',
      desc: 'سبک بروتال با چیدمان آبشاری.',
      preset: P({ theme: 'light', primary: '#ff3d00', secondary: '#2962ff', background: '#fff8d6', surface: '#ffffff', text: '#111111', muted: '#444444', radius: 0, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'br-star', name: 'بروتال ویژه‌دار', emoji: '🟨', layout: 'grid', fx: 'elev', tags: 'بروتال · روشن',
      desc: 'سبک بروتال با چیدمان ویژه‌دار.',
      preset: P({ theme: 'light', primary: '#ff3d00', secondary: '#2962ff', background: '#fff8d6', surface: '#ffffff', text: '#111111', muted: '#444444', radius: 0, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'br-zig', name: 'بروتال زیگزاگ', emoji: '🟨', layout: 'list', fx: 'elev', tags: 'بروتال · روشن',
      desc: 'سبک بروتال با چیدمان زیگزاگ.',
      preset: P({ theme: 'light', primary: '#ff3d00', secondary: '#2962ff', background: '#fff8d6', surface: '#ffffff', text: '#111111', muted: '#444444', radius: 0, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'br-tile', name: 'بروتال کاشی آیکون', emoji: '🟨', layout: 'grid', fx: 'elev', tags: 'بروتال · روشن',
      desc: 'سبک بروتال با چیدمان کاشی آیکون.',
      preset: P({ theme: 'light', primary: '#ff3d00', secondary: '#2962ff', background: '#fff8d6', surface: '#ffffff', text: '#111111', muted: '#444444', radius: 0, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'br-side', name: 'بروتال ستون کناری', emoji: '🟨', layout: 'grid', fx: 'elev', tags: 'بروتال · روشن',
      desc: 'سبک بروتال با چیدمان ستون کناری.',
      preset: P({ theme: 'light', primary: '#ff3d00', secondary: '#2962ff', background: '#fff8d6', surface: '#ffffff', text: '#111111', muted: '#444444', radius: 0, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ne-grid', name: 'نئون شیشه‌ای شبکه‌ای', emoji: '🟣', layout: 'grid', fx: 'elev', tags: 'نئون شیشه‌ای · تاریک',
      desc: 'سبک نئون شیشه‌ای با چیدمان شبکه‌ای.',
      preset: P({ theme: 'dark', primary: '#d946ef', secondary: '#22d3ee', background: '#090316', surface: '#170b2e', text: '#f8f0ff', muted: '#b7a3d6', radius: 26, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ne-row', name: 'نئون شیشه‌ای ردیفی', emoji: '🟣', layout: 'list', fx: 'elev', tags: 'نئون شیشه‌ای · تاریک',
      desc: 'سبک نئون شیشه‌ای با چیدمان ردیفی.',
      preset: P({ theme: 'dark', primary: '#d946ef', secondary: '#22d3ee', background: '#090316', surface: '#170b2e', text: '#f8f0ff', muted: '#b7a3d6', radius: 26, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ne-slide', name: 'نئون شیشه‌ای ورقی', emoji: '🟣', layout: 'grid', fx: 'elev', tags: 'نئون شیشه‌ای · تاریک',
      desc: 'سبک نئون شیشه‌ای با چیدمان ورقی.',
      preset: P({ theme: 'dark', primary: '#d946ef', secondary: '#22d3ee', background: '#090316', surface: '#170b2e', text: '#f8f0ff', muted: '#b7a3d6', radius: 26, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ne-mason', name: 'نئون شیشه‌ای آبشاری', emoji: '🟣', layout: 'grid', fx: 'elev', tags: 'نئون شیشه‌ای · تاریک',
      desc: 'سبک نئون شیشه‌ای با چیدمان آبشاری.',
      preset: P({ theme: 'dark', primary: '#d946ef', secondary: '#22d3ee', background: '#090316', surface: '#170b2e', text: '#f8f0ff', muted: '#b7a3d6', radius: 26, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ne-star', name: 'نئون شیشه‌ای ویژه‌دار', emoji: '🟣', layout: 'grid', fx: 'elev', tags: 'نئون شیشه‌ای · تاریک',
      desc: 'سبک نئون شیشه‌ای با چیدمان ویژه‌دار.',
      preset: P({ theme: 'dark', primary: '#d946ef', secondary: '#22d3ee', background: '#090316', surface: '#170b2e', text: '#f8f0ff', muted: '#b7a3d6', radius: 26, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ne-zig', name: 'نئون شیشه‌ای زیگزاگ', emoji: '🟣', layout: 'list', fx: 'elev', tags: 'نئون شیشه‌ای · تاریک',
      desc: 'سبک نئون شیشه‌ای با چیدمان زیگزاگ.',
      preset: P({ theme: 'dark', primary: '#d946ef', secondary: '#22d3ee', background: '#090316', surface: '#170b2e', text: '#f8f0ff', muted: '#b7a3d6', radius: 26, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ne-tile', name: 'نئون شیشه‌ای کاشی آیکون', emoji: '🟣', layout: 'grid', fx: 'elev', tags: 'نئون شیشه‌ای · تاریک',
      desc: 'سبک نئون شیشه‌ای با چیدمان کاشی آیکون.',
      preset: P({ theme: 'dark', primary: '#d946ef', secondary: '#22d3ee', background: '#090316', surface: '#170b2e', text: '#f8f0ff', muted: '#b7a3d6', radius: 26, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ne-side', name: 'نئون شیشه‌ای ستون کناری', emoji: '🟣', layout: 'grid', fx: 'elev', tags: 'نئون شیشه‌ای · تاریک',
      desc: 'سبک نئون شیشه‌ای با چیدمان ستون کناری.',
      preset: P({ theme: 'dark', primary: '#d946ef', secondary: '#22d3ee', background: '#090316', surface: '#170b2e', text: '#f8f0ff', muted: '#b7a3d6', radius: 26, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ka-grid', name: 'کاغذ قدیمی شبکه‌ای', emoji: '📜', layout: 'grid', fx: 'elev', tags: 'کاغذ قدیمی · روشن',
      desc: 'سبک کاغذ قدیمی با چیدمان شبکه‌ای.',
      preset: P({ theme: 'light', primary: '#8a3b12', secondary: '#3f6212', background: '#efe3c6', surface: '#f8efd9', text: '#2d2013', muted: '#6d5a42', radius: 4, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ka-row', name: 'کاغذ قدیمی ردیفی', emoji: '📜', layout: 'list', fx: 'elev', tags: 'کاغذ قدیمی · روشن',
      desc: 'سبک کاغذ قدیمی با چیدمان ردیفی.',
      preset: P({ theme: 'light', primary: '#8a3b12', secondary: '#3f6212', background: '#efe3c6', surface: '#f8efd9', text: '#2d2013', muted: '#6d5a42', radius: 4, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ka-slide', name: 'کاغذ قدیمی ورقی', emoji: '📜', layout: 'grid', fx: 'elev', tags: 'کاغذ قدیمی · روشن',
      desc: 'سبک کاغذ قدیمی با چیدمان ورقی.',
      preset: P({ theme: 'light', primary: '#8a3b12', secondary: '#3f6212', background: '#efe3c6', surface: '#f8efd9', text: '#2d2013', muted: '#6d5a42', radius: 4, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ka-mason', name: 'کاغذ قدیمی آبشاری', emoji: '📜', layout: 'grid', fx: 'elev', tags: 'کاغذ قدیمی · روشن',
      desc: 'سبک کاغذ قدیمی با چیدمان آبشاری.',
      preset: P({ theme: 'light', primary: '#8a3b12', secondary: '#3f6212', background: '#efe3c6', surface: '#f8efd9', text: '#2d2013', muted: '#6d5a42', radius: 4, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ka-star', name: 'کاغذ قدیمی ویژه‌دار', emoji: '📜', layout: 'grid', fx: 'elev', tags: 'کاغذ قدیمی · روشن',
      desc: 'سبک کاغذ قدیمی با چیدمان ویژه‌دار.',
      preset: P({ theme: 'light', primary: '#8a3b12', secondary: '#3f6212', background: '#efe3c6', surface: '#f8efd9', text: '#2d2013', muted: '#6d5a42', radius: 4, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ka-zig', name: 'کاغذ قدیمی زیگزاگ', emoji: '📜', layout: 'list', fx: 'elev', tags: 'کاغذ قدیمی · روشن',
      desc: 'سبک کاغذ قدیمی با چیدمان زیگزاگ.',
      preset: P({ theme: 'light', primary: '#8a3b12', secondary: '#3f6212', background: '#efe3c6', surface: '#f8efd9', text: '#2d2013', muted: '#6d5a42', radius: 4, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ka-tile', name: 'کاغذ قدیمی کاشی آیکون', emoji: '📜', layout: 'grid', fx: 'elev', tags: 'کاغذ قدیمی · روشن',
      desc: 'سبک کاغذ قدیمی با چیدمان کاشی آیکون.',
      preset: P({ theme: 'light', primary: '#8a3b12', secondary: '#3f6212', background: '#efe3c6', surface: '#f8efd9', text: '#2d2013', muted: '#6d5a42', radius: 4, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'ka-side', name: 'کاغذ قدیمی ستون کناری', emoji: '📜', layout: 'grid', fx: 'elev', tags: 'کاغذ قدیمی · روشن',
      desc: 'سبک کاغذ قدیمی با چیدمان ستون کناری.',
      preset: P({ theme: 'light', primary: '#8a3b12', secondary: '#3f6212', background: '#efe3c6', surface: '#f8efd9', text: '#2d2013', muted: '#6d5a42', radius: 4, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'tr-grid', name: 'ترمینال رترو شبکه‌ای', emoji: '🟢', layout: 'grid', fx: 'elev', tags: 'ترمینال رترو · تاریک',
      desc: 'سبک ترمینال رترو با چیدمان شبکه‌ای.',
      preset: P({ theme: 'dark', primary: '#4ade80', secondary: '#facc15', background: '#020b05', surface: '#04140a', text: '#c9ffd9', muted: '#6fb287', radius: 2, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'tr-row', name: 'ترمینال رترو ردیفی', emoji: '🟢', layout: 'list', fx: 'elev', tags: 'ترمینال رترو · تاریک',
      desc: 'سبک ترمینال رترو با چیدمان ردیفی.',
      preset: P({ theme: 'dark', primary: '#4ade80', secondary: '#facc15', background: '#020b05', surface: '#04140a', text: '#c9ffd9', muted: '#6fb287', radius: 2, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'tr-slide', name: 'ترمینال رترو ورقی', emoji: '🟢', layout: 'grid', fx: 'elev', tags: 'ترمینال رترو · تاریک',
      desc: 'سبک ترمینال رترو با چیدمان ورقی.',
      preset: P({ theme: 'dark', primary: '#4ade80', secondary: '#facc15', background: '#020b05', surface: '#04140a', text: '#c9ffd9', muted: '#6fb287', radius: 2, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'tr-mason', name: 'ترمینال رترو آبشاری', emoji: '🟢', layout: 'grid', fx: 'elev', tags: 'ترمینال رترو · تاریک',
      desc: 'سبک ترمینال رترو با چیدمان آبشاری.',
      preset: P({ theme: 'dark', primary: '#4ade80', secondary: '#facc15', background: '#020b05', surface: '#04140a', text: '#c9ffd9', muted: '#6fb287', radius: 2, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'tr-star', name: 'ترمینال رترو ویژه‌دار', emoji: '🟢', layout: 'grid', fx: 'elev', tags: 'ترمینال رترو · تاریک',
      desc: 'سبک ترمینال رترو با چیدمان ویژه‌دار.',
      preset: P({ theme: 'dark', primary: '#4ade80', secondary: '#facc15', background: '#020b05', surface: '#04140a', text: '#c9ffd9', muted: '#6fb287', radius: 2, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'tr-zig', name: 'ترمینال رترو زیگزاگ', emoji: '🟢', layout: 'list', fx: 'elev', tags: 'ترمینال رترو · تاریک',
      desc: 'سبک ترمینال رترو با چیدمان زیگزاگ.',
      preset: P({ theme: 'dark', primary: '#4ade80', secondary: '#facc15', background: '#020b05', surface: '#04140a', text: '#c9ffd9', muted: '#6fb287', radius: 2, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'tr-tile', name: 'ترمینال رترو کاشی آیکون', emoji: '🟢', layout: 'grid', fx: 'elev', tags: 'ترمینال رترو · تاریک',
      desc: 'سبک ترمینال رترو با چیدمان کاشی آیکون.',
      preset: P({ theme: 'dark', primary: '#4ade80', secondary: '#facc15', background: '#020b05', surface: '#04140a', text: '#c9ffd9', muted: '#6fb287', radius: 2, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'tr-side', name: 'ترمینال رترو ستون کناری', emoji: '🟢', layout: 'grid', fx: 'elev', tags: 'ترمینال رترو · تاریک',
      desc: 'سبک ترمینال رترو با چیدمان ستون کناری.',
      preset: P({ theme: 'dark', primary: '#4ade80', secondary: '#facc15', background: '#020b05', surface: '#04140a', text: '#c9ffd9', muted: '#6fb287', radius: 2, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'kh-grid', name: 'خمیری پاستلی شبکه‌ای', emoji: '🍡', layout: 'grid', fx: 'elev', tags: 'خمیری پاستلی · روشن',
      desc: 'سبک خمیری پاستلی با چیدمان شبکه‌ای.',
      preset: P({ theme: 'light', primary: '#f472b6', secondary: '#818cf8', background: '#fdeef6', surface: '#ffffff', text: '#43264f', muted: '#8b6d97', radius: 38, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'kh-row', name: 'خمیری پاستلی ردیفی', emoji: '🍡', layout: 'list', fx: 'elev', tags: 'خمیری پاستلی · روشن',
      desc: 'سبک خمیری پاستلی با چیدمان ردیفی.',
      preset: P({ theme: 'light', primary: '#f472b6', secondary: '#818cf8', background: '#fdeef6', surface: '#ffffff', text: '#43264f', muted: '#8b6d97', radius: 38, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'kh-slide', name: 'خمیری پاستلی ورقی', emoji: '🍡', layout: 'grid', fx: 'elev', tags: 'خمیری پاستلی · روشن',
      desc: 'سبک خمیری پاستلی با چیدمان ورقی.',
      preset: P({ theme: 'light', primary: '#f472b6', secondary: '#818cf8', background: '#fdeef6', surface: '#ffffff', text: '#43264f', muted: '#8b6d97', radius: 38, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'kh-mason', name: 'خمیری پاستلی آبشاری', emoji: '🍡', layout: 'grid', fx: 'elev', tags: 'خمیری پاستلی · روشن',
      desc: 'سبک خمیری پاستلی با چیدمان آبشاری.',
      preset: P({ theme: 'light', primary: '#f472b6', secondary: '#818cf8', background: '#fdeef6', surface: '#ffffff', text: '#43264f', muted: '#8b6d97', radius: 38, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'kh-star', name: 'خمیری پاستلی ویژه‌دار', emoji: '🍡', layout: 'grid', fx: 'elev', tags: 'خمیری پاستلی · روشن',
      desc: 'سبک خمیری پاستلی با چیدمان ویژه‌دار.',
      preset: P({ theme: 'light', primary: '#f472b6', secondary: '#818cf8', background: '#fdeef6', surface: '#ffffff', text: '#43264f', muted: '#8b6d97', radius: 38, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'kh-zig', name: 'خمیری پاستلی زیگزاگ', emoji: '🍡', layout: 'list', fx: 'elev', tags: 'خمیری پاستلی · روشن',
      desc: 'سبک خمیری پاستلی با چیدمان زیگزاگ.',
      preset: P({ theme: 'light', primary: '#f472b6', secondary: '#818cf8', background: '#fdeef6', surface: '#ffffff', text: '#43264f', muted: '#8b6d97', radius: 38, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'kh-tile', name: 'خمیری پاستلی کاشی آیکون', emoji: '🍡', layout: 'grid', fx: 'elev', tags: 'خمیری پاستلی · روشن',
      desc: 'سبک خمیری پاستلی با چیدمان کاشی آیکون.',
      preset: P({ theme: 'light', primary: '#f472b6', secondary: '#818cf8', background: '#fdeef6', surface: '#ffffff', text: '#43264f', muted: '#8b6d97', radius: 38, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
    ,{ key: 'kh-side', name: 'خمیری پاستلی ستون کناری', emoji: '🍡', layout: 'grid', fx: 'elev', tags: 'خمیری پاستلی · روشن',
      desc: 'سبک خمیری پاستلی با چیدمان ستون کناری.',
      preset: P({ theme: 'light', primary: '#f472b6', secondary: '#818cf8', background: '#fdeef6', surface: '#ffffff', text: '#43264f', muted: '#8b6d97', radius: 38, blur: 0, glass: false, cardStyle: 'solid', shadow: 'none' }) }
  ];
  var MAP = {}; LIST.forEach(function (t) { MAP[t.key] = t; });
  window.SiteTemplates = { list: LIST, get: function (k) { return MAP[k] || null; }, keys: LIST.map(function (t) { return t.key; }) };
})();
