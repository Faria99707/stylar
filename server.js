const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/index.html", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/generate", async (req, res) => {
    const { gender, event, time, style, culture, suggestion } = req.body;

    const suggestionLine = suggestion ? ` User feedback to incorporate: ${suggestion}.` : "";

    const prompt = `Professional fashion editorial photograph. A single ${gender} model, full body shot, complete face clearly visible with detailed facial features, standing confidently. Wearing a complete ${culture} ${style} outfit perfectly suited for a ${event} in the ${time}. Every part of the outfit is fully visible and complete, no missing limbs, no cropped body parts, no blurry face. Clean white studio background, soft professional lighting, sharp focus from head to toe, ultra high resolution, realistic skin texture, 8k quality fashion photography.${suggestionLine}`;

    const models = [
        "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-dev",
        "https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-3.5-large",
        "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell"
    ];

    let lastError = "";

    for (const modelUrl of models) {
        try {
            console.log("Trying model:", modelUrl);

            const response = await fetch(modelUrl, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${process.env.HF_TOKEN}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ inputs: prompt })
            });

            if (!response.ok) {
                lastError = await response.text();
                console.error("Model failed:", lastError);
                continue;
            }

            const buffer = await response.arrayBuffer();
            const base64 = Buffer.from(buffer).toString("base64");

            console.log("Success with model:", modelUrl);

            return res.json({
                image: "data:image/png;base64," + base64,
                suggestion: `${culture} ${style} ${event} outfit`,
                note: `Generated for ${time} — ${style} style`
            });

        } catch (err) {
            lastError = err.message;
            console.error("Error with model:", err.message);
            continue;
        }
    }

    res.json({ error: "All models failed. Last error: " + lastError });
});

app.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});