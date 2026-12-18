import * as LosslessJSON from 'lossless-json';
import { Base64 } from 'js-base64';
import { gunzipSync, strFromU8 } from 'fflate';
import { ActionInputError } from '../../utils/action-error.ts';

const deepParse = (s: string): unknown => LosslessJSON.parse(s, (_, v) => {
    try {
        return typeof v === 'string' && !/^\d+$/.test(v) ? deepParse(v) : v;
    } catch {
        return v;
    }
});

export const format_json = (data: string) => LosslessJSON.stringify(LosslessJSON.parse(data), null, 4)!;

export const enhanced_format_json = (data: string) => LosslessJSON.stringify(deepParse(data), null, 4)!;

export const paste_and_format = async (_: string): Promise<string> => {
    const text = await navigator.clipboard.readText();
    try {
        return enhanced_format_json(text);
    } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        throw new ActionInputError(`剪贴板内容不是有效的 JSON，编辑器原内容已保留。${detail}`, text);
    }
}

export const compress_json = (data: string) => LosslessJSON.stringify(LosslessJSON.parse(data))!;

export const escape_json = (data: string) => LosslessJSON.stringify(data)!;

export const unescape_json = (data: string) => {
    const result = LosslessJSON.parse(data)!;
    return typeof result == 'string' ? result : data;
};

export const single_quote = (data: string) => {
    let result = '';
    let quote: "'" | '"' | null = null;

    for (let index = 0; index < data.length; index += 1) {
        const character = data[index];

        if (quote === null) {
            if (character === "'") {
                quote = "'";
                result += '"';
            } else if (character === '"') {
                quote = '"';
                result += '"';
            } else {
                result += character;
            }
            continue;
        }

        if (quote === '"') {
            result += character;
            if (character === '\\') {
                if (index + 1 < data.length) {
                    result += data[index + 1];
                    index += 1;
                }
            } else if (character === '"') {
                quote = null;
            }
            continue;
        }

        if (character === '\\') {
            const next = data[index + 1];
            if (next === undefined) {
                result += '\\\\';
            } else if (next === "'") {
                result += "'";
                index += 1;
            } else {
                result += '\\' + next;
                index += 1;
            }
            continue;
        }

        if (character === '"') {
            result += '\\"';
        } else if (character === "'") {
            result += '"';
            quote = null;
        } else {
            result += character;
        }
    }

    return result;
};
export const trim_json = (data: string) => {
    const result = extractJsonString(data);
    return result != null ? result : data;
};

export const multiline_trim_json = (data: string) => data.split('\n').map(trim_json).join('\n');
export const multiline_to_one = (data: string) => {
    const lines = data.split("\n");
    const nonempty_lines = lines.filter(x => x.length > 0);
    const data_list = nonempty_lines.map(x => LosslessJSON.parse(x));
    return LosslessJSON.stringify(data_list, null, 4)!;
}

export const smart_process = (data: string) => {
    // 处理单行函数
    const proc_one_line = (x: string) => {
        // 尝试解读base64
        const base64_content = extractBase64(x);
        if (base64_content !== null) {
            const decodedB64 = Base64.toUint8Array(base64_content);
            try { // 尝试gzip解压，如果能解开就解压，否则就直接使用文本
                const decompressed = strFromU8(gunzipSync(decodedB64));
                x = decompressed;
            } catch {
                x = new TextDecoder().decode(decodedB64);
            }
        }
        // 尝试提取内部json
        const content = extractJsonString(x);
        if (content === null) {
            throw new Error('json not found');
        }
        try {
            return LosslessJSON.parse(content);
        } catch {
            return LosslessJSON.parse(auto_single_quote(content));
        }
    }
    try {
        try { // 优先按照单行处理
            const parsed = proc_one_line(data);
            return LosslessJSON.stringify(parsed, null, 4)!;
        } catch { // 不行再尝试按照多行解析
            const line_list = data.split('\n').map(x => x.trim()).filter(x => x.length > 0);
            const parsed_lines = line_list.map(x => proc_one_line(x));
            return LosslessJSON.stringify(parsed_lines, null, 4)!;
        }
    } catch {
        throw new Error('智能处理失败，请手工处理');
    }
};

// 自动转化单引号为主的内容
function auto_single_quote(input: string): string {
    const char_ratios = getCharacterRatios(input);
    const single_quote_ratio = char_ratios["'"] ?? 0;
    const double_quote_ratio = char_ratios['"'] ?? 0;
    if (single_quote_ratio > double_quote_ratio) { // 单引号浓度过高，可能原始输出来自 python，进行特别处理
        return single_quote(input);
    } else {
        return input;
    }
}

function extractJsonString(input: string): string | null {
    let jsonStart = -1;
    let jsonEnd = -1;
    const stack: string[] = [];
    let quote: '"' | "'" | null = null;
    let escaped = false;

    for (let i = 0; i < input.length; i++) {
        const character = input[i];
        if (quote !== null) {
            if (escaped) escaped = false;
            else if (character === '\\') escaped = true;
            else if (character === quote) quote = null;
            continue;
        }
        if (stack.length && (character === '"' || character === "'")) {
            quote = character;
        } else if (character === '{' || character === '[') {
            if (jsonStart === -1) {
                jsonStart = i;
            }
            stack.push(character);
        } else if (character === '}' || character === ']') {
            if (stack.length === 0) {
                return null; // Unbalanced JSON
            }
            const last = stack.pop();
            if ((last === '{' && character !== '}') || (last === '[' && character !== ']')) {
                return null; // Unbalanced JSON
            }
            if (stack.length === 0) {
                jsonEnd = i;
            }
        }
    }

    if (jsonEnd !== -1 && stack.length === 0) {
        return input.substring(jsonStart, jsonEnd + 1);
    }

    return null;
}

function getCharacterRatios(input: string): { [char: string]: number } {
    const charCount: { [char: string]: number } = {};
    const totalLength = input.length;

    // 统计每个字符的出现次数
    for (let i = 0; i < totalLength; i++) {
        const char = input[i];
        if (charCount[char]) {
            charCount[char]++;
        } else {
            charCount[char] = 1;
        }
    }

    // 计算每个字符的比率
    const charRatios: { [char: string]: number } = {};
    for (const char in charCount) {
        charRatios[char] = charCount[char] / totalLength;
    }

    return charRatios;
}

function trimmedInput(input: string) {
    return input.trim().replace(/^['"]|['"]$/g, '');
}

// 检查是否为 Base64 编码
function isBase64(str: string): boolean {
    const base64Regex = /^(?:[A-Za-z0-9+\/]{4})*\n?(?:[A-Za-z0-9+\/]{2}==|[A-Za-z0-9+\/]{3}=)?$/;
    return base64Regex.test(str);
};

// 尝试提取base64内容
function extractBase64(str: string): string | null {
    if (isBase64(str)) {
        return str;
    }
    const trimmed = trimmedInput(str);
    if (isBase64(trimmed)) {
        return trimmed;
    }
    return null;
}

export function python_print_to_json(input: string): string {
    return input
        .replace(/'/g, '"')        // 替换单引号为双引号
        .replace(/\bNone\b/g, "null") // 替换 None
        .replace(/\bTrue\b/g, "true") // 替换 True
        .replace(/\bFalse\b/g, "false"); // 替换 False
}
