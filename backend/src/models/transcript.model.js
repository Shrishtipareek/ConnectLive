const mongoose = require("mongoose");

const transcriptSchema = new mongoose.Schema({
    meetingId: String,
    speaker: String,
    text: String,
    translatedText: String,
    language: String,
    timestamp: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model(
    "Transcript",
    transcriptSchema
);