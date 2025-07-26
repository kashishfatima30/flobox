import { configDotenv } from "dotenv";

configDotenv();

export const PORT: string = process.env.PORT as string;
export const ES_URL: string = process.env.ES_URL as string;
export const OPENAI_API_KEY: string = process.env.OPENAI_API_KEY as string;
