import { ImapFlow, ImapFlowOptions } from "imapflow";

class EmailService {
  private client: ImapFlow;
  private accConfig: ImapFlowOptions & { id: string };

  constructor(accConfig: ImapFlowOptions & { id: string }) {
    this.accConfig = accConfig;
    this.client = new ImapFlow(this.accConfig);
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
  };
}

export default EmailService;
