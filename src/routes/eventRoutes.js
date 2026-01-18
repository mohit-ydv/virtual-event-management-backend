const express = require('express');
const jwt = require('jsonwebtoken');
const { createEvent, getAllEvents, getEventById, addParticipant } = require('../models/eventModel');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';
const userJsonPath = path.join(__dirname, '../data/user.json');

// Helper to read users
function readUsers() {
    try {
        const data = fs.readFileSync(userJsonPath, 'utf8');
        return data ? JSON.parse(data) : [];
    } catch (err) {
        return [];
    }
}

// Middleware to authenticate and attach user
function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: 'No token provided.' });
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch {
        res.status(401).json({ message: 'Invalid token.' });
    }
}

// Middleware to check organizer role
function requireOrganizer(req, res, next) {
    const users = readUsers();
    const user = users.find(u => u.username === req.user.username);
    if (!user || user.role !== 'organizer') {
        return res.status(403).json({ message: 'Only organizers can perform this action.' });
    }
    next();
}

// CREATE event (organizer only)
router.post('/', authenticate, requireOrganizer, (req, res) => {
    const { title, description, date, time } = req.body;
    if (!title || !description || !date || !time) {
        return res.status(400).json({ message: 'All fields are required.' });
    }
    const event = createEvent({
        title,
        description,
        date,
        time,
        organizer: req.user.username,
    });
    res.status(201).json(event);
});

// READ all events (any authenticated user)
router.get('/', authenticate, (req, res) => {
    res.json(getAllEvents());
});

// READ single event (any authenticated user)
router.get('/:id', authenticate, (req, res) => {
    const event = getEventById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found.' });
    res.json(event);
});

// UPDATE event (organizer only, only by creator)
router.put('/:id', authenticate, requireOrganizer, (req, res) => {
    const events = getAllEvents();
    const event = events.find(e => e.id === req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found.' });
    if (event.organizer !== req.user.username) {
        return res.status(403).json({ message: 'You can only update your own events.' });
    }
    const { title, description, date, time } = req.body;
    if (title) event.title = title;
    if (description) event.description = description;
    if (date) event.date = date;
    if (time) event.time = time;

    const fs = require('fs');
    const path = require('path');
    const eventJsonPath = path.join(__dirname, '../data/event.json');
    fs.writeFileSync(eventJsonPath, JSON.stringify(events, null, 2));
    res.json(event);
});

// DELETE event (organizer only, only by creator)
router.delete('/:id', authenticate, requireOrganizer, (req, res) => {
    let events = getAllEvents();
    const event = events.find(e => e.id === req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found.' });
    if (event.organizer !== req.user.username) {
        return res.status(403).json({ message: 'You can only delete your own events.' });
    }
    events = events.filter(e => e.id !== req.params.id);
    const eventJsonPath = path.join(__dirname, '../data/event.json');
    fs.writeFileSync(eventJsonPath, JSON.stringify(events, null, 2));
    res.json({ message: 'Event deleted.' });
});

// Dummy async function to simulate sending email notifications
async function sendEmailNotification(to, subject, message) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log(`Email sent to ${to}: ${subject} - ${message}`);
            resolve();
        }, 500);
    });
}

// Register for an event (attendee or organizer)
router.post('/:id/register', authenticate, async (req, res) => {
    try {
        const event = getEventById(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found.' });

        // Prevent organizer from registering for their own event as a participant
        if (event.organizer === req.user.username) {
            return res.status(400).json({ message: 'Organizer cannot register as a participant for their own event.' });
        }

        // Add participant
        const success = addParticipant(event.id, req.user.username);
        if (!success) {
            return res.status(400).json({ message: 'Already registered or unable to register.' });
        }

        // Send async email notification (simulated)
        await sendEmailNotification(
            req.user.username,
            'Event Registration Successful',
            `You have successfully registered for the event: ${event.title}`
        );

        return res.json({ message: 'Successfully registered for event and notification sent.', eventId: event.id });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Internal server error.' });
    }
});

// Get participants for an event (any authenticated user)
router.get('/:id/participants', authenticate, (req, res) => {
    const event = getEventById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found.' });
    res.json({ participants: event.participants });
});

module.exports = router;