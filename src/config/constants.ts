import { configDotenv } from "dotenv";

configDotenv();

export const PORT: string = process.env.PORT as string;
