# skillflow/v1 plan format

A trimmed version of the profile proposed in the research report (section 6). It is our own format, not a standard. Fields not listed here are invalid.

## Top level

| Field | Required | Type | Meaning |
|---|---|---|---|
| `schema_version` | yes | string | Always `skillflow/v1` |
| `id` | yes | string | Same as the workflow's `name` |
| `inputs` | yes | map | Values the user provides. Each: `type` (string, number, boolean, array, object), `required` (bool), `description`, optional `default` |
| `steps` | yes | list | Run in the listed order |
| `outputs` | yes | map | Final results, each a `$ref` |

## Step

| Field | Required | Type | Meaning |
|---|---|---|---|
| `id` | yes | string | Unique, lowercase with hyphens |
| `skill` | yes | string | Exact name of an available or bundled skill |
| `goal` | yes | string | What this step achieves, in one sentence |
| `with` | yes | map | Inputs for the skill: literal values or `$ref` objects |
| `needs` | no | list of ids | Earlier steps that must have succeeded. Default: none |
| `when` | no | condition | Run only if true; otherwise the step is skipped |
| `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |
| `approval` | no | bool | Ask the user before running. Required `true` for `external` |
| `done_when` | yes | string | A check the agent can verify after the step |
| `on_error` | no | enum | `stop` (default), `pause` (ask the user), `retry` |
| `max_attempts` | no | int 1–3 | Only with `on_error: retry`; counts the first attempt |

## References

A binding is either a literal value or an object whose only key is `$ref`:

- `{$ref: "inputs#/notes"}` reads input `notes`
- `{$ref: "steps/draft/output#/report"}` reads field `report` from step `draft`'s output
- `{$ref: "steps/draft/output#"}` reads the whole output

References inside strings (`"Hello ${name}"`) are not evaluated. A step may only reference inputs and earlier steps.

## Conditions

```yaml
when:
  eq: [{$ref: "steps/check/output#/passed"}, true]
```

Only `eq: [a, b]` and `not: <condition>` exist. A skipped step has no output, so nothing may `$ref` it unless that reader has the same condition.

## Rules a validator checks

1. YAML parses; `schema_version` is `skillflow/v1`; no unknown keys.
2. Step ids are unique.
3. Every `needs` id and `$ref` points to an input or an earlier step (this also rules out cycles).
4. `effect: external` requires `approval: true` and forbids `on_error: retry`.
5. `max_attempts` appears only with `retry` and is 1–3.
6. `outputs` and unconditional steps never reference a step that has a `when`.
7. Every step has non-empty `goal` and `done_when`.
8. Every field read with `steps/<id>/output#/<field>` is listed in the Output section of that step's skill, and every `with` key is listed in its Input section (checked against bundled sub-skills; for installed skills, against their SKILL.md when available).

## Left out on purpose (from the report's full profile)

Per-skill JSON Schemas, a skills registry with paths and pins, parallel `dag` mode, timeouts, backoff, idempotency keys, and approval digests. They need a real runtime to mean anything. Add them when the project gets a LangGraph executor.
