import { q } from "./db";
export async function notify(userId: number, title: string, body = "", link = "") {
  await q("insert into notifications (user_id,title,body,link) values ($1,$2,$3,$4)", [userId, title, body, link]);
}
export async function notifyRole(role: string, title: string, body = "", link = "") {
  await q("insert into notifications (user_id,title,body,link) select id,$2,$3,$4 from users where role=$1", [role, title, body, link]);
}
