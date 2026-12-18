import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { initial, blank, stats, fresh } from "./app/model.ts";
const j = initial(),
  s = blank();
s.blocks = [
  {
    id: "0-0",
    sets: [
      [40, 12],
      [45, 10],
      [50, 8],
    ].map(([kg, reps]) => ({ kg, reps, done: true, warm: false })),
  },
];
s.blocks[0].sets.push(
  { ...fresh(), kg: 100, reps: 4 },
  { done: true, warm: true, kg: 20, reps: 6 },
);
assert.equal(stats(s, j.moves).volume, 1330);
for (let [id, v] of [
  ["0-2", 0],
  ["9-0", 0],
  ["1-2", 0],
  ["1-3", 2660],
])
  assert.equal(
    stats({ ...s, blocks: [{ ...s.blocks[0], id }] }, j.moves).volume,
    v,
  );
j.logs.push(s);
const db = new PGlite();
await db.exec(readFileSync("db/setup.sql", "utf8"));
await db.exec("set role forge_app;set app.uid='user_A'");
await db.query("insert into journals(owner,payload,revision) values($1,$2,1)", [
  "user_A",
  JSON.stringify(j),
]);
assert.equal((await db.query("select * from workout_sets")).rows.length, 5);
await db.exec("update journals set revision=2;set app.uid='user_B'");
for (let t of [
  "journals",
  "workout_sets",
  "exercises",
  "profiles",
  "workout_templates",
])
  assert.equal((await db.query("select * from " + t)).rows.length, 0);
assert.equal(
  (await db.query("update journals set revision=3 returning revision")).rows
    .length,
  0,
);
await db.exec("delete from journals;set app.uid='user_A'");
assert.equal((await db.query("select * from journals")).rows.length, 1);
await db.exec("delete from journals");
assert.equal((await db.query("select * from workout_sets")).rows.length, 0);
console.log("passed");
await db.close();
