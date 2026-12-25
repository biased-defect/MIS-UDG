import React from "react";
import katex from "katex";
declare const CPP: string, LESSONS: string;
function equation(value: string, displayMode = false) {
  return { __html: katex.renderToString(value, { displayMode }) };
}
function line(text: string, key: number) {
  if (text.startsWith("# ")) return <h3 key={key}>{text.slice(2)}</h3>;
  if (text.startsWith("= "))
    return (
      <div
        className="math"
        key={key}
        dangerouslySetInnerHTML={equation(text.slice(2), true)}
      />
    );
  if (/^[1-9]\. /.test(text))
    return (
      <div key={key} className="instruction">
        <strong>{text[0]}.</strong>
        {line(text.slice(3), key)}
      </div>
    );
  if (text.startsWith("!"))
    return (
      <p key={key}>
        <a href="#trap">{text.slice(1)}</a> with A and F for comparison.
      </p>
    );
  return (
    <p key={key}>
      {text
        .split("$")
        .map((v, i) =>
          i % 2 ? <span key={i} dangerouslySetInnerHTML={equation(v)} /> : v,
        )}
    </p>
  );
}
export function Note({
  id,
  title,
}: {
  id: string;
  title: string;
  description: string;
}) {
  const [header, ...lines] = LESSONS.split(/^@/m)
    .find((x) => x.startsWith(id + " "))!
    .trim()
    .split("\n");
  const source = header
    .split(" ")
    .slice(1)
    .map((name) => {
      const i = CPP.indexOf("  Set " + name + "(");
      return CPP.slice(i, CPP.indexOf("\n  }", i) + 4).replace(/^  /gm, "");
    })
    .join("\n\n");
  return (
    <section id={id} className="note">
      <h2>
        {id}　{title}
      </h2>
      {lines.map(line)}
      <details>
        <summary>C++ implementation</summary>
        <pre>
          <code>{source}</code>
        </pre>
      </details>
    </section>
  );
}
