import type {
  ComparisonOperator,
  ComparisonRule,
  LogicalRule,
  Primitive,
  Rule,
} from "../rulesEngine";

type RuleBuilderProps = {
  value: Rule;
  onChange: (rule: Rule) => void;
};

const comparisonOperators: ComparisonOperator[] = [
  "eq",
  "neq",
  "gt",
  "gte",
  "lt",
  "lte",
  "contains",
  "in",
  "exists",
];
const logicalOperators: Array<LogicalRule["operator"]> = ["and", "or", "not"];

export default function RuleBuilder({ value, onChange }: RuleBuilderProps) {
  return (
    <div className="rule-builder">
      <RuleNodeEditor rule={value} onChange={onChange} depth={0} />
    </div>
  );
}

function RuleNodeEditor({
  rule,
  onChange,
  depth,
}: {
  rule: Rule;
  onChange: (rule: Rule) => void;
  depth: number;
}) {
  const kind = getRuleKind(rule);

  return (
    <section className="rule-node" data-depth={depth}>
      <div className="rule-node__header">
        <label className="field field--kind">
          <span>Type</span>
          <select
            value={kind}
            onChange={(event) =>
              onChange(convertRuleKind(rule, event.target.value as RuleKind))
            }
          >
            <option value="comparison">Comparaison</option>
            {logicalOperators.map((operator) => (
              <option key={operator} value={operator}>
                {operator.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <span className="rule-node__badge">
          {kind === "comparison" ? "Feuille" : "Groupe"}
        </span>
      </div>

      {kind === "comparison" ? (
        <ComparisonEditor rule={rule as ComparisonRule} onChange={onChange} />
      ) : (
        <LogicalEditor
          rule={rule as LogicalRule}
          onChange={onChange}
          depth={depth}
        />
      )}
    </section>
  );
}

function ComparisonEditor({
  rule,
  onChange,
}: {
  rule: ComparisonRule;
  onChange: (rule: Rule) => void;
}) {
  return (
    <div className="rule-grid">
      <label className="field">
        <span>Champ</span>
        <input
          value={rule.field}
          onChange={(event) => onChange({ ...rule, field: event.target.value })}
          placeholder="profile.age"
        />
      </label>

      <label className="field">
        <span>Opérateur</span>
        <select
          value={rule.operator}
          onChange={(event) =>
            onChange(
              normalizeComparisonForOperator(
                rule,
                event.target.value as ComparisonOperator,
              ),
            )
          }
        >
          {comparisonOperators.map((operator) => (
            <option key={operator} value={operator}>
              {operator}
            </option>
          ))}
        </select>
      </label>

      {rule.operator === "exists" ? (
        <p className="field-hint">
          `exists` vérifie uniquement la présence du champ.
        </p>
      ) : (
        <ValueEditor
          operator={rule.operator}
          value={rule.value}
          onChange={(value) => onChange({ ...rule, value })}
        />
      )}
    </div>
  );
}

function LogicalEditor({
  rule,
  onChange,
  depth,
}: {
  rule: LogicalRule;
  onChange: (rule: Rule) => void;
  depth: number;
}) {
  return (
    <div className="logical-editor">
      <label className="field">
        <span>Opérateur logique</span>
        <select
          value={rule.operator}
          onChange={(event) =>
            onChange(
              convertLogicalOperator(
                rule,
                event.target.value as LogicalRule["operator"],
              ),
            )
          }
        >
          {logicalOperators.map((operator) => (
            <option key={operator} value={operator}>
              {operator.toUpperCase()}
            </option>
          ))}
        </select>
      </label>

      {rule.operator === "not" ? (
        <div className="rule-branch">
          <div className="rule-branch__header">
            <span>Condition unique</span>
            <button
              type="button"
              onClick={() =>
                onChange({ ...rule, condition: createDefaultComparisonRule() })
              }
            >
              Réinitialiser
            </button>
          </div>
          <RuleNodeEditor
            rule={rule.condition}
            onChange={(condition) => onChange({ ...rule, condition })}
            depth={depth + 1}
          />
        </div>
      ) : (
        <div className="rule-branch">
          <div className="rule-branch__header">
            <span>{rule.conditions.length} condition(s)</span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...rule,
                  conditions: [
                    ...rule.conditions,
                    createDefaultComparisonRule(),
                  ],
                })
              }
            >
              Ajouter une condition
            </button>
          </div>

          <div className="rule-children">
            {rule.conditions.map((condition, index) => (
              <div className="rule-child" key={`${depth}-${index}`}>
                <div className="rule-child__header">
                  <span>Bloc {index + 1}</span>
                  {rule.conditions.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...rule,
                          conditions: rule.conditions.filter(
                            (_, currentIndex) => currentIndex !== index,
                          ),
                        })
                      }
                    >
                      Supprimer
                    </button>
                  ) : null}
                </div>

                <RuleNodeEditor
                  rule={condition}
                  onChange={(nextCondition) =>
                    onChange({
                      ...rule,
                      conditions: rule.conditions.map(
                        (currentCondition, currentIndex) =>
                          currentIndex === index
                            ? nextCondition
                            : currentCondition,
                      ),
                    })
                  }
                  depth={depth + 1}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ValueEditor({
  operator,
  value,
  onChange,
}: {
  operator: ComparisonOperator;
  value: ComparisonRule["value"];
  onChange: (value: ComparisonRule["value"]) => void;
}) {
  const valueKind = inferValueKind(value);

  if (operator === "in") {
    return (
      <label className="field field--wide">
        <span>Valeurs autorisées</span>
        <input
          value={
            Array.isArray(value)
              ? value.map(formatPrimitive).join(", ")
              : formatPrimitive(value)
          }
          onChange={(event) => onChange(parseList(event.target.value))}
          placeholder="FR, BE, CH"
        />
      </label>
    );
  }

  if (valueKind === "boolean") {
    return (
      <label className="field field--wide">
        <span>Valeur</span>
        <select
          value={String(value)}
          onChange={(event) => onChange(event.target.value === "true")}
        >
          <option value="true">true</option>
          <option value="false">false</option>
        </select>
      </label>
    );
  }

  if (valueKind === "number") {
    return (
      <label className="field field--wide">
        <span>Valeur</span>
        <input
          type="number"
          value={typeof value === "number" ? value : ""}
          onChange={(event) =>
            onChange(
              event.target.value === "" ? "" : Number(event.target.value),
            )
          }
        />
      </label>
    );
  }

  return (
    <label className="field field--wide">
      <span>Valeur</span>
      <input
        value={valueToText(value)}
        onChange={(event) => onChange(parsePrimitive(event.target.value))}
        placeholder="FR"
      />
    </label>
  );
}

type RuleKind = "comparison" | "and" | "or" | "not";

function getRuleKind(rule: Rule): RuleKind {
  return isLogicalRule(rule) ? rule.operator : "comparison";
}

function convertRuleKind(rule: Rule, nextKind: RuleKind): Rule {
  if (nextKind === "comparison") {
    return createDefaultComparisonRule();
  }

  if (nextKind === "not") {
    return { operator: "not", condition: getSingleChild(rule) };
  }

  return {
    operator: nextKind,
    conditions:
      isLogicalRule(rule) && "conditions" in rule
        ? rule.conditions
        : [getSingleChild(rule)],
  };
}

function convertLogicalOperator(
  rule: LogicalRule,
  nextOperator: LogicalRule["operator"],
): LogicalRule {
  if (nextOperator === "not") {
    return { operator: "not", condition: getSingleChild(rule) };
  }

  return {
    operator: nextOperator,
    conditions: "conditions" in rule ? rule.conditions : [rule.condition],
  };
}

function getSingleChild(rule: Rule): Rule {
  if (!isLogicalRule(rule)) {
    return createDefaultComparisonRule();
  }

  if ("condition" in rule) {
    return rule.condition;
  }

  return rule.conditions[0] ?? createDefaultComparisonRule();
}

function normalizeComparisonForOperator(
  rule: ComparisonRule,
  nextOperator: ComparisonOperator,
): ComparisonRule {
  if (nextOperator === "exists") {
    return { ...rule, operator: nextOperator, value: undefined };
  }

  if (nextOperator === "in") {
    return {
      ...rule,
      operator: nextOperator,
      value: Array.isArray(rule.value)
        ? rule.value
        : rule.value === undefined
          ? []
          : [rule.value],
    };
  }

  const nextValue = Array.isArray(rule.value) ? rule.value[0] : rule.value;
  return {
    ...rule,
    operator: nextOperator,
    value: nextValue ?? defaultValueForOperator(nextOperator),
  };
}

function defaultValueForOperator(operator: ComparisonOperator): Primitive {
  if (
    operator === "gt" ||
    operator === "gte" ||
    operator === "lt" ||
    operator === "lte"
  ) {
    return 0;
  }

  if (operator === "eq" || operator === "neq" || operator === "contains") {
    return "";
  }

  return "";
}

function createDefaultComparisonRule(): ComparisonRule {
  return {
    field: "score",
    operator: "gt",
    value: 50,
  };
}

function isLogicalRule(rule: Rule): rule is LogicalRule {
  return "conditions" in rule || "condition" in rule;
}

function inferValueKind(
  value: ComparisonRule["value"],
): "text" | "number" | "boolean" | "array" {
  if (Array.isArray(value)) {
    return "array";
  }

  if (typeof value === "number") {
    return "number";
  }

  if (typeof value === "boolean") {
    return "boolean";
  }

  return "text";
}

function parsePrimitive(rawValue: string): Primitive {
  const trimmed = rawValue.trim();

  if (trimmed === "") {
    return "";
  }

  if (trimmed === "true") {
    return true;
  }

  if (trimmed === "false") {
    return false;
  }

  if (trimmed === "null") {
    return null;
  }

  const asNumber = Number(trimmed);
  if (!Number.isNaN(asNumber) && /^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    return asNumber;
  }

  return rawValue;
}

function parseList(rawValue: string): Primitive[] {
  if (!rawValue.trim()) {
    return [];
  }

  return rawValue
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => parsePrimitive(part));
}

function valueToText(value: ComparisonRule["value"]): string {
  if (Array.isArray(value)) {
    return value.map(formatPrimitive).join(", ");
  }

  return formatPrimitive(value);
}

function formatPrimitive(value: Primitive | undefined): string {
  if (value === undefined) {
    return "";
  }

  if (value === null) {
    return "null";
  }

  return String(value);
}
