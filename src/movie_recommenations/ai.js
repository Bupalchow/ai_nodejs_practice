import { createInterface } from "readline/promises";
import { stdin as input, stdout as output } from "process";
import { readFileSync } from "fs";

import { embedContent } from "./index.js";

export function dotProduct(embeddingA, embeddingB) {
	const valuesA = embeddingA?.values ?? embeddingA;
	const valuesB = embeddingB?.values ?? embeddingB;

	if (!Array.isArray(valuesA) || !Array.isArray(valuesB)) {
		throw new TypeError("dotProduct expects embeddings with a values array");
	}

	return valuesA.reduce((sum, value, index) => sum + value * (valuesB[index] ?? 0), 0);
}


async function findMoviesByDotProduct() {
	const rl = createInterface({ input, output });
	const movies = JSON.parse(readFileSync("src/movie_recommenations/movies_embeddings.json", "utf-8"));

	try {
		const query = (await rl.question("Describe the movie you want: ")).trim();

		if (!query) {
			console.log("No input provided.");
			return;
		}

		const queryEmbedding = await embedContent(query);
		const rankedMovies = movies
			.map((movie) => ({
				name: movie.movie,
				score: dotProduct(queryEmbedding, movie.embeddings),
			}))
			.sort((a, b) => b.score - a.score);

		console.log("\nRanked movies:");
		for (const [index, movie] of rankedMovies.entries()) {
			console.log(`${index + 1}. ${movie.name} (${movie.score.toFixed(4)})`);
		}
	} finally {
		rl.close();
	}
}

findMoviesByDotProduct();