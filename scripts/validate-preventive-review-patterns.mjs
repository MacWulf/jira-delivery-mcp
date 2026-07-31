import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const referencePath = "skills/jira-quality-control/references/preventive-review-patterns.md";
const skillPath = "skills/jira-quality-control/SKILL.md";
const governancePath = "docs/quality-governance.md";

const reference = read(referencePath);
const skill = read(skillPath);
const governance = read(governancePath);

const expectedIds = Array.from({ length: 16 }, (_, index) => `PRP-${String(index + 1).padStart(3, "0")}`);
const headingIds = [...reference.matchAll(/^## (PRP-\d{3}) —/gm)].map((match) => match[1]);

assert.deepEqual(
  headingIds,
  expectedIds,
  "The preventive review catalog must contain exactly one ordered heading for PRP-001 through PRP-016.",
);

for (const id of expectedIds) {
  const indexEntry = new RegExp(`^\\| ${id.replace("-", "\\-")} \\|`, "m");
  assert.match(reference, indexEntry, `${id} must appear in the pattern index.`);
}

assert.match(
  reference,
  /preventive_review_patterns:\s*\n\s*selected:/,
  "The catalog must provide a machine-searchable selection-record example.",
);
assert.match(
  reference,
  /configured CI is green and required steps actually ran;/,
  "The catalog must keep green CI as necessary but insufficient evidence.",
);

assert.match(
  skill,
  /references\/preventive-review-patterns\.md/,
  "jira-quality-control must load the preventive review pattern reference.",
);
assert.match(
  skill,
  /## Preventive Review Pattern Scan/,
  "jira-quality-control must contain an explicit preventive pattern scan.",
);
assert.match(
  skill,
  /Green CI is necessary but not sufficient\./,
  "jira-quality-control must not accept green CI as the whole quality gate.",
);
assert.match(
  skill,
  /preventive_review_patterns:/,
  "jira-quality-control must require a machine-searchable pattern selection record.",
);

assert.match(
  governance,
  /## Green CI Is Necessary, Not Sufficient/,
  "Quality governance must state the green-CI limitation explicitly.",
);
assert.match(
  governance,
  /preventive-review-patterns\.md/,
  "Quality governance must link to the canonical repository pattern reference.",
);
assert.match(
  governance,
  /Do not publish hidden chain-of-thought\./,
  "Quality governance must preserve private-reasoning boundaries.",
);

console.log(`Validated ${expectedIds.length} preventive review patterns and their skill/governance contracts.`);
