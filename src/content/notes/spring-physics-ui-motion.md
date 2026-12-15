---
title: 阻尼谐振子与前端动效：让交互具备真实的物理阻尼
summary: 拆解二阶弹簧微分方程在 UI 交互中的数值积分方式，以及为什么中断连续性比花哨的曲线更重要。
category: note
date: 2026-11-28
tags: [交互动效, 物理引擎, TypeScript]
featured: true
---

绝大多数网页动效之所以显得“塑料”，问题不在于帧率，而在于 **速度在被打断时瞬间归零**。基于固定时长的 CSS transition 在目标值频繁变化时，往往会出现生硬的折角。

相比之下，二阶弹簧系统只关心当前位移 `x`、当前速度 `v` 与目标位置 `target`，天然保留动量。

## 弹簧的核心微分方程

一个标准的阻尼谐振子满足胡克定律与粘滞阻尼的合力方程：

```ts
interface SpringState {
  position: number;
  velocity: number;
}

export function stepSpring(
  state: SpringState,
  target: number,
  stiffness: number,
  damping: number,
  mass: number,
  dt: number
): SpringState {
  const force = -stiffness * (state.position - target);
  const damper = -damping * state.velocity;
  const acceleration = (force + damper) / mass;

  const velocity = state.velocity + acceleration * dt;
  const position = state.position + velocity * dt;
  return { position, velocity };
}
```

这里采用 **半隐式欧拉积分（Semi-implicit Euler）**：先更新速度，再用新速度更新位置。相比显式欧拉，它在相同步长下能量更稳定，不会轻易发散爆炸。

## 临界阻尼与自动休眠

工程落地时有两个容易忽略的细节：

- **帧时间钳位**：浏览器切到后台再切回时，`dt` 可能高达数秒，必须用 `Math.min(dt, 0.032)` 限制单步时长，避免数值炸飞。
- **能量阈值休眠**：当位移误差与速度都小于极小阈值（如 `0.001`）时，直接对齐目标值并停止 `requestAnimationFrame`，让页面在静止时保持零 CPU 占用。

### 亲手调参感受阻尼比

本站在作品集模块内置了一个实时 **弹簧物理沙盒**，你可以拖动滑块调整刚度 `k`、阻尼 `c` 和质量 `m`，实时观察欠阻尼回弹、临界阻尼与过阻尼的位移曲线差异。
