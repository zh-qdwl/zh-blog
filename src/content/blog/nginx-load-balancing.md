---
title: Nginx 负载均衡：几种分法怎么选，后端挂了会怎样
description: 轮询的「平均」是有前提的，返回 500 的后端默认不会被摘掉，多个 worker 不加 zone 会各记各的账。对照官方文档，把 upstream 里容易想当然的几处讲清楚。
pubDate: 2026-12-24
category: 教程
tags: ['Nginx', '负载均衡', '教程']
---

配负载均衡很容易：`upstream` 里写几台后端，`proxy_pass` 指过去，就能用了。难的是后面的问题：为什么有的机器忙、有的机器闲？一台挂了，用户会不会看到报错？

2020 年我在 CSDN 写过一篇 Nginx 负载均衡的笔记，这两个问题都没有讲清楚，有几处说法现在也过时了。这篇对照官方文档重写一遍。

先给结论：

- **请求快慢差不多**，用默认的轮询；机器配置不一样，再加权重。
- **请求有快有慢**，用 `least_conn`。
- **同一个人必须去同一台**，优先用 `sticky cookie`（1.29.6 起开源版也有），`ip_hash` 分得比较粗。
- **后端连不上**，Nginx 会自动换一台；**后端返回 500**，默认不会。
- **有多个 worker 进程**，记得加 `zone`。

## 一、轮询的「平均」有前提

不写任何算法，Nginx 用的就是轮询，请求轮流分给每台后端。

很多人以为轮询就等于负载平均，但官方文档写了前提：请求要足够多，每个请求的处理方式差不多，而且完成得够快，各台分到的数量才会大致相等。

更要紧的是，它分的是**请求的个数**，不管每个请求有多重。假设有两台后端，一台分到的都是查详情，另一台分到的都是导报表，个数一样，忙闲差得远。

所以觉得「不平均」的时候，先弄清楚是哪一种：是个数不平均，还是个数平均、忙闲不平均。把每个请求去了哪台、花了多久记进日志，就能看出来（写在 `http` 里）：

```nginx
log_format lb
    '$remote_addr "$request" $status '
    'to=$upstream_addr code=$upstream_status '
    'time=$upstream_response_time';

access_log /var/log/nginx/access.log lb;
```

`$upstream_addr` 里如果有好几个地址，用逗号隔开，说明这个请求试过不止一台。

## 二、几种分法怎么选

**轮询**：默认就是它，不用写。适合每个请求的轻重差不多的接口。

**权重**：给配置高的机器多分一些。它不是单独的算法，轮询、`least_conn`、`ip_hash` 都能配合它用。

```nginx
upstream app {
    server 10.0.0.11:8080 weight=3;
    server 10.0.0.12:8080;
    server 10.0.0.13:8080;
}
```

不写权重就是 1，所以上面每 5 个请求，3 个去第一台，另外两台各 1 个。

**`least_conn`**：分给当前活动连接最少的那台，也会考虑权重。慢请求占着连接不放，那台的连接数就高，新请求自然会去别的机器。请求有快有慢时，它比轮询合适。

```nginx
upstream app {
    least_conn;
    server 10.0.0.11:8080;
    server 10.0.0.12:8080;
}
```

算法要写在 `server` 列表的上面。

**`hash`**：按你指定的内容分，内容相同就去同一台。最适合后面是缓存服务器的情况，按网址分，同一个网址总是命中同一台的缓存：

```nginx
upstream cache {
    hash $request_uri consistent;
    server 10.0.0.21:8080;
    server 10.0.0.22:8080;
}
```

`consistent` 最好带上。不带的话，加一台或减一台，大部分网址都可能换到别的机器，缓存也就跟着失效；带上之后，只有少数会换。

## 三、让同一个人总去同一台

登录状态只存在某一台机器的内存里，就会有这个需求。常见的写法是 `ip_hash`，但它有两个地方和直觉不一样：

- **IPv4 只看前三段。** `192.168.1.5` 和 `192.168.1.200` 在它眼里是同一个，会去同一台。用户集中在几个网段时，分配就会明显偏向某几台。
- **它认的是 Nginx 看到的地址。** 前面如果还有一层代理或 CDN，看到的就是那一层的地址，得先用 realip 模块还原出真正的客户端地址。只信任这层代理的地址（`set_real_ip_from`），否则客户端可以伪造。这个模块默认不编译进去，先用 `nginx -V` 看看有没有。

还有一个维护时的坑：临时撤下一台，要给它标上 `down`，不要直接删掉那一行，这样才能保住其他人原来的分配。

从 1.29.6 开始（稳定版是 1.30.0），开源版有了更准的办法：

```nginx
upstream app {
    server 10.0.0.11:8080;
    server 10.0.0.12:8080;
    sticky cookie srv_id expires=1h path=/;
}
```

第一次访问时照常分配，Nginx 顺手写一个 Cookie，记下是哪一台；之后带着这个 Cookie 来，就去同一台。它认的是浏览器，不是网段。

`expires=1h` 是让浏览器把这个 Cookie 留 1 小时，过期后可能换到别的机器；不写的话，留到浏览器关掉为止。

不过，绑定只管「去哪台」，不管「数据在不在」。绑定的那台挂了，Nginx 会重新选一台，只存在原来那台内存里的登录状态还是会丢。能把会话放到 Redis 这类共享的地方，就不需要绑定了。

## 四、后端挂了会怎样

开源版做的是**被动检查**：不会主动去探测后端，而是看真实请求有没有失败。定时主动探测是商业版的功能。

过程是这样的：

1. 请求发给某一台，连不上，或者超时了，Nginx 记一次失败，把这个请求换到下一台。如果已经开始给用户返回内容，中途出错就换不了了。
2. 在 `fail_timeout` 这段时间里失败够 `max_fails` 次，这一台就被标成不可用，暂时不再分给它。
3. 停多久？还是 `fail_timeout`。时间到了，Nginx 会用真实的用户请求再去试，成功了就恢复。

`fail_timeout` 一个参数管两件事，既是统计失败的时间窗口，也是停用的时长。默认值是 `max_fails=1`、`fail_timeout=10s`，也就是失败一次就停 10 秒。

有四点最容易想当然：

**返回 500 默认不算失败。** 程序出错、每个请求都返回 500 的后端，在 Nginx 看来一切正常，请求照样分给它。哪些状态码算失败，由 `proxy_next_upstream` 决定，比如：

```nginx
proxy_next_upstream error timeout http_502 http_503 http_504;
```

这里没有写 `http_500`，是有意的。如果 500 是代码的 bug，换哪台结果都一样，只会让一个请求把每台都试一遍，给每台都记上一次失败，正常的机器也可能因此被摘掉。如果只是某一台会报 500，写上 `http_500` 才有用，最好再用 `proxy_next_upstream_tries` 限制最多试几台。

**POST 默认不会换一台重发。** 从 1.9.13 起，POST、PATCH 这类请求只要已经发给了后端，出错也不会再发给下一台。因为 Nginx 不知道前一台处理了没有，再发一次，可能就多下了一单。想改变这个行为要加 `non_idempotent`，没有把握别加。

**连不上，默认最多要等 60 秒。** `proxy_connect_timeout` 默认就是 60 秒。机器整台断网时，用户可能要等很久才会被换到另一台，建议改成几秒。

**只有一台后端时，这些都不起作用。** `max_fails` 和 `fail_timeout` 会被忽略，它永远不会被标成不可用。

最后说 `backup`。它是替补：其他服务器都不可用时才会用到，平时收不到请求。它不能和 `hash`、`ip_hash`、`random` 一起用。

## 五、多个 worker，要加 zone

Nginx 可以开多个 worker 进程，由 `worker_processes` 决定。如果 `upstream` 里没写 `zone`，**每个 worker 各记各的账**：每台后端有多少连接、失败过几次，互相都不知道。

官方指南举了两个后果：

- **坏掉的后端摘不干净。** 一个 worker 已经认定它不可用，别的 worker 还在往那儿发。要让所有 worker 都停下来，得在 `fail_timeout` 这段时间里，每个 worker 都失败够 `max_fails` 次。比如 `max_fails=3`、4 个 worker，加起来就是 12 次。
- **`least_conn` 不太准。** 每个 worker 只看得到自己的连接数，可能不约而同挑中同一台。请求少的时候更明显，请求多了会好转。

解决办法是加一行，让它们共用一份：

```nginx
zone app 64k;
```

`app` 是名字，`64k` 是共享内存的大小。

## 六、合在一起

一份可以照着改的配置，放在 `http` 里：

```nginx
upstream app {
    zone app 64k;
    least_conn;

    server 10.0.0.11:8080 max_fails=3 fail_timeout=30s;
    server 10.0.0.12:8080 max_fails=3 fail_timeout=30s;
    server 10.0.0.20:8080 backup;
}

server {
    listen 80;

    location / {
        proxy_pass http://app;
        proxy_set_header Host $host;
        proxy_connect_timeout 3s;
        proxy_next_upstream error timeout http_502 http_503 http_504;
    }
}
```

`Host` 那一行别漏。不写的话，后端收到的 `Host` 是 `app`，也就是 `upstream` 的名字，不是用户访问的域名。

里面的数字要按自己的情况调。`max_fails` 设得太小，网络抖一下就会摘掉一台；`fail_timeout` 设得太长，后端恢复了也要等很久才有请求。

## 七、旧笔记里要改的几处

| 旧笔记 | 现在该怎么说 |
|---|---|
| `fail_timeout` 是失败后暂停服务的时间 | 只说了一半，它也是统计失败次数的时间窗口 |
| 其他机器故障或者繁忙时，会用到 `backup` | 文档只写了不可用时，没有「繁忙」 |
| `ip_hash` 解决了会话共享 | 会话并没有共享，只是让同一个人尽量回到同一台 |
| 按网址哈希算第三方算法 | `hash` 从 1.7.2 起就是内置的 |
| `sticky` 是商业版的功能 | 1.29.6 起开源版也有，稳定版是 1.30.0 |
| `least_time` 是商业版的功能 | 1.31.0 起开源版也有，1.30 稳定版还没有 |

后两条在 2020 年是对的，是后来才放开的。查 Nginx 的资料时，先看清楚它说的是哪个版本。

## 小结

负载均衡配得对不对，可以拿三个问题问自己：**我要的平均，是请求个数，还是忙闲程度？后端怎样才算挂了？几个 worker 是不是在看同一本账？**

第一个决定用哪种分法，第二个决定 `proxy_next_upstream` 写什么，第三个就是那行 `zone`。

## 参考资料

- [ngx_http_upstream_module](https://nginx.org/en/docs/http/ngx_http_upstream_module.html)：`upstream` 里每个指令的说明和起始版本
- [ngx_http_proxy_module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)：`proxy_next_upstream` 和几个超时
- [Using nginx as HTTP load balancer](https://nginx.org/en/docs/http/load_balancing.html)：轮询的前提和被动检查
- [HTTP Load Balancing 管理指南](https://docs.f5.com/nginx/admin-guide/load-balancer/http-load-balancer/)：多个 worker 共享数据见「Share data with multiple worker processes」一节
- [ngx_http_realip_module](https://nginx.org/en/docs/http/ngx_http_realip_module.html)
- 更新记录：[主线版本](https://nginx.org/en/CHANGES)、[1.30 稳定版](https://nginx.org/en/CHANGES-1.30)
