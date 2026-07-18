# Gift Points Team Transfer Prototype

An interactive prototype for transferring personal gift points into a team created by the current user.

## Local development

```sh
npm ci
npm run dev
```

Run the test suite with:

```sh
npm test
```

Live prototype: https://thedeathsheep.github.io/gift-points-team-transfer-prototype/

## 原型边界

- 原型使用固定演示业务日期，保证长期可测试；真实系统应由服务端传入当前业务日期。
- localStorage 演示仅支持单浏览器会话；真实并发与原子记账由服务端事务负责。
- 本原型不实现跨标签账务、Web Locks 或后端逻辑。
