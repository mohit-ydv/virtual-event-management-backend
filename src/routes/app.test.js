const request = require('supertest');
const app = require('../app');
const fs = require('fs');
const path = require('path');

const userJsonPath = path.join(__dirname, '../data/user.json');
const eventJsonPath = path.join(__dirname, '../data/event.json');

// Helper to reset test data
function resetTestData() {
    fs.writeFileSync(userJsonPath, JSON.stringify([], null, 2));
    fs.writeFileSync(eventJsonPath, JSON.stringify([], null, 2));
}

describe('User Routes', () => {
    beforeEach(() => resetTestData());

    it('should register a new user', async () => {
        const res = await request(app)
            .post('/users/register')
            .send({ username: 'testuser@example.com', password: 'testpass', role: 'organizer' });
        expect(res.statusCode).toBe(201);
        expect(res.body.message).toBe('User registered successfully.');
    });

    it('should not register duplicate user', async () => {
        await request(app)
            .post('/users/register')
            .send({ username: 'testuser@example.com', password: 'testpass', role: 'organizer' });
        const res = await request(app)
            .post('/users/register')
            .send({ username: 'testuser@example.com', password: 'testpass', role: 'organizer' });
        expect(res.statusCode).toBe(409);
    });

    it('should login a registered user', async () => {
        await request(app)
            .post('/users/register')
            .send({ username: 'testuser@example.com', password: 'testpass', role: 'organizer' });
        const res = await request(app)
            .post('/users/login')
            .send({ username: 'testuser@example.com', password: 'testpass' });
        expect(res.statusCode).toBe(200);
        expect(res.body.token).toBeDefined();
        expect(res.body.role).toBe('organizer');
    });

    it('should not login with wrong password', async () => {
        await request(app)
            .post('/users/register')
            .send({ username: 'testuser@example.com', password: 'testpass', role: 'organizer' });
        const res = await request(app)
            .post('/users/login')
            .send({ username: 'testuser@example.com', password: 'wrongpass' });
        expect(res.statusCode).toBe(401);
    });
});

describe('Event Routes', () => {
    let organizerToken;
    let attendeeToken;
    let eventId;

    beforeEach(async () => {
        resetTestData();
        // Register organizer and attendee
        await request(app)
            .post('/users/register')
            .send({ username: 'org@example.com', password: 'orgpass', role: 'organizer' });
        await request(app)
            .post('/users/register')
            .send({ username: 'attendee@example.com', password: 'attendeepass', role: 'attendee' });
        // Login
        const orgRes = await request(app)
            .post('/users/login')
            .send({ username: 'org@example.com', password: 'orgpass' });
        organizerToken = orgRes.body.token;
        const attRes = await request(app)
            .post('/users/login')
            .send({ username: 'attendee@example.com', password: 'attendeepass' });
        attendeeToken = attRes.body.token;
    });

    it('should allow organizer to create event', async () => {
        const res = await request(app)
            .post('/events')
            .set('Authorization', `Bearer ${organizerToken}`)
            .send({ title: 'Test Event', description: 'Desc', date: '2026-01-18', time: '10:00' });
        expect(res.statusCode).toBe(201);
        expect(res.body.title).toBe('Test Event');
        eventId = res.body.id;
    });

    it('should not allow attendee to create event', async () => {
        const res = await request(app)
            .post('/events')
            .set('Authorization', `Bearer ${attendeeToken}`)
            .send({ title: 'Test Event', description: 'Desc', date: '2026-01-18', time: '10:00' });
        expect(res.statusCode).toBe(403);
    });

    it('should allow attendee to register for event', async () => {
        // Organizer creates event
        const eventRes = await request(app)
            .post('/events')
            .set('Authorization', `Bearer ${organizerToken}`)
            .send({ title: 'Test Event', description: 'Desc', date: '2026-01-18', time: '10:00' });
        eventId = eventRes.body.id;
        // Attendee registers
        const regRes = await request(app)
            .post(`/events/${eventId}/register`)
            .set('Authorization', `Bearer ${attendeeToken}`);
        expect(regRes.statusCode).toBe(200);
        expect(regRes.body.message).toMatch(/Successfully registered/);
    });

    it('should not allow organizer to register for their own event', async () => {
        // Organizer creates event
        const eventRes = await request(app)
            .post('/events')
            .set('Authorization', `Bearer ${organizerToken}`)
            .send({ title: 'Test Event', description: 'Desc', date: '2026-01-18', time: '10:00' });
        eventId = eventRes.body.id;
        // Organizer tries to register
        const regRes = await request(app)
            .post(`/events/${eventId}/register`)
            .set('Authorization', `Bearer ${organizerToken}`);
        expect(regRes.statusCode).toBe(400);
    });

    it('should allow organizer to update their event', async () => {
        // Organizer creates event
        const eventRes = await request(app)
            .post('/events')
            .set('Authorization', `Bearer ${organizerToken}`)
            .send({ title: 'Test Event', description: 'Desc', date: '2026-01-18', time: '10:00' });
        eventId = eventRes.body.id;
        // Organizer updates event
        const updateRes = await request(app)
            .put(`/events/${eventId}`)
            .set('Authorization', `Bearer ${organizerToken}`)
            .send({ title: 'Updated Event' });
        expect(updateRes.statusCode).toBe(200);
        expect(updateRes.body.title).toBe('Updated Event');
    });

    it('should allow organizer to delete their event', async () => {
        // Organizer creates event
        const eventRes = await request(app)
            .post('/events')
            .set('Authorization', `Bearer ${organizerToken}`)
            .send({ title: 'Test Event', description: 'Desc', date: '2026-01-18', time: '10:00' });
        eventId = eventRes.body.id;
        // Organizer deletes event
        const delRes = await request(app)
            .delete(`/events/${eventId}`)
            .set('Authorization', `Bearer ${organizerToken}`);
        expect(delRes.statusCode).toBe(200);
        expect(delRes.body.message).toMatch(/Event deleted/);
    });

    it('should get participants for an event', async () => {
        // Organizer creates event
        const eventRes = await request(app)
            .post('/events')
            .set('Authorization', `Bearer ${organizerToken}`)
            .send({ title: 'Test Event', description: 'Desc', date: '2026-01-18', time: '10:00' });
        eventId = eventRes.body.id;
        // Attendee registers
        await request(app)
            .post(`/events/${eventId}/register`)
            .set('Authorization', `Bearer ${attendeeToken}`);
        // Get participants
        const partRes = await request(app)
            .get(`/events/${eventId}/participants`)
            .set('Authorization', `Bearer ${organizerToken}`);
        expect(partRes.statusCode).toBe(200);
        expect(partRes.body.participants).toContain('attendee@example.com');
    });
});
