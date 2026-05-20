import { createAgent, tool } from "langchain";
import * as z from "zod";

const getWeather = tool(
  (input) => `It's always sunny in ${input.city}!`,
  {
    name: "get_weather",
    description: "Get the weather for a given city",
    schema: z.object({
      city: z.string().describe("The city to get the weather for"),
    }),
  }
);

const agent = createAgent({
  model: "google-genai:gemini-3-flash-preview",
  tools: [getWeather],
});
const response = await agent.invoke({
    messages: [{ role: "user", content: "What's the weather in banglore ?" }]
  });
console.log(response.messages.at(-1).content);

