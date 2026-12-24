---
title: tmux 实用指南：会话、窗口与窗格
description: 从 server、会话、窗口、窗格的关系讲起，说清新建、分离、接入和切换怎么用，再讲窗口突然变小的原因和处理办法。
pubDate: 2026-08-14
updatedDate: 2026-12-24
category: 教程
series: 终端效率工具
tags: ['tmux', 'Linux', '教程']
---

在服务器上跑一个两小时的任务，SSH 一断，任务也跟着停了。用 tmux 可以避免这种情况：程序跑在 tmux 的后台进程里，连接断了它还在，下次登录接回去就能继续看。

## 一、四层关系

```
tmux server（后台进程）
└── session 会话        —— 一个工作场景，比如「项目 A」
    └── window 窗口     —— 会话里的一个标签页
        └── pane 窗格   —— 窗口里切出来的一块
```

你眼前的终端只是一个客户端，连在 server 上。关掉终端、断开 SSH，断的是客户端，server 和里面的程序照常运行。常用的三个动作可以这样区分：

- **分离**（detach）：客户端断开，会话还在。
- **接入**（attach）：客户端重新连上。
- **结束会话**（kill-session）：会话和里面的程序一起结束。

server 不是整台机器共用一个，默认每个用户各有一个。所以 `sudo tmux ls` 查的是 root 的会话，看不到你自己的。

## 二、快捷键怎么按

默认的快捷键都要先按**前缀键** `Ctrl+b`。分两步：按住 Ctrl 再按 b，**松开**，然后按后面那个键。下文写作「`Ctrl+b`，`d`」。

忘了快捷键就按 `Ctrl+b`，`?`，它会列出全部快捷键，按 `q` 退出。

## 三、会话

### 新建和接入

```bash
tmux new -s myproject       # 新建会话并进入
tmux new -s myproject -d    # 只新建，先不进入
tmux ls                     # 列出会话，末尾带 (attached) 的正有客户端连着
tmux attach -t myproject    # 接入已有的会话
tmux new -A -s myproject    # 有就接入，没有就新建
```

不起名字的话，会话按 0、1、2 编号，时间一长就分不清哪个是哪个，建议每次都用 `-s` 起名。

登录服务器后固定用最后一条，就不用先查会话在不在。

### 分离

按 `Ctrl+b`，`d`，或者执行 `tmux detach`。你会回到普通终端，会话和里面的程序留在后台。

### 切换

已经在 tmux 里面时，换到另一个会话用 `switch`，不用 `attach`：

```bash
tmux switch -t other
```

也可以按 `Ctrl+b`，`s`，在会话列表里用方向键选，回车进入。

在 tmux 里面执行 `attach`，或者不带 `-d` 的 `new`，都会被拒绝：

```text
sessions should be nested with care, unset $TMUX to force
```

不用照提示去清掉 `$TMUX`。想在里面新建一个会话，先在后台建好，再切过去：

```bash
tmux new -s other -d
tmux switch -t other
```

### 重命名和结束

```bash
tmux rename-session -t 0 myproject    # 把会话 0 改名，也可以按 Ctrl+b，$
tmux kill-session -t myproject        # 结束一个会话
tmux kill-server                      # 结束全部会话
```

## 四、窗口

窗口相当于会话里的标签页，每个占满整个屏幕。

| 按键 | 作用 |
|---|---|
| `Ctrl+b`，`c` | 新建窗口 |
| `Ctrl+b`，`n` / `p` | 下一个 / 上一个窗口 |
| `Ctrl+b`，`0`~`9` | 跳到指定编号的窗口 |
| `Ctrl+b`，`w` | 列出所有窗口，用方向键选 |
| `Ctrl+b`，`,` | 重命名当前窗口 |
| `Ctrl+b`，`&` | 关闭当前窗口，会先问一次 |

## 五、窗格

窗格是把一个窗口切成几块，同时看得见。

| 按键 | 作用 |
|---|---|
| `Ctrl+b`，`"` | 上下分屏 |
| `Ctrl+b`，`%` | 左右分屏 |
| `Ctrl+b`，方向键 | 移到旁边的窗格 |
| `Ctrl+b`，`q` | 显示窗格编号，这时按数字直接跳过去 |
| `Ctrl+b`，`z` | 当前窗格占满窗口，再按一次还原 |
| `Ctrl+b`，空格 | 换一种预设布局，不会新建窗格 |
| `Ctrl+b`，`x` | 关闭当前窗格，会先问一次 |

### 往回翻输出

按 `Ctrl+b`，`[` 进入复制模式，用方向键或 PgUp 翻，按 `q` 退出。

想直接用鼠标滚轮，在 `~/.tmux.conf` 里加一行，这个选项默认是关的：

```bash
set -g mouse on
```

配置文件只在 server 启动时读一次。改完执行 `tmux source-file ~/.tmux.conf`，正在运行的会话也会生效。

## 六、窗口突然变小

终端明明是全屏的，tmux 的内容却只占左上角一块，其余地方是一片小点。

原因是同一个会话接了不止一个客户端，而它们大小不一样。一个窗口只能有一个尺寸，按谁的来，由 `window-size` 这个选项决定，默认值随版本不同：

| 版本 | 默认值 | 效果 |
|---|---|---|
| 3.1 及以后 | `latest` | 按最近用过的那个客户端 |
| 2.9 和 3.0 | `smallest` | 按最小的那个客户端 |

更早的版本没有这个选项，也是按最小的来。用 `tmux -V` 可以查版本。

处理办法有三种：

**1. 在大的终端里按一个键。** 3.1 及以后的版本，窗口会马上变回大终端的尺寸。等小的那边有人操作，又会变小。

**2. 断开小的客户端。** 多半是别处忘了断开的连接。接入时加 `-d`，会把其他客户端都断开：

```bash
tmux attach -d -t myproject
```

只想断开其中一个，先看列表里的尺寸，再按名字断开：

```bash
tmux list-clients
tmux detach-client -t /dev/pts/3
```

**3. 固定按最大的客户端。** 在 `~/.tmux.conf` 里加一行，2.9 及以后的版本可用：

```bash
setw -g window-size largest
```

这样大终端的显示不再受影响，代价是小终端只能看到窗口的一部分。

## 参考资料

- [tmux 官方入门文档](https://github.com/tmux/tmux/wiki/Getting-Started)：四层关系、常用操作和鼠标
- [tmux(1) 手册](https://man.openbsd.org/tmux.1)：每条命令、每个选项和默认快捷键的说明
- [tmux 更新记录](https://github.com/tmux/tmux/blob/master/CHANGES)：`window-size` 在 2.9 加入，3.1 起默认值改为 `latest`
