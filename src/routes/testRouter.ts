import { Router, Request, Response } from "express";
import MultiEmailService from "../services/multiEmailService";

const testRouter = Router();

testRouter.get("/", async () => {
  const acc = {
    id: "account_1_gmail",
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASS,
    },
  };
  const myEmail = new MultiEmailService([acc]);
  await myEmail.startAll();
});

export default testRouter;
