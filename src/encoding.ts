import {TextDecoder, TextEncoder} from "util";
import {URIOptions} from "./index";

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder("utf-8", {fatal: true});

const PCT_ENCODED = /%[0-9A-Fa-f]{2}/g;
const UNRESERVED = /^[A-Za-z0-9\-._~]$/;
// uri-js escapeComponent leaves unreserved characters and sub-delims unchanged.
const URI_ESCAPE = /[^A-Za-z0-9\-._~!$&'()*+,;=]/gu;
const IRI_ESCAPE = /[^A-Za-z0-9\-._~\xA0-\u200D\u2010-\u2029\u202F-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF!$&'()*+,;=]/gu;

export function escapeComponent(str: string, options?: URIOptions): string {
    if (!str) {
        return str;
    }
    const pattern = options?.iri ? IRI_ESCAPE : URI_ESCAPE;
    return str.toString().replace(pattern, pctEncChar);
}

export function unescapeComponent(str: string, options?: URIOptions): string {
    if (!str) {
        return str;
    }
    // uri-js accepts options for IRI mode; percent-decoding is the same either way.
    void options;
    return str.toString().replace(/(?:%[0-9A-Fa-f]{2})+/g, decodePercentRun);
}

export function normalizeComponentEncoding(value: string): string {
    return value.replace(PCT_ENCODED, (encoded) => {
        const decoded = decodeAsciiPercent(encoded);
        if (decoded !== undefined && UNRESERVED.test(decoded)) {
            return decoded;
        }
        return encoded.toUpperCase();
    });
}

export function pctEncChar(chr: string): string {
    let encoded = "";
    for (const byte of utf8Encoder.encode(chr)) {
        encoded += "%" + byte.toString(16).toUpperCase().padStart(2, "0");
    }
    return encoded;
}

function decodePercentRun(run: string): string {
    const bytes: number[] = [];
    for (let i = 0; i < run.length; i += 3) {
        bytes.push(parseInt(run.slice(i + 1, i + 3), 16));
    }
    try {
        return utf8Decoder.decode(Uint8Array.from(bytes));
    } catch {
        return run;
    }
}

function decodeAsciiPercent(encoded: string): string | undefined {
    const code = parseInt(encoded.slice(1), 16);
    if (code < 128) {
        return String.fromCharCode(code);
    }
    return undefined;
}
