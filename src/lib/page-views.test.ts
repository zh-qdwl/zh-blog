// REQ-003 · SPEC-3 §3.2：文章浏览量的纯函数与请求函数。
// 守的是两件事：拿不到就安静地返回 null（绝不抛），以及只在正式域名上计数（本机不刷高真实数字）。

import { describe, it, expect } from 'vitest';
import {
  VIEWS_TIMEOUT_MS,
  viewsEndpoint,
  shouldCountViews,
  parseViewCount,
  fetchViewCount,
  formatViews,
} from './page-views';

const ENDPOINT = 'https://twikoo.example.com';
const REQUEST = { endpoint: ENDPOINT, path: '/blog/tmux-guide/', title: 'tmux 实用指南' };

/** 造一个返回固定响应的 fetch，并记下调用参数 */
function fakeFetch(respond: () => Response | Promise<Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return respond();
  }) as unknown as typeof fetch;
  return { impl, calls };
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('viewsEndpoint：能计数时才给出服务地址', () => {
  it('twikoo + https 地址 → 原样返回地址', () => {
    expect(viewsEndpoint({ provider: 'twikoo', twikoo: { envId: ENDPOINT } })).toBe(ENDPOINT);
  });

  it.each(['none', 'giscus', 'waline'])('provider 是 %s → null，即使 twikoo 的地址填着', (provider) => {
    expect(viewsEndpoint({ provider, twikoo: { envId: ENDPOINT } })).toBeNull();
  });

  it.each([
    ['空串', ''],
    ['空白', '   '],
    ['腾讯云环境 ID', 'my-env-8g1a2b3c'],
    ['不是字符串', undefined],
  ])('envId 是%s → null', (_name, envId) => {
    expect(viewsEndpoint({ provider: 'twikoo', twikoo: { envId } })).toBeNull();
  });

  it('连 twikoo 这一档都没有 → null，不抛出', () => {
    expect(viewsEndpoint({ provider: 'twikoo' })).toBeNull();
  });
});

describe('shouldCountViews：只在正式域名上计数', () => {
  const SITE = 'blog.zhgyx.dpdns.org';

  it('正式域名 → true', () => {
    expect(shouldCountViews(SITE, SITE)).toBe(true);
  });

  it.each(['localhost', '127.0.0.1', 'x.pages.dev', 'blog.zhgyx.dpdns.org.example.com', ''])(
    '%j → false',
    (hostname) => {
      expect(shouldCountViews(hostname, SITE)).toBe(false);
    }
  );

  it('正式域名没配出来时不计数（两边都空不算相等）', () => {
    expect(shouldCountViews('', '')).toBe(false);
  });
});

describe('parseViewCount：只认 time 是正整数', () => {
  it.each([1, 129])('time = %d → 原数', (time) => {
    expect(parseViewCount({ time, accessToken: 'x' })).toBe(time);
  });

  it.each([
    ['0', { time: 0 }],
    ['负数', { time: -1 }],
    ['小数', { time: 1.5 }],
    ['数字字符串', { time: '5' }],
    ['time 为 null', { time: null }],
    ['只有 message', { message: '参数"url"不合法' }],
    ['整体为 null', null],
    ['不是对象', 5],
  ])('%s → null', (_name, payload) => {
    expect(parseViewCount(payload)).toBeNull();
  });
});

describe('fetchViewCount：请求一次，失败只返回 null', () => {
  it('成功 → 返回次数，且只请求一次', async () => {
    const { impl, calls } = fakeFetch(() => json({ time: 129, accessToken: 'secret' }));
    expect(await fetchViewCount({ ...REQUEST, fetchImpl: impl })).toBe(129);
    expect(calls).toHaveLength(1);
  });

  it('请求体恰好三个字段，不带凭证也不带 accessToken', async () => {
    const { impl, calls } = fakeFetch(() => json({ time: 1 }));
    await fetchViewCount({ ...REQUEST, fetchImpl: impl });
    const { url, init } = calls[0];
    expect(url).toBe(ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('omit');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual({
      event: 'COUNTER_GET',
      url: REQUEST.path,
      title: REQUEST.title,
    });
  });

  it('非 2xx → null，即使响应体里有合法的 time', async () => {
    const { impl } = fakeFetch(() => json({ time: 5 }, 500));
    expect(await fetchViewCount({ ...REQUEST, fetchImpl: impl })).toBeNull();
  });

  it('200 但只有 message → null', async () => {
    const { impl } = fakeFetch(() => json({ message: 'x' }));
    expect(await fetchViewCount({ ...REQUEST, fetchImpl: impl })).toBeNull();
  });

  it('响应不是 JSON → null', async () => {
    const { impl } = fakeFetch(() => new Response('<html>'));
    expect(await fetchViewCount({ ...REQUEST, fetchImpl: impl })).toBeNull();
  });

  it('网络错误 → null', async () => {
    const { impl } = fakeFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(await fetchViewCount({ ...REQUEST, fetchImpl: impl })).toBeNull();
  });

  it('一直不返回 → 到时中止请求并返回 null', async () => {
    let aborted = false;
    const impl = ((_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => {
          aborted = true;
          reject(init.signal!.reason);
        });
      })) as unknown as typeof fetch;
    expect(await fetchViewCount({ ...REQUEST, timeoutMs: 10, fetchImpl: impl })).toBeNull();
    expect(aborted).toBe(true);
  });

  it('响应头到了、响应体卡住 → 同样超时返回 null', async () => {
    const impl = (async (_url: string, init: RequestInit) => ({
      ok: true,
      json: () =>
        new Promise((_resolve, reject) => {
          init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
        }),
    })) as unknown as typeof fetch;
    expect(await fetchViewCount({ ...REQUEST, timeoutMs: 10, fetchImpl: impl })).toBeNull();
  });

  it('默认超时 5 秒（验收要求 5 秒内出数字）', () => {
    expect(VIEWS_TIMEOUT_MS).toBe(5000);
  });
});

describe('formatViews', () => {
  it('带前导分隔点，不加千分位', () => {
    expect(formatViews(129)).toBe('· 129 次浏览');
    expect(formatViews(12345)).toBe('· 12345 次浏览');
  });
});
