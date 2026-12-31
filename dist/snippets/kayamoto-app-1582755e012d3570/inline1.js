
let tutorScriptPromise = null;
function loadTutorIsland() {
  if (window.KayaTutor) return Promise.resolve();
  if (!tutorScriptPromise) {
    tutorScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "/islands/tutor-island.js";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("tutor island failed"));
      document.head.appendChild(s);
    });
  }
  return tutorScriptPromise;
}
export function mount_or_update_tutor(el, mood, phase, talking, accent, reduced, eventKey) {
  if (!el) return;
  loadTutorIsland().then(() => {
    const props = { mood, phase, talking, accent, reduced, eventKey };
    if (!el.dataset.tutorMounted) {
      if (window.KayaTutor && window.KayaTutor.mount(el, props)) {
        el.dataset.tutorMounted = "1";
      }
    } else if (window.KayaTutor) {
      window.KayaTutor.update(el, props);
    }
  }).catch(() => {});
}
export function destroy_tutor(el) {
  if (el && window.KayaTutor) {
    window.KayaTutor.destroy(el);
    delete el.dataset.tutorMounted;
  }
}
export function speak_text(text, enabled) {
  try {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    if (!enabled || !text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0;
    window.speechSynthesis.speak(u);
  } catch {}
}
