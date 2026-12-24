---
title: RESTful 笔记勘误：401、PUT、重试、翻页和报错
description: 401 不是「没有权限」，PUT 漏传一个字段等于不要它，POST 超时后不能直接再发一遍。对照 RFC 原文，把 REST 接口里容易记错的五处讲清楚，附两种翻页方式的实测对比。
pubDate: 2026-12-24
category: 教程
tags: ['HTTP', 'API', '教程']
---

2020 年我在 CSDN 写过一篇 RESTful 笔记。对照 RFC 再看，有的地方记错了，有的只说了一半，还有的压根没提。这篇不重讲 REST 是什么，只把影响最大的五处改过来。那篇笔记当年大量参考了阮一峰 2014 年的[《RESTful API 设计指南》](https://www.ruanyifeng.com/blog/2014/05/restful_api.html)。

先给结论：

- **401** 是没通过身份验证，没有权限是 403。
- **PUT** 是用这份内容整个替换，不是「改几个字段」；资源不存在时还可以新建。
- **重试**：GET、PUT、DELETE 可以自动重发，POST 和 PATCH 默认不行。
- **翻页**：数据一直在变，或者要翻很深，就用游标，别用 `offset`。
- **报错**：状态码之外，再给一份格式固定的说明。

下面都用同一个图书接口举例。

## 一、401 是「你是谁」，403 是「你不行」

旧笔记把 401 记成了「没有权限」。这个错很容易犯，因为它的英文名就叫 Unauthorized（未授权）。

RFC 9110 的定义是：请求**缺少有效的身份凭证**。没带令牌、令牌过期、令牌是伪造的，都属于 401。403 则是服务端看懂了请求，但拒绝执行，典型的情况是知道你是谁，而你的权限不够。

分清它们，是因为客户端接下来要做的事不一样：

- 收到 **401**，换一份凭证再试：刷新令牌，或者跳到登录页。
- 收到 **403**，拿同一份凭证重发没有意义，直接告诉用户不允许这样操作。

如果权限不够也返回 401，而前端见到 401 就刷新令牌，用户就会卡在「刷新、重发、又是 401」里出不来。

还有两点容易漏：

**返回 401 时必须带 `WWW-Authenticate` 响应头**，说明该用哪种方式验证身份：

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer realm="books"
```

**不想让对方知道资源存在，可以用 404 代替 403**，RFC 明确允许这样做。比如访问别人的私密书单，返回 403 就等于承认「确实有这份书单」。

## 二、PUT 是整份替换，PATCH 是一份修改说明

「PUT 改全部，PATCH 改一部分」不算错，但少说了两件会出事的。

**PUT 里没写的字段，意思是「不要了」。** PUT 的语义是让资源变成请求里这个样子。书里原本有书名、作者、标签，只想改书名却发了 `{"title": "新书名"}`，按语义，作者和标签就该没了（服务端也可能因为缺了必填的内容，直接报错）。所以用 PUT 要先取到完整内容，改完整份发回去。

**PATCH 的请求体不是「部分字段」，而是一份修改说明**，用的是哪种格式，要靠 `Content-Type` 讲明白。常见的有两种：

| 格式 | `Content-Type` | 适合 |
|---|---|---|
| JSON Merge Patch（RFC 7396） | `application/merge-patch+json` | 改对象里的几个字段，写法最直观 |
| JSON Patch（RFC 6902） | `application/json-patch+json` | 只改数组里的某一项，或者要写明一步步的操作 |

第一种用得顺手，但有两条规矩。假设原来的数据是：

```json
{ "title": "旧书名", "author": "某人", "tags": ["算法", "入门"], "note": "第二版" }
```

发出这个请求：

```http
PATCH /books/42 HTTP/1.1
Content-Type: application/merge-patch+json

{ "title": "新书名", "tags": ["算法"], "note": null }
```

按 RFC 7396 给的算法跑一遍，结果是：

```json
{ "title": "新书名", "author": "某人", "tags": ["算法"] }
```

- **`null` 表示删掉这个字段**，不是把它的值改成 `null`。如果 `null` 在你的业务里有含义，就别用这种格式。
- **数组只能整个换掉**，没办法只改其中一项。

## 三、哪些请求可以重试

请求超时了，客户端不知道服务端到底处理了没有。能不能再发一次，要看它是不是**幂等**的：同一个请求发一次和发很多次，想要的效果一样。

| 方法 | 幂等 | 没收到响应时自动重发 |
|---|---|---|
| GET、HEAD、OPTIONS | 是 | 可以 |
| PUT、DELETE | 是 | 可以 |
| POST、PATCH | 不保证 | 默认不行 |

有三点常被误会：

- **幂等说的是效果，不是响应。** DELETE 第一次返回 204，第二次返回 404，它仍然是幂等的，因为两次之后都是「这本书没了」。
- **PATCH 幂不幂等，看补丁的内容。** 上一节那份合并补丁发两次，结果一样；换成 JSON Patch 的「在数组末尾加一项」，发两次就会加两项。
- **幂等不等于没有风险。** 重发 PUT 时，别人可能刚改过同一本书，你会把它盖掉。要防这个，就用 `If-Match` 带上读取时拿到的 `ETag`，资源变过，服务端就不会执行，通常返回 412。收到 412 先重新读一次：可能是别人改过，也可能是你上一次其实已经成功了。

那下单、付款这类 POST 怎么办？让客户端给每次操作生成一个唯一的编号，重试时带同一个：

```http
POST /orders HTTP/1.1
Content-Type: application/json
Idempotency-Key: "a28059f6-e5b8-400e-8f13-111ddaf90259"

{ "book": 42, "quantity": 1 }
```

服务端见过这个编号，就知道这是重发，不再执行一遍：第一次已经办完，就告诉客户端办好了；还在处理，草案建议返回 409。如果服务端还存了请求内容的指纹，就能发现同一个编号配了不同的内容，这时草案建议返回 422。

注意，`Idempotency-Key` **还不是正式标准**。到 2026 年 12 月，它仍是 IETF 的草案（第 09 版）。所以服务端支持的话要写进文档，客户端也不能默认对方认识它。

另外，收到 429 或 503 时，先看有没有 `Retry-After` 响应头。有的话，它会告诉你该等多久。

## 四、翻页：offset 简单，游标稳定

旧笔记列了 `offset`、`page` 几种参数，没有写它们的两个毛病。

**第一，翻页途中数据变了，会重复或者漏掉。** 6 本书按时间倒序排，每页 3 本，第一页是 6、5、4。第二页这样取：

```sql
SELECT id, created_at FROM books
ORDER BY created_at DESC, id DESC
LIMIT 3 OFFSET 3;
```

如果看第一页的时候新增了第 7 本，第二页拿到的是 4、3、2，4 出现了两次。反过来，如果第 5 本被删掉，第二页就是 2、1，3 被跳过去了。

**第二，越往后越慢。** PostgreSQL 的文档写得很直接：被 `OFFSET` 跳过的行，服务端还是得算出来，所以跳得多就可能很慢。

游标的思路是不数「跳过几条」，而是记住「上次看到哪一条」：

```sql
SELECT id, created_at FROM books
WHERE (created_at, id) < ('2026-12-04', 4)
ORDER BY created_at DESC, id DESC
LIMIT 3;
```

同样是新增第 7 本，或者删掉第 5 本，这条语句拿到的都是 3、2、1，不重也不漏。

速度也差得很明显。100 万行数据，每页 20 条，`(created_at, id)` 上有索引，每种取 31 次的中位数：

| 跳过多少条 | `OFFSET` | 游标 |
|---|---|---|
| 1 千 | 约 0.02 毫秒 | 约 0.01 毫秒 |
| 1 万 | 约 0.13 毫秒 | 约 0.01 毫秒 |
| 10 万 | 约 1.2 毫秒 | 约 0.01 毫秒 |
| 90 万 | 约 11 毫秒 | 约 0.01 毫秒 |

这是 SQLite 3.53.0 内存数据库上的结果，绝对值没有参考意义，看趋势就好：`OFFSET` 跳得越多越慢，游标基本不变。前提是排序的字段上有索引，没有的话游标也快不了。

用游标要注意三点：

- **排序要带上唯一的字段。** 只按时间排，时间相同的几条正好被分在两页，后面的就会漏掉，所以上面加了 `id`。
- **排序字段最好不会变。** 按「更新时间」排，翻页途中有一条被改过，它可能漏掉，也可能再出现一次。
- **不能直接跳到第 50 页。** 这是它的代价。

所以选择很简单：后台表格，数据不多又要跳页，用 `offset`；信息流、批量导出、给外部用的接口，用游标。

## 五、出错时返回什么

旧笔记只列了一串状态码。状态码能说明是哪一类错，说不清具体错在哪里。

另一个极端是不管成败都返回 200，把错误写在响应体里。这样更糟：网关、监控这类通用软件一般靠状态码判断成败，会以为一切正常。

现在有现成的格式可以用。RFC 9457（2023 年 7 月发布，取代 RFC 7807）规定了一种 JSON 结构：

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/validation",
  "title": "提交的内容没有通过校验",
  "status": 422,
  "detail": "有 1 个字段需要修改",
  "errors": [
    { "detail": "必须是正整数", "pointer": "#/quantity" }
  ]
}
```

- **`type` 是这类错误的标识**，程序靠它判断是哪种错，不要去解析 `title` 或 `detail` 里的文字。
- **`status` 要和真正的状态码一致。**
- **`errors` 是自己加的字段**，规范允许这样扩展。
- **`detail` 写怎么改正**，不要放堆栈和 SQL。

如果你的接口已经有一套统一的报错格式，不用为了它推倒重来：RFC 里写明了，它不是用来取代已有格式的。

## 六、顺手改掉的几个小错

| 旧笔记 | 应该是 |
|---|---|
| 301、302 标成 No Content | 301 是 Moved Permanently，302 是 Found；No Content 是 204 |
| 400 叫 Invalid Request | Bad Request |
| 422 叫 Unprocessable Entity | 这是以前的名字，RFC 9110 起叫 Unprocessable Content |

301 和 302 还有个坑：由于历史原因，客户端跟着跳转时可以把 POST 改成 GET。想保持原来的方法，永久跳转用 308，临时跳转用 307。

## 小结

除了翻页，另外四处其实是同一件事：**HTTP 的方法和状态码，是说给客户端听的**。401 让它去登录，403 让它停下；PUT 和 DELETE 让它可以重发，POST 要先给它一个编号；报错的格式固定了，它才知道该提示用户改哪里。

设计接口时拿不准用哪个，就想一想：客户端收到之后，会怎么做？

## 参考资料

- [RFC 9110 · HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)：方法见第 9 节，`If-Match` 见 13.1.1，状态码见第 15 节
- [RFC 6750 · Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750.html)：令牌过期、权限不够各返回什么，见 3.1 节
- [RFC 5789 · PATCH Method for HTTP](https://www.rfc-editor.org/rfc/rfc5789.html)
- [RFC 7396 · JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7396.html) 和 [RFC 6902 · JSON Patch](https://www.rfc-editor.org/rfc/rfc6902.html)
- [RFC 6585 · Additional HTTP Status Codes](https://www.rfc-editor.org/rfc/rfc6585.html)：429 见第 4 节
- [RFC 9457 · Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457.html)
- [The Idempotency-Key HTTP Header Field](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/)（IETF 草案）
- [PostgreSQL 文档 · LIMIT and OFFSET](https://www.postgresql.org/docs/current/queries-limit.html)
- [SQLite 文档 · Row Values](https://www.sqlite.org/rowvalue.html)：3.1 节讲了用行值比较来翻页
