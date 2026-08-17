# 小熊商城（宠物版）Postman自动化测试脚本合集

> 项目背景：小熊商城(宠物版)，前后端分离B2C宠物电商；全部为Postman Collection脚本，包含**环境变量、请求、Tests断言脚本**；适合初级接口自动化练习。 前置说明：
>
> 1. 测试环境BaseUrl：`http://test.xiaoxiong‑mall‑pet.com/api`
> 2. 需要在Postman新建环境，配置环境变量：`baseUrl`、`token`、`admin_token`、`user_id`、`order_no`、`coupon_id`
> 3. 流程顺序：用户注册→用户登录（提取token）→商品查询→加购物车→创建订单→模拟支付→取消订单；管理员后台：管理员登录（提取admin_token）、商品新增、优惠券新增
> 4. Tests脚本使用Postman内置JS，可直接粘贴到对应请求的【Tests】标签。

## 一、环境变量配置（Postman环境）

| 变量名      | 初始值                                                       | 说明            |
| ----------- | ------------------------------------------------------------ | --------------- |
| baseUrl     | [http://test.xiaoxiong‑mall‑pet.com/api](http://test.xn--xiaoxiongmallpet-3e6ie.com/api) | 接口基础地址    |
| token       | ""                                                           | C端用户登录令牌 |
| admin_token | ""                                                           | B端管理员令牌   |
| user_id     | ""                                                           | 当前登录用户id  |
| goods_id    | ""                                                           | 被测宠物商品ID  |
| cart_id     | ""                                                           | 购物车记录id    |
| order_no    | ""                                                           | 生成的订单编号  |
| coupon_id   | ""                                                           | 创建的优惠券id  |

------

## 二、C端前台接口合集（请求+Tests脚本）

### 1. 用户注册

- 请求方式：`POST`
- URL：`{{baseUrl}}/user/register`
- Body(raw‑json)

```json
{
  "username":"pet_test01",
  "password":"123456",
  "nickname":"养宠小达人"
}
```

- Tests脚本

```json
// 断言返回状态码
pm.test("接口返回200", function () {
    pm.response.to.have.status(200);
});
pm.test("注册成功code=200",function(){
    var jsonData = pm.response.json();
    pm.expect(jsonData.code).to.eql(200);
    pm.expect(jsonData.msg).to.eql("注册成功");
})
```

### 2. C端用户登录（提取token、user_id存入环境变量）

- 请求方式：`POST`
- URL：`{{baseUrl}}/user/login`
- Body(raw‑json)

```json
{
  "username":"pet_test01",
  "password":"123456"
}
```

- Tests脚本

```json
pm.test("登录接口200",function(){
    pm.response.to.have.status(200);
})
pm.test("登录成功，提取token与user_id",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.environment.set("token", res.data.token);
    pm.environment.set("user_id", res.data.userId);
    console.log("保存用户token：",res.data.token)
})
```

### 3. 获取宠物商品列表

- 请求方式：`GET`
- URL：`{{baseUrl}}/goods/list?category=pet`
- Headers：`Authorization: Bearer {{token}}`
- Tests脚本

```json
pm.test("查询商品列表200",function(){
    pm.response.to.have.status(200);
})
pm.test("返回商品列表数据",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.expect(res.data.list).to.be.an('array');
    // 取第一条宠物商品id存环境变量，供后续下单
    if(res.data.list.length>0){
        pm.environment.set("goods_id",res.data.list[0].id);
        console.log("获取被测商品id：",res.data.list[0].id)
    }
})
```

### 4. 商品详情查询

- 请求方式：`GET`
- URL：`{{baseUrl}}/goods/detail?id={{goods_id}}`
- Headers：`Authorization: Bearer {{token}}`
- Tests脚本

```json
pm.test("商品详情接口200",function(){
    pm.response.to.have.status(200);
})
pm.test("商品详情字段校验",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.expect(res.data).to.have.property("goodsName");
    pm.expect(res.data).to.have.property("stock");
    pm.expect(res.data.stock).to.be.greaterThan(-1);
})
```

### 5. 添加商品到购物车

- 请求方式：`POST`
- URL：`{{baseUrl}}/cart/add`
- Headers：`Authorization: Bearer {{token}}`
- Body(raw‑json)

```json
{
  "goodsId":"{{goods_id}}",
  "count":2
}
```

- Tests脚本

```json
pm.test("加入购物车200",function(){
    pm.response.to.have.status(200);
})
pm.test("加入购物车成功，保存cartId",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.environment.set("cart_id",res.data.cartId);
})
```

### 6. 创建订单（结算购物车）

- 请求方式：`POST`
- URL：`{{baseUrl}}/order/create`
- Headers：`Authorization: Bearer {{token}}`
- Body(raw‑json)

```json
{
  "cartIds":["{{cart_id}}"],
  "couponId":""
}
```

- Tests脚本

```json
pm.test("创建订单接口200",function(){
    pm.response.to.have.status(200);
})
pm.test("订单创建成功，提取订单号order_no",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.expect(res.data.orderNo).not.empty;
    pm.environment.set("order_no",res.data.orderNo);
    console.log("新建订单号：",res.data.order_no)
})
```

### 7. 模拟支付订单

- 请求方式：`POST`
- URL：`{{baseUrl}}/order/pay`
- Headers：`Authorization: Bearer {{token}}`
- Body(raw‑json)

```json
{
  "orderNo":"{{order_no}}"
}
```

- Tests脚本

```json
pm.test("模拟支付接口200",function(){
    pm.response.to.have.status(200);
})
pm.test("模拟支付成功，订单状态更新待发货",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.expect(res.data.orderStatus).eql("WAIT_DELIVER");
})
```

### 8. 查询订单详情

- 请求方式：`GET`
- URL：`{{baseUrl}}/order/detail?orderNo={{order_no}}`
- Headers：`Authorization: Bearer {{token}}`
- Tests脚本

```json
pm.test("订单详情查询200",function(){
    pm.response.to.have.status(200);
})
pm.test("订单详情字段校验",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.expect(res.data.orderNo).eql(pm.environment.get("order_no"));
    pm.expect(res.data).to.have.property("orderStatus");
})
```

### 9. 取消待付款订单

> 注意：需要重新创建一笔待付款订单测试

- 请求方式：`POST`
- URL：`{{baseUrl}}/order/cancel`
- Headers：`Authorization: Bearer {{token}}`
- Body(raw‑json)

```json
{
  "orderNo":"{{order_no}}"
}
```

- Tests脚本

```json
pm.test("取消订单接口200",function(){
    pm.response.to.have.status(200);
})
pm.test("取消订单成功，订单状态为已取消",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.expect(res.data.orderStatus).eql("CANCEL");
})
```

### 10. 用户领取优惠券

- 请求方式：`POST`
- URL：`{{baseUrl}}/coupon/receive`
- Headers：`Authorization: Bearer {{token}}`
- Body(raw‑json)

```json
{
  "couponId":"{{coupon_id}}"
}
```

- Tests脚本

```json
pm.test("领取优惠券200",function(){
    pm.response.to.have.status(200);
})
pm.test("领取优惠券成功",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
})
```

------

## 三、B端后台管理员接口合集

### 11. 管理员登录，获取admin_token

- 请求方式：`POST`
- URL：`{{baseUrl}}/admin/login`
- Body(raw‑json)

```json
{
  "username":"admin",
  "password":"admin123"
}
```

- Tests脚本

```json
pm.test("管理员登录200",function(){
    pm.response.to.have.status(200);
})
pm.test("保存管理员token",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.environment.set("admin_token",res.data.token);
})
```

### 12. 后台新增宠物商品

- 请求方式：`POST`
- URL：`{{baseUrl}}/admin/goods/add`
- Headers：`Authorization: Bearer {{admin_token}}`
- Body(raw‑json)

```json
{
  "goodsName":"幼犬磨牙棒",
  "category":"dog_snack",
  "price":29.9,
  "stock":100,
  "status":1
}
```

- Tests脚本

```json
pm.test("新增商品接口200",function(){
    pm.response.to.have.status(200);
})
pm.test("新增宠物商品成功",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
})
```

### 13. 后台新增满减优惠券

- 请求方式：`POST`
- URL：`{{baseUrl}}/admin/coupon/add`
- Headers：`Authorization: Bearer {{admin_token}}`
- Body(raw‑json)

```json
{
  "couponName":"宠物用品满99减10",
  "fullMoney":99,
  "reduceMoney":10,
  "validStartTime":"2026‑08‑01 00:00:00",
  "validEndTime":"2026‑12‑31 23:59:59",
  "status":1
}
```

- Tests脚本

```json
pm.test("新增优惠券200",function(){
    pm.response.to.have.status(200);
})
pm.test("保存优惠券id",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.environment.set("coupon_id",res.data.couponId);
})
```

### 14. 后台订单发货操作

- 请求方式：`POST`
- URL：`{{baseUrl}}/admin/order/deliver`
- Headers：`Authorization: Bearer {{admin_token}}`
- Body(raw‑json)

```json
{
  "orderNo":"{{order_no}}"
}
```

- Tests脚本

```json
pm.test("后台订单发货接口200",function(){
    pm.response.to.have.status(200);
})
pm.test("订单发货成功状态变为待收货",function(){
    var res = pm.response.json();
    pm.expect(res.code).eql(200);
    pm.expect(res.data.orderStatus).eql("WAIT_RECEIVE");
})
```

------

## 四、Postman集合执行前置脚本（Collection Pre‑request Script）

> 放在Collection级别，每个请求执行前自动执行

```json
// 统一设置请求头
pm.request.headers.add({
  key: "Content‑Type",
  value: "application/json"
});
```

## 五、导出说明&使用步骤

1. 将上面所有请求在Postman新建Collection：`小熊商城宠物版‑接口自动化`
2. 创建Postman环境，填入上面全部环境变量；
3. Pre‑request Script复制到集合层级；每个请求复制对应Body与Tests脚本；
4. 运行顺序：C端注册→C端登录→商品列表→商品详情→加购物车→创建订单；管理员登录→新增优惠券→领取优惠券；模拟支付、发货、取消订单；
5. 支持Newman命令行批量执行输出报告，适合CI练习。

### Newman执行示例（本地命令行）

```cmd
newman run 小熊商城宠物版‑接口自动化.json -e 小熊商城测试环境.json -r html,cli
```

## 六、补充说明

1. 接口返回约定：`code=200`代表业务成功；非200代表业务失败；
2. 本脚本适配练习项目，覆盖电商核心业务接口正向流程；可以自行扩展异常用例：库存不足下单、使用过期优惠券、无token访问接口等；
3. 可以将Collection导出为json文件，放到github仓库`postman/`目录下，和整套测试文档一起托管。

# 小熊商城（宠物版）Postman 异常场景测试脚本（5条）

> 基于前面的集合，新增**异常/负面接口用例**，用于校验接口容错、权限、业务边界；同样复制对应Tests到Postman请求的Tests标签。 公共基础地址：`{{baseUrl}}`，环境变量沿用之前配置。

## 异常01：未携带Token，访问需要登录‑商品详情接口（权限校验）

- 请求方式：`GET`
- URL：`{{baseUrl}}/goods/detail?id={{goods_id}}`
- Headers：**删除Authorization头，不携带token**
- Body：无
- Tests脚本

```json
pm.test("HTTP状态码200", function () {
    pm.response.to.have.status(200);
});
pm.test("未登录访问，返回业务错误code", function () {
    let res = pm.response.json();
    // 预期非200，代表鉴权失败
    pm.expect(res.code).not.eql(200);
    pm.expect(res.msg).to.include("未登录");
});
```

## 异常02：商品库存为0，提交创建订单（校验库存拦截逻辑）

> 前置条件：后台设置某宠物商品库存=0，把该商品id赋值给环境变量`goods_id`

- 请求方式：`POST`
- URL：`{{baseUrl}}/order/create`
- Headers：`Authorization: Bearer {{token}}`
- Body(raw‑json)

```json
{
  "goodsId":"{{goods_id}}",
  "buyCount":1
}
```

- Tests脚本

```json
pm.test("接口http返回200",function(){
    pm.response.to.have.status(200);
});
pm.test("库存为0，禁止创建订单，返回业务错误",function(){
    let res = pm.response.json();
    pm.expect(res.code).not.eql(200);
    pm.expect(res.msg).to.include("库存不足");
});
```

## 异常03：使用已经过期的优惠券下单抵扣

> 前置条件：后台创建一张已过期优惠券，id存入环境变量`coupon_id_expire`（需要新增环境变量）

- 请求方式：`POST`
- URL：`{{baseUrl}}/order/create`
- Headers：`Authorization: Bearer {{token}}`
- Body(raw‑json)

```json
{
  "cartIds":["{{cart_id}}"],
  "couponId":"{{coupon_id_expire}}"
}
```

- Tests脚本

```json
pm.test("http状态200",function(){
    pm.response.to.have.status(200);
});
pm.test("过期优惠券不可使用，业务返回失败",function(){
    let res = pm.response.json();
    pm.expect(res.code).not.eql(200);
    pm.expect(res.msg).to.include("优惠券已过期");
});
```

## 异常04：传入空参数，创建订单（参数合法性校验）

- 请求方式：`POST`
- URL：`{{baseUrl}}/order/create`
- Headers：`Authorization: Bearer {{token}}`
- Body(raw‑json)

```json
{
  "cartIds":[],
  "couponId":""
}
```

- Tests脚本

```json
pm.test("http状态200",function(){
    pm.response.to.have.status(200);
});
pm.test("购物车为空，无法创建订单",function(){
    let res = pm.response.json();
    pm.expect(res.code).not.eql(200);
    pm.expect(res.msg).to.include("请选择商品");
});
```

## 异常05：C端普通用户token，越权访问B端管理员接口（越权测试）

> 使用C端普通用户`{{token}}`去调用后台新增商品接口，正常应该拦截

- 请求方式：`POST`
- URL：`{{baseUrl}}/admin/goods/add`
- Headers：`Authorization: Bearer {{token}}`
- Body(raw‑json)

```json
{
  "goodsName":"越权测试‑猫抓板",
  "category":"cat_toy",
  "price":19.9,
  "stock":50,
  "status":1
}
```

- Tests脚本

```json
pm.test("http返回200",function(){
    pm.response.to.have.status(200);
});
pm.test("普通用户越权访问后台接口，鉴权拦截",function(){
    let res = pm.response.json();
    pm.expect(res.code).not.eql(200);
    pm.expect(res.msg).to.include("无权限");
});
```

------

# 配套环境变量新增

在Postman环境中新增1个变量：

| 变量名           | 示例值 | 说明                             |
| ---------------- | ------ | -------------------------------- |
| coupon_id_expire | 1002   | 已过期优惠券ID，用于异常场景测试 |

# 使用建议

1. 将这5条请求新增到原有`小熊商城宠物版‑接口自动化`Collection集合；
2. 执行顺序放在**正向用例全部跑完之后**；
3. 导出完整集合JSON，放到github仓库目录：`postman/Bear‑Mall‑Pet.postman_collection.json`；环境文件：`postman/Bear‑Mall‑Pet.postman_environment.json`。

## Newman完整执行命令（包含正负向全部用例）

```cmd
newman run postman/Bear‑Mall‑Pet.postman_collection.json -e postman/Bear‑Mall‑Pet.postman_environment.json -r html,cli,junit --report‑html‑export newman‑report.html
```

> 生成的`newman‑report.html`测试报告也可以一并上传github。

