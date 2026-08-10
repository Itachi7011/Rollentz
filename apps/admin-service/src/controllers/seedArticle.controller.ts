import { asyncHandler } from "../lib/asyncHandler";
import * as seedArticleService from "../services/seedArticle.service";
import { AppError } from "../middleware/errorHandler";

export const listArticles = asyncHandler(async (req, res) => {
  const result = await seedArticleService.listArticles(req.query as any);
  res.json({ success: true, data: result });
});

export const createArticle = asyncHandler(async (req, res) => {
  const article = await seedArticleService.createArticle(req.body);
  res.status(201).json({ success: true, data: article });
});

export const updateArticle = asyncHandler(async (req, res) => {
  const article = await seedArticleService.updateArticle(req.params.articleId, req.body);
  res.json({ success: true, data: article });
});

export const deleteArticle = asyncHandler(async (req, res) => {
  await seedArticleService.deleteArticle(req.params.articleId);
  res.json({ success: true, message: "Article deleted." });
});

export const bulkUpsert = asyncHandler(async (req, res) => {
  const articles = req.body.articles;
  if (!Array.isArray(articles) || articles.length === 0) {
    throw new AppError("Provide a non-empty 'articles' array", 400, "INVALID_BULK_PAYLOAD");
  }
  const result = await seedArticleService.bulkUpsertArticles(articles);
  res.json({ success: true, data: result });
});
