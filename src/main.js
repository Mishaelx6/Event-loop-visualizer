class EventLoopVisualizer {
    constructor() {
        this.callStack = [];
        this.taskQueue = [];
        this.microtaskQueue = [];
        this.webAPIs = new Map();
        this.heap = new Map();
        this.isRunning = false;
        this.stepMode = false;
        this.currentStep = 0;
        
        this.initializeElements();
        this.bindEvents();
        this.loadExamples();
    }
    
    initializeElements() {
        this.elements = {
            codeInput: document.getElementById('codeInput'),
            runButton: document.getElementById('runCode'),
            stepButton: document.getElementById('stepThrough'),
            resetButton: document.getElementById('reset'),
            exampleSelect: document.getElementById('exampleCode'),
            consoleOutput: document.getElementById('consoleOutput'),
            callStack: document.querySelector('.stack-content'),
            taskQueue: document.querySelector('#taskQueue .queue-content'),
            microtaskQueue: document.querySelector('#microtaskQueue .queue-content'),
            webAPIs: document.querySelector('.api-content'),
            heap: document.querySelector('.heap-content')
        };
    }
    
    bindEvents() {
        this.elements.runButton.addEventListener('click', () => this.runCode());
        this.elements.stepButton.addEventListener('click', () => this.stepThroughCode());
        this.elements.resetButton.addEventListener('click', () => this.reset());
        this.elements.exampleSelect.addEventListener('change', (e) => this.loadExample(e.target.value));
    }
    
    loadExamples() {
        this.examples = {
            'simple-setTimeout': `console.log('Start');
setTimeout(() => {
  console.log('Timeout callback');
}, 0);
console.log('End');`,
            
            'promise-chain': `console.log('Start');
Promise.resolve()
  .then(() => console.log('Promise 1'))
  .then(() => console.log('Promise 2'));
console.log('End');`,
            
            'async-await': `console.log('Start');
async function fetchData() {
  console.log('Inside async function');
  await Promise.resolve();
  console.log('After await');
}
fetchData();
console.log('End');`,
            
            'microtask-vs-macrotask': `console.log('Start');
setTimeout(() => console.log('Timeout'), 0);
Promise.resolve().then(() => console.log('Promise 1'));
Promise.resolve().then(() => console.log('Promise 2'));
console.log('End');`
        };
    }
    
    loadExample(exampleName) {
        if (this.examples[exampleName]) {
            this.elements.codeInput.value = this.examples[exampleName];
        }
    }
    
    async runCode() {
        if (this.isRunning) return;
        
        this.reset();
        this.isRunning = true;
        this.stepMode = false;
        
        const code = this.elements.codeInput.value;
        if (!code.trim()) {
            this.logToConsole('Please enter some code to run.');
            this.isRunning = false;
            return;
        }
        
        try {
            await this.executeCode(code);
        } catch (error) {
            this.logToConsole(`Error: ${error.message}`);
        } finally {
            this.isRunning = false;
        }
    }
    
    async stepThroughCode() {
        if (!this.stepMode) {
            this.reset();
            this.stepMode = true;
            this.currentStep = 0;
            const code = this.elements.codeInput.value;
            if (!code.trim()) {
                this.logToConsole('Please enter some code to step through.');
                return;
            }
            await this.executeCode(code, true);
        } else {
            this.currentStep++;
            await this.continueExecution();
        }
    }
    
    async executeCode(code, stepMode = false) {
        // Simulate execution with visualization
        this.logToConsole('Starting execution...');
        
        // Parse and simulate the code execution
        const lines = code.split('\n').filter(line => line.trim());
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            if (stepMode && i > this.currentStep) {
                break;
            }
            
            await this.simulateLine(line);
            
            if (stepMode) {
                this.logToConsole(`Step ${i + 1}: ${line}`);
                await this.delay(1000);
            }
        }
        
        // Process queues
        await this.processQueues(stepMode);
        
        this.logToConsole('Execution completed!');
    }
    
    async simulateLine(line) {
        // Simulate different JavaScript operations
        if (line.includes('console.log')) {
            const match = line.match(/console\.log\(['"](.+)['"]\)/);
            if (match) {
                this.addToCallStack('console.log');
                await this.delay(500);
                this.removeFromCallStack();
                this.logToConsole(match[1]);
            }
        } else if (line.includes('setTimeout')) {
            this.addToCallStack('setTimeout');
            await this.delay(500);
            this.removeFromCallStack();
            this.addToWebAPIs('setTimeout');
            await this.delay(1000);
            this.removeFromWebAPIs('setTimeout');
            this.addToTaskQueue('setTimeout callback');
        } else if (line.includes('Promise.resolve().then')) {
            this.addToCallStack('Promise.resolve()');
            await this.delay(500);
            this.removeFromCallStack();
            this.addToMicrotaskQueue('Promise callback');
        } else if (line.includes('await')) {
            this.addToCallStack('await');
            await this.delay(500);
            this.removeFromCallStack();
            this.addToMicrotaskQueue('await continuation');
        } else if (line.includes('async function')) {
            this.addToCallStack('async function');
            await this.delay(500);
            this.removeFromCallStack();
        }
    }
    
    async processQueues(stepMode = false) {
        // Process microtasks first
        while (this.microtaskQueue.length > 0) {
            const task = this.microtaskQueue.shift();
            this.updateVisualization();
            
            if (stepMode) {
                this.logToConsole(`Processing microtask: ${task}`);
                await this.delay(1000);
            }
            
            this.addToCallStack(task);
            await this.delay(500);
            this.removeFromCallStack();
        }
        
        // Then process macrotasks
        while (this.taskQueue.length > 0) {
            const task = this.taskQueue.shift();
            this.updateVisualization();
            
            if (stepMode) {
                this.logToConsole(`Processing macrotask: ${task}`);
                await this.delay(1000);
            }
            
            this.addToCallStack(task);
            await this.delay(500);
            this.removeFromCallStack();
        }
    }
    
    addToCallStack(item) {
        this.callStack.push(item);
        this.updateVisualization();
    }
    
    removeFromCallStack() {
        this.callStack.pop();
        this.updateVisualization();
    }
    
    addToTaskQueue(item) {
        this.taskQueue.push(item);
        this.updateVisualization();
    }
    
    addToMicrotaskQueue(item) {
        this.microtaskQueue.push(item);
        this.updateVisualization();
    }
    
    addToWebAPIs(item) {
        this.webAPIs.set(item, Date.now());
        this.updateVisualization();
    }
    
    removeFromWebAPIs(item) {
        this.webAPIs.delete(item);
        this.updateVisualization();
    }
    
    updateVisualization() {
        // Update call stack
        this.elements.callStack.innerHTML = this.callStack
            .map(item => `<div class="stack-item">${item}</div>`)
            .join('');
        
        // Update task queue
        this.elements.taskQueue.innerHTML = this.taskQueue
            .map(item => `<div class="queue-item">${item}</div>`)
            .join('');
        
        // Update microtask queue
        this.elements.microtaskQueue.innerHTML = this.microtaskQueue
            .map(item => `<div class="queue-item">${item}</div>`)
            .join('');
        
        // Update Web APIs
        this.elements.webAPIs.innerHTML = Array.from(this.webAPIs.keys())
            .map(item => `<div class="api-item">${item}</div>`)
            .join('');
        
        // Update heap
        this.elements.heap.innerHTML = Array.from(this.heap.keys())
            .map(item => `<div class="heap-item">${item}</div>`)
            .join('');
    }
    
    logToConsole(message) {
        const timestamp = new Date().toLocaleTimeString();
        this.elements.consoleOutput.innerHTML += `<div>[${timestamp}] ${message}</div>`;
        this.elements.consoleOutput.scrollTop = this.elements.consoleOutput.scrollHeight;
    }
    
    reset() {
        this.callStack = [];
        this.taskQueue = [];
        this.microtaskQueue = [];
        this.webAPIs.clear();
        this.heap.clear();
        this.isRunning = false;
        this.stepMode = false;
        this.currentStep = 0;
        
        this.elements.consoleOutput.innerHTML = '';
        this.updateVisualization();
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize the visualizer when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new EventLoopVisualizer();
});
