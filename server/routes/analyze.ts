import { RequestHandler } from "express";
import { analyzeFeedback, type AnalysisResult, type FeedbackItem } from "../lib/nlp";

export const handleAnalyze: RequestHandler = (req, res) => {
  const items = (req.body?.items || []) as FeedbackItem[];
  if (!Array.isArray(items)) return res.status(400).json({ error: "items must be an array" });
  const result: AnalysisResult = analyzeFeedback(items);
  return res.json(result);
};
