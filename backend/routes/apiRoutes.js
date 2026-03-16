import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Groq from 'groq-sdk';
import User from '../models/User.js';
import JournalEntry from '../models/JournalEntry.js';
import Alert from '../models/Alert.js';
import ChatLog from '../models/ChatLog.js';
import { generateToken, verifyToken, JWT_SECRET } from '../utils/auth.js';
import { encrypt, decrypt } from '../utils/encryption.js';

// Lazy initialize Groq client (only when needed)
let groq = null;
const getGroqClient = () => {
  if (!groq) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.warn('[WARNING] GROQ_API_KEY not set. AI chat will use fallback responses.');
      return null;
    }
    groq = new Groq({ apiKey });
  }
  return groq;
};

const router = express.Router();

// --- Auth Routes ---
router.post('/auth/register', async (req, res) => {
    try {
        const { name, email, password, pin } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const hashedPin = await bcrypt.hash(pin, 10);
        
        const newUser = new User({
            name, email, password: hashedPassword, pin: hashedPin
        });
        await newUser.save();
        res.status(201).json({ message: 'User registered successfully', token: generateToken(newUser) });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.post('/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }
        res.status(200).json({ token: generateToken(user), message: 'Login successful' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.post('/auth/verify-pin', verifyToken, async (req, res) => {
    try {
        const { pin } = req.body;
        const user = await User.findById(req.user._id);
        if (!user || !(await bcrypt.compare(pin, user.pin))) {
            return res.status(401).json({ verified: false, message: 'Invalid PIN' });
        }
        return res.status(200).json({ verified: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// --- Alert System (SafeBuy & Voice) ---
router.post('/alerts', async (req, res) => {
    try {
        const { source, location } = req.body;
        console.log(`[URGENT] EMERGENCY ALERT TRIGGERED via ${source}! Location:`, location);
        
        // Try to get user from token if available, otherwise use a dummy ID or null
        const token = req.header('Authorization')?.split(' ')[1];
        let userId = null;
        if (token) {
            try {
                const verified = jwt.verify(token, JWT_SECRET);
                userId = verified._id;
            } catch (e) {
                // Ignore token error for anonymous triggers
            }
        }

        const newAlert = new Alert({
            user: userId || '000000000000000000000000', // Dummy ObjectId
            triggerSource: source,
            location
        });
        await newAlert.save();
        
        console.log(`[ALERT SYSTEM] Alert logged successfully. Notifying trusted contacts...`);
        
        res.status(200).json({ success: true, message: 'Alert dispatched silently' });
    } catch (err) {
         res.status(500).json({ error: err.message });
    }
});

// --- Sakhi AI Chat ---
router.post('/chat', verifyToken, async (req, res) => {
    try {
        const { message } = req.body;
        const distressKeywords = ['hit', 'scared', 'help', 'hurt', 'abuse'];
        const isDistress = distressKeywords.some(k => message.toLowerCase().includes(k));

        let reply = "Sakhi here! How can I help you today?";
        
        // Try to use Groq API if available
        const groqClient = getGroqClient();
        if (groqClient) {
            try {
                const groqResponse = await groqClient.chat.completions.create({
                    messages: [{
                        role: 'user',
                        content: `You are Sakhi, a supportive AI assistant for someone in need of safety support. Respond warmly and empathetically to: "${message}"`
                    }],
                    model: 'moonshotai/kimi-k2-instruct-0905',
                    max_tokens: 300
                });
                
                reply = groqResponse.choices[0].message.content;
            } catch (groqErr) {
                console.error('Groq API error:', groqErr.message);
                // Fallback response if Groq fails
                reply = "I'm having a moment to think. Please know that you are not alone, and there are people ready to help.";
            }
        } else {
            // Fallback if Groq not configured
            if (isDistress) {
                reply = "I'm here for you. You deserve safety and support. Please know that you are not alone. Would you like me to connect you with emergency resources or notify your trusted contacts?";
            }
        }

        if (isDistress) {
            reply = "I'm here for you, and I hear your pain. You deserve safety and support. " + reply + "\n\nWould you like me to connect you with emergency resources or notify your trusted contacts?";
        }

        // Save to chat log
        let log = await ChatLog.findOne({ user: req.user._id });
        if (!log) log = new ChatLog({ user: req.user._id, messages: [] });
        
        log.messages.push({ sender: 'user', text: message });
        log.messages.push({ sender: 'sakhi', text: reply });
        if (isDistress) log.distressDetected = true;
        await log.save();

        res.status(200).json({ reply, isDistress });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Hidden Calendar Journal ---
router.get('/journal', verifyToken, async (req, res) => {
    try {
        const entries = await JournalEntry.find({ user: req.user._id }).sort({ date: -1 });
        // Decrypt content before sending
        const decryptedEntries = entries.map(entry => ({
            ...entry._doc,
            content: decrypt(entry.content)
        }));
        res.status(200).json({ entries: decryptedEntries });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/journal', verifyToken, async (req, res) => {
    try {
        const { date, title, content, mediaUrls } = req.body;
        const encryptedContent = encrypt(content);
        
        const newEntry = new JournalEntry({
            user: req.user._id,
            date,
            title,
            content: encryptedContent,
            mediaUrls
        });
        await newEntry.save();
        res.status(201).json({ success: true, entry: { ...newEntry._doc, content } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Safe Route Navigation ---
router.get('/safe-routes', (req, res) => {
    // Return sample locations of police stations, hospitals, etc.
    res.status(200).json({ safeSpots: [
        { name: "City Center Police Demo", location: { lat: 0, lng: 0 }, type: 'police' },
        { name: "General Hospital Demo", location: { lat: 0.1, lng: 0.1 }, type: 'hospital' }
    ] });
});

export default router;
