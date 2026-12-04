const syntaxKeywords = new Set([
    "async", "await", "break", "case", "catch", "const", "default", "else",
    "for", "function", "if", "let", "new", "of", "return", "switch", "throw",
    "try", "var", "while"
]);
const syntaxBuiltins = new Set(["console", "document", "window", "google", "Math", "JSON"]);
const syntaxLiterals = new Set(["false", "null", "true", "undefined"]);
const syntaxTokenPattern = /<!--[\s\S]*?-->|<\/?[a-z][\w-]*(?:\s+[^<>]*?)?\s*\/?>|\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\[\s\S]|[^`])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*(?=\s*\()|\b[A-Za-z_$][\w$]*\b|\s+|./gi;

const escapeHtml = (text) => text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

document.querySelectorAll("pre code").forEach((code) => {
    const tokens = code.textContent.match(syntaxTokenPattern) || [];
    code.innerHTML = tokens.map((token, index) => {
        let tokenType = "";
        const nextToken = tokens
            .slice(index + 1)
            .find((candidate) => !/^\s+$/.test(candidate));

        if (token.startsWith("<!--") || /^<\/?[a-z]/i.test(token)) {
            tokenType = "tag";
        } else if (token.startsWith("//") || token.startsWith("/*")) {
            tokenType = "comment";
        } else if (/^["'`]/.test(token)) {
            tokenType = "string";
        } else if (syntaxKeywords.has(token)) {
            tokenType = "keyword";
        } else if (syntaxLiterals.has(token)) {
            tokenType = "literal";
        } else if (syntaxBuiltins.has(token)) {
            tokenType = "builtin";
        } else if (/^\d/.test(token)) {
            tokenType = "number";
        } else if (/^[A-Za-z_$][\w$]*$/.test(token) && nextToken === ":") {
            tokenType = "property";
        } else if (/^[A-Za-z_$][\w$]*$/.test(token) && nextToken === "(") {
            tokenType = "function";
        } else if (/^(?:===?|!==?|=>|&&|\|\||\+\+|--|[%+*/<>=!&|~-])$/.test(token)) {
            tokenType = "operator";
        }

        return tokenType
            ? `<span class="token-${tokenType}">${escapeHtml(token)}</span>`
            : escapeHtml(token);
    }).join("");
});

const searchInput = document.querySelector("#lesson-search");

if (searchInput) {
    const lessons = Array.from(document.querySelectorAll("#lesson-list li"));
    const emptyMessage = document.querySelector("#empty-search");

    searchInput.addEventListener("input", () => {
        const query = searchInput.value
            .trim()
            .toLocaleLowerCase("pt-BR")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
        let visibleCount = 0;

        lessons.forEach((lesson) => {
            const searchableText = `${lesson.dataset.search} ${lesson.textContent}`
                .toLocaleLowerCase("pt-BR")
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");
            const matches = searchableText.includes(query);
            lesson.hidden = !matches;

            if (matches) {
                visibleCount += 1;
            }
        });

        emptyMessage.hidden = visibleCount > 0;
    });
}

document.querySelectorAll("[data-run]").forEach((button) => {
    button.addEventListener("click", async () => {
        const panel = button.closest(".example-panel");
        const code = panel.querySelector("code");
        const output = panel.querySelector(".example-output");
        const lines = [];
        const format = (value) => {
            if (typeof value === "string") {
                return value;
            }

            const serialized = JSON.stringify(value);
            return serialized === undefined ? String(value) : serialized;
        };
        const demoConsole = {
            log: (...values) => lines.push(values.map(format).join(" ")),
            info: (...values) => lines.push(values.map(format).join(" ")),
            warn: (...values) => lines.push(values.map(format).join(" ")),
            error: (...values) => lines.push(values.map(format).join(" "))
        };

        button.disabled = true;
        output.textContent = "Executando…";

        try {
            const run = new Function(
                "console",
                `return (async () => {\n${code.textContent}\n})();`
            );
            await run(demoConsole);
            output.textContent = lines.join("\n") || "Exemplo executado sem saída no console.";
        } catch (error) {
            output.textContent = `Erro no exemplo: ${error.message}`;
        } finally {
            button.disabled = false;
        }
    });
});
