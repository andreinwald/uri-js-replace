import * as URI from '../src'
import * as OldURI from "uri-js";
import {expect, test} from 'vitest'

test("mailto serialize uses the to addresses", function () {
    const components = {scheme: "mailto", to: ["ada@example.com"]};
    expect(URI.serialize(components)).toBe("mailto:ada@example.com");
    expect(URI.serialize(components)).toStrictEqual(OldURI.serialize(components));
    expect(URI.parse("mailto:ada@example.com")).toStrictEqual(OldURI.parse("mailto:ada@example.com"));
    expect(URI.normalize("mailto:Joe@Example.COM")).toBe("mailto:Joe@example.com");
});

test("mailto normalize matches uri-js", function () {
    const uriStrings = [
        "mailto:chris@example.com",
        "mailto:joe@example.com?cc=bob@example.com&body=hello",
        "mailto:list@example.org?In-Reply-To=%3C3469A91.D10AF4C@example.com%3E",
        "mailto:one@example.com,two@example.com?subject=Hey&body=Sign%20me%20up!",
    ];

    for (const uriString of uriStrings) {
        expect(URI.normalize(uriString), `Normalizing "${uriString}" result`)
            .toStrictEqual(OldURI.normalize(uriString));
    }
});

test("mailto parse keeps the original recipient domain", function () {
    const cases: Array<[string, string, string]> = [
        ["mailto:user@evil.com%40example.com", "user@evil.com@example.com", "evil.com"],
        ["mailto:user@example.com%40evil.com", "user@example.com@evil.com", "example.com"],
        ["mailto:user@example.com/foo", "user@example.com/foo", "example.com/foo"],
        ["mailto:user@example.com%2Fevil.com", "user@example.com/evil.com", "evil.com"],
        ["mailto:user@example.com:25", "user@example.com:25", "example.com:25"],
        ["mailto:user@example.com%5cevil.com", "user@example.com\\evil.com", "evil.com"],
        ["mailto:user@example.com%23x", "user@example.com#x", "example.com%23x"],
        ["mailto:user@2130706433", "user@2130706433", "2130706433"],
    ];

    for (const [uriString, recipient, preserved] of cases) {
        expect(URI.parse(uriString).to, uriString).toEqual([recipient]);
        expect(URI.normalize(uriString), uriString).toContain(preserved);
    }
});

test("mailto serialize keeps addresses without inventing or truncating", function () {
    expect(URI.serialize({scheme: "mailto", to: ["no-at-sign"]}))
        .toBe("mailto:no-at-sign");
    expect(URI.serialize({scheme: "mailto", to: ["user@example.com/evil.com"]}))
        .toBe("mailto:user@example.com/evil.com");
    expect(URI.serialize({scheme: "mailto", to: ["user@example.com:25"]}))
        .toBe("mailto:user@example.com:25");
    expect(URI.serialize({scheme: "mailto", to: ["user@example.com#x"]}))
        .toBe("mailto:user@example.com%23x");
    expect(URI.serialize({scheme: "mailto", to: ["user@example.com\\evil.com"]}))
        .toBe("mailto:user@example.com%5Cevil.com");
});
