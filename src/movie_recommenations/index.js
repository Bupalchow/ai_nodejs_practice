import { GoogleGenAI } from "@google/genai";
import { readFileSync, writeFileSync } from "fs";

const ai = new GoogleGenAI({});
export async function embedContent( content) {
    const response = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: [content],
    });
    return response.embeddings?.[0] ?? null;
}

export const movies = JSON.parse(readFileSync('src/movie_recommenations/movies.json', 'utf-8'));
    
async function main() {

    const output = [];
    for (let i = 0; i < movies.length; i++) {
        const m = movies[i];
        const embedding = await embedContent( JSON.stringify(m));
        console.log(`Embedded ${m.title} (${i + 1}/${movies.length})`);
        output.push({
            movie: m.title,
            embeddings: embedding,
        });
    }

    writeFileSync('src/movie_recommenations/movies_embeddings.json', JSON.stringify(output, null, 2), 'utf-8');
    console.log('Saved embeddings to movies_embeddings.json');
}

