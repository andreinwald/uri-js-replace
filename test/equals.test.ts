import * as URI from '../src'
import * as OldURI from "uri-js";
import {expect, test} from 'vitest'

test("URI Equals", function () {
    expect(URI.equal("example://a/b/c/%7Bfoo%7D", "eXAMPLE://a/./b/../b/c/%7bfoo%7d")).toBeTruthy();
    expect(URI.equal("http://[::1]:8080/a", "http://[::2]:9090/b")).toBeFalsy();

    // Path, query, and fragment are case-sensitive. Scheme case is not.
    const pairs = [
        ["http://example.com/A", "http://example.com/a"],
        ["http://example.com/?A=B", "http://example.com/?a=b"],
        ["http://example.com/#Foo", "http://example.com/#foo"],
        ["HTTP://Example.com/Foo", "http://example.com/Foo"],
    ];
    for (const [left, right] of pairs) {
        expect.soft(URI.equal(left, right), `${left} vs ${right}`).toBe(OldURI.equal(left, right));
    }

    expect(URI.equal("example://a/b/c/%7Bfoo%7D", "eXAMPLE://a/./b/../b/%63/%7bfoo%7d")).toBe(true);
    expect(URI.equal("http://example.org/~user", "http://example.org/%7euser")).toBe(true);
});

test("IRI Equals", function () {
    expect(URI.equal("example://a/b/c/%7Bfoo%7D/ros\xE9", "eXAMPLE://a/./b/../b/%63/%7bfoo%7d/ros%C3%A9", {iri: true, unicodeSupport: true})).toBe(true);
});

test("HTTP Equals", function () {
    expect(URI.equal("http://abc.com:80/~smith/home.html", "http://abc.com/~smith/home.html")).toBe(true);
    expect(URI.equal("http://ABC.com/%7Esmith/home.html", "http://abc.com/~smith/home.html")).toBe(true);
    expect(URI.equal("http://ABC.com:/%7esmith/home.html", "http://abc.com/~smith/home.html")).toBe(true);
    expect(URI.equal("HTTP://ABC.COM", "http://abc.com/")).toBe(true);
    expect(URI.equal("http://example.com:/", "http://example.com:80/")).toBe(true);
});

test("HTTPS Equals", function () {
    expect(URI.equal("https://example.com", "https://example.com:443/")).toBe(true);
    expect(URI.equal("https://example.com:/", "https://example.com:443/")).toBe(true);
});

test("WS Equal", function () {
    expect(URI.equal("WS://ABC.COM:80/chat#one", "ws://abc.com/chat")).toBe(true);
});

test("WSS Equal", function () {
    expect(URI.equal("WSS://ABC.COM:443/chat#one", "wss://abc.com/chat")).toBe(true);
});
