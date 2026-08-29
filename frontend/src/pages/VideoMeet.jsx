import React, { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import { Badge, IconButton, TextField, MenuItem } from "@mui/material";
import { Button } from "@mui/material";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import styles from "../styles/videoComponent.module.css";
import CallEndIcon from "@mui/icons-material/CallEnd";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import ScreenShareIcon from "@mui/icons-material/ScreenShare";
import StopScreenShareIcon from "@mui/icons-material/StopScreenShare";
import ChatIcon from "@mui/icons-material/Chat";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import StopIcon from "@mui/icons-material/Stop";
import server from "../environment";

const server_url = server;

// ─── Peer connections registry (outside component to avoid re-render resets) ──
var connections = {};

const peerConfigConnections = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
    ],
};

export default function VideoMeetComponent() {
    const socketRef    = useRef();
    const socketIdRef  = useRef();
    const localVideoRef = useRef();

    const [videoAvailable, setVideoAvailable] = useState(true);
    const [audioAvailable, setAudioAvailable] = useState(true);

    // video/audio enabled toggles
    const [video, setVideo] = useState(false);
    const [audio, setAudio] = useState(false);
    const [screen, setScreen] = useState(false);

    const [screenAvailable, setScreenAvailable] = useState(false);
    const [showModal, setModal] = useState(true);

    const [messages, setMessages]       = useState([]);
    const [message, setMessage]         = useState("");
    const [newMessages, setNewMessages] = useState(0);

    const [askForUsername, setAskForUsername] = useState(true);
    const [username, setUsername]             = useState("");

    const videoRef = useRef([]);
    const [videos, setVideos] = useState([]);

    const [subtitle, setSubtitle] = useState({ original: "", translated: "" });
    const [subtitleLanguage, setSubtitleLanguage] = useState("none");

    const [isRecording, setIsRecording] = useState(false);
    const mediaRecorderRef = useRef(null);
    const recordedChunksRef = useRef([]);
    const recordingStreamRef = useRef(null);

    // FIX: Cached dummy tracks — created once, reused to prevent AudioContext/canvas leaks
    const cachedSilenceTrack = useRef(null);
    const cachedBlackTrack = useRef(null);

    // FIX: Debounce timer for ontrack events (batch audio+video into one state update)
    const trackDebounceTimers = useRef({});

    // Emit subtitle language preference when it changes
    useEffect(() => {
        if (socketRef.current) {
            socketRef.current.emit("change-subtitle-language", subtitleLanguage);
        }
    }, [subtitleLanguage]);

    // ── 1. On mount: get permissions & preview local stream ──────────────────
    useEffect(() => {
        getPermissions();
    }, []);

    const getPermissions = async () => {
        try {
            // FIX: single getUserMedia call — avoids opening two streams
            const stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true,
            });

            setVideoAvailable(true);
            setAudioAvailable(true);

            window.localStream = stream;
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }

            setScreenAvailable(!!navigator.mediaDevices.getDisplayMedia);
        } catch (err) {
            console.warn("Permission error:", err);
            // Try audio-only fallback
            try {
                const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                setAudioAvailable(true);
                setVideoAvailable(false);
                window.localStream = audioStream;
            } catch {
                setVideoAvailable(false);
                setAudioAvailable(false);
            }
        }
    };

    // ── 2. Re-negotiate whenever video/audio toggle changes ──────────────────
    useEffect(() => {
        if (video !== false || audio !== false) {
            getUserMedia();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [video, audio]);

    // ── 3. getUserMedia with current toggle state ─────────────────────────────
    const getUserMedia = () => {
        if ((video && videoAvailable) || (audio && audioAvailable)) {
            navigator.mediaDevices
                .getUserMedia({ video: video && videoAvailable, audio: audio && audioAvailable })
                .then(getUserMediaSuccess)
                .catch((e) => console.error("getUserMedia error:", e));
        } else {
            stopLocalStream();
        }
    };

    // FIX: use replaceTrack() to swap tracks without stacking duplicates
    const getUserMediaSuccess = (stream) => {
        stopLocalStream();
        window.localStream = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        for (let id in connections) {
            if (id === socketIdRef.current) continue;

            // FIX: replaceTrack on existing senders, only addTrack if no sender exists yet
            const senders = connections[id].getSenders();
            stream.getTracks().forEach((track) => {
                const sender = senders.find(s => s.track?.kind === track.kind);
                if (sender) {
                    sender.replaceTrack(track);
                } else {
                    try { connections[id].addTrack(track, stream); } catch (e) {}
                }
            });

            connections[id]
                .createOffer()
                .then((desc) => connections[id].setLocalDescription(desc))
                .then(() => {
                    socketRef.current.emit(
                        "signal",
                        id,
                        JSON.stringify({ sdp: connections[id].localDescription })
                    );
                })
                .catch((e) => console.error("createOffer error:", e));
        }

        stream.getTracks().forEach((track) => {
            track.onended = () => {
                setVideo(false);
                setAudio(false);
                replaceWithBlackSilence();
            };
        });
    };

    const stopLocalStream = () => {
        try {
            window.localStream?.getTracks().forEach((t) => t.stop());
        } catch {}
    };

    const replaceWithBlackSilence = () => {
        stopLocalStream();
        const bs = new MediaStream([black(), silence()]);
        window.localStream = bs;
        if (localVideoRef.current) localVideoRef.current.srcObject = bs;

        for (let id in connections) {
            // FIX: replaceTrack instead of addTrack to prevent track stacking
            const senders = connections[id].getSenders();
            bs.getTracks().forEach((track) => {
                const sender = senders.find(s => s.track?.kind === track.kind);
                if (sender) {
                    sender.replaceTrack(track);
                } else {
                    try { connections[id].addTrack(track, bs); } catch {}
                }
            });
            connections[id]
                .createOffer()
                .then((desc) => connections[id].setLocalDescription(desc))
                .then(() => {
                    socketRef.current.emit(
                        "signal",
                        id,
                        JSON.stringify({ sdp: connections[id].localDescription })
                    );
                })
                .catch(() => {});
        }
    };

    // ── 4. Screen share ───────────────────────────────────────────────────────
    useEffect(() => {
        if (screen) getDisplayMedia();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [screen]);

    const getDisplayMedia = () => {
        if (!navigator.mediaDevices.getDisplayMedia) return;
        navigator.mediaDevices
            .getDisplayMedia({ video: true, audio: true })
            .then(getDisplayMediaSuccess)
            .catch((e) => { console.warn("Screen share cancelled:", e); setScreen(false); });
    };

    const getDisplayMediaSuccess = (stream) => {
        stopLocalStream();
        window.localStream = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        for (let id in connections) {
            if (id === socketIdRef.current) continue;
            // FIX: replaceTrack instead of addTrack for screen share
            const senders = connections[id].getSenders();
            stream.getTracks().forEach((track) => {
                const sender = senders.find(s => s.track?.kind === track.kind);
                if (sender) {
                    sender.replaceTrack(track);
                } else {
                    try { connections[id].addTrack(track, stream); } catch {}
                }
            });
            connections[id]
                .createOffer()
                .then((desc) => connections[id].setLocalDescription(desc))
                .then(() => {
                    socketRef.current.emit(
                        "signal",
                        id,
                        JSON.stringify({ sdp: connections[id].localDescription })
                    );
                })
                .catch(() => {});
        }

        stream.getTracks().forEach((track) => {
            track.onended = () => {
                setScreen(false);
                getUserMedia();
            };
        });
    };

    // ── 5. WebRTC signalling ──────────────────────────────────────────────────
    const gotMessageFromServer = (fromId, message) => {
        const signal = JSON.parse(message);
        if (fromId === socketIdRef.current) return;

        if (signal.sdp) {
            connections[fromId]
                .setRemoteDescription(new RTCSessionDescription(signal.sdp))
                .then(() => {
                    if (signal.sdp.type === "offer") {
                        connections[fromId]
                            .createAnswer()
                            .then((desc) => connections[fromId].setLocalDescription(desc))
                            .then(() => {
                                socketRef.current.emit(
                                    "signal",
                                    fromId,
                                    JSON.stringify({ sdp: connections[fromId].localDescription })
                                );
                            })
                            .catch((e) => console.error("createAnswer error:", e));
                    }
                })
                .catch((e) => console.error("setRemoteDescription error:", e));
        }

        if (signal.ice) {
            connections[fromId]
                .addIceCandidate(new RTCIceCandidate(signal.ice))
                .catch((e) => console.error("addIceCandidate error:", e));
        }
    };

    // ── 6. Socket.IO connection ───────────────────────────────────────────────
    const connectToSocketServer = () => {
        socketRef.current = io.connect(server_url, { secure: false });
        socketRef.current.on("signal", gotMessageFromServer);

        socketRef.current.on("connect", () => {
            socketIdRef.current = socketRef.current.id;
            socketRef.current.emit("join-call", window.location.href);
            socketRef.current.emit("change-subtitle-language", subtitleLanguage);

            // Start speech recognition
            startSpeechRecognition();

            // FIX: argument order matches server emit (data, sender, socketIdSender)
            socketRef.current.on("chat-message", addMessage);

            socketRef.current.on("subtitle-update", (data) => {
                setSubtitle(data);
            });

            socketRef.current.on("user-left", (id) => {
                setVideos((prev) => prev.filter((v) => v.socketId !== id));
                delete connections[id];
            });

            // FIX: "user-joined" → build one RTCPeerConnection per peer in the list
            socketRef.current.on("user-joined", (id, clients) => {
                // Create connections for any peer we don't know yet
                clients.forEach((peerId) => {
                    if (peerId === socketIdRef.current) return;
                    if (connections[peerId]) return; // already created

                    connections[peerId] = new RTCPeerConnection(peerConfigConnections);

                    // ICE candidates
                    connections[peerId].onicecandidate = (event) => {
                        if (event.candidate) {
                            socketRef.current.emit(
                                "signal",
                                peerId,
                                JSON.stringify({ ice: event.candidate })
                            );
                        }
                    };

                    // FIX: use ontrack instead of deprecated onaddstream
                    const remoteStream = new MediaStream();
                    connections[peerId].ontrack = (event) => {
                        event.streams[0]?.getTracks().forEach((track) => {
                            remoteStream.addTrack(track);
                        });

                        // FIX: Debounce — batch audio+video track events into one state update
                        clearTimeout(trackDebounceTimers.current[peerId]);
                        trackDebounceTimers.current[peerId] = setTimeout(() => {
                            setVideos((prev) => {
                                const exists = prev.find((v) => v.socketId === peerId);
                                const updated = exists
                                    ? prev.map((v) =>
                                          v.socketId === peerId
                                              ? { ...v, stream: remoteStream }
                                              : v
                                      )
                                    : [
                                          ...prev,
                                          {
                                              socketId: peerId,
                                              stream: remoteStream,
                                              autoplay: true,
                                              playsinline: true,
                                          },
                                      ];
                                videoRef.current = updated;
                                return updated;
                            });
                        }, 100);
                    };

                    // FIX: addTrack instead of addStream
                    if (window.localStream) {
                        window.localStream.getTracks().forEach((track) => {
                            connections[peerId].addTrack(track, window.localStream);
                        });
                    } else {
                        const bs = new MediaStream([black(), silence()]);
                        window.localStream = bs;
                        bs.getTracks().forEach((track) => {
                            connections[peerId].addTrack(track, bs);
                        });
                    }
                });

                // If we are the newest joiner, send offers to all existing peers
                if (id === socketIdRef.current) {
                    clients.forEach((peerId) => {
                        if (peerId === socketIdRef.current) return;
                        connections[peerId]
                            ?.createOffer()
                            .then((desc) => connections[peerId].setLocalDescription(desc))
                            .then(() => {
                                socketRef.current.emit(
                                    "signal",
                                    peerId,
                                    JSON.stringify({ sdp: connections[peerId].localDescription })
                                );
                            })
                            .catch((e) => console.error("offer error:", e));
                    });
                }
            });
        });
    };

    // ── 7. Speech recognition ─────────────────────────────────────────────────
    const startSpeechRecognition = () => {
        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        const recognition = new SpeechRecognition();
        recognition.continuous     = false; // Prevent memory leak by restarting on end
        recognition.interimResults = true;

        recognition.onresult = (event) => {
            const resultIndex = event.resultIndex;
            const transcript = event.results[resultIndex][0].transcript;
            const isFinal = event.results[resultIndex].isFinal;

            socketRef.current?.emit("speech-text", {
                roomId: window.location.href,
                text: transcript,
                isFinal: isFinal,
                targetLanguage: "hi",
                username: username || "Anonymous"
            });
        };

        recognition.onerror = (e) => console.warn("Speech recognition error:", e);
        
        // FIX: Debounce restart to prevent tight CPU loop on rapid end/error cycles
        recognition.onend = () => {
            setTimeout(() => {
                try {
                    recognition.start();
                } catch (err) {
                    // Ignore if already running
                }
            }, 300);
        };

        recognition.start();
    };

    // ── 8. Black/silence helpers (FIX: cached to prevent AudioContext/canvas leaks) ──
    const silence = () => {
        if (cachedSilenceTrack.current && cachedSilenceTrack.current.readyState !== 'ended') {
            return cachedSilenceTrack.current;
        }
        const ctx        = new AudioContext();
        const oscillator = ctx.createOscillator();
        const dst        = oscillator.connect(ctx.createMediaStreamDestination());
        oscillator.start();
        ctx.resume();
        const track = Object.assign(dst.stream.getAudioTracks()[0], { enabled: false });
        cachedSilenceTrack.current = track;
        return track;
    };

    const black = ({ width = 640, height = 480 } = {}) => {
        if (cachedBlackTrack.current && cachedBlackTrack.current.readyState !== 'ended') {
            return cachedBlackTrack.current;
        }
        const canvas = Object.assign(document.createElement("canvas"), { width, height });
        canvas.getContext("2d").fillRect(0, 0, width, height);
        const track = Object.assign(canvas.captureStream().getVideoTracks()[0], { enabled: false });
        cachedBlackTrack.current = track;
        return track;
    };

    // ── 9. Chat ───────────────────────────────────────────────────────────────
    // FIX: argument order matches server: emit("chat-message", data, sender, socketId)
    const addMessage = (data, sender, socketIdSender) => {
        setMessages((prev) => [
            ...prev,
            {
                sender,
                data,
                isMine: socketIdSender === socketIdRef.current,
            },
        ]);
        if (socketIdSender !== socketIdRef.current) {
            setNewMessages((n) => n + 1);
        }
    };

    const sendMessage = () => {
        if (!socketRef.current || !message.trim()) return;
        socketRef.current.emit("chat-message", message.trim(), username || "Anonymous");
        setMessage("");
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    // ── 10. Controls ──────────────────────────────────────────────────────────
    const connect = () => {
        setAskForUsername(false);
        setVideo(videoAvailable);
        setAudio(audioAvailable);
        connectToSocketServer();
    };

    const handleVideo  = () => setVideo((v) => !v);
    const handleAudio  = () => setAudio((a) => !a);
    const handleScreen = () => setScreen((s) => !s);

    const handleEndCall = () => {
        if (isRecording) {
            stopRecording();
        }
        stopLocalStream();
        for (let id in connections) {
            connections[id].close();
        }
        connections = {};
        socketRef.current?.disconnect();
        window.location.href = "/";
    };

    const handleToggleRecording = async () => {
        if (isRecording) {
            stopRecording();
        } else {
            await startRecording();
        }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: true
            });
            
            recordingStreamRef.current = stream;
            recordedChunksRef.current = [];
            
            const options = { mimeType: "video/webm; codecs=vp9" };
            let recorder;
            try {
                recorder = new MediaRecorder(stream, options);
            } catch (e) {
                recorder = new MediaRecorder(stream);
            }
            
            mediaRecorderRef.current = recorder;
            
            recorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    recordedChunksRef.current.push(event.data);
                }
            };
            
            recorder.onstop = () => {
                const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.style.display = "none";
                a.href = url;
                const code = window.location.href.split("/").pop() || "meeting";
                a.download = `meeting-recording-${code}-${new Date().toISOString().slice(0, 10)}.webm`;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    document.body.removeChild(a);
                    window.URL.revokeObjectURL(url);
                }, 100);
                
                setIsRecording(false);
                recordingStreamRef.current?.getTracks().forEach(track => track.stop());
            };
            
            recorder.start(1000);
            setIsRecording(true);

            stream.getVideoTracks()[0].onended = () => {
                if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                    mediaRecorderRef.current.stop();
                }
            };
        } catch (err) {
            console.error("Error starting recording:", err);
            alert("Could not start recording. Please select a screen/tab and allow audio sharing.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
        }
    };

    // ─────────────────────────────────────────────────────────────────────────
    // RENDER
    // ─────────────────────────────────────────────────────────────────────────
    return (
        <>
            {/* ── LOBBY ── */}
            {askForUsername ? (
                <div
                    style={{
                        minHeight: "100vh",
                        background: "linear-gradient(135deg,#0f172a,#1e293b,#312e81)",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                    }}
                >
                    <div
                        style={{
                            width: "500px",
                            padding: "35px",
                            borderRadius: "24px",
                            background: "rgba(255,255,255,0.08)",
                            backdropFilter: "blur(20px)",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "white",
                            textAlign: "center",
                        }}
                    >
                        <h1 style={{ marginBottom: "10px", color: "#818cf8" }}>ConnectLive</h1>
                        <p style={{ color: "#cbd5e1", marginBottom: "25px" }}>Join your meeting room</p>

                        <video
                            ref={localVideoRef}
                            autoPlay
                            muted
                            style={{
                                width: "100%",
                                borderRadius: "18px",
                                marginBottom: "20px",
                                background: "#000",
                            }}
                        />

                        <TextField
                            fullWidth
                            label="Enter Your Name"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && connect()}
                            sx={{ mb: 2, input: { color: "white" }, label: { color: "#cbd5e1" } }}
                        />

                        <Button
                            fullWidth
                            variant="contained"
                            onClick={connect}
                            sx={{ py: 1.5, background: "linear-gradient(90deg,#6366f1,#8b5cf6)" }}
                        >
                            Join Meeting
                        </Button>
                    </div>
                </div>
            ) : (
                /* ── MEETING ROOM ── */
                <div className={styles.meetVideoContainer}>

                    {/* ── CHAT PANEL ── */}
                    {showModal && (
                        <div className={styles.chatRoom}>
                            <div className={styles.chatContainer}>
                                <h1 style={{ color: "#818cf8", fontSize: "1.5rem", marginBottom: "8px" }}>
                                    ConnectLive Chat
                                </h1>

                                {/* FIX: styled message bubbles — self vs remote */}
                                <div className={styles.chattingDisplay}>
                                    {messages.length === 0 ? (
                                        <p style={{ color: "#94a3b8", textAlign: "center", marginTop: "40px" }}>
                                            No messages yet. Start the conversation 🚀
                                        </p>
                                    ) : (
                                        messages.map((item, index) => (
                                            <div
                                                key={index}
                                                style={{
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    alignItems: item.isMine ? "flex-end" : "flex-start",
                                                    marginBottom: "12px",
                                                }}
                                            >
                                                {/* Sender name */}
                                                <span
                                                    style={{
                                                        fontSize: "11px",
                                                        color: "#94a3b8",
                                                        marginBottom: "3px",
                                                        paddingLeft: item.isMine ? "0" : "4px",
                                                        paddingRight: item.isMine ? "4px" : "0",
                                                    }}
                                                >
                                                    {item.isMine ? "You" : item.sender}
                                                </span>

                                                {/* Message bubble */}
                                                <div
                                                    style={{
                                                        maxWidth: "75%",
                                                        padding: "9px 14px",
                                                        borderRadius: item.isMine
                                                            ? "18px 18px 4px 18px"
                                                            : "18px 18px 18px 4px",
                                                        background: item.isMine
                                                            ? "linear-gradient(135deg,#6366f1,#8b5cf6)"
                                                            : "rgba(255,255,255,0.1)",
                                                        color: "white",
                                                        fontSize: "14px",
                                                        lineHeight: "1.4",
                                                        wordBreak: "break-word",
                                                        border: item.isMine
                                                            ? "none"
                                                            : "1px solid rgba(255,255,255,0.15)",
                                                    }}
                                                >
                                                    {item.data}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {/* Input area */}
                                <div className={styles.chattingArea}>
                                    <TextField
                                        fullWidth
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        label="Type a message..."
                                        variant="outlined"
                                        size="small"
                                        sx={{
                                            input: { color: "white" },
                                            label: { color: "#94a3b8" },
                                            "& .MuiOutlinedInput-root": {
                                                "& fieldset": { borderColor: "rgba(255,255,255,0.2)" },
                                            },
                                        }}
                                    />
                                    <Button
                                        variant="contained"
                                        onClick={sendMessage}
                                        disabled={!message.trim()}
                                        sx={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", minWidth: "70px" }}
                                    >
                                        Send
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ── CONTROL BAR ── */}
                    <div className={styles.buttonContainers}>
                        <TextField
                            select
                            value={subtitleLanguage}
                            onChange={(e) => setSubtitleLanguage(e.target.value)}
                            label="Subtitles"
                            size="small"
                            sx={{
                                width: "120px",
                                backgroundColor: "rgba(255, 255, 255, 0.08)",
                                borderRadius: "8px",
                                input: { color: "white" },
                                "& .MuiSelect-select": { 
                                    color: "white", 
                                    paddingTop: "8px", 
                                    paddingBottom: "8px" 
                                },
                                "& .MuiInputLabel-root": { color: "#cbd5e1", fontSize: "12px", transform: "translate(14px, 8px) scale(1)" },
                                "& .MuiInputLabel-shrink": { transform: "translate(14px, -6px) scale(0.75)" },
                                "& .MuiOutlinedInput-root": {
                                    "& fieldset": { borderColor: "rgba(255,255,255,0.2)" },
                                    "&:hover fieldset": { borderColor: "rgba(255,255,255,0.4)" },
                                    "&.Mui-focused fieldset": { borderColor: "#818cf8" }
                                }
                            }}
                        >
                            <MenuItem value="none">Off</MenuItem>
                            <MenuItem value="en">English</MenuItem>
                            <MenuItem value="hi">Hindi</MenuItem>
                            <MenuItem value="fr">French</MenuItem>
                            <MenuItem value="de">German</MenuItem>
                        </TextField>

                        <IconButton
                            onClick={handleVideo}
                            style={{
                                color: video ? "white" : "#f87171",
                                background: "rgba(255,255,255,0.08)",
                                backdropFilter: "blur(10px)",
                            }}
                        >
                            {video ? <VideocamIcon /> : <VideocamOffIcon />}
                        </IconButton>

                        <IconButton
                            onClick={handleEndCall}
                            style={{
                                color: "white",
                                background: "#ef4444",
                                padding: "12px",
                            }}
                        >
                            <CallEndIcon />
                        </IconButton>

                        <IconButton
                            onClick={handleAudio}
                            style={{
                                color: audio ? "white" : "#f87171",
                                background: "rgba(255,255,255,0.08)",
                                backdropFilter: "blur(10px)",
                            }}
                        >
                            {audio ? <MicIcon /> : <MicOffIcon />}
                        </IconButton>

                        <IconButton
                            onClick={handleToggleRecording}
                            style={{
                                color: isRecording ? "#ef4444" : "white",
                                background: isRecording ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.08)",
                                backdropFilter: "blur(10px)",
                            }}
                        >
                            {isRecording ? <StopIcon /> : <FiberManualRecordIcon />}
                        </IconButton>

                        {screenAvailable && (
                            <IconButton
                                onClick={handleScreen}
                                style={{
                                    color: screen ? "#34d399" : "white",
                                    background: "rgba(255,255,255,0.08)",
                                    backdropFilter: "blur(10px)",
                                }}
                            >
                                {screen ? <ScreenShareIcon /> : <StopScreenShareIcon />}
                            </IconButton>
                        )}

                        <Badge badgeContent={newMessages} max={99} color="error">
                            <IconButton
                                onClick={() => {
                                    setModal((m) => !m);
                                    setNewMessages(0);
                                }}
                                style={{
                                    color: "white",
                                    background: showModal
                                        ? "rgba(99,102,241,0.4)"
                                        : "rgba(255,255,255,0.08)",
                                    backdropFilter: "blur(10px)",
                                }}
                            >
                                <ChatIcon />
                            </IconButton>
                        </Badge>
                    </div>

                    {/* ── VIDEO AREA ── */}
                    <div
                        className={styles.mainVideoContainer}
                        style={{ width: showModal ? "calc(100% - 320px)" : "100%" }}
                    >
                        {/* Remote main video (first peer) */}
                        {/* FIX: guard srcObject to only set when stream actually changes */}
                        {videos.length > 0 && (
                            <video
                                className={styles.mainVideo}
                                ref={(ref) => {
                                    if (ref && videos[0]?.stream && ref.srcObject !== videos[0].stream) {
                                        ref.srcObject = videos[0].stream;
                                    }
                                }}
                                autoPlay
                                playsInline
                            />
                        )}

                        {/* Local (self) preview */}
                        <video
                            className={styles.meetUserVideo}
                            ref={localVideoRef}
                            autoPlay
                            muted
                            playsInline
                        />

                        {/* Subtitle overlay */}
                        {subtitleLanguage !== "none" && (subtitle.original || subtitle.translated) && (
                            <div
                                style={{
                                    position: "absolute",
                                    bottom: "120px",
                                    left: "50%",
                                    transform: "translateX(-50%)",
                                    background: "rgba(0,0,0,0.75)",
                                    color: "white",
                                    padding: "10px 20px",
                                    borderRadius: "10px",
                                    zIndex: 9999,
                                    textAlign: "center",
                                    maxWidth: "80%",
                                }}
                            >
                                {subtitle.original && <p style={{ margin: 0 }}>{subtitle.original}</p>}
                                {subtitle.translated && (
                                    <p style={{ margin: "4px 0 0", color: "#a5b4fc" }}>
                                        {subtitle.translated}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Thumbnail strip for additional peers */}
                        {videos.length > 1 && (
                            <div className={styles.thumbnailContainer}>
                                {videos.slice(1).map((v) => (
                                    <video
                                        key={v.socketId}
                                        className={styles.smallVideo}
                                        ref={(ref) => {
                                            // FIX: guard srcObject to avoid repeated assignment
                                            if (ref && v.stream && ref.srcObject !== v.stream) ref.srcObject = v.stream;
                                        }}
                                        autoPlay
                                        playsInline
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
