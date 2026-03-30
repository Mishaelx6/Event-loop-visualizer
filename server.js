const express = require('express');
const chalk = require('chalk');
const WebSocket = require('ws');    

const app = express()
const wss = new WebSocket.Server({ port: 3001 });
const PORT = 3000

// Start WebSocket server
wss.on('connection', (ws) => {    
    console.log('Dashboard connected');    
    ws.on('message', (message) => {
        console.log('Received:', message);
    });
    
    ws.on('close', () => {
        console.log('Dashboard disconnected');
    });
});

console.log('WebSocket server running on ws://localhost:3001');    
         


// Helper for Visual logging
function logWithColour(message, type, requestID){
    const timestamp = new Date().toISOString().split('T')[1];
    const logData = { timestamp, type, message, requestId: requestID };
    
    // Broadcast to all connected dashboards
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(logData));
        }
    });
    
    // Console logging with colors
    const colors = {
        'event-loop': chalk.blue,
        'microtask': chalk.magenta,
        'macrotask': chalk.yellow,
        'blocking': chalk.red,
        'error': chalk.redBright,
        'cpu': chalk.orange,
        'async': chalk.green,
        'io': chalk.cyan
    };
    
    const colorFn = colors[type] || chalk.white;
    console.log(colorFn(`[${timestamp}] [${type.toUpperCase()}] [${requestID}] ${message}`));
}

//Middleware to track request ids
let requestCounter = 0;
app.use((req, res, next) => {
    req.id = ++requestCounter;
    logWithColour(`Request #${req.id} received`, 'event-loop', req.id);
    next();
    
});
//endpoint 1: Synchronus-Event loop Blocking
app.get('/blocking/:time', (req, res) => {
    const time = parseInt(req.params.time) || 3000;
    const end = Date.now() + time;
    logWithColour(`Blocking operation started for ${time}ms`, 'blocking', req.id);
    while (Date.now() < end) {
        // Busy waiting
    }
    logWithColour(`Blocking operation completed`, 'blocking', req.id);
    res.send(`Blocking operation completed after ${time}ms`);
});

//endpoint 2: Asynchronous-Event with setTimeout
app.get('/setTimeout/:time', (req, res) => {
    const time = parseInt(req.params.time) || 1000;
    logWithColour(`setting timeout for ${time}ms`, 'macrotask', req.id);
    
    setTimeout(() => {
        logWithColour(`timeout completed`, 'macrotask', req.id);
        res.send(`timeout completed after ${time}ms`);
    }, time);

    logWithColour(`timeout scheduleed, continuing with other tasks`, 'macrotask', req.id);

});

// endpoint 3: Promise Microtasks vs setTimeout macrotasks
app.get('/order-of-execution', (req, res) => {
    logWithColour('Starting order of execution test', 'event-loop', req.id);
    
    // this demostrates that microtasks are executed before macrotasks
    setTimeout(() => {
        logWithColour('setTimeout executed(macrotask) - this runs after all microtasks', req.id);
    }, 0);
   
    setImmediate(() => {
        logWithColour('setImmediate (macrotask) -  runs in the next event loop phase', 'macrotask', req.id);
    });

    Promise.resolve().then(()=>{
        logWithColour('Promise.then(microtask) -this runs before setTimeout', 'microtask', req.id);
    });
   
   process.nextTick(()=>{
    logWithColour('process.nextTick(microtask) -this runs before Promise', 'microtask', req.id);
   });
   logWithColour('end of order-of-execution test', 'event-loop', req.id);
//    send response after all async operations
 setTimeout(()=>{
    res.json({
        message: 'check console to see execution order',
        expectation: [
            '1. synchronous code',
            '2. process.nextTick',
            '3. Promise.then',
            '4. setImmediate',
            '5. setTimeout (even with 0 delay'
        ]
    });
 },100);

 })

//endpoint 4: Non-blocking i/o simulation
app.get('/non-blocking-io', async(req, res) => {
    logWithColour('Starting non-blocking I/O simulation', 'io', req.id);
    
    // Simulate async I/O that doesnt block

    await new Promise((resolve) => {
        setTimeout(() => {
            logWithColour('I/O operation completed', 'io', req.id);
            resolve();
        }, 2000);
    });
    
    logWithColour('response ready to send', 'io', req.id);
    res.send('Non-blocking operation completed');
});

// Endpoint 5: Mixed Operations - real-world scenario
app.get('/complex', (req, res) => {
    let completed = 0;
    const checkComplete = () => {
        
        completed++;
        if (completed === 3) {
            logWithColour('All operations completed -sending response', 'async', req.id);
            
            res.send('Complex scenario completed');
        }
    };

    logWithColour('Starting complex scenario with multiple async tasks', 'event-loop', req.id);
    
    //operation 1: Cpu intensive task but non blocking via setImmediate
     setImmediate(() => {
        logWithColour('starting CPU task in setImmediate', 'macrotask', req.id);
        let sum = 0;
        for(let i = 0; i < 1000000000; i++) {
            sum += i;
        }
        logWithColour('CPU task completed', 'cpu', req.id);
        checkComplete();
     });
    
    // operation 2: Database simulation
    setTimeout(() => {
        logWithColour('Database query completed', 'io', req.id);
        checkComplete();
    }, 1000);
    
    // operation 3:File operation simulation
    Promise.resolve().then(() => {
        logWithColour('File read operation completed (microtask)', 'microtask', req.id);
        checkComplete();
    });

    logWithColour('All async operations scheduled', 'event-loop', req.id);

});

// endpoint 6:Visual demo - race condition
app.get('/race-demo', (req, res) => {
   let counter = 0;

   logWithColour('Starting race condition demo', 'event-loop', req.id);
   // this demonstrates how operations interleave

for (let i = 0; i < 5; i++) {
    setTimeout(() => {
        counter++;
        logWithColour(`Timeout ${i+1} incremented counter to ${counter}`, 'macrotask', req.id);
    }, Math.random() * 100);
}

for (let i = 0; i < 5; i++) {
    Promise.resolve().then(() => {
        counter++;
        logWithColour(`Promise ${i+1} incremented counter to ${counter}`, 'microtask', req.id);
    });
}

// Wait for all operations to complete before sending response
setTimeout(() => {
    logWithColour('Sending race condition demo response', 'event-loop', req.id);
    res.json({
        message: 'Race condition demo completed',
        finalCounter: counter,
        note: 'notice how microtasks execute before macrotasks, even if macrotasks are scheduled first'
    });
}, 200);
   
});

// Endpoint 7: Event loop blocking detection
app.get('/detect-blocking', (req, res) => {
    let lastLoop = Date.now();
    let blockingDetected = false;
    
    // Monitor event loop health
    const monitorInterval = setInterval(() => {
        const now = Date.now();
        const delay = now - lastLoop;
        if (delay > 100) {
            logWithColour(`Event loop blocked for ${delay}ms`, 'error', req.id);
            blockingDetected = true;
        }
        lastLoop = now;
    }, 50); // Check more frequently
    
    // Simulate a long running operation after 1 second
    setTimeout(() => {
        logWithColour('Starting potentially blocking operation', 'blocking', req.id);
        
        // This blocks the event loop
        const start = Date.now();
        while (Date.now() - start < 3000) {
            // CPU intensive operation
        }
        
        clearInterval(monitorInterval);
        
        if (blockingDetected) {
            logWithColour('Blocking detected and operation completed', 'event-loop', req.id);
        } else {
            logWithColour('No blocking detected (monitor may have failed)', 'event-loop', req.id);
        }

        res.send('Check console for blocking operation results');
        
    }, 1000); // Start blocking after 1 second
});

    // Main dashboard    
    app.get('/', (req, res) => {    
      res.send(`    
        <!DOCTYPE html>    
        <html>    
        <head>    
          <title>Event Loop Visualizer</title>    
          <style>    
            body { font-family: monospace; margin: 40px; background: #1e1e1e; color: #d4d4d4; }    
            .endpoint { background: #2d2d2d; margin: 15px 0; padding: 15px; border-left: 4px solid #007acc; }    
            .url { color: #4ec9b0; font-weight: bold; }    
            .description { color: #ce9178; margin: 5px 0; }    
            .example { color: #9cdcfe; font-size: 0.9em; }    
            hr { border-color: #3e3e42; }    
          </style>    
        </head>    
        <body>    
          <h1>🔄 Event Loop Visualizer</h1>    
          <p>Open your browser console and observe the colored logs to understand the event loop behavior.</p>    
              
          <h2>📡 Available Endpoints:</h2>    
              
          <div class="endpoint">    
            <div class="url">GET /blocking/:time</div>    
            <div class="description">Blocks the event loop for specified milliseconds</div>    
            <div class="example">Example: <a href="/blocking/3000">/blocking/3000</a></div>    
          </div>    
              
          <div class="endpoint">    
            <div class="url">GET /settimeout/:delay</div>    
            <div class="description">Demonstrates macrotask scheduling</div>    
            <div class="example">Example: <a href="/settimeout/2000">/settimeout/2000</a></div>    
          </div>    
              
          <div class="endpoint">    
            <div class="url">GET /order-of-execution</div>    
            <div class="description">Shows microtask vs macrotask priority</div>    
            <div class="example"><a href="/order-of-execution">/order-of-execution</a></div>    
          </div>    
              
          <div class="endpoint">    
            <div class="url">GET /nonblocking-io</div>    
            <div class="description">Simulates non-blocking I/O operations</div>    
            <div class="example"><a href="/nonblocking-io">/nonblocking-io</a></div>    
          </div>    
              
          <div class="endpoint">    
            <div class="url">GET /complex</div>    
            <div class="description">Real-world scenario with mixed operations</div>    
            <div class="example"><a href="/complex">/complex</a></div>    
          </div>    
              
          <div class="endpoint">    
            <div class="url">GET /race-demo</div>    
            <div class="description">Demonstrates operation interleaving</div>    
            <div class="example"><a href="/race-demo">/race-demo</a></div>    
          </div>    
              
          <div class="endpoint">    
            <div class="url">GET /detect-blocking</div>    
            <div class="description">Detects and reports event loop blocking</div>    
            <div class="example"><a href="/detect-blocking">/detect-blocking</a></div>    
          </div>    
              
          <hr>    
          <p>🎨 Watch the console for colored logs:</p>    
          <ul>    
            <li><span style="color: #4ec9b0;">🔵 Blue</span> - Event Loop activity</li>    
            <li><span style="color: #ce9178;">🟡 Yellow</span> - Macrotasks (setTimeout, setImmediate)</li>    
            <li><span style="color: #c586c0;">🟣 Magenta</span> - Microtasks (Promises, process.nextTick)</li>    
            <li><span style="color: #f48771;">🔴 Red</span> - Blocking operations</li>    
            <li><span style="color: #4ec9b0;">🟢 Green</span> - Async completions</li>    
            <li><span style="color: #9cdcfe;">🔵 Cyan</span> - I/O operations</li>    
          </ul>    
        </body>    
        </html>    
      `);    
    });    
        



 app.listen(PORT, () => {    
      console.log(chalk.green(`\n🚀 Server running at http://localhost:${PORT}`));    
      console.log(chalk.yellow('📊 Open the console to watch the event loop in action!\n'));    
    });    



