import { GoogleGenAI } from "@google/genai";

// The client gets the API key from the environment variable `GEMINI_API_KEY`.
const ai = new GoogleGenAI({});

const getWeather = ()=>{
    return 25
}

const tools = [
  {
    functionDeclarations: [
      {
        name: "getWeather",
        description: "Get the current weather in celsius",
        
      },
    ],
  },
];

const main = async () => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: "whats the temperature outside?",
    config: {
        tools: tools,
        tool_choice: "auto",
    }
  });
  console.log(response.candidates[0].content);
  const part = response.candidates[0].content.parts[0];
  if (part.functionCall.name === "getWeather") {
    const result = getWeather();

    console.log(result);
}
}

main();