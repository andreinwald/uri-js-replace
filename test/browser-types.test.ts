import path from "node:path";
import {fileURLToPath} from "node:url";
import ts from "typescript";
import {expect, test} from "vitest";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("TypeScript checks the library as browser code", function () {
    const configPath = path.join(root, "tsconfig.json");
    const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
    expect(configFile.error, "tsconfig.json should be readable").toBeUndefined();

    const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, root);
    expect(parsed.options.lib, "compiler lib").toEqual(
        expect.arrayContaining(["lib.es2019.d.ts", "lib.dom.d.ts"]),
    );
    expect(parsed.options.types, "compiler types").toEqual([]);

    const program = ts.createProgram({
        rootNames: parsed.fileNames,
        options: {...parsed.options, noEmit: true},
    });
    const diagnostics = ts.getPreEmitDiagnostics(program).map((diagnostic) => {
        const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
        if (!diagnostic.file || diagnostic.start === undefined) {
            return message;
        }
        const {line, character} = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
        const file = path.relative(root, diagnostic.file.fileName);
        return `${file}:${line + 1}:${character + 1} ${message}`;
    });

    expect(diagnostics, "browser TypeScript errors").toEqual([]);
});
