import { Router } from "express";
import { addToHistory, getUserHistory, login, register, scheduleMeeting, updateMeetingSummary } from "../controllers/user.controller.js";



const router = Router();

router.route("/login").post(login)
router.route("/register").post(register)
router.route("/add_to_activity").post(addToHistory)
router.route("/get_all_activity").get(getUserHistory)
router.route("/schedule_meeting").post(scheduleMeeting)
router.route("/update_summary").post(updateMeetingSummary)

export default router;