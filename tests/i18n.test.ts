import assert from "node:assert/strict";
import { test } from "node:test";
import {
  failure,
  isErrorKey,
  localizeError,
  messages,
  parseLocale,
  parseTheme,
  translate,
} from "../lib/i18n.ts";

test("every locale defines the same non-empty messages", () => {
  const keys = Object.keys(messages.tr).sort();
  assert.deepEqual(Object.keys(messages.en).sort(), keys);
  for (const locale of [messages.tr, messages.en])
    for (const value of Object.values(locale)) assert.ok(value.trim());
});

test("translates and fills placeholders", () => {
  assert.equal(translate("tr", "clear"), "Temizle");
  assert.equal(translate("en", "clear"), "Clear");
  assert.equal(
    translate("en", "stats", { words: 2, chars: 9 }),
    "2 words, 9 characters",
  );
});

test("falls back to Turkish and the dark theme for unknown preferences", () => {
  assert.equal(parseLocale("en"), "en");
  assert.equal(parseLocale("de"), "tr");
  assert.equal(parseLocale(undefined), "tr");
  assert.equal(parseTheme("light"), "light");
  assert.equal(parseTheme("blue"), "dark");
  assert.equal(parseTheme(undefined), "dark");
});

test("localizes keyed errors and hides unknown messages", () => {
  assert.equal(localizeError("tr", failure("imageEmpty")), "Dosya boş.");
  assert.equal(localizeError("en", failure("imageEmpty")), "The file is empty.");
  assert.equal(
    localizeError("en", new Error("internal detail")),
    translate("en", "genericError"),
  );
  assert.equal(localizeError("tr", "imageEmpty"), "Dosya boş.");
  assert.equal(localizeError("tr", 42), translate("tr", "genericError"));
  assert.ok(isErrorKey("cloudConsent"));
  assert.ok(!isErrorKey("clear"));
});
