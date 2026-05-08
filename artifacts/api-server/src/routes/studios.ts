import { Router } from "express";
import mongoose, { Schema, Document } from "mongoose";

const router = Router();

// ─── Studio Schema ────────────────────────────────────────────────────────────

const StudioSchema = new Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  directorId: { type: String, required: true },
  directorName: { type: String, required: true },
  inviteLink: { type: String, required: true },
  createdAt: { type: Number, default: Date.now },
  status: { type: String, enum: ["idle", "recording", "editing", "exported"], default: "idle" },
  scenes: { type: Schema.Types.Mixed, default: [] },
  audioTracks: { type: Schema.Types.Mixed, default: [] },
  actors: { type: Schema.Types.Mixed, default: [] },
  actorIds: { type: [String], default: [] },
  videoUrl: String,
  videoCloudUrl: String,
  currentTime: { type: Number, default: 0 },
  isPlaying: { type: Boolean, default: false },
  projectDuration: { type: Number, default: 120 },
  version: { type: String, default: "draft" },
}, { timestamps: true });

const StudioModel = mongoose.models["Studio"] ?? mongoose.model("Studio", StudioSchema);

// ─── Routes ───────────────────────────────────────────────────────────────────

router.post("/studios", async (req, res) => {
  try {
    const studio = await StudioModel.findOneAndUpdate(
      { id: req.body.id },
      req.body,
      { upsert: true, new: true }
    );
    res.json(studio);
  } catch (err) {
    res.status(500).json({ error: "Failed to save studio" });
  }
});

router.get("/studios/:id", async (req, res) => {
  try {
    const studio = await StudioModel.findOne({ id: req.params["id"] });
    if (!studio) { res.status(404).json({ error: "Studio not found" }); return; }
    res.json(studio);
  } catch {
    res.status(500).json({ error: "Failed to get studio" });
  }
});

router.get("/studios/director/:directorId", async (req, res) => {
  try {
    const studios = await StudioModel.find({ directorId: req.params["directorId"] }).sort({ createdAt: -1 });
    res.json(studios);
  } catch {
    res.status(500).json({ error: "Failed to get studios" });
  }
});

router.get("/studios/actor/:actorId", async (req, res) => {
  try {
    const studios = await StudioModel.find({ actorIds: req.params["actorId"] });
    res.json(studios);
  } catch {
    res.status(500).json({ error: "Failed to get joined studios" });
  }
});

router.patch("/studios/:id", async (req, res) => {
  try {
    const studio = await StudioModel.findOneAndUpdate(
      { id: req.params["id"] },
      { $set: req.body },
      { new: true }
    );
    if (!studio) { res.status(404).json({ error: "Studio not found" }); return; }
    res.json(studio);
  } catch {
    res.status(500).json({ error: "Failed to update studio" });
  }
});

router.delete("/studios/:id", async (req, res) => {
  try {
    await StudioModel.deleteOne({ id: req.params["id"] });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to delete studio" });
  }
});

// ─── Join Studio ──────────────────────────────────────────────────────────────

router.post("/studios/:id/join", async (req, res) => {
  try {
    const { actor } = req.body;
    const studio = await StudioModel.findOne({ id: req.params["id"] });
    if (!studio) { res.status(404).json({ error: "Studio not found" }); return; }

    const actors = studio.get("actors") ?? [];
    const actorIds = studio.get("actorIds") ?? [];
    const alreadyJoined = actors.find((a: { id: string }) => a.id === actor.id);

    if (!alreadyJoined) {
      await StudioModel.findOneAndUpdate(
        { id: req.params["id"] },
        {
          $push: { actors: actor, actorIds: actor.id },
        }
      );
    }

    const updated = await StudioModel.findOne({ id: req.params["id"] });
    res.json(updated);
  } catch {
    res.status(500).json({ error: "Failed to join studio" });
  }
});

// ─── Playback State ───────────────────────────────────────────────────────────

router.patch("/studios/:id/playback", async (req, res) => {
  try {
    const { isPlaying, currentTime } = req.body;
    await StudioModel.findOneAndUpdate(
      { id: req.params["id"] },
      { $set: { isPlaying, currentTime } }
    );
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to update playback" });
  }
});

export default router;
