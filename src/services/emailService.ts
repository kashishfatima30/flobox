import { ImapFlow, ImapFlowOptions } from "imapflow";
import { simpleParser } from "mailparser";
import { AccountConfig } from "../types";
import { esClient } from "../utils/esClient";
import { categorizationChain } from "../utils/categorizer";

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
    this.client.on("exists", async (data) => {
      if (!this.client.mailbox) {
        console.error("No mailbox selected, cannot process new email.");
        return;
      }
      const currentMailbox = this.client.mailbox.path;

      try {
        const messages = this.client.fetch(data.count.toString(), {
          envelope: true,
          source: true,
        });
        for await (const msg of messages) {
          // For new emails categorize
          await this.processAndIndexEmail(msg, currentMailbox, true);
        }
      } catch (e) {
        console.error("Error processing new email:", e);
      }
    });

    // error
    this.client.on("error", (err) => {
      console.error(`${this.accConfig.id} Error:`, err);
    });

    // fetch last 30 days emails (uncategorized)
    await this.fetchEmails({ emailFolder: "INBOX", days: 30 });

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
    try {
      await this.client.mailboxOpen(emailFolder);
      const lastNDays = new Date();
      lastNDays.setDate(lastNDays.getDate() - days);

      const emailUids = await this.client.search({ since: lastNDays });

      if (emailUids && emailUids.length > 0) {
        // load email by converting array of emailUids to comma seperated uids
        await this.fetchEmailsByUID(emailUids.join(","), emailFolder);
      }
    } catch (e: unknown) {
      console.error(`error loading ${emailFolder} for ${this.accConfig.id}`);
    }
  };

  private fetchEmailsByUID = async (
    emailUids: string,
    folder: string
  ): Promise<void> => {
    try {
      const messages = this.client.fetch(emailUids, {
        envelope: true,
        source: true,
      });

      for await (const msg of messages) {
        await this.processAndIndexEmail(msg, folder, false);
      }
    } catch (e: unknown) {
      console.error(`error loading emails for ${this.accConfig.id}`, e);
    }
  };

  public stopMailSync = async (): Promise<void> => {
    await this.client.logout();
  };

  private processAndIndexEmail = async (
    msg: any,
    folder: string,
    shouldCategorize: boolean = false
  ): Promise<void> => {
    if (!msg.source) return;

    const parsedEmail = await simpleParser(msg.source);
    let category = "Uncategorized";

    if (shouldCategorize) {
      const result = await categorizationChain.invoke({
        subject: parsedEmail.subject || "No Subject",
        body: (parsedEmail.text || "").substring(0, 4000),
      });
      category = result.category;
      console.log(
        `[${this.accConfig.id}] New email categorized as: ${category}`
      );
    }

    let toValue = "";
    if (parsedEmail.to) {
      if (Array.isArray(parsedEmail.to)) {
        toValue = (parsedEmail.to as any[])
          .map((t) => t.address || "")
          .join(", ");
      } else {
        toValue = (parsedEmail.to as any).text || "";
      }
    }

    await esClient.index({
      index: "emails-v2",
      id: msg.uid.toString(),
      document: {
        subject: parsedEmail.subject || "",
        from: parsedEmail.from?.text || "",
        to: toValue,
        date: parsedEmail.date || new Date(),
        text: parsedEmail.text || parsedEmail.html || "",
        messageId: parsedEmail.messageId || "",
        folder: folder,
        account_id: this.accConfig.id,
        category,
      },
    });
  };
}

export default EmailService;
