import {build, type Rollup} from "vite";
import {expect, test} from "vitest";

const rootUrl = new URL("../", import.meta.url);
const root = filePath(rootUrl);
const NODE_BUILTIN = /(?:^|\/)(?:node:)?(?:assert|buffer|child_process|crypto|events|fs|http|https|net|os|path|process|punycode|querystring|stream|string_decoder|url|util|zlib)(?:\/|$)/;

test("library bundles for the browser without Node built-ins", async function () {
    const warnings: string[] = [];
    const resolvedIds: string[] = [];

    let result: Awaited<ReturnType<typeof build>>;
    try {
        result = await build({
            configFile: false,
            root,
            logLevel: "warn",
            customLogger: {
                info() {},
                warn(msg) {
                    warnings.push(String(msg));
                },
                warnOnce(msg) {
                    warnings.push(String(msg));
                },
                error(msg) {
                    warnings.push(String(msg));
                },
                clearScreen() {},
                hasErrorLogged() {
                    return false;
                },
                hasWarned: false,
            },
            plugins: [
                {
                    name: "collect-resolved-ids",
                    resolveId(id) {
                        resolvedIds.push(id);
                        return null;
                    },
                },
            ],
            build: {
                write: false,
                minify: false,
                sourcemap: false,
                lib: {
                    entry: filePath(new URL("src/index.ts", rootUrl)),
                    formats: ["es"],
                    fileName: "index",
                },
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        expect.fail("browser bundle failed:\n" + message);
    }

    const outputs = (Array.isArray(result) ? result : [result]).flatMap((item) => {
        if (item && typeof item === "object" && "output" in item) {
            return (item as Rollup.RollupOutput).output;
        }
        return [];
    });
    const code = outputs
        .filter((chunk): chunk is Rollup.OutputChunk => chunk.type === "chunk")
        .map((chunk) => chunk.code)
        .join("\n");

    const nodeBuiltins = [...new Set(resolvedIds.filter((id) => NODE_BUILTIN.test(id)))];
    const nodeWarnings = warnings.filter((warning) =>
        /externalized for browser compatibility|Node(?:\.js)? built-in|__vite-browser-external/i.test(warning),
    );
    const nodeImports = [...code.matchAll(/(?:from|require\()\s*["']((?:node:)?(?:util|url|fs|path|buffer|crypto|os|stream|punycode))["']/g)]
        .map((match) => match[1]);

    expect(nodeBuiltins, "resolved Node built-ins").toEqual([]);
    expect(nodeWarnings, "Vite browser compatibility warnings").toEqual([]);
    expect(nodeImports, "Node built-in imports left in the bundle").toEqual([]);
    expect(code.length, "browser bundle should contain library code").toBeGreaterThan(0);
});

function filePath(url: URL): string {
    return decodeURIComponent(url.pathname).replace(/\/$/, "");
}
