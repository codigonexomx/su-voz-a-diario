"use strict";

// Parse the same HTML fragments as the former Cheerio wrapper, using parse5
// directly. All selectors here are fixed class names from the passage format.
const { parseFragment, serialize } = require("parse5");
const headings = new Set(["s", "s1", "s2", "s3", "heading"]);
const notes = new Set(["f", "note", "footnote"]);
const references = new Set(["r", "x", "crossreference"]);

function textOf(node) {
  const stack = [node], pieces = [];
  while (stack.length) {
    const item = stack.pop();
    if (item.nodeName === "#text") pieces.push(item.value);
    else if (item.childNodes) {
      for (let i = item.childNodes.length - 1; i >= 0; i--) stack.push(item.childNodes[i]);
    }
  }
  return pieces.join("").trim();
}

function verseMarkup(prefix, body, markers = true) {
  const subtitles = [], footnotes = [], crossReferences = [];
  function clean(node, collectNotes) {
    const parts = [];
    for (const child of node.childNodes || []) {
      const classes = child.attrs?.find(attr => attr.name === "class")?.value.split(/\s+/) || [];
      const cross = classes.some(c => references.has(c));
      if (classes.some(c => headings.has(c))) {
        subtitles.push(textOf(child));
      } else if (collectNotes && (cross || classes.some(c => notes.has(c)))) {
        const text = textOf(child);
        if (text) {
          (cross ? crossReferences : footnotes).push(text);
          if (markers) parts.push({ nodeName: "#text", parentNode: node,
            value: ` [[REF:${cross ? "c" : "f"}:${encodeURIComponent(text)}]] ` });
        }
      } else {
        if (child.childNodes) clean(child, collectNotes);
        parts.push(child);
      }
    }
    node.childNodes = parts;
  }
  if (prefix) clean(parseFragment(prefix), false);
  const fragment = parseFragment(body);
  clean(fragment, true);
  return { cleanVerseHtml: serialize(fragment), subtitles, footnotes, crossReferences };
}
module.exports = { verseMarkup };
