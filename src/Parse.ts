import {URIComponents} from "./index";
import {URLSearchParams} from "url";
import {normalizeComponentEncoding, pctEncChar} from "./encoding";
import {parseMailto} from "./Mailto";

export function parse(uriString: string): URIComponents {
    uriString = uriString.replace(/[\t\n\v\f\r]/g, pctEncChar);
    let result: URIComponents = {
        path: '',
        fragment: undefined,
        host: undefined,
        port: undefined,
        query: undefined,
        reference: undefined,
        scheme: undefined,
        userinfo: undefined,
    };
    if (uriString.includes('#')) {
        result.fragment = '';
    }
    let {
        parsed,
        addedDefaultScheme,
        addedTemporaryHost,
        opaquePath,
        error,
    } = recognizeUrl(uriString);
    if (error || parsed === undefined) {
        result.error = error;
        return result;
    }
    if (typeof parsed.protocol !== undefined && parsed.protocol !== '' && !addedDefaultScheme) {
        result.scheme = String(parsed.protocol).replace(':', '');
    }

    if (typeof parsed.username !== undefined && parsed.username !== '') {
        let userinfo = parsed.username;
        if (parsed.password) {
            userinfo += ':' + parsed.password;
        }
        result.userinfo = userinfo;
    }

    if (typeof parsed.hostname !== undefined && parsed.hostname !== '' && !addedTemporaryHost) {
        result.host = parsed.hostname;
        if (result.host.startsWith('[')) {
            result.host = result.host.substring(1);
            result.host = result.host.slice(0, -1);
        }
    }

    if (typeof parsed.port !== undefined && parsed.port !== '') {
        result.port = Number(parsed.port);
    }

    if (opaquePath) {
        // A non-special scheme keeps "." and ".." only when the path is opaque.
        // A path-absolute is still normalized, so prefer the raw path when it differs.
        const rawPath = pathBeforeQueryAndFragment(uriString);
        if (rawPath.startsWith('/') && rawPath !== parsed.pathname) {
            result.path = rawPath;
        } else {
            result.path = parsed.pathname;
        }
    } else if (typeof parsed.pathname !== undefined && parsed.pathname !== '/') {
        result.path = parsed.pathname;
        if (addedTemporaryHost && result.path.startsWith('/')) {
            result.path = result.path.substring(1);
        }
    }
    if (typeof parsed.search !== undefined && parsed.search !== '') {
        result.query = parsed.search.replace('?', '');
    }

    if (typeof parsed.hash !== undefined && parsed.hash !== '') {
        result.fragment = parsed.hash.replace('#', '');
    }

    if (result.scheme === undefined && result.userinfo === undefined && result.host === undefined && result.port === undefined && !result.path && result.query === undefined) {
        result.reference = "same-document";
    } else if (result.scheme === undefined) {
        result.reference = "relative";
    } else if (result.fragment === undefined) {
        result.reference = "absolute";
    } else {
        result.reference = "uri";
    }
    if (result.userinfo !== undefined) {
        result.userinfo = normalizeComponentEncoding(result.userinfo);
    }
    if (result.host !== undefined) {
        result.host = normalizeComponentEncoding(result.host);
    }
    if (result.path !== undefined) {
        result.path = normalizeComponentEncoding(result.path);
    }
    if (result.query !== undefined) {
        result.query = normalizeComponentEncoding(result.query);
    }
    if (result.fragment !== undefined) {
        result.fragment = normalizeComponentEncoding(result.fragment);
    }
    if (result.scheme === "mailto") {
        parseMailto(result);
    }
    return result;
}

type URlProps = {
    hash: string;
    host: string;
    hostname: string;
    href: string;
    readonly origin: string;
    password: string;
    pathname: string;
    port: string;
    protocol: string;
    search: string;
    readonly searchParams: URLSearchParams;
    username: string;
    toString(): string;
    toJSON(): string;
}

function pathBeforeQueryAndFragment(uriString: string): string {
    const hashIndex = uriString.indexOf('#');
    const withoutFragment = hashIndex === -1 ? uriString : uriString.slice(0, hashIndex);
    const queryIndex = withoutFragment.indexOf('?');
    if (queryIndex === -1) {
        return withoutFragment;
    }
    return withoutFragment.slice(0, queryIndex);
}

function recognizeUrl(uriString: string) {
    let result: {
        parsed: URlProps | undefined,
        addedDefaultScheme: boolean,
        addedTemporaryHost: boolean,
        opaquePath: boolean,
        error: undefined,
    } = {
        parsed: undefined,
        addedDefaultScheme: false,
        addedTemporaryHost: false,
        opaquePath: false,
        error: undefined,
    }
    let firstError: any;
    try {
        result.parsed = new URL(uriString);
        return result;
    } catch (error) {
        firstError = error;
    }
    if (uriString.startsWith('//')) {
        try {
            result.parsed = new URL('https:' + uriString);
            result.addedDefaultScheme = true;
            return result;
        } catch (otherError) {
            result.error = firstError.message;
            return result;
        }
    }
    try {
        // A non-special scheme keeps an opaque path, so "." and ".." survive
        // until resolve(). A special URL such as https:// would remove them first.
        result.parsed = new URL('nonspecial:' + uriString);
        result.addedDefaultScheme = true;
        result.addedTemporaryHost = true;
        result.opaquePath = true;
        return result;
    } catch (otherError) {
    }
    result.error = firstError.message;
    return result;
}
