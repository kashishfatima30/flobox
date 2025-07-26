import { ChatOpenAI } from "@langchain/openai";
import { PromptTemplate } from "@langchain/core/prompts";
import { StructuredOutputParser } from "@langchain/core/output_parsers";
import { OPENAI_API_KEY } from "../config/constants";

const parser = StructuredOutputParser.fromNamesAndDescriptions({
  category:
    "The category of the email. Must be one of the following: 'Interested', 'Meeting Booked', 'Not Interested', 'Spam', 'Out of Office'",
});

const prompt = new PromptTemplate({
  template: `
    Analyze the following email and extract the required information based on the format instructions.

    Email Subject: {subject}
    Email Body: {body}

    {format_instructions}
    `,
  inputVariables: ["subject", "body"],
  partialVariables: {
    format_instructions: parser.getFormatInstructions(),
  },
});

const model = new ChatOpenAI({
  model: "gpt-4o-mini",
  temperature: 0,
  openAIApiKey: OPENAI_API_KEY,
});

export const categorizationChain = prompt.pipe(model).pipe(parser);
