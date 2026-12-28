// api/_modelJson.js
// Reading the JSON object out of a model reply.

/**
 * The first complete JSON object in a reply, as text, or null.
 *
 * The model sometimes adds a note after the object. Parsing the whole reply
 * then failed, which cost a second model call or lost the answer. Braces inside
 * strings don't count, and a reply cut off partway has no complete object: a
 * finished inner object is never returned in its place.
 */
function firstJsonObject(reply) {
  const text = String(reply ?? "");
  // An array is not the object that was asked for, so don't dig one out of it.
  if (/^\s*\[/.test(text)) return null;
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

/** Parse the first complete object in a reply. Throws when there isn't one. */
export function parseModelJson(reply) {
  const object = firstJsonObject(reply);
  if (object === null) throw new SyntaxError("no complete JSON object in reply");
  return JSON.parse(object);
}
