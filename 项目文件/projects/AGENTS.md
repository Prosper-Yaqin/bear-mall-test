# 小熊商城 - AGENTS.md

## 项目概览

小熊商城是一款轻量级 B2C 电商 Web 系统，包含 C 端用户购物前台和 B 端运营管理后台。

## 技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI**: shadcn/ui + Tailwind CSS 4
- **Database**: Supabase (PostgreSQL)
- **Auth**: 自定义 Session Cookie 认证

## 目录结构

```
src/
├── app/
│   ├── (shop)/          # C端用户前台
│   │   ├── page.tsx     # 首页
│   │   ├── products/    # 商品列表/详情
│   │   ├── cart/        # 购物车
│   │   ├── checkout/    # 结算
│   │   ├── orders/      # 订单
│   │   ├── coupons/     # 优惠券
│   │   ├── profile/     # 个人中心
│   │   ├── login/       # 登录
│   │   └── register/    # 注册
│   ├── admin/           # B端管理后台
│   │   ├── page.tsx     # 商品管理
│   │   ├── orders/      # 订单管理
│   │   └── coupons/     # 优惠券管理
│   ├── api/             # API 路由
│   │   ├── auth/        # 认证相关
│   │   ├── products/    # 商品接口
│   │   ├── categories/  # 分类接口
│   │   ├── cart/        # 购物车接口
│   │   ├── orders/      # 订单接口
│   │   ├── coupons/     # 优惠券接口
│   │   └── admin/       # 管理后台接口
│   └── layout.tsx       # 根布局
├── lib/
│   ├── db.ts            # Supabase 客户端
│   └── auth.ts          # 认证工具
├── hooks/
│   └── use-auth.tsx     # 用户认证 Hook
└── storage/database/    # 数据库 Schema
```

## 数据库表

| 表名 | 说明 |
|------|------|
| users | 用户表（含角色区分 admin/user） |
| categories | 商品分类 |
| products | 商品（含上下架状态） |
| cart_items | 购物车 |
| orders | 订单 |
| order_items | 订单商品明细 |
| coupons | 优惠券 |
| user_coupons | 用户优惠券 |
| sessions | 会话 |

## 核心业务规则

- **订单状态流转**: 待付款 → 待发货 → 待收货 → 已完成（支持取消）
- **库存**: 下单锁定 → 支付扣减 → 取消回补
- **优惠券**: 单订单一张满减券，取消订单退回
- **商品上下架**: 下架后 C 端不可见

## 测试账号

- **管理员**: admin / admin123
- **普通用户**: 通过注册页面创建

## 开发命令

```bash
pnpm install       # 安装依赖
pnpm run dev       # 开发模式
pnpm run build     # 构建
pnpm run start     # 生产启动
```
