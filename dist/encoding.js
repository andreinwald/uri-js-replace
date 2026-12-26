"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.escapeComponent = escapeComponent;
exports.unescapeComponent = unescapeComponent;
exports.normalizeComponentEncoding = normalizeComponentEncoding;
exports.pctEncChar = pctEncChar;
const util_1 = require("util");
const utf8Encoder = new util_1.TextEncoder();
const utf8Decoder = new util_1.TextDecoder("utf-8", { fatal: true });
const PCT_ENCODED = /%[0-9A-Fa-f]{2}/g;
const UNRESERVED = /^[A-Za-z0-9\-._~]$/;
const URI_ESCAPE = /[^A-Za-z0-9\-._~!$&'()*+,;=]/gu;
const IRI_ESCAPE = /[^A-Za-z0-9\-._~\xA0-\u200D\u2010-\u2029\u202F-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF!$&'()*+,;=]/gu;
function escapeComponent(str, options) {
    if (!str) {
        return str;
    }
    const pattern = (options === null || options === void 0 ? void 0 : options.iri) ? IRI_ESCAPE : URI_ESCAPE;
    return str.toString().replace(pattern, pctEncChar);
}
function unescapeComponent(str, options) {
    if (!str) {
        return str;
    }
    void options;
    return str.toString().replace(/(?:%[0-9A-Fa-f]{2})+/g, decodePercentRun);
}
function normalizeComponentEncoding(value) {
    return value.replace(PCT_ENCODED, (encoded) => {
        const decoded = decodeAsciiPercent(encoded);
        if (decoded !== undefined && UNRESERVED.test(decoded)) {
            return decoded;
        }
        return encoded.toUpperCase();
    });
}
function pctEncChar(chr) {
    let encoded = "";
    for (const byte of utf8Encoder.encode(chr)) {
        encoded += "%" + byte.toString(16).toUpperCase().padStart(2, "0");
    }
    return encoded;
}
function decodePercentRun(run) {
    const bytes = [];
    for (let i = 0; i < run.length; i += 3) {
        bytes.push(parseInt(run.slice(i + 1, i + 3), 16));
    }
    try {
        return utf8Decoder.decode(Uint8Array.from(bytes));
    }
    catch {
        return run;
    }
}
function decodeAsciiPercent(encoded) {
    const code = parseInt(encoded.slice(1), 16);
    if (code < 128) {
        return String.fromCharCode(code);
    }
    return undefined;
}
