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
