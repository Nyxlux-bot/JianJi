# 十二生肖剪纸素材

- `yang/`：阳主题，朱红动作版。
- `yin/`：阴主题，暖金版；龙已替换为每只可见龙爪五趾的修正版。
- 每套 12 张，均为 512 × 512 透明 WebP，等比例居中并留白。
- 两套使用相同文件名，方便主题切换时对应加载；已由 `src/components/ZodiacPaperCut.tsx` 接入八字结果页头部（按主题取图，朝右的生肖会镜像成朝左）。

| 文件名 | 生肖 |
| --- | --- |
| rat.webp | 鼠 |
| ox.webp | 牛 |
| tiger.webp | 虎 |
| rabbit.webp | 兔 |
| dragon.webp | 龙 |
| snake.webp | 蛇 |
| horse.webp | 马 |
| goat.webp | 羊 |
| monkey.webp | 猴 |
| rooster.webp | 鸡 |
| dog.webp | 狗 |
| pig.webp | 猪 |

素材由内置 imagegen 生成，拆分源图与预览保存在 `output/imagegen/zodiac-papercut/`。
