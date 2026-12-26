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

test("Mailto Parse", function () {
    let components;

    //tests from RFC 6068

    components = URI.parse("mailto:chris@example.com");
    expect(components.error, "error").toBeUndefined();
    expect(components.scheme, "scheme").toBe("mailto");
    expect(components.userinfo, "userinfo").toBeUndefined();
    expect(components.host, "host").toBeUndefined();
    expect(components.port, "port").toBeUndefined();
    expect(components.path, "path").toBeUndefined();
    expect(components.query, "query").toBeUndefined();
    expect(components.fragment, "fragment").toBeUndefined();
    expect(components.to, "to").toEqual(["chris@example.com"]);
    expect(components.subject, "subject").toBeUndefined();
    expect(components.body, "body").toBeUndefined();
    expect(components.headers, "headers").toBeUndefined();

    components = URI.parse("mailto:infobot@example.com?subject=current-issue");
    expect(components.to, "to").toEqual(["infobot@example.com"]);
    expect(components.subject, "subject").toBe("current-issue");

    components = URI.parse("mailto:infobot@example.com?body=send%20current-issue");
    expect(components.to, "to").toEqual(["infobot@example.com"]);
    expect(components.body, "body").toBe("send current-issue");

    components = URI.parse("mailto:infobot@example.com?body=send%20current-issue%0D%0Asend%20index");
    expect(components.to, "to").toEqual(["infobot@example.com"]);
    expect(components.body, "body").toBe("send current-issue\x0D\x0Asend index");

    components = URI.parse("mailto:list@example.org?In-Reply-To=%3C3469A91.D10AF4C@example.com%3E");
    expect(components.to, "to").toEqual(["list@example.org"]);
    expect(components.headers, "headers").toEqual({"In-Reply-To": "<3469A91.D10AF4C@example.com>"});

    components = URI.parse("mailto:majordomo@example.com?body=subscribe%20bamboo-l");
    expect(components.to, "to").toEqual(["majordomo@example.com"]);
    expect(components.body, "body").toBe("subscribe bamboo-l");

    components = URI.parse("mailto:joe@example.com?cc=bob@example.com&body=hello");
    expect(components.to, "to").toEqual(["joe@example.com"]);
    expect(components.body, "body").toBe("hello");
    expect(components.headers, "headers").toEqual({cc: "bob@example.com"});

    components = URI.parse("mailto:joe@example.com?cc=bob@example.com?body=hello");
    // uri-js 4.x removed VALIDATE_SUPPORT, so the original invalid-header assertion is skipped.

    components = URI.parse("mailto:gorby%25kremvax@example.com");
    expect(components.to, "to gorby%kremvax@example.com").toEqual(["gorby%kremvax@example.com"]);

    components = URI.parse("mailto:unlikely%3Faddress@example.com?blat=foop");
    expect(components.to, "to unlikely?address@example.com").toEqual(["unlikely?address@example.com"]);
    expect(components.headers, "headers").toEqual({blat: "foop"});

    components = URI.parse("mailto:Mike%26family@example.org");
    expect(components.to, "to Mike&family@example.org").toEqual(["Mike&family@example.org"]);

    components = URI.parse("mailto:%22not%40me%22@example.org");
    expect(components.to, 'to "not@me"@example.org').toEqual(['"not@me"@example.org']);

    components = URI.parse("mailto:%22oh%5C%5Cno%22@example.org");
    expect(components.to, 'to "oh\\\\no"@example.org').toEqual(['"oh\\\\no"@example.org']);

    components = URI.parse("mailto:%22%5C%5C%5C%22it's%5C%20ugly%5C%5C%5C%22%22@example.org");
    expect(components.to, 'to "\\\\\\"it\'s\\ ugly\\\\\\""@example.org').toEqual(['"\\\\\\"it\'s\\ ugly\\\\\\""@example.org']);

    components = URI.parse("mailto:user@example.org?subject=caf%C3%A9");
    expect(components.to, "to").toEqual(["user@example.org"]);
    expect(components.subject, "subject").toBe("caf\xE9");

    components = URI.parse("mailto:user@example.org?subject=%3D%3Futf-8%3FQ%3Fcaf%3DC3%3DA9%3F%3D");
    expect(components.to, "to").toEqual(["user@example.org"]);
    expect(components.subject, "subject").toBe("=?utf-8?Q?caf=C3=A9?=");

    components = URI.parse("mailto:user@example.org?subject=%3D%3Fiso-8859-1%3FQ%3Fcaf%3DE9%3F%3D");
    expect(components.to, "to").toEqual(["user@example.org"]);
    expect(components.subject, "subject").toBe("=?iso-8859-1?Q?caf=E9?=");

    components = URI.parse("mailto:user@example.org?subject=caf%C3%A9&body=caf%C3%A9");
    expect(components.to, "to").toEqual(["user@example.org"]);
    expect(components.subject, "subject").toBe("caf\xE9");
    expect(components.body, "body").toBe("caf\xE9");

    components = URI.parse("mailto:user@%E7%B4%8D%E8%B1%86.example.org?subject=Test&body=NATTO");
    expect(components.to, "to").toEqual(["user@xn--99zt52a.example.org"]);
    expect(components.subject, "subject").toBe("Test");
    expect(components.body, "body").toBe("NATTO");
});

test("Mailto Serialize", function () {
    //tests from RFC 6068
    expect(URI.serialize({scheme: "mailto", to: ["chris@example.com"]})).toBe("mailto:chris@example.com");
    expect(URI.serialize({scheme: "mailto", to: ["infobot@example.com"], body: "current-issue"})).toBe("mailto:infobot@example.com?body=current-issue");
    expect(URI.serialize({scheme: "mailto", to: ["infobot@example.com"], body: "send current-issue"})).toBe("mailto:infobot@example.com?body=send%20current-issue");
    expect(URI.serialize({scheme: "mailto", to: ["infobot@example.com"], body: "send current-issue\x0D\x0Asend index"})).toBe("mailto:infobot@example.com?body=send%20current-issue%0D%0Asend%20index");
    expect(URI.serialize({scheme: "mailto", to: ["list@example.org"], headers: {"In-Reply-To": "<3469A91.D10AF4C@example.com>"}})).toBe("mailto:list@example.org?In-Reply-To=%3C3469A91.D10AF4C@example.com%3E");
    expect(URI.serialize({scheme: "mailto", to: ["majordomo@example.com"], body: "subscribe bamboo-l"})).toBe("mailto:majordomo@example.com?body=subscribe%20bamboo-l");
    expect(URI.serialize({scheme: "mailto", to: ["joe@example.com"], headers: {cc: "bob@example.com", body: "hello"}})).toBe("mailto:joe@example.com?cc=bob@example.com&body=hello");
    expect(URI.serialize({scheme: "mailto", to: ["gorby%25kremvax@example.com"]})).toBe("mailto:gorby%25kremvax@example.com");
    expect(URI.serialize({scheme: "mailto", to: ["unlikely%3Faddress@example.com"], headers: {blat: "foop"}})).toBe("mailto:unlikely%3Faddress@example.com?blat=foop");
    expect(URI.serialize({scheme: "mailto", to: ["Mike&family@example.org"]})).toBe("mailto:Mike%26family@example.org");
    expect(URI.serialize({scheme: "mailto", to: ['"not@me"@example.org']})).toBe("mailto:%22not%40me%22@example.org");
    expect(URI.serialize({scheme: "mailto", to: ['"oh\\\\no"@example.org']})).toBe("mailto:%22oh%5C%5Cno%22@example.org");
    expect(URI.serialize({scheme: "mailto", to: ['"\\\\\\"it\'s\\ ugly\\\\\\""@example.org']})).toBe("mailto:%22%5C%5C%5C%22it's%5C%20ugly%5C%5C%5C%22%22@example.org");
    expect(URI.serialize({scheme: "mailto", to: ["user@example.org"], subject: "caf\xE9"})).toBe("mailto:user@example.org?subject=caf%C3%A9");
    expect(URI.serialize({scheme: "mailto", to: ["user@example.org"], subject: "=?utf-8?Q?caf=C3=A9?="})).toBe("mailto:user@example.org?subject=%3D%3Futf-8%3FQ%3Fcaf%3DC3%3DA9%3F%3D");
    expect(URI.serialize({scheme: "mailto", to: ["user@example.org"], subject: "=?iso-8859-1?Q?caf=E9?="})).toBe("mailto:user@example.org?subject=%3D%3Fiso-8859-1%3FQ%3Fcaf%3DE9%3F%3D");
    expect(URI.serialize({scheme: "mailto", to: ["user@example.org"], subject: "caf\xE9", body: "caf\xE9"})).toBe("mailto:user@example.org?subject=caf%C3%A9&body=caf%C3%A9");
    expect(URI.serialize({scheme: "mailto", to: ["us\xE9r@\u7d0d\u8c46.example.org"], subject: "Test", body: "NATTO"})).toBe("mailto:us%C3%A9r@xn--99zt52a.example.org?subject=Test&body=NATTO");
});

test("Mailto Equals", function () {
    //tests from RFC 6068
    expect(URI.equal("mailto:addr1@an.example,addr2@an.example", "mailto:?to=addr1@an.example,addr2@an.example")).toBe(true);
    expect(URI.equal("mailto:?to=addr1@an.example,addr2@an.example", "mailto:addr1@an.example?to=addr2@an.example")).toBe(true);
});
