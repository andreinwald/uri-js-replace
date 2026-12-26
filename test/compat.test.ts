import * as URI from '../src'
import * as OldURI from "uri-js";
import {expect, test} from 'vitest'

test("escapeComponent and unescapeComponent match uri-js", function () {
    expect(URI.escapeComponent("a b")).toBe("a%20b");
    expect(URI.unescapeComponent("a%20b")).toBe("a b");
    for (const value of ["a b", "a/b", "!*'()", "café", "%20", "a+b"]) {
        expect(URI.escapeComponent(value), value).toBe(OldURI.escapeComponent(value));
        expect(URI.unescapeComponent(value), value).toBe(OldURI.unescapeComponent(value));
    }
});

test("Escape Component", function () {
    for (let d = 0; d <= 129; ++d) {
        const chr = String.fromCharCode(d);
        if (!chr.match(/[$&+,;=]/)) {
            expect(URI.escapeComponent(chr), chr).toBe(encodeURIComponent(chr));
        } else {
            expect(URI.escapeComponent(chr), chr).toBe(chr);
        }
    }
    expect(URI.escapeComponent("\u00c0")).toBe(encodeURIComponent("\u00c0"));
    expect(URI.escapeComponent("\u07ff")).toBe(encodeURIComponent("\u07ff"));
    expect(URI.escapeComponent("\u0800")).toBe(encodeURIComponent("\u0800"));
    expect(URI.escapeComponent("\u30a2")).toBe(encodeURIComponent("\u30a2"));
});

test("Unescape Component", function () {
    for (let d = 0; d <= 129; ++d) {
        const chr = String.fromCharCode(d);
        expect(URI.unescapeComponent(encodeURIComponent(chr)), chr).toBe(chr);
    }
    expect(URI.unescapeComponent(encodeURIComponent("\u00c0"))).toBe("\u00c0");
    expect(URI.unescapeComponent(encodeURIComponent("\u07ff"))).toBe("\u07ff");
    expect(URI.unescapeComponent(encodeURIComponent("\u0800"))).toBe("\u0800");
    expect(URI.unescapeComponent(encodeURIComponent("\u30a2"))).toBe("\u30a2");
});

test("escapeComponent encodes non-BMP characters as UTF-8", function () {
    expect(URI.escapeComponent("😀")).toBe("%F0%9F%98%80");
    expect(URI.unescapeComponent(URI.escapeComponent("😀"))).toBe("😀");
    expect(URI.escapeComponent("a😀b")).toBe("a%F0%9F%98%80b");
});

test("equal treats unreserved percent-encoding as the same character", function () {
    expect(URI.equal("http://example.com/%7Eada", "http://example.com/~ada")).toBe(true);
    expect(URI.equal("http://example.com/%7Eada", "http://example.com/~ada"))
        .toBe(OldURI.equal("http://example.com/%7Eada", "http://example.com/~ada"));
});

test("equal keeps an empty fragment distinct", function () {
    expect(URI.equal("schema.json#", "schema.json")).toBe(false);
    expect(URI.equal("schema.json#", "schema.json"))
        .toBe(OldURI.equal("schema.json#", "schema.json"));
    expect(URI.normalize("schema.json#")).toBe("schema.json#");
});

test("normalize keeps the slash on a host-only http URI", function () {
    expect(URI.normalize("http://example.com")).toBe("http://example.com/");
    expect(URI.normalize("http://example.com")).toBe(OldURI.normalize("http://example.com"));
});
