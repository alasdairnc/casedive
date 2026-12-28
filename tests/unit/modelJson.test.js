import { describe, expect, it } from "vitest";
import { parseModelJson } from "../../api/_modelJson.js";

describe("parseModelJson", () => {
  it.each([
    ["the object alone", '{"a":{"b":1}}'],
    ["a note after it", '{"a":{"b":1}}\n\n**Note:** ignore {this} and {"c":2}'],
    ["text before it", 'Here is the JSON:\n{"a":{"b":1}}'],
  ])("reads %s", (_, reply) => {
    expect(parseModelJson(reply)).toEqual({ a: { b: 1 } });
  });

  it("ignores braces, quotes and backslashes inside strings", () => {
    const value = { a: 'a } brace, a "quote" and a \\', b: "{" };
    expect(parseModelJson(`${JSON.stringify(value)} note }`)).toEqual(value);
  });

  it.each([
    ["cut off after a finished inner object", '{"a":[{"b":1}],"c":"x'],
    ["cut off just before the end", '{"a":{"b":1}'],
    ["cut off inside a string that has a brace", '{"a":"x}'],
    ["an array", '[{"a":1}]'],
    ["no object", "I can't help with that."],
    ["empty", ""],
    ["missing", undefined],
    ["not valid JSON", "{a: 1}"],
  ])("throws on a reply that is %s", (_, reply) => {
    expect(() => parseModelJson(reply)).toThrow(SyntaxError);
  });
});
