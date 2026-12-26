import { URIOptions } from "./index";
export declare function escapeComponent(str: string, options?: URIOptions): string;
export declare function unescapeComponent(str: string, options?: URIOptions): string;
export declare function normalizeComponentEncoding(value: string): string;
export declare function pctEncChar(chr: string): string;
