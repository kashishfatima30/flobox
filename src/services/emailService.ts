import { ImapFlow, ImapFlowOptions } from "imapflow";
import { simpleParser } from "mailparser";
import { AccountConfig } from "../types";

class EmailService {
  private client: ImapFlow;
  private accConfig: AccountConfig;

  constructor(accConfig: AccountConfig) {
    this.accConfig = accConfig;
    this.client = new ImapFlow(this.accConfig as ImapFlowOptions);
  }

  public init = async (): Promise<void> => {
    console.log(`connecting to account ${this.accConfig.id}`);
    // try connecting
    try {
      await this.client.connect();
      console.log(`Connection successful for ${this.accConfig.id}`);
    } catch (e) {
      console.error(`error conencting to account ${this.accConfig.id}`, e);
    }

    // if connected properly, setup events (ImapFlow extends events emitter)
    // conenction closed
    this.client.on("close", () => {
      console.log(`connection closed for: ${this.accConfig.id}`);
      // try opening connection again
      this.client.connect();
    });

    // new email
    this.client.on("exists", (mail) => {
      console.log(`New email for ${this.accConfig.id} data: ${mail}`);
      // fetch email later
    });

    // error
    this.client.on("error", (err) => {
      console.error(`${this.accConfig.id} Error:`, err);
    });

    // call method to fetch emails for the last 30 days
    await this.fetchEmails();

    // go into idle mode to listen for new
    try {
      if (!this.client.idling) {
        await this.client.idle();
      }
    } catch (e: unknown) {
      console.error(`cannot idle for ${this.accConfig.id}`, e);
    }
  };

  public fetchEmails = async ({
    emailFolder = "INBOX",
    days = 30,
  }: {
    emailFolder?: string;
    days?: number;
  } = {}): Promise<void> => {
    // try opening the mailbox folder and retreving the emails
    try {
      await this.client.mailboxOpen(emailFolder);
      const lastNDays = new Date();
      lastNDays.setDate(lastNDays.getDate() - days);

      // get uids of all the emails in last 30 days
      const emailUids = await this.client.search({ since: lastNDays });

      if (emailUids && emailUids.length > 0) {
        // load email by converting array of emailUids to comma seperated uids
        await this.fetchEmailsByUID(emailUids.join(","));
      }
    } catch (e: unknown) {
      console.error(`error loading ${emailFolder} for ${this.accConfig.id}`);
    }
  };

  private fetchEmailsByUID = async (emailUids: string): Promise<void> => {
    try {
      const messages = this.client.fetch(emailUids, {
        envelope: true,
        source: true,
      });

      for await (const msg of messages) {
        if (!msg.source) continue;
        const parsedEmail = await simpleParser(msg.source);
        console.log(
          `[${this.accConfig.id}] Fetched and parsed email with UID ${msg.uid}: "${parsedEmail}"`
        );

        // later Save the processed email to database
      }
    } catch (e: unknown) {
      console.error(`error loading emails for ${this.accConfig.id}`, e);
    }
  };

  public stopMailSync = async (): Promise<void> => {
    await this.client.logout();
  };
}

export default EmailService;
