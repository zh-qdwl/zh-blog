---
title: REST 风格的接口：资源、方法和状态码
description: REST 是一种设计风格，不是协议。网址只说「是什么」，动作交给 HTTP 方法，结果交给状态码。这篇用一组图书接口，把这几件事串起来讲清楚。
pubDate: 2026-12-24
category: 教程
tags: ['HTTP', 'API', '教程']
---

同样是改一本书的书名，接口可以写成 `POST /updateBook?id=42`，也可以写成 `PATCH /books/42`。后一种就是 REST 风格。

差别不在好不好看。前一种得查文档才知道它做什么；后一种，懂 HTTP 的人看一眼就能猜出大半。

先给结论：

- **网址**只说是哪个东西，用名词。
- **方法**说要对它做什么：取、建、换、改、删。
- **状态码**说结果怎样。
- 这三样都照 HTTP 本来的意思用，不自己发明。

## 一、REST 是什么

REST 是 Roy Fielding 2000 年在博士论文里提出的一种**架构风格**。它是一组设计上的约束，不是协议，也不是标准。

写接口时，最常打交道的是一个概念和两条约束：

- **资源**：凡是能起个名字的信息，都可以是资源，比如一本书、一批书、一次借阅。每个资源有自己的网址，客户端拿到的是它的一份「表示」，比如一段 JSON。
- **统一接口**：不管什么资源，都用同一套方法操作。`GET` 用在图书上和用在读者上，意思一样。
- **无状态**：每个请求都要带齐服务端需要的信息，不能指望服务端记得你上一步做了什么。

Fielding 的要求其实更严：返回的内容里还应该带着链接，由链接告诉客户端下一步能做什么。他认为做不到这一点，就不能叫 REST。这篇不讲这一条，所以只说「REST 风格」。

## 二、网址只说「是什么」

HTTP 的设计目标之一，是把「哪个资源」和「要做什么」分开：前者看网址，后者主要看方法。所以网址里用名词，不写动作。下面左边把动作写进了网址，右边是 REST 风格：

- `POST /createBook` → `POST /books`
- `GET /getBook?id=42` → `GET /books/42`
- `POST /books/42/delete` → `DELETE /books/42`

具体怎么起名，记住三点：

- **集合和单个**：`/books` 是全部图书，`/books/42` 是其中一本。集合用复数只是约定，HTTP 没有规定，整套接口统一就好。
- **上下级**：用斜杠表示从属。`/books/42/reviews` 是这本书的全部书评，`/books/42/reviews/7` 是其中一条。
- **不像增删改查的动作**：想一想它会留下什么。借书会留下一条借阅记录，那就把「借阅」当成资源，借书写成 `POST /loans`。

## 三、动作交给方法

| 方法 | 做什么 | 重复发，效果一样吗 |
|---|---|---|
| `GET` | 取，只读 | 一样 |
| `POST` | 交给这个资源去处理，常用来新建 | 不保证 |
| `PUT` | 用这份内容整个替换，原来没有就新建 | 一样 |
| `PATCH` | 按请求里的说明修改 | 不保证 |
| `DELETE` | 删除 | 一样 |

最后一列叫**幂等**：同一个请求发一次和发很多次，想要的效果相同。它说的是效果，不是响应。第一次 `DELETE` 返回 204，第二次可能返回 404，但两次之后都是「这本书没了」，所以仍然是幂等的。

**`GET` 一定要只读。** 爬虫和预加载会自动发 `GET`。如果 `GET /books/42/delete` 真的能删书，它们路过一次，书就没了。

**`PUT` 和 `PATCH` 的差别，在于交过去的是什么。** `PUT` 交的是完整的新内容，`PATCH` 交的是一份修改说明。

假设一本书有书名和作者，你只想改书名，却发了 `PUT /books/42`，内容是 `{"title": "新书名"}`。按语义，作者就该没了（服务端也可能因为缺了必填的内容，直接报错）。只改一部分，应该用 `PATCH`。

`PATCH` 的修改说明有不同的写法，常见的是 JSON Merge Patch 和 JSON Patch，用哪种要在 `Content-Type` 里写明。

## 四、结果交给状态码

看第一位数字就能分清大类：2 开头是成功，3 开头是还要再走一步，4 开头是请求有问题或没法照办，5 开头是服务端出了问题。写接口常用的有这些：

| 状态码 | 什么时候用 |
|---|---|
| 200 OK | 成功，有内容返回 |
| 201 Created | 新建成功，用 `Location` 响应头给出新资源的网址 |
| 204 No Content | 成功，没有内容要返回 |
| 400 Bad Request | 请求本身有问题，比如 JSON 写坏了 |
| 401 Unauthorized | 没有有效的身份凭证 |
| 403 Forbidden | 看懂了请求，但拒绝执行 |
| 404 Not Found | 没有这个资源，或者不想透露它存在 |
| 409 Conflict | 和资源现在的状态冲突，比如书已经借出去了 |
| 422 Unprocessable Content | 格式没错，内容处理不了，比如页数填了负数 |
| 500 Internal Server Error | 服务端遇到意外 |

**401 和 403 别弄混。** 401 的名字叫 Unauthorized（未授权），说的却是「不知道你是谁」：没带凭证，或者凭证无效。403 是「不让你做」，典型的情况是知道你是谁，而你的权限不够。遇到 401，换一份有效的凭证再试；遇到 403，拿同一份凭证重发没有意义。

**不要一律返回 200。** 状态码不只是给前端看的，缓存、代理这些通用软件也靠它理解结果。出了错还返回 200，等于告诉它们「这次成功了」。如果是 `GET`，又没写缓存规则，缓存甚至可能把这条错误当成正常结果存下来。

还有几个名字容易写错：

| 写法 | 应该是 |
|---|---|
| 301、302 标成 No Content | 301 是 Moved Permanently，302 是 Found；No Content 是 204 |
| 400 叫 Invalid Request | Bad Request |
| 422 叫 Unprocessable Entity | 这是以前的名字，RFC 9110 起叫 Unprocessable Content |

## 五、放在一起看

一个小图书馆的接口，可以这样设计：

| 要做的事 | 请求 | 成功时返回 |
|---|---|---|
| 看全部图书 | `GET /books` | 200 |
| 新增一本 | `POST /books` | 201 |
| 看某一本 | `GET /books/42` | 200 |
| 整份替换 | `PUT /books/42` | 200 或 204，新建了是 201 |
| 只改书名 | `PATCH /books/42` | 200 或 204 |
| 删掉一本 | `DELETE /books/42` | 204 |
| 看书评 | `GET /books/42/reviews` | 200 |
| 写书评 | `POST /books/42/reviews` | 201 |
| 借书 | `POST /loans` | 201 |

拿借书走一遍。请求里写清楚哪本书、谁来借，并带上身份凭证：

```http
POST /loans HTTP/1.1
Host: api.example.com
Authorization: Bearer <令牌>
Content-Type: application/json

{ "book": 42, "reader": 7 }
```

借成功了，就多出一条借阅记录，`Location` 是它的网址：

```http
HTTP/1.1 201 Created
Location: /loans/1001
Content-Type: application/json

{ "id": 1001, "book": 42, "reader": 7 }
```

借不成，网址和方法都不用变，换个状态码就能看出是哪一类问题：没登录是 401，没有借书的权限是 403，书已经借出去了是 409。具体原因再写进返回的内容里。

前面几条都在这里：借阅是资源，`POST` 是动作，201 是结果；请求自己带齐了信息，服务端不用记得你刚才看过哪本书。

## 小结

设计一个接口时，按顺序问三个问题：**操作的是什么？要对它做什么？结果怎样？** 答案分别写进网址、方法和状态码。

## 参考资料

- [Fielding 博士论文第 5 章](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm)：REST 的定义，无状态见 5.1.3，统一接口见 5.1.5，资源见 5.2.1.1
- [REST APIs must be hypertext-driven](https://roy.gbiv.com/untangled/2008/rest-apis-must-be-hypertext-driven)：Fielding 对「返回内容要带链接」的说明
- [RFC 9110 · HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)：资源见 3.1 节，方法见第 9 节，状态码见第 15 节
- [RFC 3986 · URI](https://www.rfc-editor.org/rfc/rfc3986.html)：路径的层级见 3.3 节
- [RFC 5789 · PATCH Method for HTTP](https://www.rfc-editor.org/rfc/rfc5789.html)，两种修改说明的写法见 [RFC 7396](https://www.rfc-editor.org/rfc/rfc7396.html) 和 [RFC 6902](https://www.rfc-editor.org/rfc/rfc6902.html)
- [RFC 9205 · Building Protocols with HTTP](https://www.rfc-editor.org/rfc/rfc9205.html)：为什么要用好状态码，见 4.6 节
