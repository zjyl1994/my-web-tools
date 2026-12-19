import type { ComponentType } from 'react';

export const toolGroups = ['通用工具', '开发与文本', '图片与分享', '日常计算'] as const;
type ToolGroup = typeof toolGroups[number];
export type Tool = {
  path: string;
  title: string;
  description: string;
  group: ToolGroup;
  icon: string;
  layout: 'editor' | 'form' | 'cards';
  keywords: string[];
  page: () => Promise<{ default: ComponentType }>;
};

export const tools: Tool[] = [
  {
    path: '/timestamp',
    title: '时间戳转换',
    description: '秒、毫秒与日期互转',
    group: '通用工具',
    icon: 'clock',
    layout: 'cards',
    keywords: ['shijianchuo', 'sjc', 'unix', 'timestamp', 'time', '时间', '时区', 'UTC'],
    page: () => import('@/pages/timestamp'),
  },
  {
    path: '/random',
    title: '随机生成',
    description: '随机整数和字符串',
    group: '通用工具',
    icon: 'shuffle',
    layout: 'form',
    keywords: ['suiji', 'sj', 'random', '随机数', '随机字符串', '批量', '范围'],
    page: () => import('@/pages/random'),
  },
  {
    path: '/uuid',
    title: 'UUID 生成器',
    description: 'UUID v4 批量生成',
    group: '通用工具',
    icon: 'fingerprint',
    layout: 'form',
    keywords: ['guid', 'uuid', '唯一标识', '复制'],
    page: () => import('@/pages/uuid'),
  },
  {
    path: '/json',
    title: 'JSON 工具',
    description: '格式化、压缩、修复',
    group: '开发与文本',
    icon: 'braces',
    layout: 'editor',
    keywords: ['json', 'geshihua', 'format', '格式化', '压缩', '修复', '转换'],
    page: () => import('@/pages/json'),
  },
  {
    path: '/encoder',
    title: '编解码',
    description: 'Base64、URL、Gzip',
    group: '开发与文本',
    icon: 'arrows',
    layout: 'editor',
    keywords: ['base64', 'url', 'gzip', 'bianma', 'bm', 'encode', 'decode', '编码', '解码'],
    page: () => import('@/pages/encoder'),
  },
  {
    path: '/textproc',
    title: '文本处理',
    description: '拆分、合并、去重、排序',
    group: '开发与文本',
    icon: 'text',
    layout: 'editor',
    keywords: ['wenben', 'wb', 'text', 'split', 'replace', 'sort', '去重', '排序', '替换'],
    page: () => import('@/pages/textproc'),
  },
  {
    path: '/compare',
    title: '内容对比',
    description: '文本和 JSON 差异',
    group: '开发与文本',
    icon: 'columns',
    layout: 'editor',
    keywords: ['diff', 'duibi', 'db', 'compare', '对比', '差异'],
    page: () => import('@/pages/compare'),
  },
  {
    path: '/sqlfmt',
    title: 'SQL 格式化',
    description: 'MySQL、PostgreSQL',
    group: '开发与文本',
    icon: 'database',
    layout: 'editor',
    keywords: ['sql', 'geshihua', 'format', 'mysql', 'postgresql', '方言', '格式化'],
    page: () => import('@/pages/sqlfmt'),
  },
  {
    path: '/lazygo',
    title: 'Go 生成器',
    description: '结构体标签与代码转换',
    group: '开发与文本',
    icon: 'code',
    layout: 'editor',
    keywords: ['go', 'golang', 'struct', 'tizi', '结构体', '标签', '注释'],
    page: () => import('@/pages/lazygo'),
  },
  {
    path: '/jwt',
    title: 'JWT 生成器',
    description: '有效期与自定义字段',
    group: '开发与文本',
    icon: 'key',
    layout: 'form',
    keywords: ['jwt', 'token', 'hs256', '密钥', '令牌'],
    page: () => import('@/pages/jwt'),
  },
  {
    path: '/code',
    title: '密码机',
    description: '主密码与助记符',
    group: '开发与文本',
    icon: 'lock',
    layout: 'form',
    keywords: ['mima', 'mm', 'password', 'md5', '密码'],
    page: () => import('@/pages/code'),
  },
  {
    path: '/imagecompress',
    title: '图片压缩',
    description: 'PNG、JPG、WebP',
    group: '图片与分享',
    icon: 'image',
    layout: 'cards',
    keywords: ['tupian', 'tp', 'image', 'compress', 'yashuo', 'ys', '图片', '压缩', '缩小', '导出', '缩放', '本机处理'],
    page: () => import('@/pages/imagecompress'),
  },
  {
    path: '/qrcode',
    title: '二维码生成',
    description: '文本、网址、WiFi、名片',
    group: '图片与分享',
    icon: 'qr',
    layout: 'cards',
    keywords: ['erweima', 'ewm', 'qr', 'qrcode', 'barcode', '二维码', '联系人', '电话', '短信', '邮件', '批量'],
    page: () => import('@/pages/barcode'),
  },
  {
    path: '/datecalc',
    title: '日期计算器',
    description: '日期推算与间隔',
    group: '日常计算',
    icon: 'calendar',
    layout: 'cards',
    keywords: ['riqi', 'rq', 'date', 'calendar', '日期', '天数'],
    page: () => import('@/pages/datecalc'),
  },
  {
    path: '/kcal',
    title: '大卡计算',
    description: '千焦换算大卡',
    group: '日常计算',
    icon: 'flame',
    layout: 'form',
    keywords: ['daka', 'dk', 'calorie', 'energy', '热量', '千焦', '能量', '重量'],
    page: () => import('@/pages/kcal'),
  },
  {
    path: '/pricecalc',
    title: '比价计算机',
    description: '商品单价对比',
    group: '日常计算',
    icon: 'calculator',
    layout: 'cards',
    keywords: ['bijing', 'bj', 'price', '单价', '价格', '比较'],
    page: () => import('@/pages/pricecalc'),
  },
  {
    path: '/lottery',
    title: '彩票选号机',
    description: '大乐透、六合彩',
    group: '日常计算',
    icon: 'ticket',
    layout: 'cards',
    keywords: ['caipiao', 'cp', 'lottery', 'lotto', '大乐透', '六合彩', '随机', '选号'],
    page: () => import('@/pages/lottery'),
  },
];

const toolByPath = new Map(tools.map((tool) => [tool.path, tool]));
const pendingPages = new Map<string, Promise<unknown>>();

export function getToolByPath(path: string) {
  return toolByPath.get(path);
}

export function prefetchToolPage(path: string) {
  const tool = toolByPath.get(path);
  if (!tool) return;
  let pending = pendingPages.get(path);
  if (!pending) {
    pending = tool.page().catch(() => undefined);
    pendingPages.set(path, pending);
  }
}

const isSubsequence = (needle: string, haystack: string) => {
  let index = 0;
  for (const character of haystack) {
    if (character === needle[index]) {
      index += 1;
      if (index === needle.length) return true;
    }
  }
  return needle.length === 0;
};

const scoreTool = (tool: Tool, tokens: string[]) => {
  if (!tokens.length) return 0;
  const title = tool.title.toLowerCase();
  const haystack = `${title} ${tool.description} ${tool.group} ${tool.path} ${tool.keywords.join(' ')}`.toLowerCase();
  let score = 0;
  for (const token of tokens) {
    if (haystack.includes(token)) {
      score += 10;
      if (title.includes(token)) score += 8;
      if (title.startsWith(token)) score += 4;
      continue;
    }
    if (token.length >= 2 && isSubsequence(token, haystack)) {
      score += 2;
      continue;
    }
    return -1;
  }
  return score;
};

export function searchTools(query: string) {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return tools;
  return tools
    .map((tool, index) => ({ tool, index, score: scoreTool(tool, tokens) }))
    .filter((entry) => entry.score >= 0)
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map((entry) => entry.tool);
}
