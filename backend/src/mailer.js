import nodemailer from "nodemailer";
export async function sendMail(smtp, subject, text) {
  if (!(smtp.host && smtp.user && smtp.to)) throw new Error("SMTP non configuré");
  const t = nodemailer.createTransport({ host: smtp.host, port: smtp.port, secure: smtp.port === 465, auth: { user: smtp.user, pass: smtp.pass } });
  await t.sendMail({ from: smtp.from || smtp.user, to: smtp.to, subject, text });
}
