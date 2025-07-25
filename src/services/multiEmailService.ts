import EmailService from "./emailService";
import { AccountConfig } from "../types";

class MultiEmailService {
  private accounts: AccountConfig[];
  private emailServices: EmailService[] = [];

  constructor(accounts: AccountConfig[]) {
    this.accounts = accounts;
  }

  public startAll = async (): Promise<void> => {
    const syncPromises = this.accounts.map((accConfig) => {
      const account = new EmailService(accConfig);
      this.emailServices.push(account);
      return account.init();
    });
    await Promise.allSettled(syncPromises);
  };

  public async stopAll(): Promise<void> {
    const stopPromises = this.emailServices.map((account) =>
      account.stopMailSync()
    );
    await Promise.allSettled(stopPromises);
  }
}

export default MultiEmailService;
