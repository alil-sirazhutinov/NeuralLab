import type {Query} from './auth'
type Account={id:string,name:string,created:string,verifier:string}
type LegacySession={id:string,expires:number}
export async function transfer(query:Query,accounts:Account[],sessions:(LegacySession&{key:string})[],adminHash:string){
 const rows=accounts.map(a=>({
   id:a.id,login:a.name,normalized:a.name.normalize('NFC').toLowerCase(),created:a.created,
   verifier:a.name==='admin'&&a.verifier==='managed'?adminHash:a.verifier
 }))
 if(!rows.some(r=>r.normalized==='admin'))throw Error('Missing administrator')
 // Atomic insert. A failed foreign key or uniqueness check cancels the entire import.
 await query(`WITH marker AS (
  INSERT INTO neurallab.migrations(version) VALUES('r2-v1') ON CONFLICT DO NOTHING RETURNING version
 ), users AS (
  INSERT INTO neurallab.accounts(id,login,login_key,password_hash,is_admin,created_at)
  SELECT id,login,normalized,verifier,normalized='admin',created
  FROM jsonb_to_recordset($1::jsonb) AS a(id uuid,login text,normalized text,verifier text,created timestamptz)
  WHERE EXISTS(SELECT 1 FROM marker) RETURNING id
 )
 INSERT INTO neurallab.sessions(token_hash,account_id,expires_at)
 SELECT key,id,to_timestamp(expires/1000.0)
 FROM jsonb_to_recordset($2::jsonb) AS s(key text,id uuid,expires bigint)
 WHERE to_timestamp(expires/1000.0)>now() AND EXISTS(SELECT 1 FROM users)`,[JSON.stringify(rows),JSON.stringify(sessions)])
 const [check]=await query(`SELECT count(*)::int AS verified
 FROM jsonb_to_recordset($1::jsonb) AS x(id uuid,normalized text,verifier text)
 JOIN neurallab.accounts a ON a.id=x.id AND a.login_key=x.normalized AND a.password_hash=x.verifier`,[JSON.stringify(rows)])
 if(check.verified!==rows.length)throw Error('Account verification failed')
 return check.verified as number
}
