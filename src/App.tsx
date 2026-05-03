import { useEffect, useMemo, useState } from "react";
import RuleBuilder from "./components/RuleBuilder";
import type { EvaluationResult, EvaluationTrace, Rule } from "./rulesEngine";

const initialData = `{
  "age": 24,
  "pays": "FR",
  "score": 68,
  "status": "active",
  "tags": ["beta", "priority"]
}`;

const initialRule: Rule = {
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

export default function App() {
  const [dataText, setDataText] = useState(initialData);
  const [rule, setRule] = useState<Rule>(initialRule);
  const [evaluation, setEvaluation] = useState<{
    status: "idle" | "loading" | "success" | "error";
    result: EvaluationResult | null;
    error: string | null;
  }>({
    status: "idle",
    result: null,
    error: null,
  });

  const parsedData = useMemo(() => {
    try {
      return { data: JSON.parse(dataText) as unknown, error: null };
    } catch (error) {
      return {
        data: null,
        error:
          error instanceof SyntaxError
            ? "JSON invalide dans les données."
            : "Erreur de lecture des données.",
      };
    }
  }, [dataText]);

  useEffect(() => {
    if (parsedData.error) {
      setEvaluation({ status: "error", result: null, error: parsedData.error });
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      try {
        setEvaluation((current) => ({
          ...current,
          status: "loading",
          error: null,
        }));

        const response = await fetch("/api/evaluate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify({ data: parsedData.data, rule }),
        });

        const payload = (await response.json()) as
          | EvaluationResult
          | { error?: string };

        if (!response.ok) {
          throw new Error(
            "error" in payload && payload.error
              ? payload.error
              : "Le backend a refusé la requête.",
          );
        }

        setEvaluation({
          status: "success",
          result: payload as EvaluationResult,
          error: null,
        });
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setEvaluation({
          status: "error",
          result: null,
          error:
            error instanceof Error
              ? error.message
              : "Impossible de joindre le backend de règles.",
        });
      }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [parsedData.data, parsedData.error, rule]);

  const result = evaluation.result?.result ?? false;

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Rule engine JSON + React</p>
          <h1>
            Moteur de règles métier orienté JSON, avec imbrication logique
            complète.
          </h1>
          <p className="lede">
            Évaluez des conditions AND, OR, NOT et des comparaisons typées sur
            n'importe quel objet de données. Le résultat se lit immédiatement
            dans l'interface et chaque branche peut être inspectée.
          </p>
        </div>

        <div
          className={`result-card ${result ? "result-card--pass" : "result-card--fail"}`}
        >
          <span className="result-label">Résultat</span>
          <strong>{result ? "Accès autorisé" : "Accès refusé"}</strong>
          <span>
            {evaluation.status === "loading"
              ? "Évaluation en cours"
              : (evaluation.error ?? "Réponse du backend reçue")}
          </span>
        </div>
      </section>

      <section className="workspace-grid">
        <article className="editor-card">
          <header>
            <h2>Données</h2>
            <p>Objet entrant évalué par le moteur.</p>
          </header>
          <textarea
            value={dataText}
            onChange={(event) => setDataText(event.target.value)}
            spellCheck={false}
          />
        </article>

        <article className="editor-card">
          <header>
            <h2>Règles visuelles</h2>
            <p>
              Construisez des blocs de comparaison et des groupes logiques
              imbriqués sans écrire le JSON à la main.
            </p>
          </header>
          <RuleBuilder value={rule} onChange={setRule} />
        </article>
      </section>

      <section className="details-grid">
        <article className="insight-card">
          <h3>État de l’évaluation</h3>
          <p>
            {evaluation.error ??
              "Le backend renvoie un résultat et une trace structurée."}
          </p>
        </article>

        <article className="insight-card">
          <h3>Exemple TypeScript</h3>
          <pre>{`const rule = {
  field: 'score',
  operator: 'gt',
  value: 50,
};`}</pre>
        </article>

        <article className="insight-card insight-card--full">
          <h3>Trace d'évaluation</h3>
          <TraceView trace={evaluation.result?.trace} />
        </article>
      </section>
    </main>
  );
}

function TraceView({ trace }: { trace?: EvaluationTrace }) {
  if (!trace) {
    return (
      <p className="empty-state">
        Aucune trace tant que les JSON ne sont pas valides.
      </p>
    );
  }

  return (
    <ul className="trace-list">
      <TraceNode node={trace} />
    </ul>
  );
}

function TraceNode({ node }: { node: EvaluationTrace }) {
  return (
    <li
      className={`trace-node ${node.result ? "trace-node--pass" : "trace-node--fail"}`}
    >
      <div className="trace-node__header">
        <strong>{node.label}</strong>
        <span>{node.result ? "true" : "false"}</span>
      </div>
      <p>{node.detail}</p>
      {node.children && node.children.length > 0 ? (
        <ul className="trace-list trace-list--nested">
          {node.children.map((child) => (
            <TraceNode key={`${child.path}-${child.label}`} node={child} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
