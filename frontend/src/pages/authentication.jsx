import * as React from 'react';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Typography from '@mui/material/Typography';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { AuthContext } from '../contexts/AuthContext';
import { Snackbar } from '@mui/material';
import { useNavigate } from 'react-router-dom';



// TODO remove, this demo shouldn't need to reset the theme.

const defaultTheme = createTheme();

export default function Authentication() {
    const navigate = useNavigate();

    React.useEffect(() => {
        if (localStorage.getItem("token")) {
            navigate("/home");
        }
    }, [navigate]);

    

    const [username, setUsername] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [name, setName] = React.useState("");
    const [error, setError] = React.useState("");
    const [message, setMessage] = React.useState("");


    const [formState, setFormState] = React.useState(0);

    const [open, setOpen] = React.useState(false)


    const { handleRegister, handleLogin } = React.useContext(AuthContext);

    let handleAuth = async () => {
        try {
            if (formState === 0) {

                let result = await handleLogin(username, password)


            }
            if (formState === 1) {
                let result = await handleRegister(name, username, password);
                console.log(result);
                setName("");
                setUsername("");
                setPassword("");
                setMessage(result);
                setOpen(true);
                setError("");
                setFormState(0);
            }
        } catch (err) {

    console.log(err);

    const message =
        err?.response?.data?.message ||
        err?.message ||
        "Something went wrong";

    setError(message);
}
    }


    return (
        <ThemeProvider theme={defaultTheme}>
            <Grid container component="main" sx={{ height: '100vh', position: 'relative' }}>
                <CssBaseline />
                <Box sx={{ position: 'absolute', top: 20, right: 20, zIndex: 10 }}>
                    <Button 
                        onClick={() => navigate("/")} 
                        variant="outlined" 
                        sx={{ 
                            color: '#00f2fe', 
                            borderColor: 'rgba(0,242,254,0.3)',
                            textTransform: 'none',
                            fontWeight: 'bold',
                            '&:hover': {
                                borderColor: '#00f2fe',
                                backgroundColor: 'rgba(0,242,254,0.05)'
                            }
                        }}
                    >
                        Back to Home
                    </Button>
                </Box>
                <Grid
                    item
                    xs={false}
                    sm={4}
                    md={7}
                    sx={{
                      backgroundImage:
'linear-gradient(rgba(15,23,42,.75),rgba(15,23,42,.75)), url(https://images.unsplash.com/photo-1516321318423-f06f85e504b3)',
                        backgroundRepeat: 'no-repeat',
                        backgroundColor: (t) =>
                            t.palette.mode === 'light' ? t.palette.grey[50] : t.palette.grey[900],
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                    }}
                />
                <Grid item xs={12} sm={8} md={5} component={Paper} elevation={6} square sx={{ backgroundColor: '#050716', color: '#f1f5f9', borderLeft: '1px solid rgba(0, 242, 254, 0.15)' }}>
                    <Box
                        sx={{
                            my: 8,
                            mx: 4,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                        }}
                    >
                        <Typography
                            variant="h4"
                            fontWeight="bold"
                            sx={{
                                background: "linear-gradient(90deg, #00f2fe, #4facfe)",
                                WebkitBackgroundClip: "text",
                                WebkitTextFillColor: "transparent",
                                mb: 1
                            }}
                        >
                            ConnectLive
                        </Typography>

                        <Typography
                            variant="body1"
                            sx={{
                                color: "#94a3b8",
                                mb: 3
                            }}
                        >
                            AI Powered Meetings & Collaboration
                        </Typography>

                        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                            <Button 
                                variant={formState === 0 ? "contained" : "outlined"} 
                                onClick={() => { setFormState(0) }}
                                sx={{
                                    borderColor: "rgba(0,242,254,0.3)",
                                    color: formState === 0 ? "#050716" : "#00f2fe",
                                    background: formState === 0 ? "linear-gradient(90deg, #00f2fe, #4facfe)" : "transparent",
                                    fontWeight: "bold",
                                    '&:hover': {
                                        background: formState === 0 ? "linear-gradient(90deg, #38bdf8, #0ea5e9)" : "rgba(0,242,254,0.05)",
                                        borderColor: "#00f2fe"
                                    }
                                }}
                            >
                                Sign In
                            </Button>
                            <Button 
                                variant={formState === 1 ? "contained" : "outlined"} 
                                onClick={() => { setFormState(1) }}
                                sx={{
                                    borderColor: "rgba(0,242,254,0.3)",
                                    color: formState === 1 ? "#050716" : "#00f2fe",
                                    background: formState === 1 ? "linear-gradient(90deg, #00f2fe, #4facfe)" : "transparent",
                                    fontWeight: "bold",
                                    '&:hover': {
                                        background: formState === 1 ? "linear-gradient(90deg, #38bdf8, #0ea5e9)" : "rgba(0,242,254,0.05)",
                                        borderColor: "#00f2fe"
                                    }
                                }}
                            >
                                Sign Up
                            </Button>
                        </div>

                        <Box component="form" noValidate sx={{ mt: 1, width: '100%' }}>
                            {formState === 1 ? (
                                <TextField
                                    margin="normal"
                                    required
                                    fullWidth
                                    id="name"
                                    label="Full Name"
                                    name="name"
                                    value={name}
                                    autoFocus
                                    onChange={(e) => setName(e.target.value)}
                                    sx={{
                                        input: { color: "white" },
                                        label: { color: "#94a3b8" },
                                        "& .MuiOutlinedInput-root": {
                                            "& fieldset": { borderColor: "rgba(0, 242, 254, 0.15)" },
                                            "&:hover fieldset": { borderColor: "rgba(0, 242, 254, 0.3)" },
                                            "&.Mui-focused fieldset": { borderColor: "#00f2fe" }
                                        }
                                    }}
                                />
                            ) : null}

                            <TextField
                                margin="normal"
                                required
                                fullWidth
                                id="username"
                                label="Username"
                                name="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                sx={{
                                    input: { color: "white" },
                                    label: { color: "#94a3b8" },
                                    "& .MuiOutlinedInput-root": {
                                        "& fieldset": { borderColor: "rgba(0, 242, 254, 0.15)" },
                                        "&:hover fieldset": { borderColor: "rgba(0, 242, 254, 0.3)" },
                                        "&.Mui-focused fieldset": { borderColor: "#00f2fe" }
                                    }
                                }}
                            />
                            <TextField
                                margin="normal"
                                required
                                fullWidth
                                name="password"
                                label="Password"
                                value={password}
                                type="password"
                                onChange={(e) => setPassword(e.target.value)}
                                id="password"
                                sx={{
                                    input: { color: "white" },
                                    label: { color: "#94a3b8" },
                                    "& .MuiOutlinedInput-root": {
                                        "& fieldset": { borderColor: "rgba(0, 242, 254, 0.15)" },
                                        "&:hover fieldset": { borderColor: "rgba(0, 242, 254, 0.3)" },
                                        "&.Mui-focused fieldset": { borderColor: "#00f2fe" }
                                    }
                                }}
                            />

                            <p style={{ color: "#ef4444" }}>{error}</p>

                            <Button
                                type="button"
                                fullWidth
                                variant="contained"
                                sx={{
                                    mt: 3,
                                    mb: 2,
                                    py: 1.5,
                                    background: "linear-gradient(90deg, #00f2fe, #4facfe)",
                                    fontWeight: "bold",
                                    color: "#050716",
                                    '&:hover': {
                                        background: "linear-gradient(90deg, #38bdf8, #0ea5e9)"
                                    }
                                }}
                                onClick={handleAuth}
                            >
                                {formState === 0 ? "Login" : "Register"}
                            </Button>
                        </Box>
                    </Box>
                </Grid>
            </Grid>

            <Snackbar

                open={open}
                autoHideDuration={4000}
                message={message}
            />

        </ThemeProvider>
    );
}