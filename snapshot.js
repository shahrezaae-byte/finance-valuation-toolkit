// Preserve file:// support. No network or data provider is required for this step.
const fs = require('node:fs');
const path = require('node:path');
for (const name of ['markets','news']) {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname,'data',name+'.json'),'utf8'));
  fs.writeFileSync(path.join(__dirname,'data',name+'.js'), 'window.'+name+'Snapshot='+JSON.stringify(data)+';\n');
}
