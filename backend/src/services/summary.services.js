import { OpenAI } from "openai";

const generateSummary = async (transcriptText) => {
    if (!transcriptText || !transcriptText.trim()) return "No discussion recorded.";

    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey && apiKey !== "undefined" && apiKey.trim().length > 10) {
        try {
            const client = new OpenAI({ apiKey });
            const response = await client.chat.completions.create({
                model: "gpt-4o-mini",
                messages: [
                    {
                        role: "system",
                        content: "You are an AI assistant that writes clean, professional meeting summaries and minutes."
                    },
                    {
                        role: "user",
                        content: `Summarize the following meeting transcript. Highlight the main topics discussed, key decisions made, and any action items:\n\n${transcriptText}`
                    }
                ]
            });
            return response.choices[0].message.content;
        } catch (err) {
            console.error("OpenAI summary error:", err.message);
        }
    }

    // Fallback: Generate a structured rule-based summary of the meeting notes
    const lines = transcriptText.split("\n");
    const speakerCounts = {};
    const contributions = [];

    lines.forEach(line => {
        const parts = line.split(":");
        if (parts.length >= 2) {
            const speaker = parts[0].trim();
            const text = parts.slice(1).join(":").trim();
            speakerCounts[speaker] = (speakerCounts[speaker] || 0) + 1;
            contributions.push(`• ${speaker}: "${text}"`);
        }
    });

    const speakersList = Object.keys(speakerCounts)
        .map(sp => `${sp} (${speakerCounts[sp]} contributions)`)
        .join(", ");

    return `### Meeting Summary (Local Backup)
**Participants Active**: ${speakersList || "None"}
**Total Speak Turns**: ${lines.length}

**Transcript Notes**:
${contributions.slice(0, 15).join("\n")}${contributions.length > 15 ? "\n• ... [Transcript truncated due to length]" : ""}

*Note: Set your OPENAI_API_KEY environment variable to enable full AI summaries.*`;
};

export default generateSummary;
