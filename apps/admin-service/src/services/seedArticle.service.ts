import { prisma } from "@rollentz/db";
import { AppError } from "../middleware/errorHandler";
import type { CreateSeedArticleInput, UpdateSeedArticleInput, PaginationInput } from "@rollentz/shared";

export async function listArticles(input: PaginationInput & { category?: string }) {
  const where: any = {};
  if (input.search) {
    where.OR = [
      { title: { contains: input.search, mode: "insensitive" } },
      { problem: { contains: input.search, mode: "insensitive" } },
    ];
  }
  if (input.category) where.category = input.category;

  const [articles, total] = await Promise.all([
    prisma.seedKnowledgeArticle.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.seedKnowledgeArticle.count({ where }),
  ]);

  return { articles, total, page: input.page, pageSize: input.pageSize, totalPages: Math.ceil(total / input.pageSize) };
}

export async function createArticle(input: CreateSeedArticleInput) {
  return prisma.seedKnowledgeArticle.create({ data: input });
}

export async function updateArticle(articleId: string, input: UpdateSeedArticleInput) {
  const existing = await prisma.seedKnowledgeArticle.findUnique({ where: { id: articleId } });
  if (!existing) throw new AppError("Article not found", 404, "ARTICLE_NOT_FOUND");
  return prisma.seedKnowledgeArticle.update({ where: { id: articleId }, data: input });
}

export async function deleteArticle(articleId: string) {
  await prisma.seedKnowledgeArticle.delete({ where: { id: articleId } });
}

/**
 * Bulk upsert by title — lets you push a batch of curated issue/solution
 * content (e.g. from a spreadsheet or a generated JSON file) without a
 * redeploy. Existing articles with a matching title are updated in place
 * rather than duplicated.
 */
export async function bulkUpsertArticles(articles: CreateSeedArticleInput[]) {
  let created = 0;
  let updated = 0;

  for (const article of articles) {
    const existing = await prisma.seedKnowledgeArticle.findFirst({ where: { title: article.title } });
    if (existing) {
      await prisma.seedKnowledgeArticle.update({ where: { id: existing.id }, data: article });
      updated += 1;
    } else {
      await prisma.seedKnowledgeArticle.create({ data: article });
      created += 1;
    }
  }

  return { created, updated, total: articles.length };
}
