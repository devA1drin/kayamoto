
export function paint_lesson_highlights(subject, passages) {
  try {
    if (!window.CSS || !CSS.highlights || !window.Highlight) return;
    const root = document.querySelector(`[data-note-scope="${subject}"]`);
    if (!root || !passages || !passages.length) { CSS.highlights.delete("kaya-note"); return; }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => n.parentElement?.closest("[data-notes-panel],.term-tip") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const map = []; let text = "";
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      for (let i = 0; i < n.data.length; i++) {
        const ch = /\s/.test(n.data[i]) ? " " : n.data[i];
        if (ch === " " && (text.endsWith(" ") || !text.length)) continue;
        text += ch; map.push({ node: n, offset: i });
      }
    }
    const ranges = [];
    for (const p of passages) {
      let from = 0;
      for (let at = text.indexOf(p, from); at !== -1 && ranges.length < 200; at = text.indexOf(p, from)) {
        const a = map[at], b = map[at + p.length - 1];
        const r = document.createRange();
        r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset + 1);
        ranges.push(r);
        from = at + p.length;
      }
    }
    CSS.highlights.set("kaya-note", new window.Highlight(...ranges));
  } catch {}
}

export function clear_lesson_highlights() {
  try { if (window.CSS && CSS.highlights) CSS.highlights.delete("kaya-note"); } catch {}
}

export function get_selected_lesson_text(subject) {
  try {
    const sel = window.getSelection();
    const scope = document.querySelector(`[data-note-scope="${subject}"]`);
    if (!sel || !scope || !sel.rangeCount || sel.isCollapsed) return "";
    const node = sel.getRangeAt(0).commonAncestorContainer;
    if (!scope.contains(node) || scope.querySelector("[data-notes-panel]")?.contains(node)) return "";
    return sel.toString().replace(/\s+/g, " ").trim();
  } catch { return ""; }
}
