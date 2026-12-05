// Simulator understanding benchmark: node tests/nlu-eval.cjs
const KL = require('./load.cjs');
const model = KL.design.generate(KL.design.newProject('hotel'));
const CASES = [
 ['كم مساحة تخزين أحتاج لـ 100 كاميرا 4 ميجا لمدة 30 يوم؟','cctv.storage'],['كم مساحة تخزين لمية كاميرا اربعة ميجا ثلاثين يوم','cctv.storage'],['ابي حجم الهارد للكمرات شهر','cctv.storage'],['how much storage for 64 cameras 30 days','cctv.storage'],['كم تيرا احتاج للتسجيل','cctv.storage'],
 ['كم يوم يكفي هارد 100 تيرا لـ 50 كاميرا','cctv.retention'],['كم كاميرا لمواقف 3000 م²','cctv.parking'],['ألفين متر مواقف كم كاميرا','cctv.parking'],['how many cameras for a 2000 sqm car park','cctv.parking'],
 ['كم كمرة احتاج لممر طوله ستين متر','cctv.corridor'],['كاميرا 2560 بزاوية 34 على 18 متر','cctv.fov'],['هل الكاميرا تميز الوجه على 15 متر','cctv.fov'],['اقصى مسافة للتعرف على الوجه','cctv.dori'],['اي عدسة احتاج لمسافة 20 متر وعرض 6 متر','cctv.lens'],
 ['كم nvr احتاج لـ 200 كاميرا','cctv.nvr'],['raid5 ولا raid6','cctv.raid'],['كم باندويث 100 كاميرا','cctv.bw'],['كم كاميرا لسور 1200 متر','cctv.perimeter'],
 ['أي سويتش PoE يناسب 20 كاميرا؟','net.poe'],['الكاميرات تفصل بالليل','net.poe|CCTV.trouble'],['هل uplink 10 جيجا يكفي 48 منفذ','net.uplink'],['كم سويتش احتاج لـ 300 نقطة','net.switches'],['كم باتش بانل لـ 96 مخرج','net.patch'],
 ['هل كابل 105 م مقبول؟','net.link'],['100 قدم كابل هل مقبول','net.link'],['اقصى طول للكيبل','net.link'],['كم بكرة كابل لـ 48 مخرج','net.cable'],['كم غرفة اتصالات لدور 2500 متر','net.tr'],
 ['ميزانية فقد الالياف 3 كم','net.fiber'],['كم شعيرة الياف لـ 10 غرف اتصالات','net.cores'],['هل الترى يكفي 200 كابل','net.tray'],['مقاس الكونديوت لـ 8 كابلات','net.conduit'],['كم رف احتاج','net.rack'],['كم subnet احتاج لـ 900 جهاز','net.ip'],
 ['كم نقطة واي فاي لمكتب 2000 متر و150 مستخدم','wifi.count'],['how many access points for 1500 sqm','wifi.count'],['سعة الوايفاي لـ 300 مستخدم','wifi.capacity'],
 ['كم بطارية لوحة الحريق؟','fire.battery'],['حساب بطاريات الفاير الارم','fire.battery'],['هبوط الجهد لدائرة السارينات 2 امبير 150 متر','fire.nac'],['كم كاشف دخان لغرفة 20 في 15','fire.grid'],['كم سموك ديتكتور لصالة 30 في 20','fire.grid'],
 ['كم كاشف حرارة لمطبخ 12 في 8','fire.heat'],['كم سارينة لمساحة 1000 متر','fire.sounders'],['كم لوب احتاج لـ 600 جهاز','fire.loops'],['كم كاسر زجاج للدور','fire.mcp'],['candela للستروب لغرفة 12 متر','fire.strobe'],
 ['كم سماعة لصالة 300 متر وارتفاع 4 م','pa.speakers'],['spl سماعة 90 db و 3 واط على 3 متر','pa.spl'],['معاوقة خط 100 فولت لحمل 240 واط','pa.line'],
 ['كم يو بي اس احتاج لحمل 6 كيلو','pwr.ups'],['ups size for 6 kw','pwr.ups'],['كم يشتغل اليو بي اس','pwr.runtime'],['كم طن تبريد لـ 10 كيلو واط','pwr.heat'],['بطاريات اليو بي اس لمدة ساعة لحمل 3000 واط','pwr.batt'],
 ['قدرة مركز بيانات 200 رف 8 كيلو واط','dc.power'],['كم رف تتسع قاعة 500 متر','dc.racks'],['كم وحدة تبريد لداتا سنتر 800 كيلو','dc.crah'],
 ['كم متحكم لـ 64 باب','acs.ctl'],['باور سبلاي لـ 8 اقفال مغناطيسية','acs.psu'],['كم انتركم لعمارة 20 شقة','intercom.units'],['كم موقف في 5000 متر','park.bays'],['كم مقاومة التأريض لـ 4 قضبان','earth.rods'],['باندويث 80 قناة iptv','iptv.bw'],
 ['ماذا لو زدنا الفندق 3 أدوار؟','proj.whatif.floors'],['لو زدنا دورين','proj.whatif.floors'],['لو رفعنا الاحتفاظ الى 60 يوم','proj.whatif.retention'],['ماذا لو صار الفندق 250 غرفة','proj.whatif.rooms'],['ملخص المشروع','proj.summary'],['كم نقطة بيانات في الدور الخامس؟','proj.floorData'],
 ['كم عدد كواشف الحريق','Fire.count'],['كم تكلفة الكاميرات','CCTV.cost'],['صيانة نظام الحريق','Fire.ppm'],['كيف اختبر الكاميرات','CCTV.testing'],['ارتفاع تركيب كاسر الزجاج','Fire.mounting'],['نوع كابل الحريق','Fire.cabling'],
 ['ربط الحريق مع الانظمة الاخرى','Fire.interfaces'],['مقارنة تقنيات الشبكة','Network.compare'],['عمر بطاريات الحريق','Fire.lifespan'],['ملاحظات شائعة في الكاميرات','CCTV.snag'],['تقديمات اعتماد الكاميرات','CCTV.submittal'],['ضمان نظام الحريق','Fire.warranty'],
 ['الاختبار المتكامل للحريق','Fire.ist'],['مخاطر تصميم الوايفاي','Wi-Fi.risks'],['ترقيم الكابلات','Network.labelling'],['wifi design risks','Wi-Fi.risks'],['cctv maintenance','CCTV.ppm'],['fire alarm cable type','Fire.cabling']
];
let ok = 0; const bad = [];
for (const [q, id] of CASES) { KL.qa.last = null; const A = KL.qa.ask(q, { model }); if (id.split('|').includes(A.intent.id)) ok++; else bad.push(`${q}  →  ${A.intent.id}  (expected ${id})`); }
// follow-ups
const fu = [['كم مساحة تخزين أحتاج لـ 100 كاميرا 4 ميجا لمدة 30 يوم؟', 'ولو 60 يوم؟', 'cctv.storage', 'days', 60], ['كم كاشف دخان لغرفة 20 في 15', 'طيب 30 في 20', 'fire.grid', 'L', 30], ['ups size for 6 kw', 'and 12 kw?', 'pwr.ups', 'kw', 12]];
for (const [q1, q2, id, slot, val] of fu) { KL.qa.last = null; KL.qa.remember(KL.qa.ask(q1, { model })); const A = KL.qa.ask(q2, { model }); if (A.intent.id === id && A.values[slot] === val) ok++; else bad.push(`follow-up "${q2}" → ${A.intent.id} ${slot}=${A.values[slot]}`); }
const total = CASES.length + fu.length;
console.log(`NLU accuracy: ${ok}/${total} = ${(ok / total * 100).toFixed(1)}%`);
bad.forEach((b) => console.log('  ✗ ' + b));
if (require.main === module && ok / total < 0.9) process.exitCode = 1;
