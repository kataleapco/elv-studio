const test = require('node:test'); const assert = require('node:assert');
const KL = require('./load.cjs');
const model = KL.design.generate(KL.design.newProject('hotel'));
const cases = [
  ['كم مساحة تخزين أحتاج لـ 100 كاميرا 4 ميجا لمدة 30 يوم؟', 'cctv.storage', '129.6 TB'],
  ['كم كاميرا أحتاج لمواقف مساحتها 2000 م²؟', 'cctv.parking', null],
  ['هل كابل 105 م مقبول؟', 'net.link', null],
  ['كم كاشف دخان لغرفة 20 في 15', 'fire.grid', null],
  ['أي سويتش PoE يناسب 20 كاميرا؟', 'net.poe', '369.6 W'],
  ['how many access points for 2000 sqm and 150 users', 'wifi.count', '14 AP'],
  ['ups size for 6 kw', 'pwr.ups', '10 kVA'],
  ['fiber loss budget 2 km', 'net.fiber', '3.4 dB'],
  ['ماذا لو زدنا الفندق 3 أدوار؟', 'proj.whatif.floors', null],
  ['كم نقطة بيانات في الدور الخامس؟', 'proj.floorData', null],
  ['صيانة نظام الحريق', 'Fire.ppm', null],
  ['كم تكلفة الكاميرات', 'CCTV.cost', null],
  ['قدرة مركز بيانات 200 رف 8 كيلو واط', 'dc.power', '2,400 kW']
];
for (const [q, id, main] of cases) test(q, () => {
  const A = KL.qa.ask(q, { model });
  assert.equal(A.intent.id, id);
  if (main) assert.equal(A.main, main);
});
test('intent bank size', () => { assert.ok(KL.qa.intents.length >= 350); });
