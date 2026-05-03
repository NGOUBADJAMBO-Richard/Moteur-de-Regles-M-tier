import { describe, expect, it } from "vitest";
import { evaluateRule, type Rule } from "./rulesEngine";

describe("evaluateRule", () => {
  const data = {
    age: 24,
    pays: "FR",
    score: 68,
    status: "active",
    tags: ["beta", "priority"],
    profile: {
      level: 3,
    },
  };

  it("évalue correctement une arborescence imbriquée AND / OR / NOT", () => {
    const rule: Rule = {
      operator: "and",
      conditions: [
        { field: "age", operator: "gt", value: 18 },
        { field: "pays", operator: "eq", value: "FR" },
        {
          operator: "or",
          conditions: [
            { field: "score", operator: "gt", value: 50 },
            {
              operator: "not",
              condition: { field: "status", operator: "eq", value: "blocked" },
            },
          ],
        },
      ],
    };

    const result = evaluateRule(data, rule);

    expect(result.result).toBe(true);
    expect(result.trace.children).toHaveLength(3);
    expect(result.trace.children?.[2].children?.[0].result).toBe(true);
  });

  it("couvre les comparaisons et les opérateurs de collection", () => {
    const cases: Array<[string, Rule, boolean]> = [
      ["eq", { field: "pays", operator: "eq", value: "FR" }, true],
      ["neq", { field: "pays", operator: "neq", value: "BE" }, true],
      ["gt", { field: "score", operator: "gt", value: 50 }, true],
      ["gte", { field: "score", operator: "gte", value: 68 }, true],
      ["lt", { field: "age", operator: "lt", value: 30 }, true],
      ["lte", { field: "age", operator: "lte", value: 24 }, true],
      [
        "contains string",
        { field: "pays", operator: "contains", value: "F" },
        true,
      ],
      [
        "contains array",
        { field: "tags", operator: "contains", value: "priority" },
        true,
      ],
      ["in", { field: "pays", operator: "in", value: ["FR", "BE"] }, true],
      ["exists", { field: "profile.level", operator: "exists" }, true],
    ];

    for (const [label, rule, expected] of cases) {
      expect(evaluateRule(data, rule).result, label).toBe(expected);
    }
  });

  it("gère les imbrications NOT avec des branches profondes", () => {
    const rule: Rule = {
      operator: "not",
      condition: {
        operator: "and",
        conditions: [
          { field: "age", operator: "lt", value: 18 },
          {
            operator: "or",
            conditions: [
              { field: "tags", operator: "contains", value: "guest" },
              { field: "profile.level", operator: "gte", value: 5 },
            ],
          },
        ],
      },
    };

    const result = evaluateRule(data, rule);

    expect(result.result).toBe(true);
    expect(result.trace.children?.[0].result).toBe(false);
  });
});
