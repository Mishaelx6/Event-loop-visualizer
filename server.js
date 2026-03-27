const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static('public'));
app.use('/styles', express.static('styles'));
app.use('/src', express.static('src'));

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API endpoint for code execution (future enhancement)
app.post('/execute', (req, res) => {
    // This would handle actual code execution in a sandboxed environment
    res.json({ success: true, message: 'Code execution endpoint' });
});

app.listen(PORT, () => {
    console.log(`Event Loop Visualizer server running on http://localhost:${PORT}`);
});
