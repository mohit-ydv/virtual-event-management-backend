const fs = require('fs');
const path = require('path');
const eventJsonPath = path.join(__dirname, '../data/event.json');

function readEvents() {
    try {
        const data = fs.readFileSync(eventJsonPath, 'utf8');
        return data ? JSON.parse(data) : [];
    } catch (err) {
        return [];
    }
}

function writeEvents(events) {
    fs.writeFileSync(eventJsonPath, JSON.stringify(events, null, 2));
}

// Helper to create a new event
function createEvent({ title, description, date, time, organizer }) {
    const events = readEvents();
    const id = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const event = {
        id,
        title,
        description,
        date,
        time,
        organizer,
        participants: [],
    };
    events.push(event);
    writeEvents(events);
    return event;
}

function getAllEvents() {
    return readEvents();
}

function getEventById(id) {
    const events = readEvents();
    return events.find(event => event.id === id);
}

function addParticipant(eventId, username) {
    const events = readEvents();
    const event = events.find(event => event.id === eventId);
    if (event && !event.participants.includes(username)) {
        event.participants.push(username);
        writeEvents(events);
        return true;
    }
    return false;
}

module.exports = {
    createEvent,
    getAllEvents,
    getEventById,
    addParticipant,
};