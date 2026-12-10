---
name: weekly-shopify-sales-slack
description: >-
  Turns a Shopify orders CSV export into the weekly top-products report: the
  top 10 products by revenue, a bar chart, a short summary, and a post to
  the #sales Slack channel. Use when the user shares or points to a Shopify
  orders export and asks for the weekly (Friday) sales report, top products
  by revenue, or "post this week's sales to Slack". Not for one-off Shopify
  questions that need no Slack post, live Shopify API reporting, or posting
  arbitrary messages to Slack.
metadata:
  workflow-profile: skillflow/v1
---

# Weekly Shopify Sales to Slack

Ranks this week's Shopify products by revenue, charts the top 10, writes a short summary and posts both to #sales after the user approves.

## How to run

Treat the YAML plan below as the execution plan, not an example.
1. Check that every required input is present; ask for missing ones. `orders_csv` is the only one without a default.
2. Check that every skill in the plan is available; stop and say which is missing. All four are bundled under `skills/`.
3. Run steps in the listed order. Before each step, say which step and skill you are starting. Load that skill's SKILL.md and pass only the inputs in `with`.
4. After each step, check its `done_when`. Do not start a step until all of its `needs` succeeded.
5. Skip a step whose `when` condition is false; it produces no output.
6. Before any step with `approval: true`, show the exact action and data, and wait for the user's yes. For `post`, show the channel, the full message, and the chart image.
7. On failure, follow the step's `on_error`. Never invent a result to keep going.
8. Finish with the `outputs`, plus a short log: each step, its status, and its evidence.

Set `preview: true` to run everything except the actual Slack post; the post step then only shows what it would send. Rerunning for the same week is safe: the results file is overwritten, and the post step skips posting if this week's marker is already in the channel. Each week's JSON stays in `report_dir`, so the summary can compare with the week before.

## Plan

```yaml
schema_version: skillflow/v1
id: weekly-shopify-sales-slack
inputs:
  orders_csv: {type: string, required: true, description: Path to this week's Shopify orders CSV export}
  slack_channel: {type: string, required: false, default: "#sales", description: Channel to post the report in}
  top_n: {type: number, required: false, default: 10, description: How many products to rank and chart}
  report_dir: {type: string, required: false, default: "./sales-reports", description: Folder that keeps each week's results JSON and chart}
  preview: {type: boolean, required: false, default: false, description: Show the Slack post without sending it}
steps:
  - id: rank
    skill: shopify-top-products
    goal: Rank products by net line-item revenue and save the week's results JSON.
    with:
      orders_csv: {$ref: "inputs#/orders_csv"}
      report_dir: {$ref: "inputs#/report_dir"}
      top_n: {$ref: "inputs#/top_n"}
    effect: write
    done_when: results_path exists, top_products has between 1 and top_n items sorted by revenue descending, and total_revenue is at least the sum of their revenue.
    on_error: stop
  - id: chart
    skill: revenue-bar-chart
    goal: Draw a horizontal bar chart of the ranked products.
    needs: [rank]
    with:
      results_path: {$ref: "steps/rank/output#/results_path"}
    effect: write
    done_when: chart_path points to a PNG file larger than 0 bytes in report_dir.
    on_error: stop
  - id: summarize
    skill: weekly-sales-summary
    goal: Write the short summary and the full Slack message text.
    needs: [rank]
    with:
      results_path: {$ref: "steps/rank/output#/results_path"}
      previous_results_path: {$ref: "steps/rank/output#/previous_results_path"}
    effect: read
    done_when: summary is 3 to 5 sentences and at most 100 words, message contains the top product's name and ends with a line containing marker.
    on_error: stop
  - id: post
    skill: post-slack-report
    goal: Post the message with the chart to the Slack channel once.
    needs: [chart, summarize]
    with:
      channel: {$ref: "inputs#/slack_channel"}
      message: {$ref: "steps/summarize/output#/message"}
      chart_path: {$ref: "steps/chart/output#/chart_path"}
      marker: {$ref: "steps/summarize/output#/marker"}
      preview: {$ref: "inputs#/preview"}
    effect: external
    approval: true
    done_when: status is posted with a non-empty Slack permalink, or skipped_duplicate with the existing post's permalink, or preview.
    on_error: stop
outputs:
  summary: {$ref: "steps/summarize/output#/summary"}
  chart_path: {$ref: "steps/chart/output#/chart_path"}
  results_path: {$ref: "steps/rank/output#/results_path"}
  post_status: {$ref: "steps/post/output#/status"}
  permalink: {$ref: "steps/post/output#/permalink"}
```

`post` stops on error instead of retrying because a failed-looking call may still have posted; the marker check on the next run catches that case.

## Skills used

- `shopify-top-products`: parses the CSV with a script, ranks products by revenue, saves the week's JSON.
- `revenue-bar-chart`: renders the top products as a PNG bar chart with a script.
- `weekly-sales-summary`: writes the summary (with week-over-week comparison when last week's JSON exists) and the Slack message.
- `post-slack-report`: posts the message and chart to Slack once, with a duplicate check and preview mode.
