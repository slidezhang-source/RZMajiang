# 麻将牌面素材

当前 PNG 牌面来自用户提供的 `原图分割_42张_80x104.zip`，均为
80 × 104 的透明 RGBA 图片，保留压缩包中的原始图片内容。

- `1wan`–`9wan`：一万至九万。
- `1tiao`–`9tiao`：一条至九条。
- `1tong`–`9tong`：一筒至九筒。
- `dong`、`nan`、`xi`、`bei`：东、南、西、北。
- `zhong`、`fa`、`bai`：红中、发财、白板。
- `plum`、`orchid`、`bamboo`、`chrysanthemum`：梅、兰、竹、菊。
- `spring`、`summer`、`autumn`、`winter`：春、夏、秋、冬。

游戏当前使用万、条、筒共 27 种牌面，其余牌面保留供扩展使用。
`back.png` 和 `back.svg` 是指定的黛绿金竹牌背，页面使用 PNG。

透明牌面的浅色牌底由 `Client/src/App.css` 统一绘制；金鸡贴图通过组件样式
保留透明背景。首页与牌桌均通过 `tileImage` 加载 PNG。
除牌背外，同目录的 SVG 是历史素材，目前页面不再引用。
