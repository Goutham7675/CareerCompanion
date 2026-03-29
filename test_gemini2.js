const { GoogleGenAI } = require("@google/genai");
require("dotenv").config({ path: ".env.local" });

async function test() {
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
        console.log("No API Key");
        return;
    }
    const ai = new GoogleGenAI({ apiKey });

    // Dummy base64 docx content (just "hello world" in base64 to see if 400 or 429 happens)
    const base64Data = Buffer.from("hello world").toString("base64");

    try {
        const response = await ai.models.generateContent({
            model: "gemini-1.5-flash",
            contents: [
                { text: "What is this document?" },
                { inlineData: { mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", data: base64Data } }
            ]
        });
        console.log(response.text);
    } catch (error) {
        console.error("Error from Gemini API:", error);
    }
}

test();
