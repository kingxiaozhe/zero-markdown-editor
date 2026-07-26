#!/usr/bin/env sh

# 确保脚本抛出遇到的错误
set -e

# 生成静态文件
pnpm build

# 进入生成的文件夹
cd ./dist

# 如需发布到自定义域名，取消注释并换成你的域名
# （上游 nicejade 的 markdown.lovejade.cn 不属于本 fork，勿写回）
# echo 'your.domain.com' > CNAME

# -b main：显式指定分支名，避免机器默认 init 分支是 master 时下面的 refspec 失配
git init -b main
git add -A
git commit -m '🎉 update release'

# 推送到本仓库（fork）的 gh-pages —— 历史上这里指向上游 nicejade 仓库，
# 直接跑会 force push 到别人的生产页面
git push -f git@github.com:kingxiaozhe/zero-markdown-editor.git main:gh-pages
cd -
