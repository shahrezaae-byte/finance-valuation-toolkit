// Keep a browser draft plus portable, versioned snapshots for file:// users.
const LocalModel = (() => {
  'use strict';
  function download(filename, type, content) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([content], {type}));
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  }
  function encode(kind, data) {
    return JSON.stringify({kind, version:1, data}, null, 2);
  }
  function decode(kind, text, validate) {
    const file = JSON.parse(text);
    if (file?.kind !== kind || file.version !== 1 || !validate(file.data))
      throw Error('Choose a version 1 ' + kind + ' file. Your current inputs are unchanged.');
    return file.data;
  }
  function attach(kind, get, set, validate) {
    const key = 'finance-toolkit.' + kind + '.v1';
    const status = document.getElementById('saveStatus');
    const picker = document.getElementById('loadModel');
    const say = text => { status.textContent = text; };
    function save(message = 'Draft saved in this browser') {
      try {
        localStorage.setItem(key, encode(kind,get()));
        say(message);
      } catch {
        say('Browser storage unavailable. Save a model file before leaving.');
      }
    }
    document.getElementById('saveModel').onclick = () => {
      download(kind + '.json','application/json', encode(kind,get()));
      say('Model file exported. Use Load model to reopen it.');
    };
    document.getElementById('pickModel').onclick = () => picker.click();
    picker.onchange = async () => {
      const file = picker.files[0];
      if (!file) return;
      picker.value = '';
      try {
        if (file.size > 2_000_000) throw Error('Model file exceeds 2 MB.');
        const data = decode(kind, await file.text(), validate);
        set(data);
        save('Loaded file and saved browser draft');
      } catch (e) {
        say(e instanceof SyntaxError ? 'Invalid JSON. Current inputs preserved.' : e.message);
      }
    };
    try {
      const draft = localStorage.getItem(key);
      if (draft) {
        set(decode(kind, draft, validate));
        say('Restored browser draft');
      } else say('Edits save in this browser when storage is available');
    } catch {
      say('No readable local draft. Save a model file to keep your work.');
    }
    return save;
  }
  return {attach, download, encode, decode};
})();
if (typeof module !== 'undefined') module.exports = LocalModel;
