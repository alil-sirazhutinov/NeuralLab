// One parameter of type JSONB. No user-supplied SQL or string interpolation.
export const rankingSQL = `WITH weights AS (
  SELECT key AS suite_id, value::numeric AS weight
  FROM jsonb_each_text($1::jsonb)
), scores AS (
  SELECT model_id, round(
    sum(points * weight) / nullif(sum(weight), 0), 1
  ) AS score
  FROM results JOIN weights USING (suite_id)
  GROUP BY model_id
)
SELECT model_id AS id, score::float8,
       rank() OVER (ORDER BY score DESC)::int AS position
FROM scores
WHERE score IS NOT NULL
ORDER BY score DESC, model_id
LIMIT 5`
export type Place={id:string,score:number,position:number}
