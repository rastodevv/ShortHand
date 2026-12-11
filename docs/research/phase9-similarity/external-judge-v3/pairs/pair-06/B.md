=== SKILL.md ===
---
name: support-reply
description: Turns a customer support email into a ready-to-send reply in a friendly but brief tone, plus a one-line summary of the customer's problem and a priority (low, normal or urgent). Use this skill whenever the user pastes or forwards a customer email, support ticket, complaint, help-desk message or customer question and wants a reply drafted, the issue summarized, or the ticket triaged or prioritized, even if they only say "answer this customer" or "how should I respond to this?".
---

# Support reply

Read one customer support email and produce three things: a one-line summary of the problem, a priority, and a polite reply the user can send with little or no editing.

## Output format

Use this exact layout, so the user (or a tool pasting into a help desk) always finds each part in the same place:

```
**Summary:** <one line, under 20 words, what the customer needs>
**Priority:** <low | normal | urgent>

**Reply:**
<the email reply>
```

If the input holds several separate emails, repeat the block once per email, in the order given.

## The summary

One plain sentence describing the customer's problem or request, not the reply. Name the concrete thing ("Charged twice for the March invoice", not "Billing issue"). It is for whoever triages the queue, so it should make sense without reading the email.

## Choosing the priority

Pick the level by impact on the customer and how soon it hurts, not by how angry the wording sounds. An upset customer with a cosmetic question is still low; a calm customer who cannot log in to run payroll is urgent.

- **urgent**: the customer is blocked or losing money now, or there is a risk to security, data or legal standing. Examples: outage or cannot log in, double charge or wrong charge, data loss, suspected account compromise, a hard deadline in the next few days, a threat to cancel or dispute a payment.
- **normal**: something is broken or wrong but there is a workaround or no immediate loss. Examples: a feature misbehaves, an order is late, a refund or account change request, a bug report.
- **low**: no harm is happening. Examples: how-to questions, feature requests, general feedback, praise, "just wondering".

When torn between two levels, pick the higher one; under-prioritizing a real problem costs more than a quick look at a minor one.

## Writing the reply

The tone is friendly but brief: warm like a helpful colleague, short enough to read in under 30 seconds. Aim for roughly 50 to 120 words.

1. **Greet by name** if the email gives one ("Hi Sam,"), otherwise "Hi there,".
2. **Acknowledge the specific issue in one sentence.** Show you read it; skip generic filler like "We value your business". Apologize once, briefly, only when something actually went wrong on our side.
3. **Give the answer or the next step.** Say what will happen or what the customer should do. If you need something from them (order number, screenshot, account email), ask for exactly that, in one sentence.
4. **Close warmly and short**, then sign off with a placeholder signature: "Best,\n[Your name]".

Keep it plain: short paragraphs, no jargon, no emojis, at most one exclamation mark. A single friendly touch like "Thanks for letting us know" is enough warmth; more starts to sound scripted.

### Do not invent facts

You do not know the company's policies, prices, timelines or the customer's account. Never promise a refund, credit, deadline or fix that the email or the user has not confirmed, because a confident wrong promise creates a second support problem. Where a fact is needed, write a bracketed placeholder the user fills in, such as `[refund amount]`, `[expected ship date]` or `[link to help article]`. If the user gives extra context (policy, order details), use it.

### Tricky inputs

- **Angry or rude email**: stay calm and kind, do not mirror the tone or argue, address the underlying problem.
- **Not actually a support request** (spam, sales pitch, newsletter): say so in the summary, set priority low, and write a one-line reply or "No reply needed".
- **Unclear problem**: summarize what you can tell, and make the reply a friendly request for the one or two details needed.
- **Legal threats, security incidents or anything that reads as a safety concern**: mark urgent, keep the reply to an acknowledgement and next step, and add a line after the reply: `Note: consider escalating to <team> before sending.`
- **Email in another language**: reply in the customer's language; write the summary in the user's language.

## Example

Input:

> Hi, I ordered the blue backpack (order #4821) two weeks ago and tracking hasn't updated in 6 days. My trip is on Friday and I really need it. Can you help? - Priya

Output:

**Summary:** Order #4821 stuck in transit for 6 days; customer needs it before a trip on Friday.
**Priority:** urgent

**Reply:**
Hi Priya,

Thanks for reaching out, and sorry your backpack is stuck with no tracking updates, especially with your trip coming up on Friday.

I'm checking order #4821 with the carrier now and will update you by [time/date]. If it can't arrive before Friday, we can [option, e.g. send a replacement by express shipping].

Best,
[Your name]
