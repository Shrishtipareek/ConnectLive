import React, { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom';
import Card from '@mui/material/Card';
import Box from '@mui/material/Box';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import HomeIcon from '@mui/icons-material/Home';

import { IconButton } from '@mui/material';
export default function History() {


    const { getHistoryOfUser } = useContext(AuthContext);

    const [meetings, setMeetings] = useState([])


    const routeTo = useNavigate();

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const history = await getHistoryOfUser();
                setMeetings(history);
            } catch {
                // IMPLEMENT SNACKBAR
            }
        }

        fetchHistory();
    }, [])

    let formatDate = (dateString) => {

        const date = new Date(dateString);
        const day = date.getDate().toString().padStart(2, "0");
        const month = (date.getMonth() + 1).toString().padStart(2, "0")
        const year = date.getFullYear();

        return `${day}/${month}/${year}`

    }

    return (
        <div style={{
            minHeight: "100vh",
            background: "linear-gradient(135deg, #050716, #091129, #050817)",
            color: "#f1f5f9",
            fontFamily: "'Outfit', 'Inter', sans-serif",
            paddingBottom: "40px"
        }}>
            <div className="navBar" style={{
                background: "rgba(6, 9, 26, 0.75)",
                backdropFilter: "blur(16px)",
                borderBottom: "1px solid rgba(0, 242, 254, 0.15)",
                marginBottom: "30px"
            }}>
                <div style={{ display: "flex", alignItems: "center", cursor: "pointer" }} onClick={() => routeTo("/home")}>
                    <h2>ConnectLive</h2>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
                    <p style={{ cursor: "pointer", margin: 0, color: "#94a3b8", transition: "color 0.2s" }} onMouseEnter={(e) => e.target.style.color = '#00f2fe'} onMouseLeave={(e) => e.target.style.color = '#94a3b8'} onClick={() => routeTo("/home")}>
                        Dashboard
                    </p>
                    <p style={{ cursor: "pointer", fontWeight: "bold", color: "#00f2fe", margin: 0 }} onClick={() => routeTo("/history")}>
                        History
                    </p>
                    <Button onClick={() => {
                        localStorage.removeItem("token");
                        routeTo("/auth");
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
                        routeTo("/auth");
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
            {
                (meetings.length !== 0) ? meetings.map((e, i) => {
                    return (
                        <Card key={i} variant="outlined" sx={{ 
                            mb: 2, 
                            maxWidth: 600, 
                            mx: "auto", 
                            borderRadius: "16px", 
                            background: "rgba(13, 20, 47, 0.4)",
                            border: "1px solid rgba(0, 242, 254, 0.08)",
                            color: "white",
                            boxShadow: "0 4px 6px -1px rgba(0,0,0,0.3)"
                        }}>
                            <CardContent>
                                {e.title && (
                                    <Typography variant="h6" component="div" sx={{ color: "#00f2fe", fontWeight: "bold", mb: 1 }}>
                                        {e.title}
                                    </Typography>
                                )}
                                <Typography sx={{ fontSize: 14, color: "#94a3b8" }} gutterBottom>
                                    Code: <strong style={{ color: "white" }}>{e.meetingCode}</strong>
                                </Typography>

                                <Typography sx={{ mb: 1.5, color: "#94a3b8", fontSize: 13 }}>
                                    Date: {formatDate(e.date)}
                                </Typography>

                                {e.summary && (
                                    <details style={{ marginTop: "12px", borderTop: "1px solid rgba(0, 242, 254, 0.15)", paddingTop: "12px" }}>
                                        <summary style={{ cursor: "pointer", fontWeight: "bold", color: "#00f2fe", outline: "none", fontSize: "14px" }}>
                                            View Meeting Summary & Notes
                                        </summary>
                                        <div style={{ marginTop: "8px", whiteSpace: "pre-line", fontSize: "13px", color: "#cbd5e1", lineHeight: "1.5" }}>
                                            {e.summary}
                                        </div>
                                    </details>
                                )}
                            </CardContent>
                        </Card>
                    )
                }) : <div style={{ textAlign: "center", color: "#71717a", marginTop: "40px" }}>No past meetings recorded</div>
            }

        </div>
    )
}
