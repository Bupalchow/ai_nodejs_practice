import { Pinecone } from "@pinecone-database/pinecone";
import { createInterface } from "readline/promises";
import { stdin as input, stdout as output } from "process";

import { embedContent } from "./index.js";

const pineconeApiKey = process.env.PINECONE_API_KEY;
const pineconeIndexName = "movie-recommendations";
const pineconeNamespace = "movies";

if (!pineconeApiKey) {
	throw new Error("PINECONE_API_KEY is required");
}

const pinecone = new Pinecone({ apiKey: pineconeApiKey });

function getMoviesIndex() {
	return pinecone.index(pineconeIndexName);
}

export async function queryMovieEmbeddings(queryEmbedding, topK = 5) {
	if (!queryEmbedding?.values?.length) {
		throw new Error("queryMovieEmbeddings expects an embedding with values");
	}

	const response = await getMoviesIndex().namespace(pineconeNamespace).query({
		vector: queryEmbedding.values,
		topK,
		includeMetadata: true,
	});

	return response.matches ?? [];
}

async function findMoviesWithPinecone() {
	const rl = createInterface({ input, output });

	try {
		const query = (await rl.question("Describe the movie you want: ")).trim();

		if (!query) {
			console.log("No input provided.");
			return;
		}

		const queryEmbedding = await embedContent(query);
		const rankedMovies = await queryMovieEmbeddings(queryEmbedding);

		console.log("\nRanked movies:");
		for (const [index, movie] of rankedMovies.entries()) {
			const title = movie?.metadata?.movie ?? movie?.metadata?.title ?? movie?.id ?? "Unknown movie";
			console.log(`${index + 1}. ${title} (${movie.score.toFixed(4)})`);
		}
	} finally {
		rl.close();
	}
}

if (process.argv[1]?.endsWith("pinecone.js")) {
	findMoviesWithPinecone().catch((error) => {
		console.error(error);
		process.exitCode = 1;
	});
}
