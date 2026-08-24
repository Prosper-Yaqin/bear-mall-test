import { pgTable, serial, timestamp, varchar, text, integer, numeric, boolean, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 用户表
export const users = pgTable(
  "users",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    username: varchar("username", { length: 50 }).notNull().unique(),
    password_hash: varchar("password_hash", { length: 255 }).notNull(),
    nickname: varchar("nickname", { length: 50 }),
    phone: varchar("phone", { length: 20 }),
    email: varchar("email", { length: 100 }),
    avatar: varchar("avatar", { length: 500 }),
    role: varchar("role", { length: 20 }).notNull().default("user"), // user | admin
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("users_username_idx").on(table.username),
    index("users_role_idx").on(table.role),
  ]
);

// 会话表
export const sessions = pgTable(
  "sessions",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    user_id: varchar("user_id", { length: 36 }).notNull().references(() => users.id),
    token: varchar("token", { length: 255 }).notNull().unique(),
    expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sessions_token_idx").on(table.token),
    index("sessions_user_id_idx").on(table.user_id),
  ]
);

// 商品分类表
export const categories = pgTable(
  "categories",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    name: varchar("name", { length: 50 }).notNull(),
    sort_order: integer("sort_order").notNull().default(0),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("categories_sort_order_idx").on(table.sort_order),
  ]
);

// 商品表
export const products = pgTable(
  "products",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    name: varchar("name", { length: 200 }).notNull(),
    description: text("description"),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(),
    stock: integer("stock").notNull().default(0),
    category_id: varchar("category_id", { length: 36 }).references(() => categories.id),
    image: varchar("image", { length: 500 }),
    status: varchar("status", { length: 20 }).notNull().default("on_sale"), // on_sale | off_sale
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("products_category_id_idx").on(table.category_id),
    index("products_status_idx").on(table.status),
    index("products_price_idx").on(table.price),
    index("products_created_at_idx").on(table.created_at),
  ]
);

// 购物车表
export const cart_items = pgTable(
  "cart_items",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    user_id: varchar("user_id", { length: 36 }).notNull().references(() => users.id),
    product_id: varchar("product_id", { length: 36 }).notNull().references(() => products.id),
    quantity: integer("quantity").notNull().default(1),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("cart_items_user_id_idx").on(table.user_id),
    index("cart_items_product_id_idx").on(table.product_id),
  ]
);

// 订单表
export const orders = pgTable(
  "orders",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    order_no: varchar("order_no", { length: 50 }).notNull().unique(),
    user_id: varchar("user_id", { length: 36 }).notNull().references(() => users.id),
    total_amount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
    discount_amount: numeric("discount_amount", { precision: 10, scale: 2 }).notNull().default("0"),
    coupon_id: varchar("coupon_id", { length: 36 }),
    status: varchar("status", { length: 20 }).notNull().default("pending_payment"), // pending_payment | pending_shipment | pending_receipt | completed | cancelled
    address: varchar("address", { length: 500 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    remark: text("remark"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("orders_order_no_idx").on(table.order_no),
    index("orders_user_id_idx").on(table.user_id),
    index("orders_status_idx").on(table.status),
    index("orders_created_at_idx").on(table.created_at),
  ]
);

// 订单商品明细表
export const order_items = pgTable(
  "order_items",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    order_id: varchar("order_id", { length: 36 }).notNull().references(() => orders.id),
    product_id: varchar("product_id", { length: 36 }).notNull().references(() => products.id),
    product_name: varchar("product_name", { length: 200 }).notNull(),
    product_price: numeric("product_price", { precision: 10, scale: 2 }).notNull(),
    quantity: integer("quantity").notNull(),
    image: varchar("image", { length: 500 }),
  },
  (table) => [
    index("order_items_order_id_idx").on(table.order_id),
    index("order_items_product_id_idx").on(table.product_id),
  ]
);

// 优惠券表
export const coupons = pgTable(
  "coupons",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    name: varchar("name", { length: 100 }).notNull(),
    type: varchar("type", { length: 20 }).notNull().default("threshold"), // threshold (满减券)
    threshold: numeric("threshold", { precision: 10, scale: 2 }).notNull(), // 满多少元
    discount: numeric("discount", { precision: 10, scale: 2 }).notNull(), // 减多少元
    stock: integer("stock").notNull().default(0),
    status: varchar("status", { length: 20 }).notNull().default("active"), // active | inactive
    start_time: timestamp("start_time", { withTimezone: true }).notNull(),
    end_time: timestamp("end_time", { withTimezone: true }).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("coupons_status_idx").on(table.status),
    index("coupons_start_time_idx").on(table.start_time),
    index("coupons_end_time_idx").on(table.end_time),
  ]
);

// 用户优惠券表
export const user_coupons = pgTable(
  "user_coupons",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    user_id: varchar("user_id", { length: 36 }).notNull().references(() => users.id),
    coupon_id: varchar("coupon_id", { length: 36 }).notNull().references(() => coupons.id),
    status: varchar("status", { length: 20 }).notNull().default("unused"), // unused | used | returned
    used_order_id: varchar("used_order_id", { length: 36 }),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    used_at: timestamp("used_at", { withTimezone: true }),
  },
  (table) => [
    index("user_coupons_user_id_idx").on(table.user_id),
    index("user_coupons_coupon_id_idx").on(table.coupon_id),
    index("user_coupons_status_idx").on(table.status),
  ]
);
