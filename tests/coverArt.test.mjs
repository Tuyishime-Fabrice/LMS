import { test } from "node:test";
import assert from "node:assert/strict";
import { COVER_PEOPLE, coverHighlight, coverLead, coverScene, coverTitle } from "../src/features/courses/coverArt.ts";

const people = (title, category) => coverScene({ title, category }).people.map((p) => p.person);
const lit = (title) => title.slice(...coverHighlight(title));
const lines = (title) => coverTitle(title).lines.map((line) => line.map((part) => part.text).join(""));

test("the eight website courses keep their own person and lit word", () => {
  const website = [
    ["Geospatial Data Analysis", "geo", "Geospatial"],
    ["Advanced Excel & Power BI", "excel", "Excel"],
    ["AI for Project Management", "ai", "AI"],
    ["Python for Data Analytics", "python", "Python"],
    ["Monitoring, Evaluation & Learning", "mel", "Monitoring"],
    ["Data Management", "data", "Data"],
    ["R Programming", "r", "R"],
    ["Grant Proposal Writing", "grant", "Grant"],
  ];
  for (const [title, person, word] of website) {
    assert.deepEqual(people(title), [person], title);
    assert.equal(lit(title), word, title);
  }
});

test("bootcamp, delegation and executive courses show a group", () => {
  assert.equal(people("DATA+ Bootcamp").length, 3);
  assert.equal(people("Data Analytics & AI for the Sudanese Delegation").length, 2);
  assert.equal(people("Applied AI for African Executives & Professionals").length, 2);
  assert.equal(lit("DATA+ Bootcamp"), "Bootcamp");
  assert.equal(lit("Applied AI for African Executives & Professionals"), "Applied AI");
});

test("small tiles show one person, even for a group course", () => {
  assert.ok(COVER_PEOPLE.includes(coverLead({ title: "DATA+ Bootcamp" })));
});

test("the subject named first decides, and words are matched whole", () => {
  assert.deepEqual(people("Python pour l'analyse de données"), ["python"]);
  assert.deepEqual(people("SQL for Data Analysts"), ["data"]);
  assert.notEqual(lit("Maintaining training records"), "ai");
  assert.equal(lit("Career planning for graduates"), "Career");
});

test("a course nobody planned for still gets a cover, always the same one", () => {
  const first = people("Leadershipless basics");
  assert.equal(first.length, 1);
  assert.deepEqual(people("Leadershipless basics"), first);
  assert.deepEqual(people("Field work", "Monitoring and Evaluation"), ["mel"]);
});

test("titles break into lines without losing a word", () => {
  assert.deepEqual(lines("Python for Data Analytics"), ["Python for", "Data", "Analytics"]);
  for (const title of ["Monitoring, Evaluation & Learning", "Applied AI for African Executives & Professionals", "Initiation à la culture des données"]) {
    assert.equal(lines(title).join(" "), title);
  }
});

test("long titles get smaller type, and only very long ones are cut, with an ellipsis", () => {
  assert.ok(coverTitle("Monitoring and evaluation for project teams in rural districts").size < coverTitle("Data Management").size);
  const endless = "Monitoring and evaluation of community development programmes ".repeat(5);
  const cut = coverTitle(endless);
  assert.ok(cut.lines.length * cut.size * 1.02 <= 400);
  assert.ok(cut.lines.at(-1).at(-1).text.endsWith("…"));
});

test("an empty title does not break the cover", () => {
  assert.deepEqual(coverTitle("").lines, []);
  assert.equal(people("").length, 1);
});
