import type { FastifyInstance } from "fastify";
import type {
  CreateCategoryInput,
  CreateTagInput,
  UpdateCategoryInput,
  UpdateTagInput,
} from "../../domain/taxonomy.js";
import type { ManageTaxonomy } from "../../application/manage-taxonomy.js";

interface AdminTaxonomyRoutesOptions {
  manageTaxonomy: ManageTaxonomy;
}

const slugParamsSchema = {
  type: "object",
  required: ["id"],
  additionalProperties: false,
  properties: { id: { type: "string", pattern: "^[0-9a-fA-F]{24}$" } },
} as const;

const categorySchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "name", "slug", "parentId", "createdAt", "updatedAt"],
  properties: {
    id: { type: "string", pattern: "^[0-9a-fA-F]{24}$" },
    name: { type: "string" },
    slug: { type: "string" },
    parentId: {
      anyOf: [
        { type: "string", pattern: "^[0-9a-fA-F]{24}$" },
        { type: "null" },
      ],
    },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
  },
} as const;

const tagSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "name", "slug", "createdAt", "updatedAt"],
  properties: {
    id: { type: "string", pattern: "^[0-9a-fA-F]{24}$" },
    name: { type: "string" },
    slug: { type: "string" },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
  },
} as const;

function pageSchema(itemSchema: typeof categorySchema | typeof tagSchema) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["items", "index", "size"],
    properties: {
      items: { type: "array", items: itemSchema },
      index: { type: "integer" },
      size: { type: "integer" },
    },
  } as const;
}

const categoryFields = {
  name: { type: "string", minLength: 1, maxLength: 100 },
  slug: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", maxLength: 120 },
  parentId: {
    anyOf: [
      { type: "string", pattern: "^[0-9a-fA-F]{24}$" },
      { type: "null" },
    ],
  },
} as const;

const tagFields = {
  name: { type: "string", minLength: 1, maxLength: 80 },
  slug: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", maxLength: 120 },
} as const;

export async function registerAdminTaxonomyRoutes(
  app: FastifyInstance,
  options: AdminTaxonomyRoutesOptions,
): Promise<void> {
  const paginationSchema = {
    type: "object",
    additionalProperties: false,
    properties: {
      index: { type: "integer", minimum: 1, default: 1 },
      size: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    },
  } as const;

  app.get<{ Querystring: { index?: number; size?: number } }>(
    "/categories",
    {
      schema: {
        querystring: paginationSchema,
        response: { 200: pageSchema(categorySchema) },
      },
    },
    async (request) =>
      serializePage(await options.manageTaxonomy.listCategories(
        request.query.index ?? 1,
        request.query.size ?? 20,
      ), serializeCategory),
  );

  app.get<{ Params: { id: string } }>(
    "/categories/:id",
    { schema: { params: slugParamsSchema, response: { 200: categorySchema } } },
    async (request, reply) => {
      const category = await options.manageTaxonomy.getCategory(request.params.id);
      if (!category) return reply.code(404).send(notFound("CATEGORY_NOT_FOUND"));
      return serializeCategory(category);
    },
  );

  app.post<{ Body: CreateCategoryInput }>(
    "/categories",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["name", "slug"],
          properties: categoryFields,
        },
        response: { 201: categorySchema },
      },
    },
    async (request, reply) =>
      reply.code(201).send(
        serializeCategory(await options.manageTaxonomy.createCategory(request.body)),
      ),
  );

  app.patch<{ Params: { id: string }; Body: UpdateCategoryInput }>(
    "/categories/:id",
    {
      schema: {
        params: slugParamsSchema,
        body: {
          type: "object",
          additionalProperties: false,
          minProperties: 1,
          properties: categoryFields,
        },
        response: { 200: categorySchema },
      },
    },
    async (request, reply) => {
      const category = await options.manageTaxonomy.updateCategory(
        request.params.id,
        request.body,
      );
      if (!category) return reply.code(404).send(notFound("CATEGORY_NOT_FOUND"));
      return serializeCategory(category);
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/categories/:id",
    { schema: { params: slugParamsSchema } },
    async (request, reply) => {
      const deleted = await options.manageTaxonomy.deleteCategory(request.params.id);
      if (!deleted) return reply.code(404).send(notFound("CATEGORY_NOT_FOUND"));
      return reply.code(200).send({});
    },
  );

  app.get<{ Querystring: { index?: number; size?: number } }>(
    "/tags",
    {
      schema: {
        querystring: paginationSchema,
        response: { 200: pageSchema(tagSchema) },
      },
    },
    async (request) =>
      serializePage(await options.manageTaxonomy.listTags(
        request.query.index ?? 1,
        request.query.size ?? 20,
      ), serializeTag),
  );

  app.get<{ Params: { id: string } }>(
    "/tags/:id",
    { schema: { params: slugParamsSchema, response: { 200: tagSchema } } },
    async (request, reply) => {
      const tag = await options.manageTaxonomy.getTag(request.params.id);
      if (!tag) return reply.code(404).send(notFound("TAG_NOT_FOUND"));
      return serializeTag(tag);
    },
  );

  app.post<{ Body: CreateTagInput }>(
    "/tags",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["name", "slug"],
          properties: tagFields,
        },
        response: { 201: tagSchema },
      },
    },
    async (request, reply) =>
      reply.code(201).send(
        serializeTag(await options.manageTaxonomy.createTag(request.body)),
      ),
  );

  app.patch<{ Params: { id: string }; Body: UpdateTagInput }>(
    "/tags/:id",
    {
      schema: {
        params: slugParamsSchema,
        body: {
          type: "object",
          additionalProperties: false,
          minProperties: 1,
          properties: tagFields,
        },
        response: { 200: tagSchema },
      },
    },
    async (request, reply) => {
      const tag = await options.manageTaxonomy.updateTag(request.params.id, request.body);
      if (!tag) return reply.code(404).send(notFound("TAG_NOT_FOUND"));
      return serializeTag(tag);
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/tags/:id",
    { schema: { params: slugParamsSchema } },
    async (request, reply) => {
      const deleted = await options.manageTaxonomy.deleteTag(request.params.id);
      if (!deleted) return reply.code(404).send(notFound("TAG_NOT_FOUND"));
      return reply.code(200).send({});
    },
  );
}

function serializePage<T extends { createdAt: Date; updatedAt: Date }>(
  page: { items: T[]; index: number; size: number },
  serialize: (item: T) => unknown,
) {
  return { index: page.index, size: page.size, items: page.items.map(serialize) };
}

function serializeCategory(category: {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...category,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

function serializeTag(tag: {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...tag,
    createdAt: tag.createdAt.toISOString(),
    updatedAt: tag.updatedAt.toISOString(),
  };
}

function notFound(code: string) {
  return { error: { code, message: "Resource not found" } };
}
