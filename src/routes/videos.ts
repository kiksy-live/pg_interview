import { Router } from "express";
import {
  VERIFIED_VIDEOS,
  REFERENCE_DIRECTORIES,
  getVideosForTopic,
  getVideosForSubject,
  extractYouTubeId,
} from "../../shared/data/kb/videos";
import { retrieve } from "../rag/retrieve";
import { LIMITS, readString } from "../middleware/validate";

export const videosRouter = Router();

videosRouter.get("/videos", async (req, res) => {
  try {
    const topicId = readString(req.query.topicId, LIMITS.topicId);
    const subjectId = readString(req.query.subjectId, LIMITS.subjectId);
    const query = readString(req.query.q, LIMITS.query);

    if (topicId) {
      res.json({
        videos: getVideosForTopic(topicId),
        references: REFERENCE_DIRECTORIES,
      });
      return;
    }

    if (subjectId) {
      res.json({
        videos: getVideosForSubject(subjectId),
        references: REFERENCE_DIRECTORIES.filter(
          (r) => !r.subjects || r.subjects.includes(subjectId)
        ),
      });
      return;
    }

    if (query?.trim()) {
      // Exact YouTube ID match first
      const ytId = extractYouTubeId(query.trim());
      if (ytId) {
        const directMatches = VERIFIED_VIDEOS.filter((v) => v.url.includes(ytId));
        if (directMatches.length > 0) {
          res.json({
            mode: "url_match",
            videos: directMatches,
            references: REFERENCE_DIRECTORIES,
          });
          return;
        }
      }

      // RAG-based video identification
      const chunks = await retrieve(query, { type: "video_meta", topK: 5 });
      const matchedIds = new Set(chunks.map((c) => c.id.replace(/^video_/, "")));
      const matchedVideos = VERIFIED_VIDEOS.filter((v) => matchedIds.has(v.id));

      res.json({
        mode: "rag_match",
        videos: matchedVideos,
        references: REFERENCE_DIRECTORIES,
      });
      return;
    }

    res.json({ videos: VERIFIED_VIDEOS, references: REFERENCE_DIRECTORIES });
  } catch (err) {
    console.error("[GET /api/videos]", err);
    res.status(500).json({ error: "Failed to fetch videos" });
  }
});
