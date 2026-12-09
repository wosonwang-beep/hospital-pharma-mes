# Codex 工程开发交接任务（实施以同目录 G3.5 JSON 最新审批状态为准）

## 工作目标及边界
产品经理已完成的业务决定和原型交互，是 Codex 的唯一产品设计合同；不能自行重做业务分析、重新设计界面或重新编写已验收的前端原型。
工程任务：在原型 Vue/React 等既有源码基础上，保持设计和交互不变，替换 Mock API，开发真实后端接口、业务实现、数据、权限、审计、安全与自动化测试。
Codex 可以决定内部技术分层、事务、性能和代码实现细节，但不能改变已批准的产品行为或增加用户负担。技术冲突需向产品经理提 CR。
本交接包在生成时为 DRAFT。接手时必须重新检查 g35-development-handoff.json 为 READY、G3 冻结获批、产品经理 PASS、Codex 接收确认和当前文件 SHA 匹配；满足这些条件才允许修改正式代码。Markdown 不构成独立开发授权。

## 唯一权威及哈希
- 产品规格：hospital-pharma-mes/docs/development/inspection-t1/product-spec.json；SHA256(规范化 JSON)：dee62c981df81df0e7f3b0317085b6c5bb195b8d90129dc395dee2a0373cf9f5
- 冻结详细设计：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2
- 设计稿：hospital-pharma-mes/docs/development/INCOMING_CROSSROLE_002_G1_PAGE_SPEC.md；SHA256：fb90ce6f7754600fa97cfef8e6b4a273be98d941f93da845ab296931046ae1e2
- 原型：mes-demo/src/features/quality/InspectionTaskPrototype.vue；SHA256：52ca084982f7bbda854a3efd5b6d82c50ff15b8ba77c24ce4f40c30e08ae88c8

## 必须阅读的 G3 设计材料
- PRD：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；章节：PRD；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2
- BUSINESS_WORKFLOW：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；章节：BUSINESS_WORKFLOW；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2
- SCREEN_SPEC：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；章节：SCREEN_SPEC；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2
- DESIGN_DECISIONS：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；章节：DESIGN_DECISIONS；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2
- API_CONTRACT：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；章节：API_CONTRACT；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2
- DATA_MODEL：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；章节：DATA_MODEL；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2
- STATE_MACHINE：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；章节：STATE_MACHINE；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2
- PERMISSIONS：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；章节：PERMISSIONS；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2
- ACCEPTANCE_RTM：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md；章节：ACCEPTANCE_RTM；SHA256：8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2

## 原型工程启动信息（已确认的源码，不重新创建页面）
- 框架：Vue3 TypeScript Ant Design Vue
- 原型工程目录：mes-demo
- 入口：mes-demo/src/PrototypeRoot.vue；SHA256：7417edef19e64b601bb4720367f477bc8f9587c479f093f647162e9dbb957c65
- 依赖文件：mes-demo/package.json；SHA256：ad2c713dd4a34881891b8b2ed653f62748b7a0805ae651fe1e80c46240b619c1
- 启动：npm run dev
- 构建：npm run build
- 原型批准版本：2026-10-19 human: 确认 G2-20261019 这个 Vue 交互版本，继续补齐并冻结接口合同，接入正式 MES

## 复用的原型源码（不能重写）
- mes-demo/src/features/quality/InspectionTaskList.vue；SHA256：9cbdb85f8bfb0b1d6ac77bcfce8752ac8cdeeb78797d8fb9cc883ff4faf0576d
- mes-demo/src/features/quality/inspectionListModel.ts；SHA256：71aa26db274724190b7a6ccb745a8cf1afaaccc659c407d75495a28daa068d63
- mes-demo/src/features/quality/InspectionTaskPrototype.vue；SHA256：52ca084982f7bbda854a3efd5b6d82c50ff15b8ba77c24ce4f40c30e08ae88c8

## 逐页已确认前端结构和集成路径
- inspection-list；原型 mes-demo/src/features/quality/InspectionTaskList.vue → 正式 hospital-pharma-mes/frontend/mes-web/src/views/quality/inspection/InspectionTaskList.vue；字段 sampleName,lotNo,sampleNo,requestType,status,assignedName,requestedDate,sampledAt,overallResult,reportNo；操作 query,reset,page,retry,view,execute,review

## G3 已冻结的 Mock→真实 API 逐动作映射
- query → GET /api/v1/quality/inspection-tasks?projection=t1；请求：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#API_CONTRACT; reset清空并page0，其他使用已提交快照；响应：ApiResponse<Page<InspectionListRow>> + inspectors；失败处理：保留条件清空旧行显示错误重试，401/403沿用认证
- reset → GET /api/v1/quality/inspection-tasks?projection=t1；请求：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#API_CONTRACT; reset清空并page0，其他使用已提交快照；响应：ApiResponse<Page<InspectionListRow>> + inspectors；失败处理：保留条件清空旧行显示错误重试，401/403沿用认证
- page → GET /api/v1/quality/inspection-tasks?projection=t1；请求：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#API_CONTRACT; reset清空并page0，其他使用已提交快照；响应：ApiResponse<Page<InspectionListRow>> + inspectors；失败处理：保留条件清空旧行显示错误重试，401/403沿用认证
- retry → GET /api/v1/quality/inspection-tasks?projection=t1；请求：hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#API_CONTRACT; reset清空并page0，其他使用已提交快照；响应：ApiResponse<Page<InspectionListRow>> + inspectors；失败处理：保留条件清空旧行显示错误重试，401/403沿用认证
- view → 前端本地操作：保留query跳转现有/quality/inspection-tasks/:id，原详情负责GET和受控命令（不调用 HTTP）
- execute → 前端本地操作：保留query跳转现有/quality/inspection-tasks/:id/execute，原详情负责GET和受控命令（不调用 HTTP）
- review → 前端本地操作：保留query跳转现有/quality/inspection-tasks/:id，原详情负责GET和受控命令（不调用 HTTP）

## Codex 接收及开发检查
- 必须先核对 G3.5 READY 和有权批准、产品经理 PASS 审核记录，阅读所有九类详细设计资料。
- 对照源代码、逐页映射及确认原型，完成真实后端 API、持久化、状态、权限、业务集成；不再决定产品业务或界面如何设计。
- 集成完成后由产品经理反向验收界面、交互与全链路业务，未通过退回整改。

## 不删减的权威产品规格全文
~~~json
{
  "schema_version": "2.2.0",
  "feature_id": "INSPECTION-T1-20261019",
  "title": "检验记录用户业务列表",
  "profile": "hospital-mes",
  "mode": "Enterprise",
  "status": "FROZEN",
  "original_user_request": "2026-10-19 human: 确认 G2-20261019 这个 Vue 交互版本，继续补齐并冻结接口合同，接入正式 MES",
  "authority_refs": [
    "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md",
    "hospital-pharma-mes/AGENTS.md"
  ],
  "full_contract_ref": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md",
  "requirements": [
    {
      "id": "NQ-11",
      "text": "样品名称及批号优先且正确映射"
    },
    {
      "id": "NQ-12",
      "text": "服务端筛选分页计数和紧凑查询"
    },
    {
      "id": "NQ-13",
      "text": "检验单号即报告号"
    },
    {
      "id": "NQ-14",
      "text": "无报告如实显示未生成"
    }
  ],
  "screens": [
    {
      "id": "inspection-list",
      "template": "T1",
      "fields": [
        {
          "id": "sampleName",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        },
        {
          "id": "lotNo",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        },
        {
          "id": "sampleNo",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        },
        {
          "id": "requestType",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        },
        {
          "id": "status",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        },
        {
          "id": "assignedName",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        },
        {
          "id": "requestedDate",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        },
        {
          "id": "sampledAt",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        },
        {
          "id": "overallResult",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        },
        {
          "id": "reportNo",
          "source_contract": "hospital-pharma-mes/docs/development/decisions/INSPECTION_T1_G2_20261019_APPROVED.md#DATA_MODEL"
        }
      ],
      "actions": [
        {
          "id": "query"
        },
        {
          "id": "reset"
        },
        {
          "id": "page"
        },
        {
          "id": "retry"
        },
        {
          "id": "view"
        },
        {
          "id": "execute"
        },
        {
          "id": "review"
        }
      ]
    }
  ],
  "acceptance_criteria": [
    {
      "id": "AC-1",
      "description": "sampleName按冻结合同真实取值与呈现"
    },
    {
      "id": "AC-2",
      "description": "lotNo按冻结合同真实取值与呈现"
    },
    {
      "id": "AC-3",
      "description": "sampleNo按冻结合同真实取值与呈现"
    },
    {
      "id": "AC-4",
      "description": "requestType按冻结合同真实取值与呈现"
    },
    {
      "id": "AC-5",
      "description": "status按冻结合同真实取值与呈现"
    },
    {
      "id": "AC-6",
      "description": "assignedName按冻结合同真实取值与呈现"
    },
    {
      "id": "AC-7",
      "description": "requestedDate按冻结合同真实取值与呈现"
    },
    {
      "id": "AC-8",
      "description": "sampledAt按冻结合同真实取值与呈现"
    },
    {
      "id": "AC-9",
      "description": "overallResult按冻结合同真实取值与呈现"
    },
    {
      "id": "AC-10",
      "description": "reportNo按冻结合同真实取值与呈现"
    }
  ],
  "engineering_contract": {
    "implementation_authorized": true,
    "approval_reference": "2026-10-19 human: 确认 G2-20261019 这个 Vue 交互版本，继续补齐并冻结接口合同，接入正式 MES"
  }
}
~~~
