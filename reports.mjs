const reports={
 transactions:{
  columns:['account','kind','recorded_at_utc','source_display_time_unverified','amount_kobo','status','source'],
  sql:'SELECT account,side,occurred_at,site_time,amount_kobo,status,source FROM ledger_history WHERE ($1::text IS NULL OR account=$1) ORDER BY occurred_at DESC,account,id LIMIT 5001',
  row:r=>[r.account,r.side,iso(r.occurred_at),r.site_time,r.amount_kobo,r.status,r.source]
 },
 balances:{
  columns:['account','observed_at_utc','cash_kobo','points_hundredths','source'],
  sql:'SELECT account,observed_at,cash_kobo,points_units,source FROM ledger_balance WHERE ($1::text IS NULL OR account=$1) ORDER BY observed_at DESC,account LIMIT 5001',
  row:r=>[r.account,iso(r.observed_at),r.cash_kobo,r.points_units,r.source]
 },
 checkins:{
  columns:['account','session_day_wat','session_hour_wat','checkpoint','outcome','logged_at_utc','credited_reward_kobo'],
  sql:"SELECT account,day::text,slot,checkpoint,outcome,logged_at,reward_kobo FROM (SELECT account,day,slot,0::smallint AS checkpoint,outcome,logged_at,NULL::bigint AS reward_kobo FROM ledger_checkins UNION ALL SELECT account,day,slot,checkpoint,outcome,logged_at,reward_kobo FROM ledger_session_checks) AS checkins WHERE ($1::text IS NULL OR account=$1) ORDER BY day DESC,slot DESC,account,checkpoint LIMIT 5001",
  row:r=>[r.account,r.day,r.slot,r.checkpoint,r.outcome,iso(r.logged_at),r.reward_kobo]
 }
};
const iso=x=>new Date(x).toISOString();
export const reportFor=kind=>Object.hasOwn(reports,kind)?reports[kind]:null;
// Quoting handles separators/newlines; prefix text a spreadsheet could execute.
function cell(value){
 let s=String(value??'');
 if (/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
export function reportCsv(report,rows){
 return [report.columns,...rows.map(report.row)].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
