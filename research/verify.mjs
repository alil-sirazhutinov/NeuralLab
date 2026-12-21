/**
 * Run from the project root with `node research/verify.mjs`.
 * Add --online to compare every score with the public release.
 * This only creates a temporary PostgreSQL database in memory.
 */
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { PGlite } from "@electric-sql/pglite"

const sourceFile = file => readFile(new URL(file,import.meta.url), "utf8")
const data = JSON.parse(await sourceFile("./models.json"))
const ids = new Set(data.models.map(m => m.id))
const suites = new Map(data.metrics.map(t => [t.id,t.weight]))
assert.equal(ids.size, data.models.length)
assert.equal(suites.size, data.metrics.length)
assert.ok(suites.size && ids.size)
assert.ok(data.checked >= data.date)
for (const model of data.models) {
  assert.ok(model.name && model.company && model.description.en && model.description.ru, model.id)
  assert.ok(model.context > 0 && model.inputs.length > 0, model.id)
  for (const url of [model.spec,model.detailsUrl,model.weightsUrl].filter(Boolean)) {
    assert.equal(new URL(url).protocol, "https:")
  }
  assert.deepEqual(new Set(Object.keys(model.scores)), new Set(suites.keys()))
  for (const value of Object.values(model.scores)) {
    assert.ok(typeof value === "number" && value >= 0 && value <= 100)
  }
}

const db = await PGlite.create()
try {
  await db.exec(await sourceFile("../db/schema.sql"))
  // Insert the original observations, excluding the expected result.
  await db.query(
    "INSERT INTO lab_models SELECT v->>'id',v->>'company',v - 'score' FROM jsonb_array_elements($1::jsonb) v",
    [JSON.stringify(data.models)]
  )
  await db.query(
    "INSERT INTO suites SELECT id,weight FROM jsonb_to_recordset($1::jsonb) AS t(id text,weight numeric)",
    [JSON.stringify(data.metrics)]
  )
  await db.exec("INSERT INTO results SELECT m.id,s.key,s.value::numeric FROM lab_models m,jsonb_each_text(m.metadata->'scores') s")
  const {rows} = await db.query("SELECT model FROM leaderboard")
  assert.equal(rows.length,ids.size)
  for (const {model} of rows) {
    const expected=data.models.find(m=>m.id===model.id)
    assert.equal(model.score,expected.score,model.id)
    assert.equal(model.rank,1+data.models.filter(m=>m.score>expected.score).length,model.id)
  }
  console.log("PostgreSQL verified", rows.length, "weighted scores and ranks")
} finally {
  await db.close()
}

if (process.argv.includes("--online")) {
  const base="https://livebench.ai/data/"+data.date.replaceAll("-","")+"/"
  async function fetchRelease(url,filename) {
    assert.equal(url,base+filename)
    const result=await fetch(url,{signal:AbortSignal.timeout(20000)})
    assert.ok(result.ok,url+" HTTP "+result.status)
    return result.text()
  }
  const [scores,metadata] = await Promise.all([
    fetchRelease(data.source,"table.csv"),
    fetchRelease(data.weights,"categories.json"),
  ])
  const { _overall_weights: weights={}, ...columns } = JSON.parse(metadata)
  for (const [label,keys] of Object.entries(columns)) {
    assert.equal(keys.length,1,"Review multi-column aggregation before updating the catalogue")
    assert.equal(weights[label] ?? 1, suites.get(keys[0]), label)
  }
  // The dated CSV contains simple, unquoted IDs and decimal numbers only.
  assert.ok(!scores.includes('"'),"CSV format changed, review before reimporting")
  const [header,...values] = scores.trim().split(/\r?\n/).map(line=>line.split(","))
  assert.equal(header[0],"model")
  assert.deepEqual(new Set(header.slice(1)),new Set(suites.keys()))
  assert.equal(values.length,ids.size)
  assert.deepEqual(new Set(values.map(row=>row[0])),ids)
  for(const [id,...row] of values) {
    const observed = data.models.find(m=>m.id===id).scores
    assert.equal(row.length,suites.size)
    row.forEach((value,i)=>{
      assert.notEqual(value.trim(),"","Missing result")
      assert.equal(Number(value),observed[header[i+1]],id+" "+header[i+1])
    })
  }
  console.log("LiveBench verified", values.length*suites.size, "observations and", suites.size, "weights")
}
