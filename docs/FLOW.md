# How a request flows through Shorthand

## 1. Full flow: from your message to the delivered file

Purple steps use the **safety key**, teal steps use the **main key**, and gray steps are app code or you.

```mermaid
flowchart TD
    A["Your message<br/>text plus pasted skills"] --> B["Rules pre-check<br/>app code, no AI"]
    B --> C["OpenAI moderation<br/>safety key, free"]
    C --> D["Guard agent<br/>safety key, GPT-6 Luna"]
    D --> E["Planner<br/>main key, GPT-6 Luna"]
    E --> F["You approve the plan<br/>single or workflow buttons"]
    F --> G["Agent loop<br/>main key, tool calls"]
    G <--> H["Fix errors<br/>max 2 rounds"]
    G --> I["Final check<br/>validator, no AI"]
    I --> J["Delivered<br/>one .md or a .zip"]
    B -.-> X["Blocked<br/>logged for review"]
    C -.-> X
    D -.-> X

    classDef safety fill:#EEEDFE,stroke:#534AB7,color:#3C3489
    classDef main fill:#E1F5EE,stroke:#0F6E56,color:#085041
    classDef stop fill:#FCEBEB,stroke:#A32D2D,color:#791F1F
    class C,D safety
    class E,G main
    class X stop
```

## 2. Safety check: the three layers

The first block wins. If a check can't run, the request is blocked, and every block is logged.

```mermaid
flowchart TD
    A["User request<br/>plus any pasted skills"] --> L1["1. Rules pre-check<br/>free, no AI model"]
    L1 -->|injection hints| L2["2. OpenAI moderation<br/>free, harmful content"]
    L2 -->|illicit becomes a hint| L3["3. Guard agent<br/>GPT-6 Luna, safety key"]
    L3 --> OK["Allowed<br/>on to planner and agent"]
    L1 --> B1["Blocked<br/>reordering chars, oversize"]
    L2 --> B2["Blocked<br/>violence, hate, threats"]
    L3 --> B3["Blocked<br/>injection, harmful skill"]

    classDef layer fill:#EEEDFE,stroke:#534AB7,color:#3C3489
    classDef stop fill:#FCEBEB,stroke:#A32D2D,color:#791F1F
    class L1,L2,L3 layer
    class B1,B2,B3 stop
```
