const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { Ollama } = require('ollama');
const ollama = new Ollama();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// Function to check Ollama health
async function checkOllamaStatus() {
    try {
        await ollama.list(); // Simple command to see if service is up
        io.emit('status', { online: true });
    } catch (err) {
        io.emit('status', { online: false });
    }
}

// Check every 5 seconds
setInterval(checkOllamaStatus, 5000);

io.on('connection', (socket) => {
    // Send status immediately upon connection
    checkOllamaStatus(); 
    
    // ... your existing socket.on('chat message') logic ...
});

io.on('connection', (socket) => {
    // Send status immediately upon connection
    checkOllamaStatus(); 

    socket.on('chat message', async (data) => {
        // 1. Immediately broadcast the user's message to everyone
        io.emit('chat message', data);

        // 2. Process the AI response for EVERY message
        // No more .startsWith('/ai') check
        const prompt = data.text.trim();

        // Optional: Ignore empty messages
        if (!prompt) return;

        try {
            const response = await ollama.chat({
                model: 'llama3:latest',
                messages: [{ role: 'user', content: prompt }],
            });

            io.emit('chat message', {
                user: "Nexus AI",
                text: response.message.content,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                isAI: true
            });
        } catch (err) {
            console.error("AI Error:", err.message);
            io.emit('chat message', {
                user: "System",
                text: "AI Connection failed. Is the Ollama app open?",
                time: "Error",
                isSystem: true
            });
        }
    });
});
const PORT = 3000;
server.listen(PORT, () => console.log(`Professional build running at http://localhost:${PORT}`));