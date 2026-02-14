import express from "express";
import { promises as fs } from "fs";

const app = express();
app.use(express.json());

const PORT = 3000;
const FILE_PATH = "./capsules.json";

/* =========================
   Capsule Service Class
========================= */

class CapsuleService {

  static async getAll() {
    try {
      const data = await fs.readFile(FILE_PATH, "utf-8");
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static async saveAll(data) {
    await fs.writeFile(FILE_PATH, JSON.stringify(data, null, 2));
  }

  static generateId(capsules) {
    return capsules.length
      ? Math.max(...capsules.map(c => c.id)) + 1
      : 1;
  }
}

/* =========================
   Router
========================= */

const router = express.Router();

/* Create Capsule */
router.post("/", async (req, res) => {
  const { message, unlockTime } = req.body;

  if (!message || !unlockTime) {
    return res.status(400).json({
      success: false,
      error: "Message and unlockTime are required"
    });
  }

  try {
    const capsules = await CapsuleService.getAll();

    const newCapsule = {
      id: CapsuleService.generateId(capsules),
      message,
      unlockTime: new Date(unlockTime).toISOString(),
      createdAt: new Date().toISOString()
    };

    capsules.push(newCapsule);
    await CapsuleService.saveAll(capsules);

    res.status(201).json({
      success: true,
      capsuleId: newCapsule.id
    });

  } catch (err) {
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
});

/* Get Capsule */
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const capsules = await CapsuleService.getAll();

    const capsule = capsules.find(c => c.id === id);

    if (!capsule) {
      return res.status(404).json({
        success: false,
        error: "Capsule not found"
      });
    }

    if (new Date() < new Date(capsule.unlockTime)) {
      return res.status(403).json({
        success: false,
        error: "Capsule is locked",
        unlockTime: capsule.unlockTime
      });
    }

    res.json({
      success: true,
      data: capsule.message
    });

  } catch (err) {
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
});

/* =========================
   Mount Router
========================= */

app.use("/api/capsule", router);

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
