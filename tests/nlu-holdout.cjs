// Held-out phrasings (not used for tuning): node tests/nlu-holdout.cjs
const KL = require('./load.cjs');
const model = KL.design.generate(KL.design.newProject('office'));
const CASES = [
 ['عندي 250 كمرة بمعدل 6 ميجا وابي احتفظ 45 يوم كم هارد','cctv.storage'],['storage needed for 40 cams at 2 mbps for 90 days','cctv.storage'],['المواقف مساحتها خمسة آلاف متر كم كمرة تكفي','cctv.parking'],
 ['ممر طوله 80 م كم كاميرا','cctv.corridor'],['كم ppm للكاميرا 1920 على بعد 12 متر','cctv.fov'],['what lens for 30 m distance','cctv.lens'],['nvr count for 300 cameras','cctv.nvr'],
 ['عندي 30 كاميرا و 10 اكسس بوينت كم بو احتاج','net.poe'],['هل يمشي كيبل طوله 98 متر','net.link'],['how many 305 m boxes for 120 outlets','net.cable'],['كم غرفة اتصالات احتاج لطابق 4000 م2','net.tr'],
 ['كم نقطة وايرلس لمستودع 6000 متر','wifi.count'],['بطارية الفاير الارم كم امبير','fire.battery'],['كم ديتكتور لقاعة 25 في 18','fire.grid'],['how many smoke detectors for a 40 by 20 m hall','fire.grid'],
 ['كم سماعة سقف لمطعم 200 م2','pa.speakers'],['كم kva يو بي اس لغرفة السيرفرات 8 كيلو','pwr.ups'],['tons of cooling for 25 kw','pwr.heat'],['داتا سنتر 100 راك كل واحد 10 كيلو كم الحمل','dc.power'],
 ['door controllers for 120 doors','acs.ctl'],['كم مقاس انبوب لعشرة كابلات','net.conduit'],['كم حلقة للوحة الحريق لـ 900 جهاز','fire.loops'],['ماذا لو اضفنا خمس ادوار','proj.whatif.floors'],
 ['ابي ملخص للمشروع','proj.summary'],['كم جهاز في الدور الثالث','proj.floorData'],['كم تكلف الشبكة','Network.cost'],['جدول صيانة الكاميرات','CCTV.ppm'],['وين اركب قارئ البطاقات','ACS.mounting'],
 ['how to test the fire alarm','Fire.testing'],['ايش افضل نوع كابل للشبكة','Network.compare']
];
let ok = 0; const bad = [];
for (const [q, id] of CASES) { KL.qa.last = null; const A = KL.qa.ask(q, { model }); if (id.split('|').includes(A.intent.id)) ok++; else bad.push(`${q}  →  ${A.intent.id}  (expected ${id})`); }
console.log(`Held-out accuracy: ${ok}/${CASES.length} = ${(ok / CASES.length * 100).toFixed(1)}%`); bad.forEach((b) => console.log('  ✗ ' + b));
