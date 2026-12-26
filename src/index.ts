import {serialize} from "./Serialize";
import {parse} from "./Parse";

export {escapeComponent, unescapeComponent} from "./encoding";
export * from "./Resolve";
export * from "./Serialize";
export * from "./Parse";

export function equal(uriA: URIComponents | string, uriB: URIComponents | string): boolean {
    let processedA;
    let processedB;

    if (typeof uriA === "string") {
        processedA = serialize(parse(uriA));
    } else {
        processedA = serialize(uriA);
    }
    if (typeof uriB === "string") {
        processedB = serialize(parse(uriB));
    } else {
        processedB = serialize(uriB);
    }
    return percentEncodingCase(processedA) === percentEncodingCase(processedB);
}

function percentEncodingCase(uri: string): string {
    return uri.replace(/%[0-9A-Fa-f]{2}/g, (match) => match.toUpperCase());
}


export function normalize(uri: URIComponents): URIComponents;
export function normalize(uri: string): string;
export function normalize(uri: URIComponents | string): URIComponents | string {
    if (typeof uri === "string") {
        return serialize(parse(uri));
    } else {
        return parse(serialize(uri));
    }
}


export interface URIComponents {
    scheme?: string | undefined;
    userinfo?: string | undefined;
    host?: string | undefined;
    port?: number | string | undefined;
    path?: string | undefined;
    query?: string | undefined;
    fragment?: string | undefined;
    reference?: string | undefined;
    error?: string | undefined;
    to?: string[] | undefined;
    subject?: string | undefined;
    body?: string | undefined;
    headers?: {[name: string]: string} | undefined;
    nid?: string | undefined;
    nss?: string | undefined;
    uuid?: string | undefined;
}

export interface URIOptions {
    scheme?: string | undefined;
    reference?: string | undefined;
    tolerant?: boolean | undefined;
    absolutePath?: boolean | undefined;
    iri?: boolean | undefined;
    unicodeSupport?: boolean | undefined;
    domainHost?: boolean | undefined;
}

