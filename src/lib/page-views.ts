// REQ-003 · SPEC-3 §3.2：文章浏览量。
//
// 数字来自自建评论服务（Twikoo）的 COUNTER_GET：按文章地址加一，再返回累计次数。
// 它是独立的接口，不用先加载评论组件，所以打开文章就能拿到，与评论区的懒加载无关。
//
// 拿不到数字是正常情况（服务异常、额度用完、被拦截），一律返回 null，由页面安静地不显示。

import type { CommentsConfigLike } from './comments';

/** 等多久还没有数字就放弃（ms） */
export const VIEWS_TIMEOUT_MS = 5000;

/**
 * 能计数时返回服务地址，否则 null。
 * envId 也可能是腾讯云的环境 ID（不是网址），那种部署没法直接 POST，按不能计数处理。
 */
export function viewsEndpoint(cfg: CommentsConfigLike): string | null {
  if (cfg.provider !== 'twikoo') return null;
  const envId = (cfg.twikoo as { envId?: unknown } | undefined)?.envId;
  return typeof envId === 'string' && /^https?:\/\//.test(envId) ? envId : null;
}

/**
 * 只在正式域名上计数。线上只有一套评论服务，在正式域名以外的地址（包括本机）
 * 打开一次就会给真实数字加一，所以这些地址既不发请求也不显示。
 */
export function shouldCountViews(hostname: string, siteHostname: string): boolean {
  return siteHostname !== '' && hostname === siteHostname;
}

/** time 是正整数才返回，否则 null。服务端出错时 HTTP 仍可能是 200，只有 message 没有 time */
export function parseViewCount(payload: unknown): number | null {
  const time = (payload as { time?: unknown } | null)?.time;
  return typeof time === 'number' && Number.isInteger(time) && time > 0 ? time : null;
}

/** 请求一次。超时、网络错误、非 2xx、响应不合法都返回 null，绝不抛出 */
export async function fetchViewCount(opts: {
  endpoint: string;
  path: string;
  title: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<number | null> {
  const { endpoint, path, title, timeoutMs = VIEWS_TIMEOUT_MS, fetchImpl = fetch } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      // 不传 accessToken：它是评论者的身份，浏览量不该动它。title 漏传服务端会报错
      body: JSON.stringify({ event: 'COUNTER_GET', url: path, title }),
      signal: controller.signal,
    });
    return res.ok ? parseViewCount(await res.json()) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 「· 129 次浏览」，不加千分位 */
export function formatViews(n: number): string {
  return `· ${n} 次浏览`;
}
