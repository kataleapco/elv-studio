const test = require('node:test'); const assert = require('node:assert');
const KL = require('./load.cjs');
test('every template generates a complete model', () => {
  for (const t of KL.data.templates) {
    const m = KL.design.generate(KL.design.newProject(t.id));
    assert.ok(m.levels.length >= 1, t.id + ' levels');
    assert.ok(m.devicesTotal > 0, t.id + ' devices');
    const b = KL.boq.build(m);
    assert.ok(b.total > 0, t.id + ' boq');
    assert.ok(m.calcs.length >= 4, t.id + ' calcs');
  }
});
test('adding floors increases quantities and cost', () => {
  const p = KL.design.newProject('office');
  const a = KL.boq.build(KL.design.generate(p)).total;
  p.params.typicalFloors += 5;
  const b = KL.boq.build(KL.design.generate(p)).total;
  assert.ok(b > a);
});
test('hotel keys drive guest-room controllers', () => {
  const p = KL.design.newProject('hotel'); p.params.keys = 240;
  const m = KL.design.generate(p);
  assert.ok(Math.abs(KL.design.sysTotal(m, 'GRMS') - 240) <= 24);
});
