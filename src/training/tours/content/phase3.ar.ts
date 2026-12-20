// Arabic wording for the Create case and Entity Profile walkthroughs. CLM labels stay in English.
import type { TourContent } from '../i18n';

export const AR_PHASE3: TourContent = {
  'create-case': {
    title: 'إنشاء كيس يدوياً',
    summary: 'افتح كيس Due Diligence لشركة مسجّلة بنفسك، وشوف فحص التكرار، واعرف وين تلقى الكيس الجديد.',
    steps: {
      button: {
        title: 'Create case',
        body: 'يقدر فريق العمليات يفتح كيس Due Diligence بدون ما ينتظر المقترض يكمّل التسجيل — مثلاً لما يحيل فريق المبيعات شركة. النوع الوحيد اللي ينشأ يدوياً هو Due Diligence.',
        action: 'اضغط Create case.',
      },
      entity: {
        title: 'اختر المنشأة',
        body: 'ابحث باسم المنشأة أو رقمها أو السجل التجاري. لازم تكون الشركة مسجّلة في منافع.',
        action: 'افتح Entity وابحث عن "Suhool" واختر Suhool Foods.',
      },
      check: {
        title: 'فحص التكرار',
        body: 'يتحقق CLM من وجود كيس Due Diligence سابق. الشركة لها كيس DD واحد فقط — سواء Open أو In Progress أو Need Info أو Closed. إذا وُجد يظهر لك رقمه مع رابط Open case ويبقى Create case معطّلاً. هنا ما فيه كيس، فتقدر تنشئ واحد. لاحظ شارة التسجيل: عدم اكتمال التسجيل ما يمنع الإنشاء.',
      },
      submit: {
        title: 'أنشئ الكيس',
        body: 'نوع الكيس ثابت على Due Diligence.',
        action: 'اضغط Create case.',
      },
      workspace: {
        title: 'الكيس الجديد',
        body: 'فتح CLM كيس Due Diligence الجديد. يبدأ Open وبدون مسؤول. الفحوصات الآلية (SPL وZATCA وAML وAOA) تشتغل لما يُنقل إلى In Progress مثل أي كيس DD.',
      },
      activity: {
        title: 'سجل التدقيق',
        body: 'الإنشاء اليدوي ينسجّل مع اسم من أنشأ الكيس ووقته.',
        action: 'افتح تبويب Activity Log.',
      },
      'entity-link': {
        title: 'مرتبط بالمنشأة',
        body: 'الكيس مرتبط بالشركة اللي اخترتها. اسم العميل يفتح ملف المنشأة (Entity Profile)، والكيس يظهر هناك أيضاً تحت Cases.',
      },
    },
  },
  'entity-profile': {
    title: 'استكشاف ملف المنشأة',
    summary: 'اعثر على شركة من Client Registry وتعرّف على ملفها: الترويسة والإجراءات والتبويبات والشريط الجانبي.',
    steps: {
      registry: {
        title: 'Client Registry ← Entities',
        body: 'كل الشركات المسجّلة موجودة هنا. ابحث برقم العميل أو الاسم أو السجل التجاري أو الرقم الموحّد.',
      },
      open: {
        title: 'افتح شركة',
        body: 'اسم العميل يفتح ملف المنشأة. نفس الرابط موجود في Case Queue وفي كل كيس.',
        action: 'اضغط اسم العميل صاحب Client ID 32102.',
      },
      header: {
        title: 'ترويسة الملف',
        body: 'اسم المنشأة مع الرقم الموحّد، ونوع العميل وحالته، وProfile ID وEntity ID، وقائمة ⋯ فيها Flag entity وPassword reset وBlock entity.',
      },
      tabs: {
        title: 'الأقسام',
        body: 'Overview وOwnership & Management وSigning Authority وUsers وBank Information وCases وDocuments. الملف يجمع معلومات كانت موزّعة على صفحات إدارية منفصلة.',
      },
      overview: {
        title: 'Overview',
        body: 'KYB وKYC والعنوان الوطني والزكاة والضريبة وتراخيص النشاط وAML والقوى العاملة. هذي نفس السجلات اللي يستخدمها كيس Due Diligence: أي تحديث في مكان يظهر في الثاني.',
      },
      rail: {
        title: 'العلامات والتنبيهات والموافقات والنشاط',
        body: 'Entity Flags تعرض أي علامة على الشركة. Entity Warnings تعرض البنود اللي تحتاج متابعة مع رابط للكيس المرتبط. Recent activity تحكي قصة الشركة — الكيسات والمستندات والمستخدمين والملكية.',
      },
      ownership: {
        title: 'Ownership & Management',
        body: 'الملاك والتنفيذيون من واثق، وهيكل الملكية، وكل لقطات واثق (الأحدث أولاً)، وسجل التغييرات. الملكية هنا للعرض فقط — مصدرها واثق.',
      },
      users: {
        title: 'Users',
        body: 'المستخدمون المرتبطون بالشركة مع المسمّى وحالة الحساب والمصدر. Add user وقائمة ⋯ في كل صف تعطيك إجراءات المستخدم. البيانات الشخصية تبقى مخفية لين تظهرها.',
      },
      cases: {
        title: 'Cases',
        body: 'كل كيسات CLM لهذي الشركة — النشطة والمغلقة — من نفس سجلات Case Queue. اضغط Case ID لفتح الكيس.',
      },
      documents: {
        title: 'Documents',
        body: 'مستندات كل كيسات الشركة مع مستندات الامتثال المطلوبة. تقدر ترفع وتطلب وتعرض وتنزّل وتؤرشف.',
      },
    },
  },
  'manage-entity': {
    title: 'إدارة معلومات المنشأة',
    summary: 'ضع علامة على شركة، وعدّل معلومات مستخدم، وافتح صلاحيات التوقيع للتعديل — كلها من ملف المنشأة.',
    steps: {
      menu: {
        title: 'إجراءات المنشأة',
        body: 'قائمة ⋯ فيها إجراءات على الشركة كاملة: Flag entity وPassword reset وBlock entity. وضع العلامة ينبّه على الشركة بدون ما يقيّد وصولها.',
        action: 'افتح ⋯ واختر Flag entity.',
      },
      flag: {
        title: 'Flag Entity',
        body: 'الحقلان Flag Type وReason of Flag إلزاميان (الشاشة تضع النجمة على Flag Type فقط). أرسل بالزر المكتوب عليه Close مثل ما هو في CLM.',
        action: 'اختر Flag Type واكتب السبب ثم اضغط Close.',
      },
      flagged: {
        title: 'تم تسجيل العلامة',
        body: 'العلامة تظهر في Entity Flags مع اسم من وضعها ووقتها، وفي Recent activity.',
      },
      user: {
        title: 'إجراءات المستخدم',
        body: 'كل صف مستخدم فيه Edit user information وCheck sanction list وSee sanction response وVerify mobile number ownership.',
        action: 'افتح ⋯ في صف مستخدم واختر Edit user information.',
      },
      edit: {
        title: 'Edit user information',
        body: 'User name وPhone number إلزاميان. تاريخ الميلاد من مصدر موثّق وما يتعدّل. استخدم قيماً وهمية فقط.',
        action: 'غيّر قيمة واضغط Save changes.',
      },
      signing: {
        title: 'Signing Authority',
        body: 'في ملف المنشأة تفتح Signing Authority للعرض فقط. زر Edit يفتحها للتعديل بنفس قواعد كيس Due Diligence.',
        action: 'اضغط Edit.',
      },
      synced: {
        title: 'إعداد واحد',
        body: 'هذي نفس صلاحيات التوقيع اللي يستخدمها كيس Due Diligence. الحفظ هنا يحدّث الكيس — وبطاقة Required Before Closing — فوراً. اضغط Cancel إذا ما تبي تغيّر شي الحين.',
      },
    },
  },
  'entity-case-link': {
    title: 'ملف المنشأة والكيسات',
    summary: 'انتقل من الكيس إلى شركته ثم ارجع، وشوف إن الاثنين يعرضون نفس السجلات.',
    steps: {
      'from-case': {
        title: 'من الكيس إلى الشركة',
        body: 'كل كيس مرتبط بمنشأة واحدة. اسم العميل في Entity Details يفتح ملف المنشأة.',
        action: 'اضغط اسم العميل.',
      },
      'cases-tab': {
        title: 'كيسات الشركة',
        body: 'تبويب Cases يعرض كل كيس مرتبط بهذي الشركة.',
        action: 'افتح تبويب Cases.',
      },
      'same-records': {
        title: 'نفس سجلات القائمة',
        body: 'هذي الصفوف هي نفس كيسات Case Queue — مو نسخ. الحالة والمسؤول والقرار تتحدث هنا أول ما تتغير في الكيس.',
      },
      back: {
        title: 'ارجع للكيس',
        body: 'افتح الكيس من هنا.',
        action: 'اضغط CS-1845.',
      },
      sync: {
        title: 'التغييرات في الاتجاهين',
        body: 'أقسام مثل KYC والعنوان وصلاحيات التوقيع وتراخيص النشاط مشتركة. أكملها في الكيس أو في ملف المنشأة — وبطاقة Required Before Closing تعكس الاثنين.',
      },
    },
  },
};
