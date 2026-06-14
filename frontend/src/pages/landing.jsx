import React from 'react'
import "../App.css"
import { Link, useNavigate } from 'react-router-dom'

export default function LandingPage() {
    const router = useNavigate();
    const [isLoggedIn, setIsLoggedIn] = React.useState(false);

    React.useEffect(() => {
        setIsLoggedIn(!!localStorage.getItem("token"));
    }, []);

return (
    <div className='landingPageContainer'>

        <nav>

            <div className='navHeader'>
                <h2>ConnectLive</h2>
            </div>

            <div className='navlist'>
                {isLoggedIn ? (
                    <>
                        <p onClick={() => { router("/home") }}>
                            Go to Dashboard
                        </p>
                        <div
                            onClick={() => {
                                localStorage.removeItem("token");
                                setIsLoggedIn(false);
                                router("/");
                            }}
                            role='button'
                        >
                            <p>Logout</p>
                        </div>
                    </>
                ) : (
                    <>
                        <p onClick={() => { router("/auth") }}>
                            Join Meeting
                        </p>
                        <p onClick={() => { router("/auth") }}>
                            Register
                        </p>
                        <div
                            onClick={() => { router("/auth") }}
                            role='button'
                        >
                            <p>Login</p>
                        </div>
                    </>
                )}
            </div>

        </nav>

        <div className="landingMainContainer">

            <div>

                <h1>
                    AI Powered <span>Meetings</span>
                    <br />
                    For Teams, Interviews &
                    Collaboration
                </h1>

                <p>
                    Live Translation • Smart Recording •
                    AI Notes • Real-Time Captions
                </p>

                <div role='button'>
                    <Link to={isLoggedIn ? "/home" : "/auth"}>
                        Launch Meeting
                    </Link>
                </div>

            </div>

            <div>

                <img
                    src="/mobile.png"
                    alt="ConnectLive"
                />

            </div>

        </div>

    </div>
)

}
