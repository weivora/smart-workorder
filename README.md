<img width="2860" height="1400" alt="微信图片_20261128213553_363_78" src="https://github.com/user-attachments/assets/62d414cf-d030-47a6-b557-06075a54f592" /># 智维工单 · 数字化运维管理平台

一个用于**数字化开发岗作品集**的可运行 MVP：微信小程序现场报修 + Spring Boot 工单管理后台 + 运营数据看板。

核心业务闭环：

> 小程序上报 → 工单池 → 派单/接单 → 处理 → 验收 → 数据看板

## 1. 技术栈

| 层 | 技术 |
|---|---|
| 管理后台 | 原生 HTML / CSS / JavaScript，Canvas 图表 |
| 小程序 | 微信原生小程序（WXML / WXSS / JS） |
| 后端 | Spring Boot 2.7、Spring MVC、Spring Data JPA |
| 数据库 | H2（本地演示，MySQL 兼容模式）；MySQL 8（生产配置） |
| 鉴权 | Bearer Token + 角色权限 |
| 构建 | Maven 3.9、Java 8 |

## 2. 快速启动

### 2.1 启动后端

```powershell
cd server
mvn -DskipTests package
java -jar target/workorder-server-1.0.0.jar
```

本机没有 Maven 时，项目内已放置便携版：

```powershell
cd server
..\.tools\apache-maven-3.9.9\bin\mvn.cmd -DskipTests package
D:\java\bin\java.exe -jar target\workorder-server-1.0.0.jar
```

访问：<http://127.0.0.1:8080>

演示账号（密码均为 `123456`）：

| 账号 | 角色 | 用途 |
|---|---|---|
| `admin` | 管理员 | 全部权限、派单、关闭 |
| `dispatcher` | 调度员 | 派单、查看数据 |
| `worker1` | 维修人员 | 接单、提交处理结果 |
| `user` | 报修人 | 提交工单、验收 |

首次启动会自动生成 36 条演示工单和操作日志，数据保存在 `server/data/`。
删除 `server/data/` 后重启即可重置演示数据。

### 2.2 运行微信小程序

1. 微信开发者工具 → 导入项目 → 选择 `miniprogram/` 目录。
2. AppID 可选择“测试号”，项目已配置 `touristappid`。
3. 详情 → 本地设置 → 勾选 **不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书**。
4. 确认 `miniprogram/app.js` 中 `baseUrl` 为 `http://127.0.0.1:8080`。
5. 编译运行。真机调试时把 `127.0.0.1` 改成电脑局域网 IP。

小程序现在以登录页作为入口，使用账号密码登录（密码均为 `123456`）；登录后可在“我的”页切换维修工/管理员身份体验不同操作。

## 3. 功能清单

### 管理后台
- 登录、角色识别、退出
- 工作台 KPI：总量、待处理、处理中、超时
- 近 7 日新增/完成趋势、状态分布、分类占比
- 工单中心：状态筛选、关键词搜索、优先级筛选、只看我的
- 工单详情：状态、SLA、处理人、问题描述、时间线
- 派单、接单、提交完成、验收通过/驳回、关闭工单、补充备注
- 新建工单
- 数据中心：平均解决时长、满意度、闭环率、超时率、运营洞察

### 小程序
- 登录页：账号密码登录、演示账号快捷填充
- 报修首页、数据概览、最近工单
- 提交报修：分类、优先级、位置、描述、附件说明
- 工单列表：状态筛选、下拉刷新
- 工单详情：进度时间线、验收、接单、提交处理结果、备注
- 我的：切换演示身份、退出登录

## 4. 工单状态机

```text
PENDING（待受理）
  └─ 派单 → ASSIGNED（待接单）
        └─ 接单 → PROCESSING（处理中）
              └─ 提交完成 → PENDING_VERIFY（待验收）
                    ├─ 验收通过 → COMPLETED（已完成）
                    ├─ 验收驳回 → PROCESSING
                    └─ 管理员关闭 → CLOSED（已关闭）
```

SLA：紧急 4h、高 8h、普通 24h、低 48h；超时工单在看板和列表中高亮。

## 5. 接口概览

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/auth/login` | 登录 |
| GET | `/api/dashboard` | 看板统计 |
| GET | `/api/tickets` | 工单列表（status/keyword/scope） |
| POST | `/api/tickets` | 新建工单 |
| GET | `/api/tickets/{id}` | 工单详情 + 时间线 |
| POST | `/api/tickets/{id}/assign` | 派单 |
| POST | `/api/tickets/{id}/accept` | 接单 |
| POST | `/api/tickets/{id}/resolve` | 提交完成 |
| POST | `/api/tickets/{id}/verify` | 验收/驳回 |
| POST | `/api/tickets/{id}/close` | 关闭 |
| POST | `/api/tickets/{id}/comments` | 添加备注 |
| GET | `/api/workers` | 维修人员列表 |
| GET | `/api/meta` | 分类/优先级/状态字典 |

除登录和 `/api/health` 外，均需要 `Authorization: Bearer <token>`。

## 6. 项目结构

```text
workorder-portfolio/
├─ server/                    Spring Boot 后端 + 管理后台静态页
│  ├─ src/main/java/com/digital/workorder/
│  │  ├─ api/                 控制器、DTO、异常处理
│  │  ├─ auth/                Token 与拦截器
│  │  ├─ config/              CORS、种子数据
│  │  ├─ domain/              User / Ticket / TicketLog
│  │  ├─ repo/                JPA Repository
│  │  └─ service/             工单状态流与统计
│  └─ src/main/resources/static/  管理后台
├─ miniprogram/               微信原生小程序
├─ docs/                      数据库、演示脚本、作品集材料、截图
├─ scripts/screenshot.js      Edge CDP 自动截图
└─ README.md
```

## 7. 切换到 MySQL

```powershell
java -jar target/workorder-server-1.0.0.jar --spring.profiles.active=mysql
```

先创建数据库：

```sql
CREATE DATABASE workorder DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

修改 `server/src/main/resources/application-mysql.properties` 中的账号密码即可。JPA 会自动建表。

## 8. 截图

| 页面 | 截图 |
|---|---|
| 登录 |<img width="2860" height="1400" alt="微信图片_20261128213553_363_78" src="https://github.com/user-attachments/assets/efd85af8-e886-4249-8d3f-43d98d0950ba" />|
| 工作台 |<img width="2828" height="1412" alt="微信图片_20261128213606_364_78" src="https://github.com/user-attachments/assets/85d234cf-762e-4481-bb78-b0a86d13a5b9" />|
| 工单中心 |<img width="2868" height="1428" alt="微信图片_20261128213640_365_78" src="https://github.com/user-attachments/assets/d40e7c3f-d93f-4878-ba85-15af9e0ff093" />|
| 工单详情 |<img width="2852" height="1408" alt="微信图片_20261128213655_366_78" src="https://github.com/user-attachments/assets/bb1486fa-3121-48ad-bf7e-ab6073d63280" />|
| 数据中心 | <img width="2880" height="1424" alt="微信图片_20261128213813_369_78" src="https://github.com/user-attachments/assets/055afd66-d635-4581-90aa-9ac5a24b8610" />|
| 新建工单 |<img width="2854" height="1374" alt="微信图片_20261128213825_370_78" src="https://github.com/user-attachments/assets/5d56aeab-fd8b-4ffa-abbb-860d135f7f02" />|

## 9. 说明

- 这是演示型 MVP，登录使用内存 Token、密码为明文，生产环境应替换为 BCrypt + JWT/Spring Security。
- 附件当前为文字说明，生产环境应接入对象存储（OSS/COS/MinIO）。
- 消息通知、自动派单算法、多租户可作为后续迭代。
- 小程序真实上线需要企业主体 AppID、HTTPS 域名和微信审核。
