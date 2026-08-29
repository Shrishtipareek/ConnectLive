import { Server } from "socket.io";
import translateText from "../services/translation.services.js";
import { Meeting } from "../models/meeting.model.js";
import generateSummary from "../services/summary.services.js";

// ─── Profanity filter ──────────────────────────────────────────────────────────
const BANNED_WORDS = [
    "shit", "fuck", "ass", "bitch", "bastard",
    "damn", "crap", "piss", "dick", "asshole"
];

function containsProfanity(text) {
    if (!text || typeof text !== "string") return false;
    return BANNED_WORDS.some((w) => new RegExp(`\\b${w}\\b`, "i").test(text));
}

// ─── State ─────────────────────────────────────────────────────────────────────
let connections = {};   // { roomPath: [socketId, ...] }
let messages    = {};   // { roomPath: [{data, sender, socket-id-sender}, ...] }
let timeOnline  = {};   // { socketId: Date }
let subtitleLanguages = {}; // { socketId: langCode }
let roomTranscripts = {};   // { roomPath: [{ speaker, text, timestamp }] }

// ─── Helper: find which room a socket belongs to ───────────────────────────────
function getRoomOf(socketId) {
    for (const [room, members] of Object.entries(connections)) {
        if (members.includes(socketId)) return room;
    }
    return null;
}

export const connectToSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            allowedHeaders: ["*"],
            credentials: true,
        },
        pingTimeout: 60000,
        pingInterval: 25000,
    });

    io.on("connection", (socket) => {
        console.log("[+] Connected:", socket.id);

        // ── JOIN ROOM ──────────────────────────────────────────────────────────
        socket.on("join-call", (path) => {
            if (!connections[path]) connections[path] = [];

            // Avoid duplicate entries on reconnect
            if (!connections[path].includes(socket.id)) {
                connections[path].push(socket.id);
            }

            timeOnline[socket.id] = new Date();

            // Tell every member (including the new joiner) the full member list
            connections[path].forEach((memberId) => {
                io.to(memberId).emit("user-joined", socket.id, connections[path]);
            });

            // Replay existing chat history to the new joiner
            if (messages[path]) {
                messages[path].forEach((msg) => {
                    io.to(socket.id).emit(
                        "chat-message",
                        msg.data,
                        msg.sender,
                        msg["socket-id-sender"]
                    );
                });
            }
        });

        // ── WEBRTC SIGNALLING ──────────────────────────────────────────────────
        // Relay offer / answer / ICE between the exact two peers
        socket.on("signal", (toId, message) => {
            io.to(toId).emit("signal", socket.id, message);
        });

        // ── CHAT MESSAGE ───────────────────────────────────────────────────────
        socket.on("chat-message", (data, sender) => {
            if (!data || typeof data !== "string") return;

            const trimmed = data.trim();
            if (!trimmed) return;

            // Server-side profanity gate
            const flagged = containsProfanity(trimmed);
            const safeData = flagged
                ? "⚠️ Message removed: inappropriate content."
                : trimmed;

            const room = getRoomOf(socket.id);
            if (!room) return;

            if (!messages[room]) messages[room] = [];
            messages[room].push({
                data: safeData,
                sender: sender || "Anonymous",
                "socket-id-sender": socket.id,
                flagged,
            });

            console.log(`[Chat] ${room} | ${sender}: ${safeData}`);

            // Broadcast to ALL members including sender (so sender sees own message)
            connections[room].forEach((memberId) => {
                io.to(memberId).emit("chat-message", safeData, sender, socket.id);
            });
        });

        // ── SPEECH / SUBTITLE ─────────────────────────────────────────────────
        socket.on("speech-text", async (data) => {
            try {
                 const room = getRoomOf(socket.id) || data.roomId;
                 if (room && connections[room]) {
                     const originalText = data.text;
                     const isFinal = data.isFinal !== false;
                     const translationCache = {};
 
                     // Track transcript in memory for summary generation (only finalized parts)
                     if (isFinal) {
                         if (!roomTranscripts[room]) roomTranscripts[room] = [];
                         roomTranscripts[room].push({
                             speaker: data.username || "Participant",
                             text: originalText,
                             timestamp: new Date()
                         });
                     }
 
                     for (const memberId of connections[room]) {
                         const targetLang = subtitleLanguages[memberId] || "none";
                         
                         let translated = originalText;
                         // Performance optimization: Only translate finalized segments to avoid rate limits
                         if (isFinal && targetLang !== "none" && targetLang !== "en") {
                             if (!translationCache[targetLang]) {
                                 translationCache[targetLang] = await translateText(originalText, targetLang);
                             }
                             translated = translationCache[targetLang];
                         }
 
                         io.to(memberId).emit("subtitle-update", {
                             original: originalText,
                             translated: targetLang === "none" ? "" : (isFinal ? translated : ""),
                             senderId: socket.id
                         });
                     }
                 }
            } catch (err) {
                console.error("[speech-text error]", err);
            }
        });

        // ── SUBTITLE LANGUAGE SELECTION ───────────────────────────────────────
        socket.on("change-subtitle-language", (langCode) => {
            subtitleLanguages[socket.id] = langCode;
            console.log(`[Subtitle Lang] Socket ${socket.id} set language to ${langCode}`);
        });

        // ── DISCONNECT ─────────────────────────────────────────────────────────
        socket.on("disconnect", () => {
            const onlineTime = Math.abs(
                (timeOnline[socket.id] || new Date()) - new Date()
            );
            console.log(
                `[-] Disconnected: ${socket.id} after ${Math.round(onlineTime / 1000)}s`
            );
            delete timeOnline[socket.id];
            delete subtitleLanguages[socket.id];

            for (const [room, members] of Object.entries(connections)) {
                const idx = members.indexOf(socket.id);
                if (idx === -1) continue;

                // Notify all remaining peers
                members.forEach((memberId) => {
                    io.to(memberId).emit("user-left", socket.id);
                });

                connections[room].splice(idx, 1);

                if (connections[room].length === 0) {
                    // Generate and save summary of the meeting when the room becomes empty
                    const transcriptsForRoom = roomTranscripts[room];
                    if (transcriptsForRoom && transcriptsForRoom.length > 0) {
                        const transcriptText = transcriptsForRoom
                            .map((line) => `${line.speaker}: ${line.text}`)
                            .join("\n");
                        
                        const meetingCode = room.split("/").pop();

                        generateSummary(transcriptText).then(async (summary) => {
                            try {
                                const meeting = await Meeting.findOne({ meetingCode }).sort({ date: -1 });
                                if (meeting) {
                                    meeting.summary = summary;
                                    await meeting.save();
                                    console.log(`[Summary] Saved meeting summary for code ${meetingCode}`);
                                }
                            } catch (dbErr) {
                                console.error("[Summary DB Save Error]", dbErr);
                            }
                        }).catch(err => {
                            console.error("[Summary Generation Error]", err);
                        });

                        delete roomTranscripts[room];
                    }

                    delete connections[room];
                    delete messages[room];
                }
                break;
            }
        });
    });

    return io;
};