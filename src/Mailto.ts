import {URIComponents} from "./index";
import {pctEncChar, unescapeComponent} from "./encoding";

const PCT_ENCODED = /%[0-9A-Fa-f]{2}/g;
const MAILTO_UNRESERVED = /^[A-Za-z0-9\-._~\xA0-\u200D\u2010-\u2029\u202F-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF]$/u;
// RFC 5322 atext except RFC 6068 @ : / ? # [ ] & ; =, plus dot and quoted-string marks that URIs allow.
const NOT_LOCAL_PART = /[^A-Za-z0-9!$%'*+\-^_`{|}~.,()<>]/gu;
const NOT_HF = /[^A-Za-z0-9\-._~\xA0-\u200D\u2010-\u2029\u202F-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF!$'()*+,;:@]/gu;
const NOT_DOMAIN = /[^A-Za-z0-9\-._~!$'()*+,;:/]/gu;

export function parseMailto(components: URIComponents): URIComponents {
    const to = components.path ? components.path.split(",") : [];
    components.to = to;
    components.path = undefined;

    if (components.query) {
        let unknownHeaders = false;
        const headers: {[name: string]: string} = {};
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
                    components.subject = unescapeComponent(value);
                    break;
                case "body":
                    components.body = unescapeComponent(value);
                    break;
                default:
                    unknownHeaders = true;
                    headers[unescapeComponent(name)] = unescapeComponent(value);
                    break;
            }
        }
        if (unknownHeaders) {
            components.headers = headers;
        }
    }
    components.query = undefined;

    for (let i = 0; i < to.length; i++) {
        const addr = to[i]!.split("@");
        addr[0] = unescapeComponent(addr[0] ?? "");
        const domain = addr[1];
        if (domain !== undefined) {
            addr[1] = asciiDomain(unescapeComponent(domain).toLowerCase(), components);
        }
        to[i] = addr.join("@");
    }
    return components;
}

export function serializeMailto(components: URIComponents): URIComponents {
    const prepared: URIComponents = {...components};
    const to = components.to ? components.to.slice() : [];
    for (let i = 0; i < to.length; i++) {
        const toAddr = String(to[i]);
        const atIdx = toAddr.lastIndexOf("@");
        if (atIdx === -1) {
            to[i] = encodeMailtoPart(toAddr, NOT_LOCAL_PART);
            continue;
        }
        const localPart = encodeMailtoPart(toAddr.slice(0, atIdx), NOT_LOCAL_PART);
        let domain = asciiDomain(unescapeComponent(toAddr.slice(atIdx + 1)).toLowerCase(), prepared);
        domain = encodeMailtoPart(domain, NOT_DOMAIN);
        to[i] = localPart + "@" + domain;
    }
    prepared.path = to.join(",");

    const headers: {[name: string]: string} = {...(components.headers ?? {})};
    if (components.subject) {
        headers["subject"] = components.subject;
    }
    if (components.body) {
        headers["body"] = components.body;
    }
    const fields: string[] = [];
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

function encodeMailtoPart(value: string, illegal: RegExp): string {
    return value
        .replace(PCT_ENCODED, (encoded) => {
            const decoded = unescapeComponent(encoded);
            return decoded !== encoded && MAILTO_UNRESERVED.test(decoded)
                ? decoded
                : encoded.toUpperCase();
        })
        .replace(illegal, pctEncChar);
}

function asciiDomain(domain: string, components: URIComponents): string {
    // Convert only hostname-shaped domains. HTTP URL parsing would treat
    // @ / : # \\ as URL syntax and change the recipient.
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

function domainToASCII(domain: string): string {
    try {
        return new URL("http://" + domain).hostname;
    } catch {
        return "";
    }
}

function isIdnaHostname(domain: string): boolean {
    // A single numeric label such as 2130706433 is not rewritten as IPv4.
    if (!/[.\u0080-\uFFFF]/.test(domain)) {
        return false;
    }
    return /^[A-Za-z0-9\u0080-\uFFFF](?:[A-Za-z0-9\u0080-\uFFFF-]*[A-Za-z0-9\u0080-\uFFFF])?(?:\.[A-Za-z0-9\u0080-\uFFFF](?:[A-Za-z0-9\u0080-\uFFFF-]*[A-Za-z0-9\u0080-\uFFFF])?)*$/.test(domain);
}
