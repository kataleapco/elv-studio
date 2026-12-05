/* Testing & commissioning, handover, maintenance (PPM), warranty, SLA and assumptions. */
(function (KL) {
  const LF = (KL.life = {});
  // acc: acceptance criteria with expected values; proc: procedure steps; ppm: [freq, task, expected]
  // freq codes: M monthly, Q quarterly, S semi-annual, A annual
  const AR = {
    'Network': { acc: 'شهادة Permanent Link لكل مخرج بنتيجة PASS وهوامش موجبة (IL, NEXT, RL, PSACR-F)؛ الطول ≤ 90 م؛ فقد الألياف ≤ الميزانية المحسوبة', proc: ['فحص الترقيم وفق TIA-606 والتأريض وفق TIA-607', 'قياس كل رابط نحاسي بجهاز Certifier معايَر وحفظ النتائج', 'قياس الألياف OLTS في الاتجاهين وOTDR للعمود الفقري', 'تسليم ملف النتائج الأصلي وجدول الروابط'], ppm: [['S', 'تنظيف وجوه الألياف وفحص أسلاك التوصيل والترقيم', 'لا تلف · ترقيم مطابق'], ['A', 'مراجعة إشغال المنافذ والرفوف وتحديث السجل', 'إشغال الرف ≤ 65%']] },
    'Switching': { acc: 'ميزانية PoE عند الحمل الكامل ضمن قدرة السويتش؛ تحويل الـ Uplink الاحتياطي < 1 ث (حسب التصميم)؛ VLANs مطابقة', proc: ['تحميل الإعدادات المعتمدة والتحقق من الإصدار', 'اختبار VLAN والتوجيه وقوائم الوصول', 'تحميل كل منافذ PoE وقياس الاستهلاك', 'فصل الـ Uplink الرئيسي وقياس زمن الاستعادة'], ppm: [['Q', 'نسخ احتياطي للإعدادات ومراجعة السجلات والتحديثات', 'نسخة حديثة · لا أخطاء حرجة'], ['A', 'فحص المراوح ووحدات الطاقة وقياس الحرارة', '≤ 27 °C دخول']] },
    'Wi-Fi': { acc: 'RSSI ≥ −67 dBm وSNR ≥ 25 dB في المناطق المصممة؛ تنقّل سلس بين النقاط؛ عزل شبكة الضيوف', proc: ['مسح موقعي فعلي بعد اكتمال التشطيب', 'قياس التغطية الأساسية والثانوية', 'اختبار التنقل والإنتاجية بعميل معتمد', 'تسليم خرائط الحرارة (Heatmaps)'], ppm: [['Q', 'مراجعة القنوات والتداخل والتحديثات ونقاط الوصول الدخيلة', 'لا قنوات متداخلة حرجة'], ['A', 'مسح تغطية مختصر للمناطق الحرجة', 'RSSI ≥ −67 dBm']] },
    'CCTV': { acc: 'كثافة البكسل المحققة ≥ التصميم لكل كاميرا؛ صورة نهارية وليلية واضحة؛ معدل الإطارات حسب المواصفة؛ التحقق الفعلي من مدة الاحتفاظ؛ مزامنة NTP', proc: ['وضع هدف اختبار عند أبعد نقطة وقياس PPM', 'اختبار الرؤية الليلية والإضاءة', 'تصدير مقطع من أقدم تسجيل للتحقق من الاحتفاظ', 'مقارنة الوقت مع خادم NTP'], ppm: [['Q', 'تنظيف العدسات والقباب وضبط الزوايا', 'صورة واضحة · زاوية مطابقة'], ['S', 'فحص صحة الأقراص و RAID وأداء التسجيل', 'لا أقراص متدهورة'], ['A', 'تحديث البرامج الثابتة ومراجعة الصلاحيات', 'إصدار معتمد']] },
    'ACS': { acc: 'دخول مصرّح ورفض غير المصرّح؛ سلوك Fail-safe/Fail-secure حسب جدول الأبواب؛ تحرير الأبواب عند إنذار الحريق؛ سجل أحداث كامل', proc: ['اختبار كل باب: قارئ، قفل، زر خروج، حساس، كاسر طوارئ', 'اختبار الصلاحيات والجداول الزمنية', 'محاكاة إنذار الحريق والتحقق من التحرير', 'اختبار انقطاع الطاقة'], ppm: [['Q', 'فحص الأقفال والمقابض والحساسات وضبط الأبواب', 'غلق محكم · لا أعطال'], ['A', 'مراجعة الصلاحيات وتنظيف قاعدة البيانات', 'لا صلاحيات منتهية']] },
    'Intrusion': { acc: 'كشف كل منطقة وإرسال الإنذار للمركز؛ تنبيه العبث (Tamper)؛ اختبار البطارية', proc: ['اختبار مشي لكل حساس', 'اختبار العبث وقطع الأسلاك', 'التحقق من الإرسال لغرفة التحكم'], ppm: [['S', 'اختبار مشي لكل الحساسات وفحص البطاريات', '100% مناطق تعمل']] },
    'Fire': { acc: 'اختبار 100% من الأجهزة؛ مستوى الصوت ≥ 15 dBA فوق الضجيج المحيط؛ مصفوفة السبب والنتيجة مطابقة؛ اختبار البطارية 24 ساعة + زمن الإنذار', proc: ['تفعيل كل كاشف وكاسر زجاج بأداة معتمدة', 'قياس مستوى الصوت في كل منطقة', 'التحقق من مصفوفة الربط (مصاعد، تكييف، أبواب، إخلاء)', 'فصل التغذية واختبار البطارية', 'شهادة الدفاع المدني'], ppm: [['M', 'فحص اللوحة والأعطال وسجل الأحداث', 'لا أعطال قائمة'], ['Q', 'اختبار 25% من الكواشف وكواسر الزجاج', 'استجابة كل جهاز مختبر'], ['A', 'اختبار 100% واختبار البطاريات وتنظيف الكواشف', 'سعة البطارية ≥ المحسوبة']] },
    'PA/VA': { acc: 'STI ≥ 0.50 في المناطق المصممة؛ أولوية رسائل الإخلاء على الموسيقى؛ مراقبة خطوط السماعات', proc: ['قياس STI ومستوى الصوت لكل منطقة', 'اختبار رسائل الإخلاء والأولويات', 'اختبار فصل خط السماعات والإنذار'], ppm: [['Q', 'فحص المضخمات والخطوط والرسائل المسجلة', 'لا أعطال خط'], ['A', 'قياس STI عيّني للمناطق الحرجة', 'STI ≥ 0.50']] },
    'IPTV': { acc: 'كل القنوات تعمل في كل غرفة؛ زمن تبديل القناة مقبول؛ صفحة الترحيب والتكامل مع نظام الفندق', proc: ['اختبار عيّني للقنوات في كل دور', 'اختبار التكامل مع PMS', 'قياس عرض النطاق للبث المتعدد'], ppm: [['Q', 'تحديث القنوات والبرامج الثابتة', 'قائمة قنوات محدثة']] },
    'MATV/SMATV': { acc: 'مستوى الإشارة وجودتها ضمن الحدود في كل مخرج (MER/BER حسب المواصفة)', proc: ['قياس المستوى عند كل مخرج', 'ضبط الأطباق والمضخمات'], ppm: [['A', 'فحص الأطباق والمضخمات والوصلات', 'إشارة ضمن الحدود']] },
    'IP-PBX': { acc: 'كل التحويلات تعمل؛ مكالمات الطوارئ؛ البريد الصوتي؛ جودة صوت MOS ≥ 4', proc: ['اختبار الاتصال الداخلي والخارجي', 'اختبار خطة الترقيم ومكالمات الطوارئ', 'قياس جودة الصوت'], ppm: [['Q', 'نسخ احتياطي للإعدادات ومراجعة السجلات', 'نسخة حديثة']] },
    'Intercom': { acc: 'صوت وصورة واضحان؛ فتح الباب من الوحدة الداخلية؛ تحويل المكالمة', proc: ['اختبار كل وحدة باب وداخلية', 'اختبار فتح الباب وتسجيل الأحداث'], ppm: [['S', 'تنظيف الكاميرات وفحص الأزرار', 'تعمل جميع الوحدات']] },
    'Nurse Call': { acc: 'وصول كل نداء للمحطة خلال ≤ 2 ث؛ تمييز النداءات الطارئة؛ زر الحمام', proc: ['اختبار كل سرير وحمام', 'اختبار التصعيد والأجهزة المحمولة'], ppm: [['M', 'اختبار عيّني للنقاط والمحطات', 'زمن الاستجابة ضمن الحد']] },
    'GRMS': { acc: 'تحكم الإضاءة والتكييف حسب الإشغال؛ التكامل مع نظام الفندق PMS', proc: ['اختبار كل غرفة: بطاقة الإشغال، الإضاءة، التكييف، DND/MUR', 'اختبار الواجهة مع BMS و PMS'], ppm: [['S', 'فحص المتحكمات والحساسات', 'لا أعطال']] },
    'Smart Home': { acc: 'تنفيذ المشاهد والجداول؛ التحكم عن بعد', proc: ['اختبار كل غرفة ومشهد', 'اختبار التطبيق'], ppm: [['A', 'تحديث النظام وفحص الوحدات', 'يعمل']] },
    'BMS': { acc: 'قراءة كل نقطة ومطابقتها مع قائمة النقاط؛ الإنذارات والجداول تعمل', proc: ['اختبار النقطة إلى النقطة', 'اختبار الإنذارات والاتجاهات', 'اختبار الواجهات BACnet/Modbus'], ppm: [['Q', 'معايرة عيّنية للحساسات ومراجعة الإنذارات', 'انحراف ضمن الحد']] },
    'Parking': { acc: 'قراءة اللوحات ≥ 95%؛ الحواجز وحلقات الأمان تعمل', proc: ['اختبار الدخول والخروج', 'اختبار قراءة اللوحات نهارًا وليلًا'], ppm: [['Q', 'فحص الحواجز والحلقات والكاميرات', 'دقة القراءة ≥ 95%']] },
    'Perimeter': { acc: 'كشف الاقتراب في كل منطقة وربطه بالكاميرات', proc: ['اختبار كل منطقة', 'اختبار الإنذار الكاذب'], ppm: [['Q', 'فحص الحساسات وإزالة العوائق', 'كل المناطق تعمل']] },
    'DAS/IBS': { acc: 'مستوى الإشارة لكل مشغّل حسب متطلبات الهيئة والمشغّل', proc: ['قياس التغطية لكل مشغّل', 'تسليم تقرير الاعتماد'], ppm: [['A', 'قياس تغطية عيّني', 'ضمن متطلبات المشغّل']] },
    'Master Clock': { acc: 'مزامنة كل الساعات مع المصدر خلال ±1 ث', proc: ['التحقق من مزامنة كل ساعة'], ppm: [['A', 'فحص المزامنة', '±1 ث']] },
    'AV': { acc: 'الصوت والصورة والتحكم في كل قاعة حسب المواصفة', proc: ['اختبار كل مصدر وعرض', 'ضبط الصوت'], ppm: [['S', 'فحص الأجهزة وتحديث البرامج', 'يعمل']] },
    'DCIM': { acc: 'مطابقة الأصول وقراءات الرفوف؛ التنبيهات', proc: ['مطابقة السجل مع الواقع', 'اختبار التنبيهات'], ppm: [['Q', 'مراجعة البيانات والأصول', 'سجل مطابق']] },
    'EPMS': { acc: 'دقة العدادات حسب الفئة؛ الإنذارات', proc: ['مقارنة القراءات بجهاز معايَر'], ppm: [['A', 'معايرة عيّنية', 'ضمن الفئة']] },
    'Leak Detection': { acc: 'كشف التسرب وتحديد موقعه بدقة', proc: ['اختبار مائي عند نقاط عيّنية'], ppm: [['S', 'فحص الكابل الحساس', 'يعمل']] },
    'VESDA': { acc: 'زمن نقل الدخان ≤ 120 ث لأبعد فتحة؛ تدفق الهواء ضمن الحدود', proc: ['اختبار دخان عند أبعد فتحة', 'تسجيل التدفق المرجعي'], ppm: [['S', 'فحص الفلاتر والتدفق', 'ضمن ±20%']] },
    'Environmental': { acc: 'حرارة الدخول 18–27 °C والرطوبة ضمن ASHRAE', proc: ['مقارنة القراءات بجهاز معايَر'], ppm: [['A', 'معايرة عيّنية', 'دقة ±0.5 °C']] },
    'Rack/Containment': { acc: 'تركيب وتأريض الرفوف والاحتواء محكم', proc: ['فحص التركيب والتأريض'], ppm: [['A', 'فحص الأبواب والأغطية', 'محكم']] },
    'Gas Suppression': { acc: 'اختبار الواجهة والتأخير والإنذارات دون تفريغ؛ اختبار إحكام الغرفة', proc: ['اختبار التسلسل دون تفريغ', 'اختبار إحكام الغرفة Door fan'], ppm: [['S', 'فحص ضغط الأسطوانات والواجهات', 'ضغط ضمن الحد']] },
    'Industrial Ethernet': { acc: 'الحلقات الاحتياطية وزمن الاستعادة حسب التصميم', proc: ['اختبار فصل الحلقة'], ppm: [['S', 'نسخ الإعدادات وفحص المنافذ', 'نسخة حديثة']] },
    'Gas Detection': { acc: 'استجابة الكواشف لغاز المعايرة ضمن الحدود', proc: ['اختبار Bump لكل كاشف'], ppm: [['Q', 'معايرة واختبار Bump', 'ضمن ±10%']] },
    'SCADA': { acc: 'قراءة النقاط والصلاحيات للقراءة فقط', proc: ['اختبار النقطة إلى النقطة'], ppm: [['A', 'مراجعة الصلاحيات', 'مطابق']] },
    'Ex-rated': { acc: 'شهادات المعدات مطابقة لتصنيف المنطقة', proc: ['مراجعة الشهادات واللوحات'], ppm: [['A', 'فحص بصري للمعدات', 'لا تلف']] },
    'CBS': { acc: 'زمن تشغيل الطوارئ ≥ المطلوب', proc: ['اختبار التفريغ الكامل'], ppm: [['M', 'اختبار وظيفي قصير', 'يعمل'], ['A', 'اختبار مدة كاملة', '≥ الزمن المطلوب']] },
    'Earthing': { acc: 'مقاومة التأريض ≤ قيمة التصميم (مثلًا ≤ 1 Ω لغرف الاتصالات)', proc: ['قياس الاستمرارية والمقاومة'], ppm: [['A', 'قياس المقاومة', '≤ قيمة التصميم']] },
    'Lightning': { acc: 'مقاومة نظام الحماية والوصلات حسب IEC 62305', proc: ['قياس الاستمرارية والتأريض'], ppm: [['A', 'فحص بصري وقياس', 'ضمن الحد']] }
  };
  LF.ar = AR;
  LF.freq = { M: { ar: 'شهري', en: 'Monthly', months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], days: 30 }, Q: { ar: 'ربع سنوي', en: 'Quarterly', months: [3, 6, 9, 12], days: 90 },
    S: { ar: 'نصف سنوي', en: 'Semi-annual', months: [6, 12], days: 180 }, A: { ar: 'سنوي', en: 'Annual', months: [12], days: 365 } };

  LF.stages = [
    { id: 'L1', ar: 'فحص المصنع FAT', en: 'Factory acceptance (FAT)', d: { ar: 'اختبار المعدات الرئيسية في المصنع قبل الشحن (لوحات، خوادم، UPS)', en: 'Witness key equipment at the factory before shipping' } },
    { id: 'L2', ar: 'استلام الموقع SAT', en: 'Site acceptance (SAT)', d: { ar: 'استلام المواد ومطابقتها للاعتماد والتخزين', en: 'Receive and inspect delivered materials against approvals' } },
    { id: 'L3', ar: 'ما قبل التشغيل', en: 'Pre-commissioning', d: { ar: 'فحص التركيب والتوصيلات والترقيم واختبار الكابلات', en: 'Installation, termination, labelling and cable certification' } },
    { id: 'L4', ar: 'الاختبار الوظيفي', en: 'Functional testing', d: { ar: 'اختبار كل نظام منفردًا حسب نماذج الاختبار', en: 'Each system tested against its test sheets' } },
    { id: 'L5', ar: 'الاختبار المتكامل IST', en: 'Integrated systems test', d: { ar: 'اختبار الربط بين الأنظمة (حريق ↔ دخول ↔ مصاعد ↔ إخلاء ↔ BMS)', en: 'Cross-system tests: fire ↔ access ↔ lifts ↔ PA ↔ BMS' } },
    { id: 'HO', ar: 'التسليم', en: 'Handover', d: { ar: 'تسليم الوثائق والتدريب وشهادة الاستلام الابتدائي', en: 'Documents, training and provisional acceptance' } }
  ];
  LF.handoverDocs = [
    ['asbuilt', 'مخططات As-Built لكل الأنظمة والأدوار', 'As-built drawings for all systems and levels'],
    ['om', 'كتيبات التشغيل والصيانة O&M', 'Operation and maintenance manuals'],
    ['tests', 'شهادات ونتائج الاختبارات الأصلية', 'Original test certificates and results'],
    ['matrix', 'مصفوفة السبب والنتيجة المعتمدة', 'Approved cause-and-effect matrix'],
    ['training', 'سجلات التدريب وحضور المشغلين', 'Training records and attendance'],
    ['spares', 'قطع الغيار والأدوات الخاصة', 'Spare parts and special tools'],
    ['warranty', 'شهادات الضمان من المصنعين', 'Manufacturer warranty certificates'],
    ['licences', 'الرخص والبرامج والإعدادات (سجل منفصل لكلمات المرور)', 'Licences, software and configuration backups (separate credential register)'],
    ['civil', 'شهادة الدفاع المدني لنظام الحريق', 'Civil Defence certificate for the fire system'],
    ['snag', 'إغلاق قائمة الملاحظات Snag list', 'Snag list closed out'],
    ['pac', 'شهادة الاستلام الابتدائي PAC', 'Provisional acceptance certificate'],
    ['fac', 'شهادة الاستلام النهائي FAC بعد فترة الضمان', 'Final acceptance certificate after DLP']
  ];
  LF.info = (sysId) => {
    const s = KL.sys(sysId), a = AR[sysId];
    return { acc: a ? (KL.lang === 'ar' ? a.acc : s.acceptanceEn) : s.acceptanceEn, proc: a && KL.lang === 'ar' ? a.proc : String(s.procedureEn || '').split(/;\s*/),
      ppm: a ? a.ppm : [[s.ppmDays <= 30 ? 'M' : s.ppmDays <= 90 ? 'Q' : s.ppmDays <= 180 ? 'S' : 'A', s.ppmEn, s.acceptanceEn]], ref: s.ref };
  };
  /** Test sheet rows generated from the model for the main systems. */
  LF.testRows = function (model, sysId, levelId) {
    const lv = model.levels.find((l) => l.id === levelId) || model.levels[0];
    const devs = lv.devices.filter((d) => d.sys === sysId).slice(0, 40);
    const T = (ar, en) => KL.tt(ar, en);
    if (sysId === 'Network') return devs.map((d) => ({ id: d.tag, item: T('رابط دائم Cat6A', 'Cat6A permanent link'), expected: `≤ 90 m · PASS`, design: `${KL.fmt(d.len, 1)} m` }));
    if (sysId === 'CCTV') return devs.map((d) => ({ id: d.tag, item: T('كثافة البكسل والرؤية الليلية', 'Pixel density and night image'), expected: '≥ 125 px/m', design: KL.tt('حسب المخطط', 'as designed') }));
    if (sysId === 'Wi-Fi') return devs.map((d) => ({ id: d.tag, item: T('RSSI / SNR', 'RSSI / SNR'), expected: '≥ −67 dBm / ≥ 25 dB', design: '—' }));
    if (sysId === 'Fire') return devs.map((d) => ({ id: d.tag, item: d.key === 'Fire:mcp' ? T('كاسر زجاج', 'Manual call point') : d.key === 'Fire:snd' ? T('جهاز تنبيه', 'Sounder') : d.key === 'Fire:heat' ? T('كاشف حرارة', 'Heat detector') : T('كاشف دخان', 'Smoke detector'), expected: d.key === 'Fire:snd' ? '≥ ambient + 15 dBA' : T('إنذار في اللوحة ✓', 'Alarm at panel ✓'), design: d.room ? KL.L(d.room.sp) : T('ممر', 'Corridor') }));
    if (sysId === 'PA/VA') return devs.map((d) => ({ id: d.tag, item: T('سماعة / منطقة', 'Speaker / zone'), expected: 'STI ≥ 0.50', design: `${KL.rule('tapW', model.project)} W` }));
    if (sysId === 'ACS') return devs.map((d) => ({ id: d.tag, item: T('باب متحكم به', 'Controlled door'), expected: T('مصرّح/مرفوض/تحرير حريق ✓', 'Grant/deny/fire release ✓'), design: d.room ? KL.L(d.room.sp) : '' }));
    return devs.map((d) => ({ id: d.tag, item: KL.L(KL.sys(sysId)), expected: T('وظيفي ✓', 'Functional ✓'), design: d.room ? KL.L(d.room.sp) : '' }));
  };
  LF.ppm = function (model) {
    return model.project.systems.map((sid) => {
      const inf = LF.info(sid), s = KL.sys(sid);
      return { sys: sid, name: KL.L(s), color: s.color, tasks: inf.ppm.map(([fq, task, exp]) => ({ fq, freq: KL.L(LF.freq[fq]), task: KL.lang === 'ar' || !AR[sid] ? task : s.ppmEn, expected: exp, minutes: s.ppmMin || 45 })) };
    });
  };
  LF.calendar = function (model) {
    return LF.ppm(model).map((r) => {
      const cells = Array.from({ length: 12 }, (_, m) => {
        let best = '';
        for (const t of r.tasks) if (LF.freq[t.fq].months.includes(m + 1)) { if ('AQSM'.indexOf(t.fq) < 'AQSM'.indexOf(best || 'Z') || !best) best = t.fq; }
        return best;
      });
      return { sys: r.sys, name: r.name, color: r.color, cells };
    });
  };
  LF.assumptions = function (project) {
    const rules = KL.data.rules, out = [];
    for (const [k, r] of Object.entries(rules)) out.push({ key: k, ar: r.ar, value: KL.rule(k, project), unit: r.unit, def: r.v, changed: KL.rule(k, project) !== r.v });
    const s = KL.data.service;
    out.push({ key: 'batteryYears', ar: 'عمر البطاريات المتوقع', value: s.batteryYears, unit: 'years', def: s.batteryYears });
    out.push({ key: 'diskYears', ar: 'عمر أقراص التسجيل', value: s.diskYears, unit: 'years', def: s.diskYears });
    out.push({ key: 'annualFaultRate', ar: 'نسبة الأعطال السنوية', value: s.annualFaultRate, unit: '%/year', def: s.annualFaultRate });
    return out;
  };
  LF.warranty = function (project) {
    const s = KL.data.service, w = project.warranty || {};
    return [
      { k: 'dlp', ar: 'فترة إصلاح العيوب DLP', en: 'Defects liability period', v: w.dlp ?? 24, unit: KL.tt('شهرًا', 'months') },
      { k: 'contractor', ar: 'ضمان المقاول', en: 'Contractor warranty', v: w.contractor ?? 24, unit: KL.tt('شهرًا', 'months') },
      { k: 'active', ar: 'ضمان الأجهزة النشطة', en: 'Active equipment', v: w.active ?? 36, unit: KL.tt('شهرًا', 'months') },
      { k: 'cabling', ar: 'ضمان نظام الكابلات (المصنّع)', en: 'Cabling system (manufacturer)', v: w.cabling ?? s.cablingWarrantyYears, unit: KL.tt('سنة', 'years') },
      { k: 'battery', ar: 'البطاريات', en: 'Batteries', v: w.battery ?? 12, unit: KL.tt('شهرًا', 'months') }
    ];
  };
  LF.sla = (project) => (project.sla || KL.data.service.sla);
})(typeof window !== 'undefined' ? window.KL : globalThis.KL);
