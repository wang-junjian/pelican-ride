# 鹈鹕飞骑 · Pelican Ride

## 在线试玩

👉 **[点击开始游戏](https://wang-junjian.github.io/pelican-ride/)**（也可打开仓库内的 **鹈鹕飞骑.html**）

## 离线游玩

双击 **鹈鹕飞骑.html**，在支持 WebGL 2 的浏览器中打开，即可离线游玩。游戏已内嵌 Three.js、中文字体和音效。建议使用启用硬件加速的 Chrome 或 Edge。

## 怎么玩

鹈鹕会自动踩踏。跟着金鱼穿过海上栈道，骑完 1,200 米即可通关。遇到螃蟹或路障时可以换道或跳跃，蓝色箭头会提供 2.65 秒的加速和碰撞保护。

| 操作 | 键盘 | 触屏 |
| --- | --- | --- |
| 开始或继续 | 空格、回车 | 点按按钮 |
| 向左、向右换道 | ← / → 或 A / D | 左右滑动或点按方向按钮 |
| 跳跃 | 空格、↑ 或 W | 上滑、轻点赛道或点按跳跃按钮 |
| 暂停或恢复 | P 或 Esc | 点按暂停或继续 |

每局有 3 颗心。普通碰撞扣 1 颗心并短暂减速，连续碰撞有保护时间。每米 1 分，每条金鱼 10 分，通关时每颗剩余的心再加 100 分。最高分和音效偏好会尝试保存在当前浏览器的本地存储中。

## 开发

单文件版无需安装依赖。修改源码时，在项目目录运行以下命令。

```sh
npm ci
npm run build
npm start
```

本地预览地址为 http://127.0.0.1:4173/ 。修改后重新构建并刷新网页。

- `src/rider.js` 包含鹈鹕、自行车的建模和骨骼联动。
- `src/scenery.js` 和 `src/island.js` 包含海面着色器、栈道、棕榈和灯塔岛。
- `src/props.js` 包含四种道具。
- `src/race.js` 包含路线、积分、跳跃和碰撞逻辑。
- `src/view.js` 负责镜头、光照、渲染和特效。
- `src/main.js`、`src/index.html` 和 `src/style.css` 负责操作、音效、菜单和游戏界面。

`npm test` 在 Node.js 里验证骑行规则与完整路线。安装 Chrome 后可运行 `npm run test:browser` 进行离线浏览器测试，或运行 `node inspect.mjs` 保存桌面及手机尺寸的截图。

## 素材与许可

角色、道具和场景使用 Three.js 程序化建模。三段音效由 Sound 生成。Three.js 使用 MIT 许可，Noto Sans SC 字体采用 SIL Open Font License 1.1。两项许可的全文均已嵌入独立 HTML 文件。

## 许可证

本项目代码基于 [MIT License](LICENSE) 开源。
