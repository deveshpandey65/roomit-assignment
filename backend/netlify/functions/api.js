import express from "express";
import cors from "cors";
import serverless from "serverless-http";
import { connectDB } from "../../src/config/db.js";
import roomsRouter from "../../src/routes/rooms.js";
import bookingsRouter from "../../src/routes/bookings.js";
import waitlistRouter from "../../src/routes/waitlist.js";
const handlerApp = express();
console.log("handlerApp initialized");


handlerApp.use(cors({
    origin: "*" 
}));
handlerApp.use(express.json());

// 🔑 Connect DB before routes
handlerApp.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Database connection failed" });
    }
});

// test route
handlerApp.get("/hello", (req, res) => {
    res.send("Hello");
});
handlerApp.use("/api/rooms", roomsRouter.default || roomsRouter);
handlerApp.use("/api/bookings", bookingsRouter.default || bookingsRouter);
handlerApp.use("/api/waitlist", waitlistRouter.default || waitlistRouter);
export const handler = serverless(handlerApp);
