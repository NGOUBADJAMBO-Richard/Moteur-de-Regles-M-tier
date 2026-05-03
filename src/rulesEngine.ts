export type Primitive = string | number | boolean | null;

export type ComparisonOperator =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "contains"
  | "in"
  | "exists";

export type LogicalOperator = "and" | "or" | "not";

export type ComparisonRule = {
  field: string;
  operator: ComparisonOperator;
  value?: Primitive | Primitive[];
};

export type LogicalRule =
  | {
      operator: "and" | "or";
      conditions: Rule[];
    }
  | {
      operator: "not";
      condition: Rule;
    };

export type Rule = ComparisonRule | LogicalRule;

export type EvaluationTrace = {
  path: string;
  result: boolean;
  label: string;
  detail?: string;
  children?: EvaluationTrace[];
};

export type EvaluationResult = {
  result: boolean;
  trace: EvaluationTrace;
};

export function evaluateRule(data: unknown, rule: Rule): EvaluationResult {
  const trace = evaluateNode(data, rule, "rule");
  return { result: trace.result, trace };
}

function evaluateNode(
  data: unknown,
  rule: Rule,
  path: string,
): EvaluationTrace {
  if (isLogicalRule(rule)) {
    if (rule.operator === "not") {
      const child = evaluateNode(data, rule.condition, `${path}.not`);
      return {
        path,
        label: "NOT",
        result: !child.result,
        detail: `Résultat inversé: ${!child.result}`,
        children: [child],
      };
    }

    const children = rule.conditions.map((condition, index) =>
      evaluateNode(data, condition, `${path}.${rule.operator}[${index}]`),
    );
    const result =
      rule.operator === "and"
        ? children.every((child) => child.result)
        : children.some((child) => child.result);

    return {
      path,
      label: rule.operator.toUpperCase(),
      result,
      detail: `${rule.operator.toUpperCase()} => ${result}`,
      children,
    };
  }

  const actualValue = getValueByPath(data, rule.field);
  const result = compareValues(actualValue, rule.operator, rule.value);

  return {
    path,
    label: `${rule.field} ${rule.operator} ${formatValue(rule.value)}`,
    result,
    detail: `Valeur lue: ${formatValue(actualValue)}`,
  };
}

function compareValues(
  actualValue: unknown,
  operator: ComparisonOperator,
  expectedValue?: Primitive | Primitive[],
): boolean {
  switch (operator) {
    case "exists":
      return actualValue !== undefined && actualValue !== null;
    case "eq":
      return actualValue === expectedValue;
    case "neq":
      return actualValue !== expectedValue;
    case "gt":
      return asNumber(actualValue) > asNumber(expectedValue);
    case "gte":
      return asNumber(actualValue) >= asNumber(expectedValue);
    case "lt":
      return asNumber(actualValue) < asNumber(expectedValue);
    case "lte":
      return asNumber(actualValue) <= asNumber(expectedValue);
    case "contains":
      return containsValue(actualValue, expectedValue);
    case "in":
      return Array.isArray(expectedValue)
        ? expectedValue.some((candidate) => candidate === actualValue)
        : false;
    default:
      return false;
  }
}

function containsValue(
  actualValue: unknown,
  expectedValue?: Primitive | Primitive[],
): boolean {
  if (typeof actualValue === "string" && typeof expectedValue === "string") {
    return actualValue.includes(expectedValue);
  }

  if (Array.isArray(actualValue)) {
    return actualValue.includes(expectedValue as Primitive);
  }

  if (Array.isArray(expectedValue)) {
    return expectedValue.some((candidate) => candidate === actualValue);
  }

  return false;
}

function asNumber(value: unknown): number {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? Number.NEGATIVE_INFINITY : parsed;
  }

  return Number.NEGATIVE_INFINITY;
}

function getValueByPath(data: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((current, segment) => {
    if (current === null || current === undefined) {
      return undefined;
    }

    if (typeof current !== "object") {
      return undefined;
    }

    return (current as Record<string, unknown>)[segment];
  }, data);
}

function isLogicalRule(rule: Rule): rule is LogicalRule {
  return "conditions" in rule || "condition" in rule;
}

function formatValue(value: unknown): string {
  if (typeof value === "string") {
    return `"${value}"`;
  }

  return JSON.stringify(value);
}
