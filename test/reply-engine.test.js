import test from "node:test";
import assert from "node:assert/strict";
import { classifyComment, makeReply } from "../src/reply-engine.js";

test("classifies greetings and thanks", () => {
  assert.equal(classifyComment("أهلا"), "greeting");
  assert.equal(classifyComment("شكرا"), "thanks");
});

test("flags links for moderation", () => {
  assert.equal(classifyComment("شوف https://example.com"), "moderate");
});

test("generates a reply for an ordinary comment", () => {
  const result = makeReply("الفيديو جميل جدا", { dedupe: false });
  assert.equal(result.action, "reply");
  assert.equal(typeof result.reply, "string");
});

test("ignores empty comments", () => {
  assert.equal(makeReply("   ").action, "ignore");
});
