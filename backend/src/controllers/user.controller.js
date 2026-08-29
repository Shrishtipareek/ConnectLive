import httpStatus from "http-status";
import { User } from "../models/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Meeting } from "../models/meeting.model.js";


const login = async (req, res) => {

    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            message: "Please Provide"
        });
    }

    try {

        const user = await User.findOne({ username });

        if (!user) {
            return res.status(httpStatus.NOT_FOUND).json({
                message: "User Not Found"
            });
        }

        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (isPasswordCorrect) {

            // Create JWT token
            const token = jwt.sign(
                {
                    userId: user._id
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "7d"
                }
            );

            // Save token in database
            user.token = token;
            await user.save();

            return res.status(httpStatus.OK).json({
                token: token
            });

        } else {

            return res.status(httpStatus.UNAUTHORIZED).json({
                message: "Invalid Username or password"
            });
        }

    } catch (e) {

        return res.status(500).json({
            message: `Something went wrong ${e}`
        });
    }
};


const register = async (req, res) => {

    const { name, username, password } = req.body;

    console.log("Register payload received:", {
        name,
        username,
        password
    });

    if (!username || !username.trim() || !password) {
        return res.status(httpStatus.BAD_REQUEST).json({
            message: "Username and password are required"
        });
    }

    try {

        const existingUser = await User.findOne({ username });

        if (existingUser) {
            return res.status(httpStatus.FOUND).json({
                message: "User already exists"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name: name,
            username: username,
            password: hashedPassword
        });

        await newUser.save();

        res.status(httpStatus.CREATED).json({
            message: "User Registered"
        });

    } catch (e) {

        res.status(500).json({
            message: `Something went wrong ${e}`
        });
    }
};
const getUserHistory = async (req, res) => {

    const { token } = req.query;

    try {

        const user = await User.findOne({
            token: token
        });

        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({
                message: "Invalid user token"
            });
        }

        const meetings = await Meeting.find({
            user_id: user.username
        });

        res.json(meetings);

    } catch (e) {

        res.status(500).json({
            message: `Something went wrong ${e}`
        });
    }
};


const addToHistory = async (req, res) => {

    const { token, meeting_code } = req.body;

    try {

        const user = await User.findOne({
            token: token
        });

        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({
                message: "Invalid user token"
            });
        }

        const newMeeting = new Meeting({
            user_id: user.username,
            meetingCode: meeting_code
        });

        await newMeeting.save();

        res.status(httpStatus.CREATED).json({
            message: "Added code to history"
        });

    } catch (e) {

        res.status(500).json({
            message: `Something went wrong ${e}`
        });
    }
};


const scheduleMeeting = async (req, res) => {

    const {
        token,
        meeting_code,
        title,
        scheduled_at
    } = req.body;

    try {

        const user = await User.findOne({
            token: token
        });

        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({
                message: "Invalid user token"
            });
        }

        const newMeeting = new Meeting({
            user_id: user.username,
            meetingCode: meeting_code,
            title: title || "Scheduled Meeting",
            scheduledAt: new Date(scheduled_at),
            date: new Date(scheduled_at)
        });

        await newMeeting.save();

        res.status(httpStatus.CREATED).json({
            message: "Meeting scheduled successfully",
            meeting: newMeeting
        });

    } catch (e) {

        res.status(500).json({
            message: `Something went wrong: ${e.message}`
        });
    }
};


const updateMeetingSummary = async (req, res) => {

    const {
        token,
        meetingCode,
        summary
    } = req.body;

    try {

        const user = await User.findOne({
            token: token
        });

        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({
                message: "Invalid user token"
            });
        }

        const meeting = await Meeting.findOne({
            user_id: user.username,
            meetingCode: meetingCode
        });

        if (!meeting) {
            return res.status(httpStatus.NOT_FOUND).json({
                message: "Meeting not found"
            });
        }

        meeting.summary = summary;

        await meeting.save();

        res.status(httpStatus.OK).json({
            message: "Summary updated successfully",
            meeting
        });

    } catch (e) {

        res.status(500).json({
            message: `Something went wrong: ${e.message}`
        });
    }
};


export {
    login,
    register,
    getUserHistory,
    addToHistory,
    scheduleMeeting,
    updateMeetingSummary
};