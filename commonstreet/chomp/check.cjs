const assert = require('node:assert/strict');
const rules = require('./rules.js');
const settings = require('./settings.json');
assert.deepEqual(rules.defaults, settings);
const version = {name:'Reef',rules:settings};
assert.deepEqual(rules.decode(rules.encode(version)),version);
for (const [field,[,lo,hi]] of Object.entries(rules.fields)) {
  for(const value of [lo-1,hi+1,lo+.5,String(lo),null]){
    assert.equal(rules.clean({...version,rules:{...settings,[field]:value}}),null);
  }
}
assert.equal(rules.decode('%invalid'),null);
console.log('Chomp settings and launch checks passed');
