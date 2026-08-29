import React, { useContext, useState, useEffect } from 'react';
import withAuth from '../utils/withAuth';
import { useNavigate } from 'react-router-dom';
import "../App.css";
import { 
    Button, 
    IconButton, 
    TextField, 
    Card, 
    CardContent, 
    Typography, 
    Grid, 
    Box, 
    InputAdornment,
    Tooltip
} from '@mui/material';
import { 
    VideoCall, 
    Keyboard, 
    Event, 
    Description, 
    Search, 
    Save, 
    AccessTime,
    Dashboard,
    Close,
    ArrowForward
} from '@mui/icons-material';
import { AuthContext } from '../contexts/AuthContext';

const generateMeetingCode = () => {
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const part = () => Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    return `${part()}-${part()}-${part()}`;
};

function HomeComponent() {
    const navigate = useNavigate();
    const [meetingCode, setMeetingCode] = useState("");
    const [title, setTitle] = useState("");
    const [dateTime, setDateTime] = useState("");
    const [successCode, setSuccessCode] = useState("");
    
    const [allMeetings, setAllMeetings] = useState([]);
    const [upcomingMeetings, setUpcomingMeetings] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedMeeting, setSelectedMeeting] = useState(null);
    const [editingSummary, setEditingSummary] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const { addToUserHistory, getHistoryOfUser, scheduleUserMeeting, updateMeetingSummary } = useContext(AuthContext);

    const loadData = async () => {
        try {
            const history = await getHistoryOfUser();
            const sortedHistory = [...history].sort((a, b) => new Date(b.date) - new Date(a.date));
            setAllMeetings(sortedHistory);

            const futureMeetings = history.filter(m => m.scheduledAt && new Date(m.scheduledAt) > new Date());
            futureMeetings.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
            setUpcomingMeetings(futureMeetings);
        } catch (err) {
            console.error("Error loading home dashboard data:", err);
        }
    };

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleJoinVideoCall = async (codeToJoin) => {
        const finalCode = codeToJoin || meetingCode;
        if (!finalCode || !finalCode.trim()) return alert("Please enter a valid meeting code");
        await addToUserHistory(finalCode.trim());
        navigate(`/${finalCode.trim()}`);
    };

    const handleInstantMeeting = async () => {
        const instantCode = generateMeetingCode();
        await addToUserHistory(instantCode);
        navigate(`/${instantCode}`);
    };

    const handleSchedule = async () => {
        if (!dateTime) return alert("Please select a date and time");
        const code = generateMeetingCode();
        try {
            await scheduleUserMeeting(code, title || "Scheduled Meeting", dateTime);
            setSuccessCode(code);
            setTitle("");
            setDateTime("");
            loadData();
            setTimeout(() => setSuccessCode(""), 8000);
        } catch (err) {
            console.error("Error scheduling:", err);
        }
    };

    const handleSelectMeeting = (meet) => {
        setSelectedMeeting(meet);
        setEditingSummary(meet.summary || "");
    };

    const handleSaveSummary = async () => {
        if (!selectedMeeting) return;
        setIsSaving(true);
        try {
            await updateMeetingSummary(selectedMeeting.meetingCode, editingSummary);
            setSelectedMeeting(prev => ({ ...prev, summary: editingSummary }));
            loadData();
        } catch (err) {
            console.error("Error saving summary:", err);
            alert("Failed to save summary.");
        } finally {
            setIsSaving(false);
        }
    };

    const stats = {
        total: allMeetings.length,
        scheduled: upcomingMeetings.length,
        summaries: allMeetings.filter(m => m.summary && m.summary.trim()).length
    };

    const filteredMeetings = allMeetings.filter(meet => {
        const matchQuery = searchQuery.toLowerCase();
        return (
            (meet.title && meet.title.toLowerCase().includes(matchQuery)) ||
            (meet.meetingCode && meet.meetingCode.toLowerCase().includes(matchQuery)) ||
            (meet.summary && meet.summary.toLowerCase().includes(matchQuery))
        );
    });

    return (
        <div style={{
            minHeight: "100vh",
            background: "linear-gradient(135deg, #050716, #091129, #050817)",
            color: "#f1f5f9",
            fontFamily: "'Outfit', 'Inter', sans-serif",
            paddingBottom: "40px"
        }}>
            {/* Navigation Bar */}
            <div className="navBar" style={{
                background: "rgba(6, 9, 26, 0.75)",
                backdropFilter: "blur(16px)",
                borderBottom: "1px solid rgba(0, 242, 254, 0.15)",
                position: "sticky",
                top: 0,
                zIndex: 100
            }}>
                <div style={{ display: "flex", alignItems: "center", cursor: "pointer" }} onClick={() => navigate("/home")}>
                    <Dashboard sx={{ color: "#00f2fe", mr: 1, fontSize: "28px" }} />
                    <h2 style={{
                        margin: 0,
                        background: "linear-gradient(90deg, #00f2fe, #4facfe)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        fontWeight: "800",
                        letterSpacing: "0.5px"
                    }}>ConnectLive</h2>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
                    <p style={{ cursor: "pointer", fontWeight: "bold", color: "#00f2fe", margin: 0 }} onClick={() => navigate("/home")}>
                        Dashboard
                    </p>
                    <p style={{ cursor: "pointer", margin: 0, color: "#94a3b8", transition: "color 0.2s" }} onMouseEnter={(e) => e.target.style.color = '#00f2fe'} onMouseLeave={(e) => e.target.style.color = '#94a3b8'} onClick={() => navigate("/history")}>
                        History
                    </p>
                    <Button onClick={() => {
                        localStorage.removeItem("token");
                        navigate("/auth");
                    }} variant="text" size="small" sx={{
                        color: "#94a3b8",
                        textTransform: "none",
                        fontWeight: "600",
                        '&:hover': {
                            color: "#00f2fe"
                        }
                    }}>
                        Sign In / Login
                    </Button>
                    <Button onClick={() => {
                        localStorage.removeItem("token");
                        navigate("/auth");
                    }} variant="outlined" size="small" sx={{
                        color: "#00f2fe",
                        borderColor: "rgba(0, 242, 254, 0.3)",
                        textTransform: "none",
                        fontWeight: "bold",
                        '&:hover': {
                            borderColor: "#00f2fe",
                            backgroundColor: "rgba(0, 242, 254, 0.05)"
                        }
                    }}>
                        Logout
                    </Button>
                </div>
            </div>

            {/* Dashboard Container */}
            <Box sx={{ maxWidth: "1350px", mx: "auto", px: { xs: 2, md: 4 }, mt: 4 }}>
                
                {/* Greeting & Quick Stats */}
                <Grid container spacing={3} sx={{ mb: 4 }}>
                    <Grid item xs={12} md={6}>
                        <div style={{
                            padding: "30px",
                            background: "linear-gradient(135deg, rgba(0, 242, 254, 0.12), rgba(79, 172, 254, 0.03))",
                            borderRadius: "24px",
                            border: "1px solid rgba(0, 242, 254, 0.2)",
                            height: "100%",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "center"
                        }}>
                            <Typography variant="h4" sx={{ fontWeight: "800", mb: 1, letterSpacing: "-0.5px" }}>
                                Welcome to <span style={{ color: "#00f2fe" }}>ConnectLive</span> Dashboard
                            </Typography>
                            <Typography variant="body1" sx={{ color: "#94a3b8", lineHeight: 1.6 }}>
                                Schedule meetings, manage past highlights, and review AI summaries in one elegant interface.
                            </Typography>
                        </div>
                    </Grid>

                    {/* Stats Metrics Cards */}
                    <Grid item xs={12} md={6}>
                        <Grid container spacing={2} sx={{ height: "100%" }}>
                            {[
                                { label: "Total Meetings", value: stats.total, color: "#00f2fe" },
                                { label: "Upcoming Meetings", value: stats.scheduled, color: "#38bdf8" },
                                { label: "Saved Summaries", value: stats.summaries, color: "#22d3ee" }
                            ].map((stat, idx) => (
                                <Grid item xs={4} key={idx} sx={{ height: "100%" }}>
                                    <div style={{
                                        background: "rgba(13, 20, 47, 0.5)",
                                        backdropFilter: "blur(12px)",
                                        border: "1px solid rgba(0, 242, 254, 0.08)",
                                        borderRadius: "20px",
                                        padding: "24px 16px",
                                        textAlign: "center",
                                        height: "100%",
                                        display: "flex",
                                        flexDirection: "column",
                                        justifyContent: "center",
                                        alignItems: "center"
                                    }}>
                                        <Typography variant="h3" sx={{ fontWeight: "900", color: stat.color, mb: 1 }}>
                                            {stat.value}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: "#94a3b8", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                            {stat.label}
                                        </Typography>
                                    </div>
                                </Grid>
                            ))}
                        </Grid>
                    </Grid>
                </Grid>

                {/* Dashboard Grid */}
                <Grid container spacing={4}>
                    
                    {/* Main Left Side Area */}
                    <Grid item xs={12} lg={8}>
                        
                        {/* Instant Call / Join meeting */}
                        <Card sx={{
                            background: "rgba(13, 20, 47, 0.4)",
                            backdropFilter: "blur(16px)",
                            border: "1px solid rgba(0, 242, 254, 0.08)",
                            borderRadius: "24px",
                            color: "white",
                            mb: 4
                        }}>
                            <CardContent sx={{ p: 4 }}>
                                <Typography variant="h5" sx={{ fontWeight: "700", mb: 3 }}>
                                    Start or Join a Video Call
                                </Typography>
                                <Grid container spacing={3} alignItems="center">
                                    <Grid item xs={12} md={5}>
                                        <Button
                                            fullWidth
                                            variant="contained"
                                            onClick={handleInstantMeeting}
                                            startIcon={<VideoCall />}
                                            sx={{
                                                background: "linear-gradient(90deg, #00f2fe, #4facfe)",
                                                border: "none",
                                                py: 1.8,
                                                borderRadius: "14px",
                                                fontWeight: "bold",
                                                fontSize: "15px",
                                                textTransform: "none",
                                                boxShadow: "0 10px 20px -10px rgba(0, 242, 254, 0.4)",
                                                transition: "transform 0.2s, box-shadow 0.2s",
                                                color: "#020617",
                                                '&:hover': {
                                                    transform: "translateY(-2px)",
                                                    background: "linear-gradient(90deg, #38bdf8, #0ea5e9)",
                                                    boxShadow: "0 15px 25px -8px rgba(0, 242, 254, 0.5)"
                                                }
                                            }}
                                        >
                                            Start Instant Call
                                        </Button>
                                    </Grid>
                                    <Grid item xs={12} md={2} style={{ textAlign: "center", color: "#64748b", fontWeight: "bold" }}>
                                        OR
                                    </Grid>
                                    <Grid item xs={12} md={5}>
                                        <div style={{ display: "flex", gap: "10px" }}>
                                            <TextField
                                                fullWidth
                                                placeholder="Enter meeting code"
                                                variant="outlined"
                                                size="medium"
                                                value={meetingCode}
                                                onChange={e => setMeetingCode(e.target.value)}
                                                onKeyDown={e => e.key === 'Enter' && handleJoinVideoCall()}
                                                InputProps={{
                                                    startAdornment: (
                                                        <InputAdornment position="start">
                                                            <Keyboard sx={{ color: "#00f2fe" }} />
                                                        </InputAdornment>
                                                    ),
                                                }}
                                                sx={{
                                                    input: { color: "white", py: 1.8 },
                                                    "& .MuiOutlinedInput-root": {
                                                        borderRadius: "14px",
                                                        backgroundColor: "rgba(6, 9, 26, 0.4)",
                                                        "& fieldset": { borderColor: "rgba(0, 242, 254, 0.15)" },
                                                        "&:hover fieldset": { borderColor: "rgba(0, 242, 254, 0.3)" },
                                                        "&.Mui-focused fieldset": { borderColor: "#00f2fe" }
                                                    }
                                                }}
                                            />
                                            <Button 
                                                variant="contained" 
                                                onClick={() => handleJoinVideoCall()}
                                                sx={{
                                                    background: "rgba(0, 242, 254, 0.1)",
                                                    color: "#00f2fe",
                                                    px: 3,
                                                    borderRadius: "14px",
                                                    textTransform: "none",
                                                    fontWeight: "bold",
                                                    border: "1px solid rgba(0, 242, 254, 0.2)",
                                                    '&:hover': {
                                                        background: "rgba(0, 242, 254, 0.2)",
                                                        borderColor: "#00f2fe"
                                                    }
                                                }}
                                            >
                                                Join
                                            </Button>
                                        </div>
                                    </Grid>
                                </Grid>
                            </CardContent>
                        </Card>

                        {/* Summary & History Section */}
                        <Card sx={{
                            background: "rgba(13, 20, 47, 0.4)",
                            backdropFilter: "blur(16px)",
                            border: "1px solid rgba(0, 242, 254, 0.08)",
                            borderRadius: "24px",
                            color: "white",
                            minHeight: "450px"
                        }}>
                            <CardContent sx={{ p: 4 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px", flexWrap: "wrap", gap: "15px" }}>
                                    <div>
                                        <Typography variant="h5" sx={{ fontWeight: "700" }}>
                                            Meeting Summaries & History
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: "#94a3b8", mt: 0.5 }}>
                                            Select any meeting to review transcripts, summary logs, and meeting details.
                                        </Typography>
                                    </div>
                                    <TextField
                                        placeholder="Search by code or topic"
                                        size="small"
                                        value={searchQuery}
                                        onChange={e => setSearchQuery(e.target.value)}
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <Search sx={{ color: "#00f2fe", fontSize: "20px" }} />
                                                </InputAdornment>
                                            ),
                                        }}
                                        sx={{
                                            width: "250px",
                                            input: { color: "white", py: 1 },
                                            "& .MuiOutlinedInput-root": {
                                                borderRadius: "10px",
                                                backgroundColor: "rgba(6, 9, 26, 0.3)",
                                                "& fieldset": { borderColor: "rgba(0, 242, 254, 0.12)" },
                                                "&:hover fieldset": { borderColor: "rgba(0, 242, 254, 0.25)" },
                                                "&.Mui-focused fieldset": { borderColor: "#00f2fe" }
                                            }
                                        }}
                                    />
                                </div>

                                <Grid container spacing={3}>
                                    {/* Left list of past meetings */}
                                    <Grid item xs={12} md={selectedMeeting ? 5 : 12}>
                                        <div style={{
                                            maxHeight: "380px",
                                            overflowY: "auto",
                                            paddingRight: "8px",
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "12px"
                                        }}>
                                            {filteredMeetings.length === 0 ? (
                                                <div style={{ textAlign: "center", padding: "40px 0", color: "#64748b" }}>
                                                    No meetings found
                                                </div>
                                            ) : (
                                                filteredMeetings.map((meet, index) => {
                                                    const isSelected = selectedMeeting && selectedMeeting._id === meet._id;
                                                    return (
                                                        <div 
                                                            key={index} 
                                                            onClick={() => handleSelectMeeting(meet)}
                                                            style={{
                                                                padding: "16px",
                                                                background: isSelected 
                                                                    ? "rgba(0, 242, 254, 0.1)" 
                                                                    : "rgba(255, 255, 255, 0.02)",
                                                                borderRadius: "16px",
                                                                border: isSelected 
                                                                    ? "1px solid rgba(0, 242, 254, 0.3)" 
                                                                    : "1px solid rgba(255, 255, 255, 0.04)",
                                                                cursor: "pointer",
                                                                transition: "all 0.2s ease",
                                                                display: "flex",
                                                                justifyContent: "space-between",
                                                                alignItems: "center"
                                                            }}
                                                            className="meetingItem"
                                                        >
                                                            <div style={{ minWidth: 0, flex: 1, paddingRight: "10px" }}>
                                                                <div style={{ 
                                                                    fontWeight: "700", 
                                                                    color: isSelected ? "#00f2fe" : "white",
                                                                    whiteSpace: "nowrap",
                                                                    overflow: "hidden",
                                                                    textOverflow: "ellipsis"
                                                                }}>
                                                                    {meet.title || "Meeting Session"}
                                                                </div>
                                                                <div style={{ display: "flex", gap: "12px", fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                                                                    <span>Code: <strong style={{ color: "#94a3b8" }}>{meet.meetingCode}</strong></span>
                                                                    <span>•</span>
                                                                    <span>{new Date(meet.date).toLocaleDateString()}</span>
                                                                </div>
                                                            </div>
                                                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                                                {meet.summary && (
                                                                    <Tooltip title="Summary logs available">
                                                                        <Description sx={{ color: "#00f2fe", fontSize: "18px" }} />
                                                                    </Tooltip>
                                                                )}
                                                                <ArrowForward sx={{ fontSize: "16px", color: isSelected ? "#00f2fe" : "#475569" }} />
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </Grid>

                                    {/* Right Detail Card for Selected Meeting */}
                                    {selectedMeeting && (
                                        <Grid item xs={12} md={7}>
                                            <div style={{
                                                background: "rgba(6, 9, 26, 0.4)",
                                                border: "1px solid rgba(0, 242, 254, 0.12)",
                                                borderRadius: "18px",
                                                padding: "20px",
                                                position: "relative",
                                                height: "100%",
                                                display: "flex",
                                                flexDirection: "column"
                                            }}>
                                                <IconButton 
                                                    onClick={() => setSelectedMeeting(null)}
                                                    sx={{ position: "absolute", top: "12px", right: "12px", color: "#64748b" }}
                                                    size="small"
                                                >
                                                    <Close />
                                                </IconButton>

                                                <Typography variant="h6" sx={{ fontWeight: "700", pr: 4, color: "#00f2fe" }}>
                                                    {selectedMeeting.title || "Meeting Details"}
                                                </Typography>
                                                
                                                <div style={{ display: "flex", gap: "15px", fontSize: "13px", color: "#94a3b8", margin: "10px 0 20px 0" }}>
                                                    <span>Code: <strong style={{ color: "white" }}>{selectedMeeting.meetingCode}</strong></span>
                                                    <span>|</span>
                                                    <span>Date: {new Date(selectedMeeting.date).toLocaleString()}</span>
                                                </div>

                                                <Typography variant="body2" sx={{ fontWeight: "600", color: "#cbd5e1", mb: 1, display: "flex", alignItems: "center", gap: "6px" }}>
                                                    <Description sx={{ fontSize: "18px", color: "#00f2fe" }} />
                                                    Summary & Action Items
                                                </Typography>

                                                <textarea
                                                    value={editingSummary}
                                                    onChange={e => setEditingSummary(e.target.value)}
                                                    placeholder="Type or edit meeting summary, key points, and action items here..."
                                                    style={{
                                                        flex: 1,
                                                        minHeight: "150px",
                                                        background: "rgba(6, 9, 26, 0.6)",
                                                        border: "1px solid rgba(0,242,254,0.15)",
                                                        borderRadius: "12px",
                                                        padding: "12px",
                                                        color: "white",
                                                        fontFamily: "inherit",
                                                        fontSize: "14px",
                                                        lineHeight: 1.5,
                                                        resize: "none",
                                                        outline: "none"
                                                    }}
                                                />

                                                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "15px", alignItems: "center" }}>
                                                    <Button
                                                        variant="outlined"
                                                        size="small"
                                                        onClick={() => handleJoinVideoCall(selectedMeeting.meetingCode)}
                                                        sx={{ color: "#00f2fe", borderColor: "rgba(0, 242, 254, 0.3)", textTransform: "none", fontWeight: "bold" }}
                                                    >
                                                        Rejoin Call
                                                    </Button>
                                                    <Button
                                                        variant="contained"
                                                        size="small"
                                                        onClick={handleSaveSummary}
                                                        disabled={isSaving}
                                                        startIcon={<Save />}
                                                        sx={{
                                                            background: "linear-gradient(90deg, #00f2fe, #4facfe)",
                                                            fontWeight: "bold",
                                                            textTransform: "none",
                                                            color: "#020617",
                                                            px: 3,
                                                            '&:hover': {
                                                                background: "linear-gradient(90deg, #38bdf8, #0ea5e9)"
                                                            }
                                                        }}
                                                    >
                                                        {isSaving ? "Saving..." : "Save Summary"}
                                                    </Button>
                                                </div>
                                            </div>
                                        </Grid>
                                    )}
                                </Grid>
                            </CardContent>
                        </Card>
                    </Grid>
                    
                    {/* Sidebar Area */}
                    <Grid item xs={12} lg={4}>
                        
                        {/* Scheduling Card */}
                        <Card sx={{
                            background: "rgba(13, 20, 47, 0.4)",
                            backdropFilter: "blur(16px)",
                            border: "1px solid rgba(0, 242, 254, 0.08)",
                            borderRadius: "24px",
                            color: "white",
                            mb: 4
                        }}>
                            <CardContent sx={{ p: 4 }}>
                                <Typography variant="h6" sx={{ fontWeight: "700", mb: 0.5, display: "flex", alignItems: "center", gap: "8px" }}>
                                    <Event sx={{ color: "#00f2fe" }} />
                                    Schedule Future Meeting
                                </Typography>
                                <Typography variant="body2" sx={{ color: "#94a3b8", mb: 3 }}>
                                    Create a meeting code and agenda for a future date.
                                </Typography>

                                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                    <TextField
                                        label="Meeting Agenda / Title"
                                        variant="outlined"
                                        size="small"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        sx={{ 
                                            input: { color: "white" }, 
                                            label: { color: "#94a3b8" },
                                            "& .MuiOutlinedInput-root": {
                                                borderRadius: "10px",
                                                "& fieldset": { borderColor: "rgba(0, 242, 254, 0.15)" },
                                                "&:hover fieldset": { borderColor: "rgba(0, 242, 254, 0.3)" },
                                            }
                                        }}
                                    />
                                    <TextField
                                        type="datetime-local"
                                        variant="outlined"
                                        size="small"
                                        value={dateTime}
                                        onChange={(e) => setDateTime(e.target.value)}
                                        sx={{ 
                                            input: { color: "white" },
                                            "& .MuiOutlinedInput-root": {
                                                borderRadius: "10px",
                                                "& fieldset": { borderColor: "rgba(0, 242, 254, 0.15)" },
                                                "&:hover fieldset": { borderColor: "rgba(0, 242, 254, 0.3)" },
                                            }
                                        }}
                                        InputLabelProps={{ shrink: true }}
                                    />
                                    <Button 
                                        onClick={handleSchedule} 
                                        variant="contained" 
                                        sx={{ 
                                            background: "linear-gradient(90deg, #00f2fe, #4facfe)",
                                            py: 1.2,
                                            borderRadius: "10px",
                                            fontWeight: "bold",
                                            textTransform: "none",
                                            color: "#020617",
                                            '&:hover': {
                                                background: "linear-gradient(90deg, #38bdf8, #0ea5e9)"
                                            }
                                        }}
                                    >
                                        Schedule
                                    </Button>
                                </div>

                                {successCode && (
                                    <div style={{
                                        marginTop: "20px",
                                        padding: "12px",
                                        background: "rgba(0, 242, 254, 0.08)",
                                        border: "1px solid rgba(0, 242, 254, 0.2)",
                                        borderRadius: "10px",
                                        color: "#00f2fe",
                                        fontSize: "14px"
                                    }}>
                                        Scheduled! Code: <strong style={{ color: "white" }}>{successCode}</strong>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Upcoming Meetings List */}
                        <Card sx={{
                            background: "rgba(13, 20, 47, 0.4)",
                            backdropFilter: "blur(16px)",
                            border: "1px solid rgba(0, 242, 254, 0.08)",
                            borderRadius: "24px",
                            color: "white"
                        }}>
                            <CardContent sx={{ p: 4 }}>
                                <Typography variant="h6" sx={{ fontWeight: "700", mb: 0.5, display: "flex", alignItems: "center", gap: "8px" }}>
                                    <AccessTime sx={{ color: "#00f2fe" }} />
                                    Upcoming Meetings
                                </Typography>
                                <Typography variant="body2" sx={{ color: "#94a3b8", mb: 3 }}>
                                    Meetings scheduled to start soon.
                                </Typography>

                                <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxHeight: "350px", overflowY: "auto" }}>
                                    {upcomingMeetings.length === 0 ? (
                                        <div style={{ textAlign: "center", padding: "20px 0", color: "#64748b", fontSize: "14px" }}>
                                            No upcoming scheduled meetings
                                        </div>
                                    ) : (
                                        upcomingMeetings.map((meet, index) => (
                                            <div key={index} style={{
                                                padding: "14px",
                                                background: "rgba(255, 255, 255, 0.02)",
                                                borderRadius: "14px",
                                                border: "1px solid rgba(0, 242, 254, 0.1)",
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center"
                                            }}>
                                                <div style={{ minWidth: 0, flex: 1, paddingRight: "8px" }}>
                                                    <div style={{ 
                                                        fontWeight: "bold", 
                                                        whiteSpace: "nowrap", 
                                                        overflow: "hidden", 
                                                        textOverflow: "ellipsis",
                                                        fontSize: "14px"
                                                    }}>
                                                        {meet.title}
                                                    </div>
                                                    <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "3px" }}>
                                                        {new Date(meet.scheduledAt).toLocaleString()}
                                                    </div>
                                                    <div style={{ fontSize: "11px", color: "#00f2fe", marginTop: "2px" }}>
                                                        Code: {meet.meetingCode}
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="outlined"
                                                    size="small"
                                                    onClick={() => handleJoinVideoCall(meet.meetingCode)}
                                                    sx={{
                                                        color: "#00f2fe",
                                                        borderColor: "rgba(0, 242, 254, 0.3)",
                                                        textTransform: "none",
                                                        fontWeight: "bold",
                                                        '&:hover': {
                                                            borderColor: "#00f2fe",
                                                            background: "rgba(0, 242, 254, 0.05)"
                                                        }
                                                    }}
                                                >
                                                    Join
                                                </Button>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            </Box>
        </div>
    );
}

export default withAuth(HomeComponent);