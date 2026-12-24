---
title: 多版本 Go 怎么管：先用自带的办法，再考虑 GVM
description: Go 1.21 起，go 命令自己就能按项目下载和切换版本。这篇先讲 go.mod 和 GOTOOLCHAIN 怎么用，再讲什么情况才需要 GVM，以及它的常用命令。
pubDate: 2026-08-14
updatedDate: 2026-12-24
category: 教程
series: 终端效率工具
tags: ['Go', 'GVM', '教程']
---

手上几个项目要用不同版本的 Go，不一定要装版本管理工具。从 1.21 起，`go` 命令自己就会下载和切换版本；更老的版本，官方也有单独安装的办法。先看这些够不够用，不够再考虑 GVM。

## 一、用 Go 自带的办法

下面前两节要求本机的 Go 不低于 1.21。

### 写明项目最低要求：go.mod

```
go 1.26.0
toolchain go1.26.12
```

- **`go` 行是最低版本**。低于它的 Go 不能构建这个项目。
- **`toolchain` 行是建议版本**，可以不写。本机的 Go 比它旧，`go` 命令会下载这个版本来用；本机的更新，就直接用本机的，不会降下来。

改这两行用 `go get`：

```bash
go get go@1.26.0 toolchain@go1.26.12
```

所以 `go.mod` 只保证「不低于某个版本」。同一个项目，有人用 1.26，有人用 1.27，都是正常的。

### 固定用某个版本：GOTOOLCHAIN

要让所有人、所有机器都用同一个版本，设置环境变量 `GOTOOLCHAIN`。它不跟着仓库走，每台机器都要设：

```bash
# 只对这一条命令生效
GOTOOLCHAIN=go1.26.12 go test ./...

# 写进 Go 的用户配置，以后都用它
go env -w GOTOOLCHAIN=go1.26.12

# 取消上面的配置
go env -u GOTOOLCHAIN
```

`go` 命令先在 `PATH` 里找 `go1.26.12`，找不到就下载。项目要求的版本比它高时会报错，不会自动换成新的。

在 CI 里设好这个变量，构建用的版本就固定了。前提是镜像里的 Go 不低于 1.21，更老的版本不认识这个变量，会直接用自己来构建，也不报错。

还有两个值会遇到：

- **`auto`** 是官方安装包的默认值，就是上一节说的，本机版本不够新才下载。
- **`local`** 只用本机装的那个，不下载。版本不够时会报错：

  ```text
  go: go.mod requires go >= 1.27.5 (running go 1.24.13; GOTOOLCHAIN=local)
  ```

默认值不一定都是 `auto`：官方 Docker 镜像设的是 `local`，从系统软件源装的 Go 也可能改过。用 `go env GOTOOLCHAIN` 可以查。

### 单独装一个旧版本：golang.org/dl

老项目要用 1.21 之前的版本，可以在现有的 Go 之外再装一个：

```bash
go install golang.org/dl/go1.20.14@latest
go1.20.14 download
go1.20.14 version
```

装完多出一个 `go1.20.14` 命令，和原来的 `go` 互不影响。提示找不到命令时，把 `$(go env GOPATH)/bin` 加进 `PATH`。

不想要了，先用 `go1.20.14 env GOROOT` 查出它装在哪，删掉那个目录，再删掉 `go1.20.14` 这个文件。

官方只维护最近两个大版本，2026 年 12 月是 1.27 和 1.26。更早的版本不再有安全修复，能升级还是尽早升级。

## 二、什么情况才需要 GVM

GVM（Go Version Manager）是一组 Shell 脚本。它改的是当前终端的环境变量，让 `go` 这个命令直接指向选中的版本。下面两种情况可以考虑它：

- 要经常在好几个 1.21 之前的老版本之间换，而且脚本、Makefile 里写的都是 `go`，不方便逐个改成 `go1.20.14`。
- 接手的机器或项目已经在用它。

决定之前先知道两件事：它的主分支从 2023 年 8 月之后没有新提交；它用在 Linux、macOS 和 FreeBSD 上，Windows 上要放进 WSL 里用。

## 三、GVM 怎么用

下面的命令照 GVM 的 README 和脚本整理，没有逐条实际运行过。

### 安装

先按 [README](https://github.com/moovweb/gvm#installing) 装好所在系统的依赖，再执行：

```bash
bash < <(curl -s -S -L https://raw.githubusercontent.com/moovweb/gvm/master/binscripts/gvm-installer)
```

用 zsh 的话，把开头的 `bash` 换成 `zsh`。这条命令会直接运行网上下载的脚本，介意的话先下载下来看一遍。

GVM 装在 `~/.gvm`，并在 Shell 的配置文件末尾加一行加载它的命令。装完重开一个终端才能用。

`gvm use` 要改当前终端的环境变量，靠的是一个 Shell 函数，脚本和 CI 里不会自动加载。提示 `gvm: command not found` 时，在脚本开头加一行：

```bash
source "$HOME/.gvm/scripts/gvm"
```

### 安装和切换版本

```bash
gvm listall                     # 列出能装的版本
gvm install go1.20.14 -B        # 安装，-B 表示下载官方编译好的包
gvm list                        # 列出已经装好的，当前版本前面有 =>
gvm use go1.20.14               # 切换，只对当前终端生效
gvm use go1.20.14 --default     # 切换并设为默认，新开的终端也用它
gvm uninstall go1.20.14         # 卸载一个版本
gvm implode                     # 删除 GVM 和它装的所有 Go，会先问一次
```

安装时建议都带上 `-B`。不带的话，GVM 会下载源码在本机编译，而编译 Go 需要先有一个旧一点的 Go。官方的规则是：编译 1.N（N 不小于 22），至少需要 1.M，M 是 N−2 再向下取到偶数。比如编译 1.26 和 1.27，都要先有 1.24，而且不能低于 1.24.6。

有些平台没有老版本的官方包，`-B` 就用不了。比如 Apple 芯片的 Mac，从 1.16 才开始有。FreeBSD 上也不要用 `-B`，脚本下载的是 Linux 的包。

### 两个要留意的地方

**选中的版本仍可能被换掉。** 用 GVM 切到 1.21 或更新的版本后，如果 `go.mod` 要求的版本更高，`go` 命令还是会自己去下载。要严格用选中的版本，再执行 `export GOTOOLCHAIN=local`。

**`GOPATH` 会变。** GVM 把它改成 `~/.gvm/pkgsets/<版本>/global`，每个 Go 版本各一份。`go install` 装的命令行工具也放在里面，换一个版本就找不到了，要重新装。

GVM 还有一个 `pkgset` 功能，用来给不同项目分开放依赖。项目用了 Go Modules 就不需要它，依赖的版本已经记在 `go.mod` 里。

## 参考资料

- [Go Toolchains](https://go.dev/doc/toolchain)：`go` 行、`toolchain` 行和 `GOTOOLCHAIN` 的规则
- [Managing Go installations](https://go.dev/doc/manage-install)：用 `golang.org/dl` 安装和卸载多个版本
- [Release History](https://go.dev/doc/devel/release)：各版本的发布日期和维护范围
- [Installing Go from source](https://go.dev/doc/install/source)：编译 Go 需要哪个版本
- [GVM 仓库](https://github.com/moovweb/gvm)：安装方法、依赖和全部选项
