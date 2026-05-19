import { Pinecone } from "@pinecone-database/pinecone";
import { readFileSync } from "fs";

import { embedContent } from "./index.js";

const pineconeApiKey = process.env.PINECONE_API_KEY;
const pineconeIndexName = "movie-recommendations";
const pineconeNamespace = "movies";
const pineconeCloud = "aws";
const pineconeRegion = "us-east-1";

if (!pineconeApiKey) {
	throw new Error("PINECONE_API_KEY is required");
}

const pinecone = new Pinecone({ apiKey: pineconeApiKey });
const movies = JSON.parse(readFileSync("src/movie_recommenations/movies_embeddings.json", "utf-8"));

function movieToEmbeddingText(movie) {
	return [movie.title, movie.year, movie.genres?.join(", "), movie.tags?.join(", "), movie.description]
		.filter(Boolean)
		.join(" | ");
}

async function ensureIndexExists(dimension) {
	const indexList = await pinecone.listIndexes();
	const indexExists = indexList.indexes?.some((index) => index.name === pineconeIndexName);

	if (indexExists) {
		return;
	}

	await pinecone.createIndex({
		name: pineconeIndexName,
		dimension,
		spec: {
			serverless: {
				cloud: pineconeCloud,
				region: pineconeRegion,
			},
		},
		waitUntilReady: true,
	});
}

async function main() {
	if (!movies.length) {
		console.log("No movies found to seed.");
		return;
	}

	const firstEmbedding = await embedContent(movieToEmbeddingText(movies[0]));
	if (!firstEmbedding?.values?.length) {
		throw new Error(`Failed to create embedding for ${movies[0].title}`);
	}

	await ensureIndexExists(firstEmbedding.values.length);

	const vectors = [
		{
			id: String(movies[0].id),
			values: firstEmbedding.values,
			metadata: {
				movie: movies[0].title,
				year: movies[0].year,
				genres: movies[0].genres,
				tags: movies[0].tags,
				description: movies[0].description,
			},
		},
	];

	for (const movie of movies.slice(1)) {
		const embedding = await embedContent(movieToEmbeddingText(movie));

		if (!embedding?.values?.length) {
			throw new Error(`Failed to create embedding for ${movie.title}`);
		}

		vectors.push({
			id: String(movie.id),
			values: embedding.values,
			metadata: {
				movie: movie.title,
				year: movie.year,
				genres: movie.genres,
				tags: movie.tags,
				description: movie.description,
			},
		});
	}

	await pinecone.index(pineconeIndexName).namespace(pineconeNamespace).upsert(vectors);
	console.log(`Upserted ${movies.length} movies into Pinecone.`);
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});