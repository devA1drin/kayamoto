
let cmScriptPromise = null;
function loadCmIsland() {
  if (window.KayaCodeEditor) return Promise.resolve();
  if (!cmScriptPromise) {
    cmScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "/islands/codemirror-island.js";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("codemirror island failed"));
      document.head.appendChild(s);
    });
  }
  return cmScriptPromise;
}
export function mount_cm(el, value, lang, onChange) {
  if (!el) return;
  loadCmIsland().then(() => {
    if (window.KayaCodeEditor) window.KayaCodeEditor.mount(el, value, lang, onChange);
  }).catch(() => {});
}
export function set_cm_value(el, value) {
  if (el && window.KayaCodeEditor) window.KayaCodeEditor.setValue(el, value);
}
export function destroy_cm(el) {
  if (el && window.KayaCodeEditor) window.KayaCodeEditor.destroy(el);
}
