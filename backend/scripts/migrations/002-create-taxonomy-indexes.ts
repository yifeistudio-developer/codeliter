import { createMongoClient, loadMongoConnectionConfig } from "../../src/shared/config/mongodb.js";

const config = loadMongoConnectionConfig();
const client = createMongoClient(config);

try {
  await client.connect();
  const database = client.db(config.database);
  const categories = database.collection("categories");
  const tags = database.collection("tags");

  await categories.createIndex(
    { slug: 1 },
    { unique: true, name: "uq_categories_slug" },
  );
  await categories.createIndex(
    { parentId: 1 },
    { name: "ix_categories_parent" },
  );
  await tags.createIndex(
    { slug: 1 },
    { unique: true, name: "uq_tags_slug" },
  );

  console.info("Taxonomy indexes are up to date");
} finally {
  await client.close();
}
