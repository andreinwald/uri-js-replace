"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serialize = serialize;
const Mailto_1 = require("./Mailto");
function serialize(components) {
    var _a;
    if (components.scheme !== undefined && components.scheme.toLowerCase() === "mailto") {
        components = (0, Mailto_1.serializeMailto)(components);
    }
    if (components.scheme !== undefined && components.scheme.toLowerCase() === "urn" && components.nid && (components.nss || components.uuid)) {
        components = { ...components, path: components.nid + ":" + ((_a = components.uuid) !== null && _a !== void 0 ? _a : components.nss) };
    }
    if (components.scheme !== undefined && (components.scheme.toLowerCase() === "ws" || components.scheme.toLowerCase() === "wss")) {
        const scheme = components.scheme.toLowerCase();
        components = { ...components, fragment: undefined };
        if ((scheme === "ws" && Number(components.port) === 80) || (scheme === "wss" && Number(components.port) === 443) || components.port === "") {
            components.port = undefined;
        }
    }
    let buildResult = buildStartUrl(components);
    let urlBuilder;
    try {
        urlBuilder = new URL(buildResult.startUrl);
    }
    catch (error) {
        if (error.message) {
            console.error(error.message + ' ' + buildResult.startUrl);
        }
        return '';
    }
    if (components.scheme !== undefined && !buildResult.temporarySchemeAndHostUsed && !buildResult.temporarySchemeUsed) {
        urlBuilder.protocol = components.scheme.toLowerCase();
    }
    else {
        urlBuilder.protocol = '';
    }
    if (components.host !== undefined && !buildResult.temporarySchemeAndHostUsed && !buildResult.temporaryHostUsed) {
        urlBuilder.host = bracketIpv6Host(components.host);
    }
    else {
        urlBuilder.host = '';
    }
    if (components.port) {
        urlBuilder.port = String(components.port);
    }
    if (components.path) {
        urlBuilder.pathname = components.path;
    }
    if (components.userinfo) {
        let parts = components.userinfo.split(':');
        if (parts[0]) {
            urlBuilder.username = parts[0];
        }
        if (parts[1]) {
            urlBuilder.password = parts[1];
        }
    }
    if (components.query) {
        urlBuilder.search = components.query;
    }
    if (components.fragment !== undefined) {
        urlBuilder.hash = components.fragment === "" ? "#" : components.fragment;
    }
    let result = urlBuilder.toString();
    const scheme = components.scheme !== undefined ? components.scheme.toLowerCase() : undefined;
    const httpLike = scheme === "http" || scheme === "https";
    if (!httpLike && !components.path && result.endsWith('/')) {
        result = result.slice(0, -1);
    }
    if (buildResult.temporarySchemeAndHostUsed) {
        result = result.replace(temporarySchemeAndHost, '');
        if (result.startsWith('/') && !(components.path && components.path.startsWith('/'))) {
            result = result.slice(1);
        }
    }
    if (buildResult.temporaryHostUsed) {
        result = result.replace(temporaryHost, '');
    }
    if (buildResult.temporarySchemeUsed) {
        result = result.replace(temporaryScheme, '');
    }
    return result;
}
const temporaryScheme = 'https:';
const temporaryHost = '_remove_me_host_';
const temporarySchemeAndHost = temporaryScheme + '//' + temporaryHost;
function bracketIpv6Host(host) {
    if (host.startsWith('[') && host.endsWith(']')) {
        return host;
    }
    if (host.includes(':')) {
        return '[' + host + ']';
    }
    return host;
}
function buildStartUrl(components) {
    let result = {
        startUrl: '',
        temporaryHostUsed: false,
        temporarySchemeUsed: false,
        temporarySchemeAndHostUsed: false,
    };
    if (components.scheme && components.host) {
        result.startUrl = components.scheme + '://' + bracketIpv6Host(components.host);
        return result;
    }
    if (components.host) {
        result.temporarySchemeUsed = true;
        result.startUrl = temporaryScheme + bracketIpv6Host(components.host);
        return result;
    }
    if (components.scheme) {
        if (components.path) {
            result.startUrl = components.scheme + ':' + components.path;
            return result;
        }
        result.temporaryHostUsed = true;
        result.startUrl = components.scheme + ':' + temporaryHost;
        return result;
    }
    result.temporarySchemeAndHostUsed = true;
    result.startUrl = temporarySchemeAndHost;
    return result;
}
