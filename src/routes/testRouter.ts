import { Router, Request, Response } from "express";
import EmailService from "../services/emailService";

const testRouter = Router();

testRouter.get("/", async () => {
  const acc = {
    id: "account_1_gmail",
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: {
      user: process.env.GMAIL_USER || "",
      pass: process.env.GMAIL_APP_PASS || "",
    },
  };
  const myEmail = new EmailService(acc);
  await myEmail.init();
});

export default testRouter;
