"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseMailto = parseMailto;
exports.serializeMailto = serializeMailto;
const encoding_1 = require("./encoding");
const PCT_ENCODED = /%[0-9A-Fa-f]{2}/g;
const MAILTO_UNRESERVED = /^[A-Za-z0-9\-._~\xA0-\u200D\u2010-\u2029\u202F-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF]$/u;
const NOT_LOCAL_PART = /[^A-Za-z0-9!$%'*+\-^_`{|}~.,()<>]/gu;
const NOT_HF = /[^A-Za-z0-9\-._~\xA0-\u200D\u2010-\u2029\u202F-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF!$'()*+,;:@]/gu;
const NOT_DOMAIN = /[^A-Za-z0-9\-._~!$'()*+,;:/]/gu;
function parseMailto(components) {
    var _a;
    const to = components.path ? components.path.split(",") : [];
    components.to = to;
    components.path = undefined;
    if (components.query) {
        let unknownHeaders = false;
        const headers = {};
        for (const hfield of components.query.split("&")) {
            const eq = hfield.indexOf("=");
            const name = eq === -1 ? hfield : hfield.slice(0, eq);
            const value = eq === -1 ? undefined : hfield.slice(eq + 1);
            if (value === undefined) {
                continue;
            }
            switch (name) {
                case "to":
                    for (const addr of value.split(",")) {
                        to.push(addr);
                    }
                    break;
                case "subject":
                    components.subject = (0, encoding_1.unescapeComponent)(value);
                    break;
                case "body":
                    components.body = (0, encoding_1.unescapeComponent)(value);
                    break;
                default:
                    unknownHeaders = true;
                    headers[(0, encoding_1.unescapeComponent)(name)] = (0, encoding_1.unescapeComponent)(value);
                    break;
            }
        }
        if (unknownHeaders) {
            components.headers = headers;
        }
    }
    components.query = undefined;
    for (let i = 0; i < to.length; i++) {
        const addr = to[i].split("@");
        addr[0] = (0, encoding_1.unescapeComponent)((_a = addr[0]) !== null && _a !== void 0 ? _a : "");
        const domain = addr[1];
        if (domain !== undefined) {
            addr[1] = asciiDomain((0, encoding_1.unescapeComponent)(domain).toLowerCase(), components);
        }
        to[i] = addr.join("@");
    }
    return components;
}
function serializeMailto(components) {
    var _a;
    const prepared = { ...components };
    const to = components.to ? components.to.slice() : [];
    for (let i = 0; i < to.length; i++) {
        const toAddr = String(to[i]);
        const atIdx = toAddr.lastIndexOf("@");
        if (atIdx === -1) {
            to[i] = encodeMailtoPart(toAddr, NOT_LOCAL_PART);
            continue;
        }
        const localPart = encodeMailtoPart(toAddr.slice(0, atIdx), NOT_LOCAL_PART);
        let domain = asciiDomain((0, encoding_1.unescapeComponent)(toAddr.slice(atIdx + 1)).toLowerCase(), prepared);
        domain = encodeMailtoPart(domain, NOT_DOMAIN);
        to[i] = localPart + "@" + domain;
    }
    prepared.path = to.join(",");
    const headers = { ...((_a = components.headers) !== null && _a !== void 0 ? _a : {}) };
    if (components.subject) {
        headers["subject"] = components.subject;
    }
    if (components.body) {
        headers["body"] = components.body;
    }
    const fields = [];
    for (const name of Object.keys(headers)) {
        const value = headers[name];
        if (value !== undefined) {
            fields.push(encodeMailtoPart(name, NOT_HF) + "=" + encodeMailtoPart(value, NOT_HF));
        }
    }
    if (fields.length) {
        prepared.query = fields.join("&");
    }
    return prepared;
}
function encodeMailtoPart(value, illegal) {
    return value
        .replace(PCT_ENCODED, (encoded) => {
        const decoded = (0, encoding_1.unescapeComponent)(encoded);
        return decoded !== encoded && MAILTO_UNRESERVED.test(decoded)
            ? decoded
            : encoded.toUpperCase();
    })
        .replace(illegal, encoding_1.pctEncChar);
}
function asciiDomain(domain, components) {
    if (!isIdnaHostname(domain)) {
        return domain;
    }
    const ascii = domainToASCII(domain);
    if (!ascii) {
        components.error = components.error || "Email address's domain name can not be converted to ASCII via punycode: " + domain;
        return domain;
    }
    return ascii;
}
function domainToASCII(domain) {
    try {
        return new URL("http://" + domain).hostname;
    }
    catch {
        return "";
    }
}
function isIdnaHostname(domain) {
    if (!/[.\u0080-\uFFFF]/.test(domain)) {
        return false;
    }
    return /^[A-Za-z0-9\u0080-\uFFFF](?:[A-Za-z0-9\u0080-\uFFFF-]*[A-Za-z0-9\u0080-\uFFFF])?(?:\.[A-Za-z0-9\u0080-\uFFFF](?:[A-Za-z0-9\u0080-\uFFFF-]*[A-Za-z0-9\u0080-\uFFFF])?)*$/.test(domain);
}
